// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// LDS 날짜 계산(1.2.0 · M-078 · 위키 lds §14-4) — 달력 부품이 쓰는 순수 함수. 값 모양은 'YYYY-MM-DD'(시간대 없이 그 날짜 그대로).
// 🔴 복붙 이식 대상: 외부 의존 없음.

export type Ymd = { y: number; m: number; d: number } // m = 1 ~ 12

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const
const DAYS_IN_WEEK = 7

export { WEEKDAYS }

const pad = (n: number) => String(n).padStart(2, '0')

/** 'YYYY-MM-DD' → 날짜. 모양이 틀리거나 없는 날(2월 30일)이면 null. */
export function parseYmd(s: string): Ymd | null {
  const m = YMD.exec(s)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null
  return { y, m: mo, d }
}

export function toYmd({ y, m, d }: Ymd): string {
  return `${y}-${pad(m)}-${pad(d)}`
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate()
}

/** 0 = 일요일 */
export function weekdayOf({ y, m, d }: Ymd): number {
  return new Date(y, m - 1, d).getDay()
}

/** 날짜 더하기(달 · 해를 넘어감). */
export function addDays(v: Ymd, n: number): Ymd {
  const t = new Date(v.y, v.m - 1, v.d + n)
  return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }
}

/** 달 옮기기 — 그 달에 없는 날(31일 → 2월)은 그 달 마지막 날로. */
export function addMonths(v: Ymd, n: number): Ymd {
  const first = new Date(v.y, v.m - 1 + n, 1)
  const y = first.getFullYear()
  const m = first.getMonth() + 1
  return { y, m, d: Math.min(v.d, daysInMonth(y, m)) }
}

/** 달력 칸 — 일요일 시작 주 단위 · 앞 빈칸은 null · 마지막 주도 7칸을 채운다. */
export function monthGrid(y: number, m: number): (number | null)[][] {
  const lead = weekdayOf({ y, m, d: 1 })
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth(y, m) }, (_, i) => i + 1)]
  while (cells.length % DAYS_IN_WEEK) cells.push(null)
  return Array.from({ length: cells.length / DAYS_IN_WEEK }, (_, w) => cells.slice(w * DAYS_IN_WEEK, (w + 1) * DAYS_IN_WEEK))
}

/** 칸에 보이는 날짜 — 「2026년 12월 2일 (수)」 · 기기 언어와 상관없이 같은 모양. */
export function formatYmd(s: string): string {
  const v = parseYmd(s)
  if (!v) return ''
  return `${v.y}년 ${v.m}월 ${v.d}일 (${WEEKDAYS[weekdayOf(v)]})`
}

/** 좁은 칸에 보이는 날짜 — 「26.12.02 (수)」(위키 lds §14-4). */
export function formatYmdShort(s: string): string {
  const v = parseYmd(s)
  if (!v) return ''
  return `${String(v.y).slice(-2)}.${pad(v.m)}.${pad(v.d)} (${WEEKDAYS[weekdayOf(v)]})`
}

export function todayYmd(now: Date = new Date()): Ymd {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() }
}
