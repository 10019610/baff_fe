// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-111 ops 묶음 부품(위키 lds §13-8) — 톤 배지 · 쌓기 · 줄 카드 · 값 칸 · 몫 막대 · 주소 밑줄 탭 · 묶음 표 · 사진 미리보기
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GroupTable, LinkTabs, PhotoThumbs, RowCard, ShareBar, Stack, ToneBadge, ValueTile } from "./parts-ops";

afterEach(cleanup);

describe("ToneBadge", () => {
  it("톤 · 테두리 옵션이 모양 이름으로 붙는다", () => {
    render(
      <ToneBadge tone="accent" variant="outline">
        제안됨
      </ToneBadge>,
    );
    const el = screen.getByText("제안됨");
    expect(el.className).toContain("lds-badge");
    expect(el.className).toContain("lds-tone-badge--accent");
    expect(el.className).toContain("lds-tone-badge--outline");
  });
});

describe("Stack · RowCard · ValueTile · ShareBar", () => {
  it("busy 면 aria-busy · 줄이 없으면 empty 글", () => {
    const { container } = render(
      <Stack busy>
        <RowCard empty="조건에 맞는 항목이 없어요">{[]}</RowCard>
      </Stack>,
    );
    expect(container.firstElementChild?.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("조건에 맞는 항목이 없어요")).toBeTruthy();
  });

  it("값 칸 톤 · 데이터 색은 CSS 변수로만", () => {
    const { container } = render(<ValueTile label="순익" value="-1,000원" tone="danger" mark="#123456" />);
    expect(screen.getByText("-1,000원").className).toContain("lds-value-tile__value--danger");
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue("--lds-ops-data")).toBe("#123456");
  });

  it("몫 막대는 0 ~ 100% 로 자르고 화면 읽기에서 숨긴다", () => {
    const { container } = render(<ShareBar value={30} max={20} />);
    const bar = container.firstElementChild as HTMLElement;
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    expect((bar.firstElementChild as HTMLElement).style.width).toBe("100%");
  });
});

describe("LinkTabs", () => {
  it("누르는 순간 고른 탭이 바뀌고 서버가 새 값을 보내면 그 값을 따른다", () => {
    const items = [
      { id: "a", label: "수익 현황", href: "?tab=a" },
      { id: "b", label: "지면", href: "?tab=b" },
    ];
    const { rerender } = render(<LinkTabs label="구역" items={items} current="a" />);
    const b = screen.getByRole("link", { name: "지면" });
    b.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(b);
    expect(b.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "수익 현황" }).getAttribute("aria-current")).toBeNull();
    rerender(<LinkTabs label="구역" items={items} current="a" />);
    expect(b.getAttribute("aria-current")).toBe("page");
  });
});

describe("GroupTable", () => {
  type R = { k: string; v: number; total?: boolean };
  it("묶음 머리 줄 · 줄 톤 · 합계 줄", () => {
    render(
      <GroupTable<R>
        caption="입력칸"
        groups={[
          { key: "g1", title: "배너", rows: [{ k: "a", v: 1 }, { k: "b", v: 2, total: true }] },
          { key: "g2", title: "미분류", tone: "warning", rows: [{ k: "c", v: 3 }] },
        ]}
        rowKey={(r) => r.k}
        rowTone={(r) => (r.total ? "strong" : "default")}
        columns={[
          { key: "k", label: "이름", cell: (r) => r.k },
          { key: "v", label: "값", num: true, cell: (r) => r.v },
        ]}
        total={["합계", 6]}
      />,
    );
    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "배너" }).getAttribute("colspan")).toBe("2");
    expect(within(table).getByText("미분류").closest("tr")?.className).toContain("lds-group-table__head--warning");
    expect(within(table).getByText("b").closest("tr")?.className).toContain("lds-group-table__row--strong");
    expect(within(table).getByText("합계").closest("tfoot")).toBeTruthy();
  });

  it("줄이 하나도 없으면 empty 글", () => {
    render(<GroupTable<R> caption="빈 표" groups={[{ key: "g", rows: [] }]} rowKey={(r) => r.k} columns={[]} empty="아직 없어요" />);
    expect(screen.getByText("아직 없어요")).toBeTruthy();
  });
});

describe("PhotoThumbs", () => {
  it("미리보기마다 빼기 버튼 · 누르면 그 순번", () => {
    const onRemove = vi.fn();
    render(
      <PhotoThumbs
        items={[
          { key: "1", src: "blob:1", alt: "고른 사진 1" },
          { key: "2", src: "blob:2", alt: "고른 사진 2" },
        ]}
        onRemove={onRemove}
      />,
    );
    expect(screen.getAllByRole("img")).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button", { name: "사진 빼기" })[1]);
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it("사진이 없으면 아무것도 그리지 않는다", () => {
    const { container } = render(<PhotoThumbs items={[]} onRemove={() => {}} />);
    expect(container.firstChild).toBeNull();
  });
});
