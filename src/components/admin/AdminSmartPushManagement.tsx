// M-047 스마트발송 — 발송 지점마다 설정 · 수동 실행 · 최근 이력. 동작(API · 검증)은 옛 화면 그대로, 브라우저 알림은 LDS 잠깐 알림으로.
import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { EmptyState, Skeleton } from '../lds/common';
import { TextArea } from '../lds/common-client';
import { DescriptionList, Panel, Text } from '../lds/content';
import { Inline, PageStack, Stack } from '../lds/parts-finance';
import {
  AmountInput,
  Badge,
  Checkbox,
  DetailSection,
  Field,
  Form,
  PageHead,
  ReportTable,
  TextInput,
  type TableColumn,
} from '../lds/patterns';
import { Dropdown } from '../lds/pickers';
import { Notice, Toast, type ToastTone } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api';

type SmartPushTargetStrategy =
  'ALL_TOSS_USERS' | 'ACTIVE_LAST_7_DAYS_NOT_ATTENDED' | 'BALANCE_OVER_100G';

interface SmartPushConfig {
  id: number;
  pushType: string;
  enabled: boolean;
  title: string;
  body: string;
  deepLink: string;
  thresholdDays: number | null;
  cronExpression: string | null;
  templateCode: string | null;
  targetStrategy: SmartPushTargetStrategy;
}

interface SmartPushHistory {
  id: number;
  userId: number;
  pushType: string;
  apiResponse: string;
  success: boolean;
  regDateTime: string;
}

const PUSH_TYPE_LABELS: Record<string, string> = {
  EXCHANGE_REMINDER: '환전 알림',
  ATTENDANCE_REMINDER: '출석 알림',
};

const STRATEGY_LABELS: Record<SmartPushTargetStrategy, string> = {
  ALL_TOSS_USERS: '토스 유저 전체',
  ACTIVE_LAST_7_DAYS_NOT_ATTENDED: '최근 7일 활동 + 오늘 미출석',
  BALANCE_OVER_100G: '100g 이상 보유',
};

const STRATEGY_OPTIONS = (
  Object.keys(STRATEGY_LABELS) as SmartPushTargetStrategy[]
).map((value) => ({
  value,
  label: STRATEGY_LABELS[value],
}));

/** 기준일 칸이 비었을 때 보이는 값(옛 화면 그대로) */
const DEFAULT_THRESHOLD_DAYS = 7;
const HISTORY_SIZE = 20;

const DEFAULT_CONFIGS: Array<{
  pushType: string;
  title: string;
  body: string;
  deepLink: string;
  thresholdDays: number | null;
  targetStrategy: SmartPushTargetStrategy;
}> = [
  {
    pushType: 'EXCHANGE_REMINDER',
    title: '꺼낼 수 있는 그램이 있어요!',
    body: '모은 그램을 토스포인트로 바꿔보세요.',
    deepLink: '/profile',
    thresholdDays: 7,
    targetStrategy: 'BALANCE_OVER_100G',
  },
  {
    pushType: 'ATTENDANCE_REMINDER',
    title: '오늘 출석체크 아직 안 하셨어요!',
    body: '매일 출석하고 그램 받으세요.',
    deepLink: '/profile',
    thresholdDays: null,
    targetStrategy: 'ACTIVE_LAST_7_DAYS_NOT_ATTENDED',
  },
];

const errorMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data
    ?.message ?? fallback;

const historyColumns: TableColumn<SmartPushHistory>[] = [
  {
    key: 'type',
    label: '종류',
    strong: true,
    cell: (h) => PUSH_TYPE_LABELS[h.pushType] ?? h.pushType,
  },
  { key: 'user', label: '사용자 ID', num: true, cell: (h) => h.userId },
  {
    key: 'success',
    label: '결과',
    cell: (h) => (
      <Badge tone={h.success ? 'positive' : 'danger'}>
        {h.success ? '성공' : '실패'}
      </Badge>
    ),
  },
  { key: 'response', label: '응답', faint: true, cell: (h) => h.apiResponse },
  {
    key: 'at',
    label: '일시',
    faint: true,
    cell: (h) => new Date(h.regDateTime).toLocaleString('ko'),
  },
];

export const AdminSmartPushManagement = () => {
  const queryClient = useQueryClient();
  const [editingType, setEditingType] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<SmartPushConfig>>({});
  const [toast, setToast] = useState<{ text: string; tone: ToastTone } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);

  const { data: configs = [], isLoading } = useQuery<SmartPushConfig[]>({
    queryKey: ['adminSmartPushConfigs'],
    queryFn: () => adminApi.getSmartPushConfigs().then((res) => res.data),
    retry: 1,
  });

  const { data: historyData } = useQuery<{ content: SmartPushHistory[] }>({
    queryKey: ['adminSmartPushHistory'],
    queryFn: () =>
      adminApi
        .getSmartPushHistory({ page: 0, size: HISTORY_SIZE })
        .then((res) => res.data),
    retry: 1,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      pushType,
      data,
    }: {
      pushType: string;
      data: Partial<SmartPushConfig>;
    }) => adminApi.updateSmartPushConfig(pushType, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminSmartPushConfigs'] });
      setEditingType(null);
    },
    onError: (err: unknown) => {
      setToast({
        text: errorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'),
        tone: 'danger',
      });
    },
  });

  const triggerMutation = useMutation({
    mutationFn: (pushType: string) => adminApi.triggerSmartPush(pushType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminSmartPushHistory'] });
      setToast({ text: '스마트발송을 실행했어요', tone: 'positive' });
    },
    onError: (err: unknown) => {
      setToast({
        text: errorMessage(err, '실행하지 못했어요. 다시 시도해 주세요.'),
        tone: 'danger',
      });
    },
  });

  const getConfig = (pushType: string) =>
    configs.find((c) => c.pushType === pushType);

  const handleEdit = (pushType: string) => {
    const existing = getConfig(pushType);
    const defaults = DEFAULT_CONFIGS.find((d) => d.pushType === pushType);
    setEditForm({
      enabled: existing?.enabled ?? false,
      title: existing?.title ?? defaults?.title ?? '',
      body: existing?.body ?? defaults?.body ?? '',
      deepLink: existing?.deepLink ?? defaults?.deepLink ?? '',
      thresholdDays: existing?.thresholdDays ?? defaults?.thresholdDays ?? null,
      templateCode: existing?.templateCode ?? '',
      targetStrategy:
        existing?.targetStrategy ??
        defaults?.targetStrategy ??
        'ALL_TOSS_USERS',
    });
    setEditingType(pushType);
  };

  const handleSave = () => {
    if (!editingType) return;
    updateMutation.mutate({ pushType: editingType, data: editForm });
  };

  const isTemplateCodeBlank =
    !editForm.templateCode || editForm.templateCode.trim() === '';
  const cannotEnable = (editForm.enabled ?? false) && isTemplateCodeBlank;

  const triggerHint = (config?: SmartPushConfig) => {
    if (!config?.templateCode) return '템플릿 코드를 먼저 입력해 주세요';
    if (!config.enabled) return '먼저 켜 주세요';
    return undefined;
  };

  const editPanel = (pushType: string) => (
    <Panel>
      <Form density="compact" onSubmit={(e) => e.preventDefault()}>
        <Field
          id={`${pushType}-template`}
          label="템플릿 코드"
          help="토스 콘솔에서 검수를 마친 템플릿 코드를 적어 주세요. 비어 있으면 켤 수 없어요."
        >
          <TextInput
            id={`${pushType}-template`}
            value={editForm.templateCode ?? ''}
            onChange={(e) =>
              setEditForm({ ...editForm, templateCode: e.target.value })
            }
            placeholder="예: changeup-attendance-reminder"
          />
        </Field>
        <Field id={`${pushType}-target`} label="발송 대상">
          <Dropdown
            id={`${pushType}-target`}
            label="발송 대상"
            options={STRATEGY_OPTIONS}
            value={editForm.targetStrategy ?? 'ALL_TOSS_USERS'}
            onChange={(v) =>
              setEditForm({
                ...editForm,
                targetStrategy: v as SmartPushTargetStrategy,
              })
            }
          />
        </Field>
        <Checkbox
          label="활성화"
          checked={editForm.enabled ?? false}
          onChange={(e) =>
            setEditForm({ ...editForm, enabled: e.target.checked })
          }
        />
        {cannotEnable && (
          <Notice
            tone="danger"
            title="켜려면 템플릿 코드를 먼저 입력해 주세요"
          />
        )}
        <Field id={`${pushType}-title`} label="제목" help="참고용이에요.">
          <TextInput
            id={`${pushType}-title`}
            value={editForm.title ?? ''}
            onChange={(e) =>
              setEditForm({ ...editForm, title: e.target.value })
            }
          />
        </Field>
        <Field id={`${pushType}-body`} label="본문" help="참고용이에요.">
          <TextArea
            id={`${pushType}-body`}
            minRows={2}
            value={editForm.body ?? ''}
            onChange={(e) => setEditForm({ ...editForm, body: e.target.value })}
          />
        </Field>
        <Field id={`${pushType}-link`} label="딥링크">
          <TextInput
            id={`${pushType}-link`}
            value={editForm.deepLink ?? ''}
            onChange={(e) =>
              setEditForm({ ...editForm, deepLink: e.target.value })
            }
          />
        </Field>
        {editForm.targetStrategy === 'BALANCE_OVER_100G' && (
          <Field id={`${pushType}-days`} label="기준일">
            <AmountInput
              id={`${pushType}-days`}
              unit="일"
              value={editForm.thresholdDays ?? DEFAULT_THRESHOLD_DAYS}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  thresholdDays: Number(e.target.value) || 0,
                })
              }
            />
          </Field>
        )}
        <Inline justify="end">
          <Button
            color="light"
            variant="weak"
            onClick={() => setEditingType(null)}
          >
            취소
          </Button>
          <Button
            onClick={handleSave}
            loading={updateMutation.isPending}
            disabled={cannotEnable}
          >
            저장
          </Button>
        </Inline>
      </Form>
    </Panel>
  );

  return (
    <PageStack width="content">
      <PageHead
        title="스마트발송"
        description="토스 미니앱 사용자에게 기능성 푸시를 보내요. 토스 콘솔에서 검수를 마친 템플릿 코드를 입력한 뒤 켜 주세요."
      />

      {isLoading ? (
        <Skeleton shape="detail" rows={2} />
      ) : (
        DEFAULT_CONFIGS.map(({ pushType }) => {
          const config = getConfig(pushType);
          const triggerDisabled =
            !config?.templateCode ||
            !config?.enabled ||
            triggerMutation.isPending;
          return (
            <DetailSection
              key={pushType}
              title={PUSH_TYPE_LABELS[pushType]}
              actions={
                <Inline>
                  <Button
                    color="light"
                    variant="weak"
                    size="small"
                    onClick={() => handleEdit(pushType)}
                  >
                    설정
                  </Button>
                  <Button
                    variant="weak"
                    size="small"
                    onClick={() => triggerMutation.mutate(pushType)}
                    disabled={triggerDisabled}
                    title={triggerHint(config)}
                  >
                    수동 실행
                  </Button>
                </Inline>
              }
            >
              <Stack>
                <Inline>
                  <Badge tone={config?.enabled ? 'positive' : 'neutral'}>
                    {config?.enabled ? '활성' : '비활성'}
                  </Badge>
                  {config && !config.templateCode && (
                    <Badge tone="warning">템플릿 코드 미입력</Badge>
                  )}
                </Inline>
                {config && (
                  <DescriptionList
                    items={[
                      {
                        label: '템플릿 코드',
                        value: config.templateCode || '미입력',
                      },
                      {
                        label: '발송 대상',
                        value:
                          STRATEGY_LABELS[config.targetStrategy] ??
                          config.targetStrategy,
                      },
                      { label: '제목', value: config.title || '미설정' },
                      { label: '딥링크', value: config.deepLink || '미설정' },
                      ...(config.thresholdDays != null &&
                      config.targetStrategy === 'BALANCE_OVER_100G'
                        ? [
                            {
                              label: '기준일',
                              value: `${config.thresholdDays}일`,
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
                {editingType === pushType && editPanel(pushType)}
              </Stack>
            </DetailSection>
          );
        })
      )}

      <DetailSection title="발송 이력">
        <Stack>
          <Text tone="sub" size="sub">
            최근 스마트발송 실행 이력이에요.
          </Text>
          {!historyData?.content?.length ? (
            <EmptyState icon="send" title="아직 발송 이력이 없어요" />
          ) : (
            <ReportTable
              caption="발송 이력"
              columns={historyColumns}
              rows={historyData.content}
              rowKey={(h) => String(h.id)}
            />
          )}
        </Stack>
      </DetailSection>

      <Toast open={toast !== null} onClose={closeToast} tone={toast?.tone}>
        {toast?.text}
      </Toast>
    </PageStack>
  );
};

export default AdminSmartPushManagement;
