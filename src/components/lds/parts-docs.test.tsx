// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-111 docs 묶음 부품(위키 lds §13-8) — 화면 쌓기 틀 · 카드 · 칸 격자 · 그 자리 검색칸 · 그 자리 쪽 넘기기.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ButtonPager, Card, FieldGrid, PageStack, RowList, SearchField, Stack } from "./parts-docs";

afterEach(cleanup);

describe("docs 묶음 부품 (M-111)", () => {
  it("PageStack · Card · FieldGrid — 폭 · 열 수를 옵션으로 고른다", () => {
    const { container } = render(
      <PageStack width="detail">
        <Card label="표">
          <FieldGrid columns={2}>칸</FieldGrid>
        </Card>
      </PageStack>,
    );
    expect(container.firstElementChild?.className).toBe("lds-detail");
    expect(screen.getByRole("region", { name: "표" }).className).toBe("lds-card");
    expect(screen.getByText("칸").className).toBe("lds-form-grid lds-form-grid--2");
  });

  it("RowList — 줄마다 목록 칸 하나 · 이름이 붙은 목록", () => {
    render(<RowList label="첨부">{[<span key="a">가</span>, <span key="b">나</span>]}</RowList>);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("list", { name: "첨부" }).className).toBe("lds-list__body");
  });

  it("Stack — 기본은 상세 간격 · list 옵션은 목록 간격", () => {
    render(
      <>
        <Stack>가</Stack>
        <Stack gap="list">나</Stack>
      </>,
    );
    expect(screen.getByText("가").className).toBe("lds-stack lds-stack--detail");
    expect(screen.getByText("나").className).toBe("lds-stack lds-stack--list");
  });

  it("FieldGrid 기본 3열은 옵션 클래스를 붙이지 않는다", () => {
    render(<FieldGrid>칸</FieldGrid>);
    expect(screen.getByText("칸").className).toBe("lds-form-grid");
  });

  it("SearchField — 칠 때마다 알리고 · 글이 있으면 지우기 단추로 비운다", () => {
    const onChange = vi.fn();
    const { rerender } = render(<SearchField value="" onChange={onChange} label="인보이스 찾기" />);
    expect(screen.queryByRole("button", { name: "검색어 지우기" })).toBeNull();
    fireEvent.change(screen.getByRole("searchbox", { name: "인보이스 찾기" }), { target: { value: "럼펜" } });
    expect(onChange).toHaveBeenLastCalledWith("럼펜");
    rerender(<SearchField value="럼펜" onChange={onChange} label="인보이스 찾기" />);
    fireEvent.click(screen.getByRole("button", { name: "검색어 지우기" }));
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("ButtonPager — 「11–20 / 25건」 · 지금 쪽 표시 · 끝 쪽에서 「다음」은 꺼진다", () => {
    const onPage = vi.fn();
    render(<ButtonPager page={2} pageSize={10} total={25} onPage={onPage} />);
    expect(screen.getByText("11–20 / 25건")).toBeTruthy();
    expect(screen.getByRole("button", { name: "2" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "3" }));
    expect(onPage).toHaveBeenLastCalledWith(3);
    fireEvent.click(screen.getByRole("button", { name: "이전" }));
    expect(onPage).toHaveBeenLastCalledWith(1);
  });

  it("ButtonPager — 첫 쪽에서 「이전」 · 마지막 쪽에서 「다음」은 누를 수 없다", () => {
    render(<ButtonPager page={1} pageSize={10} total={5} onPage={() => {}} />);
    expect((screen.getByRole("button", { name: "이전" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "다음" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
