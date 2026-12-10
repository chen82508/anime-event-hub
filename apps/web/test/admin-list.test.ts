import { describe, expect, it } from 'vitest';
import {
  adminListHref,
  pageWindow,
  parseAdminListQuery,
  sortHref,
  totalPages,
} from '../src/lib/admin-list';

describe('parseAdminListQuery', () => {
  it('預設：待審、依 # 遞增、第 1 頁、每頁 10 筆', () => {
    expect(parseAdminListQuery({})).toEqual({
      status: 'pending_review',
      reason: undefined,
      sourceId: undefined,
      q: undefined,
      sort: 'id',
      dir: 'asc',
      page: 1,
      size: 10,
    });
  });

  it('解析有效值、忽略無效值', () => {
    const q = parseAdminListQuery({
      status: 'published',
      reason: 'nope',
      source: 'kktix',
      q: '  初音  ',
      sort: 'start',
      dir: 'desc',
      page: '3',
      size: '50',
    });
    expect(q).toMatchObject({
      status: 'published',
      reason: undefined,
      sourceId: 'kktix',
      q: '初音',
      sort: 'start',
      dir: 'desc',
      page: 3,
      size: 50,
    });
    expect(parseAdminListQuery({ status: 'all' }).status).toBeUndefined();
    expect(parseAdminListQuery({ status: 'bogus' }).status).toBe('pending_review');
    expect(parseAdminListQuery({ sort: 'title', dir: 'up' })).toMatchObject({
      sort: 'id',
      dir: 'asc',
    });
    for (const page of ['0', '-2', 'abc', '']) {
      expect(parseAdminListQuery({ page }).page).toBe(1);
    }
    expect(parseAdminListQuery({ page: '2.7' }).page).toBe(2);
    expect(parseAdminListQuery({ size: '7' }).size).toBe(10);
    expect(parseAdminListQuery({ q: '   ' }).q).toBeUndefined();
  });
});

describe('adminListHref / sortHref', () => {
  const base = parseAdminListQuery({});

  it('預設值不寫入網址', () => {
    expect(adminListHref(base)).toBe('/admin');
    expect(adminListHref(base, { status: 'published' })).toBe('/admin?status=published');
    expect(adminListHref(base, { status: undefined })).toBe('/admin?status=all');
  });

  it('與解析結果互逆', () => {
    const q = parseAdminListQuery({
      status: 'hidden',
      source: 'cwt',
      q: 'FF',
      sort: 'start',
      dir: 'desc',
      page: '4',
      size: '20',
    });
    const href = adminListHref(q);
    const parsed = parseAdminListQuery(
      Object.fromEntries(new URLSearchParams(href.split('?')[1]).entries()),
    );
    expect(parsed).toEqual(q);
  });

  it('點欄位標題：同欄切換方向、換欄從遞增開始、回到第 1 頁', () => {
    const p3 = { ...base, page: 3 };
    expect(sortHref(p3, 'id')).toBe('/admin?dir=desc');
    expect(sortHref({ ...p3, dir: 'desc' }, 'id')).toBe('/admin');
    expect(sortHref({ ...p3, dir: 'desc' }, 'start')).toBe('/admin?sort=start');
  });
});

describe('pageWindow / totalPages', () => {
  it('總頁數至少 1', () => {
    expect(totalPages(0, 10)).toBe(1);
    expect(totalPages(10, 10)).toBe(1);
    expect(totalPages(11, 10)).toBe(2);
  });

  it('首末頁＋目前頁前後 2 頁，間隔 1 頁時直接補上', () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(10, 20)).toEqual([1, null, 8, 9, 10, 11, 12, null, 20]);
    expect(pageWindow(4, 20)).toEqual([1, 2, 3, 4, 5, 6, null, 20]);
    expect(pageWindow(20, 20)).toEqual([1, null, 18, 19, 20]);
  });
});
