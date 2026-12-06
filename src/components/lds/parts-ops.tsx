'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 main 70e58f9 · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// M-111 ops 묶음 화면용 LDS 부품 · 옵션 — 위키 lds §13-8. 마지막에 클과장이 본 파일들로 합친다.
// 인박스 · 토스 데이터 · 광고수익 · QA 등록 화면이 쓰는데 LDS 에 없던 모양만. 화면은 이 부품 + 옵션으로만 짠다(§14-0-b).
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만 · 데이터 색(앱 대표 색)만 값으로 받는다.
// 🔴 'use client' — 탭 · 사진 미리보기가 상태를 쥔다. 서버 화면에서는 children 만 넘기는 부품(ToneBadge · Stack · Cluster · RowCard 등)을 그대로 쓴다.
import { useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Icon } from './icons'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

type LinkLike = ComponentType<{ href: string; className?: string | undefined; children?: ReactNode; onClick?: (() => void) | undefined; 'aria-current'?: 'page' | undefined }>
const A = 'a' as unknown as LinkLike

/** 데이터 색(앱 대표 색 등)을 CSS 변수로만 넘긴다 — 화면이 색을 짓지 않게 */
const dataColor = (color?: string): CSSProperties | undefined => (color ? ({ '--lds-ops-data': color } as CSSProperties) : undefined)

// ── 톤 배지 ──
/** Badge 톤 다섯에 둘을 더한다 — accent(주 색 옅은 · 「제안됨」 · 「1차 완료」) · muted(흐림 · 「보류」 · 「버림」). */
export type ToneBadgeTone = 'neutral' | 'info' | 'positive' | 'warning' | 'danger' | 'accent' | 'muted'

/** 상태 배지 — fill(칠한 · 상태) · outline(테두리 · 출처처럼 상태와 섞이면 안 되는 꼬리표). */
export function ToneBadge({
  tone = 'neutral',
  variant = 'fill',
  title,
  children,
}: {
  tone?: ToneBadgeTone
  variant?: 'fill' | 'outline'
  title?: string
  children: ReactNode
}) {
  return (
    <span className={cn('lds-badge', 'lds-tone-badge', `lds-tone-badge--${tone}`, variant === 'outline' && 'lds-tone-badge--outline')} title={title}>
      {children}
    </span>
  )
}

// ── 쌓기 · 늘어놓기(배치 틀 · §14-0-b 4) ──
/** 세로로 쌓는다 — 섹션 · 카드 사이 간격. busy 면 서버 응답을 기다리는 동안 흐리게(aria-busy). */
export function Stack({ gap = 'md', busy, children }: { gap?: 'sm' | 'md' | 'lg'; busy?: boolean; children: ReactNode }) {
  return (
    <div className={cn('lds-stack', gap === 'md' ? 'lds-stack--list' : `lds-stack--${gap}`, busy && 'lds-stack--busy')} aria-busy={busy || undefined}>
      {children}
    </div>
  )
}

/** 가로로 늘어놓고 넘치면 다음 줄 — 배지 줄 · 안내 + 글자 버튼 줄. justify between = 양 끝. */
export function Cluster({
  gap = 'sm',
  justify = 'start',
  children,
}: {
  gap?: 'sm' | 'md'
  justify?: 'start' | 'between' | 'end'
  children: ReactNode
}) {
  return <div className={cn('lds-cluster', `lds-cluster--${gap}`, `lds-cluster--${justify}`)}>{children}</div>
}

// ── 줄 카드 ──
/** 카드 한 장 안 줄 목록(ListFrame 의 카드만) — 머리가 따로 있는 화면에서 ListRow 들을 담는다. 줄이 없으면 empty 글. */
export function RowCard({ label, empty = '아직 항목이 없어요', children }: { label?: string; empty?: string; children: ReactNode[] }) {
  return (
    <section className="lds-card" aria-label={label}>
      {children.length === 0 ? (
        <p className="lds-list__empty">{empty}</p>
      ) : (
        <ul className="lds-list__body">
          {children.map((row, i) => (
            <li key={i}>{row}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ── 값 칸 ──
export type ValueTone = 'default' | 'positive' | 'danger' | 'faint'

/** 카드 한 칸 — 이름 · 큰 값 · 보조 줄. StatTile 과 달리 값이 이미 모양 낸 글이고, 값 색(흑자 · 적자 · 미상)을 tone 으로 고른다. mark = 위 끝 데이터 색 줄(앱 대표 색). */
export function ValueTile({
  label,
  value,
  tone = 'default',
  meta,
  mark,
}: {
  label: ReactNode
  value: ReactNode
  tone?: ValueTone
  meta?: ReactNode
  mark?: string
}) {
  return (
    <div className={cn('lds-card', 'lds-value-tile', mark && 'lds-value-tile--mark')} style={dataColor(mark)}>
      <p className="lds-value-tile__label">{label}</p>
      <p className={cn('lds-value-tile__value', `lds-value-tile__value--${tone}`)}>{value}</p>
      {meta ? <p className="lds-value-tile__meta">{meta}</p> : null}
    </div>
  )
}

/** 값 칸 늘어놓기 — 폰 두 칸 · 넓으면 네 칸(columns 3 이면 늘 세 칸). */
export function TileGrid({ columns = 4, children }: { columns?: 3 | 4; children: ReactNode }) {
  return <div className={cn('lds-tile-grid', `lds-tile-grid--${columns}`)}>{children}</div>
}

// ── 계열 이름 ──
/** 데이터 색 점 + 이름 — 섹션 제목 · 범례에서 「이 색 = 이 앱」을 잇는다. 글자는 칠하지 않는다(§14-8). */
export function SeriesLabel({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="lds-series-key" style={dataColor(color)}>
      <span className="lds-series-key__dot" aria-hidden="true" />
      {children}
    </span>
  )
}

// ── 몫 막대 ──
/** 표 칸 안 가는 막대 — 1위 대비 몫 · 연령 비중처럼 값 옆에 길이로 보탠다. 색은 데이터 색(없으면 회색). 글이 따로 있으니 화면 읽기에는 숨긴다. */
export function ShareBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <span className={cn('lds-share-bar', color && 'lds-share-bar--data')} style={dataColor(color)} aria-hidden="true">
      <span className="lds-share-bar__fill" style={{ width: `${Math.round(ratio * 1000) / 10}%` }} />
    </span>
  )
}

// ── 주소 밑줄 탭 ──
export type LinkTabItem = { id: string; label: string; href: string }

/**
 * 화면 안 구역을 주소(?tab=)로 고르는 밑줄 탭 — 구역마다 서버 자료가 달라 주소가 진실일 때.
 * 누르는 순간 밑줄이 옮겨 가고(서버 응답 전 · M-085), 서버가 새 current 를 보내면 그 값을 따른다. 같은 화면 안 상태 탭은 Tabs.
 */
export function LinkTabs({ label, items, current, linkAs: L = A }: { label: string; items: LinkTabItem[]; current: string; linkAs?: LinkLike }) {
  const [pending, setPending] = useState<string | null>(null)
  const [seen, setSeen] = useState(current)
  if (seen !== current) {
    setSeen(current)
    setPending(null)
  }
  const shown = pending ?? current
  return (
    <nav aria-label={label} className="lds-link-tabs">
      {items.map((t) => (
        <L key={t.id} href={t.href} className="lds-link-tabs__tab" aria-current={t.id === shown ? 'page' : undefined} onClick={() => setPending(t.id)}>
          {t.label}
        </L>
      ))}
    </nav>
  )
}

// ── 묶음 표 ──
export type GroupColumn<R> = { key: string; label: string; num?: boolean; cell: (row: R) => ReactNode }
export type GroupRowTone = 'default' | 'strong' | 'sub' | 'warning'
export type TableGroup<R> = { key: string; title?: ReactNode; tone?: 'default' | 'warning'; rows: R[] }

/**
 * 보고서형 표 + 묶음 머리 줄 — 한 표 안에서 묶음(섹션)을 머리 줄로 가른다(묶음마다 표를 따로 그리면 열이 안 맞는다).
 * fixed = 칸 폭 고정(첫 칸 넓게 · 나머지 같게) — 카드 여러 장의 숫자 열을 세로로 맞출 때. rowTone = 합산 줄 굵게 · 하위 줄 흐리게 · 주의 줄.
 */
export function GroupTable<R>({
  caption,
  columns,
  groups,
  rowKey,
  rowTone,
  fixed = false,
  total,
  empty = '아직 항목이 없어요',
}: {
  caption: string
  columns: GroupColumn<R>[]
  groups: TableGroup<R>[]
  rowKey: (row: R) => string
  rowTone?: (row: R) => GroupRowTone
  fixed?: boolean
  total?: ReactNode[]
  empty?: string
}) {
  if (groups.every((g) => g.rows.length === 0)) return <p className="lds-list__empty">{empty}</p>
  return (
    <div className="lds-table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className={cn('lds-table', 'lds-table--report', 'lds-group-table', fixed && 'lds-group-table--fixed')}>
        <caption className="lds-sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={c.num ? 'lds-num' : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.key}>
            {g.title ? (
              <tr className={cn('lds-group-table__head', g.tone === 'warning' && 'lds-group-table__head--warning')}>
                <th scope="colgroup" colSpan={columns.length}>
                  {g.title}
                </th>
              </tr>
            ) : null}
            {g.rows.map((r) => {
              const tone = rowTone?.(r) ?? 'default'
              return (
                <tr key={rowKey(r)} className={tone === 'default' ? undefined : `lds-group-table__row--${tone}`}>
                  {columns.map((c) => (
                    <td key={c.key} className={c.num ? 'lds-num' : undefined}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        ))}
        {total ? (
          <tfoot>
            <tr>
              {total.map((t, i) => (
                <td key={i} className={i === 0 ? undefined : 'lds-num'}>
                  {t}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  )
}

// ── 사진 미리보기 줄 ──
export type ThumbItem = { key: string; src: string; alt: string }

/** 고른 사진 64px 미리보기 + 오른쪽 위 빼기(×) — 파일을 화면이 쥐는 폼(줄이기 · 붙여넣기)용. 고르기 자체는 화면 버튼이 한다(FileDrop 은 파일을 스스로 쥔다). */
export function PhotoThumbs({
  items,
  onRemove,
  removeLabel = '사진 빼기',
  disabled,
}: {
  items: ThumbItem[]
  onRemove: (index: number) => void
  removeLabel?: string
  disabled?: boolean
}) {
  if (items.length === 0) return null
  return (
    <ul className="lds-thumbs">
      {items.map((it, i) => (
        <li key={it.key} className="lds-thumbs__item">
          {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 미리보기(blob:) */}
          <img className="lds-thumbs__img" src={it.src} alt={it.alt} />
          <button type="button" className="lds-thumbs__remove" onClick={() => onRemove(i)} disabled={disabled} aria-label={removeLabel}>
            <Icon name="x" size="small" />
          </button>
        </li>
      ))}
    </ul>
  )
}
