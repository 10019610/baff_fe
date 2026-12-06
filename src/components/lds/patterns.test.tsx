// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

import { ActionBar, Badge, DetailFrame, PageHead, DetailSection, Field, LineGroup, ListFrame, ListRow, ListTabs, MarkBar } from "./patterns";

afterEach(cleanup);

describe("LDS ActionBar — 핵심 버튼 자리 고정", () => {
  it("주 버튼은 언제나 맨 끝 · 보조는 그 앞", () => {
    render(<ActionBar primary={<button>승인</button>} secondary={<button>저장</button>} note="안내" />);
    const bar = screen.getByRole("group", { name: "작업" });
    const buttons = within(bar).getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual(["저장", "승인"]);
    expect(within(bar).getByText("안내")).toHaveClass("lds-action-bar__note");
  });
  it("보조 · 안내 없이도 주 버튼 자리는 같다", () => {
    const { container } = render(<ActionBar primary={<button>승인</button>} />);
    expect(container.querySelector(".lds-action-bar__primary")).toHaveTextContent("승인");
    expect(container.querySelector(".lds-action-bar__secondary")).toBeNull();
  });
});

describe("LDS DetailFrame", () => {
  it("화면 이름 → 제목 → 섹션 → 버튼 줄 순서", () => {
    const { container } = render(
      <DetailFrame eyebrow="QA 상세" title="과업 제목" meta="M-001" status={<Badge tone="info">등록</Badge>} actions={<ActionBar primary={<button>승인</button>} />}>
        <DetailSection title="바뀐 점">내용</DetailSection>
      </DetailFrame>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("과업 제목");
    const order = [...container.querySelectorAll(".lds-detail__eyebrow, .lds-detail__title, .lds-section, .lds-action-bar")].map((e) => e.className.split(" ")[0]);
    expect(order).toEqual(["lds-detail__eyebrow", "lds-detail__title", "lds-section", "lds-action-bar"]);
  });
});

describe("LDS ListFrame", () => {
  it("비면 empty 글을 보인다", () => {
    render(<ListFrame title="QA" empty="없어요">{[]}</ListFrame>);
    expect(screen.getByText("없어요")).toBeInTheDocument();
  });
  it("줄은 링크 · 탭은 현재 탭에 aria-current", () => {
    render(
      <ListFrame title="QA" tabs={<ListTabs label="상태" items={[{ id: "a", label: "할 일", href: "?tab=a", count: 2 }, { id: "b", label: "완료", href: "?tab=b", count: 0 }]} current="a" />}>
        {[<ListRow key="1" href="/x/1" title="제목" meta="M-001" trailing={<Badge tone="positive">종결</Badge>} />]}
      </ListFrame>,
    );
    expect(screen.getByRole("link", { name: /제목/ })).toHaveAttribute("href", "/x/1");
    expect(screen.getByRole("link", { name: /할 일/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /완료/ })).not.toHaveAttribute("aria-current");
  });
});

describe("LDS Field", () => {
  it("이름이 칸과 이어지고 도움말이 붙는다", () => {
    render(<Field id="tag" label="태그 이름" help="20자까지"><input id="tag" className="lds-input" /></Field>);
    expect(screen.getByLabelText("태그 이름")).toHaveClass("lds-input");
    expect(screen.getByText("20자까지")).toBeInTheDocument();
  });
});

// 🆕 §14-12 데스크 M-177 — 줄 앞자리 · 제목 배지 · 색 막대
describe("LDS ListRow 앞자리", () => {
  it("leading 은 줄 앞 · 제목이 글자가 아니면 툴팁 없이 묶음", () => {
    const { container } = render(<ListRow href="/x" title={<>삼성전자 <Badge>토스</Badge></>} leading={<MarkBar color="var(--lds-chart-1)" />} meta="12주" />);
    const row = container.querySelector(".lds-row")!;
    expect(row.firstElementChild?.className).toBe("lds-row__leading");
    expect(row.querySelector(".lds-markbar")).not.toBeNull();
    const title = row.querySelector(".lds-row__title")!;
    expect(title.className).toContain("lds-row__title--rich");
    expect(title.getAttribute("title")).toBeNull();
  });
  it("글자 제목은 예전처럼 잘림 툴팁 · 앞자리 없음", () => {
    const { container } = render(<ListRow title="한화오션" />);
    expect(container.querySelector(".lds-row__leading")).toBeNull();
    expect(container.querySelector(".lds-row__title")?.getAttribute("title")).toBe("한화오션");
  });
});

describe("LDS Badge 데이터 색", () => {
  it("color 를 주면 톤 클래스 없이 그 색 · 없으면 톤", () => {
    const { container } = render(<><Badge color={{ bg: "#0064ff", fg: "#ffffff" }} title="토스증권">토스</Badge><Badge tone="info">정보</Badge></>);
    const [data, tone] = Array.from(container.querySelectorAll<HTMLElement>(".lds-badge"));
    expect(data.className).toBe("lds-badge");
    expect(data.style.background).toContain("rgb(0, 100, 255)");
    expect(data.title).toBe("토스증권");
    expect(tone.className).toContain("lds-badge--info");
  });
});

describe("LDS ListRow flush", () => {
  it("flush 면 lds-row--flush · 기본은 없음", () => {
    const { container } = render(<><ListRow href="/a" title="가" flush /><ListRow href="/b" title="나" /></>);
    const rows = container.querySelectorAll(".lds-row");
    expect(rows[0].className).toContain("lds-row--flush");
    expect(rows[1].className).not.toContain("lds-row--flush");
  });
});

// 🆕 §14-13 데스크 M-178 — 누르는 줄 · 줄 묶음
describe("LDS ListRow onClick", () => {
  it("href 없이 onClick 이면 줄 전체가 단추 · 이름 · 누름", () => {
    let n = 0;
    render(<ListRow title="12-03 배당" meta="토스" onClick={() => n++} ariaLabel="12-03 배당 고치기" />);
    const btn = screen.getByRole("button", { name: "12-03 배당 고치기" });
    expect(btn.getAttribute("type")).toBe("button");
    expect(btn.className).toContain("lds-row--button");
    btn.click();
    expect(n).toBe(1);
    // 단추 안에는 p · div 를 두지 않는다
    expect(btn.querySelector("p, div")).toBeNull();
  });
  it("href 가 있으면 링크가 먼저", () => {
    render(<ListRow href="/x" title="줄" onClick={() => {}} />);
    expect(screen.getByRole("link")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("LDS LineGroup", () => {
  const COLS = [
    { label: "이름", width: "fill" as const },
    { label: "개수", width: "narrow" as const, align: "end" as const },
    { label: "금액", width: "amount" as const, align: "end" as const },
  ];
  it("열 너비 → 격자 · 머리줄 · 줄마다 칸 + 빼기 · 줄 추가", () => {
    const removed: string[] = [];
    let added = 0;
    const { container } = render(
      <LineGroup
        columns={COLS}
        phone="wrap"
        lines={[
          { key: "a", cells: ["분배금", "3", "3,000"] },
          { key: "b", cells: ["원금", "1", "1,000"] },
        ]}
        onRemove={(k) => removed.push(k)}
        canRemove={(k) => k !== "b"}
        add={{ onClick: () => added++ }}
        footer={<span>합계</span>}
      />,
    );
    const group = container.querySelector<HTMLElement>(".lds-lines")!;
    expect(group.style.getPropertyValue("--lds-line-cols")).toBe("minmax(0, 1fr) 88px 160px");
    expect(group.className).toContain("lds-lines--wrap");
    const head = container.querySelector(".lds-line-head")!;
    expect(Array.from(head.children).map((c) => c.textContent)).toEqual(["이름", "개수", "금액", ""]);
    const rows = container.querySelectorAll(".lds-line");
    expect(rows).toHaveLength(2);
    const cells = rows[0].querySelectorAll(".lds-line__cell");
    expect(Array.from(cells).map((c) => c.getAttribute("data-width"))).toEqual(["fill", "narrow", "amount"]);
    expect(cells[1].getAttribute("data-align")).toBe("end");
    const removes = screen.getAllByRole("button", { name: "줄 지우기" });
    expect(removes[1]).toBeDisabled();
    removes[0].click();
    expect(removed).toEqual(["a"]);
    screen.getByRole("button", { name: "줄 추가" }).click();
    expect(added).toBe(1);
    expect(screen.getByText("합계")).toBeTruthy();
  });
  it("기본 = stack · 지울 함수가 없으면 빼기는 꺼짐 · add 없으면 줄 추가 없음 · 이름 없는 열이면 머리줄 없음", () => {
    const { container } = render(<LineGroup columns={[{ width: "medium" }, { width: "wide" }]} lines={[{ key: "a", cells: ["x", "y"] }]} />);
    expect(container.querySelector(".lds-lines")!.className).toContain("lds-lines--stack");
    expect(screen.getByRole("button", { name: "줄 지우기" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "줄 추가" })).toBeNull();
    expect(container.querySelector(".lds-line-head")).toBeNull();
  });
});

describe("ListRow aside (§14-14 · M-103)", () => {
  it("옆 자리는 링크 밖에 놓인다 · 없으면 예전처럼 줄 하나", () => {
    const { container, unmount } = render(<ListRow href="/s/1" title="삼성전자" aside={<button type="button">코어로</button>} />);
    const link = screen.getByRole("link");
    const btn = screen.getByRole("button", { name: "코어로" });
    expect(link.contains(btn)).toBe(false);
    expect(container.querySelector(".lds-row-wrap .lds-row__aside")).toContainElement(btn);
    unmount();
    const plain = render(<ListRow href="/s/1" title="삼성전자" />);
    expect(plain.container.querySelector(".lds-row-wrap")).toBeNull();
    expect(plain.container.firstElementChild?.tagName).toBe("A");
  });
});

describe("ListRow dense (§14-14 · M-104)", () => {
  it("dense 면 줄에 조밀한 표시 · 옆 자리가 있어도 줄에 붙는다", () => {
    const { container } = render(<ListRow href="/s/1" title="Invesco QQQ" meta="코어" dense aside={<button type="button">코어로</button>} />);
    expect(container.querySelector(".lds-row")).toHaveClass("lds-row--dense");
  });
  it("단추 줄 · 고정 줄도 dense 를 받는다", () => {
    const { container } = render(
      <>
        <ListRow onClick={() => {}} title="단추 줄" dense />
        <ListRow title="고정 줄" dense />
      </>,
    );
    expect(container.querySelectorAll(".lds-row--dense")).toHaveLength(2);
  });
  it("주지 않으면 예전 그대로", () => {
    const { container } = render(<ListRow href="/s/1" title="삼성전자" />);
    expect(container.querySelector(".lds-row--dense")).toBeNull();
  });
});

describe("§13-9 다른 앱 사본 옵션 — Badge accent · PageHead back · status", () => {
  it("Badge tone=accent 는 주 색 배지 클래스", () => {
    render(<Badge tone="accent">게시됨</Badge>);
    expect(screen.getByText("게시됨")).toHaveClass("lds-badge", "lds-badge--accent");
  });
  it("PageHead back = 제목 위 뒤로 가기 링크 · status = 제목 옆 · title 은 노드도 받는다", () => {
    const { container } = render(<PageHead back={{ href: "/places", label: "장소 목록" }} title={<>장소 편집</>} status={<Badge tone="accent">게시됨</Badge>} />);
    const back = screen.getByRole("link", { name: "장소 목록" });
    expect(back).toHaveAttribute("href", "/places");
    expect(back).toHaveClass("lds-back");
    const row = container.querySelector(".lds-page-head__title-row")!;
    expect(within(row as HTMLElement).getByRole("heading", { level: 1 })).toHaveTextContent("장소 편집");
    expect(within(row as HTMLElement).getByText("게시됨")).toBeInTheDocument();
  });
  it("PageHead 옵션을 안 주면 예전 모양(뒤로 가기 · 제목 줄 없음)", () => {
    const { container } = render(<PageHead title="장소" />);
    expect(container.querySelector(".lds-back")).toBeNull();
    expect(container.querySelector(".lds-page-head__title-row")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("장소");
  });
});
