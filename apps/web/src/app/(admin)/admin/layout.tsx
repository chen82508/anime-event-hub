import { Suspense, type ReactNode } from 'react';
import { AdminTabs } from './admin-tabs';
import './admin.css';

export const metadata = { title: '審核後台｜Anime Event Hub TW' };
// 後台資料即時查詢，不做靜態快取
export const dynamic = 'force-dynamic';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin">
      <header className="admin-header">
        <strong>Anime Event Hub TW 審核後台</strong>
        <Suspense fallback={<nav className="admin-tabs" aria-label="後台頁籤" />}>
          <AdminTabs />
        </Suspense>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
