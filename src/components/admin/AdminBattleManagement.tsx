// M-047 어드민 대결 — LDS 부품으로만 짠다(위키 lds §14-0-b). API · 쿼리 키 · 상태 거르기 · 쪽 넘기기는 옛 화면 그대로.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { EmptyState, FilterChips, Skeleton } from '../lds/common';
import {
  Badge,
  ListTable,
  PageHead,
  type BadgeTone,
  type TableColumn,
} from '../lds/patterns';
import { Card, PageStack, StatePager } from '../lds/parts-finance';
import { TileGrid, ValueTile } from '../lds/parts-ops';
import { Notice } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminBattleListItem,
  PageResponse,
} from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

const PAGE_SIZE = 20;

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  WAITING: { label: '대기 중', tone: 'warning' },
  IN_PROGRESS: { label: '진행 중', tone: 'info' },
  ENDED: { label: '끝남', tone: 'neutral' },
};

const STATUS_FILTERS = [
  { id: 'ALL', label: '전체' },
  { id: 'WAITING', label: '대기 중' },
  { id: 'IN_PROGRESS', label: '진행 중' },
  { id: 'ENDED', label: '끝남' },
];

function StatusBadge({ status }: { status: string }) {
  const found = STATUS[status];
  return (
    <Badge tone={found?.tone ?? 'neutral'}>{found?.label ?? status}</Badge>
  );
}

const COLUMNS: TableColumn<AdminBattleListItem>[] = [
  { key: 'name', label: '방 이름', strong: true, cell: (b) => b.name },
  { key: 'code', label: '입장 코드', faint: true, cell: (b) => b.entryCode },
  { key: 'host', label: '방장', cell: (b) => b.hostNickname },
  {
    key: 'people',
    label: '참가자',
    num: true,
    cell: (b) => `${b.participantCount} / ${b.maxParticipants}`,
  },
  {
    key: 'status',
    label: '상태',
    cell: (b) => <StatusBadge status={b.status} />,
  },
  { key: 'days', label: '기간', num: true, cell: (b) => `${b.durationDays}일` },
  {
    key: 'bet',
    label: '내기 금액(원)',
    num: true,
    cell: (b) => (b.betAmount ?? 0).toLocaleString(),
  },
  {
    key: 'start',
    label: '시작일',
    faint: true,
    cell: (b) => (b.startDate ? formatDate(b.startDate) : '—'),
  },
  {
    key: 'reg',
    label: '등록일',
    faint: true,
    cell: (b) => formatDate(b.regDateTime),
  },
];

/**
 * 어드민 대결 관리 — 읽기 전용
 * - 서버 쪽 상태 거르기 · 쪽 넘기기(20개씩)
 * - 상태별 숫자는 지금 쪽 기준(옛 화면과 같음)
 */
const AdminBattleManagement = () => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState<number>(0);

  const { data, isLoading, isError, refetch } = useQuery<
    PageResponse<AdminBattleListItem>
  >({
    queryKey: ['admin-battles', statusFilter, page],
    queryFn: () =>
      adminApi
        .getBattles({
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          page,
          size: PAGE_SIZE,
        })
        .then((res) => res.data),
  });

  const battleList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const countOf = (status: string) =>
    battleList.filter((b) => b.status === status).length;

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(0);
  };

  const filtered = statusFilter !== 'ALL';

  let body;
  if (isLoading) body = <Skeleton shape="table" />;
  else if (isError)
    body = (
      <Notice
        tone="danger"
        title="대결 목록을 불러오지 못했어요"
        action={
          <Button
            color="dark"
            variant="text"
            size="small"
            onClick={() => refetch()}
          >
            다시 시도
          </Button>
        }
      />
    );
  else if (battleList.length === 0)
    body = (
      <Card>
        <EmptyState
          icon="arrow-left-right"
          title={filtered ? '조건에 맞는 대결이 없어요' : '아직 대결이 없어요'}
          description={filtered ? '다른 상태를 골라 보세요' : undefined}
        />
      </Card>
    );
  else
    body = (
      <Card padding="none">
        <ListTable
          caption="대결 목록"
          columns={COLUMNS}
          rows={battleList}
          rowKey={(b) => String(b.battleId)}
          narrow={(b) => ({
            title: b.name,
            meta: [
              b.hostNickname,
              `${b.participantCount} / ${b.maxParticipants}명`,
              `${b.durationDays}일`,
              formatDate(b.regDateTime),
            ].join(' · '),
            trailing: <StatusBadge status={b.status} />,
          })}
        />
      </Card>
    );

  return (
    <PageStack>
      <PageHead title="대결" />

      <TileGrid>
        <ValueTile label="전체 대결" value={totalElements.toLocaleString()} />
        <ValueTile
          label="대기 중"
          value={countOf('WAITING').toLocaleString()}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="진행 중"
          value={countOf('IN_PROGRESS').toLocaleString()}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="끝남"
          value={countOf('ENDED').toLocaleString()}
          meta="이 쪽 기준"
        />
      </TileGrid>

      <FilterChips
        label="상태 거르기"
        items={STATUS_FILTERS}
        selected={[statusFilter]}
        onSelect={handleStatusChange}
      />

      {body}

      {totalPages > 1 ? (
        <StatePager
          page={page + 1}
          pageSize={PAGE_SIZE}
          total={totalElements}
          onPage={(p) => setPage(p - 1)}
        />
      ) : null}
    </PageStack>
  );
};

export default AdminBattleManagement;
