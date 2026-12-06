// M-047 자체 배너(광고 › 자체 배너) — 추가 폼 · 배너 표(노출 스위치 · 삭제 확인 창). 동작(API · 값)은 옛 화면 그대로, 브라우저 알림 · 확인 창은 LDS 잠깐 알림 · 확인 창으로.
import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { Skeleton } from '../lds/common';
import { Switch } from '../lds/common-client';
import { Panel, Text } from '../lds/content';
import { ConfirmDialog } from '../lds/overlay';
import { Columns, Inline, Stack } from '../lds/parts-finance';
import {
  AmountInput,
  Badge,
  DetailSection,
  Field,
  Form,
  ReportTable,
  TextInput,
  type TableColumn,
} from '../lds/patterns';
import { Dropdown } from '../lds/pickers';
import { Notice, Toast } from '../lds/shell';
import { adminApi } from '../../services/api/admin.api.ts';

interface SelfBanner {
  id: number;
  bannerType: string;
  position: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
  enabled: boolean;
  priority: number;
  dailyImpressionLimit: number | null;
}

const ALL_POSITIONS = [
  'HOME_TOP',
  'WEIGHT_TAB_TOP',
  'ANALYSIS_TAB_TOP',
  'REVIEW_TAB_TOP',
  'ATTENDANCE',
  'BENEFIT_TOP',
  'BENEFIT',
  'FASTING_BOTTOM',
  'ATTENDANCE_RESULT',
  'EXCHANGE_RESULT',
  'WEIGHT_RESULT',
  'MISSION_RESULT',
  'FASTING_RESULT',
];

const TYPE_OPTIONS = [
  { value: 'NOTICE', label: '공지사항' },
  { value: 'EXTERNAL_APP', label: '외부 앱' },
];
const POSITION_OPTIONS = ALL_POSITIONS.map((p) => ({ value: p, label: p }));

/** 우선순위 기본값(낮을수록 먼저) */
const DEFAULT_PRIORITY = 100;

const emptyForm = () => ({
  bannerType: 'NOTICE',
  position: 'HOME_TOP',
  title: '',
  imageUrl: '',
  linkUrl: '',
  priority: DEFAULT_PRIORITY,
  dailyImpressionLimit: 0,
});

const AdminSelfBannerManagement = () => {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [deleting, setDeleting] = useState<SelfBanner | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const closeToast = useCallback(() => setFailure(null), []);

  const { data, isLoading, isError } = useQuery<SelfBanner[]>({
    queryKey: ['admin-self-banners'],
    queryFn: () => adminApi.getSelfBanners().then((res) => res.data),
  });
  const list = data ?? [];

  const submit = async () => {
    try {
      await adminApi.createSelfBanner({
        bannerType: form.bannerType,
        position: form.position,
        title: form.title,
        imageUrl: form.imageUrl,
        linkUrl: form.linkUrl,
        priority: form.priority,
        ...(form.dailyImpressionLimit > 0
          ? { dailyImpressionLimit: form.dailyImpressionLimit }
          : {}),
      });
      qc.invalidateQueries({ queryKey: ['admin-self-banners'] });
      setShowForm(false);
      setForm(emptyForm());
    } catch {
      setFailure('배너를 등록하지 못했어요');
    }
  };

  const toggle = async (b: SelfBanner) => {
    try {
      await adminApi.updateSelfBanner(b.id, { enabled: !b.enabled });
      qc.invalidateQueries({ queryKey: ['admin-self-banners'] });
    } catch {
      setFailure('노출 상태를 바꾸지 못했어요');
    }
  };

  const remove = async (id: number) => {
    try {
      await adminApi.deleteSelfBanner(id);
      qc.invalidateQueries({ queryKey: ['admin-self-banners'] });
    } catch {
      setFailure('배너를 지우지 못했어요');
    }
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const id = deleting.id;
    setDeleting(null);
    void remove(id);
  };

  const columns: TableColumn<SelfBanner>[] = [
    {
      key: 'type',
      label: '유형',
      cell: (b) => (
        <Badge tone="neutral">
          {b.bannerType === 'NOTICE' ? '공지' : '외부앱'}
        </Badge>
      ),
    },
    { key: 'position', label: '위치', faint: true, cell: (b) => b.position },
    { key: 'title', label: '제목', strong: true, cell: (b) => b.title },
    { key: 'link', label: '링크', faint: true, cell: (b) => b.linkUrl },
    { key: 'priority', label: '우선순위', num: true, cell: (b) => b.priority },
    {
      key: 'limit',
      label: '일일 상한',
      num: true,
      cell: (b) => b.dailyImpressionLimit ?? '무제한',
    },
    {
      key: 'enabled',
      label: '상태',
      cell: (b) => (
        <Switch label="노출" checked={b.enabled} onChange={() => toggle(b)} />
      ),
    },
    {
      key: 'delete',
      label: '',
      cell: (b) => (
        <Button
          variant="text"
          color="danger"
          size="small"
          onClick={() => setDeleting(b)}
        >
          삭제
        </Button>
      ),
    },
  ];

  const body = () => {
    if (isLoading) return <Skeleton shape="table" />;
    if (isError)
      return <Notice tone="danger" title="자체 배너를 불러오지 못했어요" />;
    return (
      <ReportTable
        caption="자체 배너"
        columns={columns}
        rows={list}
        rowKey={(b) => String(b.id)}
        empty="아직 등록된 자체 배너가 없어요"
      />
    );
  };

  return (
    <DetailSection
      title="자체 배너 (공지 · 외부 앱)"
      actions={
        <Button
          variant="weak"
          size="small"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? '취소' : '추가'}
        </Button>
      }
    >
      <Stack>
        <Text tone="sub" size="sub">
          토스 광고를 받지 못했을 때 대신 보여요. 위치마다 켜 둔 배너 중
          우선순위가 낮은 것부터 보여요.
        </Text>

        {showForm && (
          <Panel>
            <Form density="compact" onSubmit={(e) => e.preventDefault()}>
              <Columns>
                <Field id="banner-type" label="유형">
                  <Dropdown
                    id="banner-type"
                    label="유형"
                    options={TYPE_OPTIONS}
                    value={form.bannerType}
                    onChange={(v) => setForm({ ...form, bannerType: v })}
                  />
                </Field>
                <Field id="banner-position" label="노출 위치">
                  <Dropdown
                    id="banner-position"
                    label="노출 위치"
                    options={POSITION_OPTIONS}
                    value={form.position}
                    onChange={(v) => setForm({ ...form, position: v })}
                  />
                </Field>
              </Columns>
              <Field id="banner-title" label="제목">
                <TextInput
                  id="banner-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="예: 새 공지사항 / 나만그래 앱 추천"
                />
              </Field>
              <Field id="banner-image" label="이미지 URL">
                <TextInput
                  id="banner-image"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </Field>
              <Field id="banner-link" label="링크 URL">
                <TextInput
                  id="banner-link"
                  value={form.linkUrl}
                  onChange={(e) =>
                    setForm({ ...form, linkUrl: e.target.value })
                  }
                  placeholder="/notice/123 또는 intoss://onlyme 등"
                />
              </Field>
              <Columns>
                <Field
                  id="banner-priority"
                  label="우선순위"
                  help="낮을수록 먼저 보여요."
                >
                  <AmountInput
                    id="banner-priority"
                    unit="순위"
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: Number(e.target.value) || 0,
                      })
                    }
                  />
                </Field>
                <Field
                  id="banner-limit"
                  label="유저당 1일 노출 상한"
                  help="0이면 제한이 없어요."
                >
                  <AmountInput
                    id="banner-limit"
                    unit="회"
                    value={form.dailyImpressionLimit}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dailyImpressionLimit: Number(e.target.value) || 0,
                      })
                    }
                  />
                </Field>
              </Columns>
              <Inline justify="end">
                <Button onClick={submit}>저장</Button>
              </Inline>
            </Form>
          </Panel>
        )}

        {body()}
      </Stack>

      <ConfirmDialog
        open={deleting !== null}
        title="이 배너를 지울까요?"
        description={
          deleting
            ? `「${deleting.title}」 배너가 사라지고 되돌릴 수 없어요.`
            : undefined
        }
        confirmLabel="지우기"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
      <Toast open={failure !== null} onClose={closeToast} tone="danger">
        {failure}
      </Toast>
    </DetailSection>
  );
};

export default AdminSelfBannerManagement;
