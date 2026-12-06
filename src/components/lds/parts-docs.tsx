// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// M-111 docs 묶음(인보이스 · 프로젝트) 화면용 LDS 부품 · 옵션 — 위키 lds §13-8. 마지막에 클과장이 본 파일들로 합친다.
// 화면 쌓기 틀(PageStack) · 카드(Card) · 칸 격자 열 수(FieldGrid) · 그 자리 검색칸(SearchField) · 그 자리 쪽 넘기기(ButtonPager).
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만. 상태 없음 — 값 · 함수는 부르는 쪽(클라이언트 화면)이 쥔다.
import type { ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { Icon } from './icons'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

// ── 화면 쌓기 틀 ──
/** 화면 머리 → 거르기 → 카드 → 쪽 넘기기처럼 부품을 세로로 쌓는 틀. list = 목록 폭 · detail = 상세 폭(ListFrame · DetailFrame 과 같은 폭 · 간격). */
export function PageStack({ width = 'list', children }: { width?: 'list' | 'detail'; children: ReactNode }) {
  return <div className={width === 'detail' ? 'lds-detail' : 'lds-list'}>{children}</div>
}

// ── 쌓기 ──
/** 카드 · 탭 안에서 부품(섹션 · 알림 · 접기)을 세로로 쌓는다 — 간격은 detail(상세 틀 섹션 사이와 같음) · list(목록 틀과 같음). */
export function Stack({ gap = 'detail', children }: { gap?: 'detail' | 'list'; children: ReactNode }) {
  return <div className={cn('lds-stack', `lds-stack--${gap}`)}>{children}</div>
}

// ── 카드 ──
/** 제목 없는 카드 한 장 — 표 · 목록을 담는다. 제목이 있으면 DetailSection. */
export function Card({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <section className="lds-card" aria-label={label}>
      {children}
    </section>
  )
}

// ── 줄 목록 ──
/** ListRow 여러 줄을 카드 · 섹션 안에 쌓는다(줄 사이 선). ListFrame 이 아닌 자리(섹션 안 첨부 목록 등)용. */
export function RowList({ label, children }: { label: string; children: ReactNode[] }) {
  return (
    <ul aria-label={label} className="lds-list__body">
      {children.map((row, i) => (
        <li key={i}>{row}</li>
      ))}
    </ul>
  )
}

// ── 칸 격자 ──
/** 칸(Field)을 넓은 화면에서 columns 열로 · 폰은 한 열. 기본 3열(lds-form-grid). */
export function FieldGrid({ columns = 3, children }: { columns?: 1 | 2 | 3; children: ReactNode }) {
  return <div className={cn('lds-form-grid', columns !== 3 && `lds-form-grid--${columns}`)}>{children}</div>
}

// ── 그 자리 검색칸 ──
/** SearchBox(주소로 찾기)와 같은 모양 — 글을 칠 때마다 바로 거르는 화면용. 값은 부르는 쪽이 쥔다. 글이 있으면 오른쪽 × 로 지운다. */
export function SearchField({
  value,
  onChange,
  placeholder = '검색',
  label = '검색',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
}) {
  return (
    <div role="search" className="lds-searchbox">
      <span className="lds-searchbox__icon" aria-hidden="true">
        <Icon name="search" />
      </span>
      <input
        className="lds-searchbox__input"
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        enterKeyHint="search"
        onChange={(e) => onChange(e.target.value)}
      />
      {value ? (
        <button type="button" className="lds-searchbox__clear" onClick={() => onChange('')}>
          <Icon name="x" size="small" label="검색어 지우기" />
        </button>
      ) : null}
    </div>
  )
}

// ── 그 자리 쪽 넘기기 ──
/** 번호는 지금 쪽 둘레로 최대 PAGE_WINDOW 개(Pager 와 같음) */
const PAGE_WINDOW = 5

function pageWindow(current: number, pages: number): number[] {
  const start = Math.max(1, Math.min(current - Math.floor(PAGE_WINDOW / 2), pages - PAGE_WINDOW + 1))
  return Array.from({ length: Math.min(PAGE_WINDOW, pages) }, (_, i) => start + i)
}

/** Pager(주소로 넘김)와 같은 모양 — 화면 안에서 거른 목록을 그 자리에서 넘긴다. 쪽 번호는 1부터. */
export function ButtonPager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), pages)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(current * pageSize, total)
  const edge = (target: number, label: string, off: boolean) => (
    <button type="button" className="lds-pager__page" disabled={off} aria-disabled={off || undefined} onClick={() => onPage(target)}>
      {label}
    </button>
  )
  return (
    <nav aria-label="쪽 넘기기" className="lds-pager">
      <p className="lds-pager__count">
        {from}–{to} / {total.toLocaleString('ko-KR')}건
      </p>
      <div className="lds-pager__pages">
        {edge(current - 1, '이전', current === 1)}
        {pageWindow(current, pages).map((p) => (
          <button key={p} type="button" className="lds-pager__page" aria-current={p === current ? 'page' : undefined} onClick={() => onPage(p)}>
            {String(p)}
          </button>
        ))}
        {edge(current + 1, '다음', current === pages)}
      </div>
    </nav>
  )
}
