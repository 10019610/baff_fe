// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.0.0 — LDS 앱 색(위키 lds §13-9) — 다른 앱 어드민이 자기 시그니처 색으로 바꿔 끼우는 data-lds-accent 값.
// 디자인 시험 여섯 색(design-trial/palette · §13-5)과 따로 둔다 — 시험 견본에 섞이지 않게. 색 값은 src/styles/lds-signature.css 한 곳.
export const APP_ACCENTS = [
  { id: "gotgot", label: "곳곳 코랄", source: "곳곳 코랄을 흰 글자 대비 4.5:1 이상으로 진하게(원래 색 · 값은 lds-signature.css 와 위키 §13-9)" },
] as const satisfies readonly { id: string; label: string; source: string }[];

/** 시험 견본 여섯 색 + 앱 색 — LumpenScope accent 로 넘기는 값 */
export type LdsAccent = "raspberry" | "petrol" | "indigo" | "plum" | "olive" | "navy" | (typeof APP_ACCENTS)[number]["id"];
