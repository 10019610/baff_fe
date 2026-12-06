// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// M-074 글자 위계 질문(위키 lds §13-2): 화면 패턴의 글자 크기를 토큰으로 뺐다. 기본값은 이전 숫자와 같아야 토스형이 그대로다.
const CSS = readFileSync(join(__dirname, "../../styles/lds/lds.css"), "utf8");
const ROOT = CSS.slice(CSS.indexOf(":root"), CSS.indexOf("}", CSS.indexOf(":root")));

const DEFAULTS = {
  "--lds-size-section-title": "17px",
  "--lds-size-body": "15px",
  "--lds-size-row-title": "16px",
  "--lds-size-sub": "14px",
  "--lds-size-meta": "13px",
} as const;

const USES: [selector: string, token: keyof typeof DEFAULTS][] = [
  [".lds-page-head__desc", "--lds-size-body"],
  [".lds-list__empty", "--lds-size-body"],
  [".lds-row__title", "--lds-size-row-title"],
  [".lds-row__meta", "--lds-size-meta"],
  [".lds-detail__eyebrow", "--lds-size-meta"],
  [".lds-detail__sub", "--lds-size-sub"],
  [".lds-section__title", "--lds-size-section-title"],
  [".lds-section__body", "--lds-size-body"],
  [".lds-action-bar__note", "--lds-size-meta"],
  [".lds-field__label", "--lds-size-sub"],
  [".lds-field__help", "--lds-size-meta"],
  [".lds-field__error", "--lds-size-meta"],
  [".lds-summary", "--lds-size-sub"],
];

function ruleOf(selector: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return CSS.match(new RegExp(`(^|\\n)${esc}\\s*\\{([^}]*)\\}`))?.[2] ?? "";
}

describe("글자 크기 토큰 — 기본값 = 이전 숫자", () => {
  it.each(Object.entries(DEFAULTS))("%s: %s", (token, value) => {
    expect(ROOT).toMatch(new RegExp(`${token}:\\s*${value};`));
  });
});

describe("화면 패턴이 글자 크기 토큰을 쓴다", () => {
  it.each(USES)("%s → %s", (selector, token) => {
    const rule = ruleOf(selector);
    expect(rule, `${selector} 규칙 없음`).not.toBe("");
    expect(rule).toContain(`font-size: var(${token})`);
  });
});
