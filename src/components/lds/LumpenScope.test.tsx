// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.17.0 · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/). 다른 점은 이 줄 아래 「🔁 사본 차이」에만 적는다.
// @vitest-environment jsdom
// M-077 럼펜 층 감싸기(위키 lds §13-7) — 실제 화면 · 시안 탭이 같은 속성 값을 쓴다.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LUMPEN_BRAND, LumpenScope, MARU_BURI_CSS, PRETENDARD_CSS } from "./LumpenScope";

afterEach(cleanup);

describe("LumpenScope", () => {
  it(".lds-scope + data-lds-brand=lumpen · 넘긴 class 를 붙인다", () => {
    const { container } = render(<LumpenScope className="p-4">본문</LumpenScope>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe("lds-scope p-4");
    expect(root.getAttribute("data-lds-brand")).toBe(LUMPEN_BRAND);
    expect(root.textContent).toBe("본문");
  });
  it("글꼴 파일 둘을 건다(Pretendard · 마루부리)", () => {
    const { container } = render(<LumpenScope>x</LumpenScope>);
    const hrefs = [...container.ownerDocument.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute("href"));
    expect(hrefs).toEqual(expect.arrayContaining([PRETENDARD_CSS, MARU_BURI_CSS]));
  });
  // 🔁 사본 차이(M-047): precedence 가 있으면 React 가 글꼴 CSS 를 다 받을 때까지 화면을 멈춘다(CDN 이 느리면 빈 화면)
  it("글꼴 CSS 가 화면 그리기를 막지 않는다(precedence 없음)", () => {
    const { container } = render(<LumpenScope>보임</LumpenScope>);
    const links = [...container.ownerDocument.querySelectorAll('link[rel="stylesheet"]')];
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect(l.hasAttribute("data-precedence")).toBe(false);
    expect(container.textContent).toContain("보임");
  });
});
