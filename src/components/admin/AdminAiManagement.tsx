// M-047 AI 기능 — 기능마다 즉시 반영되는 스위치(LDS Switch). 동작은 옛 화면 그대로.
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { EmptyState, Skeleton } from '../lds/common';
import { Text } from '../lds/content';
import { PageStack, Stack } from '../lds/parts-finance';
import { DetailSection, PageHead } from '../lds/patterns';
import { Notice } from '../lds/shell';
import { Switch } from '../lds/common-client';
import { adminApi } from '../../services/api/admin.api';

interface AiFeatureConfig {
  id: number;
  featureType: string;
  enabled: boolean;
  description: string;
}

const FEATURE_LABELS: Record<string, { name: string; desc: string }> = {
  RUNNING: {
    name: '달리기 AI 분석',
    desc: '달리기 기록을 AI가 분석해 현황 평가 · 추세 분석 · 개선 제안을 보여 줘요. Haiku · Sonnet 두 모델을 함께 돌려요.',
  },
  FASTING: {
    name: '간헐적 단식 AI 분석',
    desc: '단식 기록을 AI가 분석해 달성률 · 패턴 분석 · 모드 추천 · 개선 제안을 보여 줘요. Haiku · Sonnet 두 모델을 함께 돌려요.',
  },
};

const AdminAiManagement = () => {
  const queryClient = useQueryClient();

  const { data: configs = [], isLoading } = useQuery<AiFeatureConfig[]>({
    queryKey: ['adminAiConfigs'],
    queryFn: async () => (await adminApi.getAiFeatureConfigs()).data,
  });

  const handleToggle = async (config: AiFeatureConfig) => {
    try {
      await adminApi.updateAiFeatureConfig(config.id, {
        enabled: !config.enabled,
      });
      await queryClient.refetchQueries({ queryKey: ['adminAiConfigs'] });
    } catch (err) {
      console.error('AI 설정 업데이트 실패:', err);
    }
  };

  return (
    <PageStack width="content">
      <PageHead
        title="AI 기능"
        description="AI 분석 기능을 켜고 꺼요. 켜면 Anthropic API 호출 비용이 생겨요."
      />

      <Notice tone="warning" title="비용 참고">
        <Text size="sub">
          Haiku 요청 한 번에 약 $0.001 · Sonnet 요청 한 번에 약 $0.01이에요.
        </Text>
        <Text size="sub">사용자가 새 기록을 더할 때만 불러요(캐시 적용).</Text>
        <Text size="sub">
          두 모델을 합쳐 사용자 한 명에 한 달 약 $0.33이에요(하루 한 번 기록
          기준).
        </Text>
      </Notice>

      {isLoading ? (
        <Skeleton shape="detail" rows={2} />
      ) : configs.length === 0 ? (
        <EmptyState
          icon="settings"
          title="AI 기능 설정이 없어요"
          description="서버 설정을 확인해 주세요."
        />
      ) : (
        <DetailSection title="기능">
          <Stack gap="sm">
            {configs.map((config) => {
              const meta = FEATURE_LABELS[config.featureType] ?? {
                name: config.featureType,
                desc: config.description,
              };
              return (
                <Switch
                  key={config.id}
                  label={meta.name}
                  description={meta.desc}
                  checked={config.enabled}
                  onChange={() => handleToggle(config)}
                />
              );
            })}
          </Stack>
        </DetailSection>
      )}
    </PageStack>
  );
};

export default AdminAiManagement;
