// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 밑줄 탭(위키 lds §14-7) — 역할 · 고른 탭 · 키보드 · 미끄러지는 막대.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Tabs } from "./tabs";

afterEach(cleanup);

const ITEMS = [
  { id: "overview", label: "개요", content: <p>개요 몸</p> },
  { id: "trend", label: "추이", count: 3, content: <p>추이 몸</p> },
  { id: "detail", label: "상세", content: <p>상세 몸</p> },
];

describe("Tabs", () => {
  it("tablist · 고른 탭 aria-selected · 몸은 고른 것 하나", () => {
    render(<Tabs label="대시보드 구역" items={ITEMS} />);
    expect(screen.getByRole("tablist", { name: "대시보드 구역" })).toBeTruthy();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    const panel = screen.getByRole("tabpanel");
    expect(panel.textContent).toBe("개요 몸");
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0].id);
    expect(screen.queryByText("추이 몸")).toBeNull();
    expect(tabs[1].textContent).toContain("3");
  });
  it("누르면 바뀌고 onChange", () => {
    const onChange = vi.fn();
    render(<Tabs label="구역" items={ITEMS} onChange={onChange} />);
    fireEvent.click(screen.getByRole("tab", { name: /추이/ }));
    expect(screen.getByRole("tabpanel").textContent).toBe("추이 몸");
    expect(onChange).toHaveBeenCalledWith("trend");
  });
  it("키보드 — 오른쪽 · 왼쪽(돌아감) · Home · End 로 옮기고 초점도 따라감", () => {
    render(<Tabs label="구역" items={ITEMS} defaultValue="trend" />);
    const tab = (n: string) => screen.getByRole("tab", { name: new RegExp(n) });
    fireEvent.keyDown(tab("추이"), { key: "ArrowRight" });
    expect(tab("상세").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tab("상세"));
    fireEvent.keyDown(tab("상세"), { key: "ArrowRight" });
    expect(tab("개요").getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tab("개요"), { key: "End" });
    expect(tab("상세").getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tab("상세"), { key: "Home" });
    expect(tab("개요").getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tab("개요"), { key: "ArrowLeft" });
    expect(tab("상세").getAttribute("aria-selected")).toBe("true");
  });
  it("미끄러지는 막대 하나(화면 읽기에서 숨김)", () => {
    const { container } = render(<Tabs label="구역" items={ITEMS} />);
    const bars = container.querySelectorAll(".lds-utabs__bar");
    expect(bars).toHaveLength(1);
    expect(bars[0].getAttribute("aria-hidden")).toBe("true");
  });
});
