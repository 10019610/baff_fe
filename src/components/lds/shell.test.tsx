// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 공통 틀(위키 lds §14-5) — 왼쪽 메뉴 · 폰 서랍 · 스테이지 띠 · 알림 · 잠깐 알림.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppShell, BottomNav, Notice, StageBand, Toast, type NavGroup } from "./shell";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const GROUPS: NavGroup[] = [
  { label: "재무", items: [{ href: "/dashboard", label: "대시보드" }, { href: "/transactions", label: "거래" }, { href: "/reports", label: "리포트", children: [{ href: "/reports/income", label: "손익계산서" }, { href: "/reports/balance", label: "대차대조표" }] }] },
  { label: "조율", items: [{ href: "/inbox", label: "인박스" }] },
];

function shell(current = "/transactions") {
  return render(
    <AppShell brand="럼펜" groups={GROUPS} current={current} title="거래" user={{ name: "김대표", role: "관리자" }}>
      <p>본문</p>
    </AppShell>,
  );
}

describe("AppShell 메뉴", () => {
  it("묶음 이름과 지금 줄(aria-current) · 본문", () => {
    shell();
    const side = screen.getByRole("navigation", { name: "메뉴" });
    expect(within(side).getByText("재무")).toBeTruthy();
    expect(within(side).getByText("조율")).toBeTruthy();
    expect(within(side).getByRole("link", { name: "거래" }).getAttribute("aria-current")).toBe("page");
    expect(within(side).getByRole("link", { name: "대시보드" }).hasAttribute("aria-current")).toBe(false);
    expect(screen.getByText("본문")).toBeTruthy();
    expect(screen.getByText("김대표")).toBeTruthy();
  });
  it("하위 메뉴 — 지금 화면이 안에 있으면 펴짐 · 눌러 접기", () => {
    shell("/reports/balance");
    const side = screen.getByRole("navigation", { name: "메뉴" });
    const parent = within(side).getByRole("button", { name: "리포트" });
    expect(parent.getAttribute("aria-expanded")).toBe("true");
    expect(within(side).getByRole("link", { name: "대차대조표" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(parent);
    expect(parent.getAttribute("aria-expanded")).toBe("false");
    expect(within(side).queryByRole("link", { name: "손익계산서" })).toBeNull();
  });
  it("하위 메뉴 — 다른 화면이면 접힘", () => {
    shell("/inbox");
    expect(screen.getByRole("button", { name: "리포트" }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("AppShell 폰 서랍(14-0 움직임)", () => {
  it("메뉴 버튼으로 열고 Esc 로 닫으면 움직임 뒤 사라짐", () => {
    vi.useFakeTimers();
    shell();
    const btn = screen.getByRole("button", { name: "메뉴 열기" });
    fireEvent.click(btn);
    const drawer = screen.getByRole("dialog", { name: "메뉴" });
    expect(drawer.getAttribute("data-state")).toBe("open");
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("dialog", { hidden: true }).getAttribute("data-state")).toBe("closing");
    act(() => vi.advanceTimersByTime(250));
    expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
  });
  it("서랍 안 메뉴를 누르면 닫힘", () => {
    shell();
    fireEvent.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const drawer = screen.getByRole("dialog", { name: "메뉴" });
    fireEvent.click(within(drawer).getByRole("link", { name: "인박스" }));
    expect(screen.getByRole("dialog", { hidden: true }).getAttribute("data-state")).toBe("closing");
  });
});

describe("StageBand · Notice · Toast", () => {
  it("스테이지 띠 — 문구와 커밋", () => {
    render(<StageBand commit="9f6d144" />);
    const band = screen.getByRole("note");
    expect(band.textContent).toContain("스테이지 화면이에요");
    expect(band.textContent).toContain("9f6d144");
  });
  it("알림 — 문제는 alert · 나머지는 status · 톤 클래스", () => {
    render(
      <>
        <Notice tone="danger" title="저장하지 못했어요">잠시 뒤 다시 해 주세요</Notice>
        <Notice title="새 기능이 생겼어요" />
      </>,
    );
    const alert = screen.getByRole("alert");
    expect(alert.className).toContain("lds-callout--danger");
    expect(alert.textContent).toContain("잠시 뒤 다시 해 주세요");
    expect(screen.getByRole("status").className).toContain("lds-callout--info");
  });
  it("잠깐 알림 — 3초 뒤 onClose", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(
      <Toast open onClose={onClose}>
        저장했어요
      </Toast>,
    );
    expect(screen.getByText("저장했어요").closest("[data-state]")?.getAttribute("data-state")).toBe("open");
    act(() => vi.advanceTimersByTime(2900));
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// 🆕 §14-12 데스크 M-177 — 아래 고정 메뉴
describe("아래 고정 메뉴", () => {
  it("뒤로 원 · 탭 · 지금 탭은 aria-current · 메뉴 높이만큼 빈 자리", () => {
    const { container } = render(
      <BottomNav
        label="주식 메뉴"
        back={{ href: "/" }}
        items={[
          { href: "/stocks/analysis", label: "분석", icon: "chart-pie", current: true },
          { href: "/stocks/ledger", label: "배당", icon: "coins" },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "주식 메뉴" });
    expect(within(nav).getByRole("link", { name: "뒤로" }).getAttribute("href")).toBe("/");
    expect(within(nav).getByRole("link", { name: "분석" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "배당" }).getAttribute("aria-current")).toBeNull();
    expect(container.querySelector(".lds-bottomnav__space")).not.toBeNull();
  });
  it("뒤로가 없으면 탭만", () => {
    render(<BottomNav label="메뉴" items={[{ href: "/a", label: "가", icon: "inbox" }]} />);
    expect(screen.queryByRole("link", { name: "뒤로" })).toBeNull();
  });
});
