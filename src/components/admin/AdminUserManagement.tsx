// M-047 어드민 사용자 목록 — LDS 부품으로만 짠다(위키 lds §14-0-b). API · 쿼리 키 · 검색 · 상태 거르기 · 쪽 넘기기는 옛 화면 그대로.
// 줄을 누르면 상세(/admin/users/:id) · 역할 · 상태 바꾸기는 줄 작업 단추(폰에서도 보임) → 확인 창을 한 번 거친다(상세 화면과 같은 확인 창).
// 「이번 주 신규」 숫자 칸은 지웠다 — 첫 쪽 사용자만 세서 틀린 숫자 · 대시보드에 서버 값이 있다(설계 §3).
import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { Avatar, FilterChips, Skeleton } from '../lds/common';
import { DescriptionList, Text } from '../lds/content';
import {
  DetailSection,
  ListTable,
  PageHead,
  type TableColumn,
} from '../lds/patterns';
import {
  Card,
  Columns,
  FilterBar,
  Inline,
  PageStack,
  SearchInput,
  StatePager,
} from '../lds/parts-finance';
import { TileGrid, ValueTile } from '../lds/parts-ops';
import { Toast, type ToastTone } from '../lds/shell';
import { adminPath } from '../../admin/nav';
import { RouterLink } from '../../admin/RouterLink';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminUserListItem,
  PageResponse,
} from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';
import {
  RoleBadge,
  UserChangeConfirm,
  UserStatusBadge,
  changeDoneText,
  nextRole,
  nextStatus,
  platformLabel,
  providerLabel,
  roleActionLabel,
  statusActionLabel,
  type UserChange,
} from './AdminUserDetail';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { id: 'ALL', label: '전체' },
  { id: 'ACTIVE', label: '활성' },
  { id: 'INACTIVE', label: '비활성' },
];

const PROVIDERS = ['google', 'kakao', 'toss'];
const PLATFORMS = ['WEB', 'ANDROID', 'IOS', 'TOSS'];

const userHref = (u: AdminUserListItem) => `${adminPath('users')}/${u.userId}`;

/**
 * 어드민 사용자 관리
 * - 서버 쪽 상태 거르기 · 검색 · 쪽 넘기기(20개씩)
 * - 역할 · 상태 바꾸기(확인 창) · 줄을 누르면 상세
 * - 활성 · 관리자 · 가입 경로 · 플랫폼 숫자는 지금 쪽 기준(옛 화면과 같음)
 */
const AdminUserManagement = () => {
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [change, setChange] = useState<UserChange | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: ToastTone }>({
    text: '',
    tone: 'default',
  });
  const [toastOpen, setToastOpen] = useState(false);
  const closeToast = useCallback(() => setToastOpen(false), []);
  const showToast = (text: string, tone: ToastTone) => {
    setToast({ text, tone });
    setToastOpen(true);
  };

  const { data, isLoading } = useQuery<PageResponse<AdminUserListItem>>({
    queryKey: ['admin-users', statusFilter, searchTerm, page, PAGE_SIZE],
    queryFn: () =>
      adminApi
        .getUsers({
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          search: searchTerm || undefined,
          page,
          size: PAGE_SIZE,
        })
        .then((res) => res.data),
  });

  const userList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: string }) =>
      adminApi.updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: number; status: string }) =>
      adminApi.updateUserStatus(userId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const ask = (next: UserChange) => {
    setChange(next);
    setConfirmOpen(true);
  };

  const apply = (c: UserChange) => {
    const done = {
      onSuccess: () => showToast(changeDoneText(c), 'positive'),
      onError: () => showToast('바꾸지 못했어요. 다시 시도해 주세요', 'danger'),
      onSettled: () => setConfirmOpen(false),
    };
    if (c.kind === 'role')
      roleMutation.mutate({ userId: c.userId, role: c.next }, done);
    else statusMutation.mutate({ userId: c.userId, status: c.next }, done);
  };

  const countBy = (pick: (u: AdminUserListItem) => boolean) =>
    userList.filter(pick).length.toLocaleString();

  const handleSearch = () => {
    setSearchTerm(searchInput);
    setPage(0);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(0);
  };

  const columns: TableColumn<AdminUserListItem>[] = [
    {
      key: 'avatar',
      label: '프로필',
      cell: (u) => (
        <Avatar
          name={u.nickname}
          src={u.profileImageUrl || undefined}
          size="sm"
        />
      ),
    },
    { key: 'nickname', label: '사용자', strong: true, cell: (u) => u.nickname },
    { key: 'email', label: '이메일', faint: true, cell: (u) => u.email },
    { key: 'role', label: '권한', cell: (u) => <RoleBadge role={u.role} /> },
    {
      key: 'provider',
      label: '가입 경로',
      cell: (u) => providerLabel(u.provider),
    },
    {
      key: 'platform',
      label: '플랫폼',
      cell: (u) => platformLabel(u.platform),
    },
    {
      key: 'status',
      label: '상태',
      cell: (u) => <UserStatusBadge status={u.status} />,
    },
    {
      key: 'height',
      label: '키(cm)',
      num: true,
      cell: (u) => (u.height ? String(u.height) : '—'),
    },
    {
      key: 'reg',
      label: '가입일',
      faint: true,
      cell: (u) => formatDate(u.regDateTime),
    },
  ];

  const rowActions = (u: AdminUserListItem) => (
    <Inline>
      <Button
        color="light"
        variant="weak"
        size="small"
        disabled={roleMutation.isPending}
        onClick={() =>
          ask({
            kind: 'role',
            userId: u.userId,
            nickname: u.nickname,
            next: nextRole(u.role),
          })
        }
      >
        {roleActionLabel(u.role)}
      </Button>
      <Button
        color="light"
        variant="weak"
        size="small"
        disabled={statusMutation.isPending}
        onClick={() =>
          ask({
            kind: 'status',
            userId: u.userId,
            nickname: u.nickname,
            next: nextStatus(u.status),
          })
        }
      >
        {statusActionLabel(u.status)}
      </Button>
    </Inline>
  );

  const filtered = statusFilter !== 'ALL' || searchTerm !== '';
  const pageNote = (
    <Text as="span" tone="faint" size="meta">
      이 쪽 기준
    </Text>
  );

  return (
    <PageStack>
      <PageHead title="사용자" />

      <TileGrid columns={3}>
        <ValueTile label="전체 사용자" value={totalElements.toLocaleString()} />
        <ValueTile
          label="활성"
          value={countBy((u) => u.status === 'ACTIVE')}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="관리자"
          value={countBy((u) => u.role === 'ADMIN')}
          meta="이 쪽 기준"
        />
      </TileGrid>

      <Columns>
        <DetailSection title="가입 경로" actions={pageNote}>
          <DescriptionList
            layout="split"
            items={PROVIDERS.map((p) => ({
              label: providerLabel(p),
              value: countBy((u) => u.provider === p),
            }))}
          />
        </DetailSection>
        <DetailSection title="플랫폼" actions={pageNote}>
          <DescriptionList
            layout="split"
            items={PLATFORMS.map((p) => ({
              label: platformLabel(p),
              value: countBy((u) => u.platform === p),
            }))}
          />
        </DetailSection>
      </Columns>

      <FilterBar
        label="사용자 거르기"
        picks={[
          <FilterChips
            key="status"
            label="상태"
            items={STATUS_FILTERS}
            selected={[statusFilter]}
            onSelect={handleStatusChange}
          />,
        ]}
        search={
          <SearchInput
            aria-label="닉네임 · 이메일 찾기"
            placeholder="닉네임 · 이메일 찾기"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
          />
        }
        actions={
          <Button color="light" size="large" onClick={handleSearch}>
            찾기
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton shape="table" />
      ) : (
        <Card padding="none">
          <ListTable
            caption="사용자 목록"
            columns={columns}
            rows={userList}
            rowKey={(u) => String(u.userId)}
            rowHref={userHref}
            rowActions={rowActions}
            narrow={(u) => ({
              title: u.nickname,
              meta: [
                u.email,
                providerLabel(u.provider),
                formatDate(u.regDateTime),
              ]
                .filter(Boolean)
                .join(' · '),
              trailing: <UserStatusBadge status={u.status} />,
            })}
            empty={
              filtered ? '조건에 맞는 사용자가 없어요' : '아직 사용자가 없어요'
            }
            linkAs={RouterLink}
          />
        </Card>
      )}

      {totalPages > 1 ? (
        <StatePager
          page={page + 1}
          pageSize={PAGE_SIZE}
          total={totalElements}
          onPage={(p) => setPage(p - 1)}
        />
      ) : null}

      <UserChangeConfirm
        change={change}
        open={confirmOpen}
        busy={roleMutation.isPending || statusMutation.isPending}
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      />
      <Toast open={toastOpen} onClose={closeToast} tone={toast.tone}>
        {toast.text}
      </Toast>
    </PageStack>
  );
};

export default AdminUserManagement;
