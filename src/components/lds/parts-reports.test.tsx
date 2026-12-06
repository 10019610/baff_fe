// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import {
  Columns,
  DocSheet,
  FieldSet,
  Footnotes,
  PageFrame,
  PeriodInput,
  PeriodStepper,
  StatCard,
  StatementTable,
  TableCard,
  Toolbar,
} from "./parts-reports";

afterEach(cleanup);

describe("LDS StatementTable — 재무제표형 표", () => {
  it("묶음 머리 · 줄 · 결과 줄을 kind 로 나누고 음수 칸은 빨강", () => {
    const { container } = render(
      <StatementTable
        caption="손익계산서"
        label="계정과목"
        columns={["당월", "누적"]}
        rows={[
          { id: "rev", label: "I. 매출액", kind: "group" },
          { id: "r1", label: "401 매출", values: ["100", "200"] },
          { id: "op", label: "영업이익", kind: "total", tone: "accent", values: ["(10)", "20"], negative: [true, false] },
        ]}
      />,
    );
    const table = screen.getByRole("table", { name: "손익계산서" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["계정과목", "당월", "누적"]);
    expect(container.querySelector(".lds-statement__row--group")).toHaveTextContent("I. 매출액");
    const line = container.querySelector(".lds-statement__row--line td");
    expect(line).toHaveAttribute("data-depth", "1");
    const total = container.querySelector(".lds-statement__row--total.lds-statement__row--accent");
    const cells = total!.querySelectorAll("td");
    expect(cells[1]).toHaveClass("lds-statement__neg");
    expect(cells[2]).not.toHaveClass("lds-statement__neg");
  });

  it("onToggle 이 있으면 첫 칸이 접기 단추 — 펼침 상태를 알린다", () => {
    const onToggle = vi.fn();
    render(<StatementTable caption="표" label="계정" columns={["잔액"]} rows={[{ id: "a", label: "자산", kind: "group", onToggle, expanded: false }]} />);
    const btn = screen.getByRole("button", { name: "자산" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("줄이 없으면 빈 글", () => {
    render(<StatementTable caption="표" label="계정" columns={["잔액"]} rows={[]} empty="비었어요" />);
    expect(screen.getByText("비었어요")).toBeInTheDocument();
  });
});

describe("LDS PeriodStepper", () => {
  it("이전 · 다음 단추가 함수를 부르고 이름은 화면 읽기에 알린다", () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    render(<PeriodStepper label="2026년 12월" onPrev={onPrev} onNext={onNext} prevLabel="이전 달" nextLabel="다음 달" />);
    fireEvent.click(screen.getByRole("button", { name: "이전 달" }));
    fireEvent.click(screen.getByRole("button", { name: "다음 달" }));
    expect(onPrev).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
    expect(screen.getByText("2026년 12월")).toHaveAttribute("aria-live", "polite");
  });
  it("함수가 없으면 단추가 꺼진다", () => {
    render(<PeriodStepper label="2026년" />);
    expect(screen.getByRole("button", { name: "이전 기간" })).toBeDisabled();
  });
});

describe("LDS StatCard", () => {
  it("값 · 배지 · 아래 줄 · 톤", () => {
    const { container } = render(<StatCard label="영업이익" value="0원" tone="danger" badge={<span>배지</span>} note="실제 -10원" />);
    expect(container.firstChild).toHaveClass("lds-card", "lds-statcard", "lds-statcard--danger");
    expect(screen.getByText("0원")).toHaveClass("lds-statcard__value");
    expect(screen.getByText("배지")).toBeInTheDocument();
    expect(screen.getByText("실제 -10원")).toHaveClass("lds-statcard__note");
  });
});

describe("LDS 화면 틀 · 배치", () => {
  it("PageFrame = 머리 → 탭 → 내용", () => {
    render(
      <PageFrame title="리포트" actions={<button>추가</button>} nav={<nav aria-label="탭" />}>
        <p>내용</p>
      </PageFrame>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "리포트" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "탭" })).toBeInTheDocument();
    expect(screen.getByText("내용")).toBeInTheDocument();
  });
  it("Toolbar · Columns · TableCard 옵션", () => {
    const { container } = render(
      <>
        <Toolbar title="2026년 수익분배">
          <button>PDF</button>
        </Toolbar>
        <Columns layout="main-side">
          <TableCard title="매출 항목">표</TableCard>
        </Columns>
      </>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "2026년 수익분배" })).toBeInTheDocument();
    expect(container.querySelector(".lds-columns--main-side")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "매출 항목" })).toBeInTheDocument();
  });
});

describe("LDS 입력 · 글", () => {
  it("PeriodInput 종류별 type", () => {
    render(
      <>
        <PeriodInput kind="month" aria-label="달" />
        <PeriodInput kind="year" aria-label="해" />
        <PeriodInput kind="datetime" aria-label="일시" />
      </>,
    );
    expect(screen.getByLabelText("달")).toHaveAttribute("type", "month");
    expect(screen.getByLabelText("해")).toHaveAttribute("type", "number");
    expect(screen.getByLabelText("일시")).toHaveAttribute("type", "datetime-local");
    expect(screen.getByLabelText("달")).toHaveClass("lds-input");
  });
  it("FieldSet 은 이름을 묶음 전체에 붙인다", () => {
    render(
      <FieldSet legend="참석 주주" help="참석 지분율: 60%" layout="inline">
        <input type="checkbox" aria-label="갑" />
      </FieldSet>,
    );
    expect(screen.getByRole("group", { name: "참석 주주" })).toBeInTheDocument();
    expect(screen.getByText("참석 지분율: 60%")).toHaveClass("lds-field__help");
  });
  it("Footnotes · DocSheet", () => {
    const { container } = render(
      <>
        <Footnotes items={["참고용이에요"]} />
        <DocSheet title="의사록" parts={[<p key="a">1. 일시</p>, <p key="b">제1호 안건</p>]} closing={<p>(인)</p>} />
      </>,
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("참고용이에요");
    expect(screen.getByRole("heading", { name: "의사록" })).toBeInTheDocument();
    expect(container.querySelectorAll(".lds-docsheet__part")).toHaveLength(2);
    expect(container.querySelector(".lds-docsheet__closing")).toHaveTextContent("(인)");
  });
});
