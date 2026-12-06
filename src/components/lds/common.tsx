// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.18.0 · 어드민 main d5bc7e0 · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.9.0 — LDS 공통 부품(M-087 · 위키 lds §14-9): 빈 화면 · 로딩 뼈대 · 검색칸 · 거르기 칩 · 활동 기록 · 로그인 틀.
// 다른 웹 프로젝트 세 곳 이상이 쓰는데 LDS 에 없던 것. 서버 컴포넌트로 쓴다(상태 없음 · 주소가 상태).
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만 · 링크는 linkAs 로 받는다.
import type { ComponentType, ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Icon, type IconName } from './icons'
import { Notice } from './shell'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

type LinkLike = ComponentType<{ href: string; className?: string; children?: ReactNode; 'aria-current'?: 'page' | 'true' | undefined }>
const A = 'a' as unknown as LinkLike

// ── 빈 화면 ──
/** 비어 있음(아직 없음)과 걸러서 없음은 다른 말로 — filtered 면 「조건에 맞는 …」 + 거르기 지우기. */
export function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  clearHref,
  linkAs: L = A,
}: {
  icon?: IconName
  title: string
  description?: ReactNode
  action?: ReactNode
  /** 거른 결과가 0일 때 — 거르기를 지우는 주소. 주면 「거르기 지우기」 글자 버튼이 붙는다. */
  clearHref?: string
  linkAs?: LinkLike
}) {
  return (
    <div className="lds-empty" role="status">
      <span className="lds-empty__icon" aria-hidden="true">
        <Icon name={icon} size="large" />
      </span>
      <p className="lds-empty__title">{title}</p>
      {description ? <p className="lds-empty__desc">{description}</p> : null}
      {clearHref ? (
        <L href={clearHref} className="lds-btn lds-btn--text lds-btn--primary lds-btn--small">
          <span className="lds-btn__label">거르기 지우기</span>
        </L>
      ) : null}
      {action ? <div className="lds-empty__action">{action}</div> : null}
    </div>
  )
}

// ── 로딩 뼈대 ──
export type SkeletonShape = 'list' | 'table' | 'detail' | 'slot'
const SKELETON_ROWS = 5

/** 실제 화면과 같은 높이의 회색 뼈대 — 뜰 때 화면이 튀지 않게. slot = 화면 일부(늦게 오는 카드 하나) 자리. 화면 읽기에는 「불러오는 중」 한 번. */
export function Skeleton({ shape = 'list', rows = SKELETON_ROWS, label = '불러오는 중' }: { shape?: SkeletonShape; rows?: number; label?: string }) {
  const lines = Array.from({ length: rows }, (_, i) => i)
  return (
    <div className={cn('lds-skel', `lds-skel--${shape}`)} role="status" aria-busy="true" aria-label={label}>
      {shape === 'slot' ? (
        <div className="lds-skel__card">
          {lines.map((i) => (
            <span key={i} className="lds-skel__bar" />
          ))}
        </div>
      ) : shape === 'detail' ? (
        <>
          <span className="lds-skel__bar lds-skel__bar--meta" />
          <span className="lds-skel__bar lds-skel__bar--title" />
          <div className="lds-skel__card">
            {lines.map((i) => (
              <span key={i} className="lds-skel__bar" />
            ))}
          </div>
        </>
      ) : (
        <div className="lds-skel__card">
          {shape === 'table' ? <span className="lds-skel__bar lds-skel__bar--head" /> : null}
          {lines.map((i) => (
            <div key={i} className="lds-skel__row">
              <span className="lds-skel__bar lds-skel__bar--main" />
              {shape === 'list' ? <span className="lds-skel__bar lds-skel__bar--sub" /> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── 검색칸 ──
/** 주소 값(name · 기본 q)으로 찾는다 — Enter = 폼 GET. 글이 있으면 오른쪽 ×(clearHref) 로 지운다. keep = 함께 넘길 다른 주소 값. */
export function SearchBox({
  name = 'q',
  defaultValue = '',
  placeholder = '검색',
  label = '검색',
  action,
  clearHref,
  keep = {},
  linkAs: L = A,
}: {
  name?: string
  defaultValue?: string
  placeholder?: string
  label?: string
  action?: string
  clearHref?: string
  keep?: Record<string, string>
  linkAs?: LinkLike
}) {
  return (
    <form role="search" className="lds-searchbox" action={action} method="get">
      {Object.entries(keep).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <span className="lds-searchbox__icon" aria-hidden="true">
        <Icon name="search" />
      </span>
      <input className="lds-searchbox__input" type="search" name={name} defaultValue={defaultValue} placeholder={placeholder} aria-label={label} enterKeyHint="search" />
      {defaultValue && clearHref ? (
        <L href={clearHref} className="lds-searchbox__clear">
          <Icon name="x" size="small" label="검색어 지우기" />
        </L>
      ) : null}
    </form>
  )
}

// ── 거르기 칩 ──
/** href = 주소로 고르는 칩. 🆕 §14-14 onSelect 를 주면 href 없이 그 자리 단추 · action = 행동 칩(고른 표시 없음) · icon = 글 앞 아이콘 */
export type ChipItem = { id: string; label: string; href?: string; count?: number; action?: boolean; icon?: IconName }

/**
 * 알약 칩 — 주소로 고른다(링크 · 스크립트 없음). 고른 게 있으면 맨 끝 「지우기」.
 * 🆕 §14-14 onSelect(id) 를 주면 그 자리 단추(aria-pressed) — 함수라 클라이언트 화면에서만.
 */
export function FilterChips({
  label,
  items,
  selected,
  clearHref,
  onSelect,
  linkAs: L = A,
}: {
  label: string
  items: ChipItem[]
  selected: string[]
  clearHref?: string
  onSelect?: (id: string) => void
  linkAs?: LinkLike
}) {
  const body = (c: ChipItem, on: boolean) => (
    <>
      {on ? <Icon name="check" size="small" /> : c.icon ? <Icon name={c.icon} size="small" /> : null}
      {c.label}
      {c.count !== undefined ? <span className="lds-fchip__count">{c.count}</span> : null}
    </>
  )
  if (onSelect)
    return (
      <div role="group" aria-label={label} className="lds-fchips">
        {items.map((c) => {
          const on = !c.action && selected.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              className={cn('lds-fchip', on && 'lds-fchip--on', c.action && 'lds-fchip--action')}
              aria-pressed={c.action ? undefined : on}
              onClick={() => onSelect(c.id)}
            >
              {body(c, on)}
            </button>
          )
        })}
      </div>
    )
  return (
    <nav aria-label={label} className="lds-fchips">
      {items.map((c) => {
        const on = selected.includes(c.id)
        return (
          <L key={c.id} href={c.href ?? '#'} className={cn('lds-fchip', on && 'lds-fchip--on')} aria-current={on ? 'true' : undefined}>
            {body(c, on)}
          </L>
        )
      })}
      {selected.length && clearHref ? (
        <L href={clearHref} className="lds-fchips__clear">
          지우기
        </L>
      ) : null}
    </nav>
  )
}

// ── 활동 기록 ──
export type TimelineTone = 'neutral' | 'info' | 'positive' | 'warning' | 'danger'
export type TimelineItem = { id: string; title: ReactNode; meta?: ReactNode; at: Date | string; tone?: TimelineTone }

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const TZ = 'Asia/Seoul'

/** 「방금 · N분 전 · N시간 전」 · 하루 넘으면 「12월 2일」 · 해가 다르면 「2025년 12월 2일」. */
export function timeAgo(at: Date | string, now: Date = new Date()): string {
  const t = new Date(at)
  const diff = now.getTime() - t.getTime()
  if (diff < MIN) return '방금'
  if (diff < HOUR) return `${Math.floor(diff / MIN)}분 전`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`
  const sameYear = dayKey(t).slice(0, 4) === dayKey(now).slice(0, 4)
  return new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, month: 'long', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) }).format(t)
}

function dayKey(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

function dayLabel(d: Date): string {
  return new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, month: 'long', day: 'numeric', weekday: 'short' }).format(d)
}

function exact(d: Date): string {
  return new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

/** 왼쪽 세로 선 + 점 · 날짜가 바뀌면 날짜 머리 · 오른쪽 「3시간 전」(올리면 정확한 시각). 최신이 위. */
export function Timeline({ items, now, empty = '아직 기록이 없어요' }: { items: TimelineItem[]; now?: Date; empty?: string }) {
  if (!items.length) return <p className="lds-timeline__empty">{empty}</p>
  const groups: { key: string; label: string; items: TimelineItem[] }[] = []
  for (const it of items) {
    const d = new Date(it.at)
    const key = dayKey(d)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.items.push(it)
    else groups.push({ key, label: dayLabel(d), items: [it] })
  }
  return (
    <div className="lds-timeline">
      {groups.map((g) => (
        <section key={g.key} aria-label={g.label}>
          <h3 className="lds-timeline__day">{g.label}</h3>
          <ol className="lds-timeline__list">
            {g.items.map((it) => {
              const d = new Date(it.at)
              return (
                <li key={it.id} className="lds-timeline__item">
                  <span className={cn('lds-timeline__dot', `lds-timeline__dot--${it.tone ?? 'neutral'}`)} aria-hidden="true" />
                  <div className="lds-timeline__body">
                    <p className="lds-timeline__title">{it.title}</p>
                    {it.meta ? <p className="lds-timeline__meta">{it.meta}</p> : null}
                  </div>
                  <time className="lds-timeline__time" dateTime={d.toISOString()} title={exact(d)}>
                    {timeAgo(d, now)}
                  </time>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}

// ── 로그인 틀 ──
/** 회색 바탕 가운데 카드 · 앱 이름(제목 글꼴) + 한 줄 · 실패는 칸 위 알림 한 줄. 칸 · 버튼은 children(폼은 부르는 쪽이 만든다). */
/** mark = 앱 로고 그림(선택 · 제목 위) */
export function LoginFrame({ appName, tagline, error, mark, children }: { appName: string; tagline?: string; error?: ReactNode; mark?: ReactNode; children: ReactNode }) {
  return (
    <main className="lds-login">
      <div className="lds-login__card">
        <header className="lds-login__head">
          {mark}
          <h1 className="lds-login__app">{appName}</h1>
          {tagline ? <p className="lds-login__tagline">{tagline}</p> : null}
        </header>
        {error ? <Notice tone="danger" title={error} /> : null}
        {children}
      </div>
    </main>
  )
}
