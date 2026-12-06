// @vitest-environment jsdom
// M-047 스마트발송 화면 계약 — 설정 저장 · 수동 실행이 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getSmartPushConfigs: vi.fn(),
    getSmartPushHistory: vi.fn(),
    updateSmartPushConfig: vi.fn(),
    triggerSmartPush: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminSmartPushManagement from '../AdminSmartPushManagement';

const api = vi.mocked(adminApi);

const exchange = {
  id: 1,
  pushType: 'EXCHANGE_REMINDER',
  enabled: true,
  title: '꺼낼 그램',
  body: '바꿔 보세요',
  deepLink: '/profile',
  thresholdDays: 7,
  cronExpression: null,
  templateCode: 'code-1',
  targetStrategy: 'BALANCE_OVER_100G',
};

function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminSmartPushManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getSmartPushConfigs.mockResolvedValue({ data: [exchange] } as never);
  api.getSmartPushHistory.mockResolvedValue({ data: { content: [] } } as never);
  api.updateSmartPushConfig.mockResolvedValue({ data: {} } as never);
  api.triggerSmartPush.mockResolvedValue({ data: {} } as never);
});
afterEach(cleanup);

async function openExchangeForm() {
  renderScreen();
  await screen.findByText(/code-1/);
  fireEvent.click(screen.getAllByRole('button', { name: '설정' })[0]);
}

describe('스마트발송 화면 계약', () => {
  it('설정 저장 — 폼 값 전체로 updateSmartPushConfig', async () => {
    await openExchangeForm();
    fireEvent.change(screen.getByPlaceholderText(/changeup-attendance-reminder/), { target: { value: 'code-2' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(api.updateSmartPushConfig).toHaveBeenCalledWith('EXCHANGE_REMINDER', {
        enabled: true,
        title: '꺼낼 그램',
        body: '바꿔 보세요',
        deepLink: '/profile',
        thresholdDays: 7,
        templateCode: 'code-2',
        targetStrategy: 'BALANCE_OVER_100G',
      })
    );
  });

  it('켜 둔 채 템플릿 코드를 비우면 저장 단추가 꺼진다', async () => {
    await openExchangeForm();
    fireEvent.change(screen.getByPlaceholderText(/changeup-attendance-reminder/), { target: { value: '  ' } });
    expect((screen.getByRole('button', { name: '저장' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('활성화를 끄고 저장 — enabled false', async () => {
    await openExchangeForm();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(api.updateSmartPushConfig).toHaveBeenCalledWith(
        'EXCHANGE_REMINDER',
        expect.objectContaining({ enabled: false, templateCode: 'code-1' })
      )
    );
  });

  it('수동 실행 — triggerSmartPush(pushType)', async () => {
    renderScreen();
    await screen.findByText(/code-1/);
    fireEvent.click(screen.getAllByRole('button', { name: /수동 실행/ })[0]);
    await waitFor(() => expect(api.triggerSmartPush).toHaveBeenCalledWith('EXCHANGE_REMINDER'));
  });
});
