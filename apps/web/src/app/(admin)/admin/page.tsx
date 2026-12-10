import {
  EVENT_STATUSES,
  EVENT_STATUS_LABEL,
  EVENT_TYPE_LABEL,
  REVIEW_REASONS,
  REVIEW_REASON_LABEL,
  SOURCE_IDS,
} from '@aeh/core';
import { listEventsForReview } from '@aeh/db';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ADMIN_DEFAULT_PAGE_SIZE,
  ADMIN_PAGE_SIZES,
  adminListHref,
  pageWindow,
  parseAdminListQuery,
  sortHref,
  totalPages,
  type AdminListQuery,
  type AdminListSort,
} from '@/lib/admin-list';
import { getDb } from '@/lib/db';
import { formatWhen } from '@/lib/format';

const truncate = (s: string, n: number) =>
  [...s].length > n ? `${[...s].slice(0, n).join('')}…` : s;

type Search = Record<string, string | string[] | undefined>;

function SortHeader({
  q,
  sort,
  children,
}: {
  q: AdminListQuery;
  sort: AdminListSort;
  children: string;
}) {
  const active = q.sort === sort;
  return (
    <th aria-sort={active ? (q.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <Link href={sortHref(q, sort)} className={active ? 'sort active' : 'sort'}>
        {children}
        <span aria-hidden>{active ? (q.dir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>
      </Link>
    </th>
  );
}

function Pagination({ q, total }: { q: AdminListQuery; total: number }) {
  const pages = totalPages(total, q.size);
  const from = total === 0 ? 0 : (q.page - 1) * q.size + 1;
  const to = Math.min(total, q.page * q.size);
  return (
    <nav className="pager" aria-label="分頁">
      <span className="muted">
        第 {from}–{to} 筆，共 {total} 筆
      </span>
      <span className="pager-pages">
        {q.page > 1 ? (
          <Link href={adminListHref(q, { page: q.page - 1 })} aria-label="上一頁">
            ‹
          </Link>
        ) : (
          <span className="disabled">‹</span>
        )}
        {pageWindow(q.page, pages).map((p, i) =>
          p === null ? (
            <span key={`gap-${i}`} className="muted">
              …
            </span>
          ) : p === q.page ? (
            <span key={p} className="current" aria-current="page">
              {p}
            </span>
          ) : (
            <Link key={p} href={adminListHref(q, { page: p })}>
              {p}
            </Link>
          ),
        )}
        {q.page < pages ? (
          <Link href={adminListHref(q, { page: q.page + 1 })} aria-label="下一頁">
            ›
          </Link>
        ) : (
          <span className="disabled">›</span>
        )}
      </span>
      <span className="muted pager-size">
        每頁
        {ADMIN_PAGE_SIZES.map((n) =>
          n === q.size ? (
            <span key={n} className="current">
              {n}
            </span>
          ) : (
            <Link key={n} href={adminListHref(q, { size: n, page: 1 })}>
              {n}
            </Link>
          ),
        )}
        筆
      </span>
    </nav>
  );
}

export default async function ReviewListPage({ searchParams }: { searchParams: Promise<Search> }) {
  const q = parseAdminListQuery(await searchParams);
  const { status, reason, sourceId } = q;

  const { rows, total } = await listEventsForReview(getDb(), {
    ...(status ? { status } : {}),
    ...(reason ? { reason } : {}),
    ...(sourceId ? { sourceId } : {}),
    ...(q.q ? { q: q.q } : {}),
    sort: q.sort,
    dir: q.dir,
    limit: q.size,
    offset: (q.page - 1) * q.size,
  });
  // 頁碼超出範圍（例如審核後筆數變少）→ 導到最後一頁
  const pages = totalPages(total, q.size);
  if (q.page > pages) redirect(adminListHref(q, { page: pages }));

  return (
    <>
      <h1>
        {status ? EVENT_STATUS_LABEL[status] : '全部活動'}{' '}
        <span className="muted">（{total} 筆）</span>
      </h1>
      {/* key：切換頁籤／篩選後重設非受控欄位的預設值 */}
      <form
        key={adminListHref(q, { page: 1 })}
        className="card filters"
        method="get"
        action="/admin"
      >
        {q.sort !== 'id' && <input type="hidden" name="sort" value={q.sort} />}
        {q.dir !== 'asc' && <input type="hidden" name="dir" value={q.dir} />}
        {q.size !== ADMIN_DEFAULT_PAGE_SIZE && <input type="hidden" name="size" value={q.size} />}
        <label>
          狀態
          <select name="status" defaultValue={status ?? 'all'}>
            <option value="all">全部</option>
            {EVENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {EVENT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          審核原因
          <select name="reason" defaultValue={reason ?? ''}>
            <option value="">不限</option>
            {REVIEW_REASONS.map((r) => (
              <option key={r} value={r}>
                {REVIEW_REASON_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
        <label>
          來源
          <select name="source" defaultValue={sourceId ?? ''}>
            <option value="">不限</option>
            {SOURCE_IDS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          標題關鍵字
          <input name="q" defaultValue={q.q ?? ''} placeholder="原文或正規化標題" />
        </label>
        <button type="submit" className="primary">
          篩選
        </button>
      </form>

      <table>
        <thead>
          <tr>
            <SortHeader q={q} sort="id">
              #
            </SortHeader>
            <th>標題（原文）</th>
            <th>類型</th>
            <SortHeader q={q} sort="start">
              開始
            </SortHeader>
            <th>場館</th>
            <th>來源</th>
            <th>狀態／審核原因</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td>{e.id}</td>
              <td>
                <Link href={`/admin/events/${e.id}`}>{e.title}</Link>
                {e.lockedFields.length > 0 && (
                  <span className="badge lock"> 🔒 {e.lockedFields.length}</span>
                )}
              </td>
              <td>{e.type ? EVENT_TYPE_LABEL[e.type] : <span className="muted">未判定</span>}</td>
              <td>{formatWhen(e.startAt, e.allDay)}</td>
              <td>
                {e.isOnline
                  ? '線上'
                  : (e.venueName ?? (
                      <span className="muted" title={e.venueRaw ?? ''}>
                        {truncate(e.venueRaw ?? '—', 24)}
                      </span>
                    ))}
                {e.city && <div className="muted">{e.city}</div>}
              </td>
              <td>{e.sources.join('、')}</td>
              <td>
                <span className={`badge status-${e.status}`}>{EVENT_STATUS_LABEL[e.status]}</span>
                {e.reviewReasons.map((r) => (
                  <span key={r} className="badge reason">
                    {REVIEW_REASON_LABEL[r]}
                  </span>
                ))}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="muted">
                沒有符合條件的活動
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <Pagination q={q} total={total} />
    </>
  );
}
