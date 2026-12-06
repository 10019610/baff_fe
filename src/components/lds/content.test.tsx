// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @vitest-environment jsdom
// M-088 QA 화면용 부품 · 옵션(위키 lds §14-10).
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { Button } from "./button";
import { Skeleton } from "./common";
import { CodeBlock, CopyButton, RadioCards } from "./common-client";
import { DescriptionList, FieldRow, Panel, ProgressBar, ProgressLegend, Prose, ProseTable, RichText, Steps, StatusList, Text, TextLink, richTokens, sentences } from "./content";
import { Disclosure } from "./overlay";
import { DetailFrame, DetailSection, ListRow } from "./patterns";
import { Dropdown } from "./pickers";
import { Toast } from "./shell";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("글자 · 링크", () => {
  it("Text — 톤 · 크기 · 굵기가 서로 다른 class(톤 sub 와 크기 sub 가 섞이지 않음)", () => {
    render(
      <Text tone="warning" size="sub" weight="bold" as="span">
        주의
      </Text>,
    );
    const el = screen.getByText("주의");
    expect(el.tagName).toBe("SPAN");
    expect(el.className).toContain("lds-text--warning");
    expect(el.className).toContain("lds-text--size-sub");
    expect(el.className).toContain("lds-text--bold");
    expect(el.className).not.toContain("lds-text--sub ");
  });
  it("TextLink — external 이면 새 창 · rel · 「새 창」 아이콘 이름", () => {
    render(
      <TextLink href="https://github.com" external>
        PR
      </TextLink>,
    );
    const a = screen.getByRole("link", { name: /PR/ });
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(screen.getByRole("img", { name: "새 창" })).toBeTruthy();
  });
});

describe("번호 단계 · 체크 목록 · 이름-값 · 안쪽 상자 · 한 줄 폼", () => {
  it("Steps — 순서 목록 · 번호는 화면 읽기에서 숨김(목록 순서가 대신)", () => {
    const { container } = render(<Steps items={[{ title: "스테이지 확인" }, { title: "승인", body: "QA 화면에서" }]} />);
    expect(container.querySelectorAll("ol > li")).toHaveLength(2);
    expect(container.querySelector(".lds-steps__num")!.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("QA 화면에서")).toBeTruthy();
  });
  it("StatusList — 표시마다 화면 읽기 글 · 도움말 · 버튼", () => {
    render(
      <StatusList
        items={[
          { id: "a", mark: "ok", text: "시험 통과" },
          { id: "b", mark: "bad", text: "스테이지 확인", hint: "대표 확인 전", action: <button>확인</button> },
          { id: "c", mark: "wait", text: "빌드" },
          { id: "d", mark: "none", text: "DB" },
        ]}
      />,
    );
    for (const w of ["됨", "안 됨", "확인 중", "아직"]) expect(screen.getByText(w)).toBeTruthy();
    expect(screen.getByText("대표 확인 전")).toBeTruthy();
    expect(screen.getByRole("button", { name: "확인" })).toBeTruthy();
  });
  it("🆕 StatusList — 모름 표시 · detail 이면 줄 전체가 펼침(details) · 단추 글자", () => {
    render(
      <StatusList items={[{ id: "a", mark: "unknown", text: "점유율", hint: "자료가 없어요", detail: <p>숫자 표</p>, toggle: ["숫자 보기", "접기"] }]} />,
    );
    expect(screen.getByText("모름")).toBeTruthy();
    cleanup();
    render(<StatusList items={[{ id: "b", mark: "ok", text: "흑자", markLabel: "맞음" }]} />);
    expect(screen.getByText("맞음")).toBeTruthy();
    expect(screen.queryByText("됨")).toBeNull();
    cleanup();
    const again = render(
      <StatusList items={[{ id: "a", mark: "unknown", text: "점유율", hint: "자료가 없어요", detail: <p>숫자 표</p>, toggle: ["숫자 보기", "접기"] }]} />,
    );
    const d = again.container.querySelector("details")!;
    expect(d.open).toBe(false);
    expect(d.querySelector("summary")!.textContent).toContain("점유율");
    expect(d.querySelector("summary")!.textContent).toContain("숫자 보기");
    expect(screen.getByText("숫자 표").closest(".lds-status-list__detail")).toBeTruthy();
    fireEvent.click(d.querySelector("summary")!);
    expect(d.open).toBe(true);
  });
  it("🆕 ProgressBar — 개수면 채운 막대 · aria 값 · 모르면 움직이는 막대(값 없음)", () => {
    const { container, unmount } = render(<ProgressBar label="분석 중" note="1분 12초째" value={2} max={5} caption="5종목 중 2종목 끝" />);
    const bar = screen.getByRole("progressbar", { name: "분석 중" });
    expect(bar.getAttribute("aria-valuenow")).toBe("2");
    expect((container.querySelector(".lds-progress__fill") as HTMLElement).style.width).toBe("40%");
    expect(screen.getByText("5종목 중 2종목 끝")).toBeTruthy();
    unmount();
    const busy = render(<ProgressBar label="대기 중" />);
    expect(busy.container.querySelector(".lds-progress__fill--busy")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBeNull();
  });
  it("DescriptionList — dt · dd 짝 · layout class", () => {
    const { container } = render(<DescriptionList layout="stack" items={[{ label: "PR", value: "#116" }]} />);
    expect(container.querySelector("dl")!.className).toContain("lds-dl--stack");
    expect(container.querySelector("dt")!.textContent).toBe("PR");
    expect(container.querySelector("dd")!.textContent).toBe("#116");
  });
  it("Panel · FieldRow — 톤 · 좁게 class", () => {
    const { container } = render(
      <>
        <Panel tone="warning" padding="sm">
          주의
        </Panel>
        <FieldRow>
          <input aria-label="a" />
        </FieldRow>
      </>,
    );
    expect(container.querySelector(".lds-panel")!.className).toContain("lds-panel--warning lds-panel--sm");
    expect(container.querySelector(".lds-field-row input")).not.toBeNull();
  });
});

describe("글 다듬기", () => {
  it("richTokens — 주소(끝 문장 부호 뺌) · `코드` · 글", () => {
    expect(richTokens("보세요 https://a.com/x. 그리고 `npm test` 실행")).toEqual([
      { kind: "text", value: "보세요 " },
      { kind: "link", value: "https://a.com/x" },
      { kind: "text", value: ". 그리고 " },
      { kind: "code", value: "npm test" },
      { kind: "text", value: " 실행" },
    ]);
    expect(richTokens("`x` https://a.com", { links: false, code: false })).toEqual([{ kind: "text", value: "`x` https://a.com" }]);
  });
  it("sentences — 줄바꿈 · 문장 끝 뒤 빈칸", () => {
    expect(sentences("고쳤어요. 확인해 주세요!\n다음은 배포")).toEqual(["고쳤어요.", "확인해 주세요!", "다음은 배포"]);
  });
  it("RichText — 한 문장은 글 · bullets 여러 문장은 점 목록 · 링크는 새 창", () => {
    const { container } = render(<RichText text="첫째예요. 둘째 https://b.com 예요." bullets />);
    expect(container.querySelectorAll("ul > li")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "https://b.com" }).getAttribute("target")).toBe("_blank");
    cleanup();
    const one = render(<RichText text="`code` 하나" bullets />);
    expect(one.container.querySelector("ul")).toBeNull();
    expect(one.container.querySelector("code")!.textContent).toBe("code");
  });
});

describe("기존 부품 옵션", () => {
  it("DetailSection — sub 는 h3 · tone · id · actions", () => {
    const { container } = render(
      <DetailSection title="위험" level="sub" tone="warning" id="risk" actions={<button>고치기</button>}>
        본문
      </DetailSection>,
    );
    const sec = container.querySelector("section")!;
    expect(sec.id).toBe("risk");
    expect(sec.className).toContain("lds-subsection");
    expect(sec.className).toContain("lds-section--warning");
    expect(screen.getByRole("heading", { level: 3, name: "위험" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "고치기" })).toBeTruthy();
  });
  it("DetailFrame — back 링크 · head 자리", () => {
    render(
      <DetailFrame eyebrow="QA 상세" title="제목" back={{ href: "/qa", label: "QA 목록" }} head={<p>지금 할 일</p>}>
        <div />
      </DetailFrame>,
    );
    expect(screen.getByRole("link", { name: "QA 목록" }).getAttribute("href")).toBe("/qa");
    expect(screen.getByText("지금 할 일").closest("header")).not.toBeNull();
  });
  it("ListRow — href 없으면 링크 아님", () => {
    render(<ListRow title="시험 1" meta="통과" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("시험 1")).toBeTruthy();
  });
  it("Disclosure — inline 은 카드 아님", () => {
    const { container } = render(
      <Disclosure title="답 보기" variant="inline">
        답
      </Disclosure>,
    );
    expect(container.querySelector("section")!.className).toContain("lds-disclosure--inline");
    expect(container.querySelector("section")!.className).not.toContain("lds-card");
  });
  it("Button — loadingLabel 은 화면 읽기 이름 · 보이는 건 가운데 스피너 · aria-busy", () => {
    render(
      <Button loading loadingLabel="저장하는 중">
        저장
      </Button>,
    );
    const b = screen.getByRole("button", { name: "저장하는 중" });
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect(b.className).toContain("lds-btn--loading");
    expect(b.querySelector(".lds-btn__spinner")).not.toBeNull();
    expect(b.hasAttribute("loadingLabel")).toBe(false);
  });
  it("Dropdown — value · onChange 로 부르는 쪽이 값을 쥔다", () => {
    const onChange = vi.fn();
    render(<Dropdown id="d" label="종류" value="b" onChange={onChange} options={[{ value: "a", label: "에이" }, { value: "b", label: "비" }]} />);
    expect(screen.getByRole("button", { name: /비/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /비/ }));
    fireEvent.click(screen.getByRole("option", { name: /에이/ }));
    expect(onChange).toHaveBeenCalledWith("a");
    expect(screen.getByRole("button", { name: /비/ })).toBeTruthy();
  });
  it("Toast — persistent 면 저절로 안 닫히고 닫기 버튼 · tone class", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(
      <Toast open onClose={onClose} tone="danger" persistent>
        저장 못 했어요
      </Toast>,
    );
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText("저장 못 했어요").closest(".lds-toast")!.className).toContain("lds-toast--danger");
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(onClose).toHaveBeenCalled();
  });
  it("CopyButton — 클립보드가 막히면 「직접 복사해 주세요」 + onFail", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
    const onFail = vi.fn();
    render(<CopyButton text="x" onFail={onFail} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "복사" }));
    });
    expect(onFail).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "직접 복사해 주세요" })).toBeTruthy();
  });
  it("CodeBlock — 막히면 접힌 코드도 펼치고 글을 선택해 준다", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
    const code = Array.from({ length: 12 }, (_, i) => `l${i}`).join("\n");
    const { container } = render(<CodeBlock code={code} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "복사" }));
    });
    expect(container.querySelector("code")!.textContent!.split("\n")).toHaveLength(12);
    expect(window.getSelection()!.toString()).toContain("l11");
  });
  it("Skeleton — slot 은 카드 하나", () => {
    const { container } = render(<Skeleton shape="slot" rows={2} />);
    expect(container.querySelectorAll(".lds-skel__card")).toHaveLength(1);
    expect(container.querySelectorAll(".lds-skel__bar")).toHaveLength(2);
  });
  it("RadioCards — 줄을 누르면 고름 · 설명 · 메모 · radiogroup", () => {
    const onChange = vi.fn();
    render(
      <RadioCards
        name="target"
        label="대상"
        onChange={onChange}
        options={[
          { value: "admin", title: "어드민", description: "이 저장소", note: "기본" },
          { value: "desk", title: "데스크" },
        ]}
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "대상" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /데스크/ }));
    expect(onChange).toHaveBeenCalledWith("desk");
    expect((screen.getByRole("radio", { name: /데스크/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText("기본")).toBeTruthy();
  });
});

// 🆕 §14-12 데스크 M-177 — 오름 · 내림 글자
describe("오름 · 내림 글자", () => {
  it("tone up · down 은 따로 된 클래스(좋고 나쁨과 다른 뜻)", () => {
    const { container } = render(<><Text tone="up">+3%</Text><Text tone="down">-1%</Text></>);
    expect(container.querySelector(".lds-text--up")?.textContent).toBe("+3%");
    expect(container.querySelector(".lds-text--down")?.textContent).toBe("-1%");
  });
});

describe("이름-값 split", () => {
  it("layout=split 은 줄마다 이름 · 값", () => {
    const { container } = render(<DescriptionList layout="split" items={[{ label: "매매 수익", value: "1,000원" }, { label: "배당", value: "500원" }]} />);
    expect(container.querySelector(".lds-dl--split")).not.toBeNull();
    expect(container.querySelectorAll(".lds-dl__row")).toHaveLength(2);
  });
});

describe("ProgressBar 목표 띠 · 색 · 범례 (§14-14 · M-103)", () => {
  it("band 면 띠를 value · max 비율로 깔고 값 글에 목표를 보탠다 · 없으면 예전 그대로", () => {
    const { container, unmount } = render(<ProgressBar label="코어" note="12% / 목표 45~55%" value={12} max={100} band={{ from: 45, to: 55 }} tone="warning" />);
    const band = container.querySelector(".lds-progress__band") as HTMLElement;
    expect(band.style.left).toBe("45%");
    expect(band.style.width).toBe("10%");
    expect(container.querySelector(".lds-progress__fill--warning")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "코어" }).getAttribute("aria-valuetext")).toBe("12 · 목표 45~55");
    unmount();
    const plain = render(<ProgressBar label="분석 중" value={2} max={5} />);
    expect(plain.container.querySelector(".lds-progress__band")).toBeNull();
    expect(plain.container.querySelector(".lds-progress__track--band")).toBeNull();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBeNull();
  });

  it("띠는 0~max 밖으로 나가지 않고 from · to 순서가 바뀌어도 같은 띠", () => {
    const { container } = render(<ProgressBar label="위성" value={30} max={100} band={{ from: 120, to: 80 }} />);
    const band = container.querySelector(".lds-progress__band") as HTMLElement;
    expect(band.style.left).toBe("80%");
    expect(band.style.width).toBe("20%");
  });

  it("범례 — 기본 이름 「지금 · 목표 범위」 · 바꿀 수 있다", () => {
    const { unmount } = render(<ProgressLegend />);
    expect(screen.getByText("지금")).toBeTruthy();
    expect(screen.getByText("목표 범위")).toBeTruthy();
    unmount();
    render(<ProgressLegend now="지금 비중" />);
    expect(screen.getByText("지금 비중")).toBeTruthy();
  });
});

describe("Prose · ProseTable (§14-15 · M-106)", () => {
  it("감싸개 하나에 마크다운 요소를 그대로 담는다(요소마다 className 없음)", () => {
    const { container } = render(
      <Prose>
        <h3>소제목</h3>
        <p>본문</p>
        <ul><li>하나</li></ul>
      </Prose>,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass("lds-prose");
    expect(root.querySelector("h3")?.className).toBe("");
    expect(root.querySelector("li")?.textContent).toBe("하나");
  });
  it("ProseTable 은 칸 안 가로 스크롤 감싸개 안에 표를 둔다 · 화면 읽기에 이름 있는 스크롤 영역", () => {
    const { container } = render(
      <Prose>
        <ProseTable>
          <tbody><tr><td>칸</td></tr></tbody>
        </ProseTable>
      </Prose>,
    );
    const wrap = container.querySelector(".lds-prose__table");
    expect(wrap).not.toBeNull();
    expect(wrap?.querySelector("table")?.textContent).toBe("칸");
    expect(wrap).toHaveAttribute("tabindex", "0");
    expect(wrap).toHaveAttribute("role", "region");
  });
  it("ProseTable 은 react-markdown 이 넘기는 node 같은 다른 속성을 표에 흘리지 않는다", () => {
    const { container } = render(<ProseTable {...({ node: { type: "element" } } as object)}><tbody /></ProseTable>);
    expect(container.querySelector("table")?.getAttribute("node")).toBeNull();
  });
});
