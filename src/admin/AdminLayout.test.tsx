// @vitest-environment jsdom
// M-047 어드민 공통 틀 — 메뉴 12개 · 네 묶음 · 지금 메뉴 표시 · 로그아웃 · 화면 전체 틀.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const logout = vi.fn();
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { nickname: '진' }, logout }),
}));

import AdminLayout from './AdminLayout';
import { ADMIN_MENU, menuTitle } from './nav';

afterEach(cleanup);

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="*" element={<p>본문</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('어드민 메뉴', () => {
  it('네 묶음 · 12개 · 「기능 접근」 없음', () => {
    expect(ADMIN_MENU.map((g) => g.label)).toEqual(['지표', '운영', '광고 · 수익', '설정']);
    const labels = ADMIN_MENU.flatMap((g) => g.items.map((m) => m.label));
    expect(labels).toHaveLength(12);
    expect(labels).not.toContain('기능 접근');
    expect(new Set(ADMIN_MENU.flatMap((g) => g.items.map((m) => m.key))).size).toBe(12);
  });
  it('폰 머리말 제목 = 지금 메뉴 이름', () => {
    expect(menuTitle('/admin/users/12')).toBe('사용자');
    expect(menuTitle('/admin/unknown')).toBe('어드민');
  });
});

describe('AdminLayout', () => {
  it('메뉴 링크가 /admin/<메뉴> 이고 지금 메뉴에 aria-current', () => {
    renderAt('/admin/users/3');
    const side = document.querySelector('.lds-shell__side') as HTMLElement;
    const current = within(side).getByRole('link', { current: 'page' });
    expect(current.getAttribute('href')).toBe('/admin/users');
    expect(within(side).getByRole('link', { name: '대시보드' }).getAttribute('href')).toBe('/admin/overview');
    expect(screen.getByText('본문')).toBeTruthy();
  });
  it('화면 전체 틀(viewport) · 럼펜 층', () => {
    renderAt('/admin/overview');
    expect(document.querySelector('.lds-shell')?.classList.contains('lds-shell--viewport')).toBe(true);
    expect(document.querySelector('.lds-scope')?.getAttribute('data-lds-brand')).toBe('lumpen');
    for (const l of document.querySelectorAll('link[rel="stylesheet"]')) expect(l.hasAttribute('data-precedence')).toBe(false);
  });
  it('앱 이름 「체인지업」을 크게 · 로그아웃을 누르면 logout', () => {
    renderAt('/admin/overview');
    const side = document.querySelector('.lds-shell__side') as HTMLElement;
    expect(within(side).getByText('체인지업').className).toBe('lds-nav__logo');
    fireEvent.click(within(side).getByRole('button', { name: '로그아웃' }));
    expect(logout).toHaveBeenCalledOnce();
  });
});
