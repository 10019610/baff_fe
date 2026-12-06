// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 아이콘(위키 lds §14-8) — 크기 셋 · 선 굵기 고정 · 뜻이 있을 때만 화면 읽기.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ICON_NAMES, Icon } from "./icons";

afterEach(cleanup);

describe("Icon", () => {
  it("꾸밈 아이콘은 숨김 · 기본 20 · 선 1.75 · 글자 색", () => {
    const { container } = render(<Icon name="plus" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("width")).toBe("20");
    expect(svg.getAttribute("stroke-width")).toBe("1.75");
    expect(svg.getAttribute("stroke")).toBe("currentColor");
  });
  it("label 을 주면 그림 이름 · 크기 small 16 · large 24", () => {
    render(<Icon name="trash" label="지우기" size="small" />);
    expect(screen.getByRole("img", { name: "지우기" }).getAttribute("width")).toBe("16");
    const { container } = render(<Icon name="x" size="large" />);
    expect(container.querySelector("svg")!.getAttribute("height")).toBe("24");
  });
  it("어드민이 쓰는 lucide 32종을 모두 담는다(이름 바꿈 포함)", () => {
    const need = ["arrow-left", "arrow-left-right", "chart-bar", "book-open", "calculator", "check", "chevron-down", "chevron-left", "chevron-right", "clipboard-check", "coins", "database", "download", "pencil", "eye", "eye-off", "file-text", "folder", "image", "inbox", "dashboard", "chart-line", "loader", "menu", "palette", "plus", "search", "settings", "trash", "users", "x"];
    expect(need.filter((n) => !ICON_NAMES.includes(n as never))).toEqual([]);
    for (const n of ICON_NAMES) {
      const { container } = render(<Icon name={n} />);
      expect(container.querySelector("svg")!.children.length).toBeGreaterThan(0);
      cleanup();
    }
  });
});
