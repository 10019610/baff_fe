// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// M-111 reports 묶음 화면용 LDS 부품 · 옵션 — 위키 lds §13-8. 마지막에 클과장이 본 파일들로 합친다.
// 쓰는 화면: 리포트(손익 · 대차 · 매출 · 배당 · 수익분배) · 주주 · 배당 · 주주총회.
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만 · 상태 없음(함수 props 는 클라이언트 화면에서만).
import type { InputHTMLAttributes, ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Icon } from './icons'
import { PageHead } from './patterns'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

// ── 화면 틀 ──
/** 목록 · 보고서 화면 뼈대 — 머리(제목 · 설명 · 오른쪽 작업) → 탭 → 내용. 화면이 바깥 여백 · 간격을 짓지 않게. */
export function PageFrame({
  title,
  description,
  actions,
  nav,
  children,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  /** 머리 아래 탭 자리(ListTabs · LiveListTabs) */
  nav?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="lds-list lds-page-frame">
      <PageHead title={title} description={description} actions={actions} />
      {nav}
      {children}
    </div>
  )
}

/** 내용 위 한 줄 — 왼쪽 작은 제목 · 오른쪽 작업(내려받기 · 고르기). 폰은 쌓는다. */
export function Toolbar({ title, children }: { title?: ReactNode; children?: ReactNode }) {
  return (
    <div className="lds-section-bar">
      {title ? <h2 className="lds-section-bar__title">{title}</h2> : <span />}
      {children ? <div className="lds-section-bar__actions">{children}</div> : null}
    </div>
  )
}

/** 두 열 배치 — half = 반반 · main-side = 넓은 쪽 + 좁은 쪽. 넓은 화면에서만 나란히, 폰은 쌓는다. */
export function Columns({ layout = 'half', children }: { layout?: 'half' | 'main-side'; children: ReactNode }) {
  return <div className={cn('lds-columns', 'lds-columns--top', `lds-columns--${layout}`)}>{children}</div>
}

/** 세로 쌓기 — 카드 여러 장을 한 열에 목록 간격으로(Columns 한 칸 안 등). */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="lds-stack">{children}</div>
}

// ── 기간 넘기기 ──
/** 이전 · 기간 이름 · 다음 — 달 · 해를 한 칸씩 넘긴다. 이름이 바뀌면 화면 읽기에 알린다. */
export function PeriodStepper({
  label,
  onPrev,
  onNext,
  prevLabel = '이전 기간',
  nextLabel = '다음 기간',
}: {
  label: ReactNode
  onPrev?: () => void
  onNext?: () => void
  prevLabel?: string
  nextLabel?: string
}) {
  return (
    <div className="lds-stepper" role="group" aria-label="기간">
      <button type="button" className="lds-icon-btn lds-stepper__btn" aria-label={prevLabel} onClick={onPrev} disabled={!onPrev}>
        <Icon name="chevron-left" />
      </button>
      <p className="lds-stepper__label" aria-live="polite">
        {label}
      </p>
      <button type="button" className="lds-icon-btn lds-stepper__btn" aria-label={nextLabel} onClick={onNext} disabled={!onNext}>
        <Icon name="chevron-right" />
      </button>
    </div>
  )
}

// ── 숫자 카드 ──
export type StatCardTone = 'default' | 'positive' | 'danger'

/** 카드 한 장 숫자 — 이름 · 값(이미 모양 낸 글) · 옆 배지 · 아래 한 줄. tone 은 값 글자 색(좋음 · 나쁨). */
export function StatCard({
  label,
  value,
  tone = 'default',
  badge,
  note,
}: {
  label: string
  value: ReactNode
  tone?: StatCardTone
  badge?: ReactNode
  note?: ReactNode
}) {
  const toned = tone !== 'default' && `lds-statcard--${tone}`
  return (
    <div className={cn('lds-card lds-statcard', toned)}>
      <p className="lds-stat__label">{label}</p>
      <div className="lds-statcard__value-row">
        <p className="lds-stat__value lds-statcard__value">{value}</p>
        {badge}
      </div>
      {note ? <p className="lds-statcard__note">{note}</p> : null}
    </div>
  )
}

/** 숫자 카드 줄 — 폭에 맞춰 한 줄에 여러 장 · 폰은 쌓는다. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="lds-statgrid">{children}</div>
}

// ── 재무제표 표 ──
export type StatementRowKind = 'group' | 'line' | 'detail' | 'subtotal' | 'total'
type Depth = 0 | 1 | 2
const DEFAULT_DEPTH: Record<StatementRowKind, Depth> = { group: 0, line: 1, detail: 2, subtotal: 1, total: 0 }

export type StatementRow = {
  id: string
  label: ReactNode
  /** 숫자 칸들(이미 모양 낸 글) — columns 순서 · 없으면 빈 칸 */
  values?: ReactNode[]
  /** 칸마다 음수인가 — 참이면 빨강 글자 */
  negative?: boolean[]
  /** group = 묶음 머리 · line = 계정 줄 · detail = 아래 작은 줄 · subtotal = 소계(굵게 · 위 선) · total = 결과 줄(칠함) */
  kind?: StatementRowKind
  /** 들여쓰기 0 ~ 2 — 없으면 kind 기본값 */
  depth?: Depth
  /** total 줄 칠하기 — accent(영업이익 등) · positive(순이익 등) */
  tone?: 'accent' | 'positive'
  /** 있으면 첫 칸이 접기 단추 */
  onToggle?: () => void
  expanded?: boolean
}

/**
 * 재무제표형 표 — 손익계산서 · 대차대조표 · 월별 매출처럼 묶음 머리 · 들여쓴 계정 줄 · 소계 · 결과 줄이 섞인 표.
 * 보고서형 표(ReportTable)처럼 폰에서도 가로로 밀고 첫 칸은 고정.
 */
export function StatementTable({
  caption,
  label,
  columns,
  rows,
  empty = '아직 항목이 없어요',
}: {
  caption: string
  /** 첫 칸 머리(「계정과목」 · 「구분」) */
  label: string
  /** 숫자 칸 머리들 */
  columns: string[]
  rows: StatementRow[]
  empty?: string
}) {
  if (rows.length === 0) return <p className="lds-list__empty">{empty}</p>
  return (
    <div className="lds-table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="lds-table lds-table--report lds-statement">
        <caption className="lds-sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{label}</th>
            {columns.map((c) => (
              <th key={c} scope="col" className="lds-num">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const kind = r.kind ?? 'line'
            return (
              <tr key={r.id} className={cn('lds-statement__row', `lds-statement__row--${kind}`, r.tone && `lds-statement__row--${r.tone}`)}>
                <td className="lds-statement__label" data-depth={r.depth ?? DEFAULT_DEPTH[kind]}>
                  {r.onToggle ? (
                    <button type="button" className="lds-statement__toggle" aria-expanded={Boolean(r.expanded)} onClick={r.onToggle}>
                      <Icon name="chevron-down" size="small" className="lds-statement__chevron" />
                      {r.label}
                    </button>
                  ) : (
                    r.label
                  )}
                </td>
                {columns.map((c, i) => (
                  <td key={c} className={cn('lds-num', r.negative?.[i] && 'lds-statement__neg')}>
                    {r.values?.[i] ?? null}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── 입력 ──
type NativeInput = Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'>
const PERIOD_TYPE = { month: 'month', year: 'number', datetime: 'datetime-local' } as const

/** 기간 칸 — month = 「2026-03」 달 · year = 해 숫자 · datetime = 날짜 + 시각. 모양은 글 칸과 같다. */
export function PeriodInput({ kind, ...rest }: NativeInput & { kind: keyof typeof PERIOD_TYPE }) {
  return <input {...rest} type={PERIOD_TYPE[kind]} inputMode={kind === 'year' ? 'numeric' : undefined} className="lds-input" />
}

/** 칸 묶음 — 이름이 묶음 전체에 붙는 칸(둘 중 고르기 · 체크 여러 개). layout inline = 가로로 늘어놓기. */
export function FieldSet({
  legend,
  help,
  layout = 'stack',
  children,
}: {
  legend: string
  help?: ReactNode
  layout?: 'stack' | 'inline'
  children: ReactNode
}) {
  return (
    <fieldset className="lds-field lds-fieldset">
      <legend className="lds-field__label">{legend}</legend>
      <div className={cn('lds-fieldset__body', `lds-fieldset__body--${layout}`)}>{children}</div>
      {help ? <p className="lds-field__help">{help}</p> : null}
    </fieldset>
  )
}

// ── 글 ──
/** 표 아래 작은 주석 줄들 — 「참고용이에요」 같은 단서. */
export function Footnotes({ items }: { items: ReactNode[] }) {
  return (
    <ul className="lds-footnotes">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}

/** 종이 문서 미리보기 — 가운데 제목 · 본문 조각들(조각 사이 선) · 오른쪽 맺음(날짜 · 서명). 의사록 · 확인서. */
export function DocSheet({ title, parts, closing }: { title: string; parts: ReactNode[]; closing?: ReactNode }) {
  return (
    <article className="lds-docsheet">
      <h3 className="lds-docsheet__title">{title}</h3>
      {parts.map((p, i) => (
        <div key={i} className="lds-docsheet__part">
          {p}
        </div>
      ))}
      {closing ? <div className="lds-docsheet__closing">{closing}</div> : null}
    </article>
  )
}

/** 표 카드 — 카드 한 장 안에 표 하나. 제목이 있으면 머리 줄(제목 · 오른쪽 작업) · 없으면 표만. */
export function TableCard({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="lds-card lds-table-card">
      {title ? (
        <div className="lds-section__head lds-table-card__head">
          <h2 className="lds-section__title">{title}</h2>
          {actions ? <div className="lds-section__actions">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

/** 차트 카드 — 카드 한 장 안에 차트(제목은 차트가 가진다) · 위아래 쌓는 내용은 섹션 간격으로. */
export function ChartCard({ children }: { children: ReactNode }) {
  return <section className="lds-card lds-chart-card">{children}</section>
}
