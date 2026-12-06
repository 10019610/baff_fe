// M-047 광고 — 하위 탭 넷(시청 통계 · 시청 내역 · 토스광고 설정 · 자체 배너 · 주소 ?tab=). 동작(API · 값)은 옛 화면 그대로, 옛 토스트는 LDS 잠깐 알림으로.
// 토스광고 위치 칸은 저장 단추가 따로 있는 폼이라 켜기는 체크(위키 lds §14-9 · 스위치는 즉시 반영에만) · 리워드 · 전면 비율 막대는 % 숫자 칸으로.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { Button } from '../lds/button';
import { Skeleton } from '../lds/common';
import { Panel, Text } from '../lds/content';
import { Columns, PageStack, StatePager, Stack } from '../lds/parts-finance';
import { Cluster, TileGrid, ValueTile } from '../lds/parts-ops';
import {
  AmountInput,
  Badge,
  Checkbox,
  DetailSection,
  Field,
  Form,
  PageHead,
  ReportTable,
  Segmented,
  TextInput,
  type BadgeTone,
  type TableColumn,
} from '../lds/patterns';
import { Notice, Toast, type ToastTone } from '../lds/shell';
import { Tabs } from '../lds/tabs';
import { adminApi } from '../../services/api/admin.api.ts';
import AdminSelfBannerManagement from './AdminSelfBannerManagement.tsx';
import type {
  AdWatchHistoryItem,
  AdWatchSummary,
  PageResponse,
  TossAdPositionConfig,
} from '../../types/Admin.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';

const PAGE_SIZE = 20;
const RATIO_MAX = 100;

const LOCATION_LABELS: Record<string, string> = {
  HOME_TOP: '홈(대시보드) 상단',
  WEIGHT_TAB_TOP: '체중 탭 상단',
  ANALYSIS_TAB_TOP: '분석 탭 상단',
  REVIEW_TAB_TOP: '후기 탭 상단',
  WEIGHT_RECORD_REWARD: '체중기록 후 리워드',
  ATTENDANCE_RESULT: '출석 완료 페이지',
  EXCHANGE_RESULT: '꺼내기(환전) 완료 페이지',
  WEIGHT_RESULT: '체중기록 완료 페이지',
  MISSION_RESULT: '미션 완료 페이지',
};

/** 하위 탭 — 주소 ?tab= 으로 고른다(새로고침해도 그대로) */
const SUB_TABS = [
  { id: 'stats', label: '시청 통계' },
  { id: 'history', label: '시청 내역' },
  { id: 'tossAdConfig', label: '토스광고 설정' },
  { id: 'selfBanner', label: '자체 배너' },
] as const;
type AdWatchSubTab = (typeof SUB_TABS)[number]['id'];
const isSubTab = (v: string | null): v is AdWatchSubTab =>
  SUB_TABS.some((t) => t.id === v);

const POSITION_LABELS: Record<string, string> = {
  HOME_TOP: '홈(대시보드) 상단',
  WEIGHT_TAB_TOP: '체중 탭 상단',
  ANALYSIS_TAB_TOP: '분석 탭 상단',
  REVIEW_TAB_TOP: '후기 탭 상단',
  WEIGHT_RECORD_REWARD: '체중기록 후 리워드',
  WEIGHT_AD_BONUS: '체중기록 광고 보너스',
  EXCHANGE: '환전',
  ATTENDANCE: '출석체크 하단',
  ATTENDANCE_AD_BONUS: '출석 광고 보너스',
  ATTENDANCE_STREAK_SAVE: '출석 연속 유지 광고',
  BENEFIT_TOP: '혜택 상단',
  BENEFIT: '혜택 카드 사이',
  FASTING_BOTTOM: '간헐적 단식 하단',
  ATTENDANCE_RESULT: '출석 완료 페이지',
  EXCHANGE_RESULT: '꺼내기(환전) 완료 페이지',
  WEIGHT_RESULT: '체중기록 완료 페이지',
  MISSION_RESULT: '미션 완료 페이지',
  FASTING_RESULT: '간헐적 단식 완료 페이지',
  FASTING_AD_BONUS: '간헐적 단식 완료 광고 보너스',
};

const ALL_POSITIONS = Object.keys(POSITION_LABELS);

const getLocationLabel = (location: string) =>
  LOCATION_LABELS[location] ?? location;
/** 숫자 칸 — 빈 칸 · 글자는 0(옛 type=number 칸과 같음) */
const toNumber = (v: string) => Number(v) || 0;
const clampRatio = (v: string) => Math.min(RATIO_MAX, Math.max(0, toNumber(v)));

// ── 시청 통계 ──
const StatsSubTab = () => {
  const {
    data: summary,
    isLoading,
    isError,
  } = useQuery<AdWatchSummary>({
    queryKey: ['admin-ad-watch-summary'],
    queryFn: () => adminApi.getAdWatchSummary().then((res) => res.data),
  });

  if (isLoading) return <Skeleton shape="slot" />;
  if (isError)
    return <Notice tone="danger" title="시청 요약을 불러오지 못했어요" />;

  const locationColumns: TableColumn<{ location: string; count: number }>[] = [
    {
      key: 'location',
      label: '시청 위치',
      strong: true,
      cell: (s) => getLocationLabel(s.location),
    },
    {
      key: 'count',
      label: '횟수',
      num: true,
      cell: (s) => s.count.toLocaleString(),
    },
  ];

  return (
    <Stack>
      <TileGrid>
        <ValueTile
          label="총 시청 수"
          value={(summary?.totalWatchCount ?? 0).toLocaleString()}
        />
        <ValueTile
          label="오늘 시청 수"
          value={(summary?.todayWatchCount ?? 0).toLocaleString()}
        />
        <ValueTile
          label="시청한 유저 수"
          value={(summary?.uniqueUsers ?? 0).toLocaleString()}
        />
        <ValueTile
          label="오늘 시청 유저"
          value={(summary?.todayUniqueUsers ?? 0).toLocaleString()}
        />
      </TileGrid>
      {summary?.locationStats && summary.locationStats.length > 0 && (
        <DetailSection title="위치별 시청 통계">
          <ReportTable
            caption="광고 시청 위치별 횟수"
            columns={locationColumns}
            rows={summary.locationStats}
            rowKey={(s) => s.location}
          />
        </DetailSection>
      )}
    </Stack>
  );
};

// ── 시청 내역 ──
const RESPONSE_LOOK: Record<string, { tone: BadgeTone; label: string }> = {
  COMPLETED: { tone: 'positive', label: '완료' },
  SKIPPED: { tone: 'warning', label: '스킵' },
  FAILED: { tone: 'danger', label: '실패' },
};

const historyColumns: TableColumn<AdWatchHistoryItem>[] = [
  {
    key: 'user',
    label: '사용자',
    strong: true,
    cell: (h) => `${h.nickname} #${h.userId}`,
  },
  {
    key: 'location',
    label: '시청 위치',
    cell: (h) => getLocationLabel(h.watchLocation),
  },
  {
    key: 'response',
    label: '토스 응답',
    cell: (h) => {
      const look = RESPONSE_LOOK[h.tossAdResponse];
      return (
        <Badge tone={look?.tone ?? 'neutral'}>
          {look?.label ?? h.tossAdResponse}
        </Badge>
      );
    },
  },
  {
    key: 'at',
    label: '시청일시',
    faint: true,
    cell: (h) => formatDate(h.regDateTime),
  },
];

const HistorySubTab = () => {
  const [page, setPage] = useState<number>(0);

  const { data, isLoading, isError } = useQuery<
    PageResponse<AdWatchHistoryItem>
  >({
    queryKey: ['admin-ad-watch-history', page],
    queryFn: () =>
      adminApi
        .getAdWatchHistory({ page, size: PAGE_SIZE })
        .then((res) => res.data),
  });

  const historyList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const body = () => {
    if (isLoading) return <Skeleton shape="table" />;
    if (isError)
      return <Notice tone="danger" title="시청 내역을 불러오지 못했어요" />;
    return (
      <Stack>
        <ReportTable
          caption="광고 시청 내역"
          columns={historyColumns}
          rows={historyList}
          rowKey={(h) => String(h.id)}
          empty="아직 시청 내역이 없어요"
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
    <DetailSection title="시청 내역">
      <Stack>
        <Text tone="sub" size="sub">
          광고 시청 내역 {totalElements.toLocaleString()}건이에요.
        </Text>
        {body()}
      </Stack>
    </DetailSection>
  );
};

// ── 토스광고 설정 ──
interface PositionFormState {
  tossAdRatio: number;
  tossAdGroupId: string;
  isTossAdEnabled: boolean;
  tossImageAdGroupId: string;
  tossImageAdRatio: number;
  isTossImageAdEnabled: boolean;
  tossBannerAdGroupId: string;
  tossBannerAdRatio: number;
  isTossBannerAdEnabled: boolean;
  tossInterstitialAdGroupId: string;
  isTossInterstitialAdEnabled: boolean;
  rewardedAdRatio: number;
  rewardedAdGrams: number;
  interstitialAdGrams: number;
  frequencyLimitEnabled: boolean;
  dailyImpressionLimit: number | null;
}

type FieldChange = (
  position: string,
  field: keyof PositionFormState,
  value: string | number | boolean
) => void;

type AdTypeTab = 'smallBanner' | 'imageBanner' | 'reward';

const AD_TYPE_TABS: { value: AdTypeTab; label: string }[] = [
  { value: 'smallBanner', label: '작은배너 광고' },
  { value: 'imageBanner', label: '이미지배너 광고' },
  { value: 'reward', label: '리워드 광고' },
];

const AD_TYPE_POSITIONS: Record<AdTypeTab, string[]> = {
  smallBanner: [
    'HOME_TOP',
    'WEIGHT_TAB_TOP',
    'ANALYSIS_TAB_TOP',
    'REVIEW_TAB_TOP',
    'ATTENDANCE',
    'BENEFIT_TOP',
    'BENEFIT',
  ],
  imageBanner: [
    'ATTENDANCE_RESULT',
    'EXCHANGE_RESULT',
    'WEIGHT_RESULT',
    'MISSION_RESULT',
    'FASTING_RESULT',
  ],
  reward: [
    'WEIGHT_AD_BONUS',
    'EXCHANGE',
    'ATTENDANCE_AD_BONUS',
    'ATTENDANCE_STREAK_SAVE',
    'FASTING_AD_BONUS',
  ],
};

interface AdTypeFieldConfig {
  key: string;
  enabledField: keyof PositionFormState;
  ratioField: keyof PositionFormState;
  groupIdField: keyof PositionFormState;
  enabledLabel: string;
  ratioLabel: string;
  groupIdLabel: string;
  groupIdPlaceholder: string;
}

const AD_TYPE_FIELDS: Record<AdTypeTab, AdTypeFieldConfig> = {
  smallBanner: {
    key: 'banner',
    enabledField: 'isTossBannerAdEnabled',
    ratioField: 'tossBannerAdRatio',
    groupIdField: 'tossBannerAdGroupId',
    enabledLabel: '작은배너 광고 활성화',
    ratioLabel: '작은배너 광고 비율',
    groupIdLabel: '작은배너 광고 그룹 ID',
    groupIdPlaceholder: '작은배너 광고 그룹 ID를 입력해 주세요',
  },
  imageBanner: {
    key: 'image-banner',
    enabledField: 'isTossImageAdEnabled',
    ratioField: 'tossImageAdRatio',
    groupIdField: 'tossImageAdGroupId',
    enabledLabel: '이미지배너 광고 활성화',
    ratioLabel: '이미지배너 광고 비율',
    groupIdLabel: '이미지배너 광고 그룹 ID',
    groupIdPlaceholder: '이미지배너 광고 그룹 ID를 입력해 주세요',
  },
  reward: {
    key: 'reward',
    enabledField: 'isTossAdEnabled',
    ratioField: 'tossAdRatio',
    groupIdField: 'tossAdGroupId',
    enabledLabel: '리워드 광고 활성화',
    ratioLabel: '리워드 광고 비율',
    groupIdLabel: '리워드 광고 그룹 ID',
    groupIdPlaceholder: '리워드 광고 그룹 ID를 입력해 주세요',
  },
};

const IMAGE_AD_FIELDS: AdTypeFieldConfig = {
  key: 'image',
  enabledField: 'isTossImageAdEnabled',
  ratioField: 'tossImageAdRatio',
  groupIdField: 'tossImageAdGroupId',
  enabledLabel: '이미지 광고 활성화',
  ratioLabel: '이미지 광고 비율',
  groupIdLabel: '이미지 광고 그룹 ID',
  groupIdPlaceholder: '이미지 광고 그룹 ID를 입력해 주세요',
};

/** 이미지 광고도 함께 설정할 수 있는 위치 목록 */
const IMAGE_AD_POSITIONS = new Set(['BENEFIT']);

const AdFieldSection = ({
  position,
  state,
  fields,
  onFieldChange,
}: {
  position: string;
  state: PositionFormState;
  fields: AdTypeFieldConfig;
  onFieldChange: FieldChange;
}) => {
  const isEnabled = state[fields.enabledField] as boolean;
  const ratio = state[fields.ratioField] as number;
  const groupId = state[fields.groupIdField] as string;
  const id = `${position}-${fields.key}`;

  return (
    <>
      <Checkbox
        label={fields.enabledLabel}
        checked={isEnabled}
        onChange={(e) =>
          onFieldChange(position, fields.enabledField, e.target.checked)
        }
      />
      <Field id={`${id}-ratio`} label={fields.ratioLabel}>
        <AmountInput
          id={`${id}-ratio`}
          unit="%"
          value={ratio}
          onChange={(e) =>
            onFieldChange(
              position,
              fields.ratioField,
              clampRatio(e.target.value)
            )
          }
        />
      </Field>
      <Field id={`${id}-group`} label={fields.groupIdLabel}>
        <TextInput
          id={`${id}-group`}
          value={groupId}
          onChange={(e) =>
            onFieldChange(position, fields.groupIdField, e.target.value)
          }
          placeholder={fields.groupIdPlaceholder}
        />
      </Field>
    </>
  );
};

const SaveButton = ({
  position,
  onSave,
  isSaving,
}: {
  position: string;
  onSave: (p: string) => void;
  isSaving: boolean;
}) => (
  <Button display="full" onClick={() => onSave(position)} loading={isSaving}>
    저장
  </Button>
);

const PositionCard = ({
  position,
  state,
  fields,
  onFieldChange,
  onSave,
  isSaving,
}: {
  position: string;
  state: PositionFormState;
  fields: AdTypeFieldConfig;
  onFieldChange: FieldChange;
  onSave: (position: string) => void;
  isSaving: boolean;
}) => {
  const isEnabled = state[fields.enabledField] as boolean;
  const hasImageAd = IMAGE_AD_POSITIONS.has(position);
  const isImageEnabled = hasImageAd
    ? (state[IMAGE_AD_FIELDS.enabledField] as boolean)
    : false;

  return (
    <DetailSection
      title={POSITION_LABELS[position]}
      actions={
        <Cluster>
          <Badge tone={isEnabled ? 'positive' : 'neutral'}>
            {isEnabled ? '활성' : '비활성'}
          </Badge>
          {hasImageAd && (
            <Badge tone={isImageEnabled ? 'accent' : 'neutral'}>
              이미지 {isImageEnabled ? '활성' : '비활성'}
            </Badge>
          )}
        </Cluster>
      }
    >
      <Form density="compact" onSubmit={(e) => e.preventDefault()}>
        <AdFieldSection
          position={position}
          state={state}
          fields={fields}
          onFieldChange={onFieldChange}
        />
        {hasImageAd && (
          <DetailSection level="sub" title="이미지 광고">
            <Stack>
              <AdFieldSection
                position={position}
                state={state}
                fields={IMAGE_AD_FIELDS}
                onFieldChange={onFieldChange}
              />
            </Stack>
          </DetailSection>
        )}
        <SaveButton position={position} onSave={onSave} isSaving={isSaving} />
      </Form>
    </DetailSection>
  );
};

/** 리워드 · 전면 광고 동시 설정 카드 (나만그래 패턴) */
const RewardAdPositionCard = ({
  position,
  state,
  onFieldChange,
  onSave,
  isSaving,
}: {
  position: string;
  state: PositionFormState;
  onFieldChange: FieldChange;
  onSave: (position: string) => void;
  isSaving: boolean;
}) => {
  const bothEnabled =
    state.isTossAdEnabled && state.isTossInterstitialAdEnabled;
  const id = (name: string) => `${position}-${name}`;

  return (
    <DetailSection title={POSITION_LABELS[position] ?? position}>
      <Form density="compact" onSubmit={(e) => e.preventDefault()}>
        <Panel padding="sm">
          <Stack>
            <Text weight="bold">리워드 광고</Text>
            <Checkbox
              label="리워드 광고 활성화"
              checked={state.isTossAdEnabled}
              onChange={(e) =>
                onFieldChange(position, 'isTossAdEnabled', e.target.checked)
              }
            />
            <Field id={id('reward-group')} label="AD Group ID">
              <TextInput
                id={id('reward-group')}
                value={state.tossAdGroupId}
                onChange={(e) =>
                  onFieldChange(position, 'tossAdGroupId', e.target.value)
                }
                placeholder="리워드 광고 그룹 ID"
              />
            </Field>
            <Field id={id('reward-grams')} label="지급 그램">
              <AmountInput
                id={id('reward-grams')}
                unit="g"
                value={state.rewardedAdGrams}
                onChange={(e) =>
                  onFieldChange(
                    position,
                    'rewardedAdGrams',
                    Math.max(0, toNumber(e.target.value))
                  )
                }
              />
            </Field>
          </Stack>
        </Panel>

        <Panel padding="sm">
          <Stack>
            <Text weight="bold">전면 광고</Text>
            <Checkbox
              label="전면 광고 활성화"
              checked={state.isTossInterstitialAdEnabled}
              onChange={(e) =>
                onFieldChange(
                  position,
                  'isTossInterstitialAdEnabled',
                  e.target.checked
                )
              }
            />
            <Field id={id('inter-group')} label="AD Group ID">
              <TextInput
                id={id('inter-group')}
                value={state.tossInterstitialAdGroupId}
                onChange={(e) =>
                  onFieldChange(
                    position,
                    'tossInterstitialAdGroupId',
                    e.target.value
                  )
                }
                placeholder="전면 광고 그룹 ID"
              />
            </Field>
            <Field id={id('inter-grams')} label="지급 그램">
              <AmountInput
                id={id('inter-grams')}
                unit="g"
                value={state.interstitialAdGrams}
                onChange={(e) =>
                  onFieldChange(
                    position,
                    'interstitialAdGrams',
                    Math.max(0, toNumber(e.target.value))
                  )
                }
              />
            </Field>
          </Stack>
        </Panel>

        {bothEnabled && (
          <Field
            id={id('ratio')}
            label="리워드 광고 비율"
            help={`리워드 ${state.rewardedAdRatio}% · 전면 ${RATIO_MAX - state.rewardedAdRatio}%`}
          >
            <AmountInput
              id={id('ratio')}
              unit="%"
              value={state.rewardedAdRatio}
              onChange={(e) =>
                onFieldChange(
                  position,
                  'rewardedAdRatio',
                  clampRatio(e.target.value)
                )
              }
            />
          </Field>
        )}

        <Checkbox
          label="빈도 제한 활성화"
          checked={state.frequencyLimitEnabled}
          onChange={(e) =>
            onFieldChange(position, 'frequencyLimitEnabled', e.target.checked)
          }
        />
        {state.frequencyLimitEnabled && (
          <Field
            id={id('limit')}
            label="유저당 1일 노출 상한"
            help="닿으면 토스 광고를 막고 자체 배너를 먼저 보여요(없으면 빈 자리)."
          >
            <AmountInput
              id={id('limit')}
              unit="회"
              value={state.dailyImpressionLimit ?? ''}
              onChange={(e) =>
                onFieldChange(
                  position,
                  'dailyImpressionLimit',
                  e.target.value === '' ? 0 : toNumber(e.target.value)
                )
              }
              placeholder="예: 5 (5회 닿으면 자체 배너)"
            />
          </Field>
        )}

        <SaveButton position={position} onSave={onSave} isSaving={isSaving} />
      </Form>
    </DetailSection>
  );
};

const TossAdConfigSubTab = ({
  notify,
}: {
  notify: (text: string, tone: ToastTone) => void;
}) => {
  const queryClient = useQueryClient();
  const [adTypeTab, setAdTypeTab] = useState<AdTypeTab>('reward');

  const {
    data: configs,
    isLoading,
    isError,
  } = useQuery<TossAdPositionConfig[]>({
    queryKey: ['admin-toss-ad-configs'],
    queryFn: () => adminApi.getTossAdConfigs().then((res) => res.data),
  });

  const [formStates, setFormStates] = useState<
    Record<string, PositionFormState>
  >({});

  useEffect(() => {
    if (!configs) return;

    const configMap: Record<string, TossAdPositionConfig> = {};
    for (const c of configs) {
      configMap[c.position] = c;
    }

    const newFormStates: Record<string, PositionFormState> = {};
    for (const position of ALL_POSITIONS) {
      const existing = configMap[position];
      newFormStates[position] = {
        tossAdRatio: existing?.tossAdRatio ?? 30,
        tossAdGroupId: existing?.tossAdGroupId ?? '',
        isTossAdEnabled: existing?.isTossAdEnabled ?? false,
        tossImageAdGroupId: existing?.tossImageAdGroupId ?? '',
        tossImageAdRatio: existing?.tossImageAdRatio ?? 0,
        isTossImageAdEnabled: existing?.isTossImageAdEnabled ?? false,
        tossBannerAdGroupId: existing?.tossBannerAdGroupId ?? '',
        tossBannerAdRatio: existing?.tossBannerAdRatio ?? 0,
        isTossBannerAdEnabled: existing?.isTossBannerAdEnabled ?? false,
        tossInterstitialAdGroupId: existing?.tossInterstitialAdGroupId ?? '',
        isTossInterstitialAdEnabled:
          existing?.isTossInterstitialAdEnabled ?? false,
        rewardedAdRatio: existing?.rewardedAdRatio ?? 100,
        rewardedAdGrams: existing?.rewardedAdGrams ?? 1,
        interstitialAdGrams: existing?.interstitialAdGrams ?? 1,
        frequencyLimitEnabled: existing?.frequencyLimitEnabled ?? false,
        dailyImpressionLimit: existing?.dailyImpressionLimit ?? null,
      };
    }
    setFormStates(newFormStates);
  }, [configs]);

  const updateMutation = useMutation({
    mutationFn: ({
      position,
      data,
    }: {
      position: string;
      data: Parameters<typeof adminApi.updateTossAdConfig>[1];
    }) => adminApi.updateTossAdConfig(position, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-toss-ad-configs'] });
      notify('설정을 저장했어요', 'positive');
    },
    onError: () => {
      notify('설정을 저장하지 못했어요', 'danger');
    },
  });

  const handleFieldChange: FieldChange = (position, field, value) => {
    setFormStates((prev) => ({
      ...prev,
      [position]: {
        ...prev[position],
        [field]: value,
      },
    }));
  };

  const handleSave = (position: string) => {
    const state = formStates[position];
    if (!state) return;

    updateMutation.mutate({
      position,
      data: {
        tossAdRatio: state.tossAdRatio,
        tossAdGroupId: state.tossAdGroupId || null,
        isTossAdEnabled: state.isTossAdEnabled,
        tossImageAdGroupId: state.tossImageAdGroupId || null,
        tossImageAdRatio: state.tossImageAdRatio,
        isTossImageAdEnabled: state.isTossImageAdEnabled,
        tossBannerAdGroupId: state.tossBannerAdGroupId || null,
        tossBannerAdRatio: state.tossBannerAdRatio,
        isTossBannerAdEnabled: state.isTossBannerAdEnabled,
        tossInterstitialAdGroupId: state.tossInterstitialAdGroupId || null,
        isTossInterstitialAdEnabled: state.isTossInterstitialAdEnabled,
        rewardedAdRatio: state.rewardedAdRatio,
        rewardedAdGrams: state.rewardedAdGrams,
        interstitialAdGrams: state.interstitialAdGrams,
        frequencyLimitEnabled: state.frequencyLimitEnabled,
        dailyImpressionLimit: state.dailyImpressionLimit,
      },
    });
  };

  if (isLoading) return <Skeleton shape="detail" />;
  if (isError)
    return <Notice tone="danger" title="토스광고 설정을 불러오지 못했어요" />;

  const fields = AD_TYPE_FIELDS[adTypeTab];

  return (
    <Stack>
      <Segmented
        name="toss-ad-type"
        label="광고 종류"
        options={AD_TYPE_TABS}
        defaultValue={adTypeTab}
        onChange={(v) => setAdTypeTab(v as AdTypeTab)}
      />

      <Columns>
        {AD_TYPE_POSITIONS[adTypeTab].map((position) => {
          const state = formStates[position];
          if (!state) return null;

          if (adTypeTab === 'reward') {
            return (
              <RewardAdPositionCard
                key={position}
                position={position}
                state={state}
                onFieldChange={handleFieldChange}
                onSave={handleSave}
                isSaving={updateMutation.isPending}
              />
            );
          }

          return (
            <PositionCard
              key={position}
              position={position}
              state={state}
              fields={fields}
              onFieldChange={handleFieldChange}
              onSave={handleSave}
              isSaving={updateMutation.isPending}
            />
          );
        })}
      </Columns>
    </Stack>
  );
};

// ── 화면 ──
const AdminAdWatchManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab');
  const tab: AdWatchSubTab = isSubTab(raw) ? raw : 'stats';
  const [toast, setToast] = useState<{ text: string; tone: ToastTone } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);
  const notify = useCallback(
    (text: string, tone: ToastTone) => setToast({ text, tone }),
    []
  );

  const choose = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    setSearchParams(next, { replace: true });
  };

  const panels: Record<AdWatchSubTab, ReactNode> = {
    stats: <StatsSubTab />,
    history: <HistorySubTab />,
    tossAdConfig: <TossAdConfigSubTab notify={notify} />,
    selfBanner: <AdminSelfBannerManagement />,
  };

  return (
    <PageStack>
      <PageHead
        title="광고"
        description="광고 시청 현황과 토스광고 · 자체 배너 설정을 관리해요."
      />
      <Tabs
        label="광고 구역"
        items={SUB_TABS.map((t) => ({
          id: t.id,
          label: t.label,
          content: panels[t.id],
        }))}
        value={tab}
        onChange={choose}
      />
      <Toast open={toast !== null} onClose={closeToast} tone={toast?.tone}>
        {toast?.text}
      </Toast>
    </PageStack>
  );
};

export default AdminAdWatchManagement;
