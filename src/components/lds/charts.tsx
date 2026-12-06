'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.15.0 — LDS 차트(M-078 · 위키 lds §14-8): 숫자 칸 · 막대 · 선 · 나눔 막대(원 그래프 대신) + 표로 보기. 막대 음수 · 고르기(1.14.0 §14-13) · 기간 막대 · 묶음 · 쌓은 · 가로 막대 · 세로 표시선 · 점선 계열(1.15.0 §13-9).
// 🔴 복붙 이식 대상: 외부 묶음 import 금지(차트 묶음 없이 SVG 로 그린다) · 색은 lds.css 토큰(--lds-chart-*)만.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { Button } from './button'
import { parseYmd, todayYmd, toYmd } from './date'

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

function Legend({ names, dashed = [] }: { names: string[]; dashed?: boolean[] }) {
  return (
    <ul className="lds-chart__legend">
      {names.map((n, i) => (
        <li key={n}>
          <span
            className={dashed[i] ? 'lds-chart__swatch lds-chart__swatch--dashed' : 'lds-chart__swatch'}
            style={dashed[i] ? { borderColor: seriesColor(i) } : { background: seriesColor(i) }}
            aria-hidden="true"
          />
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

/** 🆕 §13-9 세로 표시선 — x 이름(at)이 같은 칸에 회색 점선 + 위 작은 이름(배포일 등) */
export type ChartMarker = { at: string; label: string }

function Markers({ markers, xOf, top, bottom }: { markers: ChartMarker[]; xOf: (at: string) => number | null; top: number; bottom: number }) {
  return (
    <g className="lds-chart__marker">
      {markers.map((m) => {
        const x = xOf(m.at)
        if (x === null) return null
        return (
          <g key={`${m.at}-${m.label}`}>
            <line x1={x} x2={x} y1={top} y2={bottom} />
            <text x={x + 4} y={top + 10}>
              {m.label}
            </text>
          </g>
        )
      })}
    </g>
  )
}

/** 표로 보기 「표시」 열 — 그 칸 표시 이름들 */
const markerText = (markers: ChartMarker[] | undefined, at: string) => (markers ?? []).filter((m) => m.at === at).map((m) => m.label).join(' · ')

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
  markers,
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
  /** 🆕 §13-9 세로 표시선 — at = 막대 label */
  markers?: ChartMarker[] | undefined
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
  const marked = markers && markers.length > 0
  const head = ['항목', `값${unit ? `(${unit})` : ''}`, ...(marked ? ['표시'] : [])]
  const table = <TableView caption={title} head={head} rows={data.map((d) => [d.label, formatFull(d.value), ...(marked ? [markerText(markers, d.label)] : [])])} />
  const barX = (at: string) => {
    const i = data.findIndex((d) => d.label === at)
    return i < 0 ? null : AXIS_LEFT + band * i + band / 2
  }
  return (
    <ChartFrame title={title} table={table}>
      <div ref={ref} className="lds-chart__plot" onPointerLeave={() => setActive(null)}>
        {width > 0 ? (
          <svg width={width} height={height} role="img" aria-label={`${title} 막대 차트 · 항목 ${data.length}개`}>
            <YGrid ticks={ticks} scale={scale} width={width} unit={unit} />
            {marked ? <Markers markers={markers} xOf={barX} top={PAD_TOP} bottom={PAD_TOP + plotH} /> : null}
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
/** 🆕 §13-9 dashed = 그 선만 점선(추정치 · 목표) */
export type LineSeries = { name: string; values: (number | null)[]; dashed?: boolean | undefined }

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
  markers,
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
  /** 🆕 §13-9 세로 표시선 — at = x 이름(배포일 등) */
  markers?: ChartMarker[] | undefined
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
  const marked = markers && markers.length > 0
  const rows = x.map((label, i) => [label, ...shown.map((s) => (s.values[i] === null ? '-' : formatFull(s.values[i] as number))), ...(marked ? [markerText(markers, label)] : [])])
  const refRow = refLine ? [[refLine.label, ...shown.map(() => formatFull(refLine.value)), ...(marked ? [''] : [])]] : []
  const table = <TableView caption={title} head={['', ...shown.map((s) => s.name), ...(marked ? ['표시'] : [])]} rows={[...rows, ...refRow]} />
  const lineX = (at: string) => {
    const i = x.indexOf(at)
    return i < 0 ? null : px(i)
  }
  return (
    <ChartFrame title={title} table={table}>
      {shown.length > 1 ? <Legend names={shown.map((s) => s.name)} dashed={shown.map((s) => s.dashed === true)} /> : null}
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
            {marked ? <Markers markers={markers} xOf={lineX} top={PAD_TOP} bottom={PAD_TOP + plotH} /> : null}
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
      <path d={d} className={s.dashed ? 'lds-chart__line--dashed' : undefined} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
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

// ── 묶음 · 쌓은 막대(🆕 §13-9) ──
export type GroupedBarDatum = { label: string; values: number[] }

const GROUP_FILL = 0.8
const GROUP_GAP = 2

/** 항목마다 계열 2 ~ 6 개 — grouped(나란히 · 기본) · stacked(쌓기 · 음수는 0 으로 봄). 늘 범례 · 올리면 그 항목 값 전부 · 표로 보기. */
export function GroupedBarChart({
  title,
  series,
  data,
  unit = '',
  height = 220,
  layout = 'grouped',
}: {
  title: string
  /** 계열 이름 — values 순서와 같다 · 6 개까지 */
  series: string[]
  data: GroupedBarDatum[]
  unit?: string
  height?: number
  layout?: 'grouped' | 'stacked'
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const names = series.slice(0, SERIES_MAX)
  const n = names.length
  const val = (d: GroupedBarDatum, k: number) => d.values[k] ?? 0
  const stacked = layout === 'stacked'
  const totals = data.map((d) => names.reduce((sum, _, k) => sum + Math.max(0, val(d, k)), 0))
  const all = data.flatMap((d) => names.map((_, k) => val(d, k)))
  const low = stacked ? 0 : Math.min(0, ...all)
  const high = stacked ? Math.max(0, ...totals) : Math.max(0, ...all)
  const ticks = low < 0 ? niceRange(low, high) : niceTicks(high)
  const bottom = ticks[0] ?? 0
  const top = ticks[ticks.length - 1] || 1
  const plotH = height - AXIS_BOTTOM - PAD_TOP
  const scale = (v: number) => PAD_TOP + plotH - ((v - bottom) / (top - bottom || 1)) * plotH
  const zero = scale(0)
  const band = data.length ? (width - AXIS_LEFT) / data.length : 0
  const groupW = band * GROUP_FILL
  const barW = stacked ? Math.min(BAR_MAX, band * 0.6) : Math.max(1, Math.min(BAR_MAX, groupW / Math.max(n, 1) - GROUP_GAP))
  const every = Math.max(1, Math.ceil(X_LABEL_MIN / Math.max(band, 1)))
  const head = ['', ...names, ...(stacked ? ['합계'] : [])]
  const rows = data.map((d, i) => [d.label, ...names.map((_, k) => formatFull(val(d, k))), ...(stacked ? [formatFull(totals[i] ?? 0)] : [])])
  const table = <TableView caption={title} head={head} rows={rows} />
  const bars = (d: GroupedBarDatum, i: number) => {
    const left = AXIS_LEFT + band * i
    if (stacked) {
      const x = left + (band - barW) / 2
      let acc = 0
      const lastK = names.reduce((last, _, k) => (val(d, k) > 0 ? k : last), -1)
      return names.map((name, k) => {
        const v = Math.max(0, val(d, k))
        if (v === 0) return null
        const y0 = scale(acc)
        acc += v
        const y1 = scale(acc)
        const dPath = k === lastK ? barPath(x, y1, barW, y0 - y1) : `M${x},${y0}V${y1}H${x + barW}V${y0}Z`
        return <path key={name} className="lds-chart__bar" d={dPath} fill={seriesColor(k)} />
      })
    }
    const start = left + (band - (barW + GROUP_GAP) * n + GROUP_GAP) / 2
    return names.map((name, k) => {
      const v = val(d, k)
      if (v === 0) return null
      const x = start + (barW + GROUP_GAP) * k
      const dPath = v > 0 ? barPath(x, scale(v), barW, zero - scale(v)) : barPathDown(x, zero, barW, scale(v) - zero)
      return <path key={name} className="lds-chart__bar" d={dPath} fill={seriesColor(k)} />
    })
  }
  const picked = active !== null ? data[active] : undefined
  return (
    <ChartFrame title={title} table={table}>
      <Legend names={names} />
      <div ref={ref} className="lds-chart__plot" onPointerLeave={() => setActive(null)}>
        {width > 0 ? (
          <svg width={width} height={height} role="img" aria-label={`${title} ${stacked ? '쌓은' : '묶음'} 막대 차트 · 항목 ${data.length}개 · ${names.join(' · ')}`}>
            <YGrid ticks={ticks} scale={scale} width={width} unit={unit} />
            {data.map((d, i) => (
              <g key={d.label} onPointerEnter={() => setActive(i)} onClick={() => setActive(i)}>
                <rect className="lds-chart__hit" x={AXIS_LEFT + band * i} y={PAD_TOP} width={band} height={plotH} />
                {bars(d, i)}
                {i % every === 0 ? (
                  <text className="lds-chart__x" x={AXIS_LEFT + band * i + band / 2} y={height - 8} textAnchor="middle">
                    {d.label}
                  </text>
                ) : null}
              </g>
            ))}
          </svg>
        ) : null}
        {picked && active !== null ? (
          <Tip x={AXIS_LEFT + band * active + band / 2} y={PAD_TOP}>
            <strong>{picked.label}</strong>
            {names.map((name, k) => (
              <span key={name} className="lds-chart__tip-row">
                <span className="lds-chart__swatch" style={{ background: seriesColor(k) }} aria-hidden="true" />
                {name} {formatFull(val(picked, k), unit)}
              </span>
            ))}
            {stacked ? <span className="lds-chart__tip-row">합계 {formatFull(totals[active] ?? 0, unit)}</span> : null}
          </Tip>
        ) : null}
      </div>
    </ChartFrame>
  )
}

// ── 가로 막대(🆕 §13-9 · 깔때기 · 순위) ──
export type HBarDatum = { label: string; value: number }

/** 줄마다 이름 · 막대 · 값. share 면 첫 줄 대비 %(깔때기 전환율). 막대 색 = 계열 색 칸 slot(1 ~ 6 · 기본 1). 이름이 길어도 잘리지 않는다. */
export function HBarChart({ title, data, unit = '', share = false, slot = 1 }: { title: string; data: HBarDatum[]; unit?: string; share?: boolean; slot?: number }) {
  const max = Math.max(0, ...data.map((d) => d.value))
  const base = data[0]?.value ?? 0
  const pct = (v: number) => (base > 0 ? `${Math.round((v / base) * 100)}%` : '-')
  const table = <TableView caption={title} head={['항목', `값${unit ? `(${unit})` : ''}`, ...(share ? ['첫 줄 대비'] : [])]} rows={data.map((d) => [d.label, formatFull(d.value), ...(share ? [pct(d.value)] : [])])} />
  return (
    <ChartFrame title={title} table={table}>
      <ul className="lds-hbar" aria-label={title}>
        {data.map((d) => (
          <li key={d.label} className="lds-hbar__row">
            <span className="lds-hbar__label">{d.label}</span>
            <span className="lds-hbar__track" aria-hidden="true">
              <span className="lds-hbar__fill" style={{ width: `${max > 0 ? (Math.max(0, d.value) / max) * 100 : 0}%`, background: seriesColor(slot - 1) }} />
            </span>
            <span className="lds-hbar__value">
              {formatFull(d.value, unit)}
              {share ? <span className="lds-hbar__share"> {pct(d.value)}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </ChartFrame>
  )
}

// ── 기간 막대(간트 · 🆕 §13-9) ──
export type GanttItem = {
  id: string
  label: string
  /** 'YYYY-MM-DD' — 시작 · 끝 날 모두 포함 */
  start: string
  end: string
  /** 막대 색 = 계열 색 칸(1 ~ 6 · 기본 1) */
  slot?: number | undefined
}

const DAY_MS = 86_400_000
const GANTT_LABEL_W = 112
const GANTT_AXIS_TOP = 24
const GANTT_BAR_H = 16
const GANTT_PAD_BOTTOM = 22 // 「오늘」 이름 자리
const GANTT_LABEL_CHARS = 9
const MONDAY = 1
const WEEK = 7

/** 'YYYY-MM-DD' → 1970-01-01 부터 날 수(시간대 없이) */
export function dayNumber(s: string): number | null {
  const v = parseYmd(s)
  return v ? Date.UTC(v.y, v.m - 1, v.d) / DAY_MS : null
}

const dayLabel = (n: number) => {
  const t = new Date(n * DAY_MS)
  return `${t.getUTCMonth() + 1}/${t.getUTCDate()}`
}

/** 그 범위 안 월요일들(주 눈금) */
export function weekTicks(lo: number, hi: number): number[] {
  const dow = new Date(lo * DAY_MS).getUTCDay()
  const first = lo + ((MONDAY - dow + WEEK) % WEEK)
  const out: number[] = []
  for (let d = first; d <= hi; d += WEEK) out.push(d)
  return out
}

/** 줄마다 이름 + 시작 ~ 끝 막대 · 위 주 눈금(월요일) · 「오늘」 세로 선. from · to 를 안 주면 일정 범위 그대로. 표로 보기 = 시작 · 끝 · 일수. */
export function GanttChart({
  title,
  items,
  from,
  to,
  today,
  rowHeight = 36,
  empty = '그릴 일정이 없어요',
}: {
  title: string
  items: GanttItem[]
  from?: string | undefined
  to?: string | undefined
  /** 「오늘」 선 날짜 — 없으면 기기 오늘 · 범위 밖이면 안 그린다 */
  today?: string | undefined
  rowHeight?: number
  empty?: string
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const spans = items.flatMap((it) => {
    const a = dayNumber(it.start)
    const b = dayNumber(it.end)
    return a === null || b === null ? [] : [{ it, a: Math.min(a, b), b: Math.max(a, b) }]
  })
  const lo = (from ? dayNumber(from) : null) ?? Math.min(...spans.map((x) => x.a))
  const hi = (to ? dayNumber(to) : null) ?? Math.max(...spans.map((x) => x.b))
  const days = hi + 1 - lo
  const plotW = Math.max(1, width - GANTT_LABEL_W - 8)
  const px = (d: number) => GANTT_LABEL_W + ((d - lo) / days) * plotW
  const plotBottom = GANTT_AXIS_TOP + spans.length * rowHeight
  const height = plotBottom + GANTT_PAD_BOTTOM
  const ticks = spans.length ? weekTicks(lo, hi + 1) : []
  const every = Math.max(1, Math.ceil(X_LABEL_MIN / Math.max((plotW / days) * WEEK, 1)))
  const todayN = dayNumber(today ?? toYmd(todayYmd()))
  const showToday = todayN !== null && todayN >= lo && todayN <= hi
  const table = <TableView caption={title} head={['이름', '시작', '끝', '일수']} rows={spans.map(({ it, a, b }) => [it.label, it.start, it.end, b - a + 1])} />
  return (
    <ChartFrame title={title} table={table}>
      {spans.length === 0 ? (
        <p className="lds-treemap__empty">{empty}</p>
      ) : (
        <div ref={ref} className="lds-chart__plot">
          {width > 0 ? (
            <svg width={width} height={height} role="img" aria-label={`${title} 기간 막대 차트 · 일정 ${spans.length}개`}>
              <g className="lds-chart__grid">
                {ticks.map((t, k) => (
                  <g key={t}>
                    <line x1={px(t)} x2={px(t)} y1={GANTT_AXIS_TOP - 4} y2={plotBottom} />
                    {k % every === 0 ? (
                      <text x={px(t)} y={GANTT_AXIS_TOP - 10} textAnchor="middle">
                        {dayLabel(t)}
                      </text>
                    ) : null}
                  </g>
                ))}
              </g>
              {spans.map(({ it, a, b }, i) => {
                const y = GANTT_AXIS_TOP + i * rowHeight
                const s0 = Math.max(a, lo)
                const e0 = Math.min(b + 1, hi + 1)
                const short = it.label.length > GANTT_LABEL_CHARS ? `${it.label.slice(0, GANTT_LABEL_CHARS - 1)}…` : it.label
                return (
                  <g key={it.id}>
                    <text className="lds-gantt__label" x={0} y={y + rowHeight / 2} dominantBaseline="middle">
                      <title>{it.label}</title>
                      {short}
                    </text>
                    {e0 > s0 ? (
                      <rect
                        className="lds-chart__bar"
                        x={px(s0)}
                        y={y + (rowHeight - GANTT_BAR_H) / 2}
                        width={Math.max(2, px(e0) - px(s0))}
                        height={GANTT_BAR_H}
                        rx={BAR_RADIUS}
                        fill={seriesColor((it.slot ?? 1) - 1)}
                      >
                        <title>{`${it.label} ${it.start} ~ ${it.end}`}</title>
                      </rect>
                    ) : null}
                  </g>
                )
              })}
              {showToday && todayN !== null ? (
                <g className="lds-gantt__today">
                  <line x1={px(todayN + 0.5)} x2={px(todayN + 0.5)} y1={GANTT_AXIS_TOP - 4} y2={plotBottom + 4} />
                  <text x={px(todayN + 0.5)} y={height - 4} textAnchor="middle">
                    오늘
                  </text>
                </g>
              ) : null}
            </svg>
          ) : null}
        </div>
      )}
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
