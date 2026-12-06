// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// M-111 metrics 묶음 화면용 LDS 부품 · 옵션 — 위키 lds §13-8. 마지막에 클과장이 본 파일들로 합친다.
// 지표 화면(프로젝트 대시보드 · 앱 주요활동 · 인슈어런스 집계 · 광고전략)이 쓰는 배치 틀 · 계열 색 고정 · 작은 추이 막대 · 둘 나눔 틀.
// 🔴 복붙 이식 대상: 외부 묶음 import 금지 · 색은 lds.css 시맨틱 토큰만(계열 색은 --lds-chart-* 를 다시 짝지을 뿐) · 서버 컴포넌트로도 쓴다(상태 없음).
import type { CSSProperties, ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { PageHead } from './patterns'
import { SegmentedBar } from './charts'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

const SLOT_MAX = 6
const MIN_SPARK = 6 // 0 인 날도 보이는 막대 높이(%)
// 🔴 charts.tsx 는 'use client' 라 그 안의 함수(foldParts · formatFull)를 서버 화면에서 부르면 깨진다 — 같은 규칙을 여기 둔다.
const fullNumber = (n: number, unit = '') => `${n.toLocaleString('ko-KR')}${unit}`
/** SegmentedBar 와 같은 줄 세우기(0 빼고 큰 것부터 · 6칸 넘으면 끝을 「기타」) — 칸 순서에 색 번호를 맞추려고 */
function foldOrder(parts: { name: string; value: number }[]): string[] {
  const sorted = [...parts].filter((p) => p.value > 0).sort((a, b) => b.value - a.value)
  if (sorted.length <= SLOT_MAX) return sorted.map((p) => p.name)
  return [...sorted.slice(0, SLOT_MAX - 1).map((p) => p.name), '기타']
}
const clampSlot = (slot: number) => Math.min(SLOT_MAX, Math.max(1, Math.round(slot)))

// ── 화면 몸통 ──
/** 지표 화면 뼈대 — 머리(제목 · 설명 · 오른쪽 작업) 다음 부품을 목록 폭 안에 세로로 쌓는다. 바깥 여백 · 바탕은 AppShell 이 낸다. */
export function PageColumn({ title, description, actions, children }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="lds-list">
      <PageHead title={title} description={description} actions={actions} />
      {children}
    </div>
  )
}

/** 세로 쌓기 — 부품 사이 간격만 정한다. tight = 카드 안 · normal = 화면 안 묶음 사이 */
export function VStack({ gap = 'normal', children }: { gap?: 'tight' | 'normal'; children: ReactNode }) {
  return <div className={cn('lds-vstack', gap === 'tight' && 'lds-vstack--tight')}>{children}</div>
}

/** 칸 나눔 — 폰은 한 줄에 하나, 넓은 화면은 columns 칸. 카드 · 숫자 칸 · 차트를 나란히 둘 때. */
export function ColumnGrid({ columns = 2, children }: { columns?: 2 | 3 | 4; children: ReactNode }) {
  return <div className={cn('lds-colgrid', `lds-colgrid--${columns}`)}>{children}</div>
}

/** 한 줄 도구 줄 — 왼쪽 제목 · 오른쪽 거르기(between) 또는 오른쪽 맞춤(end). 좁으면 접혀 다음 줄로. */
export function Toolbar({ align = 'between', children }: { align?: 'between' | 'end' | 'start'; children: ReactNode }) {
  return <div className={cn('lds-toolbar', `lds-toolbar--${align}`)}>{children}</div>
}

/** 제목 없는 카드 — 차트 · 표처럼 스스로 제목을 가진 부품을 담는다(제목이 있으면 DetailSection). */
export function PlainCard({ children }: { children: ReactNode }) {
  return (
    <section className="lds-card lds-section">
      <div className="lds-section__body">{children}</div>
    </section>
  )
}

/** 둘 나눔 — 왼쪽 고르기 칸(넓은 화면에서 고정 폭 · 위에 붙어 있음) + 오른쪽 본문. 폰은 위아래로 쌓는다. */
export function SplitView({ aside, asideLabel, children }: { aside: ReactNode; asideLabel: string; children: ReactNode }) {
  return (
    <div className="lds-split">
      <aside className="lds-split__aside" aria-label={asideLabel}>
        {aside}
      </aside>
      <div className="lds-split__main">{children}</div>
    </div>
  )
}

/** 줄 목록 — ListRow 들을 목록(ul · li)으로 묶는다. 카드 · 섹션 안에서도 점 · 들여쓰기 없이 줄만(섹션 글 목록 모양을 덮는다). */
export function RowList({ label, children }: { label?: string; children: ReactNode[] }) {
  return (
    <ul className="lds-list__body lds-rowlist" aria-label={label}>
      {children.map((row, i) => (
        <li key={i}>{row}</li>
      ))}
    </ul>
  )
}

// ── 계열 색 고정 ──
/**
 * 계열 색 짝짓기 — 안에 든 차트의 k 번째 계열이 slots[k-1] 번 계열 색(1 ~ 6)을 쓰게 한다(나눔 막대 칸 글자 색도 따라간다).
 * 계열을 숨기거나 값 순서로 다시 줄 세워도 「같은 앱은 같은 색」(위키 lds §14-8)을 지킨다. 🔴 겹쳐 쓰지 않는다(바깥 짝이 안쪽 번호를 바꾼다).
 */
export function SeriesSlots({ slots, children }: { slots: number[]; children: ReactNode }) {
  const style: Record<string, string> = {}
  slots.slice(0, SLOT_MAX).forEach((slot, i) => {
    const s = clampSlot(slot)
    style[`--lds-chart-${i + 1}`] = `var(--lds-series-${s})`
    style[`--lds-series-fg-at-${i + 1}`] = `var(--lds-series-fg-${s})`
  })
  return (
    <div className="lds-series-slots">
      <div className="lds-series-slots__map" style={style as CSSProperties} data-testid="series-slots">
        {children}
      </div>
    </div>
  )
}

/** 계열 이름표 — 계열 색 네모 + 이름. 표 머리 · 이름-값 줄 · 카드 제목에 같은 색 표시. */
export function SeriesLabel({ slot, children }: { slot: number; children: ReactNode }) {
  return (
    <span className="lds-series-label">
      <span className="lds-chart__swatch" style={{ background: `var(--lds-chart-${clampSlot(slot)})` }} aria-hidden="true" />
      {children}
    </span>
  )
}

export type SeriesToggleItem = { id: string; label: string; slot: number }

/** 계열 켜고 끄기 — 범례 겸 단추. 켠 계열은 제 색 네모 · 끈 계열은 회색 네모 + 흐린 글자(aria-pressed). 🔴 함수를 넘기므로 클라이언트 화면에서만. */
export function SeriesToggle({ label, items, hidden, onToggle }: { label: string; items: SeriesToggleItem[]; hidden: string[]; onToggle: (id: string) => void }) {
  return (
    <div role="group" aria-label={label} className="lds-series-toggle">
      {items.map((it) => {
        const on = !hidden.includes(it.id)
        return (
          <button key={it.id} type="button" className="lds-series-toggle__item" aria-pressed={on} onClick={() => onToggle(it.id)}>
            <span className="lds-chart__swatch" style={{ background: on ? `var(--lds-chart-${clampSlot(it.slot)})` : 'var(--lds-chart-muted)' }} aria-hidden="true" />
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

export type SlottedPart = { name: string; value: number; slot: number }

/** 나눔 막대 + 계열 색 고정 — 값 순서로 줄 세워도 칸마다 제 계열 색(앱 · 광고 형식)을 쓴다. 「기타」로 묶이면 남는 색. */
export function SlottedSegmentedBar({ title, parts, unit = '' }: { title: string; parts: SlottedPart[]; unit?: string }) {
  const order = foldOrder(parts)
  const used = new Set(parts.map((p) => clampSlot(p.slot)))
  const spare = Array.from({ length: SLOT_MAX }, (_, i) => i + 1).find((s) => !used.has(s)) ?? SLOT_MAX
  const slots = order.map((name) => parts.find((p) => p.name === name)?.slot ?? spare)
  return (
    <SeriesSlots slots={slots}>
      <SegmentedBar title={title} unit={unit} parts={parts.map(({ name, value }) => ({ name, value }))} />
    </SeriesSlots>
  )
}

// ── 작은 추이 막대 ──
export type SparkDatum = { label: string; value: number }

/** 표 칸 안 작은 막대 줄 — 날마다 막대 하나(높이 = 값) · 눈금 없음. 정확한 값은 막대에 올리면(title). label 을 주면 화면 읽기가 값들을 읽고, 없으면 꾸밈(숨김). */
export function Sparkbars({ data, unit = '', label }: { data: SparkDatum[]; unit?: string; label?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const a11y = label ? { role: 'img', 'aria-label': `${label} · ${data.map((d) => fullNumber(d.value, unit)).join(', ')}` } : { 'aria-hidden': true }
  return (
    <span className="lds-sparkbars" {...a11y}>
      {data.map((d) => (
        <span key={d.label} className="lds-sparkbars__bar" title={`${d.label} · ${fullNumber(d.value, unit)}`} style={{ height: `${Math.max(MIN_SPARK, (d.value / max) * 100)}%` }} />
      ))}
    </span>
  )
}
