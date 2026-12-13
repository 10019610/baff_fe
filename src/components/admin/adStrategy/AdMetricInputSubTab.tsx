// M-047 광고전략 › 데이터 입력 — LDS 부품으로 옮김(섹션 · 입력 칸 · 달력 · 보고서형 표 · 모달 · 잠깐 알림).
// 보내는 값(광고 지표 일별 저장 · D+7 사유 · 배포 마커) · 쿼리 키 · 계산은 옛 화면 그대로다(계약 시험 __tests__/AdminAdStrategyManagement.contract.test.tsx).
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../../lds/button';
import { TextArea } from '../../lds/common-client';
import { FieldRow, Text } from '../../lds/content';
import { Columns, Inline } from '../../lds/parts-finance';
import { VStack } from '../../lds/parts-metrics';
import { Modal } from '../../lds/overlay';
import {
  ActionBar,
  Badge,
  DetailSection,
  Field,
  NumberInput,
  ReportTable,
  TextInput,
  type TableColumn,
} from '../../lds/patterns';
import { DatePicker } from '../../lds/pickers';
import { Notice, Toast, type ToastTone } from '../../lds/shell';
import { api } from '../../../services/api/Api.ts';
import { addDaysToDateKey, todayKst } from '../../../utils/DateUtil';
import type {
  AdMetricDailyBundle,
  AdMetricDailyEntry,
  AdMetricFullRequest,
  PositionEntry,
  TossAdPositionConfig,
} from '../../../types/AdMetric.api.type.ts';
import {
  getSampleTag,
  getYesterday,
  isAfterDPlus7,
} from '../../../utils/AdMetricUtil.ts';

/**
 * 데이터 입력 — 광고 종류별 4축.
 *  · R(리워드) 미분리 + 꺼내기(EXCHANGE_RESULT)
 *  · F(전면) 미분리 + 체중기록(WEIGHT_RESULT) + 출석체크(ATTENDANCE_RESULT)
 *  · B(배너) 위치별 (AdPositionConfig 활성) + 미분리
 *  · I(이미지배너) 단일 4축
 *
 * 4축 = 노출 / 시청률(%) / eCPM(원) / 수익(원).
 * 신규/전체 유저 + D1 리텐션은 토스 콘솔에서 운영자가 직접 옮김. 체류·혜택탭만 CSV(P2).
 * 활성유저·체중·출석·환전·신규가입은 BE에서 자동 집계 (분석 탭).
 */

// R/F/B 위치별 분리 정책 — 변경 시 이 세 상수만 수정
const REWARD_POSITIONS: { code: string; label: string }[] = [
  { code: 'EXCHANGE_RESULT', label: '꺼내기 완료 페이지' },
];
const INTERSTITIAL_POSITIONS: { code: string; label: string }[] = [
  { code: 'WEIGHT_RESULT', label: '체중기록 완료 페이지' },
  { code: 'ATTENDANCE_RESULT', label: '출석체크 완료 페이지' },
];
const BANNER_POSITIONS: { code: string; label: string }[] = [
  { code: 'ATTENDANCE', label: '출석체크 하단' },
  { code: 'BENEFIT_TOP', label: '혜택 상단' },
];

type DailyKey =
  | 'tossRevenueR'
  | 'tossRevenueF'
  | 'tossRevenueBTotal'
  | 'tossRevenueI'
  | 'ecpmRReported'
  | 'ecpmFReported'
  | 'ecpmBTotalReported'
  | 'ecpmIReported'
  | 'ctrRReported'
  | 'ctrFReported'
  | 'ctrBTotalReported'
  | 'ctrIReported'
  | 'impressionRReported'
  | 'impressionFReported'
  | 'impressionBTotal'
  | 'impressionI'
  | 'newUsersReported'
  | 'totalUsersReported'
  | 'retentionD1New'
  | 'retentionD1Total';

const POSITION_OTHER = 'OTHER';
/** 시청률 · 리텐션(%) 칸 — 소수 둘째 자리까지(소수 자판) */
const DECIMAL_STEP = 0.01;
/** 입력 목록 기본 필터 — 최근 14일 */
const FILTER_DEFAULT_DAYS = 14;

type DailyForm = Partial<Record<DailyKey, number | null>>;

type PositionField = 'impression' | 'ctrReported' | 'ecpmReported' | 'revenue';

const EMPTY: DailyForm = {};

/** PositionRow field → R 미분리 daily 컬럼 키 매핑 */
const REWARD_DAILY_KEY: Record<PositionField, DailyKey> = {
  impression: 'impressionRReported',
  ctrReported: 'ctrRReported',
  ecpmReported: 'ecpmRReported',
  revenue: 'tossRevenueR',
};

/** PositionRow field → F 미분리 daily 컬럼 키 매핑 */
const INTERSTITIAL_DAILY_KEY: Record<PositionField, DailyKey> = {
  impression: 'impressionFReported',
  ctrReported: 'ctrFReported',
  ecpmReported: 'ecpmFReported',
  revenue: 'tossRevenueF',
};

const rewardField = (_t: 'daily', f: PositionField): DailyKey =>
  REWARD_DAILY_KEY[f];
const interstitialField = (_t: 'daily', f: PositionField): DailyKey =>
  INTERSTITIAL_DAILY_KEY[f];

const dailyFieldToString = (daily: DailyForm, key: DailyKey): string => {
  const v = daily[key];
  return v === null || v === undefined ? '' : String(v);
};

const AdMetricInputSubTab = () => {
  const queryClient = useQueryClient();
  const deployDateId = useId();
  const deployVersionId = useId();
  const deployNoteId = useId();
  const dateId = useId();
  const filterFromId = useId();
  const filterToId = useId();
  const reasonId = useId();
  const [toast, setToast] = useState<{ open: boolean; tone: ToastTone; text: string }>({
    open: false,
    tone: 'default',
    text: '',
  });
  const notify = (tone: ToastTone, text: string) => setToast({ open: true, tone, text });
  const closeToast = useCallback(() => setToast((t) => ({ ...t, open: false })), []);
  const [date, setDate] = useState<string>(getYesterday());
  const [daily, setDaily] = useState<DailyForm>(EMPTY);
  const [banners, setBanners] = useState<PositionEntry[]>([]);
  const [images, setImages] = useState<PositionEntry[]>([]);
  const [rewards, setRewards] = useState<PositionEntry[]>([]);
  const [interstitials, setInterstitials] = useState<PositionEntry[]>([]);
  const [reasonModal, setReasonModal] = useState<{
    open: boolean;
    reason: string;
  }>({
    open: false,
    reason: '',
  });

  // 입력된 토스 데이터 목록 (D-14 기본 필터)
  const defaultTo = todayKst();
  const defaultFrom = addDaysToDateKey(defaultTo, -FILTER_DEFAULT_DAYS);
  const [filterFrom, setFilterFrom] = useState<string>(defaultFrom);
  const [filterTo, setFilterTo] = useState<string>(defaultTo);

  const { data: dailyList } = useQuery<AdMetricDailyEntry[]>({
    queryKey: ['adMetricDailyList', filterFrom, filterTo],
    queryFn: async () => {
      const res = await api.get<AdMetricDailyEntry[]>(
        '/admin/ad-metrics/daily',
        { params: { from: filterFrom, to: filterTo } }
      );
      return res.data ?? [];
    },
  });

  // 배포 마커
  const [deployForm, setDeployForm] = useState<{
    metricDate: string;
    deployVersion: string;
    deployNote: string;
  }>({ metricDate: '', deployVersion: '', deployNote: '' });

  const { data: deploys } = useQuery<DeployMarker[]>({
    queryKey: ['adMetricDeploys'],
    queryFn: async () => {
      const res = await api.get<DeployMarker[]>('/admin/ad-metrics/deploys');
      return res.data ?? [];
    },
  });

  const { mutate: saveDeploy, isPending: isDeployPending } = useMutation({
    mutationFn: async () => {
      if (!deployForm.metricDate || !deployForm.deployVersion.trim()) {
        throw new Error('배포 날짜와 버전을 적어 주세요');
      }
      const res = await api.post('/admin/ad-metrics/deploys', {
        metricDate: deployForm.metricDate,
        deployVersion: deployForm.deployVersion.trim(),
        deployNote: deployForm.deployNote.trim() || null,
      });
      return res.data;
    },
    onSuccess: () => {
      notify('positive', '배포 마커를 등록했어요');
      queryClient.invalidateQueries({ queryKey: ['adMetricDeploys'] });
      setDeployForm({ metricDate: '', deployVersion: '', deployNote: '' });
    },
    onError: (err: unknown) => {
      const msg =
        (
          err as {
            response?: { data?: { message?: string } };
            message?: string;
          }
        )?.response?.data?.message ??
        (err as { message?: string })?.message ??
        '저장하지 못했어요';
      notify('danger', msg);
    },
  });

  // 일자 선택 → 자동 로드
  const { data: bundle, isLoading } = useQuery<AdMetricDailyBundle>({
    queryKey: ['adMetricBundle', date],
    queryFn: async () => {
      const res = await api.get<AdMetricDailyBundle>(
        '/admin/ad-metrics/daily',
        {
          params: { date },
        }
      );
      return (
        res.data ?? {
          daily: null,
          banners: [],
          images: [],
          rewards: [],
          interstitials: [],
        }
      );
    },
  });

  // 활성 위치 (AdPositionConfig)
  const { data: positionConfigs } = useQuery<TossAdPositionConfig[]>({
    queryKey: ['tossAdConfigs'],
    queryFn: async () => {
      const res = await api.get<TossAdPositionConfig[]>(
        '/admin/dashboard/toss-ad/configs'
      );
      return res.data;
    },
  });

  const bannerAdIdByPosition = useMemo(() => {
    const map: Record<string, string> = {};
    (positionConfigs ?? []).forEach((c) => {
      const id = c.tossBannerAdGroupId || c.tossAdGroupId;
      if (id) map[c.position] = id;
    });
    return map;
  }, [positionConfigs]);

  // F 위치별 광고ID — AdPositionConfig 인터스티셜 매핑
  const interstitialAdIdByPosition = useMemo(() => {
    const map: Record<string, string> = {};
    (positionConfigs ?? []).forEach((c) => {
      if (c.tossInterstitialAdGroupId)
        map[c.position] = c.tossInterstitialAdGroupId;
    });
    return map;
  }, [positionConfigs]);

  // R 위치별 광고ID — AdPositionConfig 리워드 매핑 (tossAdGroupId가 일반 토스광고이자 리워드/F에 모두 쓰일 수 있음)
  const rewardAdIdByPosition = useMemo(() => {
    const map: Record<string, string> = {};
    (positionConfigs ?? []).forEach((c) => {
      if (c.tossAdGroupId) map[c.position] = c.tossAdGroupId;
    });
    return map;
  }, [positionConfigs]);

  useEffect(() => {
    if (bundle?.daily) {
      const next: DailyForm = {};
      (
        [
          'tossRevenueR',
          'tossRevenueF',
          'tossRevenueBTotal',
          'tossRevenueI',
          'ecpmRReported',
          'ecpmFReported',
          'ecpmBTotalReported',
          'ecpmIReported',
          'ctrRReported',
          'ctrFReported',
          'ctrBTotalReported',
          'ctrIReported',
          'impressionRReported',
          'impressionFReported',
          'impressionBTotal',
          'impressionI',
          'newUsersReported',
          'totalUsersReported',
          'retentionD1New',
          'retentionD1Total',
        ] as DailyKey[]
      ).forEach((k) => {
        next[k] =
          (bundle.daily as Record<string, number | null> | null)?.[k] ?? null;
      });
      setDaily(next);
    } else {
      setDaily(EMPTY);
    }
    setBanners(bundle?.banners ?? []);
    setImages(bundle?.images ?? []);
    setRewards(bundle?.rewards ?? []);
    setInterstitials(bundle?.interstitials ?? []);
  }, [bundle]);

  const setDailyField = (key: DailyKey, raw: string) => {
    if (raw === '') {
      setDaily({ ...daily, [key]: null });
      return;
    }
    const num = Number(raw);
    if (Number.isNaN(num)) return;
    setDaily({ ...daily, [key]: num });
  };

  const upsertPositionNum = (
    list: PositionEntry[],
    setter: (next: PositionEntry[]) => void,
    position: string,
    field: 'impression' | 'ctrReported' | 'ecpmReported' | 'revenue',
    raw: string
  ) => {
    const value = raw === '' ? null : Number(raw);
    if (value !== null && Number.isNaN(value)) return;
    const idx = list.findIndex((p) => p.adPositionCode === position);
    const next = [...list];
    if (idx >= 0) {
      next[idx] = { ...next[idx], [field]: value };
    } else {
      next.push({
        adPositionCode: position,
        impression: null,
        ctrReported: null,
        ecpmReported: null,
        revenue: null,
        [field]: value,
      });
    }
    setter(next);
  };

  const upsertPositionAdId = (
    list: PositionEntry[],
    setter: (next: PositionEntry[]) => void,
    position: string,
    raw: string
  ) => {
    const idx = list.findIndex((p) => p.adPositionCode === position);
    const next = [...list];
    if (idx >= 0) {
      next[idx] = { ...next[idx], adIdSnapshot: raw };
    } else {
      next.push({
        adPositionCode: position,
        impression: null,
        ctrReported: null,
        ecpmReported: null,
        revenue: null,
        adIdSnapshot: raw,
      });
    }
    setter(next);
  };

  const getPositionNumValue = (
    list: PositionEntry[],
    position: string,
    field: 'impression' | 'ctrReported' | 'ecpmReported' | 'revenue'
  ): string => {
    const row = list.find((p) => p.adPositionCode === position);
    const v = row?.[field];
    return v === null || v === undefined ? '' : String(v);
  };

  const getPositionAdId = (list: PositionEntry[], position: string): string => {
    const row = list.find((p) => p.adPositionCode === position);
    return row?.adIdSnapshot ?? '';
  };

  const { mutate: save, isPending } = useMutation({
    mutationFn: async (override?: { reason?: string }) => {
      const payload: AdMetricFullRequest = {
        metricDate: date,
        ...daily,
        banners: banners.length > 0 ? banners : undefined,
        images: images.length > 0 ? images : undefined,
        rewards: rewards.length > 0 ? rewards : undefined,
        interstitials: interstitials.length > 0 ? interstitials : undefined,
        reason: override?.reason,
      };
      const res = await api.post('/admin/ad-metrics/daily', payload);
      return res.data;
    },
    onSuccess: () => {
      notify('positive', '저장했어요');
      queryClient.invalidateQueries({ queryKey: ['adMetricBundle', date] });
      queryClient.invalidateQueries({ queryKey: ['adMetricKpi'] });
      queryClient.invalidateQueries({ queryKey: ['adMetricDailyTable'] });
      setReasonModal({ open: false, reason: '' });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? '저장하지 못했어요';
      notify('danger', msg);
    },
  });

  const handleSave = () => {
    if (bundle?.daily && isAfterDPlus7(date)) {
      setReasonModal({ open: true, reason: '' });
      return;
    }
    save(undefined);
  };

  const handlePatchConfirm = () => {
    if (!reasonModal.reason.trim()) {
      notify('danger', '수정 사유를 적어 주세요');
      return;
    }
    save({ reason: reasonModal.reason });
  };

  const dateLocked = Boolean(bundle?.daily && isAfterDPlus7(date));
  const loadState = isLoading
    ? '불러오는 중이에요'
    : bundle?.daily
      ? '저장된 값을 불러왔어요'
      : '새로 입력해요';

  return (
    <VStack>
      {/* 일자 선택 */}
      <DetailSection
        title="입력 날짜"
        actions={
          <Inline>
            <Badge tone="info">표본 {getSampleTag(date)}</Badge>
            {dateLocked ? <Badge tone="warning">D+7 지남 · 고치려면 사유가 필요해요</Badge> : null}
          </Inline>
        }
      >
        <Field id={dateId} label="날짜" help={loadState}>
          <DatePicker id={dateId} label="입력 날짜" value={date} onChange={(v) => v && setDate(v)} />
        </Field>
      </DetailSection>

      {/* R 리워드 — 미분리 + 위치별(꺼내기). 미분리는 daily, 위치별은 rewards[]. */}
      <DetailSection title="리워드 광고 R">
        <PositionRow
          label="미분리 (전체 합산)"
          getValue={(field) => dailyFieldToString(daily, rewardField('daily', field))}
          onChange={(field, raw) => setDailyField(rewardField('daily', field), raw)}
        />
        {REWARD_POSITIONS.map(({ code, label }) => (
          <PositionRow
            key={code}
            label={label}
            adId={rewardAdIdByPosition[code]}
            getValue={(field) => getPositionNumValue(rewards, code, field)}
            onChange={(field, raw) => upsertPositionNum(rewards, setRewards, code, field, raw)}
          />
        ))}
      </DetailSection>

      {/* F 전면 — 미분리 + 위치별(체중기록/출석체크). 미분리는 daily, 위치별은 interstitials[]. */}
      <DetailSection title="전면 광고 F">
        <PositionRow
          label="미분리 (전체 합산)"
          getValue={(field) => dailyFieldToString(daily, interstitialField('daily', field))}
          onChange={(field, raw) => setDailyField(interstitialField('daily', field), raw)}
        />
        {INTERSTITIAL_POSITIONS.map(({ code, label }) => (
          <PositionRow
            key={code}
            label={label}
            adId={interstitialAdIdByPosition[code]}
            getValue={(field) => getPositionNumValue(interstitials, code, field)}
            onChange={(field, raw) => upsertPositionNum(interstitials, setInterstitials, code, field, raw)}
          />
        ))}
      </DetailSection>

      {/* B 배너 — 미분리 + 노출 위치(출석 하단/혜택 상단)만. 일별 합산은 위치별 합으로 자동 산출. */}
      <DetailSection title="배너 광고 B (위치별)">
        <PositionRow
          label="미분리 (전체 합산)"
          editableAdId
          getAdId={() => getPositionAdId(banners, POSITION_OTHER)}
          onAdIdChange={(raw) => upsertPositionAdId(banners, setBanners, POSITION_OTHER, raw)}
          getValue={(field) => getPositionNumValue(banners, POSITION_OTHER, field)}
          onChange={(field, raw) => upsertPositionNum(banners, setBanners, POSITION_OTHER, field, raw)}
        />
        {BANNER_POSITIONS.map(({ code, label }) => (
          <PositionRow
            key={code}
            label={label}
            adId={bannerAdIdByPosition[code]}
            getValue={(field) => getPositionNumValue(banners, code, field)}
            onChange={(field, raw) => upsertPositionNum(banners, setBanners, code, field, raw)}
          />
        ))}
      </DetailSection>

      {/* I 이미지배너 — 단일 4축 (위치별 분리 폐지) */}
      <DetailSection title="이미지배너 I">
        <FourAxisGrid
          impressionKey="impressionI"
          ctrKey="ctrIReported"
          ecpmKey="ecpmIReported"
          revenueKey="tossRevenueI"
          daily={daily}
          onChange={setDailyField}
        />
      </DetailSection>

      {/* 유저 / 리텐션 (토스 콘솔 reported) */}
      <DetailSection title="유저 · 리텐션 (토스 콘솔)">
        <Columns layout="tiles">
          <NumField label="신규유저" unit="명" value={daily.newUsersReported} onChange={(v) => setDailyField('newUsersReported', v)} />
          <NumField label="전체유저" unit="명" value={daily.totalUsersReported} onChange={(v) => setDailyField('totalUsersReported', v)} />
          <NumField
            label="D1 리텐션 신규"
            unit="%"
            step={DECIMAL_STEP}
            value={daily.retentionD1New}
            onChange={(v) => setDailyField('retentionD1New', v)}
          />
          <NumField
            label="D1 리텐션 전체"
            unit="%"
            step={DECIMAL_STEP}
            value={daily.retentionD1Total}
            onChange={(v) => setDailyField('retentionD1Total', v)}
          />
        </Columns>
      </DetailSection>

      <Notice tone="info" title="체류시간 · 혜택탭 유입은 여기서 넣지 않아요">
        토스 콘솔 CSV 로 따로 쌓아요. 활성유저 · 체중 기록 · 출석 · 환전 · 신규가입은 분석 탭에서 앱 기록으로 자동으로 세요.
      </Notice>

      <ActionBar
        primary={
          <Button onClick={handleSave} loading={isPending} loadingLabel="저장하는 중">
            {bundle?.daily ? '수정 저장' : '신규 저장'}
          </Button>
        }
      />

      {/* 입력된 토스 데이터 목록 (D-14 기본, 날짜 누름 → 폼 채움) */}
      <DetailSection title={`입력된 토스 데이터 (${dailyList?.length ?? 0}건)`}>
        <FieldRow>
          <Field id={filterFromId} label="시작">
            <DatePicker id={filterFromId} label="시작 날짜" value={filterFrom} onChange={setFilterFrom} />
          </Field>
          <Field id={filterToId} label="끝">
            <DatePicker id={filterToId} label="끝 날짜" value={filterTo} onChange={setFilterTo} />
          </Field>
        </FieldRow>
        <Text tone="sub" size="meta">
          날짜를 누르면 위 입력 칸에 그 날 값을 불러와요
        </Text>
        <ReportTable
          caption="입력된 토스 데이터"
          columns={dailyListColumns(setDate)}
          rows={dailyList ?? []}
          rowKey={(d) => d.metricDate}
          empty="입력된 데이터가 없어요"
        />
      </DetailSection>

      {/* 배포 마커 등록 */}
      <DetailSection title="배포 마커 등록">
        <Columns layout="thirds">
          <Field id={deployDateId} label="배포 날짜">
            <DatePicker
              id={deployDateId}
              label="배포 날짜"
              value={deployForm.metricDate}
              onChange={(v) => setDeployForm({ ...deployForm, metricDate: v })}
            />
          </Field>
          <Field id={deployVersionId} label="버전">
            <TextInput
              id={deployVersionId}
              placeholder="v1.5.0"
              value={deployForm.deployVersion}
              onChange={(e) => setDeployForm({ ...deployForm, deployVersion: e.target.value })}
            />
          </Field>
          <Field id={deployNoteId} label="메모" optional>
            <TextInput
              id={deployNoteId}
              placeholder="주요 변경사항"
              value={deployForm.deployNote}
              onChange={(e) => setDeployForm({ ...deployForm, deployNote: e.target.value })}
            />
          </Field>
        </Columns>
        <Inline justify="end">
          <Button size="small" variant="weak" onClick={() => saveDeploy()} loading={isDeployPending} loadingLabel="등록하는 중">
            등록
          </Button>
        </Inline>
      </DetailSection>

      {/* 등록된 배포 마커 목록 */}
      <DetailSection title="등록된 배포 마커">
        <ReportTable
          caption="등록된 배포 마커"
          columns={DEPLOY_COLUMNS}
          rows={deploys ?? []}
          rowKey={(d) => String(d.id)}
          empty="등록된 배포 마커가 없어요"
        />
      </DetailSection>

      {/* D+7 이후 사유 모달 */}
      <Modal
        open={reasonModal.open}
        onClose={() => setReasonModal({ ...reasonModal, open: false })}
        title="D+7 지난 날짜 수정"
        description={`${date} 데이터는 D+7 이 지났어요. 바뀐 내용은 이력으로 남고, 사유를 꼭 적어야 해요.`}
        secondary={
          <Button color="light" size="large" display="block" onClick={() => setReasonModal({ open: false, reason: '' })}>
            취소
          </Button>
        }
        primary={
          <Button size="large" display="block" onClick={handlePatchConfirm} loading={isPending} loadingLabel="저장하는 중">
            수정 + 이력 적재
          </Button>
        }
      >
        <Field id={reasonId} label="수정 사유">
          <TextArea
            id={reasonId}
            value={reasonModal.reason}
            onChange={(e) => setReasonModal({ ...reasonModal, reason: e.target.value })}
            placeholder="예: 토스 콘솔 재산정으로 reported 값 갱신"
          />
        </Field>
      </Modal>

      <Toast open={toast.open} onClose={closeToast} tone={toast.tone}>
        {toast.text}
      </Toast>
    </VStack>
  );
};

// ───────────────── helpers ─────────────────

type DeployMarker = {
  id: number;
  metricDate: string;
  deployVersion: string;
  deployNote?: string | null;
};

const DEPLOY_COLUMNS: TableColumn<DeployMarker>[] = [
  { key: 'date', label: '날짜', faint: true, cell: (d) => d.metricDate },
  { key: 'version', label: '버전', cell: (d) => <Badge tone="info">{d.deployVersion}</Badge> },
  { key: 'note', label: '메모', cell: (d) => d.deployNote || '-' },
];

const dash = (v: number | null | undefined) => v ?? '-';
const pct = (v: number | null | undefined) => (v != null ? `${v}%` : '-');

/** 입력된 토스 데이터 표 칸 — 첫 칸 날짜를 누르면 위 폼에 그 날 값을 불러온다 */
const dailyListColumns = (onPick: (date: string) => void): TableColumn<AdMetricDailyEntry>[] => [
  {
    key: 'date',
    label: '날짜',
    cell: (d) => (
      <Button size="small" variant="text" onClick={() => onPick(d.metricDate)}>
        {d.metricDate.slice(5)}
      </Button>
    ),
  },
  { key: 'rImp', label: 'R노출', num: true, cell: (d) => dash(d.impressionRReported) },
  { key: 'rCtr', label: 'R시청', num: true, cell: (d) => pct(d.ctrRReported) },
  { key: 'rEcpm', label: 'R-eCPM', num: true, cell: (d) => dash(d.ecpmRReported) },
  { key: 'rRev', label: 'R수익', num: true, cell: (d) => dash(d.tossRevenueR) },
  { key: 'fImp', label: 'F노출', num: true, cell: (d) => dash(d.impressionFReported) },
  { key: 'fCtr', label: 'F시청', num: true, cell: (d) => pct(d.ctrFReported) },
  { key: 'fEcpm', label: 'F-eCPM', num: true, cell: (d) => dash(d.ecpmFReported) },
  { key: 'fRev', label: 'F수익', num: true, cell: (d) => dash(d.tossRevenueF) },
  { key: 'bImp', label: 'B노출', num: true, cell: (d) => dash(d.impressionBTotal) },
  { key: 'bCtr', label: 'B시청', num: true, cell: (d) => pct(d.ctrBTotalReported) },
  { key: 'bEcpm', label: 'B-eCPM', num: true, cell: (d) => dash(d.ecpmBTotalReported) },
  { key: 'bRev', label: 'B수익', num: true, cell: (d) => dash(d.tossRevenueBTotal) },
  { key: 'iImp', label: 'I노출', num: true, cell: (d) => dash(d.impressionI) },
  { key: 'iCtr', label: 'I시청', num: true, cell: (d) => pct(d.ctrIReported) },
  { key: 'iEcpm', label: 'I-eCPM', num: true, cell: (d) => dash(d.ecpmIReported) },
  { key: 'iRev', label: 'I수익', num: true, cell: (d) => dash(d.tossRevenueI) },
  { key: 'newU', label: '신규', num: true, cell: (d) => dash(d.newUsersReported) },
  { key: 'totU', label: '전체', num: true, cell: (d) => dash(d.totalUsersReported) },
  { key: 'd1New', label: 'D1신규', num: true, cell: (d) => pct(d.retentionD1New) },
  { key: 'd1Tot', label: 'D1전체', num: true, cell: (d) => pct(d.retentionD1Total) },
];

const FourAxisGrid = ({
  impressionKey,
  ctrKey,
  ecpmKey,
  revenueKey,
  daily,
  onChange,
}: {
  impressionKey: DailyKey;
  ctrKey: DailyKey;
  ecpmKey: DailyKey;
  revenueKey: DailyKey;
  daily: DailyForm;
  onChange: (key: DailyKey, raw: string) => void;
}) => (
  <Columns layout="tiles">
    <NumField label="노출" unit="건" value={daily[impressionKey]} onChange={(v) => onChange(impressionKey, v)} />
    <NumField label="시청률" unit="%" step={DECIMAL_STEP} value={daily[ctrKey]} onChange={(v) => onChange(ctrKey, v)} />
    <NumField label="eCPM" unit="원" value={daily[ecpmKey]} onChange={(v) => onChange(ecpmKey, v)} />
    <NumField label="수익" unit="원" value={daily[revenueKey]} onChange={(v) => onChange(revenueKey, v)} />
  </Columns>
);

/** 한 위치의 4축 — 작은 제목(위치 이름) 오른쪽에 광고 ID, 아래 칸 넷 */
const PositionRow = ({
  label,
  adId,
  editableAdId,
  getAdId,
  onAdIdChange,
  getValue,
  onChange,
}: {
  label: string;
  /** 광고관리에서 매핑된 광고ID (자동 표시, readonly). OTHER 행은 미사용. */
  adId?: string;
  /** 미분리(OTHER) 행에서 운영자가 직접 광고ID 입력 */
  editableAdId?: boolean;
  getAdId?: () => string;
  onAdIdChange?: (raw: string) => void;
  getValue: (field: PositionField) => string;
  onChange: (field: PositionField, raw: string) => void;
}) => {
  const adIdInputId = useId();
  let adIdView: ReactNode = null;
  if (!editableAdId) {
    adIdView = adId ? (
      <Badge>{adId}</Badge>
    ) : (
      <Text as="span" tone="warning" size="meta">
        광고 ID 미설정 · 광고 메뉴에서 지정해 주세요
      </Text>
    );
  }
  return (
    <DetailSection level="sub" title={label} actions={adIdView}>
      {editableAdId ? (
        <Field id={adIdInputId} label="광고 ID" optional help="토스 콘솔 합산 광고 ID">
          <TextInput
            id={adIdInputId}
            value={getAdId?.() ?? ''}
            onChange={(e) => onAdIdChange?.(e.target.value)}
            placeholder="ait.v2.live.xxxxx"
          />
        </Field>
      ) : null}
      <Columns layout="tiles">
        <NumField label="노출" unit="건" value={getValue('impression')} onChange={(v) => onChange('impression', v)} />
        <NumField label="시청률" unit="%" step={DECIMAL_STEP} value={getValue('ctrReported')} onChange={(v) => onChange('ctrReported', v)} />
        <NumField label="eCPM" unit="원" value={getValue('ecpmReported')} onChange={(v) => onChange('ecpmReported', v)} />
        <NumField label="수익" unit="원" value={getValue('revenue')} onChange={(v) => onChange('revenue', v)} />
      </Columns>
    </DetailSection>
  );
};

/** 숫자 칸 — 이름 → LDS 숫자 칸(단위는 칸 안 오른쪽). step 을 안 주면 'any' — 옛 화면처럼 소수(eCPM · 수익)도 받는다. 값이 없으면 빈 칸. */
const NumField = ({
  label,
  unit,
  step,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  step?: number;
  value: number | string | null | undefined;
  onChange: (raw: string) => void;
}) => {
  const id = useId();
  return (
    <Field id={id} label={label}>
      <NumberInput
        id={id}
        unit={unit}
        step={step ?? 'any'}
        value={value === null || value === undefined ? '' : String(value)}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
};

export default AdMetricInputSubTab;
