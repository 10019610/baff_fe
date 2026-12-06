// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// M-111 finance 묶음 화면용 LDS 부품 · 옵션 — 위키 lds §13-8. 마지막에 클과장이 본 파일들로 합친다.
// 화면 뼈대(쌓기 · 열 나누기 · 카드 · 가로 줄) · 거르기 줄 · 검색 칸 · 그 자리 쪽 넘기기 · 지울 수 있는 태그 · 줄바꿈을 살린 글 · 글자 수.
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 시맨틱 토큰만(lds-parts-finance.css) · 상태(훅) 없음 — 서버 화면에서도 쓴다.
import type { InputHTMLAttributes, ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Icon } from './icons'
import type { TextSize, TextTone } from './content'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

/** 시험용 data-* 속성만 그대로 넘긴다(꾸밈 className 은 받지 않는다) */
type DataAttrs = { [key: `data-${string}`]: string | undefined }

// ── 화면 쌓기 ──
/** 화면 본문 — 부품을 위에서 아래로 같은 간격으로 쌓는다. list = 목록 · 대시보드 폭 · content = 입력 · 상세 폭. 바깥 여백은 AppShell 이 맡는다. */
export function PageStack({ width = 'list', children }: { width?: 'list' | 'content'; children: ReactNode }) {
  return <div className={cn('lds-page-stack', `lds-page-stack--${width}`)}>{children}</div>
}

// ── 열 나누기 ──
export type ColumnsLayout = 'half' | 'thirds' | 'wide-narrow' | 'quarter' | 'tiles'

/**
 * 넓은 화면에서 칸을 나란히 · 폰은 한 열로 쌓는다.
 * half = 반반 · thirds = 셋(폼 기본 정보 · 768px 부터) · wide-narrow = 3 : 2 · quarter = 넷(숫자 칸 줄 · 폰 둘) · tiles = 넓으면 넷 · 폰 둘(달 · 상태 칸 모음).
 */
export function Columns({ layout = 'half', children }: { layout?: ColumnsLayout; children: ReactNode }) {
  return <div className={cn('lds-columns', `lds-columns--${layout}`)}>{children}</div>
}

// ── 카드 ──
/**
 * 제목 없는 카드 한 장 — 숫자 칸 · 차트 · 입력 줄을 담는다. 안쪽 부품 사이 간격은 카드가 정한다. 제목이 있으면 DetailSection.
 * padding none = 안쪽 여백 없음(표 · 목록 줄이 카드 끝까지 닿게).
 */
export function Card({ label, padding = 'md', children, ...data }: { label?: string; padding?: 'md' | 'none'; children: ReactNode } & DataAttrs) {
  return (
    <section {...data} aria-label={label} className={cn('lds-card lds-card-box', padding === 'none' && 'lds-card-box--flush')}>
      {children}
    </section>
  )
}

// ── 세로 쌓기 ──
/** 카드 · 안쪽 상자(Panel) 안에서 부품을 위아래로 쌓는다 — 간격은 sm(8) · md(12) 둘 중 고른다. */
export function Stack({ gap = 'md', children }: { gap?: 'sm' | 'md'; children: ReactNode }) {
  return <div className={cn('lds-stack', `lds-stack--${gap}`)}>{children}</div>
}

// ── 가로 줄 ──
/** 부품을 가로로 늘어놓는다(버튼 묶음 · 글 + 배지 · 태그 모음). 좁으면 다음 줄로 넘긴다. between = 양 끝으로 벌림. */
export function Inline({
  justify = 'start',
  align = 'center',
  children,
}: {
  justify?: 'start' | 'between' | 'end'
  align?: 'start' | 'center'
  children: ReactNode
}) {
  return <div className={cn('lds-inline', `lds-inline--${justify}`, `lds-inline--align-${align}`)}>{children}</div>
}

// ── 줄바꿈을 살린 글 ──
/** 사람이 적은 글 그대로 — 줄바꿈 · 공백을 살리고 긴 낱말은 칸 안에서 끊는다. 마크다운으로 그리지 않는다(믿을 수 없는 글). 톤 · 크기는 Text 와 같다. */
export function PlainText({ tone = 'default', size = 'body', children }: { tone?: TextTone; size?: TextSize; children: ReactNode }) {
  return <p className={cn('lds-text', `lds-text--${tone}`, `lds-text--size-${size}`, 'lds-plain-text')}>{children}</p>
}

// ── 글자 수 ──
/** 「120 / 2,000」 — 넘으면 빨강 · 화면 읽기는 넘을 때만 알림. 값을 부르는 쪽이 쥐는 칸(보낸 뒤 비우는 칸)에 쓴다. */
export function CharCount({ count, max, ...data }: { count: number; max: number } & DataAttrs) {
  const over = count > max
  return (
    <p {...data} className={cn('lds-textarea__count', over && 'lds-textarea__count--over')} aria-live={over ? 'polite' : 'off'}>
      {count.toLocaleString('ko-KR')} / {max.toLocaleString('ko-KR')}
    </p>
  )
}

// ── 거르기 줄 ──
/**
 * 표 위 한 줄 — 기간(시작 ~ 끝) · 고르기 · 검색 칸 · 버튼. 폰은 세로로 쌓는다(§14-3).
 * 칸은 부르는 쪽이 넣는다(주소 폼이든 그 자리 상태든) — 이 부품은 자리만 고정한다.
 */
export function FilterBar({
  label,
  range,
  picks,
  search,
  actions,
}: {
  label: string
  range?: [ReactNode, ReactNode]
  picks?: ReactNode[]
  search?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div role="group" aria-label={label} className="lds-filter">
      {range ? (
        <div className="lds-filter__range">
          {range[0]}
          <span aria-hidden="true">~</span>
          {range[1]}
        </div>
      ) : null}
      {(picks ?? []).map((p, i) => (
        <div key={i} className="lds-filter__pick">
          {p}
        </div>
      ))}
      {search ?? null}
      {actions ? <div className="lds-filter__buttons">{actions}</div> : null}
    </div>
  )
}

/** 검색 칸(그 자리 거르기) — 왼쪽 돋보기 · 높이 48. 주소로 찾는 칸은 SearchBox. 이름은 aria-label 로 준다. */
export function SearchInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'>) {
  return (
    <div className="lds-search">
      <input {...props} type="search" className="lds-input" />
    </div>
  )
}

// ── 그 자리 쪽 넘기기 ──
/** 번호는 지금 쪽 둘레로 최대 PAGE_WINDOW 개(Pager 와 같음) */
const PAGE_WINDOW = 5

/** 쪽 넘기기(그 자리 상태) — Pager 와 같은 모양 · 주소 대신 onPage 로 넘긴다. 함수라 클라이언트 화면에서만. 쪽 번호는 1부터. */
export function StatePager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), pages)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(current * pageSize, total)
  const start = Math.max(1, Math.min(current - Math.floor(PAGE_WINDOW / 2), pages - PAGE_WINDOW + 1))
  const numbers = Array.from({ length: Math.min(PAGE_WINDOW, pages) }, (_, i) => start + i)
  return (
    <nav aria-label="쪽 넘기기" className="lds-pager">
      <p className="lds-pager__count">
        {from}–{to} / {total.toLocaleString('ko-KR')}건
      </p>
      <div className="lds-pager__pages">
        <button type="button" className="lds-pager__page" disabled={current === 1} onClick={() => onPage(current - 1)}>
          이전
        </button>
        {numbers.map((p) => (
          <button key={p} type="button" className="lds-pager__page" aria-current={p === current ? 'page' : undefined} onClick={() => onPage(p)}>
            {String(p)}
          </button>
        ))}
        <button type="button" className="lds-pager__page" disabled={current === pages} onClick={() => onPage(current + 1)}>
          다음
        </button>
      </div>
    </nav>
  )
}

// ── 지울 수 있는 태그 ──
/** 알약 태그 하나 — onRemove 가 있으면 오른쪽 × 단추(화면 읽기 이름 = 「<이름> 지우기」). 여럿은 Inline 으로 늘어놓는다. */
export function TagChip({ label, onRemove, disabled }: { label: string; onRemove?: () => void; disabled?: boolean }) {
  return (
    <span className="lds-tag-chip">
      {label}
      {onRemove ? (
        <button type="button" className="lds-tag-chip__remove" onClick={onRemove} disabled={disabled} aria-label={`${label} 지우기`}>
          <Icon name="x" size="small" />
        </button>
      ) : null}
    </span>
  )
}
