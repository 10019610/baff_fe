// @vitest-environment jsdom
// M-047 문의 상세 모달 계약 — 답변 등록 · 상태 바꾸기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getInquiryDetail: vi.fn(),
    replyToInquiry: vi.fn(),
    updateInquiryStatus: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminInquiryDetailModal from '../AdminInquiryDetailModal';

const api = vi.mocked(adminApi);

const detail = {
  inquiryId: 5,
  userId: 9,
  nickname: '민지',
  email: 'minji@example.com',
  title: '체중이 저장되지 않아요',
  content: '어제 기록이 사라졌어요',
  inquiryType: 'BUG',
  inquiryStatus: 'RECEIVED',
  regDateTime: '2026-12-01T10:00:00',
  replies: [
    {
      replyId: 1,
      content: '확인 중이에요',
      adminId: 1,
      adminNickname: '운영자',
      regDateTime: '2026-12-02T10:00:00',
    },
  ],
};

function renderModal() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminInquiryDetailModal inquiryId={5} open onClose={() => {}} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// ── 화면마다 다른 손동작(옛 화면 → LDS 화면에서 바뀌는 곳은 여기만) ──
/** LDS 화면: LDS 고르기 「상태」를 열고 항목을 누른다(옛 화면은 shadcn 고르기를 키로 열었다) */
async function chooseStatus(label: string) {
  fireEvent.click(await screen.findByRole('button', { name: '상태' }));
  fireEvent.click(await screen.findByRole('option', { name: label }));
}

beforeAll(() => {
  // jsdom 에 없는 브라우저 함수(옛 Radix 고르기 · LDS 고르기 창이 부른다)
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
});
beforeEach(() => {
  vi.clearAllMocks();
  api.getInquiryDetail.mockResolvedValue({ data: detail } as never);
  api.replyToInquiry.mockResolvedValue({ data: null } as never);
  api.updateInquiryStatus.mockResolvedValue({ data: null } as never);
});
afterEach(cleanup);

describe('문의 상세 모달 계약', () => {
  it('상세를 그린다 — getInquiryDetail(id) · 내용 · 답변', async () => {
    renderModal();
    expect(await screen.findByText('체중이 저장되지 않아요')).toBeTruthy();
    expect(api.getInquiryDetail).toHaveBeenCalledWith(5);
    expect(screen.getByText('어제 기록이 사라졌어요')).toBeTruthy();
    expect(screen.getByText('확인 중이에요')).toBeTruthy();
  });

  it('답변 등록 — 앞뒤 공백을 뺀 글로 replyToInquiry(id, 글)', async () => {
    renderModal();
    await screen.findByText('체중이 저장되지 않아요');
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '  고쳤어요  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /답변 등록/ }));
    await waitFor(() =>
      expect(api.replyToInquiry).toHaveBeenCalledWith(5, '고쳤어요')
    );
  });

  it('빈 답변은 보내지 않는다', async () => {
    renderModal();
    await screen.findByText('체중이 저장되지 않아요');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /답변 등록/ }));
    expect(api.replyToInquiry).not.toHaveBeenCalled();
  });

  it('상태 바꾸기 — 종료 고르면 updateInquiryStatus(id, CLOSED)', async () => {
    renderModal();
    await screen.findByText('체중이 저장되지 않아요');
    await chooseStatus('종료');
    await waitFor(() =>
      expect(api.updateInquiryStatus).toHaveBeenCalledWith(5, 'CLOSED')
    );
  });
});
