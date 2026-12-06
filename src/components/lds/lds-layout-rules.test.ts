// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// M-096 — 화면 폭 계산은 jsdom 이 못 하므로 규칙 자체를 지킨다(실제 모양은 폰 폭 미리보기로 확인 · 위키 lds §14-0 · 표 두 종류).
const CSS = readFileSync(join(__dirname, "../../styles/lds/lds.css"), "utf8");
const rule = (selector: string) => {
  const at = CSS.indexOf(`${selector} {`);
  expect(at, `${selector} 규칙이 없다`).toBeGreaterThanOrEqual(0);
  return CSS.slice(at, CSS.indexOf("}", at));
};

describe("LDS 배치 규칙", () => {
  it("고르기(Segmented) 칸은 늘 같은 폭 — 흰 알약 폭 계산과 맞는다", () => {
    const seg = rule(".lds-segmented");
    expect(seg).toContain("grid-auto-columns: 1fr");
    expect(rule(".lds-segmented label")).not.toContain("flex: 1");
  });

  it("보고서형 표 고정 첫 칸은 스크롤 칸 왼쪽 여백까지 덮는다", () => {
    const pad = rule(".lds-table-scroll").match(/padding: (\d+)px/)?.[1];
    const sticky = rule(".lds-table--report th:first-child, .lds-table--report td:first-child");
    expect(sticky).toContain(`box-shadow: -${pad}px 0 0 var(--lds-surface)`);
  });
});
