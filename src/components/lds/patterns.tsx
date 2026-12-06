// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.16.0 — Lumpen Design System (LDS) 화면 패턴(1.1.0 M-074) · 입력 · 폼(1.2.0 M-078) · 섹션 · 상세 틀 · 목록 줄 옵션(1.10.0 M-088 §14-10) · 폼 묶음 · 글 칸(1.11.0 M-089) · 누르는 줄 · 줄 묶음(1.14.0 데스크 M-178 §14-13) · 숫자 · 시각 칸 · 표 줄 누르기 · 줄 톤 · 펼침 줄 · 두 줄 머리 · 히트맵 칸(1.16.0 §13-9). SSOT: lumpen-admin (위키 lds §10).
// 화면 단위 조합 기준 — 목록 틀 · 상세 틀 · 작업 버튼 줄 · 입력 칸 · 배지.
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만 · 서버 컴포넌트로 쓴다(상태 없음).
import type { ComponentType, CSSProperties, FormHTMLAttributes, InputHTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { Fragment } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Button } from './button'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

/** 링크 부품 — 기본은 <a>. Next 앱은 next/link 를 넘긴다(LDS 가 프레임워크에 묶이지 않게). */
type LinkLike = ComponentType<{ href: string; className?: string; children?: ReactNode; 'aria-current'?: 'page' | undefined }>

// ── 배지 ──
/** accent = 주 색 연한 바탕 + 주 색 글자 — 다섯 톤에 맞지 않는 앱 고유 상태(게시됨 · 활성 · §13-9) */
export type BadgeTone = 'neutral' | 'info' | 'positive' | 'warning' | 'danger' | 'accent'

/** color = 데이터 색(증권사 · 계열 대표 색 · §14-12) — 주면 tone 대신 그 색. 화면에서 색을 지어내지 않고 데이터가 가진 색만 넘긴다. */
export function Badge({ tone = 'neutral', color, title, children }: { tone?: BadgeTone; color?: { bg: string; fg: string }; title?: string; children: ReactNode }) {
  return (
    <span className={cn('lds-badge', !color && `lds-badge--${tone}`)} style={color ? { background: color.bg, color: color.fg } : undefined} title={title}>
      {children}
    </span>
  )
}

// ── 화면 머리(목록) ──
/** back = 제목 위 뒤로 가기(상세 틀 back 과 같은 모양 · 등록 · 편집 화면) · status = 제목 옆 배지(§13-9) */
export function PageHead({
  title,
  description,
  actions,
  back,
  status,
  linkAs: L = 'a' as unknown as LinkLike,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: { href: string; label: string } | undefined
  status?: ReactNode
  linkAs?: LinkLike | undefined
}) {
  return (
    <header className="lds-page-head">
      {back ? (
        <L href={back.href} className="lds-back">
          <span className="lds-chevron lds-chevron--left" aria-hidden="true" />
          {back.label}
        </L>
      ) : null}
      <div>
        {status ? (
          <div className="lds-page-head__title-row">
            <h1 className="lds-page-head__title">{title}</h1>
            {status}
          </div>
        ) : (
          <h1 className="lds-page-head__title">{title}</h1>
        )}
        {description ? <p className="lds-page-head__desc">{description}</p> : null}
      </div>
      {actions ? <div className="lds-page-head__actions">{actions}</div> : null}
    </header>
  )
}

// ── 목록 틀 ──
export type TabItem = { id: string; label: string; href: string; count?: number }

/** 탭 — 주소로 고른다(클라이언트 상태 없음). 현재 탭은 aria-current. */
export function ListTabs({ label, items, current, linkAs: L = 'a' as unknown as LinkLike }: { label: string; items: TabItem[]; current: string; linkAs?: LinkLike }) {
  return (
    <nav aria-label={label} className="lds-tabs">
      {items.map((t) => (
        <L key={t.id} href={t.href} className="lds-tab" aria-current={t.id === current ? 'page' : undefined}>
          {t.label}
          {t.count !== undefined ? <span className="lds-tab__count">{t.count}</span> : null}
        </L>
      ))}
    </nav>
  )
}

/** 줄 앞 색 막대(§14-12) — ListRow leading 에 넣는다. 색은 데이터 색(종목 · 계열)이라 값으로 받는다. */
export function MarkBar({ color }: { color: string }) {
  return <span className="lds-markbar" style={{ background: color }} aria-hidden="true" />
}

/** 목록 한 줄 — (앞자리) + 제목 + 보조 줄 + 오른쪽(상태 배지). href 가 있으면 줄 전체가 링크, 없으면 누르지 않는 줄. leading · 제목 ReactNode 는 §14-12. 🆕 §14-13 onClick = 줄 전체가 단추(클라이언트 화면에서만). */
export function ListRow({
  href,
  onClick,
  ariaLabel,
  title,
  meta,
  trailing,
  leading,
  aside,
  flush = false,
  dense = false,
  linkAs: L = 'a' as unknown as LinkLike,
}: {
  href?: string
  /** 🆕 §14-13 href 없이 줄 전체가 단추 — 그 자리에서 폼을 여는 줄. 함수라 클라이언트 화면에서만 */
  onClick?: () => void
  /** 🆕 §14-13 단추 줄의 화면 읽기 이름(없으면 줄 글자) */
  ariaLabel?: string
  /** 🆕 §14-12 카드 섹션 안에 넣을 때 — 좌우 여백 0(섹션 여백과 겹치지 않게) */
  flush?: boolean
  /** 🆕 §14-14 M-104 조밀한 줄 — 제목 · 보조 줄 글자 한 단계 작게 · 위아래 여백 줄임(폰 목록에서 이름이 잘릴 때) */
  dense?: boolean
  title: ReactNode
  meta?: ReactNode
  trailing?: ReactNode
  leading?: ReactNode
  /** 🆕 §14-14 줄 오른쪽, 링크 · 단추 밖 자리 — 고르기 · 단추를 둔다(링크 안에 두면 HTML 규칙 위반 · 누름이 겹친다) */
  aside?: ReactNode
  linkAs?: LinkLike
}) {
  // 단추 안에는 p · div 를 둘 수 없어(HTML 규칙) 단추 줄은 span 으로 같은 모양을 낸다
  const asButton = !href && onClick !== undefined
  const Box = asButton ? 'span' : 'div'
  const Line = asButton ? 'span' : 'p'
  const inner = (
    <>
      {leading ? <Box className="lds-row__leading">{leading}</Box> : null}
      <Box className="lds-row__main">
        <Line className={cn('lds-row__title', typeof title !== 'string' && 'lds-row__title--rich')} title={typeof title === 'string' ? title : undefined}>
          {title}
        </Line>
        {meta ? <Line className="lds-row__meta">{meta}</Line> : null}
      </Box>
      {trailing ? <Box className="lds-row__trailing">{trailing}</Box> : null}
    </>
  )
  const mods = cn(flush && 'lds-row--flush', dense && 'lds-row--dense')
  let row: ReactNode
  if (asButton)
    row = (
      <button type="button" className={cn('lds-row lds-row--button', mods)} onClick={onClick} aria-label={ariaLabel}>
        {inner}
      </button>
    )
  else if (!href) row = <div className={cn('lds-row lds-row--static', mods)}>{inner}</div>
  else
    row = (
      <L href={href} className={cn('lds-row', mods)}>
        {inner}
      </L>
    )
  if (!aside) return row
  return (
    <div className={cn('lds-row-wrap', flush && 'lds-row-wrap--flush')}>
      {row}
      <div className="lds-row__aside">{aside}</div>
    </div>
  )
}

/** 목록 화면 뼈대 — 머리 → (요약) → 탭 → 카드 안 줄들. 줄이 없으면 empty 글. */
export function ListFrame({
  title,
  description,
  actions,
  summary,
  tabs,
  empty = '아직 항목이 없어요',
  children,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  summary?: ReactNode
  tabs?: ReactNode
  empty?: string
  children: ReactNode[]
}) {
  return (
    <div className="lds-list">
      <PageHead title={title} description={description} actions={actions} />
      {summary}
      {tabs}
      <section className="lds-card">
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
    </div>
  )
}

// ── 상세 틀 ──
export type SectionTone = 'default' | 'accent' | 'warning'

/** 섹션 — level card(카드 한 장) · sub(카드 안 작은 제목 + 위 구분선). tone 은 왼쪽 굵은 선 · id 는 화면 안 이동 자리 · actions 는 머리 오른쪽. */
export function DetailSection({
  title,
  level = 'card',
  tone = 'default',
  id,
  actions,
  children,
}: {
  title: ReactNode
  level?: 'card' | 'sub'
  tone?: SectionTone
  id?: string
  actions?: ReactNode
  children: ReactNode
}) {
  const Heading = level === 'sub' ? 'h3' : 'h2'
  return (
    <section id={id} className={cn(level === 'sub' ? 'lds-subsection' : 'lds-section lds-card', tone !== 'default' && `lds-section--${tone}`)}>
      <div className="lds-section__head">
        <Heading className={level === 'sub' ? 'lds-subsection__title' : 'lds-section__title'}>{title}</Heading>
        {actions ? <div className="lds-section__actions">{actions}</div> : null}
      </div>
      <div className="lds-section__body">{children}</div>
    </section>
  )
}

/** 상세 화면 뼈대 — (뒤로) → 화면 이름(작게) → 내용 제목(크게) → 보조 줄 · 상태 → head 자리 → 섹션들 → 맨 아래 작업 버튼 줄. */
export function DetailFrame({
  eyebrow,
  title,
  meta,
  status,
  head,
  back,
  actions,
  linkAs: L = 'a' as unknown as LinkLike,
  children,
}: {
  eyebrow: string
  title: string
  meta?: ReactNode
  status?: ReactNode
  /** 제목 아래 머리 카드 안 자리 — 「지금 할 일」 알림 · 주의 줄 등 */
  head?: ReactNode
  back?: { href: string; label: string }
  actions?: ReactNode
  linkAs?: LinkLike
  children: ReactNode
}) {
  return (
    <div className="lds-detail">
      {back ? (
        <L href={back.href} className="lds-back">
          <span className="lds-chevron lds-chevron--left" aria-hidden="true" />
          {back.label}
        </L>
      ) : null}
      <header className="lds-detail__head lds-card">
        <p className="lds-detail__eyebrow">{eyebrow}</p>
        <h1 className="lds-detail__title">{title}</h1>
        {meta || status ? (
          <div className="lds-detail__sub">
            {status}
            {meta ? <span>{meta}</span> : null}
          </div>
        ) : null}
        {head ? <div className="lds-detail__extra">{head}</div> : null}
      </header>
      {children}
      {actions}
    </div>
  )
}

// ── 작업 버튼 줄 ──
/**
 * 핵심 버튼 자리 고정 — 화면 아래에 붙고(sticky) 주 버튼은 하나 · 언제나 맨 오른쪽(폰은 맨 아래 넓게).
 * 버튼을 자리(primary · secondary)로 받아 부르는 쪽이 순서를 바꾸지 못하게 한다.
 */
export function ActionBar({ primary, secondary, note }: { primary: ReactNode; secondary?: ReactNode; note?: ReactNode }) {
  return (
    <div role="group" aria-label="작업" className="lds-action-bar">
      {note ? <p className="lds-action-bar__note">{note}</p> : null}
      <div className="lds-action-bar__buttons">
        {secondary ? <div className="lds-action-bar__secondary">{secondary}</div> : null}
        <div className="lds-action-bar__primary">{primary}</div>
      </div>
    </div>
  )
}

// ── 입력 칸 ──
/** 이름 → 칸 → 도움말(또는 오류). 칸은 children 으로 받는다(.lds-input · .lds-select · .lds-textarea · AmountInput).
 *  필수 표시는 하지 않고 선택 항목에만 「선택」(위키 lds §14-2). */
export function Field({
  id,
  label,
  optional,
  help,
  error,
  children,
}: {
  id: string
  label: string
  optional?: boolean
  help?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  return (
    <div className={cn('lds-field', error ? 'lds-field--invalid' : null)}>
      <label htmlFor={id} className="lds-field__label">
        {label}
        {optional ? <span className="lds-field__optional">선택</span> : null}
      </label>
      {children}
      {error ? <p className="lds-field__error">{error}</p> : help ? <p className="lds-field__help">{help}</p> : null}
    </div>
  )
}

// ── 입력 · 폼 묶음 (1.2.0 · M-078) ──
type NativeInput = Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'>

/** 금액 칸 — 오른쪽 정렬 · 숫자 폭 고정 · 칸 안 오른쪽 단위(기본 「원」). */
export function AmountInput({ unit = '원', ...rest }: NativeInput & { unit?: string }) {
  return (
    <div className="lds-amount">
      <input {...rest} type="text" inputMode="numeric" className="lds-input" />
      <span className="lds-amount__unit" aria-hidden="true">
        {unit}
      </span>
    </div>
  )
}

/** 체크 — 22px 둥근 네모 · 고르면 주 색. 글자를 눌러도 체크된다. */
export function Checkbox({ label, ...rest }: NativeInput & { label: ReactNode }) {
  return (
    <label className="lds-check">
      <input {...rest} type="checkbox" />
      {label}
    </label>
  )
}

/** 폼 묶음(M-089) — 칸 · 버튼 사이 간격을 폼이 정한다. compact = 카드 안 작은 폼(간격 좁게). 나머지 속성(action · onSubmit)은 그대로. */
export function Form({ density = 'normal', ...rest }: Omit<FormHTMLAttributes<HTMLFormElement>, 'className'> & { density?: 'normal' | 'compact' }) {
  return <form {...rest} className={cn('lds-form', density === 'compact' && 'lds-form--compact')} />
}

/** 한 줄 글 칸(M-089) — .lds-input 을 화면이 직접 달지 않게. 이메일 · 주소 · 검색 종류만. */
export function TextInput({ type = 'text', ...rest }: NativeInput & { type?: 'text' | 'email' | 'url' | 'search' | 'tel' }) {
  return <input {...rest} type={type} className="lds-input" />
}

/** 🆕 §13-9 숫자 칸 — 진짜 number 칸이라 min · max · step 이 듣는다(화살표 키로 step 만큼). 소수 step(0.01 · any)이면 소수 자판, 정수면 숫자 자판.
 *  오른쪽 정렬 · 숫자 폭 고정 · unit 을 주면 칸 안 오른쪽 단위(AmountInput 과 같은 모양). 금액(원)은 AmountInput. */
export function NumberInput({
  unit,
  step,
  ...rest
}: Omit<NativeInput, 'step' | 'inputMode'> & { unit?: string | undefined; step?: number | 'any' | undefined }) {
  const decimal = step === 'any' || (step !== undefined && !Number.isInteger(step))
  return (
    <div className={cn('lds-amount', !unit && 'lds-amount--bare')}>
      <input {...rest} type="number" step={step} inputMode={decimal ? 'decimal' : 'numeric'} className="lds-input lds-input--number" />
      {unit ? (
        <span className="lds-amount__unit" aria-hidden="true">
          {unit}
        </span>
      ) : null}
    </div>
  )
}

/** 🆕 §13-9 시각 칸 — type=time · step 은 초(60 = 분 단위 · 기본) · min · max 도 「09:00」 꼴. */
export function TimeInput({ step, ...rest }: Omit<NativeInput, 'step'> & { step?: number | undefined }) {
  return <input {...rest} type="time" step={step} className="lds-input lds-input--time" />
}

/** 둘(몇) 중 고르기 — 알약 모양 칸 버튼. 라디오라 스크립트 없이 고른 쪽이 표시된다. */
export function Segmented({
  name,
  label,
  options,
  defaultValue,
  disabled,
  onChange,
}: {
  name: string
  label: string
  /** 🆕 §13-9 disabled = 그 칸만 못 고름(옅게) */
  options: readonly { value: string; label: string; disabled?: boolean | undefined }[]
  defaultValue?: string
  disabled?: boolean
  /** 고르면 알림(M-089) — 고른 값에 따라 다른 칸이 바뀌는 폼. 값은 여전히 폼(radio)이 쥔다. */
  onChange?: (value: string) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="lds-segmented" style={{ '--lds-seg-n': options.length } as CSSProperties}>
      {/* 흰 알약 하나가 고른 칸으로 미끄러진다(위키 lds §14-0) — 위치는 CSS :has() 가 정한다(상태 없음) */}
      <span className="lds-segmented__thumb" aria-hidden="true" />
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} disabled={disabled || o.disabled} onChange={onChange ? () => onChange(o.value) : undefined} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  )
}

/** 차변 · 대변 합계 줄 — 맞으면 「맞아요」 · 다르면 「N원 차이」. 금액은 원 단위 정수. */
export function BalanceTotal({ debit, credit }: { debit: number; credit: number }) {
  const diff = Math.abs(debit - credit)
  const won = (n: number) => `${n.toLocaleString('ko-KR')}원`
  return (
    <div className="lds-total" aria-live="polite">
      <span>
        차변 합 <strong>{won(debit)}</strong>
      </span>
      <span>
        대변 합 <strong>{won(credit)}</strong>
      </span>
      {diff === 0 ? <Badge tone="positive">맞아요</Badge> : <Badge tone="danger">{won(diff)} 차이</Badge>}
    </div>
  )
}

// ── 줄 묶음 (1.14.0 · 데스크 M-178 · 위키 lds §14-13) ──
/** 열 너비 — 이름으로 고른다(화면이 px 를 짓지 않게) */
const LINE_TRACKS = {
  medium: '140px',
  wide: 'minmax(0, 1.6fr)',
  fill: 'minmax(0, 1fr)',
  narrow: '88px',
  amount: '160px',
} as const
/** 폰 열 너비 — 개수 칸은 단위가 들어갈 만큼 · 금액은 글자 폭 */
const LINE_TRACKS_PHONE = { ...LINE_TRACKS, narrow: '84px', amount: 'max-content' } as const
export type LineColumn = { label?: string; width: keyof typeof LINE_TRACKS; align?: 'start' | 'end' }
export type LineItem = { key: string; cells: ReactNode[] }

/**
 * 줄 묶음 — 머리줄(넓은 화면) + 줄마다 칸들 + 빼기 단추 + 아래 「줄 추가」 옅은 단추 · 오른쪽 footer(합계 등).
 * phone: stack(기본 · 첫 칸 + 빼기가 첫 줄 · 나머지 쌓음 — 분개) · wrap(묶음 폭 340px 이상이면 한 줄 · 더 좁으면 마지막 칸 + 빼기만 아랫줄).
 * 🔴 onRemove · add.onClick 은 함수라 클라이언트 화면에서만 — 없으면 단추가 꺼진다(견본).
 */
export function LineGroup({
  columns,
  lines,
  phone = 'stack',
  onRemove,
  canRemove,
  removeLabel = '줄 지우기',
  add,
  footer,
}: {
  columns: LineColumn[]
  lines: LineItem[]
  phone?: 'stack' | 'wrap'
  onRemove?: (key: string) => void
  /** 줄마다 지울 수 있나(최소 줄 수 지키기 등) */
  canRemove?: (key: string) => boolean
  removeLabel?: string
  /** 있으면 아래 「줄 추가」 옅은 단추 */
  add?: { label?: string; onClick?: () => void; disabled?: boolean }
  footer?: ReactNode
}) {
  const phoneTracks = columns.map((c) => LINE_TRACKS_PHONE[c.width])
  const style = {
    '--lds-line-cols': columns.map((c) => LINE_TRACKS[c.width]).join(' '),
    '--lds-line-cols-phone': phoneTracks.join(' '),
    // 좁을 때 첫 줄 = 마지막 칸을 뺀 칸들(마지막 칸 + 빼기는 아랫줄)
    '--lds-line-cols-lead': phoneTracks.slice(0, -1).join(' ') || phoneTracks.join(' '),
  } as CSSProperties
  const hasHead = columns.some((c) => c.label)
  return (
    <div className="lds-line-group">
      {hasHead ? (
        <div className="lds-line-head" style={style} aria-hidden="true">
          {columns.map((c, i) => (
            <span key={i} data-align={c.align}>
              {c.label}
            </span>
          ))}
          <span />
        </div>
      ) : null}
      <ul className={`lds-lines lds-lines--${phone}`} style={style}>
        {lines.map((line) => (
          <li key={line.key} className="lds-line">
            {columns.map((c, i) => (
              <div key={i} className="lds-line__cell" data-width={c.width} data-align={c.align}>
                {line.cells[i]}
              </div>
            ))}
            <button
              type="button"
              className="lds-icon-btn lds-line__remove"
              aria-label={removeLabel}
              disabled={!onRemove || (canRemove ? !canRemove(line.key) : false)}
              onClick={onRemove ? () => onRemove(line.key) : undefined}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {add || footer ? (
        <div className="lds-line-group__foot">
          {add ? (
            <Button variant="weak" size="medium" disabled={add.disabled || !add.onClick} onClick={add.onClick}>
              {add.label ?? '줄 추가'}
            </Button>
          ) : (
            <span />
          )}
          {footer}
        </div>
      ) : null}
    </div>
  )
}

// ── 표 묶음 (1.2.0 · M-078 · 위키 lds §14-3) ──
export type TableColumn<R> = { key: string; label: string; num?: boolean; strong?: boolean; faint?: boolean; cell: (row: R) => ReactNode }
/** 🆕 §13-9 줄 톤 — 그 줄만 옅은 바탕(주 색 · 주의 · 위험). 없으면 기본 */
export type TableRowTone = 'accent' | 'warning' | 'danger'
/** 🆕 §13-9 두 줄 머리 — 열 머리 위 묶음 머리 한 줄. span 합 = 열 수(모자라면 남은 열은 빈 머리) · label 이 빈 글이면 묶음 없는 빈 칸 */
export type TableColumnGroup = { label: string; span: number }

function cellClass<R>(c: TableColumn<R>) {
  return cn(c.num && 'lds-num', c.strong && 'lds-strong', c.faint && 'lds-faint') || undefined
}

function GroupHead({ groups, columns }: { groups: TableColumnGroup[]; columns: number }) {
  const used = groups.reduce((n, g) => n + g.span, 0)
  return (
    <tr className="lds-table__group-row">
      {groups.map((g, i) =>
        g.label ? (
          <th key={`${g.label}-${i}`} scope="colgroup" colSpan={g.span}>
            {g.label}
          </th>
        ) : (
          <td key={`blank-${i}`} colSpan={g.span} />
        ),
      )}
      {used < columns ? <td colSpan={columns - used} /> : null}
    </tr>
  )
}

function TableHead<R>({ columns, groups, actions }: { columns: TableColumn<R>[]; groups?: TableColumnGroup[] | undefined; actions?: boolean }) {
  const total = columns.length + (actions ? 1 : 0)
  return (
    <thead>
      {groups && groups.length ? <GroupHead groups={groups} columns={total} /> : null}
      <tr>
        {columns.map((c) => (
          <th key={c.key} scope="col" className={c.num ? 'lds-num' : undefined}>
            {c.label}
          </th>
        ))}
        {actions ? (
          <th scope="col">
            <span className="lds-sr-only">작업</span>
          </th>
        ) : null}
      </tr>
    </thead>
  )
}

function TableFoot({ total }: { total?: ReactNode[] | undefined }) {
  if (!total) return null
  return (
    <tfoot>
      <tr>
        {total.map((t, i) => (
          <td key={i} className={i === 0 ? undefined : 'lds-num'}>
            {t}
          </td>
        ))}
      </tr>
    </tfoot>
  )
}

const toneClass = (tone: TableRowTone | undefined) => (tone ? `lds-table__row--${tone}` : undefined)
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"]'

/** 줄 누르기 — 줄 안 단추 · 링크를 누른 건 그쪽 몫(줄 누르기 건너뜀) · 키보드는 줄 자체에 초점일 때 Enter · Space */
function rowPress(run: () => void) {
  return {
    tabIndex: 0,
    onClick: (e: MouseEvent<HTMLTableRowElement>) => {
      const hit = (e.target as HTMLElement).closest(INTERACTIVE)
      if (hit && hit !== e.currentTarget && e.currentTarget.contains(hit)) return
      run()
    },
    onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => {
      if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
      e.preventDefault()
      run()
    },
  }
}

/** 펼침 줄 — 그 줄 아래 전체 폭(실패 이유 등). 같은 톤 */
function DetailRow({ span, tone, children }: { span: number; tone?: TableRowTone | undefined; children: ReactNode }) {
  return (
    <tr className={cn('lds-table__detail', toneClass(tone))}>
      <td colSpan={span}>
        <div className="lds-table__detail-body">{children}</div>
      </td>
    </tr>
  )
}

/**
 * 목록형 표 — 넓은 화면은 표(줄 전체가 링크) · 폰은 목록 줄(ListRow)로 접는다.
 * 폰에서 무엇을 보일지는 narrow 가 정한다(제목 · 보조 줄 · 오른쪽).
 * 🆕 §13-9 rowHref 선택(없으면 누르지 않는 줄 · onRowClick 이면 줄이 단추) · rowActions = 줄 끝 작업 자리(폰은 접힌 줄 오른쪽) · rowTone · rowDetail · groups.
 */
export function ListTable<R>({
  caption,
  columns,
  rows,
  rowKey,
  rowHref,
  onRowClick,
  rowActions,
  rowTone,
  rowDetail,
  groups,
  narrow,
  empty = '아직 항목이 없어요',
  linkAs: L = 'a' as unknown as LinkLike,
}: {
  caption: string
  columns: TableColumn<R>[]
  rows: R[]
  rowKey: (row: R) => string
  rowHref?: ((row: R) => string) | undefined
  /** 🆕 §13-9 rowHref 가 없을 때 줄 전체가 단추(모달 열기 등) — 함수라 클라이언트 화면에서만 */
  onRowClick?: ((row: R) => void) | undefined
  /** 🆕 §13-9 줄 끝 작업 단추 자리 — 줄 링크 위에 떠서 따로 눌린다 */
  rowActions?: ((row: R) => ReactNode) | undefined
  rowTone?: ((row: R) => TableRowTone | undefined) | undefined
  /** 🆕 §13-9 그 줄 아래 전체 폭 줄 — 없으면 null */
  rowDetail?: ((row: R) => ReactNode) | undefined
  groups?: TableColumnGroup[] | undefined
  narrow: (row: R) => { title: string; meta?: ReactNode; trailing?: ReactNode }
  empty?: string
  linkAs?: LinkLike
}) {
  if (rows.length === 0) return <p className="lds-list__empty">{empty}</p>
  const span = columns.length + (rowActions ? 1 : 0)
  const first = (r: R, c: TableColumn<R>) => {
    if (rowHref)
      return (
        <L href={rowHref(r)} className="lds-table__link">
          {c.cell(r)}
        </L>
      )
    if (onRowClick)
      return (
        <button type="button" className="lds-table__link lds-table__link--button" onClick={() => onRowClick(r)}>
          {c.cell(r)}
        </button>
      )
    return c.cell(r)
  }
  return (
    <>
      <div className="lds-table-list__wide">
        <table className={cn('lds-table lds-table--list', groups?.length && 'lds-table--grouped')}>
          <caption className="lds-sr-only">{caption}</caption>
          <TableHead columns={columns} groups={groups} actions={rowActions !== undefined} />
          <tbody>
            {rows.map((r) => {
              const tone = rowTone?.(r)
              const detail = rowDetail?.(r)
              return (
                <Fragment key={rowKey(r)}>
                  <tr className={toneClass(tone)}>
                    {columns.map((c, i) => (
                      <td key={c.key} className={cellClass(c)}>
                        {i === 0 ? first(r, c) : c.cell(r)}
                      </td>
                    ))}
                    {rowActions ? <td className="lds-table__actions">{rowActions(r)}</td> : null}
                  </tr>
                  {detail !== undefined && detail !== null && detail !== false ? (
                    <DetailRow span={span} tone={tone}>
                      {detail}
                    </DetailRow>
                  ) : null}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      <ul className="lds-list__body lds-table-list__narrow" aria-label={caption}>
        {rows.map((r) => {
          const tone = rowTone?.(r)
          const detail = rowDetail?.(r)
          const nav = rowHref ? { href: rowHref(r) } : onRowClick ? { onClick: () => onRowClick(r) } : {}
          const actions = rowActions?.(r)
          return (
            <li key={rowKey(r)} className={tone ? `lds-row-tone lds-row-tone--${tone}` : undefined}>
              <ListRow {...nav} {...(actions ? { aside: actions } : {})} linkAs={L} {...narrow(r)} />
              {detail !== undefined && detail !== null && detail !== false ? <div className="lds-row-detail">{detail}</div> : null}
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** 보고서형 표 — 폰에서도 표 그대로 가로로 밀고 첫 칸은 고정 · 맨 아래 합계 줄(첫 칸 = 이름).
 *  🆕 §13-9 onRowClick = 줄 누르기(Enter · Space · rowLabel = 화면 읽기 이름) · rowTone · rowDetail · groups. */
export function ReportTable<R>({
  caption,
  columns,
  rows,
  rowKey,
  total,
  onRowClick,
  rowLabel,
  rowTone,
  rowDetail,
  groups,
  empty = '아직 항목이 없어요',
}: {
  caption: string
  columns: TableColumn<R>[]
  rows: R[]
  rowKey: (row: R) => string
  total?: ReactNode[] | undefined
  /** 🆕 §13-9 줄을 누르면(상세 모달 등) — 함수라 클라이언트 화면에서만 */
  onRowClick?: ((row: R) => void) | undefined
  /** 🆕 §13-9 누르는 줄의 화면 읽기 이름(「○○ 자세히 보기」) */
  rowLabel?: ((row: R) => string) | undefined
  rowTone?: ((row: R) => TableRowTone | undefined) | undefined
  rowDetail?: ((row: R) => ReactNode) | undefined
  groups?: TableColumnGroup[] | undefined
  empty?: string
}) {
  if (rows.length === 0) return <p className="lds-list__empty">{empty}</p>
  return (
    <div className="lds-table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className={cn('lds-table lds-table--report', groups?.length && 'lds-table--grouped')}>
        <caption className="lds-sr-only">{caption}</caption>
        <TableHead columns={columns} groups={groups} />
        <tbody>
          {rows.map((r) => {
            const tone = rowTone?.(r)
            const detail = rowDetail?.(r)
            const press = onRowClick ? rowPress(() => onRowClick(r)) : {}
            const label = onRowClick && rowLabel ? rowLabel(r) : undefined
            return (
              <Fragment key={rowKey(r)}>
                <tr className={cn(toneClass(tone), onRowClick && 'lds-table__row--action') || undefined} aria-label={label} {...press}>
                  {columns.map((c) => (
                    <td key={c.key} className={cellClass(c)}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
                {detail !== undefined && detail !== null && detail !== false ? (
                  <DetailRow span={columns.length} tone={tone}>
                    {detail}
                  </DetailRow>
                ) : null}
              </Fragment>
            )
          })}
        </tbody>
        <TableFoot total={total} />
      </table>
    </div>
  )
}

// ── 히트맵 칸(🆕 §13-9 · 리텐션 코호트 표) ──
const HEAT_STEPS = 5

/** 0 ~ 1 값 → 다섯 단계(0 ~ 4). 범위 밖은 끝으로 · 숫자가 아니면 null */
export function heatStep(value: number): number | null {
  if (!Number.isFinite(value)) return null
  return Math.min(HEAT_STEPS - 1, Math.max(0, Math.floor(value * HEAT_STEPS)))
}

/** 표 칸 안 히트맵 — 주 색 옅은 바탕 → 주 색 다섯 단계 · 마지막 단계만 흰 글자. 글자(값)는 children 으로(색만으로 읽지 않게). */
export function HeatCell({ value, children }: { value: number | null; children: ReactNode }) {
  const step = value === null ? null : heatStep(value)
  return <span className={cn('lds-heat', step === null ? 'lds-heat--none' : `lds-heat--${step}`)}>{children}</span>
}

/** 번호는 지금 쪽 둘레로 최대 PAGE_WINDOW 개만 보인다(쪽이 많아도 한 줄). */
const PAGE_WINDOW = 5

function pageWindow(current: number, pages: number): number[] {
  const start = Math.max(1, Math.min(current - Math.floor(PAGE_WINDOW / 2), pages - PAGE_WINDOW + 1))
  return Array.from({ length: Math.min(PAGE_WINDOW, pages) }, (_, i) => start + i)
}

/** 쪽 넘기기 — 「1–20 / 134건」 + 이전 · 번호 · 다음. 주소로 넘긴다(상태 없음). 쪽 번호는 1부터. */
export function Pager({
  page,
  pageSize,
  total,
  hrefFor,
  linkAs: L = 'a' as unknown as LinkLike,
}: {
  page: number
  pageSize: number
  total: number
  hrefFor: (page: number) => string
  linkAs?: LinkLike
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), pages)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(current * pageSize, total)
  const edge = (target: number, label: string, off: boolean) =>
    off ? (
      <span className="lds-pager__page" aria-disabled="true">
        {label}
      </span>
    ) : (
      <L href={hrefFor(target)} className="lds-pager__page">
        {label}
      </L>
    )
  return (
    <nav aria-label="쪽 넘기기" className="lds-pager">
      <p className="lds-pager__count">
        {from}–{to} / {total.toLocaleString('ko-KR')}건
      </p>
      <div className="lds-pager__pages">
        {edge(current - 1, '이전', current === 1)}
        {pageWindow(current, pages).map((p) => (
          <L key={p} href={hrefFor(p)} className="lds-pager__page" aria-current={p === current ? 'page' : undefined}>
            {String(p)}
          </L>
        ))}
        {edge(current + 1, '다음', current === pages)}
      </div>
    </nav>
  )
}
