// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 입력 · 폼 묶음(위키 lds §14-2) — 선택 표시 · 금액 칸 · 체크 · 둘 중 고르기 · 합계 줄.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AmountInput, BalanceTotal, Checkbox, Field, Segmented } from "./patterns";

afterEach(cleanup);

const SIDES = [
  { value: "debit", label: "차변" },
  { value: "credit", label: "대변" },
] as const;

describe("입력 · 폼 묶음 (M-078)", () => {
  it("Field — 선택 항목에만 「선택」 · 이름이 칸을 가리킨다", () => {
    render(
      <>
        <Field id="a" label="적요">
          <input id="a" />
        </Field>
        <Field id="b" label="프로젝트" optional>
          <input id="b" />
        </Field>
      </>,
    );
    expect(screen.getAllByText("선택")).toHaveLength(1);
    expect(screen.getByLabelText(/프로젝트/).id).toBe("b");
  });

  it("Field — 오류가 있으면 도움말 대신 오류 · 빨간 테두리 표시", () => {
    const { container } = render(
      <Field id="c" label="금액" help="도움말" error="금액을 적어 주세요">
        <input id="c" />
      </Field>,
    );
    expect(screen.getByText("금액을 적어 주세요")).toBeTruthy();
    expect(screen.queryByText("도움말")).toBeNull();
    expect(container.querySelector(".lds-field--invalid")).not.toBeNull();
  });

  it("AmountInput — 숫자 자판 · 오른쪽 단위(기본 원 · 바꿀 수 있음)", () => {
    render(
      <>
        <AmountInput aria-label="금액" defaultValue="4,500" />
        <AmountInput aria-label="달러" unit="달러" />
      </>,
    );
    const input = screen.getByLabelText("금액") as HTMLInputElement;
    expect(input.inputMode).toBe("numeric");
    expect(input.value).toBe("4,500");
    expect(screen.getByText("원")).toBeTruthy();
    expect(screen.getByText("달러")).toBeTruthy();
  });

  it("Checkbox — 글자를 눌러도 체크된다(label 이 감싼다)", () => {
    render(<Checkbox label="부가세 포함" />);
    const box = screen.getByLabelText("부가세 포함") as HTMLInputElement;
    expect(box.type).toBe("checkbox");
    screen.getByText("부가세 포함").click();
    expect(box.checked).toBe(true);
  });

  it("Segmented — 라디오 묶음 · 기본값만 골라져 있다 · 같은 이름", () => {
    render(<Segmented name="side" label="차변 · 대변" options={SIDES} defaultValue="credit" />);
    expect(screen.getByRole("radiogroup", { name: "차변 · 대변" })).toBeTruthy();
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((r) => r.checked)).toEqual([false, true]);
    expect(new Set(radios.map((r) => r.name))).toEqual(new Set(["side"]));
  });

  it("Segmented — 미끄러지는 흰 알약 하나(화면 읽기에서 숨김) · 칸 수를 CSS 에 넘김 (§14-0)", () => {
    const { container } = render(<Segmented name="s" label="고르기" options={[...SIDES, { value: "x", label: "기타" }]} />);
    const group = container.querySelector(".lds-segmented") as HTMLElement;
    expect(group.style.getPropertyValue("--lds-seg-n")).toBe("3");
    const thumbs = group.querySelectorAll(".lds-segmented__thumb");
    expect(thumbs).toHaveLength(1);
    expect(thumbs[0].getAttribute("aria-hidden")).toBe("true");
  });

  it("BalanceTotal — 맞으면 「맞아요」 · 다르면 차이 금액", () => {
    render(<BalanceTotal debit={4500} credit={4500} />);
    expect(screen.getByText("맞아요").className).toMatch(/positive/);
    cleanup();
    render(<BalanceTotal debit={10000} credit={4500} />);
    expect(screen.getByText("5,500원 차이").className).toMatch(/danger/);
    expect(screen.getByText("10,000원")).toBeTruthy();
  });
});
