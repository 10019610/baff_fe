// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-087 공통 부품 9종(위키 lds §14-9) — 빈 화면 · 로딩 뼈대 · 검색칸 · 칩 · 활동 기록 · 로그인 틀 · 스위치 · 여러 줄 · 파일 · 코드.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EmptyState, FilterChips, LoginFrame, SearchBox, Skeleton, Timeline, timeAgo } from "./common";
import { CodeBlock, CopyButton, FileDrop, PasswordInput, Switch, TextArea, checkFile, formatBytes } from "./common-client";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NOW = new Date("2026-12-03T12:00:00+09:00");

describe("빈 화면 · 로딩 뼈대", () => {
  it("비어 있음은 행동만, 걸러서 없음은 「거르기 지우기」", () => {
    render(<EmptyState title="아직 과업이 없어요" action={<button>과업 추가</button>} />);
    expect(screen.queryByText("거르기 지우기")).toBeNull();
    cleanup();
    render(<EmptyState title="조건에 맞는 과업이 없어요" clearHref="/inbox" />);
    expect(screen.getByRole("link", { name: "거르기 지우기" }).getAttribute("href")).toBe("/inbox");
  });
  it("뼈대는 화면 읽기에 「불러오는 중」 하나 · 줄 수 · 표는 머리 줄", () => {
    const { container } = render(<Skeleton shape="table" rows={3} />);
    expect(screen.getByRole("status", { name: "불러오는 중" }).getAttribute("aria-busy")).toBe("true");
    expect(container.querySelectorAll(".lds-skel__row")).toHaveLength(3);
    expect(container.querySelector(".lds-skel__bar--head")).not.toBeNull();
  });
});

describe("검색칸 · 칩 — 주소가 상태", () => {
  it("검색칸은 GET 폼 · 글이 있을 때만 지우기 · keep 값은 숨은 칸", () => {
    const { container } = render(<SearchBox clearHref="/x" keep={{ tab: "open" }} />);
    expect(screen.queryByRole("link", { name: "검색어 지우기" })).toBeNull();
    expect(container.querySelector("form")!.getAttribute("method")).toBe("get");
    expect((container.querySelector('input[name="tab"]') as HTMLInputElement).value).toBe("open");
    cleanup();
    render(<SearchBox defaultValue="광고" clearHref="/x" />);
    expect(screen.getByRole("searchbox", { name: "검색" })).toHaveProperty("value", "광고");
    expect(screen.getByRole("link", { name: "검색어 지우기" }).getAttribute("href")).toBe("/x");
  });
  it("고른 칩은 aria-current · 고른 게 있을 때만 「지우기」", () => {
    const items = [
      { id: "a", label: "대기", href: "?s=a", count: 3 },
      { id: "b", label: "끝남", href: "?s=b" },
    ];
    render(<FilterChips label="상태" items={items} selected={["a"]} clearHref="?" />);
    expect(screen.getByRole("link", { name: /대기/ }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("link", { name: "끝남" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("link", { name: "지우기" })).toBeTruthy();
    cleanup();
    render(<FilterChips label="상태" items={items} selected={[]} clearHref="?" />);
    expect(screen.queryByRole("link", { name: "지우기" })).toBeNull();
  });
});

describe("활동 기록", () => {
  it("timeAgo — 방금 · 분 · 시간 · 날짜 · 해가 다르면 해까지", () => {
    expect(timeAgo(new Date(NOW.getTime() - 30_000), NOW)).toBe("방금");
    expect(timeAgo(new Date(NOW.getTime() - 5 * 60_000), NOW)).toBe("5분 전");
    expect(timeAgo(new Date(NOW.getTime() - 3 * 3_600_000), NOW)).toBe("3시간 전");
    expect(timeAgo("2026-12-01T09:00:00+09:00", NOW)).toBe("12월 1일");
    expect(timeAgo("2025-12-01T09:00:00+09:00", NOW)).toBe("2025년 12월 1일");
  });
  it("날짜가 바뀌면 날짜 머리 · 시간에는 정확한 시각 · 비면 안내 한 줄", () => {
    render(
      <Timeline
        now={NOW}
        items={[
          { id: "1", title: "QA 승인", at: "2026-12-03T10:00:00+09:00", tone: "positive" },
          { id: "2", title: "PR 올림", at: "2026-12-03T09:00:00+09:00" },
          { id: "3", title: "과업 등록", at: "2026-12-02T18:00:00+09:00" },
        ]}
      />,
    );
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
    const time = screen.getByText("2시간 전");
    expect(time.getAttribute("datetime")).toBe("2026-12-03T01:00:00.000Z");
    expect(time.getAttribute("title")).toBeTruthy();
    cleanup();
    render(<Timeline items={[]} />);
    expect(screen.getByText("아직 기록이 없어요")).toBeTruthy();
  });
});

describe("로그인 틀 · 비밀번호 칸", () => {
  it("실패는 칸 위 알림(alert) 한 줄 · 앱 이름은 제목", () => {
    render(
      <LoginFrame appName="럼펜" error="이메일이나 비밀번호가 맞지 않아요">
        <input aria-label="이메일" />
      </LoginFrame>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "럼펜" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("맞지 않아요");
  });
  it("눈을 누르면 보이고 다시 누르면 숨긴다", () => {
    const { container } = render(<PasswordInput aria-label="비밀번호" />);
    const input = container.querySelector("input")!;
    expect(input.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 보기" }));
    expect(input.type).toBe("text");
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 숨기기" }));
    expect(input.type).toBe("password");
  });
});

describe("스위치 · 여러 줄 입력칸", () => {
  it("switch 역할 · 이름으로 찾힘 · 누르면 바뀌고 알림 · 꺼진 건 안 바뀜", () => {
    const onChange = vi.fn();
    render(<Switch label="자동 등록" name="auto" onChange={onChange} />);
    const sw = screen.getByRole("switch", { name: "자동 등록" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(onChange).toHaveBeenCalledWith(true);
    expect((document.querySelector('input[name="auto"]') as HTMLInputElement).value).toBe("on");
    cleanup();
    render(<Switch label="잠김" disabled />);
    fireEvent.click(screen.getByRole("switch", { name: "잠김" }));
    expect(screen.getByRole("switch", { name: "잠김" }).getAttribute("aria-checked")).toBe("false");
  });
  it("글자 수 「n / max」 · 넘으면 빨강 · aria-invalid", () => {
    render(<TextArea aria-label="메모" maxLength={5} defaultValue="abc" />);
    expect(screen.getByText("3 / 5")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("메모"), { target: { value: "abcdefg" } });
    expect(screen.getByText("7 / 5").className).toContain("--over");
    expect(screen.getByLabelText("메모").getAttribute("aria-invalid")).toBe("true");
  });
});

describe("파일 올리기", () => {
  const file = (name: string, type: string, size: number) => {
    const f = new File(["x"], name, { type });
    Object.defineProperty(f, "size", { value: size });
    return f;
  };
  it("checkFile — 크기 · 종류(확장자 · image/*)", () => {
    expect(checkFile(file("a.png", "image/png", 10), "image/*", 100)).toBeUndefined();
    expect(checkFile(file("a.png", "image/png", 200), "image/*", 100)).toContain("보다 커요");
    expect(checkFile(file("a.exe", "application/x", 10), "image/*,.pdf")).toBe("받지 않는 종류예요");
    expect(checkFile(file("a.PDF", "application/pdf", 10), "image/*,.pdf")).toBeUndefined();
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0MB");
  });
  it("고르면 목록에 · 안 맞으면 그 줄에 이유 · 맞는 것만 넘긴다 · ×로 빼기", () => {
    const onFiles = vi.fn();
    const { container } = render(<FileDrop accept="image/*" onFiles={onFiles} />);
    const input = container.querySelector('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [file("ok.png", "image/png", 10), file("no.txt", "text/plain", 10)] } });
    expect(screen.getByText("ok.png")).toBeTruthy();
    expect(screen.getByText("받지 않는 종류예요")).toBeTruthy();
    expect(onFiles).toHaveBeenLastCalledWith([expect.objectContaining({ name: "ok.png" })]);
    fireEvent.click(screen.getByRole("button", { name: "ok.png 빼기" }));
    expect(screen.queryByText("ok.png")).toBeNull();
    expect(onFiles).toHaveBeenLastCalledWith([]);
  });
});

describe("코드 보기 · 복사", () => {
  it("복사하면 「복사했어요」 → 2초 뒤 원래대로", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CopyButton text="select 1" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "복사" }));
    });
    expect(writeText).toHaveBeenCalledWith("select 1");
    expect(screen.getByRole("button", { name: "복사했어요" })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("button", { name: "복사" })).toBeTruthy();
  });
  it("8줄 넘으면 접고 「모두 보기 (n줄)」 · 펼치면 전부", () => {
    const code = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`).join("\n");
    const { container } = render(<CodeBlock title="SQL" code={code} />);
    expect(container.querySelector("code")!.textContent!.split("\n")).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: "모두 보기 (12줄)" }));
    expect(container.querySelector("code")!.textContent!.split("\n")).toHaveLength(12);
    expect(screen.getByRole("button", { name: "접기" }).getAttribute("aria-expanded")).toBe("true");
  });
});

describe("FilterChips 단추형 (§14-14 · M-103)", () => {
  const ITEMS = [
    { id: "kb", label: "KB증권" },
    { id: "toss", label: "토스증권" },
    { id: "add", label: "증권사 추가", action: true, icon: "plus" as const },
  ];
  it("onSelect 면 단추 · aria-pressed · 행동 칩은 눌림 표시 없음 · 누르면 id", () => {
    const onSelect = vi.fn();
    render(<FilterChips label="증권사" items={ITEMS} selected={["kb"]} onSelect={onSelect} />);
    expect(screen.getByRole("group", { name: "증권사" })).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("button", { name: "KB증권" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "토스증권" }).getAttribute("aria-pressed")).toBe("false");
    const add = screen.getByRole("button", { name: "증권사 추가" });
    expect(add.getAttribute("aria-pressed")).toBeNull();
    expect(add.querySelector("svg")).toBeTruthy();
    fireEvent.click(add);
    fireEvent.click(screen.getByRole("button", { name: "토스증권" }));
    expect(onSelect.mock.calls).toEqual([["add"], ["toss"]]);
  });
  it("onSelect 가 없으면 예전처럼 주소 링크", () => {
    render(<FilterChips label="상태" items={[{ id: "a", label: "전체", href: "/x?f=a" }]} selected={["a"]} />);
    expect(screen.getByRole("link", { name: "전체" }).getAttribute("href")).toBe("/x?f=a");
  });
});
