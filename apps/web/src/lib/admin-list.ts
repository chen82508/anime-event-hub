// 審核後台活動列表：URL 查詢參數 ⇄ 列表狀態（純函式，無效值一律忽略）
import {
  EVENT_STATUSES,
  REVIEW_REASONS,
  SOURCE_IDS,
  type EventStatus,
  type ReviewReason,
  type SourceId,
} from '@aeh/core';

export const ADMIN_PAGE_SIZES = [10, 20, 50, 100] as const;
export const ADMIN_DEFAULT_PAGE_SIZE = 10;

export type AdminListSort = 'id' | 'start';
export type SortDir = 'asc' | 'desc';

export interface AdminListQuery {
  /** undefined = 全部狀態 */
  status: EventStatus | undefined;
  reason: ReviewReason | undefined;
  sourceId: SourceId | undefined;
  q: string | undefined;
  sort: AdminListSort;
  dir: SortDir;
  page: number;
  size: number;
}

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const pick = <T extends string>(list: readonly T[], v: string | undefined): T | undefined =>
  list.includes(v as T) ? (v as T) : undefined;

export function parseAdminListQuery(sp: Search): AdminListQuery {
  const statusParam = one(sp.status);
  const status =
    statusParam === 'all' ? undefined : (pick(EVENT_STATUSES, statusParam) ?? 'pending_review');
  const sizeNum = Number(one(sp.size));
  const pageNum = Math.trunc(Number(one(sp.page)));
  return {
    status,
    reason: pick(REVIEW_REASONS, one(sp.reason)),
    sourceId: pick(SOURCE_IDS, one(sp.source)),
    q: one(sp.q)?.trim() || undefined,
    sort: pick(['id', 'start'] as const, one(sp.sort)) ?? 'id',
    dir: pick(['asc', 'desc'] as const, one(sp.dir)) ?? 'asc',
    page: Number.isFinite(pageNum) && pageNum > 1 ? pageNum : 1,
    size: (ADMIN_PAGE_SIZES as readonly number[]).includes(sizeNum)
      ? sizeNum
      : ADMIN_DEFAULT_PAGE_SIZE,
  };
}

/** 列表網址；預設值（排序 #、遞增、每頁 10 筆、第 1 頁）不寫入網址 */
export function adminListHref(q: AdminListQuery, patch: Partial<AdminListQuery> = {}): string {
  const m = { ...q, ...patch };
  const u = new URLSearchParams();
  if (m.status !== 'pending_review') u.set('status', m.status ?? 'all');
  if (m.reason) u.set('reason', m.reason);
  if (m.sourceId) u.set('source', m.sourceId);
  if (m.q) u.set('q', m.q);
  if (m.sort !== 'id') u.set('sort', m.sort);
  if (m.dir !== 'asc') u.set('dir', m.dir);
  if (m.size !== ADMIN_DEFAULT_PAGE_SIZE) u.set('size', String(m.size));
  if (m.page > 1) u.set('page', String(m.page));
  const s = u.toString();
  return s ? `/admin?${s}` : '/admin';
}

/** 點欄位標題：同欄位切換方向，換欄位從遞增開始；一律回到第 1 頁 */
export function sortHref(q: AdminListQuery, sort: AdminListSort): string {
  const dir: SortDir = q.sort === sort && q.dir === 'asc' ? 'desc' : 'asc';
  return adminListHref(q, { sort, dir, page: 1 });
}

export const totalPages = (total: number, size: number) => Math.max(1, Math.ceil(total / size));

/**
 * 分頁按鈕：首頁、末頁與目前頁前後 `radius` 頁，其餘以 null（…）表示。
 * 例：pageWindow(10, 20) → [1, null, 8, 9, 10, 11, 12, null, 20]
 */
export function pageWindow(page: number, pages: number, radius = 2): (number | null)[] {
  const out: (number | null)[] = [];
  let last = 0;
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= radius) {
      if (p - last > 1) out.push(p - last === 2 ? p - 1 : null);
      out.push(p);
      last = p;
    }
  }
  return out;
}
