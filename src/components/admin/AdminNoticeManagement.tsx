// M-047 공지 — 수 세 칸 · 공지 줄(게시 스위치 · 수정 · 삭제) · 쓰기 · 고치기 모달 · 지우기 확인 창. 동작(API · 검증)은 옛 화면 그대로.
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { Skeleton } from '../lds/common';
import { Switch, TextArea } from '../lds/common-client';
import { ConfirmDialog, Modal } from '../lds/overlay';
import { PageStack } from '../lds/parts-finance';
import { Cluster, RowCard, TileGrid, ValueTile } from '../lds/parts-ops';
import {
  DetailSection,
  Field,
  Form,
  ListRow,
  PageHead,
  TextInput,
} from '../lds/patterns';
import { Notice } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api.ts';
import type { NoticeItem } from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

/** 쓰기 · 고치기 모달의 본문 칸 처음 높이(줄) */
const BODY_ROWS = 8;

const AdminNoticeManagement = () => {
  const queryClient = useQueryClient();

  // 쓰기 모달
  const [showCreateDialog, setShowCreateDialog] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newContent, setNewContent] = useState<string>('');

  // 고치기 모달
  const [editingItem, setEditingItem] = useState<NoticeItem | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editContent, setEditContent] = useState<string>('');

  // 지우기 확인 창
  const [deleting, setDeleting] = useState<NoticeItem | null>(null);

  const { data, isLoading, isError } = useQuery<NoticeItem[]>({
    queryKey: ['admin-notices'],
    queryFn: () => adminApi.getNotices().then((res) => res.data),
  });

  const noticeList = data ?? [];

  const createMutation = useMutation({
    mutationFn: ({ title, content }: { title: string; content: string }) =>
      adminApi.createNotice(title, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notices'] });
      resetCreateForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: { title?: string; content?: string; isActive?: boolean };
    }) => adminApi.updateNotice(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notices'] });
      setEditingItem(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteNotice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notices'] });
    },
  });

  const activeCount = noticeList.filter((n) => n.isActive).length;

  const resetCreateForm = () => {
    setShowCreateDialog(false);
    setNewTitle('');
    setNewContent('');
  };

  const handleCreate = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    createMutation.mutate({
      title: newTitle.trim(),
      content: newContent.trim(),
    });
  };

  const startEdit = (item: NoticeItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditContent(item.content);
  };

  const saveEdit = () => {
    if (!editingItem) return;
    updateMutation.mutate({
      id: editingItem.id,
      data: { title: editTitle, content: editContent },
    });
  };

  const toggleActive = (item: NoticeItem) => {
    updateMutation.mutate({ id: item.id, data: { isActive: !item.isActive } });
  };

  const confirmDelete = () => {
    if (!deleting) return;
    deleteMutation.mutate(deleting.id);
    setDeleting(null);
  };

  const list = () => {
    if (isLoading) return <Skeleton shape="list" />;
    if (isError)
      return <Notice tone="danger" title="공지를 불러오지 못했어요" />;
    return (
      <RowCard label="공지 목록" empty="아직 공지가 없어요">
        {noticeList.map((notice) => (
          <ListRow
            key={notice.id}
            title={notice.title}
            meta={`${notice.content} · 등록 ${formatDate(notice.regDateTime)} · 수정 ${formatDate(notice.modDateTime)}`}
            aside={
              <Cluster>
                <Switch
                  label="게시"
                  checked={notice.isActive}
                  onChange={() => toggleActive(notice)}
                />
                <Button
                  variant="text"
                  color="light"
                  size="small"
                  onClick={() => startEdit(notice)}
                >
                  수정
                </Button>
                <Button
                  variant="text"
                  color="danger"
                  size="small"
                  onClick={() => setDeleting(notice)}
                >
                  삭제
                </Button>
              </Cluster>
            }
          />
        ))}
      </RowCard>
    );
  };

  return (
    <PageStack>
      <PageHead
        title="공지"
        description="공지사항을 쓰고 관리해요."
        actions={
          <Button onClick={() => setShowCreateDialog(true)}>
            새 공지 작성
          </Button>
        }
      />

      <TileGrid columns={3}>
        <ValueTile label="전체 공지" value={noticeList.length} />
        <ValueTile label="게시 중" value={activeCount} tone="positive" />
        <ValueTile
          label="숨김"
          value={noticeList.length - activeCount}
          tone="faint"
        />
      </TileGrid>

      <DetailSection title="공지 목록">{list()}</DetailSection>

      <Modal
        open={showCreateDialog}
        onClose={resetCreateForm}
        title="새 공지 작성"
        secondary={
          <Button
            color="light"
            size="large"
            display="block"
            onClick={resetCreateForm}
          >
            취소
          </Button>
        }
        primary={
          <Button
            size="large"
            display="block"
            onClick={handleCreate}
            loading={createMutation.isPending}
            disabled={!newTitle.trim() || !newContent.trim()}
          >
            등록
          </Button>
        }
      >
        <Form density="compact" onSubmit={(e) => e.preventDefault()}>
          <Field id="notice-new-title" label="제목">
            <TextInput
              id="notice-new-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="공지 제목을 입력해 주세요"
            />
          </Field>
          <Field id="notice-new-content" label="본문">
            <TextArea
              id="notice-new-content"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="공지 본문을 입력해 주세요"
              minRows={BODY_ROWS}
            />
          </Field>
        </Form>
      </Modal>

      <Modal
        open={editingItem !== null}
        onClose={() => setEditingItem(null)}
        title="공지 수정"
        secondary={
          <Button
            color="light"
            size="large"
            display="block"
            onClick={() => setEditingItem(null)}
          >
            취소
          </Button>
        }
        primary={
          <Button
            size="large"
            display="block"
            onClick={saveEdit}
            loading={updateMutation.isPending}
          >
            저장
          </Button>
        }
      >
        <Form density="compact" onSubmit={(e) => e.preventDefault()}>
          <Field id="notice-edit-title" label="제목">
            <TextInput
              id="notice-edit-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="공지 제목을 입력해 주세요"
            />
          </Field>
          <Field id="notice-edit-content" label="본문">
            <TextArea
              id="notice-edit-content"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder="공지 본문을 입력해 주세요"
              minRows={BODY_ROWS}
            />
          </Field>
        </Form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="이 공지를 지울까요?"
        description={
          deleting
            ? `「${deleting.title}」 공지가 사라지고 되돌릴 수 없어요.`
            : undefined
        }
        confirmLabel="지우기"
        destructive
        busy={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </PageStack>
  );
};

export default AdminNoticeManagement;
