// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-078 표 묶음(위키 lds §14-3) — 목록형(넓은 화면 표 + 폰 목록 줄) · 보고서형(합계 줄) · 쪽 넘기기.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ListTable, Pager, ReportTable, type TableColumn } from "./patterns";

afterEach(cleanup);

type Row = { id: string; name: string; amount: number };
const ROWS: Row[] = [
  { id: "a", name: "회의 커피", amount: 4500 },
  { id: "b", name: "택시", amount: 12000 },
];
const COLS: TableColumn<Row>[] = [
  { key: "name", label: "적요", strong: true, cell: (r) => r.name },
  { key: "amount", label: "금액(원)", num: true, cell: (r) => r.amount.toLocaleString("ko-KR") },
];

describe("표 묶음 (M-078)", () => {
  it("ListTable — 표와 폰 목록이 같은 줄 · 같은 주소 · 숫자 칸은 오른쪽 정렬 클래스", () => {
    render(<ListTable caption="거래" columns={COLS} rows={ROWS} rowKey={(r) => r.id} rowHref={(r) => `/t/${r.id}`} narrow={(r) => ({ title: r.name })} />);
    const table = screen.getByRole("table", { name: "거래" });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(table).getByRole("columnheader", { name: "금액(원)" }).className).toBe("lds-num");
    expect(within(table).getByText("12,000").className).toBe("lds-num");
    const narrow = screen.getByRole("list", { name: "거래" });
    expect(within(narrow).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/t/a", "/t/b"]);
    expect(within(table).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/t/a", "/t/b"]);
  });

  it("ListTable — 빈 표는 empty 글만", () => {
    render(<ListTable caption="거래" columns={COLS} rows={[]} rowKey={(r) => r.id} rowHref={() => "/"} narrow={(r) => ({ title: r.name })} empty="없어요" />);
    expect(screen.getByText("없어요")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("ReportTable — 가로 밀기 영역 · 합계 줄", () => {
    render(<ReportTable caption="월별" columns={COLS} rows={ROWS} rowKey={(r) => r.id} total={["합계", "16,500"]} />);
    expect(screen.getByRole("region", { name: "월별" })).toBeTruthy();
    const foot = screen.getByText("합계").closest("tfoot");
    expect(foot?.textContent).toContain("16,500");
  });

  it("Pager — 건수 줄 · 지금 쪽 표시 · 첫 쪽에서 이전은 꺼짐 · 번호는 다섯 개까지", () => {
    render(<Pager page={1} pageSize={20} total={134} hrefFor={(p) => `?page=${p}`} />);
    expect(screen.getByText("1–20 / 134건")).toBeTruthy();
    expect(screen.getByText("이전").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText("1").getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("다음").getAttribute("href")).toBe("?page=2");
    expect(screen.getAllByRole("link").filter((a) => /^\d+$/.test(a.textContent ?? ""))).toHaveLength(5);
  });

  it("Pager — 넘친 쪽은 마지막 쪽으로 · 0건", () => {
    render(<Pager page={9} pageSize={20} total={30} hrefFor={(p) => `?page=${p}`} />);
    expect(screen.getByText("21–30 / 30건")).toBeTruthy();
    cleanup();
    render(<Pager page={1} pageSize={20} total={0} hrefFor={(p) => `?page=${p}`} />);
    expect(screen.getByText("0–0 / 0건")).toBeTruthy();
  });
});
