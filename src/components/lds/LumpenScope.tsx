// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.17.0 · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/). 다른 점은 이 줄 아래 「🔁 사본 차이」에만 적는다.
// M-077 럼펜 층 감싸기(위키 lds §13-7) — 실제 화면을 LDS 완성안으로 그릴 때 이것 하나로 감싼다.
// .lds-scope(토스형 뼈대 · 라즈베리) + data-lds-brand="lumpen"(마루부리 제목 · lds-lumpen.css) + 글꼴 파일 링크.
// 앱 전체 글꼴은 그대로 — 감싼 안쪽만 Pretendard · 마루부리를 쓴다. 서버 컴포넌트(상태 없음).
import type { ReactNode } from "react";

export const PRETENDARD_CSS = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
export const MARU_BURI_CSS = "https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css";

export const LUMPEN_BRAND = "lumpen";

export function LumpenScope({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={className ? `lds-scope ${className}` : "lds-scope"} data-lds-brand={LUMPEN_BRAND}>
      {/* 🔁 사본 차이(M-047 · 올릴 후보): precedence 를 빼 글꼴 CSS 가 화면 그리기를 막지 않게(받으면 글꼴만 바뀜) */}
      <link rel="stylesheet" href={PRETENDARD_CSS} />
      <link rel="stylesheet" href={MARU_BURI_CSS} />
      {children}
    </div>
  );
}
