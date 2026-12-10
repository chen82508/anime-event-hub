'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

type TabKey = 'pending' | 'published' | 'dictionaries';

const TABS: { key: TabKey; href: string; label: string }[] = [
  { key: 'pending', href: '/admin', label: '待審列表' },
  { key: 'published', href: '/admin?status=published', label: '已發布' },
  { key: 'dictionaries', href: '/admin/dictionaries', label: '字典快捷操作' },
];

/** 目前所在頁籤；其他狀態篩選、活動詳情頁不屬於任何頁籤 */
function activeTab(pathname: string, status: string | null): TabKey | null {
  if (pathname.startsWith('/admin/dictionaries')) return 'dictionaries';
  if (pathname !== '/admin') return null;
  if (!status || status === 'pending_review') return 'pending';
  if (status === 'published') return 'published';
  return null;
}

export function AdminTabs() {
  const pathname = usePathname();
  const active = activeTab(pathname, useSearchParams().get('status'));
  return (
    <nav className="admin-tabs" aria-label="後台頁籤">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className="admin-tab"
          aria-current={active === t.key ? 'page' : undefined}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
