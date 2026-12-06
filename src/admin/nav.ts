// M-047 어드민 메뉴 — 네 묶음(지표 → 운영 → 광고 · 수익 → 설정 · HQ 전달 12-06) · 12개.
// 「기능 접근」은 지웠다(스위치가 어디에서도 읽히지 않음 · 설계 specs/2026-12-06-admin-lds-design.md §3).
import type { IconName } from '../components/lds/icons';

export type AdminMenu = { key: string; label: string; icon: IconName };
export type AdminMenuGroup = { label: string; items: AdminMenu[] };

export const ADMIN_BASE = '/admin';
export const ADMIN_HOME = 'overview';

export const ADMIN_MENU: AdminMenuGroup[] = [
  {
    label: '지표',
    items: [
      { key: 'overview', label: '대시보드', icon: 'dashboard' },
      { key: 'ad-strategy', label: '광고전략', icon: 'chart-line' },
    ],
  },
  {
    label: '운영',
    items: [
      { key: 'users', label: '사용자', icon: 'users' },
      { key: 'inquiries', label: '문의', icon: 'inbox' },
      { key: 'battles', label: '대결', icon: 'arrow-left-right' },
      { key: 'reviews', label: '후기', icon: 'pencil' },
      { key: 'notices', label: '공지', icon: 'info' },
      { key: 'history', label: '활동 내역', icon: 'book-open' },
    ],
  },
  {
    label: '광고 · 수익',
    items: [
      { key: 'rewards', label: '리워드', icon: 'coins' },
      { key: 'ads', label: '광고', icon: 'image' },
    ],
  },
  {
    label: '설정',
    items: [
      { key: 'ai', label: 'AI 기능', icon: 'settings' },
      { key: 'smart-push', label: '스마트발송', icon: 'upload' },
    ],
  },
];

export const adminPath = (key: string) => `${ADMIN_BASE}/${key}`;

/** 지금 주소에 맞는 메뉴 이름 — 폰 머리말 제목 */
export function menuTitle(pathname: string): string {
  const key = pathname.slice(ADMIN_BASE.length + 1).split('/')[0];
  const found = ADMIN_MENU.flatMap((g) => g.items).find((m) => m.key === key);
  return found?.label ?? '어드민';
}
