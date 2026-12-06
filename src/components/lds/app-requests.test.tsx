// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// §13-9 앱 어드민 요청 부품 1.19.0(나만그래 · 체인지업) — 숫자 · 시각 칸 · 표 줄 누르기 · 줄 톤 · 펼침 줄 · 두 줄 머리 · 히트맵 칸 · 링크 없는 목록 표 · 줄 작업 ·
// 고르기 항목 막기 · 접기 알림 · 넓은 모달 · 슬라이더 · 사진 칸 · 폰 미리보기 · 프로필 · 점 줄 · 도는 아이콘 · 아이콘 셋.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Avatar, DeviceFrame, DeviceSlot, DotStrip, ImageThumb } from "./common";
import { Slider } from "./common-client";
import { ICON_NAMES, Icon } from "./icons";
import { Disclosure, Modal } from "./overlay";
import { HeatCell, ListTable, NumberInput, ReportTable, Segmented, TimeInput, heatStep, type TableColumn } from "./patterns";

afterEach(cleanup);

type Row = { id: string; name: string; amount: number; failed?: boolean };
const ROWS: Row[] = [
  { id: "a", name: "푸시 발송", amount: 120 },
  { id: "b", name: "문자 발송", amount: 30, failed: true },
];
const COLS: TableColumn<Row>[] = [
  { key: "name", label: "이름", cell: (r) => r.name },
  { key: "amount", label: "건수", num: true, cell: (r) => r.amount },
];
const narrow = (r: Row) => ({ title: r.name });

describe("숫자 · 시각 칸(O11 · C5)", () => {
  it("정수 step 이면 숫자 자판 · min · max · step 이 칸에 붙는다 · 단위", () => {
    render(<NumberInput aria-label="나이" min={0} max={120} step={1} unit="세" />);
    const input = screen.getByRole("spinbutton", { name: "나이" });
    expect(input.getAttribute("type")).toBe("number");
    expect(input.getAttribute("inputmode")).toBe("numeric");
    expect(input.getAttribute("min")).toBe("0");
    expect(input.getAttribute("max")).toBe("120");
    expect(input.getAttribute("step")).toBe("1");
    expect(screen.getByText("세")).toBeTruthy();
  });
  it("소수 step(0.01)이면 소수 자판 · 소수 값을 받는다 · 단위 없으면 bare", () => {
    const { container } = render(<NumberInput aria-label="전환율" step={0.01} min={0} max={100} defaultValue={3.25} />);
    const input = screen.getByRole("spinbutton", { name: "전환율" }) as HTMLInputElement;
    expect(input.getAttribute("inputmode")).toBe("decimal");
    expect(input.value).toBe("3.25");
    expect(container.querySelector(".lds-amount--bare")).toBeTruthy();
    fireEvent.change(input, { target: { value: "12.5" } });
    expect(input.valueAsNumber).toBe(12.5);
  });
  it("step any 도 소수 자판", () => {
    render(<NumberInput aria-label="시청률" step="any" />);
    expect(screen.getByRole("spinbutton").getAttribute("inputmode")).toBe("decimal");
  });
  it("시각 칸 — type=time · step 초", () => {
    const { container } = render(<TimeInput aria-label="보낼 시각" step={300} min="09:00" />);
    const input = container.querySelector("input")!;
    expect(input.getAttribute("type")).toBe("time");
    expect(input.getAttribute("step")).toBe("300");
    expect(input.className).toContain("lds-input");
  });
});

describe("보고서형 표 줄 누르기 · 톤 · 펼침 · 두 줄 머리(O10 · O13 · O20)", () => {
  it("onRowClick — 누르기 · Enter · Space · 줄 안 단추는 건너뜀", () => {
    const onRowClick = vi.fn();
    const cols: TableColumn<Row>[] = [...COLS, { key: "x", label: "작업", cell: () => <button type="button">따로</button> }];
    render(<ReportTable caption="발송" columns={cols} rows={ROWS} rowKey={(r) => r.id} onRowClick={onRowClick} rowLabel={(r) => `${r.name} 자세히`} />);
    const row = screen.getByRole("row", { name: "푸시 발송 자세히" });
    expect(row.getAttribute("tabindex")).toBe("0");
    fireEvent.click(row);
    fireEvent.keyDown(row, { key: "Enter" });
    fireEvent.keyDown(row, { key: " " });
    expect(onRowClick).toHaveBeenCalledTimes(3);
    expect(onRowClick).toHaveBeenLastCalledWith(ROWS[0]);
    fireEvent.click(within(row).getByRole("button", { name: "따로" }));
    expect(onRowClick).toHaveBeenCalledTimes(3);
  });
  it("안 주면 누르는 줄이 아니다(기본 그대로)", () => {
    const { container } = render(<ReportTable caption="발송" columns={COLS} rows={ROWS} rowKey={(r) => r.id} />);
    expect(container.querySelector("tbody tr")!.getAttribute("tabindex")).toBeNull();
    expect(container.querySelector(".lds-table__group-row")).toBeNull();
  });
  it("rowTone · rowDetail — 그 줄만 톤 · 아래 전체 폭 줄", () => {
    const { container } = render(
      <ReportTable caption="발송" columns={COLS} rows={ROWS} rowKey={(r) => r.id} rowTone={(r) => (r.failed ? "danger" : undefined)} rowDetail={(r) => (r.failed ? "번호가 없어요" : null)} />,
    );
    const trs = container.querySelectorAll("tbody tr");
    expect(trs).toHaveLength(3);
    expect(trs[0]!.className).toBe("");
    expect(trs[1]!.className).toContain("lds-table__row--danger");
    const detail = trs[2]!;
    expect(detail.className).toContain("lds-table__detail");
    expect(detail.querySelector("td")!.getAttribute("colspan")).toBe("2");
    expect(detail.textContent).toBe("번호가 없어요");
  });
  it("groups — 열 머리 위 묶음 머리(colgroup)", () => {
    render(<ReportTable caption="코호트" columns={COLS} rows={ROWS} rowKey={(r) => r.id} groups={[{ label: "1주차", span: 2 }]} />);
    const g = screen.getByRole("columnheader", { name: "1주차" });
    expect(g.getAttribute("scope")).toBe("colgroup");
    expect(g.getAttribute("colspan")).toBe("2");
  });
});

describe("목록형 표 링크 없는 줄 · 작업 자리(C1 · O13)", () => {
  it("rowHref 없이 — 링크 없음 · 작업 칸이 넓은 표 · 폰 줄 둘 다에", () => {
    const { container } = render(
      <ListTable caption="광고" columns={COLS} rows={ROWS} rowKey={(r) => r.id} narrow={narrow} rowActions={(r) => <button type="button">{`${r.name} 지우기`}</button>} />,
    );
    expect(container.querySelector("a")).toBeNull();
    expect(screen.getAllByRole("button", { name: "푸시 발송 지우기" })).toHaveLength(2);
    expect(container.querySelector(".lds-table__actions")).toBeTruthy();
    expect(container.querySelector(".lds-row--static")).toBeTruthy();
  });
  it("rowHref 가 있으면 예전처럼 링크", () => {
    render(<ListTable caption="광고" columns={COLS} rows={ROWS} rowKey={(r) => r.id} rowHref={(r) => `/x/${r.id}`} narrow={narrow} />);
    expect(screen.getAllByRole("link")[0]!.getAttribute("href")).toBe("/x/a");
  });
  it("onRowClick — 넓은 표 첫 칸 단추 · 폰 줄 단추 · rowTone · rowDetail", () => {
    const onRowClick = vi.fn();
    const { container } = render(
      <ListTable caption="광고" columns={COLS} rows={ROWS} rowKey={(r) => r.id} narrow={narrow} onRowClick={onRowClick} rowTone={(r) => (r.failed ? "warning" : undefined)} rowDetail={(r) => (r.failed ? "이유" : null)} />,
    );
    fireEvent.click(screen.getAllByRole("button", { name: "문자 발송" })[0]!);
    expect(onRowClick).toHaveBeenCalledWith(ROWS[1]);
    expect(container.querySelector(".lds-table__row--warning")).toBeTruthy();
    expect(container.querySelector(".lds-row-tone--warning")).toBeTruthy();
    expect(screen.getAllByText("이유")).toHaveLength(2);
  });
});

describe("히트맵 칸(O19)", () => {
  it("0 ~ 1 → 다섯 단계 · 범위 밖은 끝 · null 은 없음", () => {
    expect([0, 0.19, 0.2, 0.55, 0.99, 1, 1.5, -1].map(heatStep)).toEqual([0, 0, 1, 2, 4, 4, 4, 0]);
    const { container } = render(
      <>
        <HeatCell value={0.9}>90%</HeatCell>
        <HeatCell value={null}>-</HeatCell>
      </>,
    );
    expect(container.querySelector(".lds-heat--4")!.textContent).toBe("90%");
    expect(container.querySelector(".lds-heat--none")).toBeTruthy();
  });
});

describe("고르기 항목 막기(O14)", () => {
  it("disabled 항목만 못 고른다", () => {
    render(<Segmented name="k" label="종류" options={[{ value: "a", label: "가" }, { value: "b", label: "나", disabled: true }]} defaultValue="a" />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios[0]!.disabled).toBe(false);
    expect(radios[1]!.disabled).toBe(true);
  });
});

describe("접기 알림 · 넓은 모달(O6 · C2)", () => {
  it("onOpenChange — 누를 때마다 다음 상태", () => {
    const onOpenChange = vi.fn();
    render(<Disclosure title="자세히" onOpenChange={onOpenChange}>몸</Disclosure>);
    const head = screen.getByRole("button", { name: "자세히" });
    fireEvent.click(head);
    fireEvent.click(head);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
  it("제어형 open — 화면이 쥔다", () => {
    function Host() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(false)}>
            밖에서 닫기
          </button>
          <Disclosure title="자세히" open={open} onOpenChange={setOpen}>
            몸
          </Disclosure>
        </>
      );
    }
    render(<Host />);
    const head = screen.getByRole("button", { name: "자세히" });
    expect(head.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "밖에서 닫기" }));
    expect(head.getAttribute("aria-expanded")).toBe("false");
  });
  it("size wide — 넓은 판 클래스 · 기본은 없음", () => {
    const { rerender } = render(<Modal open onClose={() => {}} title="표" size="wide" />);
    expect(screen.getByRole("dialog").className).toContain("lds-modal__panel--wide");
    rerender(<Modal open onClose={() => {}} title="표" />);
    expect(screen.getByRole("dialog").className).not.toContain("--wide");
  });
});

describe("슬라이더(O2 · C4)", () => {
  it("range 칸 · 이름 · 값 「40%」 · 바꾸면 알림 · 폼 name", () => {
    const onChange = vi.fn();
    render(<Slider label="가중치" defaultValue={40} step={5} name="weight" onChange={onChange} />);
    const input = screen.getByRole("slider", { name: "가중치" }) as HTMLInputElement;
    expect(input.getAttribute("type")).toBe("range");
    expect(input.getAttribute("aria-valuetext")).toBe("40%");
    expect(input.name).toBe("weight");
    expect(screen.getByText("40%")).toBeTruthy();
    fireEvent.change(input, { target: { value: "55" } });
    expect(onChange).toHaveBeenCalledWith(55);
    expect(screen.getByText("55%")).toBeTruthy();
  });
  it("disabled", () => {
    render(<Slider label="비율" disabled />);
    expect((screen.getByRole("slider") as HTMLInputElement).disabled).toBe(true);
  });
});

describe("사진 칸 · 프로필 · 점 줄 · 폰 미리보기(O4 · O8 · C3 · O9 · O5)", () => {
  it("사진 칸 — 사진 · 없으면 「사진 없음」", () => {
    render(<ImageThumb src="/a.png" alt="배너" size="sm" />);
    expect(screen.getByRole("img", { name: "배너" }).getAttribute("src")).toBe("/a.png");
    cleanup();
    render(<ImageThumb alt="배너" />);
    expect(screen.getByRole("img", { name: "사진 없음" })).toBeTruthy();
  });
  it("프로필 — 첫 글자 · 크기 · 이름이 화면 읽기", () => {
    const { container } = render(<Avatar name="김럼펜" size="lg" />);
    expect(screen.getByRole("img", { name: "김럼펜" }).textContent).toBe("김");
    expect(container.querySelector(".lds-avatar--lg")).toBeTruthy();
  });
  it("점 줄 — 켜짐 수 · 칸마다 화면 읽기", () => {
    const days = ["월", "화", "수"].map((label, i) => ({ label, on: i !== 1 }));
    const { container } = render(<DotStrip label="이번 주 출석" items={days} showLabels />);
    expect(screen.getByRole("list", { name: "이번 주 출석" })).toBeTruthy();
    expect(container.querySelectorAll(".lds-dots__dot--on")).toHaveLength(2);
    expect(screen.getByText("화 안 했어요")).toBeTruthy();
  });
  it("폰 미리보기 — 줄인 크기 · 안쪽 inert · 강조 자리", () => {
    const { container } = render(
      <DeviceFrame label="홈 미리보기" scale={0.5}>
        <DeviceSlot highlight label="배너 자리">
          <a href="/x">배너</a>
        </DeviceSlot>
      </DeviceFrame>,
    );
    const frame = screen.getByRole("group", { name: "홈 미리보기" }) as HTMLElement;
    expect(frame.style.getPropertyValue("--lds-device-w")).toBe("187.5px");
    expect(container.querySelector(".lds-device__screen")!.hasAttribute("inert")).toBe(true);
    expect(container.querySelector(".lds-device__slot--highlight")!.textContent).toContain("배너 자리");
  });
});

describe("아이콘(O7 · O12)", () => {
  it("save · shield-check · user-plus 가 있다", () => {
    for (const n of ["save", "shield-check", "user-plus"]) expect(ICON_NAMES).toContain(n);
  });
  it("spin — 도는 클래스 · 기본은 없음", () => {
    const { container } = render(<Icon name="loader" spin label="불러오는 중" />);
    expect(container.querySelector("svg")!.getAttribute("class")).toBe("lds-icon lds-icon--spin");
    cleanup();
    const again = render(<Icon name="loader" className="x" />);
    expect(again.container.querySelector("svg")!.getAttribute("class")).toBe("lds-icon x");
  });
});
