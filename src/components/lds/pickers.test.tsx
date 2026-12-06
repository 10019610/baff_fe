// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 고르기 창(위키 lds §14-4) — 드롭다운 · 달력: 열기 · 고르기 · 숨은 칸 값 · 키보드 · 바깥 누르면 닫힘.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { DatePicker, Dropdown } from "./pickers";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const OPTIONS = [
  { value: "", label: "전체 프로젝트" },
  { value: "a", label: "곳곳", group: "앱" },
  { value: "b", label: "나만그래", group: "앱" },
  { value: "c", label: "어드민", group: "도구" },
];

function hidden(container: HTMLElement, name: string) {
  return (container.querySelector(`input[type="hidden"][name="${name}"]`) as HTMLInputElement).value;
}

describe("Dropdown (M-078)", () => {
  it("닫힌 칸 = 고른 글자 · 없으면 안내 글 · 숨은 칸에 값", () => {
    const { container } = render(<Dropdown id="p" name="project" label="프로젝트" options={OPTIONS.slice(1)} placeholder="골라요" />);
    expect(screen.getByRole("button").textContent).toBe("골라요");
    expect(hidden(container, "project")).toBe("");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("누르면 목록 · 묶음 머리 · 고르면 닫히고 값이 바뀜", () => {
    const { container } = render(<Dropdown id="p" name="project" label="프로젝트" options={OPTIONS} defaultValue="a" />);
    const trigger = screen.getByRole("button");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox", { name: "프로젝트" });
    expect(screen.getByRole("option", { name: "곳곳" }).getAttribute("aria-selected")).toBe("true");
    expect(list.textContent).toContain("도구");
    fireEvent.click(screen.getByRole("option", { name: "어드민" }));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger.textContent).toBe("어드민");
    expect(hidden(container, "project")).toBe("c");
  });

  it("키보드 — 아래 화살표로 열고 · 이동 · Enter 고르기 · Esc 닫기", () => {
    const { container } = render(<Dropdown id="p" name="project" label="프로젝트" options={OPTIONS} />);
    const trigger = screen.getByRole("button");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const list = screen.getByRole("listbox");
    expect(list.getAttribute("aria-activedescendant")).toBe("p-opt-0");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(list.getAttribute("aria-activedescendant")).toBe("p-opt-2");
    fireEvent.keyDown(list, { key: "Enter" });
    expect(hidden(container, "project")).toBe("b");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(hidden(container, "project")).toBe("b");
  });

  it("바깥을 누르면 닫힘 · 값은 그대로", () => {
    render(
      <>
        <p>바깥</p>
        <Dropdown id="p" label="프로젝트" options={OPTIONS} defaultValue="a" />
      </>,
    );
    fireEvent.click(screen.getByRole("button"));
    fireEvent.mouseDown(screen.getByText("바깥"));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("button").textContent).toBe("곳곳");
  });
});

describe("DatePicker (M-078)", () => {
  it("닫힌 칸 = 「2026년 12월 2일 (수)」 · 틀린 기본값은 비움", () => {
    const { container } = render(<DatePicker id="d" name="from" label="날짜" defaultValue="2026-12-02" />);
    expect(screen.getByRole("button").textContent).toBe("2026년 12월 2일 (수)");
    expect(hidden(container, "from")).toBe("2026-12-02");
    cleanup();
    const again = render(<DatePicker id="d" name="from" label="날짜" defaultValue="12/02/2026" placeholder="시작" />);
    expect(screen.getByRole("button").textContent).toBe("시작");
    expect(hidden(again.container, "from")).toBe("");
  });

  it("열면 고른 날의 달 · 고른 날 표시 · 다른 날 누르면 닫히고 값이 바뀜", () => {
    const { container } = render(<DatePicker id="d" name="from" label="날짜" defaultValue="2026-12-02" />);
    fireEvent.click(screen.getByRole("button"));
    const cal = within(screen.getByRole("dialog", { name: "날짜 달력" }));
    expect(cal.getByText("2026년 12월")).toBeTruthy();
    expect(cal.getByRole("button", { name: "2026년 12월 2일 (수)" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(cal.getByRole("button", { name: "2026년 12월 25일 (금)" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(hidden(container, "from")).toBe("2026-12-25");
  });

  it("이전 · 다음 달 · 키보드 화살표로 날 이동(달 넘김) · Esc", () => {
    render(<DatePicker id="d" label="날짜" defaultValue="2026-12-31" />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button", { name: "다음 달" }));
    expect(screen.getByText("2027년 1월")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "이전 달" }));
    const grid = screen.getByRole("group", { name: "2026년 12월" });
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    expect(screen.getByText("2027년 1월")).toBeTruthy();
    expect(document.activeElement?.getAttribute("data-ymd")).toBe("2027-01-01");
    fireEvent.keyDown(screen.getByRole("group"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("빈 칸은 오늘 달로 열림 · 오늘 표시 · 「오늘」 · 「지우기」", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 2, 10));
    const { container } = render(<DatePicker id="d" name="to" label="끝 날짜" clearable />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("2026년 12월")).toBeTruthy();
    expect(screen.getByRole("button", { name: "2026년 12월 2일 (수)" }).hasAttribute("data-today")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "오늘" }));
    expect(hidden(container, "to")).toBe("2026-12-02");
    fireEvent.click(screen.getAllByRole("button")[0]);
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    expect(hidden(container, "to")).toBe("");
  });
});

describe("고르기 창 움직임 (M-078 · 위키 lds §14-0)", () => {
  it("열면 data-state=open · 닫으면 잠시 closing(화면 읽기에서 빠짐) 뒤 없어짐 · 그사이 다시 열면 open", () => {
    vi.useFakeTimers();
    const { container } = render(<Dropdown id="p" label="프로젝트" options={OPTIONS} />);
    const trigger = screen.getByRole("button");
    fireEvent.click(trigger);
    const panel = () => container.querySelector(".lds-pick__panel");
    expect(panel()?.getAttribute("data-state")).toBe("open");
    fireEvent.click(trigger);
    expect(panel()?.getAttribute("data-state")).toBe("closing");
    expect(panel()?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.click(trigger);
    expect(panel()?.getAttribute("data-state")).toBe("open");
    fireEvent.click(trigger);
    act(() => vi.advanceTimersByTime(250));
    expect(panel()).toBeNull();
  });
});

describe("DatePicker 좁은 칸 (M-078 · 위키 lds §14-4)", () => {
  it("짧은 날짜를 data-short 로 싣고 글자는 긴 모양 · 빈 칸은 싣지 않음", () => {
    render(<DatePicker id="d" label="날짜" defaultValue="2026-11-01" />);
    const value = screen.getByRole("button").querySelector(".lds-pick__value")!;
    expect(value.getAttribute("data-short")).toBe("26.11.01 (일)");
    expect(value.textContent).toBe("2026년 11월 1일 (일)");
    cleanup();
    render(<DatePicker id="d" label="날짜" placeholder="시작" />);
    expect(screen.getByRole("button").querySelector(".lds-pick__value")!.hasAttribute("data-short")).toBe(false);
  });
});

// 🆕 §14-13 데스크 M-178 — 제어형 · 마지막 날
describe("DatePicker 제어형 · max", () => {
  it("value + onChange — 고르면 onChange · 값은 부모가 바꿀 때만 바뀜", () => {
    const seen: string[] = [];
    const { rerender } = render(<DatePicker id="d" label="일자" value="2026-12-02" onChange={(v) => seen.push(v)} />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button", { name: "2026년 12월 3일 (목)" }));
    expect(seen).toEqual(["2026-12-03"]);
    expect(screen.getByRole("button").textContent).toBe("2026년 12월 2일 (수)");
    rerender(<DatePicker id="d" label="일자" value="2026-12-03" onChange={(v) => seen.push(v)} />);
    expect(screen.getByRole("button").textContent).toBe("2026년 12월 3일 (목)");
  });

  it("max 뒤 날은 누를 수 없음 · 「오늘」이 max 뒤면 막힘", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 4, 10));
    const seen: string[] = [];
    render(<DatePicker id="d" label="일자" value="2026-12-02" onChange={(v) => seen.push(v)} max="2026-12-03" />);
    fireEvent.click(screen.getByRole("button"));
    const late = screen.getByRole("button", { name: "2026년 12월 4일 (금)" });
    expect(late.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(late);
    expect(seen).toEqual([]);
    expect(screen.getByRole("button", { name: "2026년 12월 3일 (목)" }).getAttribute("aria-disabled")).toBeNull();
    expect(screen.getByRole("button", { name: "오늘" })).toHaveProperty("disabled", true);
  });
});

describe("Dropdown ariaLabel (§14-14 · M-103)", () => {
  it("이름표 없이 단추 이름으로 찾는다 · 없으면 예전처럼 고른 값 글", () => {
    const { unmount } = render(<Dropdown id="slot-1" label="칸" options={OPTIONS} defaultValue="a" ariaLabel="삼성전자 칸" />);
    expect(screen.getByRole("button", { name: "삼성전자 칸" })).toBeTruthy();
    unmount();
    render(<Dropdown id="slot-2" label="칸" options={OPTIONS} defaultValue="a" />);
    expect(screen.getByRole("button").getAttribute("aria-label")).toBeNull();
  });
});

describe("Dropdown size small · 항목 short (§14-14 · M-104)", () => {
  const AI = [
    { value: "ai", label: "AI 판단 따르기", short: "AI 판단" },
    { value: "core", label: "코어" },
  ];
  it("작은 단추는 짧은 글을 보이고 목록 · 화면 읽기 이름은 원래 이름", () => {
    const { container } = render(<Dropdown id="d1" label="칸" options={AI} defaultValue="ai" size="small" />);
    expect(container.querySelector(".lds-pick")).toHaveClass("lds-pick--small");
    const btn = screen.getByRole("button");
    expect(btn).toHaveTextContent("AI 판단");
    expect(btn).not.toHaveTextContent("AI 판단 따르기");
    expect(btn).toHaveAttribute("title", "AI 판단 따르기");
    fireEvent.click(btn);
    expect(screen.getByRole("option", { name: "AI 판단 따르기" })).toBeInTheDocument();
  });
  it("short 가 없는 항목은 원래 이름 · ariaLabel 이 있으면 그 이름", () => {
    render(<Dropdown id="d2" label="칸" options={AI} defaultValue="core" size="small" ariaLabel="삼성전자 칸" />);
    expect(screen.getByRole("button", { name: "삼성전자 칸" })).toHaveTextContent("코어");
  });
  it("size 를 주지 않으면 예전 그대로(짧은 글 · 작은 표시 없음)", () => {
    const { container } = render(<Dropdown id="d3" label="칸" options={AI} defaultValue="ai" />);
    expect(container.querySelector(".lds-pick")).not.toHaveClass("lds-pick--small");
    expect(screen.getByRole("button")).toHaveTextContent("AI 판단 따르기");
  });
});
