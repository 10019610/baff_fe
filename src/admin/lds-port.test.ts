// M-047 — LDS 로 옮긴 어드민 화면에는 꾸밈 className · 색 값 · alert() · confirm() 이 없다(어드민 위키 lds §14-0-b · 데스크 lds-port.test.ts 모양).
// 남아도 되는 className 은 없다 — 배치도 LDS 배치 부품(Stack · Columns 등)으로 한다. lds-* 클래스만 허용.
// 화면을 옮길 때마다 PORTED 에 그 파일을 더한다(옮기기 전 파일은 아직 shadcn · Tailwind).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..');

export const PORTED: string[] = [
  'admin/AdminLayout.tsx',
  'admin/AdminUsers.tsx',
  'admin/adminRoutes.tsx',
  'admin/nav.ts',
  'admin/RouterLink.tsx',
  'components/admin/AdminUserManagement.tsx',
  'components/admin/AdminUserDetail.tsx',
  'components/admin/AdminInquiryManagement.tsx',
  'components/admin/AdminInquiryDetailModal.tsx',
  'components/admin/AdminBattleManagement.tsx',
  'components/admin/AdminReviewManagement.tsx',
  'components/admin/AdminNoticeManagement.tsx',
  'components/admin/AdminRewardManagement.tsx',
  'components/admin/AdminAdWatchManagement.tsx',
  'components/admin/AdminSelfBannerManagement.tsx',
  'components/admin/AdminAiManagement.tsx',
  'components/admin/AdminSmartPushManagement.tsx',
  'components/admin/AdminOverview.tsx',
  'components/admin/AdminHistoryManagement.tsx',
  'components/admin/AdminAdStrategyManagement.tsx',
  'components/admin/adStrategy/AdMetricAiReportSubTab.tsx',
  'components/admin/adStrategy/AdMetricAnalysisSubTab.tsx',
  'components/admin/adStrategy/AdMetricInputSubTab.tsx',
];

const src = (f: string) => readFileSync(join(SRC, f), 'utf8');

describe('어드민 LDS 화면 — 꾸밈 0 (M-047)', () => {
  it.each(PORTED)('%s 의 className 은 lds-* 뿐', (f) => {
    const classes = [...src(f).matchAll(/className="([^"]*)"/g)].flatMap((m) =>
      m[1].split(/\s+/).filter(Boolean)
    );
    expect(classes.filter((c) => !c.startsWith('lds-'))).toEqual([]);
    expect(src(f)).not.toMatch(/className=\{/);
  });
  it.each(PORTED)('%s 에 색 값 · style 꾸밈이 없다', (f) => {
    expect(src(f)).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(src(f)).not.toMatch(/\bstyle=\{\{/);
  });
  it.each(PORTED)(
    '%s 에 alert() · confirm() · shadcn · Tailwind 부품이 없다',
    (f) => {
      expect(src(f)).not.toMatch(/\b(window\.)?(alert|confirm)\(/);
      expect(src(f)).not.toMatch(
        /components\/ui\/|lucide-react|recharts|react-hot-toast/
      );
    }
  );
});
