// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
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
  it("§13-9 accent · viewport — .lds-scope 에 data-lds-accent 를 바로 · 화면 높이 클래스 · 안 주면 예전 그대로", () => {
    const { container } = render(
      <>
        <LumpenScope accent="gotgot" viewport>가</LumpenScope>
        <LumpenScope>나</LumpenScope>
      </>,
    );
    const [on, off] = [...container.children] as HTMLElement[];
    expect(on.getAttribute("data-lds-accent")).toBe("gotgot");
    expect(on.className).toBe("lds-scope lds-scope--viewport");
    expect(off.hasAttribute("data-lds-accent")).toBe(false);
    expect(off.className).toBe("lds-scope");
  });
  it("§13-9 fonts — swap 은 precedence 없이(그리기를 멈추지 않음) · none 은 링크를 걸지 않는다", () => {
    const swap = render(<LumpenScope fonts="swap">x</LumpenScope>);
    const links = [...swap.container.querySelectorAll('link[rel="stylesheet"]')];
    expect(links.map((l) => l.getAttribute("href"))).toEqual([PRETENDARD_CSS, MARU_BURI_CSS]);
    expect(links.every((l) => !l.hasAttribute("precedence") && !l.hasAttribute("data-precedence"))).toBe(true);
    swap.unmount();
    const none = render(<LumpenScope fonts="none">y</LumpenScope>);
    expect(none.container.querySelectorAll("link").length).toBe(0);
  });
});
