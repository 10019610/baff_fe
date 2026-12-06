// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// §13-9 앱 어드민 요청 차트 1.15.0 — 기간 막대 · 묶음 · 쌓은 · 가로 막대 · 세로 표시선 · 점선 계열.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { BarChart, GanttChart, GroupedBarChart, HBarChart, LineChart, dayNumber, weekTicks } from "./charts";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {
      this.cb([{ contentRect: { width: 480 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);

const ITEMS = [
  { id: "a", label: "홈 배너", start: "2026-12-01", end: "2026-12-10" },
  { id: "b", label: "피드 광고 아주 긴 이름입니다", start: "2026-12-08", end: "2026-12-20", slot: 2 },
];

describe("기간 막대(O1)", () => {
  it("날 수 · 월요일 눈금", () => {
    expect(dayNumber("2026-12-02")! - dayNumber("2026-12-01")!).toBe(1);
    expect(dayNumber("2026-02-30")).toBeNull();
    // 2026-12-01 은 화요일 → 첫 월요일 12-07
    const t = weekTicks(dayNumber("2026-12-01")!, dayNumber("2026-12-21")!);
    expect(t.map((d) => d - dayNumber("2026-12-01")!)).toEqual([6, 13, 20]);
  });
  it("줄마다 막대 · 계열 색 칸 · 긴 이름은 줄이고 전체는 title · 오늘 선", () => {
    const { container } = render(<GanttChart title="광고 예약" items={ITEMS} today="2026-12-09" />);
    expect(screen.getByRole("img", { name: "광고 예약 기간 막대 차트 · 일정 2개" })).toBeTruthy();
    const bars = container.querySelectorAll("rect.lds-chart__bar");
    expect(bars).toHaveLength(2);
    expect(bars[1]!.getAttribute("fill")).toBe("var(--lds-chart-2)");
    expect(container.textContent).toContain("피드 광고 아주…");
    expect(container.querySelector(".lds-gantt__today")).toBeTruthy();
    expect(container.textContent).toContain("12/7");
  });
  it("오늘이 범위 밖이면 선 없음 · 표로 보기 = 일수", () => {
    const { container } = render(<GanttChart title="광고 예약" items={ITEMS} today="2027-01-30" />);
    expect(container.querySelector(".lds-gantt__today")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "표로 보기" }));
    expect(screen.getByRole("cell", { name: "13" })).toBeTruthy();
  });
  it("일정이 없으면 빈 글", () => {
    render(<GanttChart title="광고 예약" items={[]} />);
    expect(screen.getByText("그릴 일정이 없어요")).toBeTruthy();
  });
});

const GROUPS = [
  { label: "1월", values: [10, 20] },
  { label: "2월", values: [15, 5] },
];

describe("묶음 · 쌓은 막대(O3 · O17)", () => {
  it("grouped — 계열마다 막대 · 늘 범례", () => {
    const { container } = render(<GroupedBarChart title="채널별" series={["앱", "웹"]} data={GROUPS} />);
    expect(container.querySelectorAll("path.lds-chart__bar")).toHaveLength(4);
    expect(container.querySelector(".lds-chart__legend")!.textContent).toBe("앱웹");
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("묶음");
  });
  it("stacked — 합계 열 · 표로 보기", () => {
    render(<GroupedBarChart title="채널별" series={["앱", "웹"]} data={GROUPS} layout="stacked" />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("쌓은");
    fireEvent.click(screen.getByRole("button", { name: "표로 보기" }));
    expect(screen.getByRole("columnheader", { name: "합계" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "30" })).toBeTruthy();
  });
});

describe("가로 막대(O18)", () => {
  it("줄마다 이름 · 값 · 첫 줄 대비", () => {
    render(<HBarChart title="가입 깔때기" data={[{ label: "방문", value: 1000 }, { label: "가입", value: 250 }]} unit="명" share />);
    expect(screen.getByRole("list", { name: "가입 깔때기" })).toBeTruthy();
    expect(screen.getByText("250명")).toBeTruthy();
    expect(screen.getByText("25%", { exact: false })).toBeTruthy();
  });
});

describe("세로 표시선 · 점선 계열(O15 · O16)", () => {
  it("선 차트 markers — 그 칸에 선 · 이름 · 표로 보기 「표시」", () => {
    const { container } = render(
      <LineChart title="DAU" x={["1일", "2일", "3일"]} series={[{ name: "실제", values: [1, 2, 3] }, { name: "추정", values: [1, 2, 4], dashed: true }]} markers={[{ at: "2일", label: "배포" }]} />,
    );
    expect(container.querySelectorAll(".lds-chart__marker line")).toHaveLength(1);
    expect(container.querySelector(".lds-chart__marker")!.textContent).toBe("배포");
    expect(container.querySelectorAll(".lds-chart__line--dashed")).toHaveLength(1);
    expect(container.querySelector(".lds-chart__swatch--dashed")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "표로 보기" }));
    expect(screen.getByRole("columnheader", { name: "표시" })).toBeTruthy();
  });
  it("없는 x 는 건너뜀 · 막대 차트도 markers · 안 주면 그대로", () => {
    const { container } = render(<BarChart title="매출" data={[{ label: "1월", value: 3 }, { label: "2월", value: 4 }]} markers={[{ at: "2월", label: "가격 변경" }, { at: "9월", label: "없음" }]} />);
    expect(container.querySelectorAll(".lds-chart__marker line")).toHaveLength(1);
    cleanup();
    const plain = render(<LineChart title="DAU" x={["1일", "2일"]} series={[{ name: "실제", values: [1, 2] }]} />);
    expect(plain.container.querySelector(".lds-chart__marker")).toBeNull();
    expect(plain.container.querySelector(".lds-chart__line--dashed")).toBeNull();
  });
});
