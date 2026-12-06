// M-047 광고전략 — LDS 부품으로 옮김(밑줄 탭). 고른 하위 탭은 주소 값 ?tab= 으로 남긴다.
// 「P0 subset」 배지 · 「P1/P2 추가 예정」 안내는 뺐다(설계 specs/2026-12-06-admin-lds-design.md §3).
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';

import { PageColumn } from '../lds/parts-metrics';
import { Tabs } from '../lds/tabs';
import AdMetricAnalysisSubTab from './adStrategy/AdMetricAnalysisSubTab.tsx';
import AdMetricInputSubTab from './adStrategy/AdMetricInputSubTab.tsx';
import AdMetricAiReportSubTab from './adStrategy/AdMetricAiReportSubTab.tsx';

/**
 * 광고전략 — 하위 탭 셋.
 *  분석 (대표가 본다) · 데이터 입력 (대표가 쓴다) · AI 보고용 (대표 → 클과장 복사)
 */
type SubTab = 'analysis' | 'input' | 'aiReport';

const SUB_TABS: { id: SubTab; label: string; content: ReactNode }[] = [
  { id: 'analysis', label: '분석', content: <AdMetricAnalysisSubTab /> },
  { id: 'input', label: '데이터 입력', content: <AdMetricInputSubTab /> },
  { id: 'aiReport', label: 'AI 보고용', content: <AdMetricAiReportSubTab /> },
];

const isSubTab = (v: string | null): v is SubTab =>
  SUB_TABS.some((t) => t.id === v);

const AdminAdStrategyManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab');
  const tab: SubTab = isSubTab(raw) ? raw : 'analysis';

  const choose = (id: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', id);
      return next;
    });
  };

  return (
    <PageColumn
      title="광고전략"
      description="토스 콘솔 값과 앱 기록을 함께 봐요"
    >
      <Tabs
        label="광고전략 구역"
        items={SUB_TABS}
        value={tab}
        onChange={choose}
      />
    </PageColumn>
  );
};

export default AdminAdStrategyManagement;
