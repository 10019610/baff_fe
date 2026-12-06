// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.1.0 — 럼펜 층 감싸기(M-077 · 위키 lds §13-7 · §13-9) — 실제 화면을 LDS 완성안으로 그릴 때 이것 하나로 감싼다.
// .lds-scope(토스형 뼈대 · 라즈베리) + data-lds-brand="lumpen"(마루부리 제목 · lds-lumpen.css) + 글꼴 파일 링크.
// 앱 전체 글꼴은 그대로 — 감싼 안쪽만 Pretendard · 마루부리를 쓴다. 서버 컴포넌트(상태 없음).
//   accent = 주 색 바꿔 끼우기(data-lds-accent · lds-signature.css) · viewport = 감싸기가 화면 높이를 채운다(AppShell 을 틀로 쓸 때).
//   fonts = 글꼴 CSS 링크 거는 법 — "block"(기본 · React precedence: 받을 때까지 그리기를 멈춰 글꼴이 바뀌어 튀지 않음 · Next 서버 렌더) ·
//           "swap"(precedence 없이 그 자리에 · 먼저 그리고 글꼴은 받는 대로 바뀜 · Vite 같은 클라이언트 렌더에서 CDN 이 느려도 빈 화면 없음) · "none"(앱이 따로 건다).
import type { ReactNode } from "react";

import type { LdsAccent } from "./accents";

export const PRETENDARD_CSS = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
export const MARU_BURI_CSS = "https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css";

export const LUMPEN_BRAND = "lumpen";

export function LumpenScope({
  className,
  accent,
  viewport = false,
  fonts = "block",
  children,
}: {
  className?: string | undefined;
  accent?: LdsAccent | undefined;
  viewport?: boolean | undefined;
  fonts?: "block" | "swap" | "none" | undefined;
  children: ReactNode;
}) {
  const classes = ["lds-scope", viewport ? "lds-scope--viewport" : null, className ?? null].filter(Boolean).join(" ");
  return (
    <div className={classes} data-lds-brand={LUMPEN_BRAND} data-lds-accent={accent}>
      {fonts === "block" ? (
        <>
          <link rel="stylesheet" href={PRETENDARD_CSS} precedence="default" />
          <link rel="stylesheet" href={MARU_BURI_CSS} precedence="default" />
        </>
      ) : fonts === "swap" ? (
        <>
          <link rel="stylesheet" href={PRETENDARD_CSS} />
          <link rel="stylesheet" href={MARU_BURI_CSS} />
        </>
      ) : null}
      {children}
    </div>
  );
}
