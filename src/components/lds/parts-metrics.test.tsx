// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-111 metrics 묶음 LDS 부품 — 배치 틀 · 계열 색 고정 · 계열 켜고 끄기 · 작은 추이 막대 · 둘 나눔.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ColumnGrid, PageColumn, RowList, SeriesLabel, SeriesSlots, SeriesToggle, SlottedSegmentedBar, Sparkbars, SplitView, Toolbar } from "./parts-metrics";

afterEach(cleanup);

const CSS = readFileSync(join(__dirname, "../../styles/lds/lds-parts-metrics.css"), "utf8");

describe("배치 틀", () => {
  it("화면 몸통은 머리(h1) 다음 내용을 쌓는다", () => {
    render(
      <PageColumn title="앱 주요활동" description="설명">
        <p>내용</p>
      </PageColumn>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "앱 주요활동" })).toBeTruthy();
    expect(screen.getByText("내용")).toBeTruthy();
  });

  it("칸 나눔 · 도구 줄은 옵션을 모양 이름으로 받는다", () => {
    const { container } = render(
      <>
        <ColumnGrid columns={3}>
          <span>a</span>
        </ColumnGrid>
        <Toolbar align="end">
          <span>b</span>
        </Toolbar>
      </>,
    );
    expect(container.querySelector(".lds-colgrid--3")).toBeTruthy();
    expect(container.querySelector(".lds-toolbar--end")).toBeTruthy();
  });

  it("둘 나눔은 고르기 칸을 이름 있는 aside 로", () => {
    render(
      <SplitView aside={<p>고르기</p>} asideLabel="문서 고르기">
        <p>본문</p>
      </SplitView>,
    );
    expect(screen.getByRole("complementary", { name: "문서 고르기" }).textContent).toBe("고르기");
  });

  it("줄 목록은 줄마다 li", () => {
    render(<RowList label="문서 목록">{[<span key="a">가</span>, <span key="b">나</span>]}</RowList>);
    expect(screen.getByRole("list", { name: "문서 목록" }).querySelectorAll("li")).toHaveLength(2);
  });
});

describe("계열 색 고정", () => {
  it("k 번째 계열을 정한 번호의 계열 색 · 글자 색으로 짝짓는다", () => {
    render(
      <SeriesSlots slots={[3, 1]}>
        <span>차트</span>
      </SeriesSlots>,
    );
    const map = screen.getByTestId("series-slots");
    expect(map.style.getPropertyValue("--lds-chart-1")).toBe("var(--lds-series-3)");
    expect(map.style.getPropertyValue("--lds-chart-2")).toBe("var(--lds-series-1)");
    expect(map.style.getPropertyValue("--lds-series-fg-at-1")).toBe("var(--lds-series-fg-3)");
  });

  it("바깥 겹이 원래 계열 색을 붙잡는다(같은 칸 순환 참조 없음)", () => {
    expect(CSS).toContain("--lds-series-1: var(--lds-chart-1)");
    expect(CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it("나눔 막대는 값 순서로 줄 세워도 제 계열 색", () => {
    render(
      <SlottedSegmentedBar
        title="비중"
        parts={[
          { name: "나만그래", value: 10, slot: 1 },
          { name: "곳곳", value: 30, slot: 2 },
          { name: "출근길치트키", value: 0, slot: 3 },
        ]}
      />,
    );
    const map = screen.getByTestId("series-slots");
    // 큰 것부터 = 곳곳(2) · 나만그래(1) · 0 은 빠진다
    expect(map.style.getPropertyValue("--lds-chart-1")).toBe("var(--lds-series-2)");
    expect(map.style.getPropertyValue("--lds-chart-2")).toBe("var(--lds-series-1)");
    expect(map.style.getPropertyValue("--lds-chart-3")).toBe("");
  });

  it("계열 이름표는 그 번호 색 네모", () => {
    const { container } = render(<SeriesLabel slot={2}>곳곳</SeriesLabel>);
    expect((container.querySelector(".lds-chart__swatch") as HTMLElement).style.background).toBe("var(--lds-chart-2)");
  });
});

describe("계열 켜고 끄기", () => {
  it("켠 계열은 눌림 · 끈 계열은 회색 네모 · 누르면 그 id", () => {
    const onToggle = vi.fn();
    render(
      <SeriesToggle
        label="프로젝트 보이기"
        items={[
          { id: "onlyme", label: "나만그래", slot: 1 },
          { id: "gotgot", label: "곳곳", slot: 2 },
        ]}
        hidden={["gotgot"]}
        onToggle={onToggle}
      />,
    );
    const on = screen.getByRole("button", { name: "나만그래" });
    const off = screen.getByRole("button", { name: "곳곳" });
    expect(on.getAttribute("aria-pressed")).toBe("true");
    expect(off.getAttribute("aria-pressed")).toBe("false");
    expect((off.querySelector(".lds-chart__swatch") as HTMLElement).style.background).toBe("var(--lds-chart-muted)");
    fireEvent.click(off);
    expect(onToggle).toHaveBeenCalledWith("gotgot");
  });
});

describe("작은 추이 막대", () => {
  it("막대 높이 = 값 비율 · 0 도 보이게 · 이름이 없으면 화면 읽기에서 숨김", () => {
    const { container } = render(
      <Sparkbars
        unit="건"
        data={[
          { label: "12-01", value: 0 },
          { label: "12-02", value: 5 },
          { label: "12-03", value: 10 },
        ]}
      />,
    );
    const bars = container.querySelectorAll<HTMLElement>(".lds-sparkbars__bar");
    expect([...bars].map((b) => b.style.height)).toEqual(["6%", "50%", "100%"]);
    expect(bars[2].title).toBe("12-03 · 10건");
    expect(container.querySelector(".lds-sparkbars")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("이름을 주면 값들을 읽는 그림", () => {
    render(<Sparkbars label="투표 추이" data={[{ label: "a", value: 1200 }]} />);
    expect(screen.getByRole("img", { name: "투표 추이 · 1,200" })).toBeTruthy();
  });
});
