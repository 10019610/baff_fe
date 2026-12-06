// M-047 대시보드 — LDS 부품으로 옮김(숫자 칸 · 막대 · 선 · 나눔 막대 · 줄 목록). 부르는 API · 쿼리 키는 옛 화면 그대로.
// 「그램 경제」 카드는 리워드 › 현황으로 옮겼다(설계 specs/2026-12-06-admin-lds-design.md §3).
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import { BarChart, LineChart, SegmentedBar, StatTile } from '../lds/charts';
import { Skeleton } from '../lds/common';
import { Text } from '../lds/content';
import { Card, Columns } from '../lds/parts-finance';
import { PageColumn, RowList, Toolbar } from '../lds/parts-metrics';
import {
  Badge,
  DetailSection,
  ListRow,
  Segmented,
  type BadgeTone,
} from '../lds/patterns';
import { Notice } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminStats,
  UserGrowth,
  WeightTrend,
  PlatformDistribution,
  RecentActivity,
} from '../../types/Admin.api.type.ts';

const periods = [
  { value: 'DAILY', label: '일별' },
  { value: 'WEEKLY', label: '주별' },
  { value: 'MONTHLY', label: '월별' },
] as const;

type Period = (typeof periods)[number]['value'];

/** 플랫폼 배지 — 이름 · 톤 */
const PLATFORM_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  TOSS: { label: 'Toss', tone: 'info' },
  ANDROID: { label: 'App', tone: 'positive' },
  WEB: { label: 'Web', tone: 'neutral' },
};

/**
 * 어드민 대시보드 개요
 * - 숫자 칸 4개 (총 사용자 / 이번 주 신규 / 활성 배틀 / 총 리뷰)
 * - 사용자 증가 막대 + 체중 기록 추이 선 (기간 선택)
 * - 플랫폼 분포 나눔 막대 + 최근 활동
 */
const AdminOverview = () => {
  const [userGrowthPeriod, setUserGrowthPeriod] = useState<Period>('DAILY');
  const [weightTrendPeriod, setWeightTrendPeriod] = useState<Period>('DAILY');

  const {
    data: stats,
    isLoading: loadingStats,
    isError: errorStats,
  } = useQuery<AdminStats>({
    queryKey: ['admin', 'stats'],
    queryFn: () => adminApi.getStats().then((res) => res.data),
  });

  const {
    data: userGrowth,
    isLoading: loadingUserGrowth,
    isError: errorUserGrowth,
  } = useQuery<UserGrowth[]>({
    queryKey: ['admin', 'userGrowth', userGrowthPeriod],
    queryFn: () =>
      adminApi.getUserGrowth(userGrowthPeriod).then((res) => res.data),
  });

  const {
    data: weightTrend,
    isLoading: loadingWeightTrend,
    isError: errorWeightTrend,
  } = useQuery<WeightTrend[]>({
    queryKey: ['admin', 'weightTrend', weightTrendPeriod],
    queryFn: () =>
      adminApi.getWeightTrend(weightTrendPeriod).then((res) => res.data),
  });

  const {
    data: platformDist,
    isLoading: loadingPlatform,
    isError: errorPlatform,
  } = useQuery<PlatformDistribution[]>({
    queryKey: ['admin', 'platformDistribution'],
    queryFn: () => adminApi.getPlatformDistribution().then((res) => res.data),
  });

  const {
    data: recentActivities,
    isLoading: loadingActivities,
    isError: errorActivities,
  } = useQuery<RecentActivity[]>({
    queryKey: ['admin', 'recentActivities'],
    queryFn: () => adminApi.getRecentActivities().then((res) => res.data),
  });

  const kpis = [
    { title: '총 사용자', value: stats?.totalUsers ?? 0 },
    { title: '이번 주 신규', value: stats?.newUsersThisWeek ?? 0 },
    { title: '활성 배틀', value: stats?.activeBattles ?? 0 },
    { title: '총 리뷰', value: stats?.totalReviews ?? 0 },
  ];

  if (loadingStats) {
    return <Skeleton shape="detail" />;
  }

  if (errorStats) {
    return (
      <PageColumn title="대시보드">
        <LoadError />
      </PageColumn>
    );
  }

  return (
    <PageColumn
      title="대시보드"
      description="가입 · 대결 · 기록 흐름을 한눈에 봐요"
    >
      <Columns layout="quarter">
        {kpis.map((kpi) => (
          <Card key={kpi.title}>
            <StatTile label={kpi.title} value={kpi.value.toLocaleString()} />
          </Card>
        ))}
      </Columns>

      <Columns layout="wide-narrow">
        <Card label="사용자 증가 추이">
          <Toolbar align="end">
            <PeriodSelector
              name="user-growth-period"
              label="사용자 증가 기간"
              onChange={setUserGrowthPeriod}
            />
          </Toolbar>
          <Loadable loading={loadingUserGrowth} error={errorUserGrowth}>
            <BarChart
              title="사용자 증가 추이"
              unit="명"
              data={(userGrowth ?? []).map((d) => ({
                label: d.label,
                value: d.count,
              }))}
            />
          </Loadable>
        </Card>

        <Card label="플랫폼 분포">
          <Loadable loading={loadingPlatform} error={errorPlatform}>
            <SegmentedBar
              title="플랫폼 분포"
              unit="명"
              parts={(platformDist ?? []).map((d) => ({
                name: d.platform,
                value: d.count,
              }))}
            />
          </Loadable>
        </Card>
      </Columns>

      <Columns layout="wide-narrow">
        <Card label="체중 기록 추이">
          <Toolbar align="end">
            <PeriodSelector
              name="weight-trend-period"
              label="체중 기록 기간"
              onChange={setWeightTrendPeriod}
            />
          </Toolbar>
          <Loadable loading={loadingWeightTrend} error={errorWeightTrend}>
            <LineChart
              title="체중 기록 추이"
              unit="건"
              x={(weightTrend ?? []).map((d) => d.label)}
              series={[
                {
                  name: '체중 기록 수',
                  values: (weightTrend ?? []).map((d) => d.count),
                },
              ]}
            />
          </Loadable>
        </Card>

        <DetailSection title="최근 활동">
          <Loadable loading={loadingActivities} error={errorActivities}>
            {recentActivities?.length ? (
              <RowList label="최근 활동">
                {recentActivities.map((activity, index) => {
                  const badge = activity.platform
                    ? PLATFORM_BADGE[activity.platform]
                    : undefined;
                  return (
                    <ListRow
                      key={index}
                      flush
                      dense
                      title={activity.message}
                      meta={formatRelativeTime(activity.timestamp)}
                      trailing={
                        badge ? (
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        ) : undefined
                      }
                    />
                  );
                })}
              </RowList>
            ) : (
              <Text tone="sub">최근 활동이 없어요</Text>
            )}
          </Loadable>
        </DetailSection>
      </Columns>
    </PageColumn>
  );
};

export default AdminOverview;

// ── 내부 부품 ──

/** 기간 고르기 — 알약 셋(일별 · 주별 · 월별) */
const PeriodSelector = ({
  name,
  label,
  onChange,
}: {
  name: string;
  label: string;
  onChange: (p: Period) => void;
}) => (
  <Segmented
    name={name}
    label={label}
    options={periods}
    defaultValue="DAILY"
    onChange={(v) => onChange(v as Period)}
  />
);

const LoadError = () => (
  <Notice tone="danger" title="데이터를 불러오지 못했어요">
    잠시 뒤 다시 열어 주세요.
  </Notice>
);

/** 불러오는 중이면 뼈대 · 실패면 알림 · 아니면 내용 */
const Loadable = ({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: boolean;
  children: ReactNode;
}) => {
  if (loading) return <Skeleton shape="slot" />;
  if (error) return <LoadError />;
  return <>{children}</>;
};

/** 상대 시간 포맷 (예: "3분 전", "2시간 전", "어제") */
function formatRelativeTime(timestamp: string | null | undefined): string {
  if (!timestamp) return '-';
  const now = new Date();
  const target = new Date(timestamp);
  const diffMs = now.getTime() - target.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return '방금 전';
  if (diffMin < 60) return `${diffMin}분 전`;

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return '어제';
  if (diffDay < 7) return `${diffDay}일 전`;

  return target.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}
