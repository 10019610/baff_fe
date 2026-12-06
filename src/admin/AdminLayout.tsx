// M-047 어드민 공통 틀 — LDS AppShell(왼쪽 메뉴 · 폰 머리말 · 서랍) + 럼펜 층(라즈베리 · 마루부리 제목).
// 사용자 화면 Layout 밖이다. 로그인 · 어드민 검사는 Router 의 PrivateRoute → AdminRoute 가 먼저 한다.
import '../styles/lds/lds.css';
import '../styles/lds/lds-signature.css';
import '../styles/lds/lds-lumpen.css';
import '../styles/lds/lds-parts-layout.css';
import '../styles/lds/lds-parts-ops.css';
import '../styles/lds/lds-parts-metrics.css';
import '../styles/lds/lds-parts-reports.css';
import '../styles/lds/lds-parts-finance.css';
import '../styles/lds/lds-parts-docs.css';

import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { Button } from '../components/lds/button';
import { Skeleton } from '../components/lds/common';
import { Icon } from '../components/lds/icons';
import { LumpenScope } from '../components/lds/LumpenScope';
import { AppShell, type NavGroup } from '../components/lds/shell';
import { useAuth } from '../context/AuthContext';
import { ADMIN_MENU, adminPath, menuTitle } from './nav';
import { RouterLink } from './RouterLink';

const groups: NavGroup[] = [
  ...ADMIN_MENU.map((g) => ({
    label: g.label,
    items: g.items.map((m) => ({ href: adminPath(m.key), label: m.label, icon: <Icon name={m.icon} /> })),
  })),
  { label: '바로 가기', items: [{ href: '/', label: '사용자 화면', icon: <Icon name="external" /> }] },
];

const brand = (
  <>
    <span className="lds-nav__logo">체인지업</span>
    <span className="lds-nav__sub">럼펜 어드민</span>
  </>
);

export default function AdminLayout() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const shellUser = {
    name: user?.nickname ?? '관리자',
    role: '관리자',
    action: (
      <Button color="light" variant="weak" size="small" onClick={() => logout()}>
        로그아웃
      </Button>
    ),
  };
  return (
    <LumpenScope fonts="swap">
      <AppShell viewport brand={brand} groups={groups} current={pathname} title={menuTitle(pathname)} user={shellUser} linkAs={RouterLink}>
        <Suspense fallback={<Skeleton shape="list" />}>
          <Outlet />
        </Suspense>
      </AppShell>
    </LumpenScope>
  );
}
