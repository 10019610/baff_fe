// M-047 광고전략 › 분석 — LDS 부품으로 옮김(값 칸 · 보고서형 표). 부르는 API · 쿼리 키 · 계산은 옛 화면 그대로.
import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Text } from '../../lds/content';
import { Columns } from '../../lds/parts-finance';
import { VStack } from '../../lds/parts-metrics';
import { ValueTile } from '../../lds/parts-ops';
import { TableCard } from '../../lds/parts-reports';
import {
  Badge,
  DetailSection,
  Field,
  ReportTable,
  type TableColumn,
} from '../../lds/patterns';
import { DatePicker } from '../../lds/pickers';
import { api } from '../../../services/api/Api.ts';
import type {
  AdMetricKpi,
  AdMetricDailyTableRow,
} from '../../../types/AdMetric.api.type.ts';
import { getSampleTag, getYesterday } from '../../../utils/AdMetricUtil.ts';
import { addDaysToDateKey } from '../../../utils/DateUtil';

/**
 * 탭 ① 분석 — 값 칸 6장 + 일별 KPI 표 D-7.
 * 활성유저는 raw 명명(어뷰저 필터 전).
 */

/** 일별 KPI 표 범위 — 고른 날 포함 7일 */
const TABLE_RANGE_DAYS = 7;

/** R 노출 기록 · 콘솔 값이 10% 넘게 벌어졌는지 */
const isMismatch = (observed: number, reported: number | null) =>
  reported !== null &&
  Math.abs(observed - reported) > Math.max(1, observed * 0.1);

const slash = (vs: (number | null | undefined)[]) =>
  vs.map((v) => v ?? '-').join('/');

const DAILY_COLUMNS: TableColumn<AdMetricDailyTableRow>[] = [
  {
    key: 'date',
    label: '날짜',
    strong: true,
    cell: (row) => row.metricDate.slice(5),
  },
  {
    key: 'revenue',
    label: '토스수익(R/F/B/I)',
    num: true,
    cell: (row) => {
      const d = row.daily;
      if (!d)
        return (
          <Text as="span" tone="faint">
            미입력
          </Text>
        );
      return slash([
        d.tossRevenueR,
        d.tossRevenueF,
        d.tossRevenueBTotal,
        d.tossRevenueI,
      ]);
    },
  },
  {
    key: 'ecpm',
    label: 'eCPM(R/F/B/I)',
    num: true,
    cell: (row) => {
      const d = row.daily;
      return d
        ? slash([
            d.ecpmRReported,
            d.ecpmFReported,
            d.ecpmBTotalReported,
            d.ecpmIReported,
          ])
        : '-';
    },
  },
  {
    key: 'ctr',
    label: '시청률(R/F/B/I)',
    num: true,
    cell: (row) => {
      const d = row.daily;
      return d
        ? slash([
            d.ctrRReported,
            d.ctrFReported,
            d.ctrBTotalReported,
            d.ctrIReported,
          ])
        : '-';
    },
  },
  {
    key: 'obsR',
    label: '노출 R 기록',
    num: true,
    cell: (row) => row.observedImpressionR,
  },
  {
    key: 'repR',
    label: '노출 R 콘솔',
    num: true,
    cell: (row) => {
      const reportedR = row.daily?.impressionRReported ?? null;
      if (reportedR === null) return '-';
      if (!isMismatch(row.observedImpressionR, reportedR)) return reportedR;
      return (
        <Text as="span" tone="warning">
          {reportedR} ⚠️
        </Text>
      );
    },
  },
  {
    key: 'active',
    label: '활성유저(raw)',
    num: true,
    cell: (row) => row.activeUsersRaw,
  },
  {
    key: 'actions',
    label: '체중/출석/환전',
    num: true,
    cell: (row) => `${row.weightLog}/${row.attendance}/${row.exchange}`,
  },
  {
    key: 'signups',
    label: '신규가입',
    num: true,
    cell: (row) => row.newSignups,
  },
];

const AdMetricAnalysisSubTab = () => {
  const dateId = useId();
  const [date, setDate] = useState<string>(getYesterday());

  const { data: kpi, isLoading } = useQuery<AdMetricKpi>({
    queryKey: ['adMetricKpi', date],
    queryFn: async () => {
      const res = await api.get<AdMetricKpi>('/admin/ad-metrics/kpi', {
        params: { date },
      });
      return res.data;
    },
  });

  const fromDate = addDaysToDateKey(date, -(TABLE_RANGE_DAYS - 1));

  const { data: tableRows } = useQuery<AdMetricDailyTableRow[]>({
    queryKey: ['adMetricDailyTable', fromDate, date],
    queryFn: async () => {
      const res = await api.get<AdMetricDailyTableRow[]>(
        '/admin/ad-metrics/daily-table',
        {
          params: { from: fromDate, to: date },
        }
      );
      return res.data;
    },
  });

  const netProfit =
    kpi?.netProfit !== null && kpi?.netProfit !== undefined
      ? `${kpi.netProfit.toLocaleString()}원`
      : isLoading
        ? '…'
        : '미입력';
  const totalEcpm =
    kpi?.totalEcpm !== null && kpi?.totalEcpm !== undefined
      ? `${kpi.totalEcpm.toLocaleString()}원`
      : '미입력';

  return (
    <VStack>
      <DetailSection
        title="분석 날짜"
        actions={<Badge tone="info">표본 {getSampleTag(date)}</Badge>}
      >
        <Field id={dateId} label="날짜">
          <DatePicker
            id={dateId}
            label="분석 날짜"
            value={date}
            onChange={(v) => v && setDate(v)}
          />
        </Field>
        <Text tone="sub" size="sub">
          비용은 발생주의로 봐요. 그램 발행과 토스포인트 직접 지급만 비용이고,
          환전은 비용이 아니에요. 그램 단가는 1g = 1원으로 가정했어요(A-5 미정).
        </Text>
      </DetailSection>

      <Columns layout="thirds">
        <ValueTile
          label="순손익"
          value={netProfit}
          tone={netProfit === '미입력' ? 'faint' : 'default'}
          meta="토스수익 - 그램발행 × 단가"
        />
        <ValueTile
          label="종합 eCPM (R+F+B+I)"
          value={totalEcpm}
          tone={totalEcpm === '미입력' ? 'faint' : 'default'}
          meta="콘솔 값 합산"
        />
        <ValueTile
          label="활성유저(raw)"
          value={kpi ? `${kpi.activeUsersRaw.toLocaleString()}명` : '…'}
          meta="어뷰저를 거르기 전 값이에요(정책을 정하면 이름을 바꿔요)"
        />
        <ValueTile
          label="핵심 액션"
          value={
            kpi
              ? `체중 ${kpi.coreActions.weightLog} / 출석 ${kpi.coreActions.attendance} / 환전 ${kpi.coreActions.exchange}`
              : '…'
          }
        />
        <ValueTile
          label="실제 가입"
          value={kpi ? `${kpi.newSignups.toLocaleString()}명` : '…'}
        />
        <ValueTile
          label="누적 그램"
          value={
            kpi
              ? `발행 ${kpi.cumulativeGramBalance.totalIssued.toLocaleString()}g / 잔액 ${kpi.cumulativeGramBalance.circulating.toLocaleString()}g / 보유 ${kpi.cumulativeGramBalance.holders.toLocaleString()}명`
              : '…'
          }
        />
      </Columns>

      <TableCard
        title="일별 KPI (최근 7일)"
        actions={
          <Text tone="sub" size="meta">
            R · F 노출은 앱 기록, B · I 노출은 콘솔 값이 기준이에요
          </Text>
        }
      >
        <ReportTable
          caption="일별 KPI (최근 7일)"
          columns={DAILY_COLUMNS}
          rows={tableRows ?? []}
          rowKey={(row) => row.metricDate}
          empty="이 기간에 쌓인 값이 없어요"
        />
      </TableCard>
    </VStack>
  );
};

export default AdMetricAnalysisSubTab;
