// M-047 리워드 — 하위 탭 「현황」 · 「설정」 둘(주소 ?tab=). 「조각 경제」 · 「통계」(빈 준비 중 화면) · 「환전」(활동 내역 › 환전과 같음)은 지웠다(설계 §3).
// 현황에 대시보드 그램 경제 카드에만 있던 「평균 보유」 · 「환전율」을 옮겼다(getGramEconomySnapshot). 동작(API · 값)은 옛 화면 그대로, 브라우저 알림은 LDS 잠깐 알림으로.
import { useCallback, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { Button } from '../lds/button';
import { EmptyState, Skeleton } from '../lds/common';
import { Switch } from '../lds/common-client';
import { Panel, Text } from '../lds/content';
import { Modal } from '../lds/overlay';
import {
  Columns,
  Inline,
  PageStack,
  StatePager,
  Stack,
} from '../lds/parts-finance';
import { TileGrid, ValueTile } from '../lds/parts-ops';
import {
  AmountInput,
  DetailSection,
  Field,
  Form,
  PageHead,
  ReportTable,
  TextInput,
  type TableColumn,
} from '../lds/patterns';
import { Dropdown } from '../lds/pickers';
import { Toast } from '../lds/shell';
import { Tabs } from '../lds/tabs';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminRewardConfig,
  AdminRewardSummary,
  GramEconomySnapshot,
  PageResponse,
} from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

const PAGE_SIZE = 20;

/** 하위 탭 — 주소 ?tab= 으로 고른다(새로고침해도 그대로) */
const SUB_TABS = [
  { id: 'overview', label: '현황' },
  { id: 'config', label: '설정' },
] as const;
type SubTab = (typeof SUB_TABS)[number]['id'];
const isSubTab = (v: string | null): v is SubTab =>
  SUB_TABS.some((t) => t.id === v);

const formatAmount = (amount: number | null | undefined) =>
  (amount ?? 0).toLocaleString('ko-KR');
/** 숫자 칸 — 빈 칸 · 글자는 0(옛 type=number 칸과 같음) */
const toNumber = (v: string) => Number(v) || 0;

// ── 현황 ──
const RewardOverviewSubTab = () => {
  const {
    data: summary,
    isLoading,
    isError,
  } = useQuery<AdminRewardSummary>({
    queryKey: ['adminRewardSummary'],
    queryFn: () => adminApi.getRewardSummary().then((res) => res.data),
    retry: 1,
  });

  // 대시보드 그램 경제 카드에서 옮긴 두 숫자(평균 보유 · 환전율) — 대시보드와 같은 키
  const { data: gram } = useQuery<GramEconomySnapshot>({
    queryKey: ['admin', 'gramEconomy'],
    queryFn: () => adminApi.getGramEconomySnapshot().then((res) => res.data),
  });

  if (isLoading) return <Skeleton shape="slot" />;

  const gramTiles = gram
    ? [
        <ValueTile
          key="avg"
          label="평균 보유"
          value={`${gram.avgBalance.toLocaleString()}g`}
          meta="보유 유저 기준"
        />,
        <ValueTile
          key="rate"
          label="환전율"
          value={`${gram.exchangeRate.toFixed(2)}%`}
          meta="환전 ÷ 발행"
        />,
      ]
    : [];

  if (isError || !summary) {
    return (
      <Stack>
        <EmptyState
          icon="coins"
          title="아직 데이터가 없어요"
          description="리워드 시스템이 켜지면 여기에 보여요."
        />
        {gramTiles.length > 0 && <TileGrid>{gramTiles}</TileGrid>}
      </Stack>
    );
  }

  return (
    <TileGrid>
      <ValueTile
        label="총 발행 조각"
        value={`${formatAmount(summary.totalIssuedPieces)}개`}
      />
      <ValueTile
        label="총 소각 조각"
        value={`${formatAmount(summary.totalBurnedPieces)}개`}
      />
      <ValueTile
        label="현재 유통량"
        value={`${formatAmount(summary.currentCirculating)}개`}
      />
      <ValueTile
        label="총 환전 금액"
        value={`${formatAmount(summary.totalExchangeAmount)}원`}
      />
      <ValueTile
        label="오늘 발행"
        value={`${formatAmount(summary.todayIssuedPieces)}개`}
      />
      <ValueTile
        label="오늘 소각"
        value={`${formatAmount(summary.todayBurnedPieces)}개`}
      />
      <ValueTile
        label="활성 리워드 유저"
        value={`${summary.activeRewardUsers}명`}
      />
      <ValueTile label="대기 중 환전" value={`${summary.pendingExchanges}건`} />
      {gramTiles}
    </TileGrid>
  );
};

// ── 설정 ──
const REWARD_TYPES = [
  { value: 'WEIGHT_LOG', label: '체중 기록' },
  { value: 'WEIGHT_AD_BONUS', label: '체중 광고 보너스' },
  { value: 'REVIEW', label: '리뷰 작성' },
  { value: 'ATTENDANCE', label: '출석체크' },
  { value: 'ATTENDANCE_STREAK', label: '연속 출석 보너스' },
  { value: 'ATTENDANCE_AD_BONUS', label: '출석 광고 보너스' },
  { value: 'STREAK_WEIGHT', label: '체중 스트릭' },
  { value: 'GOAL_ACHIEVED', label: '목표 달성' },
  { value: 'BATTLE_COMPLETE', label: '대결 완료' },
  { value: 'MISSION_ATTENDANCE_WEEKLY', label: '이번주 출석 미션' },
  { value: 'MISSION_WEIGHT_WEEKLY', label: '이번주 체중기록 미션' },
  { value: 'REVIEW_AD_BONUS', label: '리뷰 광고 보너스' },
  { value: 'SIGNUP_BONUS', label: '가입 축하' },
  { value: 'PROFILE_BONUS', label: '프로필 완성 (키)' },
  { value: 'PROFILE_BONUS_GENDER', label: '프로필 완성 (성별)' },
  { value: 'PROFILE_BONUS_BIRTHDATE', label: '프로필 완성 (생년월일)' },
  { value: 'FIRST_ATTENDANCE_BONUS', label: '첫 출석 프로모션 (토스포인트)' },
  { value: 'WEEKLY_MILESTONE_3', label: '주간 마일스톤 (체중기록 3회)' },
  { value: 'WEEKLY_MILESTONE_5', label: '주간 마일스톤 (체중기록 5회)' },
  { value: 'WEEKLY_MILESTONE_7', label: '주간 마일스톤 (체중기록 7회)' },
  { value: 'FASTING_COMPLETE', label: '간헐적 단식 완료' },
  { value: 'FASTING_AD_BONUS', label: '간헐적 단식 광고 보너스' },
];

const emptyCreateForm = () => ({
  rewardType: 'WEIGHT_LOG',
  amount: 1,
  dailyLimit: 1,
  description: '',
  threshold: 0,
  cooldownMinutes: 0,
  promotionCode: '',
});

const RewardConfigSubTab = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(emptyCreateForm);
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const closeToast = useCallback(() => setFailure(null), []);

  const { data, isLoading, isError } = useQuery<
    PageResponse<AdminRewardConfig>
  >({
    queryKey: ['adminRewardConfigs', page],
    queryFn: () =>
      adminApi
        .getRewardConfigs({ page, size: PAGE_SIZE })
        .then((res) => res.data),
    retry: 1,
  });

  const configList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const handleCreate = async () => {
    setIsSaving(true);
    try {
      await adminApi.createRewardConfig({
        rewardType: formData.rewardType,
        amount: formData.amount,
        dailyLimit: formData.dailyLimit,
        description: formData.description,
        enabled: true,
        ...(formData.rewardType === 'ATTENDANCE_STREAK' &&
        formData.threshold > 0
          ? { threshold: formData.threshold }
          : {}),
        ...(formData.cooldownMinutes > 0
          ? { cooldownMinutes: formData.cooldownMinutes }
          : {}),
        ...(formData.rewardType === 'FIRST_ATTENDANCE_BONUS' &&
        formData.promotionCode.trim()
          ? { promotionCode: formData.promotionCode.trim() }
          : {}),
      });
      queryClient.invalidateQueries({ queryKey: ['adminRewardConfigs'] });
      setShowForm(false);
      setFormData(emptyCreateForm());
    } catch {
      setFailure('설정을 추가하지 못했어요');
    } finally {
      setIsSaving(false);
    }
  };

  const [editing, setEditing] = useState<AdminRewardConfig | null>(null);
  const [editForm, setEditForm] = useState({
    amount: 0,
    dailyLimit: 0,
    description: '',
    threshold: 0,
    promotionCode: '',
  });
  const openEdit = (config: AdminRewardConfig) => {
    setEditing(config);
    setEditForm({
      amount: Number(config.pieceAmount) || 0,
      dailyLimit: 0,
      description: config.description ?? '',
      threshold: 0,
      promotionCode: config.promotionCode ?? '',
    });
  };
  const submitEdit = async () => {
    if (!editing) return;
    try {
      await adminApi.updateRewardConfig(editing.configId, {
        amount: editForm.amount,
        ...(editForm.dailyLimit > 0 ? { dailyLimit: editForm.dailyLimit } : {}),
        description: editForm.description,
        ...(editForm.threshold > 0 ? { threshold: editForm.threshold } : {}),
        promotionCode: editForm.promotionCode.trim() || null,
      });
      await queryClient.refetchQueries({ queryKey: ['adminRewardConfigs'] });
      setEditing(null);
    } catch {
      setFailure('설정을 고치지 못했어요');
    }
  };

  const toggleActive = async (config: AdminRewardConfig) => {
    try {
      await adminApi.updateRewardConfig(config.configId, {
        enabled: !config.active,
      });
      await queryClient.refetchQueries({ queryKey: ['adminRewardConfigs'] });
    } catch {
      setFailure('상태를 바꾸지 못했어요');
    }
  };

  const columns: TableColumn<AdminRewardConfig>[] = [
    {
      key: 'edit',
      label: '',
      cell: (c) => (
        <Button
          variant="weak"
          color="light"
          size="small"
          onClick={() => openEdit(c)}
        >
          수정
        </Button>
      ),
    },
    {
      key: 'type',
      label: '리워드 타입',
      strong: true,
      cell: (c) => c.rewardType,
    },
    {
      key: 'amount',
      label: '조각 수량',
      num: true,
      cell: (c) => `${formatAmount(c.pieceAmount)}개`,
    },
    {
      key: 'promotion',
      label: '프로모션 코드',
      faint: true,
      cell: (c) => c.promotionCode || '-',
    },
    { key: 'desc', label: '설명', cell: (c) => c.description },
    {
      key: 'active',
      label: '상태',
      cell: (c) => (
        <Switch
          label="사용"
          checked={c.active}
          onChange={() => toggleActive(c)}
        />
      ),
    },
    {
      key: 'reg',
      label: '등록일',
      faint: true,
      cell: (c) => formatDate(c.regDateTime),
    },
    {
      key: 'mod',
      label: '수정일',
      faint: true,
      cell: (c) => formatDate(c.modDateTime),
    },
  ];

  const createForm = (
    <Panel>
      <Form density="compact" onSubmit={(e) => e.preventDefault()}>
        <Columns>
          <Field id="reward-new-type" label="리워드 타입">
            <Dropdown
              id="reward-new-type"
              label="리워드 타입"
              options={REWARD_TYPES}
              value={formData.rewardType}
              onChange={(v) => setFormData({ ...formData, rewardType: v })}
            />
          </Field>
          <Field id="reward-new-amount" label="지급량">
            <AmountInput
              id="reward-new-amount"
              unit="g"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: toNumber(e.target.value) })
              }
            />
          </Field>
          <Field id="reward-new-limit" label="일일 제한 횟수">
            <AmountInput
              id="reward-new-limit"
              unit="회"
              value={formData.dailyLimit}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  dailyLimit: toNumber(e.target.value),
                })
              }
            />
          </Field>
          <Field id="reward-new-desc" label="설명">
            <TextInput
              id="reward-new-desc"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="예: 체중 기록 시 1g 지급"
            />
          </Field>
          {formData.rewardType === 'ATTENDANCE_STREAK' && (
            <Field
              id="reward-new-threshold"
              label="연속 출석 기준일"
              help="예: 7회 연속 → 1g, 14회 연속 → 2g"
            >
              <AmountInput
                id="reward-new-threshold"
                unit="일"
                value={formData.threshold}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    threshold: toNumber(e.target.value),
                  })
                }
                placeholder="예: 7 (7일 연속 출석)"
              />
            </Field>
          )}
          {formData.rewardType === 'FIRST_ATTENDANCE_BONUS' && (
            <Field
              id="reward-new-promotion"
              label="토스 프로모션 코드"
              help="비어 있으면 켜 둬도 지급되지 않아요. 토스 승인 뒤 코드를 넣어 주세요."
            >
              <TextInput
                id="reward-new-promotion"
                value={formData.promotionCode}
                onChange={(e) =>
                  setFormData({ ...formData, promotionCode: e.target.value })
                }
                placeholder="토스 콘솔에서 발급받은 promotionCode"
              />
            </Field>
          )}
          {formData.rewardType === 'REVIEW' && (
            <Field
              id="reward-new-cooldown"
              label="쿨타임"
              help="0이면 쿨타임이 없어요. 1440분 = 24시간"
            >
              <AmountInput
                id="reward-new-cooldown"
                unit="분"
                value={formData.cooldownMinutes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    cooldownMinutes: toNumber(e.target.value),
                  })
                }
                placeholder="예: 1440 (24시간)"
              />
            </Field>
          )}
        </Columns>
        <Inline justify="end">
          <Button onClick={handleCreate} loading={isSaving}>
            저장
          </Button>
        </Inline>
      </Form>
    </Panel>
  );

  const list = () => {
    if (isLoading) return <Skeleton shape="table" />;
    if (isError || configList.length === 0) {
      return (
        <EmptyState
          icon="settings"
          title="아직 리워드 규칙이 없어요"
          description="「설정 추가」로 리워드 규칙을 더해 주세요."
        />
      );
    }
    return (
      <Stack>
        <ReportTable
          caption="리워드 설정"
          columns={columns}
          rows={configList}
          rowKey={(c) => String(c.configId)}
        />
        {totalPages > 1 && (
          <StatePager
            page={page + 1}
            pageSize={PAGE_SIZE}
            total={totalElements}
            onPage={(p) => setPage(p - 1)}
          />
        )}
      </Stack>
    );
  };

  return (
    <DetailSection
      title="리워드 설정"
      actions={
        <Button
          variant="weak"
          size="small"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? '취소' : '설정 추가'}
        </Button>
      }
    >
      <Stack>
        <Text tone="sub" size="sub">
          리워드 발급 규칙 목록이에요.
        </Text>
        {showForm && createForm}
        {list()}
      </Stack>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `${editing.rewardType} 수정` : ''}
        description="빈 값은 바꾸지 않아요(설명 · 프로모션 코드는 빼고)."
        secondary={
          <Button
            color="light"
            size="large"
            display="block"
            onClick={() => setEditing(null)}
          >
            취소
          </Button>
        }
        primary={
          <Button size="large" display="block" onClick={submitEdit}>
            저장
          </Button>
        }
      >
        <Form density="compact" onSubmit={(e) => e.preventDefault()}>
          <Field id="reward-edit-amount" label="조각 수량">
            <AmountInput
              id="reward-edit-amount"
              unit="g"
              value={editForm.amount}
              onChange={(e) =>
                setEditForm({ ...editForm, amount: toNumber(e.target.value) })
              }
            />
          </Field>
          <Field
            id="reward-edit-limit"
            label="일일 제한"
            help="0이면 바꾸지 않아요."
          >
            <AmountInput
              id="reward-edit-limit"
              unit="회"
              value={editForm.dailyLimit}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  dailyLimit: toNumber(e.target.value),
                })
              }
            />
          </Field>
          {editing?.rewardType === 'ATTENDANCE_STREAK' && (
            <Field
              id="reward-edit-threshold"
              label="연속 출석 기준일"
              help="0이면 바꾸지 않아요."
            >
              <AmountInput
                id="reward-edit-threshold"
                unit="일"
                value={editForm.threshold}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    threshold: toNumber(e.target.value),
                  })
                }
              />
            </Field>
          )}
          <Field
            id="reward-edit-promotion"
            label="토스 프로모션 코드"
            optional={editing?.rewardType !== 'FIRST_ATTENDANCE_BONUS'}
            help={
              editing?.rewardType === 'FIRST_ATTENDANCE_BONUS'
                ? '이 타입은 꼭 필요해요(토스 콘솔 발급). 비워서 저장하면 코드가 지워져요.'
                : '비워서 저장하면 코드가 지워져요. 토스포인트 직접 지급 타입에만 쓰여요.'
            }
          >
            <TextInput
              id="reward-edit-promotion"
              value={editForm.promotionCode}
              onChange={(e) =>
                setEditForm({ ...editForm, promotionCode: e.target.value })
              }
              placeholder="토스 콘솔에서 발급받은 promotionCode (없으면 비워 두기)"
            />
          </Field>
          <Field id="reward-edit-desc" label="설명">
            <TextInput
              id="reward-edit-desc"
              value={editForm.description}
              onChange={(e) =>
                setEditForm({ ...editForm, description: e.target.value })
              }
            />
          </Field>
        </Form>
      </Modal>
      <Toast open={failure !== null} onClose={closeToast} tone="danger">
        {failure}
      </Toast>
    </DetailSection>
  );
};

// ── 화면 ──
const AdminRewardManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab');
  const tab: SubTab = isSubTab(raw) ? raw : 'overview';

  const choose = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    setSearchParams(next, { replace: true });
  };

  const panels: Record<SubTab, ReactNode> = {
    overview: <RewardOverviewSubTab />,
    config: <RewardConfigSubTab />,
  };

  return (
    <PageStack>
      <PageHead
        title="리워드"
        description="그램(조각) 발행 · 유통 현황과 발급 규칙을 관리해요."
      />
      <Tabs
        label="리워드 구역"
        items={SUB_TABS.map((t) => ({
          id: t.id,
          label: t.label,
          content: panels[t.id],
        }))}
        value={tab}
        onChange={choose}
      />
    </PageStack>
  );
};

export default AdminRewardManagement;
