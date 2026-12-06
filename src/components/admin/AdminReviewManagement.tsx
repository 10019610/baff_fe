// M-047 어드민 후기 — LDS 부품으로만 짠다(위키 lds §14-0-b). API · 쿼리 키 · 쪽 넘기기 · 검색은 옛 화면 그대로.
import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { EmptyState, Skeleton } from '../lds/common';
import { ConfirmDialog } from '../lds/overlay';
import {
  Badge,
  ListTable,
  PageHead,
  type BadgeTone,
  type TableColumn,
} from '../lds/patterns';
import {
  Card,
  FilterBar,
  Inline,
  PageStack,
  SearchInput,
  StatePager,
} from '../lds/parts-finance';
import { Notice, Toast, type ToastTone } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminReviewListItem,
  PageResponse,
} from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

const PAGE_SIZE = 20;

const DIFFICULTY: Record<string, { label: string; tone: BadgeTone }> = {
  EASY: { label: '쉬움', tone: 'positive' },
  MEDIUM: { label: '보통', tone: 'warning' },
  HARD: { label: '어려움', tone: 'danger' },
};

function DifficultyBadge({ value }: { value: string }) {
  const found = DIFFICULTY[value];
  return <Badge tone={found?.tone ?? 'neutral'}>{found?.label ?? value}</Badge>;
}

function VisibilityBadge({ isPublic }: { isPublic: boolean }) {
  return isPublic ? <Badge tone="positive">공개</Badge> : <Badge>비공개</Badge>;
}

type ToastState = { text: string; tone: ToastTone };

/**
 * 어드민 후기 관리
 * - 서버 쪽 검색 · 쪽 넘기기(20개씩)
 * - 공개 · 비공개 바꾸기 · 지우기(확인 창)
 */
const AdminReviewManagement = () => {
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [target, setTarget] = useState<AdminReviewListItem | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>({ text: '', tone: 'default' });
  const [toastOpen, setToastOpen] = useState(false);

  const closeToast = useCallback(() => setToastOpen(false), []);
  const showToast = (text: string, tone: ToastTone = 'default') => {
    setToast({ text, tone });
    setToastOpen(true);
  };

  const { data, isLoading, isError, refetch } = useQuery<
    PageResponse<AdminReviewListItem>
  >({
    queryKey: ['admin-reviews', searchTerm, page],
    queryFn: () =>
      adminApi
        .getReviews({
          search: searchTerm || undefined,
          page,
          size: PAGE_SIZE,
        })
        .then((res) => res.data),
  });

  const reviewList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const visibilityMutation = useMutation({
    mutationFn: ({ id, isPublic }: { id: number; isPublic: boolean }) =>
      adminApi.updateReviewVisibility(id, isPublic),
    onSuccess: (_res, { isPublic }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      showToast(isPublic ? '후기를 공개했어요' : '후기를 숨겼어요', 'positive');
    },
    onError: () =>
      showToast('공개 여부를 바꾸지 못했어요. 다시 시도해 주세요', 'danger'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      showToast('후기를 지웠어요', 'positive');
    },
    onError: () =>
      showToast('후기를 지우지 못했어요. 다시 시도해 주세요', 'danger'),
    onSettled: () => setConfirmOpen(false),
  });

  const handleSearch = () => {
    setSearchTerm(searchInput);
    setPage(0);
  };

  const askDelete = (review: AdminReviewListItem) => {
    setTarget(review);
    setConfirmOpen(true);
  };

  const columns: TableColumn<AdminReviewListItem>[] = [
    { key: 'title', label: '제목', strong: true, cell: (r) => r.title },
    { key: 'author', label: '작성자', cell: (r) => r.authorNickname },
    {
      key: 'difficulty',
      label: '난이도',
      cell: (r) => <DifficultyBadge value={r.difficulty} />,
    },
    { key: 'diet', label: '다이어트 방법', cell: (r) => r.dietMethods },
    {
      key: 'visibility',
      label: '공개',
      cell: (r) => <VisibilityBadge isPublic={r.isPublic} />,
    },
    {
      key: 'likes',
      label: '좋아요',
      num: true,
      cell: (r) => r.likes.toLocaleString(),
    },
    {
      key: 'comments',
      label: '댓글',
      num: true,
      cell: (r) => r.commentCount.toLocaleString(),
    },
    {
      key: 'date',
      label: '작성일',
      faint: true,
      cell: (r) => formatDate(r.regDateTime),
    },
  ];

  const rowActions = (r: AdminReviewListItem) => (
    <Inline>
      <Button
        color="light"
        variant="weak"
        size="small"
        disabled={visibilityMutation.isPending}
        onClick={() =>
          visibilityMutation.mutate({
            id: r.reviewId,
            isPublic: !r.isPublic,
          })
        }
      >
        {r.isPublic ? '숨기기' : '공개하기'}
      </Button>
      <Button
        color="danger"
        variant="text"
        size="small"
        onClick={() => askDelete(r)}
      >
        지우기
      </Button>
    </Inline>
  );

  const filtered = searchTerm !== '';

  let body;
  if (isLoading) body = <Skeleton shape="table" />;
  else if (isError)
    body = (
      <Notice
        tone="danger"
        title="후기를 불러오지 못했어요"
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
  else if (reviewList.length === 0)
    body = (
      <Card>
        <EmptyState
          icon={filtered ? 'search' : 'pencil'}
          title={filtered ? '조건에 맞는 후기가 없어요' : '아직 후기가 없어요'}
          description={filtered ? '다른 말로 찾아 보세요' : undefined}
        />
      </Card>
    );
  else
    body = (
      <Card padding="none">
        <ListTable
          caption="후기 목록"
          columns={columns}
          rows={reviewList}
          rowKey={(r) => String(r.reviewId)}
          rowActions={rowActions}
          narrow={(r) => ({
            title: r.title,
            meta: [
              r.authorNickname,
              r.isPublic ? '공개' : '비공개',
              formatDate(r.regDateTime),
            ].join(' · '),
          })}
        />
      </Card>
    );

  return (
    <PageStack>
      <PageHead
        title="후기"
        description={
          isLoading ? undefined : `전체 ${totalElements.toLocaleString()}개`
        }
      />

      <FilterBar
        label="후기 찾기"
        search={
          <SearchInput
            aria-label="제목 · 작성자 찾기"
            placeholder="제목 · 작성자 찾기"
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

      {body}

      {totalPages > 1 ? (
        <StatePager
          page={page + 1}
          pageSize={PAGE_SIZE}
          total={totalElements}
          onPage={(p) => setPage(p - 1)}
        />
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="이 후기를 지울까요?"
        description={
          target
            ? `「${target.title}」 후기가 사라지고 되돌릴 수 없어요.`
            : undefined
        }
        confirmLabel="지우기"
        destructive
        busy={deleteMutation.isPending}
        onConfirm={() => target && deleteMutation.mutate(target.reviewId)}
        onCancel={() => setConfirmOpen(false)}
      />

      <Toast
        open={toastOpen}
        onClose={closeToast}
        tone={toast.tone}
      >
        {toast.text}
      </Toast>
    </PageStack>
  );
};

export default AdminReviewManagement;
