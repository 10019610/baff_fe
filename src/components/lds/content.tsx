// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.10.0 — LDS 내용 부품(M-088 · 위키 lds §14-10): 글자 · 링크 · 번호 단계 · 체크 목록 · 이름-값 줄 · 글 다듬기 · 안쪽 상자 · 한 줄 폼.
// 화면은 부품 + 옵션으로만 짠다(§14-0-b) — 글자 색을 화면에서 칠하지 않고 Text tone 으로 고른다. 서버 컴포넌트로 쓴다(상태 없음).
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만 · 링크는 linkAs 로 받는다.
import { Fragment, type ComponentType, type ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Icon } from './icons'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

type LinkLike = ComponentType<{ href: string; className?: string; children?: ReactNode; target?: string; rel?: string }>
const A = 'a' as unknown as LinkLike

// ── 글자 ──
/** up · down = 값의 오름 · 내림(한국식 빨강 · 파랑 · §14-12) — 좋고 나쁨(positive · danger)과 다른 뜻 */
export type TextTone = 'default' | 'sub' | 'faint' | 'info' | 'positive' | 'warning' | 'danger' | 'up' | 'down'
export type TextSize = 'body' | 'sub' | 'meta'

/** 글자 — 톤 · 크기 · 굵기를 옵션으로. 화면에서 글자 색을 직접 칠하지 않는다. */
export function Text({
  tone = 'default',
  size = 'body',
  weight = 'regular',
  as: Tag = 'p',
  children,
}: {
  tone?: TextTone
  size?: TextSize
  weight?: 'regular' | 'bold'
  as?: 'p' | 'span' | 'div'
  children: ReactNode
}) {
  return <Tag className={cn('lds-text', `lds-text--${tone}`, `lds-text--size-${size}`, weight === 'bold' && 'lds-text--bold')}>{children}</Tag>
}

// ── 링크 ──
/** 글 속 링크 — external 이면 새 창 · 바깥 화살표 · rel 자동. 화면 안 이동은 href="#자리". */
export function TextLink({ href, external = false, linkAs: L = A, children }: { href: string; external?: boolean; linkAs?: LinkLike; children: ReactNode }) {
  if (external) {
    return (
      <a href={href} className="lds-link lds-link--external" target="_blank" rel="noopener noreferrer">
        {children}
        <Icon name="external" size="small" label="새 창" />
      </a>
    )
  }
  return (
    <L href={href} className="lds-link">
      {children}
    </L>
  )
}

// ── 번호 단계 ──
export type StepItem = { title?: ReactNode; body?: ReactNode }

/** 1 · 2 · 3 동그라미 번호 + 제목 + 설명. 순서가 뜻인 안내에만. */
export function Steps({ items }: { items: StepItem[] }) {
  return (
    <ol className="lds-steps">
      {items.map((it, i) => (
        <li key={i} className="lds-steps__item">
          <span className="lds-steps__num" aria-hidden="true">
            {i + 1}
          </span>
          <div className="lds-steps__text">
            {it.title ? <p className="lds-steps__title">{it.title}</p> : null}
            {it.body ? <div className="lds-steps__body">{it.body}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

// ── 체크 목록 ──
export type StatusMark = 'ok' | 'bad' | 'wait' | 'none' | 'unknown'
export type StatusItem = {
  id: string
  mark: StatusMark
  text: ReactNode
  hint?: ReactNode
  action?: ReactNode
  /** 🆕 §14-12 줄 펼침 — 줄 전체가 누름 대상 · 펼치면 아래에 이 내용(접힌 동안 도움말은 두 줄까지) */
  detail?: ReactNode
  /** 펼침 단추 글자 [접힘, 펼침] · 기본 [자세히, 접기] */
  toggle?: [string, string]
  /** 🆕 표시를 읽는 글(화면 읽기) — 기본은 표시마다 정해진 말(됨 · 안 됨 …) · 판정처럼 뜻이 다르면 바꾼다(맞음 · 아님) */
  markLabel?: string
}

const MARK: Record<StatusMark, { icon: 'check' | 'x' | 'loader' | 'question' | null; label: string }> = {
  ok: { icon: 'check', label: '됨' },
  bad: { icon: 'x', label: '안 됨' },
  wait: { icon: 'loader', label: '확인 중' },
  none: { icon: null, label: '아직' },
  unknown: { icon: 'question', label: '모름' },
}

const DEFAULT_TOGGLE: [string, string] = ['자세히', '접기']

function StatusRow({ it }: { it: StatusItem }) {
  const m = MARK[it.mark]
  return (
    <>
      <span className={cn('lds-status-mark', `lds-status-mark--${it.mark}`)}>
        {m.icon ? <Icon name={m.icon} size="small" /> : null}
        <span className="lds-sr-only">{it.markLabel ?? m.label}</span>
      </span>
      <div className="lds-status-list__text">
        <p className="lds-status-list__main">{it.text}</p>
        {it.hint ? <p className="lds-status-list__hint">{it.hint}</p> : null}
      </div>
      {it.action ? <div className="lds-status-list__action">{it.action}</div> : null}
    </>
  )
}

/**
 * 줄마다 표시(모양 + 화면 읽기 글 — 색만으로 가르지 않음) · 글 · 도움말 · 오른쪽 버튼.
 * 🆕 §14-12 detail 이 있으면 줄 전체가 펼침 단추(<details> — 상태 없이 서버 컴포넌트 그대로).
 */
export function StatusList({ items }: { items: StatusItem[] }) {
  return (
    <ul className="lds-status-list">
      {items.map((it) => {
        if (!it.detail) {
          return (
            <li key={it.id} className="lds-status-list__item">
              <StatusRow it={it} />
            </li>
          )
        }
        const [closed, opened] = it.toggle ?? DEFAULT_TOGGLE
        return (
          <li key={it.id} className="lds-status-list__item lds-status-list__item--fold">
            <details className="lds-status-list__fold">
              <summary className="lds-status-list__summary">
                <StatusRow it={{ ...it, action: undefined }} />
                <span className="lds-status-list__toggle" aria-hidden="true">
                  <span className="lds-status-list__toggle-closed">{closed}</span>
                  <span className="lds-status-list__toggle-open">{opened}</span>
                </span>
              </summary>
              <div className="lds-status-list__detail">{it.detail}</div>
            </details>
          </li>
        )
      })}
    </ul>
  )
}

// ── 진행 막대(🆕 §14-12 · 데스크 M-182 · 띠 · 색 §14-14 · 데스크 M-179) ──
export type ProgressTone = 'brand' | 'warning' | 'danger' | 'neutral'
export type ProgressBand = { from: number; to: number }

const clampRatio = (v: number, max: number) => Math.min(1, Math.max(0, v / max))
/** 비율 → 백분율 글(소수 둘째 자리 · 부동소수 꼬리 없이) */
const pct = (r: number) => `${Math.round(r * 10000) / 100}%`

/**
 * 오래 걸리는 일의 진행 — 이름(바뀌면 화면 읽기가 읽음) · 오른쪽 짧은 글(지난 시간 등) · 막대 · 아래 한 줄.
 * value · max 가 있으면 채운 막대, 없으면 움직이는 막대(진행률을 모를 때 — 퍼센트를 지어내지 않는다). 움직임 줄이기 설정이면 멈춘다.
 * 🆕 §14-14 band = 막대 뒤 연한 목표 띠(value · max 와 같은 단위) · tone = 채운 막대 색(띠 안 · 밖 판정은 화면이 한다).
 */
export function ProgressBar({
  label,
  note,
  value,
  max,
  caption,
  band,
  tone = 'brand',
}: {
  label: ReactNode
  note?: ReactNode
  value?: number
  max?: number
  caption?: ReactNode
  band?: ProgressBand
  tone?: ProgressTone
}) {
  const known = value !== undefined && max !== undefined && max > 0
  const ratio = known ? clampRatio(value, max) : 0
  const showBand = known && band !== undefined
  const bandFrom = showBand ? clampRatio(Math.min(band.from, band.to), max) : 0
  const bandTo = showBand ? clampRatio(Math.max(band.from, band.to), max) : 0
  return (
    <div className="lds-progress">
      <div className="lds-progress__head">
        <span className="lds-progress__label" aria-live="polite">
          {label}
        </span>
        {note ? <span className="lds-progress__note">{note}</span> : null}
      </div>
      <div
        className={cn('lds-progress__track', showBand && 'lds-progress__track--band')}
        role="progressbar"
        aria-label={typeof label === 'string' ? label : '진행'}
        aria-valuemin={known ? 0 : undefined}
        aria-valuemax={known ? max : undefined}
        aria-valuenow={known ? value : undefined}
        aria-valuetext={showBand ? `${value} · 목표 ${band.from}~${band.to}` : undefined}
      >
        {showBand ? <div className="lds-progress__band" style={{ left: pct(bandFrom), width: pct(bandTo - bandFrom) }} /> : null}
        <div
          className={cn('lds-progress__fill', !known && 'lds-progress__fill--busy', tone !== 'brand' && `lds-progress__fill--${tone}`)}
          style={known ? { width: pct(ratio) } : undefined}
        />
        {showBand ? <div className="lds-progress__band-edge" aria-hidden="true" style={{ left: pct(bandFrom), width: pct(bandTo - bandFrom) }} /> : null}
      </div>
      {caption ? <p className="lds-progress__caption">{caption}</p> : null}
    </div>
  )
}

/** 🆕 §14-14 목표 띠 범례 — 진한 막대 = 지금 · 연한 띠 = 목표 범위. 띠 막대 여럿 위에 한 번 둔다. */
export function ProgressLegend({ now = '지금', band = '목표 범위' }: { now?: ReactNode; band?: ReactNode }) {
  return (
    <p className="lds-progress-legend">
      <span className="lds-progress-legend__item">
        <span className="lds-progress-legend__swatch lds-progress-legend__swatch--now" aria-hidden="true" />
        {now}
      </span>
      <span className="lds-progress-legend__item">
        <span className="lds-progress-legend__swatch lds-progress-legend__swatch--band" aria-hidden="true" />
        {band}
      </span>
    </p>
  )
}

// ── 이름-값 줄 ──
export type DescriptionItem = { label: ReactNode; value: ReactNode }

/** stack = 이름 위 · 값 아래 / grid = 이름 왼쪽 · 값 오른쪽(폰에서는 stack) / 🆕 split = 이름 왼쪽 · 숫자 값 오른쪽 끝(폰도 · 줄 사이 선 · §14-12). */
export function DescriptionList({ items, layout = 'grid' }: { items: DescriptionItem[]; layout?: 'stack' | 'grid' | 'split' }) {
  return (
    <dl className={cn('lds-dl', `lds-dl--${layout}`)}>
      {items.map((it, i) => (
        <div key={i} className="lds-dl__row">
          <dt className="lds-dl__label">{it.label}</dt>
          <dd className="lds-dl__value">{it.value}</dd>
        </div>
      ))}
    </dl>
  )
}

// ── 글 다듬기 ──
export type RichToken = { kind: 'text' | 'link' | 'code'; value: string }

const TOKEN_RE = /(`[^`\n]+`)|(https?:\/\/[^\s<>"'`]+)/g
const TRAILING = /[.,;:!?)\]」』'"]+$/

/** 글 → 조각(글 · 링크 · 코드). 주소 끝의 문장 부호는 링크에서 뺀다. */
export function richTokens(text: string, { links = true, code = true } = {}): RichToken[] {
  const out: RichToken[] = []
  const push = (kind: RichToken['kind'], value: string) => {
    if (!value) return
    const last = out[out.length - 1]
    if (kind === 'text' && last?.kind === 'text') last.value += value
    else out.push({ kind, value })
  }
  let at = 0
  for (const m of text.matchAll(TOKEN_RE)) {
    const start = m.index ?? 0
    push('text', text.slice(at, start))
    if (m[1]) {
      if (code) push('code', m[1].slice(1, -1))
      else push('text', m[1])
    } else {
      const url = m[2] ?? ''
      const tail = url.match(TRAILING)?.[0] ?? ''
      const bare = tail ? url.slice(0, -tail.length) : url
      if (links) push('link', bare)
      else push('text', bare)
      push('text', tail)
    }
    at = start + m[0].length
  }
  push('text', text.slice(at))
  return out
}

// 문장 끝 = 한글 · 닫는 괄호 뒤 「. ! ?」 + 빈칸. 파일 이름(`store.ts`)의 점 · 「 」『 』" " 인용 안은 자르지 않는다(대표 원문 한 문장이 쪼개지지 않게).
const SENT_END = /[.!?]/
const SENT_BEFORE = /[가-힣)」』\]]/
const QUOTE_OPEN = new Set(['「', '『'])
const QUOTE_CLOSE = new Set(['」', '』'])

function splitLine(line: string): string[] {
  const out: string[] = []
  let depth = 0
  let quoted = false
  let start = 0
  for (let i = 0; i < line.length; i++) {
    const c = line[i] ?? ''
    if (QUOTE_OPEN.has(c)) depth++
    else if (QUOTE_CLOSE.has(c)) depth = Math.max(0, depth - 1)
    else if (c === '"') quoted = !quoted
    const atEnd = SENT_END.test(c) && i > 0 && SENT_BEFORE.test(line[i - 1] ?? '') && /\s/.test(line[i + 1] ?? '')
    if (atEnd && depth === 0 && !quoted) {
      out.push(line.slice(start, i + 1))
      start = i + 1
    }
  }
  out.push(line.slice(start))
  return out
}

/** 문장 나누기 — 줄바꿈 · 문장 끝 뒤 빈칸(인용 · 파일 이름은 자르지 않음). */
export function sentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap(splitLine)
    .map((s) => s.trim())
    .filter(Boolean)
}

function Inline({ text, links, code }: { text: string; links: boolean; code: boolean }) {
  return (
    <>
      {richTokens(text, { links, code }).map((t, i) =>
        t.kind === 'link' ? (
          <a key={i} href={t.value} className="lds-link" target="_blank" rel="noopener noreferrer">
            {t.value}
          </a>
        ) : t.kind === 'code' ? (
          <code key={i} className="lds-code-inline">
            {t.value}
          </code>
        ) : (
          <Fragment key={i}>{t.value}</Fragment>
        ),
      )}
    </>
  )
}

// ── 문서 글 (§14-15 · M-106) ──
/** 마크다운을 그린 HTML(h3 · p · 목록 · 인용 · 코드 · 표 · 링크)에 LDS 글자 · 간격을 입히는 감싸개 하나 — 요소마다 className 을 달지 않는다. */
export function Prose({ children }: { children: ReactNode }) {
  return <div className="lds-prose">{children}</div>
}

/**
 * 표 감싸개 — 칸 안에서만 가로로 밀린다(화면 전체 가로 넘침 없음) · 최소 폭 · 첫 열 줄바꿈 안 함.
 * 마크다운 그리기에 `components={{ table: ProseTable }}` 로 넘긴다. 그리기 도구가 넘기는 다른 속성(node 등)은 버린다.
 */
export function ProseTable({ children, label = '표' }: { children?: ReactNode; label?: string }) {
  return (
    <div className="lds-prose__table" role="region" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </div>
  )
}

/** 글 속 주소 → 링크 · `코드` → 코드 모양 · bullets 면 문장(또는 줄)마다 점 목록(하나면 그냥 글). */
export function RichText({
  text,
  links = true,
  code = true,
  bullets = false,
  split = 'sentence',
}: {
  text: string
  links?: boolean
  code?: boolean
  bullets?: boolean
  /** bullets 일 때 나누는 단위 — sentence(문장마다 · 기본) · line(줄마다 · 이미 줄로 나뉜 목록) */
  split?: 'sentence' | 'line'
}) {
  const byLine = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const parts = bullets ? (split === 'line' ? byLine : sentences(text)) : [text]
  if (parts.length > 1) {
    return (
      <ul className="lds-rich lds-rich--list">
        {parts.map((p, i) => (
          <li key={i}>
            <Inline text={p} links={links} code={code} />
          </li>
        ))}
      </ul>
    )
  }
  return (
    <p className="lds-rich">
      <Inline text={parts[0] ?? ''} links={links} code={code} />
    </p>
  )
}

// ── 안쪽 상자 ──
export type PanelTone = 'neutral' | 'info' | 'positive' | 'warning' | 'danger'

/** 카드 안의 테두리 상자 — 경고 · 이력 한 줄 · 사이트 한 줄. */
export function Panel({ tone = 'neutral', padding = 'md', children }: { tone?: PanelTone; padding?: 'md' | 'sm'; children: ReactNode }) {
  return <div className={cn('lds-panel', `lds-panel--${tone}`, padding === 'sm' && 'lds-panel--sm')}>{children}</div>
}

// ── 한 줄 폼 ──
/** 칸 · 선택 · 버튼을 넓은 화면에서 한 줄(아래 맞춤)로 · 폰은 쌓는다. 첫 칸이 남는 폭을 가진다. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="lds-field-row">{children}</div>
}
