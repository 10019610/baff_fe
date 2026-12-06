// M-047 어드민 사용자 상세 — LDS 부품으로만 짠다(위키 lds §14-0-b). API · 쿼리 키 · 무효화는 옛 화면 그대로.
// 역할 · 상태 바꾸기는 확인 창을 한 번 거친다(목록 화면과 같은 확인 창 · 이 파일의 UserChangeConfirm).
import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { Avatar, EmptyState, Skeleton } from '../lds/common';
import { DescriptionList } from '../lds/content';
import { ConfirmDialog } from '../lds/overlay';
import { Badge, DetailFrame, DetailSection, PageHead } from '../lds/patterns';
import { Card, Inline, PageStack } from '../lds/parts-finance';
import { TileGrid, ValueTile } from '../lds/parts-ops';
import { Toast, type ToastTone } from '../lds/shell';
import { adminPath } from '../../admin/nav';
import { RouterLink } from '../../admin/RouterLink';
import { adminApi } from '../../services/api/admin.api.ts';
import type { AdminUserDetail as AdminUserDetailType } from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

// ── 사용자 표시 · 바꾸기 확인(목록 화면도 쓴다) ──
const PROVIDER: Record<string, string> = {
  google: '구글',
  kakao: '카카오',
  toss: '토스',
};
const PLATFORM: Record<string, string> = {
  WEB: '웹',
  ANDROID: '안드로이드',
  IOS: 'iOS',
  TOSS: '토스',
};

export const providerLabel = (provider: string) =>
  PROVIDER[provider] ?? provider;
export const platformLabel = (platform: string) =>
  PLATFORM[platform] ?? platform;

export function RoleBadge({ role }: { role: string }) {
  return role === 'ADMIN' ? (
    <Badge tone="accent">관리자</Badge>
  ) : (
    <Badge>일반</Badge>
  );
}

export function UserStatusBadge({ status }: { status: string }) {
  return status === 'ACTIVE' ? (
    <Badge tone="positive">활성</Badge>
  ) : (
    <Badge>비활성</Badge>
  );
}

/** 바꿀 것 — role: USER ↔ ADMIN · status: ACTIVE ↔ INACTIVE */
export type UserChange = {
  kind: 'role' | 'status';
  userId: number;
  nickname: string;
  next: string;
};

export const nextRole = (role: string) => (role === 'ADMIN' ? 'USER' : 'ADMIN');
export const nextStatus = (status: string) =>
  status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
export const roleActionLabel = (role: string) =>
  role === 'ADMIN' ? '일반 사용자로 바꾸기' : '관리자로 바꾸기';
export const statusActionLabel = (status: string) =>
  status === 'ACTIVE' ? '비활성화' : '활성화';

function changeCopy(c: UserChange) {
  if (c.kind === 'role' && c.next === 'ADMIN')
    return {
      title: '관리자로 바꿀까요?',
      description: `${c.nickname} 님이 어드민 화면을 모두 쓸 수 있게 돼요.`,
      label: '관리자로 바꾸기',
    };
  if (c.kind === 'role')
    return {
      title: '일반 사용자로 바꿀까요?',
      description: `${c.nickname} 님은 더 이상 어드민 화면에 들어올 수 없어요.`,
      label: '일반 사용자로 바꾸기',
    };
  if (c.next === 'INACTIVE')
    return {
      title: '이 사용자를 비활성화할까요?',
      description: `${c.nickname} 님의 상태가 비활성으로 바뀌어요. 언제든 다시 활성화할 수 있어요.`,
      label: '비활성화',
    };
  return {
    title: '이 사용자를 활성화할까요?',
    description: `${c.nickname} 님의 상태가 활성으로 바뀌어요.`,
    label: '활성화',
  };
}

export const changeDoneText = (c: UserChange) =>
  c.kind === 'role' ? '권한을 바꿨어요' : '상태를 바꿨어요';

/** 역할 · 상태 바꾸기 확인 창 — 닫히는 동안에도 글이 남게 마지막 change 를 쥔다(부르는 쪽) */
export function UserChangeConfirm({
  change,
  open,
  busy,
  onConfirm,
  onCancel,
}: {
  change: UserChange | null;
  open: boolean;
  busy: boolean;
  onConfirm: (change: UserChange) => void;
  onCancel: () => void;
}) {
  const copy = change
    ? changeCopy(change)
    : { title: '', description: '', label: '바꾸기' };
  return (
    <ConfirmDialog
      open={open}
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.label}
      busy={busy}
      onConfirm={() => change && onConfirm(change)}
      onCancel={onCancel}
    />
  );
}

// ── 상세 화면 ──
interface AdminUserDetailProps {
  userId: number;
}

const BACK = { href: adminPath('users'), label: '사용자 목록' };

/**
 * 어드민 사용자 상세
 * - 프로필 · 활동 숫자 · 조각 잔액
 * - 역할 · 상태 바꾸기(확인 창)
 */
const AdminUserDetail = ({ userId }: AdminUserDetailProps) => {
  const queryClient = useQueryClient();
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

  const { data: userDetail, isLoading } = useQuery<AdminUserDetailType>({
    queryKey: ['admin-user-detail', userId],
    queryFn: () => adminApi.getUserDetail(userId).then((res) => res.data),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-user-detail', userId] });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  };

  const roleMutation = useMutation({
    mutationFn: ({
      targetUserId,
      role,
    }: {
      targetUserId: number;
      role: string;
    }) => adminApi.updateUserRole(targetUserId, role),
    onSuccess: invalidate,
  });

  const statusMutation = useMutation({
    mutationFn: ({
      targetUserId,
      status,
    }: {
      targetUserId: number;
      status: string;
    }) => adminApi.updateUserStatus(targetUserId, status),
    onSuccess: invalidate,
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
      roleMutation.mutate({ targetUserId: c.userId, role: c.next }, done);
    else
      statusMutation.mutate({ targetUserId: c.userId, status: c.next }, done);
  };

  if (isLoading) return <Skeleton shape="detail" />;

  if (!userDetail)
    return (
      <PageStack width="content">
        <PageHead title="사용자" back={BACK} linkAs={RouterLink} />
        <Card>
          <EmptyState
            icon="users"
            title="사용자를 찾을 수 없어요"
            description="목록에서 다시 골라 주세요"
          />
        </Card>
      </PageStack>
    );

  const u = userDetail;
  return (
    <>
      <DetailFrame
        eyebrow="사용자"
        title={u.nickname}
        meta={u.email}
        status={
          <>
            <Avatar
              name={u.nickname}
              src={u.profileImageUrl || undefined}
              size="sm"
            />
            <RoleBadge role={u.role} />
            <UserStatusBadge status={u.status} />
          </>
        }
        back={BACK}
        linkAs={RouterLink}
      >
        <DetailSection title="기본 정보">
          <DescriptionList
            items={[
              { label: '가입일', value: formatDate(u.regDateTime) },
              { label: '가입 경로', value: providerLabel(u.provider) },
              { label: '플랫폼', value: platformLabel(u.platform) },
              { label: '키', value: u.height > 0 ? `${u.height}cm` : '—' },
              {
                label: '조각 잔액',
                value: (u.pieceBalance ?? 0).toLocaleString(),
              },
            ]}
          />
        </DetailSection>

        <TileGrid>
          <ValueTile
            label="체중 기록"
            value={u.totalWeightRecords.toLocaleString()}
          />
          <ValueTile label="목표" value={u.totalGoals.toLocaleString()} />
          <ValueTile label="대결" value={u.totalBattles.toLocaleString()} />
          <ValueTile label="후기" value={u.totalReviews.toLocaleString()} />
        </TileGrid>

        <DetailSection
          title="권한 · 상태"
          actions={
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
          }
        >
          <DescriptionList
            items={[
              { label: '권한', value: <RoleBadge role={u.role} /> },
              { label: '상태', value: <UserStatusBadge status={u.status} /> },
            ]}
          />
        </DetailSection>
      </DetailFrame>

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
    </>
  );
};

export default AdminUserDetail;
