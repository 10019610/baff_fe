// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// M-076 · M-077 말투(위키 lds §13-6 · §13-7) — LDS 화면의 빈 화면 · 안내 문구 원본은 여기 한 곳.
// 해요체는 그대로(글쓰기 기준 §5) · 럼펜 말투는 만든 사람이 직접 말하듯 짧고 담백하게, 빈 화면엔 다음 걸음 한 줄.
// 🔴 기능 안내(저장 안 됨 · 승인 막힘)는 여기 두지 않는다 — 말투로 바꾸면 안 되는 문장이다.

export const PLAIN_VOICE = {
  listDescription: "모든 프로젝트 QA 건이에요",
  listEmpty: "이 탭에는 QA 건이 없어요",
  briefMissing: "아직 AI 작업 설명이 없어요",
  blockersNone: "없어요",
  tagMeta: "거래를 입력할 때 계정과목 아래에서 고르는 이름이에요",
  tagPlaceholder: "태그 이름을 적어 주세요",
  tagsEmpty: "아직 등록된 태그가 없어요",
  memoPlaceholder: "거래 내용을 적어 주세요",
  tableEmpty: "조건에 맞는 거래가 없어요",
  searchPlaceholder: "적요로 찾아요",
} as const;

export type Voice = Record<keyof typeof PLAIN_VOICE, string>;

export const LUMPEN_VOICE: Voice = {
  listDescription: "만든 것은 배포 전에 여기서 한 번씩 확인을 받아요",
  listEmpty: "이 탭은 지금 조용해요. 다른 탭을 열어 볼까요?",
  briefMissing: "AI 가 아직 설명을 쓰지 않았어요. 올라오면 여기서 먼저 보여 드릴게요",
  blockersNone: "막는 것이 없어요",
  tagMeta: "거래에 붙여 두면 어디에 썼는지 한눈에 모아 볼 수 있어요",
  tagPlaceholder: "어떤 이름으로 모아 볼까요?",
  tagsEmpty: "아직 태그가 없어요. 자주 쓰는 지출부터 하나 만들어 볼까요?",
  memoPlaceholder: "무엇에 쓴 돈인가요?",
  tableEmpty: "이 조건에는 거래가 없어요. 기간을 넓혀 볼까요?",
  searchPlaceholder: "기억나는 낱말로 찾아봐요",
};
