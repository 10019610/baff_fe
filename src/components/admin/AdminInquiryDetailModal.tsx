// M-047 어드민 문의 상세 모달 — LDS 부품으로만 짠다(위키 lds §14-0-b). API · 쿼리 키 · 무효화는 옛 화면 그대로.
// 실패 알림은 브라우저 알림 창 대신 LDS 잠깐 알림(Toast).
import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { EmptyState, Skeleton } from '../lds/common';
import { TextArea } from '../lds/common-client';
import { DescriptionList, Panel, Text } from '../lds/content';
import { Modal } from '../lds/overlay';
import { Badge, DetailSection, Field, type BadgeTone } from '../lds/patterns';
import { Inline, PlainText, Stack } from '../lds/parts-finance';
import { Dropdown } from '../lds/pickers';
import { Toast } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminInquiryDetail,
  InquiryReplyItem,
} from '../../types/Admin.api.type.ts';
import { formatDateTime } from '../../utils/DateUtil.ts';

// ── 문의 유형 · 상태 표시(목록 화면도 쓴다) ──
type Tag = { label: string; tone: BadgeTone };

export const INQUIRY_TYPE: Record<string, Tag> = {
  IMPROVEMENT: { label: '개선 요청', tone: 'info' },
  QUESTION: { label: '질문', tone: 'accent' },
  BUG: { label: '버그', tone: 'danger' },
};

export const INQUIRY_STATUS: Record<string, Tag> = {
  RECEIVED: { label: '접수', tone: 'info' },
  IN_PROGRESS: { label: '진행 중', tone: 'warning' },
  ANSWERED: { label: '답변 완료', tone: 'positive' },
  CLOSED: { label: '종료', tone: 'neutral' },
};

export const inquiryTypeLabel = (type: string) =>
  INQUIRY_TYPE[type]?.label ?? type;

export function InquiryTypeBadge({ type }: { type: string }) {
  const found = INQUIRY_TYPE[type];
  return <Badge tone={found?.tone ?? 'neutral'}>{found?.label ?? type}</Badge>;
}

export function InquiryStatusBadge({ status }: { status: string }) {
  const found = INQUIRY_STATUS[status];
  return (
    <Badge tone={found?.tone ?? 'neutral'}>{found?.label ?? status}</Badge>
  );
}

const STATUS_OPTIONS = Object.entries(INQUIRY_STATUS).map(([value, t]) => ({
  value,
  label: t.label,
}));

function ReplyItem({ reply }: { reply: InquiryReplyItem }) {
  return (
    <Panel padding="sm">
      <Stack gap="sm">
        <Inline justify="between">
          <Text as="span" weight="bold">
            {reply.adminNickname}
          </Text>
          <Text as="span" tone="faint" size="meta">
            {formatDateTime(reply.regDateTime)}
          </Text>
        </Inline>
        <PlainText>{reply.content}</PlainText>
      </Stack>
    </Panel>
  );
}

interface AdminInquiryDetailModalProps {
  inquiryId: number;
  open: boolean;
  onClose: () => void;
}

/**
 * 어드민 문의 상세 + 답변 모달
 * - 문의 내용 · 작성자 · 작성일 · 답변 목록(시간순)
 * - 답변 쓰기 · 상태 바꾸기
 */
const AdminInquiryDetailModal = ({
  inquiryId,
  open,
  onClose,
}: AdminInquiryDetailModalProps) => {
  const [replyContent, setReplyContent] = useState<string>('');
  const [failText, setFailText] = useState('');
  const [failOpen, setFailOpen] = useState(false);
  const closeFail = useCallback(() => setFailOpen(false), []);
  const fail = (text: string) => {
    setFailText(text);
    setFailOpen(true);
  };

  const queryClient = useQueryClient();

  const { data: inquiry, isLoading } = useQuery<AdminInquiryDetail>({
    queryKey: ['adminInquiryDetail', inquiryId],
    queryFn: async () => {
      const response = await adminApi.getInquiryDetail(inquiryId);
      return response.data;
    },
    enabled: open && inquiryId > 0,
  });

  const replyMutation = useMutation({
    mutationFn: (content: string) =>
      adminApi.replyToInquiry(inquiryId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['adminInquiryDetail', inquiryId],
      });
      queryClient.invalidateQueries({ queryKey: ['adminInquiries'] });
      setReplyContent('');
    },
    onError: () => fail('답변을 등록하지 못했어요. 다시 시도해 주세요'),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) =>
      adminApi.updateInquiryStatus(inquiryId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['adminInquiryDetail', inquiryId],
      });
      queryClient.invalidateQueries({ queryKey: ['adminInquiries'] });
    },
    onError: () => fail('상태를 바꾸지 못했어요. 다시 시도해 주세요'),
  });

  const handleSubmitReply = () => {
    const trimmed = replyContent.trim();
    if (trimmed) {
      replyMutation.mutate(trimmed);
    }
  };

  const handleStatusChange = (newStatus: string) => {
    if (newStatus !== inquiry?.inquiryStatus) statusMutation.mutate(newStatus);
  };

  let body;
  if (isLoading) body = <Skeleton shape="slot" rows={4} />;
  else if (!inquiry)
    body = (
      <EmptyState
        icon="inbox"
        title="문의를 찾을 수 없어요"
        description="목록에서 다시 골라 주세요"
      />
    );
  else
    body = (
      <Stack>
        <Inline>
          <InquiryTypeBadge type={inquiry.inquiryType} />
          <InquiryStatusBadge status={inquiry.inquiryStatus} />
        </Inline>
        <DescriptionList
          items={[
            {
              label: '작성자',
              value: inquiry.email
                ? `${inquiry.nickname} (${inquiry.email})`
                : inquiry.nickname,
            },
            { label: '작성일', value: formatDateTime(inquiry.regDateTime) },
          ]}
        />
        <Field id="inquiry-status" label="상태">
          <Dropdown
            id="inquiry-status"
            label="상태"
            ariaLabel="상태"
            options={STATUS_OPTIONS}
            value={inquiry.inquiryStatus}
            onChange={handleStatusChange}
            disabled={statusMutation.isPending}
          />
        </Field>
        <DetailSection title="문의 내용" level="sub">
          <Panel>
            <PlainText>{inquiry.content}</PlainText>
          </Panel>
        </DetailSection>
        <DetailSection
          title={`답변 ${inquiry.replies?.length ?? 0}개`}
          level="sub"
        >
          {inquiry.replies && inquiry.replies.length > 0 ? (
            <Stack gap="sm">
              {inquiry.replies.map((reply) => (
                <ReplyItem key={reply.replyId} reply={reply} />
              ))}
            </Stack>
          ) : (
            <Text tone="faint">아직 답변이 없어요</Text>
          )}
        </DetailSection>
        <Field id="inquiry-reply" label="답변 쓰기">
          <TextArea
            id="inquiry-reply"
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder="답변을 적어 주세요"
          />
        </Field>
      </Stack>
    );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="wide"
        title={inquiry?.title ?? '문의'}
        secondary={
          <Button color="light" size="large" display="block" onClick={onClose}>
            닫기
          </Button>
        }
        primary={
          inquiry ? (
            <Button
              size="large"
              display="block"
              loading={replyMutation.isPending}
              loadingLabel="답변을 등록하는 중"
              disabled={!replyContent.trim()}
              onClick={handleSubmitReply}
            >
              답변 등록
            </Button>
          ) : undefined
        }
      >
        {body}
      </Modal>
      <Toast open={failOpen} onClose={closeFail} tone="danger">
        {failText}
      </Toast>
    </>
  );
};

export default AdminInquiryDetailModal;
