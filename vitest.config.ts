// M-047 시험 도구 — 어드민 · LDS 사본 시험(jsdom 은 파일 머리 주석으로 고른다)
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
    // 윈도우 폴더(/mnt/c)에서 작업 프로세스가 늦게 떠 시간 초과가 난다 — 동시에 둘만
    maxWorkers: 2,
  },
});
