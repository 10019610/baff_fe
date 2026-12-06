// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
import { describe, expect, it } from "vitest";

import { addDays, addMonths, daysInMonth, formatYmd, monthGrid, parseYmd, toYmd, todayYmd } from "./date";

describe("LDS 날짜 계산 (M-078)", () => {
  it("parseYmd — 모양 · 없는 날 거절 · 윤년", () => {
    expect(parseYmd("2026-12-02")).toEqual({ y: 2026, m: 12, d: 2 });
    expect(parseYmd("2026-2-1")).toBeNull();
    expect(parseYmd("2026-02-30")).toBeNull();
    expect(parseYmd("2028-02-29")).toEqual({ y: 2028, m: 2, d: 29 });
    expect(parseYmd("2026-13-01")).toBeNull();
    expect(parseYmd("")).toBeNull();
  });

  it("toYmd · daysInMonth", () => {
    expect(toYmd({ y: 2026, m: 3, d: 7 })).toBe("2026-03-07");
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
  });

  it("addDays · addMonths — 달 · 해 넘김 · 없는 날은 그 달 끝", () => {
    expect(addDays({ y: 2026, m: 12, d: 31 }, 1)).toEqual({ y: 2027, m: 1, d: 1 });
    expect(addDays({ y: 2026, m: 3, d: 1 }, -1)).toEqual({ y: 2026, m: 2, d: 28 });
    expect(addMonths({ y: 2026, m: 1, d: 31 }, 1)).toEqual({ y: 2026, m: 2, d: 28 });
    expect(addMonths({ y: 2026, m: 1, d: 15 }, -1)).toEqual({ y: 2025, m: 12, d: 15 });
  });

  it("monthGrid — 일요일 시작 · 앞 빈칸 · 7칸 주", () => {
    const g = monthGrid(2026, 12); // 2026-12-01 = 화요일
    expect(g[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g.flat().filter(Boolean)).toHaveLength(31);
    expect(g.at(-1)).toEqual([27, 28, 29, 30, 31, null, null]);
  });

  it("formatYmd — 「2026년 12월 2일 (수)」 · 틀린 값은 빈 글", () => {
    expect(formatYmd("2026-12-02")).toBe("2026년 12월 2일 (수)");
    expect(formatYmd("nope")).toBe("");
  });

  it("todayYmd — 그 기기 날짜 그대로", () => {
    expect(todayYmd(new Date(2026, 11, 2, 23, 59))).toEqual({ y: 2026, m: 12, d: 2 });
  });
});

describe("formatYmdShort (M-078)", () => {
  it("「26.12.02 (수)」 · 틀린 값은 빈 글", async () => {
    const { formatYmdShort } = await import("./date");
    expect(formatYmdShort("2026-12-02")).toBe("26.12.02 (수)");
    expect(formatYmdShort("x")).toBe("");
  });
});
