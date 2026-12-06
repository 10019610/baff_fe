// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-111 finance 묶음 부품(위키 lds §13-8) — 쌓기 · 열 · 카드 · 가로 줄 · 줄바꿈 글 · 글자 수 · 거르기 줄 · 검색 칸 · 그 자리 쪽 넘기기 · 태그.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { Card, CharCount, Columns, FilterBar, Inline, PageStack, PlainText, SearchInput, Stack, StatePager, TagChip } from "./parts-finance";

afterEach(cleanup);

describe("화면 뼈대 부품", () => {
  it("쌓기 · 열 · 카드 · 가로 줄은 옵션을 이름 붙은 모양으로만 바꾼다", () => {
    const { container } = render(
      <PageStack width="content">
        <Columns layout="quarter">
          <Card label="매출" data-testid="card">
            <Stack gap="sm">
              <Inline justify="between">a</Inline>
            </Stack>
          </Card>
          <Card padding="none">b</Card>
        </Columns>
      </PageStack>,
    );
    expect(container.querySelector(".lds-page-stack--content")).not.toBeNull();
    expect(container.querySelector(".lds-columns--quarter")).not.toBeNull();
    expect(screen.getByRole("region", { name: "매출" })).toBe(screen.getByTestId("card"));
    expect(container.querySelector(".lds-card-box--flush")?.textContent).toBe("b");
    expect(container.querySelector(".lds-stack--sm .lds-inline--between")).not.toBeNull();
  });

  it("줄바꿈 글은 글자 그대로 — 마크다운을 그리지 않는다", () => {
    const { container } = render(<PlainText tone="sub">{"**굵게**\n둘째 줄"}</PlainText>);
    const p = container.querySelector("p.lds-plain-text")!;
    expect(p.textContent).toBe("**굵게**\n둘째 줄");
    expect(p.querySelector("strong")).toBeNull();
    expect(p.className).toContain("lds-text--sub");
  });

  it("글자 수 — 자릿수 묶음 · 넘으면 빨강 · 화면 읽기는 넘을 때만", () => {
    const { rerender } = render(<CharCount count={9} max={2000} data-testid="n" />);
    expect(screen.getByTestId("n")).toHaveTextContent("9 / 2,000");
    expect(screen.getByTestId("n").getAttribute("aria-live")).toBe("off");
    rerender(<CharCount count={2001} max={2000} data-testid="n" />);
    expect(screen.getByTestId("n").className).toContain("lds-textarea__count--over");
    expect(screen.getByTestId("n").getAttribute("aria-live")).toBe("polite");
  });
});

describe("거르기 줄 · 검색 칸", () => {
  it("기간 사이 「~」 · 고르기 · 검색 · 버튼 자리", () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        label="거래 거르기"
        range={[<input key="a" aria-label="시작" />, <input key="b" aria-label="끝" />]}
        picks={[<button key="p">프로젝트</button>]}
        search={<SearchInput aria-label="찾기" value="" onChange={onChange} />}
        actions={<button>지우기</button>}
      />,
    );
    const bar = screen.getByRole("group", { name: "거래 거르기" });
    expect(bar.textContent).toContain("~");
    fireEvent.change(screen.getByRole("searchbox", { name: "찾기" }), { target: { value: "커피" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("그 자리 쪽 넘기기", () => {
  it("「11–20 / 34건」 · 지금 쪽 표시 · 끝에서 이전 · 다음 막힘 · 누르면 onPage", () => {
    const onPage = vi.fn();
    const { rerender } = render(<StatePager page={2} pageSize={10} total={34} onPage={onPage} />);
    expect(screen.getByText("11–20 / 34건")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(onPage).toHaveBeenLastCalledWith(3);
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    expect(onPage).toHaveBeenLastCalledWith(4);
    rerender(<StatePager page={1} pageSize={10} total={34} onPage={onPage} />);
    expect(screen.getByRole("button", { name: "이전" })).toBeDisabled();
    rerender(<StatePager page={4} pageSize={10} total={34} onPage={onPage} />);
    expect(screen.getByRole("button", { name: "다음" })).toBeDisabled();
  });
});

describe("지울 수 있는 태그", () => {
  it("× 단추 이름 = 「<이름> 지우기」 · 없으면 글자만 · 막히면 누를 수 없음", () => {
    const onRemove = vi.fn();
    const { rerender } = render(<TagChip label="식대" onRemove={onRemove} />);
    fireEvent.click(screen.getByRole("button", { name: "식대 지우기" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    rerender(<TagChip label="식대" onRemove={onRemove} disabled />);
    expect(screen.getByRole("button", { name: "식대 지우기" })).toBeDisabled();
    rerender(<TagChip label="식대" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("식대")).toBeInTheDocument();
  });
});
