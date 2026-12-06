// M-047 활동 내역 — LDS 부품으로 옮김(밑줄 탭 · 보고서형 표 · 쪽 넘기기). 부르는 API · 쿼리 키 · 쪽 크기는 옛 화면 그대로.
// 고른 하위 탭은 주소 값 ?tab= 으로 남긴다(새로고침 · 뒤로 가기가 탭을 지킨다).
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { Skeleton } from '../lds/common';
import { Text } from '../lds/content';
import { ButtonPager } from '../lds/parts-docs';
import { PageColumn, VStack } from '../lds/parts-metrics';
import { TableCard } from '../lds/parts-reports';
import { Badge, ReportTable, type TableColumn } from '../lds/patterns';
import { Notice } from '../lds/shell';
import { Tabs } from '../lds/tabs';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  LoginHistoryItem,
  WeightHistoryItem,
  PageResponse,
  RewardHistoryItem,
  AttendanceHistoryItem,
  ActivityItem,
  AdminRewardExchange,
} from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

type HistorySubTab =
  'activity' | 'login' | 'weight' | 'reward' | 'exchange' | 'attendance';

const PAGE_SIZE = 20;
const ACTIVITY_PAGE_SIZE = 50;

/* ─────────────────────────────── 공통 표 카드 ─────────────────────────────── */

type Paged<R> =
  { content?: R[]; totalElements?: number; totalPages?: number } | undefined;

/** 제목 · 총 건수 → 표 → 쪽 넘기기. 불러오는 중이면 뼈대 · 실패면 알림. */
function HistoryTable<R>({
  title,
  summary,
  columns,
  rowKey,
  data,
  isLoading,
  isError,
  page,
  pageSize,
  onPage,
  empty,
}: {
  title: string;
  summary?: ReactNode;
  columns: TableColumn<R>[];
  rowKey: (row: R, index: number) => string;
  data: Paged<R>;
  isLoading: boolean;
  isError: boolean;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  empty: string;
}) {
  const list = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const keyed = list.map((row, index) => ({ row, key: rowKey(row, index) }));
  const keyedColumns = columns.map((c) => ({
    ...c,
    cell: (k: { row: R }) => c.cell(k.row),
  }));

  return (
    <VStack>
      <TableCard
        title={title}
        actions={
          <Text tone="sub" size="sub">
            {summary ?? `총 ${totalElements}건`}
          </Text>
        }
      >
        {isLoading ? (
          <Skeleton shape="table" />
        ) : isError ? (
          <Notice tone="danger" title="불러오지 못했어요">
            잠시 뒤 다시 열어 주세요.
          </Notice>
        ) : (
          <ReportTable
            caption={title}
            columns={keyedColumns}
            rows={keyed}
            rowKey={(k) => k.key}
            empty={empty}
          />
        )}
      </TableCard>
      {!isLoading && !isError && totalPages > 1 ? (
        <ButtonPager
          page={page + 1}
          pageSize={pageSize}
          total={totalElements}
          onPage={(p) => onPage(p - 1)}
        />
      ) : null}
    </VStack>
  );
}

/** 사용자 칸 — 닉네임 + 흐린 #번호 */
const UserCell = ({
  nickname,
  userId,
}: {
  nickname: string;
  userId: number | null;
}) => (
  <>
    {nickname}
    {userId != null ? (
      <Text as="span" tone="faint" size="meta">
        {' '}
        #{userId}
      </Text>
    ) : null}
  </>
);

const statusTone = (status: string) =>
  status === 'SUCCESS' ? 'positive' : 'neutral';

/* ─────────────────────────────── 서브탭: 로그인 내역 ─────────────────────────────── */

const LoginHistorySubTab = () => {
  const [page, setPage] = useState<number>(0);
  const { data, isLoading, isError } = useQuery<PageResponse<LoginHistoryItem>>(
    {
      queryKey: ['admin-login-histories', page],
      queryFn: () =>
        adminApi
          .getLoginHistories({ page, size: PAGE_SIZE })
          .then((res) => res.data),
    }
  );
  const columns: TableColumn<LoginHistoryItem>[] = [
    {
      key: 'user',
      label: '사용자',
      cell: (r) => <UserCell nickname={r.nickname} userId={r.userId} />,
    },
    { key: 'agent', label: 'UserAgent', faint: true, cell: (r) => r.userAgent },
    {
      key: 'at',
      label: '로그인 일시',
      cell: (r) => formatDate(r.loginDateTime),
    },
  ];
  return (
    <HistoryTable
      title="로그인 내역"
      columns={columns}
      rowKey={(r) => String(r.id)}
      data={data}
      isLoading={isLoading}
      isError={isError}
      page={page}
      pageSize={PAGE_SIZE}
      onPage={setPage}
      empty="로그인 내역이 없어요"
    />
  );
};

/* ─────────────────────────────── 서브탭: 체중 기록 ─────────────────────────────── */

const WeightHistorySubTab = () => {
  const [page, setPage] = useState<number>(0);
  const { data, isLoading, isError } = useQuery<
    PageResponse<WeightHistoryItem>
  >({
    queryKey: ['admin-weight-histories', page],
    queryFn: () =>
      adminApi
        .getWeightHistories({ page, size: PAGE_SIZE })
        .then((res) => res.data),
  });
  const columns: TableColumn<WeightHistoryItem>[] = [
    {
      key: 'user',
      label: '사용자',
      cell: (r) => <UserCell nickname={r.nickname} userId={r.userId} />,
    },
    {
      key: 'weight',
      label: '체중 (kg)',
      num: true,
      cell: (r) => `${r.weight} kg`,
    },
    { key: 'date', label: '기록일', cell: (r) => formatDate(r.recordDate) },
  ];
  return (
    <HistoryTable
      title="체중 기록"
      columns={columns}
      rowKey={(r) => String(r.id)}
      data={data}
      isLoading={isLoading}
      isError={isError}
      page={page}
      pageSize={PAGE_SIZE}
      onPage={setPage}
      empty="체중 기록이 없어요"
    />
  );
};

/* ─────────────────────────────── 서브탭: 활동기록 (통합 timeline) ─────────────────────────────── */

const ACTIVITY_TYPE_LABEL: Record<string, string> = {
  TOSS_POINT_GRANT: '토스포인트',
  REWARD: '리워드',
  SIGNUP: '회원가입',
  WEIGHT: '체중기록',
  GOAL: '목표',
  BATTLE: '대결',
};

const ActivitySubTab = () => {
  const [page, setPage] = useState<number>(0);
  const { data, isLoading, isError } = useQuery<PageResponse<ActivityItem>>({
    queryKey: ['admin-activities', page],
    queryFn: () =>
      adminApi
        .getActivities({ page, size: ACTIVITY_PAGE_SIZE })
        .then((res) => res.data),
  });
  const columns: TableColumn<ActivityItem>[] = [
    {
      key: 'type',
      label: '유형',
      cell: (r) => <Badge>{ACTIVITY_TYPE_LABEL[r.type] ?? r.type}</Badge>,
    },
    {
      key: 'user',
      label: '사용자',
      cell: (r) => <UserCell nickname={r.nickname} userId={r.userId} />,
    },
    { key: 'summary', label: '내용', cell: (r) => r.summary },
    {
      key: 'at',
      label: '일시',
      cell: (r) => (r.occurredAt ? formatDate(r.occurredAt) : '-'),
    },
  ];
  return (
    <HistoryTable
      title="활동기록"
      summary={`총 ${data?.totalElements ?? 0}건 · 회원가입 · 체중 · 리워드 · 환전 · 목표 · 대결을 모아 봐요`}
      columns={columns}
      rowKey={(r, i) => `${r.type}-${r.refId}-${i}`}
      data={data}
      isLoading={isLoading}
      isError={isError}
      page={page}
      pageSize={ACTIVITY_PAGE_SIZE}
      onPage={setPage}
      empty="활동 기록이 없어요"
    />
  );
};

/* ─────────────────────────────── 서브탭: 리워드 적립 ─────────────────────────────── */

const RewardHistorySubTab = () => {
  const [page, setPage] = useState<number>(0);
  const { data, isLoading, isError } = useQuery<
    PageResponse<RewardHistoryItem>
  >({
    queryKey: ['admin-reward-histories', page],
    queryFn: () =>
      adminApi
        .getRewardHistories({ page, size: PAGE_SIZE })
        .then((res) => res.data),
  });
  const columns: TableColumn<RewardHistoryItem>[] = [
    {
      key: 'user',
      label: '사용자',
      cell: (r) => <UserCell nickname={r.nickname} userId={r.userId} />,
    },
    { key: 'type', label: '리워드 타입', cell: (r) => r.rewardType },
    { key: 'amount', label: '금액', num: true, cell: (r) => r.amount },
    {
      key: 'status',
      label: '상태',
      cell: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge>,
    },
    { key: 'at', label: '일시', cell: (r) => formatDate(r.regDateTime) },
  ];
  return (
    <HistoryTable
      title="리워드 적립 내역"
      columns={columns}
      rowKey={(r) => String(r.id)}
      data={data}
      isLoading={isLoading}
      isError={isError}
      page={page}
      pageSize={PAGE_SIZE}
      onPage={setPage}
      empty="적립 내역이 없어요"
    />
  );
};

/* ─────────────────────────────── 서브탭: 환전 내역 ─────────────────────────────── */

const ExchangeHistorySubTab = () => {
  const [page, setPage] = useState<number>(0);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-exchanges', page],
    queryFn: () =>
      adminApi
        .getRewardExchanges({ page, size: PAGE_SIZE })
        .then((res) => res.data),
  });
  const columns: TableColumn<AdminRewardExchange>[] = [
    {
      key: 'user',
      label: '사용자',
      cell: (r) => <UserCell nickname={r.nickname} userId={r.userId} />,
    },
    {
      key: 'piece',
      label: '차감 그램',
      num: true,
      cell: (r) => `${r.pieceAmount}g`,
    },
    {
      key: 'point',
      label: '지급 토스포인트',
      num: true,
      cell: (r) => `${r.exchangeAmount}원`,
    },
    {
      key: 'status',
      label: '상태',
      cell: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge>,
    },
    { key: 'at', label: '일시', cell: (r) => formatDate(r.regDateTime) },
  ];
  return (
    <HistoryTable
      title="환전 내역"
      columns={columns}
      rowKey={(r) => String(r.exchangeId)}
      data={data as Paged<AdminRewardExchange>}
      isLoading={isLoading}
      isError={isError}
      page={page}
      pageSize={PAGE_SIZE}
      onPage={setPage}
      empty="환전 내역이 없어요"
    />
  );
};

/* ─────────────────────────────── 서브탭: 출석 내역 ─────────────────────────────── */

const AttendanceHistorySubTab = () => {
  const [page, setPage] = useState<number>(0);
  const { data, isLoading, isError } = useQuery<
    PageResponse<AttendanceHistoryItem>
  >({
    queryKey: ['admin-attendance-histories', page],
    queryFn: () =>
      adminApi
        .getAttendanceHistories({ page, size: PAGE_SIZE })
        .then((res) => res.data),
  });
  const columns: TableColumn<AttendanceHistoryItem>[] = [
    {
      key: 'user',
      label: '사용자',
      cell: (r) => <UserCell nickname={r.nickname} userId={r.userId} />,
    },
    { key: 'date', label: '출석일', cell: (r) => r.attendanceDate },
    {
      key: 'streak',
      label: '연속',
      num: true,
      cell: (r) => `${r.streakCount}일`,
    },
    { key: 'at', label: '등록일시', cell: (r) => formatDate(r.regDateTime) },
  ];
  return (
    <HistoryTable
      title="출석 내역"
      columns={columns}
      rowKey={(r) => String(r.id)}
      data={data}
      isLoading={isLoading}
      isError={isError}
      page={page}
      pageSize={PAGE_SIZE}
      onPage={setPage}
      empty="출석 내역이 없어요"
    />
  );
};

/* ─────────────────────────────── 메인 ─────────────────────────────── */

const SUB_TABS: { id: HistorySubTab; label: string; content: ReactNode }[] = [
  { id: 'activity', label: '활동기록', content: <ActivitySubTab /> },
  { id: 'login', label: '로그인 내역', content: <LoginHistorySubTab /> },
  { id: 'weight', label: '체중 기록', content: <WeightHistorySubTab /> },
  { id: 'reward', label: '리워드 적립', content: <RewardHistorySubTab /> },
  { id: 'exchange', label: '환전 내역', content: <ExchangeHistorySubTab /> },
  {
    id: 'attendance',
    label: '출석 내역',
    content: <AttendanceHistorySubTab />,
  },
];

const isSubTab = (v: string | null): v is HistorySubTab =>
  SUB_TABS.some((t) => t.id === v);

/**
 * 어드민 활동 내역 — 하위 탭 6개(활동기록 · 로그인 · 체중 · 리워드 · 환전 · 출석) · 서버 쪽 넘기기.
 */
const AdminHistoryManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab');
  const tab: HistorySubTab = isSubTab(raw) ? raw : 'activity';

  const choose = (id: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', id);
      return next;
    });
  };

  return (
    <PageColumn title="활동 내역" description="사용자 기록을 종류별로 봐요">
      <Tabs
        label="활동 내역 종류"
        items={SUB_TABS}
        value={tab}
        onChange={choose}
      />
    </PageColumn>
  );
};

export default AdminHistoryManagement;
