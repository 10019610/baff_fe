'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.6.0 — LDS 밑줄 탭(M-078 · 위키 lds §14-7): 같은 화면 안 구역 바꾸기. 주소가 바뀌는 거르기는 ListTabs(알약).
// 🔴 복붙 이식 대상: 외부 util import 금지 · 색은 lds.css 시맨틱 토큰만.
import { useCallback, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export type TabsItem = { id: string; label: string; count?: number; content: ReactNode }

const MOVE: Record<string, (i: number, n: number) => number> = {
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_i, n) => n - 1,
}

/** 고른 탭 밑 막대가 옆 탭으로 미끄러진다(§14-0). 키보드 좌우 · Home · End. value 를 주면 바깥이 고른다. */
export function Tabs({
  label,
  items,
  value,
  defaultValue,
  onChange,
}: {
  label: string
  items: TabsItem[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
}) {
  const [own, setOwn] = useState(defaultValue ?? items[0]?.id)
  const current = value ?? own
  const base = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)

  const choose = (id: string) => {
    if (value === undefined) setOwn(id)
    onChange?.(id)
  }

  const measure = useCallback(() => {
    // 막대 위치는 DOM 에 바로 쓴다(그리기 한 번 더 하지 않게) — 움직임은 CSS transition 이 맡는다
    const el = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    const bar = barRef.current
    if (!el || !bar) return
    bar.style.setProperty('--lds-utabs-x', `${el.offsetLeft}px`)
    bar.style.setProperty('--lds-utabs-w', `${el.offsetWidth}px`)
  }, [])
  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure, current])

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const move = MOVE[e.key]
    if (!move) return
    e.preventDefault()
    const next = items[move(index, items.length)]
    if (!next) return
    choose(next.id)
    document.getElementById(`${base}-tab-${next.id}`)?.focus()
  }

  const active = items.find((t) => t.id === current) ?? items[0]
  return (
    <div className="lds-utabs">
      <div ref={listRef} role="tablist" aria-label={label} className="lds-utabs__list">
        {items.map((t, i) => {
          const selected = t.id === active?.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${base}-tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel`}
              tabIndex={selected ? 0 : -1}
              className="lds-utabs__tab"
              onClick={() => choose(t.id)}
              onKeyDown={(e) => onKey(e, i)}
            >
              {t.label}
              {t.count !== undefined ? <span className="lds-utabs__count">{t.count}</span> : null}
            </button>
          )
        })}
        <span ref={barRef} className="lds-utabs__bar" aria-hidden="true" />
      </div>
      {active ? (
        <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${active.id}`} className="lds-utabs__panel" tabIndex={0}>
          {active.content}
        </div>
      ) : null}
    </div>
  )
}
