'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.18.0 · 어드민 main d5bc7e0 · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.14.0 — LDS 차트(M-078 · 위키 lds §14-8): 숫자 칸 · 막대 · 선 · 나눔 막대(원 그래프 대신) + 표로 보기. 막대 음수 · 고르기(1.14.0 §14-13).
// 🔴 복붙 이식 대상: 외부 묶음 import 금지(차트 묶음 없이 SVG 로 그린다) · 색은 lds.css 토큰(--lds-chart-*)만.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { Button } from './button'

const SERIES_MAX = 6
const BAR_MAX = 24
const BAR_RADIUS = 4
const TICKS = 4
const AXIS_LEFT = 48
const AXIS_BOTTOM = 28
const PAD_TOP = 12
const END_LABEL_W = 72
const END_LABEL_GAP = 14
const LABEL_MIN_SHARE = 0.12
const X_LABEL_MIN = 40
const MUTED_OPACITY = 0.35 // 고르지 않은 오름 · 내림 막대 — 색(방향)은 두고 옅게
/** 진한 바탕 계열(흰 글자) — 1 라즈베리 · 2 파랑 · 5 보라. 나머지(노랑 · 청록 · 주황)는 검은 글자 */
const DARK_SLOTS = new Set([1, 2, 5])

const seriesColor = (i: number) => `var(--lds-chart-${(i % SERIES_MAX) + 1})`

// ── 숫자 모양 ──
export function formatFull(n: number, unit = ''): string {
  return `${n.toLocaleString('ko-KR')}${unit}`
}

/** 눈금 · 큰 숫자용 — 1만 이상은 「만」, 1억 이상은 「억」 */
export function formatCompact(n: number, unit = ''): string {
  const abs = Math.abs(n)
  if (abs >= 1e8) return `${trim(n / 1e8)}억${unit}`
  if (abs >= 1e4) return `${trim(n / 1e4)}만${unit}`
  return formatFull(n, unit)
}
const trim = (v: number) => (Math.round(v * 10) / 10).toLocaleString('ko-KR')

/** 깔끔한 눈금 — 0 부터 max 를 덮는 1 · 2 · 5 × 10^k 간격 */
export function niceTicks(max: number, count = TICKS): number[] {
  if (max <= 0) return [0]
  const raw = max / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  const top = Math.ceil(max / step) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
}

/** 6칸이 넘으면 작은 것부터 「기타」로 묶는다(순서는 큰 것부터) */
export function foldParts(parts: { name: string; value: number }[], max = SERIES_MAX) {
  const sorted = [...parts].filter((p) => p.value > 0).sort((a, b) => b.value - a.value)
  if (sorted.length <= max) return sorted
  const head = sorted.slice(0, max - 1)
  const rest = sorted.slice(max - 1).reduce((sum, p) => sum + p.value, 0)
  return [...head, { name: '기타', value: rest }]
}

/** 🆕 §14-12 바닥 자동 — 0 이 아니라 값 범위를 덮는 깔끔한 눈금(자산 추이처럼 0 부터면 평평해 보이는 값) */
export function niceRange(min: number, max: number, count = TICKS): number[] {
  if (min === max) return niceRange(min - Math.abs(min || 1) * 0.05, max + Math.abs(max || 1) * 0.05, count)
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * mag).find((x) => x >= raw) ?? raw
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  return Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step)
}

// ── 폭 재기(틀 폭을 따라 그린다) ──
function useWidth<T extends HTMLElement>() {
  // 콜백 ref — 그림 자리가 새로 붙을 때마다 다시 잰다(「표로 보기」 → 「차트로 보기」 · 데스크 M-188)
  const [node, setNode] = useState<T | null>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!node) return
    const ro = new ResizeObserver(([entry]) => { if (entry) setWidth(Math.floor(entry.contentRect.width)) })
    ro.observe(node)
    return () => ro.disconnect()
  }, [node])
  return [setNode, width] as const
}

// ── 표로 보기 ──
function TableView({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="lds-table lds-chart__table">
      <caption className="lds-sr-only">{caption}</caption>
      <thead>
        <tr>
          {head.map((h, j) => (
            <th key={h} scope="col" className={j > 0 ? 'lds-num' : undefined}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j} className={j > 0 ? 'lds-num' : undefined}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ChartFrame({ title, children, table }: { title: string; children: ReactNode; table: ReactNode }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <figure className="lds-chart">
      <figcaption className="lds-chart__head">
        <span className="lds-chart__title">{title}</span>
        <Button variant="text" color="light" size="small" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
          {asTable ? '차트로 보기' : '표로 보기'}
        </Button>
      </figcaption>
      {asTable ? table : children}
    </figure>
  )
}

function Legend({ names }: { names: string[] }) {
  return (
    <ul className="lds-chart__legend">
      {names.map((n, i) => (
        <li key={n}>
          <span className="lds-chart__swatch" style={{ background: seriesColor(i) }} aria-hidden="true" />
          {n}
        </li>
      ))}
    </ul>
  )
}

function Tip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div className="lds-chart__tip" style={{ left: x, top: y }} role="status">
      {children}
    </div>
  )
}

function YGrid({ ticks, scale, width, unit }: { ticks: number[]; scale: (v: number) => number; width: number; unit: string }) {
  return (
    <g className="lds-chart__grid">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={AXIS_LEFT} x2={width} y1={scale(t)} y2={scale(t)} />
          <text x={AXIS_LEFT - 8} y={scale(t)} textAnchor="end" dominantBaseline="middle">
            {formatCompact(t, t === 0 ? '' : unit)}
          </text>
        </g>
      ))}
    </g>
  )
}

/** 위 끝만 둥근 막대 경로 — 바닥은 네모 */
/** 아래로 자라는 막대(음수) — 위는 평평 · 아래 모서리만 둥글게 */
function barPathDown(x: number, y: number, w: number, h: number): string {
  const r = Math.min(BAR_RADIUS, w / 2, h)
  return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`
}

function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(BAR_RADIUS, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

// ── 숫자 칸 ──
export function StatTile({
  label,
  value,
  unit = '',
  delta,
  period = '지난 기간',
  goodWhen = 'up',
}: {
  label: string
  /** 🆕 §14-12 글자면 이미 모양 낸 값 그대로(원 단위 전체 금액 등) · 숫자면 만 · 억으로 줄인다 */
  value: number | string
  unit?: string
  delta?: number
  period?: string
  goodWhen?: 'up' | 'down'
}) {
  const dir = delta === undefined || delta === 0 ? 'flat' : delta > 0 ? 'up' : 'down'
  const tone = dir === 'flat' ? 'flat' : dir === goodWhen ? 'good' : 'bad'
  const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : ''
  return (
    <div className="lds-stat">
      <p className="lds-stat__label">{label}</p>
      <p className="lds-stat__value">{typeof value === 'string' ? value : formatCompact(value, unit)}</p>
      {delta !== undefined ? (
        <p className={`lds-stat__delta lds-stat__delta--${tone}`}>
          <span aria-hidden="true">{arrow} </span>
          {period}보다 {dir === 'flat' ? '같아요' : `${Math.abs(delta)}% ${dir === 'up' ? '늘었어요' : '줄었어요'}`}
        </p>
      ) : null}
    </div>
  )
}

// ── 막대 ──
export type BarDatum = { label: string; value: number }

/** 한 계열 세로 막대. highlight 를 주면 그 막대만 주 색, 나머지 회색(강조). 🆕 §14-13 음수는 0 아래로 · tone="updown" · value + onSelect 로 고르기. */
export function BarChart({
  title,
  data,
  unit = '',
  highlight,
  height = 200,
  tone = 'series',
  value,
  onSelect,
}: {
  title: string
  data: BarDatum[]
  unit?: string
  highlight?: string
  height?: number
  /** 🆕 §14-13 막대 색 — series(기본 · 계열 1색) · updown(양수 오름 빨강 · 음수 내림 파랑) */
  tone?: 'series' | 'updown'
  /** 🆕 §14-13 고른 막대 label(화면이 쥔다) — 고르지 않은 막대는 옅게 */
  value?: string
  /** 🆕 §14-13 있으면 막대가 단추 — 누르면 그 label */
  onSelect?: (label: string) => void
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const values = data.map((d) => d.value)
  const low = Math.min(0, ...values)
  const ticks = low < 0 ? niceRange(low, Math.max(0, ...values)) : niceTicks(Math.max(0, ...values))
  const bottom = ticks[0] ?? 0
  const top = ticks[ticks.length - 1] || 1
  const plotH = height - AXIS_BOTTOM - PAD_TOP
  const scale = (v: number) => PAD_TOP + plotH - ((v - bottom) / (top - bottom || 1)) * plotH
  const zero = scale(0)
  const band = data.length ? (width - AXIS_LEFT) / data.length : 0
  const barW = Math.min(BAR_MAX, band * 0.6)
  const every = Math.max(1, Math.ceil(X_LABEL_MIN / Math.max(band, 1)))
  const focus = value ?? highlight
  const labelAt = focus !== undefined ? data.findIndex((d) => d.label === focus) : data.length - 1
  const fillOf = (v: number, muted: boolean) => {
    if (tone === 'updown') return v < 0 ? 'var(--lds-price-down)' : 'var(--lds-price-up)'
    return muted ? 'var(--lds-chart-muted)' : seriesColor(0)
  }
  const table = <TableView caption={title} head={['항목', `값${unit ? `(${unit})` : ''}`]} rows={data.map((d) => [d.label, formatFull(d.value)])} />
  return (
    <ChartFrame title={title} table={table}>
      <div ref={ref} className="lds-chart__plot" onPointerLeave={() => setActive(null)}>
        {width > 0 ? (
          <svg width={width} height={height} role="img" aria-label={`${title} 막대 차트 · 항목 ${data.length}개`}>
            <YGrid ticks={ticks} scale={scale} width={width} unit={unit} />
            {data.map((d, i) => {
              const x = AXIS_LEFT + band * i + (band - barW) / 2
              const muted = focus !== undefined && d.label !== focus
              const pick = onSelect ? () => onSelect(d.label) : undefined
              const button = onSelect
                ? {
                    role: 'button',
                    tabIndex: 0,
                    'aria-pressed': d.label === value,
                    'aria-label': `${d.label} ${formatFull(d.value, unit)}`,
                    className: 'lds-chart__pick',
                    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
                      if (e.key !== 'Enter' && e.key !== ' ') return
                      e.preventDefault()
                      onSelect(d.label)
                    },
                  }
                : {}
              return (
                <g key={d.label} {...button} onPointerEnter={() => setActive(i)} onClick={() => {
                    setActive(i)
                    pick?.()
                  }}>
                  <rect className="lds-chart__hit" x={AXIS_LEFT + band * i} y={PAD_TOP} width={band} height={plotH} />
                  {d.value !== 0 ? (
                    <path
                      className="lds-chart__bar"
                      d={d.value > 0 ? barPath(x, scale(d.value), barW, zero - scale(d.value)) : barPathDown(x, zero, barW, scale(d.value) - zero)}
                      fill={fillOf(d.value, muted)}
                      opacity={muted && tone === 'updown' ? MUTED_OPACITY : undefined}
                    />
                  ) : null}
                  {i % every === 0 ? (
                    <text className="lds-chart__x" x={x + barW / 2} y={height - 8} textAnchor="middle">
                      {d.label}
                    </text>
                  ) : null}
                  {i === labelAt ? (
                    <text className="lds-chart__value" x={x + barW / 2} y={(d.value < 0 ? zero : scale(d.value)) - 6} textAnchor="middle">
                      {formatCompact(d.value, unit)}
                    </text>
                  ) : null}
                </g>
              )
            })}
          </svg>
        ) : null}
        {active !== null && data[active] ? (
          <Tip x={AXIS_LEFT + band * active + band / 2} y={Math.min(scale(data[active].value), zero)}>
            <strong>{data[active].label}</strong> {formatFull(data[active].value, unit)}
          </Tip>
        ) : null}
      </div>
    </ChartFrame>
  )
}

// ── 선 ──
export type LineSeries = { name: string; values: (number | null)[] }

/**
 * 계열 1 ~ 6 · 축 하나. 4개 이하면 선 끝에 이름(겹치면 범례만). 올리면 세로 줄 + 그 칸 값 전부.
 * 🆕 §14-12 baseline="auto" = 바닥을 값 범위에 맞춘다 · gaps="dashed" = 빈 칸(null) 앞뒤를 점선으로 잇는다(기본은 끊는다).
 */
export function LineChart({
  title,
  x,
  series,
  unit = '',
  height = 220,
  baseline = 'zero',
  gaps = 'break',
  refLine,
}: {
  title: string
  x: string[]
  series: LineSeries[]
  unit?: string
  height?: number
  baseline?: 'zero' | 'auto'
  gaps?: 'break' | 'dashed'
  /** 🆕 §14-12 기준선 — 회색 점선 + 이름(내 평단 등) · 축 범위에 넣고 표로 보기에 한 줄 */
  refLine?: { value: number; label: string }
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const shown = series.slice(0, SERIES_MAX)
  const all = [...shown.flatMap((s) => s.values.filter((v): v is number => v !== null)), ...(refLine ? [refLine.value] : [])]
  const ticks = baseline === 'auto' && all.length > 0 ? niceRange(Math.min(...all), Math.max(...all)) : niceTicks(Math.max(0, ...all))
  const bottom = ticks[0] ?? 0
  const top = ticks[ticks.length - 1] || 1
  const plotH = height - AXIS_BOTTOM - PAD_TOP
  const scale = (v: number) => PAD_TOP + plotH - ((v - bottom) / (top - bottom || 1)) * plotH
  const lastY = shown.map((s) => scale(s.values[s.values.length - 1] ?? 0)).sort((a, b) => a - b)
  const endLabels = shown.length >= 2 && shown.length <= 4 && lastY.every((y, i) => i === 0 || y - (lastY[i - 1] ?? 0) >= END_LABEL_GAP)
  const right = width - (endLabels ? END_LABEL_W : 8)
  const step = x.length > 1 ? (right - AXIS_LEFT) / (x.length - 1) : 0
  const px = (i: number) => AXIS_LEFT + step * i
  const every = Math.max(1, Math.ceil(X_LABEL_MIN / Math.max(step, 1)))
  const onMove = (clientX: number, box: DOMRect) => {
    const i = Math.round((clientX - box.left - AXIS_LEFT) / Math.max(step, 1))
    setActive(Math.min(x.length - 1, Math.max(0, i)))
  }
  const rows = x.map((label, i) => [label, ...shown.map((s) => (s.values[i] === null ? '-' : formatFull(s.values[i] as number)))])
  const refRow = refLine ? [[refLine.label, ...shown.map(() => formatFull(refLine.value))]] : []
  const table = <TableView caption={title} head={['', ...shown.map((s) => s.name)]} rows={[...rows, ...refRow]} />
  return (
    <ChartFrame title={title} table={table}>
      {shown.length > 1 ? <Legend names={shown.map((s) => s.name)} /> : null}
      <div ref={ref} className="lds-chart__plot" onPointerLeave={() => setActive(null)} onPointerMove={(e) => onMove(e.clientX, e.currentTarget.getBoundingClientRect())}>
        {width > 0 ? (
          <svg width={width} height={height} role="img" aria-label={`${title} 선 차트 · ${shown.map((s) => s.name).join(' · ')}`}>
            <YGrid ticks={ticks} scale={scale} width={right} unit={unit} />
            {x.map((label, i) =>
              i % every === 0 ? (
                <text key={label} className="lds-chart__x" x={px(i)} y={height - 8} textAnchor="middle">
                  {label}
                </text>
              ) : null,
            )}
            {refLine ? (
              <g className="lds-chart__ref">
                <line x1={AXIS_LEFT} x2={right} y1={scale(refLine.value)} y2={scale(refLine.value)} />
                <text x={AXIS_LEFT + 4} y={scale(refLine.value) - 6}>
                  {`${refLine.label} ${formatFull(refLine.value, unit)}`}
                </text>
              </g>
            ) : null}
            {active !== null ? <line className="lds-chart__cross" x1={px(active)} x2={px(active)} y1={PAD_TOP} y2={PAD_TOP + plotH} /> : null}
            {shown.map((s, si) => (
              <LinePath key={s.name} s={s} color={seriesColor(si)} px={px} scale={scale} active={active} endLabel={endLabels} dashedGaps={gaps === 'dashed'} />
            ))}
          </svg>
        ) : null}
        {active !== null ? (
          <Tip x={px(active)} y={PAD_TOP}>
            <strong>{x[active]}</strong>
            {shown.map((s, si) => (
              <span key={s.name} className="lds-chart__tip-row">
                <span className="lds-chart__swatch" style={{ background: seriesColor(si) }} aria-hidden="true" />
                {s.name} {s.values[active] === null ? '-' : formatFull(s.values[active] as number, unit)}
              </span>
            ))}
          </Tip>
        ) : null}
      </div>
    </ChartFrame>
  )
}

/** 빈 칸을 건너 이은 점선 — 앞 값 있는 칸 → 다음 값 있는 칸 */
function gapLines(values: (number | null)[]): [number, number][] {
  const filled = values.flatMap((v, i) => (v === null ? [] : [i]))
  return filled.flatMap((i, k) => { const prev = filled[k - 1]; return k > 0 && prev !== undefined && i - prev > 1 ? [[prev, i] as [number, number]] : [] })
}

function LinePath({
  s,
  color,
  px,
  scale,
  active,
  endLabel,
  dashedGaps,
}: {
  s: LineSeries
  color: string
  px: (i: number) => number
  scale: (v: number) => number
  active: number | null
  endLabel: boolean
  dashedGaps: boolean
}) {
  const d = s.values
    .map((v, i) => (v === null ? null : `${px(i)},${scale(v)}`))
    .reduce<string>((acc, pt, i, arr) => (pt === null ? acc : `${acc}${i === 0 || arr[i - 1] === null ? 'M' : 'L'}${pt}`), '')
  const last = s.values.length - 1
  const lastV = s.values[last]
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {dashedGaps
        ? gapLines(s.values).map(([a, b]) => (
            <line key={`${a}-${b}`} className="lds-chart__gap" x1={px(a)} y1={scale(s.values[a] as number)} x2={px(b)} y2={scale(s.values[b] as number)} stroke={color} />
          ))
        : null}
      {lastV !== null && lastV !== undefined ? <circle className="lds-chart__dot" cx={px(last)} cy={scale(lastV)} r={4} fill={color} /> : null}
      {active !== null && s.values[active] !== null ? <circle className="lds-chart__dot" cx={px(active)} cy={scale(s.values[active] as number)} r={4} fill={color} /> : null}
      {endLabel && lastV !== null && lastV !== undefined ? (
        <text className="lds-chart__end" x={px(last) + 10} y={scale(lastV)} dominantBaseline="middle">
          {s.name}
        </text>
      ) : null}
    </g>
  )
}

// ── 나눔 막대(원 그래프 대신) ──
/** 한 덩어리를 가로 막대 하나로 나눈다. 칸에 몫(%) · 아래 범례(이름 · 값). 6칸 넘으면 「기타」. */
export function SegmentedBar({ title, parts, unit = '' }: { title: string; parts: { name: string; value: number }[]; unit?: string }) {
  const folded = foldParts(parts)
  const total = folded.reduce((s, p) => s + p.value, 0)
  const id = useId()
  const share = (v: number) => (total ? v / total : 0)
  const pct = (v: number) => `${Math.round(share(v) * 100)}%`
  const table = <TableView caption={title} head={['이름', `값${unit ? `(${unit})` : ''}`, '몫']} rows={folded.map((p) => [p.name, formatFull(p.value), pct(p.value)])} />
  return (
    <ChartFrame title={title} table={table}>
      <div className="lds-seg" role="img" aria-labelledby={id}>
        <span id={id} className="lds-sr-only">
          {title}: {folded.map((p) => `${p.name} ${pct(p.value)}`).join(', ')}
        </span>
        {folded.map((p, i) => (
          <span
            key={p.name}
            className={`lds-seg__part ${DARK_SLOTS.has(i + 1) ? 'lds-seg__part--light-text' : ''}`}
            style={{ flexGrow: p.value, background: seriesColor(i) }}
            title={`${p.name} ${formatFull(p.value, unit)} · ${pct(p.value)}`}
          >
            {share(p.value) >= LABEL_MIN_SHARE ? pct(p.value) : null}
          </span>
        ))}
      </div>
      <ul className="lds-chart__legend lds-chart__legend--rows">
        {folded.map((p, i) => (
          <li key={p.name}>
            <span className="lds-chart__swatch" style={{ background: seriesColor(i) }} aria-hidden="true" />
            <span className="lds-chart__legend-name">{p.name}</span>
            <span className="lds-num">{formatFull(p.value, unit)}</span>
          </li>
        ))}
      </ul>
    </ChartFrame>
  )
}

// ── 면적 지도(🆕 §14-12 · 데스크 M-177) ──
export type TreemapTone = 'up' | 'down' | 'flat' | 'unknown'
export type TreemapTile = {
  id: string
  /** 판 좌표(width × height 안) — 칸 나누기 계산은 쓰는 화면 몫 */
  x: number
  y: number
  w: number
  h: number
  /** 칸 색 — 등락 방향 + 진하기(0 ~ 3 · 2 부터 흰 글자) */
  tone: TreemapTone
  step?: 0 | 1 | 2 | 3
  /** 글자 크기 — none 이면 글자 없이 색만 */
  size: 'large' | 'medium' | 'small' | 'none'
  name: string
  /** 칸 안 큰 값 · 작은 칸(small)은 이것만 */
  value: string
  /** large 칸 셋째 줄 */
  minor?: string
  /** 화면 읽기 · 판 아래 한 줄 · 표 */
  detail: string[]
}

const TREEMAP_TIP_FLIP = 0.2
const TREEMAP_TIP_MIN = 0.18
const TREEMAP_TIP_MAX = 0.82
const pct100 = (v: number) => `${v * 100}%`

function TreemapTip({ tile, width, height }: { tile: TreemapTile; width: number; height: number }) {
  const below = tile.y / height < TREEMAP_TIP_FLIP
  const left = Math.min(TREEMAP_TIP_MAX, Math.max(TREEMAP_TIP_MIN, (tile.x + tile.w / 2) / width))
  const top = (below ? tile.y + tile.h : tile.y) / height
  return (
    <div role="tooltip" className={`lds-treemap__tip lds-treemap__tip--${below ? 'below' : 'above'}`} style={{ left: pct100(left), top: pct100(top) }}>
      <strong>{tile.name}</strong>
      {tile.detail.slice(1).map((line) => (
        <span key={line}>{line}</span>
      ))}
    </div>
  )
}

/**
 * 면적 지도 — 칸 크기 = 값 · 칸 색 = 등락(한국식). 마우스를 올리면 말풍선(진짜 마우스만 — 폰은 누를 때 가짜 올림이 따라온다) ·
 * 누르면 판 아래 한 줄(다시 누르면 닫힘) · 표로 보기. 칸이 없으면 empty 글.
 */
export function Treemap({ title, tiles, width, height, empty = '그릴 칸이 없어요' }: { title: string; tiles: TreemapTile[]; width: number; height: number; empty?: string }) {
  const [hover, setHover] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const touched = useRef(false)
  const hovered = tiles.find((t) => t.id === hover)
  const pickedTile = tiles.find((t) => t.id === picked)
  const table = <TableView caption={title} head={['이름', '값', '더 보기']} rows={tiles.map((t) => [t.name, t.value, t.detail.slice(1).join(' · ')])} />
  return (
    <ChartFrame title={title} table={table}>
      {tiles.length === 0 ? (
        <p className="lds-treemap__empty">{empty}</p>
      ) : (
        <div className="lds-treemap" style={{ aspectRatio: `${width} / ${height}` }}>
          {tiles.map((t) => (
            <button
              type="button"
              key={t.id}
              className="lds-treemap__cell"
              aria-label={t.detail.join(' · ')}
              aria-pressed={picked === t.id}
              style={{ left: pct100(t.x / width), top: pct100(t.y / height), width: pct100(t.w / width), height: pct100(t.h / height) }}
              onTouchStart={() => (touched.current = true)}
              onMouseEnter={() => (touched.current ? undefined : setHover(t.id))}
              onMouseLeave={() => setHover((h) => (h === t.id ? null : h))}
              onClick={() => setPicked((p) => (p === t.id ? null : t.id))}
            >
              <span className={`lds-treemap__tile lds-treemap__tile--${t.tone}${t.tone === 'up' || t.tone === 'down' ? ` lds-treemap__tile--step${t.step ?? 0}` : ''}`}>
                {t.size === 'none' ? null : t.size === 'small' ? (
                  <span className="lds-treemap__minor">{t.value}</span>
                ) : (
                  <>
                    <span className={`lds-treemap__name lds-treemap__name--${t.size}`}>{t.name}</span>
                    <span className="lds-treemap__value">{t.value}</span>
                    {t.size === 'large' && t.minor ? <span className="lds-treemap__minor">{t.minor}</span> : null}
                  </>
                )}
              </span>
            </button>
          ))}
          {hovered ? <TreemapTip tile={hovered} width={width} height={height} /> : null}
        </div>
      )}
      {pickedTile ? (
        <p className="lds-treemap__info" data-testid="treemap-info">
          {pickedTile.detail.join(' · ')}
        </p>
      ) : null}
    </ChartFrame>
  )
}
