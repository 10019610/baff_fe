// @vitest-environment jsdom
// M-047 AI 기능 화면 계약 — 켜고 끄기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getAiFeatureConfigs: vi.fn(),
    updateAiFeatureConfig: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminAiManagement from '../AdminAiManagement';

const api = vi.mocked(adminApi);

function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminAiManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getAiFeatureConfigs.mockResolvedValue({
    data: [
      { id: 1, featureType: 'RUNNING', enabled: false, description: '' },
      { id: 2, featureType: 'FASTING', enabled: true, description: '' },
    ],
  } as never);
  api.updateAiFeatureConfig.mockResolvedValue({ data: {} } as never);
});
afterEach(cleanup);

describe('AI 기능 화면 계약', () => {
  it('꺼진 기능 스위치 — enabled true 로 updateAiFeatureConfig', async () => {
    renderScreen();
    await screen.findByText('달리기 AI 분석');
    fireEvent.click(screen.getAllByRole('switch')[0]);
    await waitFor(() => expect(api.updateAiFeatureConfig).toHaveBeenCalledWith(1, { enabled: true }));
  });

  it('켜진 기능 스위치 — enabled false 로 updateAiFeatureConfig', async () => {
    renderScreen();
    await screen.findByText('간헐적 단식 AI 분석');
    fireEvent.click(screen.getAllByRole('switch')[1]);
    await waitFor(() => expect(api.updateAiFeatureConfig).toHaveBeenCalledWith(2, { enabled: false }));
  });
});
