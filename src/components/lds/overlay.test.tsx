// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 접기 · 모달(위키 lds §14-6) — 펼침 상태 · 초점 · Esc · 바깥 누르기 · 확인 창.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConfirmDialog, Disclosure, Modal } from "./overlay";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Disclosure", () => {
  it("머리 줄을 누르면 펴지고 접힘 · 접힌 몸은 inert", () => {
    render(
      <Disclosure title="받은 기록" summary="3건">
        <p>첫 기록</p>
      </Disclosure>,
    );
    const head = screen.getByRole("button", { name: /받은 기록/ });
    expect(head.getAttribute("aria-expanded")).toBe("false");
    const panel = document.getElementById(head.getAttribute("aria-controls")!)!;
    expect(panel.hasAttribute("inert")).toBe(true);
    fireEvent.click(head);
    expect(head.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hasAttribute("inert")).toBe(false);
    expect(screen.getByText("3건")).toBeTruthy();
  });
  it("defaultOpen 이면 처음부터 펴짐", () => {
    render(<Disclosure title="요약" defaultOpen>몸</Disclosure>);
    expect(screen.getByRole("button", { name: /요약/ }).getAttribute("aria-expanded")).toBe("true");
  });
});

function Opener({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        열기
      </button>
      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          onClose();
        }}
        title="주주 고치기"
        description="지분은 합이 100%를 넘을 수 없어요"
        secondary={<button type="button">취소</button>}
        primary={<button type="button">저장</button>}
      >
        <input aria-label="이름" />
      </Modal>
    </>
  );
}

describe("Modal", () => {
  it("열면 제목 · 설명이 이름이 되고 첫 칸에 초점", () => {
    render(<Opener />);
    fireEvent.click(screen.getByRole("button", { name: "열기" }));
    const dialog = screen.getByRole("dialog", { name: "주주 고치기" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toContain("100%");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "이름" }));
  });
  it("Tab 이 창 밖으로 안 나감 — 마지막에서 첫 칸으로", () => {
    render(<Opener />);
    fireEvent.click(screen.getByRole("button", { name: "열기" }));
    const save = screen.getByRole("button", { name: "저장" });
    save.focus();
    fireEvent.keyDown(save, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "이름" }));
    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(save);
  });
  it("Esc · 바깥 누르기로 닫고, 움직임 뒤 사라지며 여는 버튼으로 초점이 돌아감", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<Opener onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "열기" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog", { hidden: true }).getAttribute("data-state")).toBe("closing");
    act(() => vi.advanceTimersByTime(250));
    expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
    expect(document.activeElement).toBe(opener);
    fireEvent.click(opener);
    fireEvent.click(document.querySelector(".lds-modal__backdrop")!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("ConfirmDialog", () => {
  it("행동 이름 버튼 · 되돌릴 수 없으면 빨강 · 누르면 onConfirm", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog open title="이 인보이스를 지울까요?" description="지운 인보이스는 되돌릴 수 없어요" confirmLabel="지우기" destructive onConfirm={onConfirm} onCancel={onCancel} />,
    );
    expect(screen.getByRole("dialog", { name: "이 인보이스를 지울까요?" })).toBeTruthy();
    const go = screen.getByRole("button", { name: "지우기" });
    expect(go.className).toContain("lds-btn--danger");
    fireEvent.click(go);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
  it("busy 면 버튼을 막고 바깥 누르기로 닫히지 않음", () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog open busy title="마감할까요?" confirmLabel="마감하기" onConfirm={() => {}} onCancel={onCancel} />);
    expect((screen.getByRole("button", { name: "취소" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(document.querySelector(".lds-modal__backdrop")!);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).not.toHaveBeenCalled();
  });
});
