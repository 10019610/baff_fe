// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 차트(위키 lds §14-8) — 숫자 모양 · 눈금 · 기타 묶기 · 표로 보기 · 숫자 칸 방향.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { BarChart, LineChart, SegmentedBar, StatTile, Treemap, foldParts, formatCompact, niceRange, niceTicks } from "./charts";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {
      this.cb([{ contentRect: { width: 360 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);

describe("숫자 · 눈금", () => {
  it("1만 이상은 만 · 1억 이상은 억", () => {
    expect(formatCompact(9800, "원")).toBe("9,800원");
    expect(formatCompact(48000, "원")).toBe("4.8만원");
    expect(formatCompact(184000000)).toBe("1.8억");
  });
  it("눈금은 0 부터 1 · 2 · 5 간격으로 최댓값을 덮는다", () => {
    expect(niceTicks(1840000)).toEqual([0, 500000, 1000000, 1500000, 2000000]);
    expect(niceTicks(7)).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks(0)).toEqual([0]);
  });
  it("6칸이 넘으면 작은 것부터 기타로 · 0 은 뺀다", () => {
    const parts = [1, 2, 3, 4, 5, 6, 7, 0].map((v, i) => ({ name: `p${i}`, value: v }));
    const out = foldParts(parts);
    expect(out).toHaveLength(6);
    expect(out[0]).toEqual({ name: "p6", value: 7 });
    expect(out[5]).toEqual({ name: "기타", value: 1 + 2 });
  });
});

describe("차트 부품", () => {
  it("막대 — 그림 이름 · 표로 보기로 같은 값을 표로", () => {
    render(<BarChart title="월 매출" unit="원" data={[{ label: "10월", value: 1200 }, { label: "11월", value: 4800 }]} />);
    expect(screen.getByRole("img", { name: /월 매출 막대 차트/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "표로 보기" }));
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByText("4,800")).toBeTruthy();
    expect(screen.getByRole("button", { name: "차트로 보기" }).getAttribute("aria-pressed")).toBe("true");
  });
  it("선 — 계열 둘 이상이면 범례 · 그림 이름에 계열", () => {
    render(<LineChart title="DAU" x={["월", "화", "수"]} series={[{ name: "곳곳", values: [1, 2, 3] }, { name: "나만그래", values: [3, null, 1] }]} />);
    expect(screen.getByRole("img", { name: /곳곳 · 나만그래/ })).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["곳곳", "나만그래"]);
  });
  it("나눔 막대 — 칸 몫 · 화면 읽기 문장 · 범례 값", () => {
    render(<SegmentedBar title="지분" unit="%" parts={[{ name: "김대표", value: 60 }, { name: "이이사", value: 30 }, { name: "박주주", value: 10 }]} />);
    expect(screen.getByRole("img").textContent).toContain("김대표 60%");
    expect(screen.getByText("60%", { selector: ".lds-seg__part" })).toBeTruthy();
    // 12% 미만 칸은 좁아서 글자를 쓰지 않는다(값은 범례 · 표로 보기 · title)
    const parts = document.querySelectorAll(".lds-seg__part");
    expect(parts[2].textContent).toBe("");
    expect(parts[2].getAttribute("title")).toBe("박주주 10% · 10%");
  });
  it("숫자 칸 — 좋은 쪽이면 good · 반대면 bad · 문장으로", () => {
    const { container, rerender } = render(<StatTile label="DAU" value={12040} delta={8} period="지난주" />);
    expect(container.querySelector(".lds-stat__delta--good")?.textContent).toContain("지난주보다 8% 늘었어요");
    rerender(<StatTile label="이탈" value={30} delta={5} goodWhen="down" />);
    expect(container.querySelector(".lds-stat__delta--bad")).toBeTruthy();
  });
});

// 🆕 §14-12 데스크 M-177 — 바닥 자동 · 빈 칸 점선 · 면적 지도

describe("선 차트 바닥 자동 · 빈 칸 점선", () => {
  it("바닥 자동 눈금은 값 범위를 덮고 0 부터 시작하지 않는다", () => {
    expect(niceRange(41200000, 43900000)).toEqual([41000000, 42000000, 43000000, 44000000]);
    const same = niceRange(100, 100);
    expect(same[0]).toBeLessThan(100);
    expect(same[same.length - 1]).toBeGreaterThan(100);
  });
  it("gaps=dashed 면 빈 칸 앞뒤를 점선 하나로 잇는다 · 기본은 끊는다", () => {
    const series = [{ name: "총 평가", values: [10, 12, null, null, 15, 14] }];
    const { container, unmount } = render(<LineChart title="자산" x={["1", "2", "3", "4", "5", "6"]} series={series} baseline="auto" gaps="dashed" />);
    expect(container.querySelectorAll(".lds-chart__gap")).toHaveLength(1);
    unmount();
    const plain = render(<LineChart title="자산" x={["1", "2", "3", "4", "5", "6"]} series={series} />);
    expect(plain.container.querySelectorAll(".lds-chart__gap")).toHaveLength(0);
  });
  it("선이 하나면 끝 이름 없이 오른쪽 끝까지 · 둘이면 끝 이름", () => {
    const one = render(<LineChart title="일봉" x={["1", "2", "3"]} series={[{ name: "종가", values: [100, 110, 105] }]} />);
    expect(one.container.querySelector(".lds-chart__end")).toBeNull();
    expect(Number(one.container.querySelector(".lds-chart__dot")!.getAttribute("cx"))).toBe(360 - 8);
    one.unmount();
    const two = render(<LineChart title="DAU" x={["1", "2"]} series={[{ name: "곳곳", values: [1, 9] }, { name: "나만그래", values: [9, 1] }]} />);
    expect(two.container.querySelectorAll(".lds-chart__end")).toHaveLength(2);
  });
  it("🆕 refLine — 기준선 점선 + 이름 · 축 범위에 들고 표로 보기에 한 줄", () => {
    const { container } = render(<LineChart title="일봉" x={["1", "2", "3"]} series={[{ name: "종가", values: [100, 110, 105] }]} unit="원" baseline="auto" refLine={{ value: 90, label: "평단" }} />);
    expect(container.querySelector(".lds-chart__ref line")).toBeTruthy();
    expect(container.querySelector(".lds-chart__ref text")!.textContent).toBe("평단 90원");
    const ticks = [...container.querySelectorAll(".lds-chart__grid text")].map((t) => Number((t.textContent ?? "").replace(/[^0-9.]/g, "")));
    expect(Math.min(...ticks)).toBeLessThanOrEqual(90);
    fireEvent.click(screen.getAllByRole("button", { name: "표로 보기" }).at(-1)!);
    expect(screen.getByRole("cell", { name: "평단" }).nextElementSibling?.textContent).toBe("90");
  });
});

describe("면적 지도", () => {
  const tiles = [
    { id: "a", x: 0, y: 0, w: 60, h: 60, tone: "up" as const, step: 3 as const, size: "large" as const, name: "삼성전자", value: "+3.4%", minor: "비중 41%", detail: ["삼성전자", "하루 +3.4%", "비중 41%"] },
    { id: "b", x: 60, y: 0, w: 40, h: 60, tone: "unknown" as const, size: "small" as const, name: "펀드", value: "—", detail: ["펀드", "하루 등락 모름"] },
  ];
  it("칸 위치는 판 비율 · 색은 방향 + 단계 · 작은 칸은 값만", () => {
    const { container } = render(<Treemap title="지도" tiles={tiles} width={100} height={60} />);
    const cells = container.querySelectorAll<HTMLButtonElement>(".lds-treemap__cell");
    expect(cells[1].style.left).toBe("60%");
    expect(cells[0].querySelector(".lds-treemap__tile--up.lds-treemap__tile--step3")).not.toBeNull();
    expect(cells[1].querySelector(".lds-treemap__tile--unknown")).not.toBeNull();
    expect(cells[1].textContent).toBe("—");
    expect(cells[0].getAttribute("aria-label")).toBe("삼성전자 · 하루 +3.4% · 비중 41%");
  });
  it("누르면 판 아래 한 줄 · 다시 누르면 닫힘", () => {
    render(<Treemap title="지도" tiles={tiles} width={100} height={60} />);
    const cell = screen.getByRole("button", { name: /삼성전자/ });
    fireEvent.click(cell);
    expect(screen.getByTestId("treemap-info").textContent).toBe("삼성전자 · 하루 +3.4% · 비중 41%");
    fireEvent.click(cell);
    expect(screen.queryByTestId("treemap-info")).toBeNull();
  });
  it("터치 뒤에는 말풍선을 띄우지 않는다 · 마우스면 띄운다", () => {
    render(<Treemap title="지도" tiles={tiles} width={100} height={60} />);
    const cell = screen.getByRole("button", { name: /펀드/ });
    fireEvent.mouseEnter(cell);
    expect(screen.getByRole("tooltip").textContent).toContain("하루 등락 모름");
    fireEvent.mouseLeave(cell);
    fireEvent.touchStart(cell);
    fireEvent.mouseEnter(cell);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
  it("칸이 없으면 빈 글", () => {
    render(<Treemap title="지도" tiles={[]} width={100} height={60} empty="오늘 움직인 종목이 없어요" />);
    expect(screen.getByText("오늘 움직인 종목이 없어요")).toBeTruthy();
  });
});

describe("숫자 칸 글자 값", () => {
  it("value 가 글자면 그대로 · 숫자면 줄인다", () => {
    const { container, unmount } = render(<StatTile label="총 평가" value="43,912,000원" />);
    expect(container.querySelector(".lds-stat__value")?.textContent).toBe("43,912,000원");
    unmount();
    const n = render(<StatTile label="총 평가" value={43912000} unit="원" />);
    expect(n.container.querySelector(".lds-stat__value")?.textContent).toBe("4,391.2만원");
  });
});

// 🆕 데스크 M-188 — 표로 보기 뒤 차트로 돌아오면 다시 그린다
describe("표로 보기 → 차트로 보기", () => {
  // 진짜 브라우저처럼: 지켜보던 칸이 문서에서 떨어지면 폭 0 을 알린다
  const live = new Set<{ cb: ResizeObserverCallback; el?: Element }>();
  // 파일 머리 beforeAll 이 넣은 가짜를 돌려놓는다 — describe 를 읽는 때가 아니라 실행 때 잡는다(그때는 아직 없다)
  let RealRO: typeof ResizeObserver;
  beforeAll(() => {
    RealRO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      private rec: { cb: ResizeObserverCallback; el?: Element };
      constructor(cb: ResizeObserverCallback) {
        this.rec = { cb };
        live.add(this.rec);
      }
      observe(el: Element) {
        this.rec.el = el;
        this.rec.cb([{ contentRect: { width: 360 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() {
        live.delete(this.rec);
      }
    } as unknown as typeof ResizeObserver;
  });
  afterAll(() => {
    globalThis.ResizeObserver = RealRO;
  });
  const reportDetached = () =>
    act(() => {
      for (const r of live) if (r.el && !r.el.isConnected) r.cb([{ contentRect: { width: 0 } } as ResizeObserverEntry], {} as ResizeObserver);
    });

  it("막대 · 선 모두 돌아오면 그림이 다시 있다", () => {
    render(
      <>
        <BarChart title="월 매출" data={[{ label: "10월", value: 1200 }]} />
        <LineChart title="DAU" x={["월", "화"]} series={[{ name: "곳곳", values: [1, 2] }]} />
      </>,
    );
    for (const name of ["월 매출", "DAU"]) {
      const fig = screen.getByText(name).closest("figure")!;
      fireEvent.click(within(fig).getByRole("button", { name: "표로 보기" }));
      reportDetached();
      expect(fig.querySelector("svg[role=img]")).toBeNull();
      fireEvent.click(within(fig).getByRole("button", { name: "차트로 보기" }));
      expect(fig.querySelector("svg[role=img]")).not.toBeNull();
    }
  });
});

// 🆕 §14-13 데스크 M-178 — 막대 음수 · 오름내림 색 · 고르기
describe("막대 음수 · 고르기", () => {
  const DATA = [
    { label: "10월", value: 1200 },
    { label: "11월", value: -800 },
    { label: "12월", value: 400 },
  ];
  const bars = () => Array.from(document.querySelectorAll<SVGPathElement>("path.lds-chart__bar"));

  it("음수는 0 기준선 아래로 · 축에 0 아래 눈금", () => {
    render(<BarChart title="실현 수익" data={DATA} />);
    expect(bars()).toHaveLength(3);
    const ticks = Array.from(document.querySelectorAll(".lds-chart__grid text")).map((t) => t.textContent);
    expect(ticks[0]?.startsWith("-")).toBe(true);
    expect(ticks).toContain("0");
    // 음수 막대는 0 선에서 아래로 — 시작 y(0 선)가 양수 막대 바닥과 같다
    const zeroY = (d: string) => Number(d.match(/^M[\d.]+,([\d.]+)/)![1]);
    const [up, down] = bars().map((b) => b.getAttribute("d")!);
    expect(zeroY(down)).toBeCloseTo(zeroY(up));
  });

  it("다 양수면 예전 축(0 부터)", () => {
    render(<BarChart title="월 매출" data={[{ label: "a", value: 10 }]} />);
    const ticks = Array.from(document.querySelectorAll(".lds-chart__grid text")).map((t) => t.textContent);
    expect(ticks[0]).toBe("0");
  });

  it("tone=updown — 양수 오름 · 음수 내림 색", () => {
    render(<BarChart title="실현 수익" data={DATA} tone="updown" />);
    expect(bars().map((b) => b.getAttribute("fill"))).toEqual(["var(--lds-price-up)", "var(--lds-price-down)", "var(--lds-price-up)"]);
  });

  it("value + onSelect — 막대가 단추 · 고른 막대만 진하게 · 누르면 label", () => {
    const picked: string[] = [];
    render(<BarChart title="실현 수익" data={DATA} tone="updown" value="11월" onSelect={(l) => picked.push(l)} />);
    const btns = screen.getAllByRole("button", { name: /월 / });
    expect(btns.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true", "false"]);
    expect(bars().map((b) => b.getAttribute("opacity"))).toEqual(["0.35", null, "0.35"]);
    fireEvent.click(btns[0]);
    fireEvent.keyDown(btns[2], { key: "Enter" });
    fireEvent.keyDown(btns[2], { key: " " });
    expect(picked).toEqual(["10월", "12월", "12월"]);
  });

  it("onSelect 가 없으면 막대는 단추가 아니다", () => {
    render(<BarChart title="월 매출" data={DATA} />);
    expect(screen.queryAllByRole("button", { name: /월 / })).toHaveLength(0);
  });
});
