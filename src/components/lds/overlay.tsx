'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.6.0 — LDS 접기 · 모달(M-078 · 위키 lds §14-6): 접기(Disclosure) · 모달(Modal) · 확인 창(ConfirmDialog · confirm() 대신). 접기 열림 알림 · 넓은 모달(1.6.0 §13-9).
// 🔴 복붙 이식 대상: 외부 util import 금지 · 색은 lds.css 시맨틱 토큰만.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { Button } from './button'
import { usePresence } from './motion'

// ── 접기 ──
/** 카드 한 장 — 머리 줄(제목 · 요약 · 화살표)을 누르면 몸이 높이째 스르륵 펴지고 접힌다. 접힌 몸은 inert. */
export function Disclosure({
  title,
  summary,
  defaultOpen = false,
  variant = 'card',
  open: openProp,
  onOpenChange,
  children,
}: {
  title: ReactNode
  summary?: ReactNode
  defaultOpen?: boolean
  /** card = 카드 한 장 · inline = 카드 안 작은 접기(M-088 §14-10) */
  variant?: 'card' | 'inline'
  /** 🆕 §13-9 제어형 — 주면 화면이 열림을 쥔다(onOpenChange 로 바꾼다) */
  open?: boolean | undefined
  /** 🆕 §13-9 머리를 누를 때마다 다음 열림 상태로 알림(펼칠 때 내용 불러오기 등) */
  onOpenChange?: ((open: boolean) => void) | undefined
  children: ReactNode
}) {
  const [inner, setInner] = useState(defaultOpen)
  const open = openProp ?? inner
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInner(next)
    onOpenChange?.(next)
  }
  const panelId = useId()
  return (
    <section className={variant === 'inline' ? 'lds-disclosure lds-disclosure--inline' : 'lds-disclosure lds-card'} data-open={open || undefined}>
      <button type="button" className="lds-disclosure__head" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
        <span className="lds-disclosure__title">{title}</span>
        {summary ? <span className="lds-disclosure__summary">{summary}</span> : null}
        <span className="lds-chevron" aria-hidden="true" />
      </button>
      <div id={panelId} className="lds-disclosure__panel" inert={!open || undefined}>
        <div className="lds-disclosure__clip">
          <div className="lds-disclosure__body">{children}</div>
        </div>
      </div>
    </section>
  )
}

// ── 모달 ──
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusables(root: HTMLElement | null): HTMLElement[] {
  return root ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)) : []
}

/** 넓은 화면 = 가운데 카드 · 폰 = 아래에서 올라오는 시트. 열면 첫 칸에 초점 · Tab 은 창 안에서 돌고 · 닫히면 연 자리로 초점이 돌아간다.
 *  dismissible=false 면 바깥 · Esc 로 닫히지 않는다(저장 중 등). */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  primary,
  secondary,
  dismissible = true,
  size = 'default',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  primary?: ReactNode
  secondary?: ReactNode
  dismissible?: boolean
  /** 🆕 §13-9 wide = 넓은 화면 최대 720(모달 안 표 · 두 칸 폼) · 폰은 그대로 아래 시트 전체 폭 */
  size?: 'default' | 'wide' | undefined
}) {
  const presence = usePresence(open)
  const panelRef = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    if (!open) return
    returnTo.current = document.activeElement as HTMLElement | null
    const first = focusables(panelRef.current)[0] ?? panelRef.current
    first?.focus()
    return () => returnTo.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open || !dismissible) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, dismissible, onClose])

  if (!presence) return null

  const trapTab = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return
    const list = focusables(panelRef.current)
    if (!list.length) return
    const first = list[0]
    const last = list[list.length - 1]
    if (!first || !last) return
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const closing = presence === 'closing'
  return (
    <div className="lds-modal">
      <div className="lds-modal__backdrop" data-state={presence} aria-hidden="true" onClick={dismissible ? onClose : undefined} />
      <div
        ref={panelRef}
        className={size === 'wide' ? 'lds-modal__panel lds-modal__panel--wide' : 'lds-modal__panel'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        data-state={presence}
        tabIndex={-1}
        aria-hidden={closing || undefined}
        inert={closing || undefined}
        onKeyDown={trapTab}
      >
        <h2 id={titleId} className="lds-modal__title">
          {title}
        </h2>
        {description ? (
          <p id={descId} className="lds-modal__desc">
            {description}
          </p>
        ) : null}
        {children ? <div className="lds-modal__body">{children}</div> : null}
        {primary || secondary ? (
          <div className="lds-modal__actions">
            {secondary}
            {primary}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** 확인 창 — confirm() 대신. 제목 = 묻는 말 · 설명 = 무엇이 남고 사라지는지 · 버튼 = 「취소」 + 행동 이름. 되돌릴 수 없으면 destructive(빨강). */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = '취소',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: ReactNode
  description?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      dismissible={!busy}
      secondary={
        <Button color="light" size="large" display="block" disabled={busy} onClick={onCancel}>
          {cancelLabel}
        </Button>
      }
      primary={
        <Button color={destructive ? 'danger' : 'primary'} size="large" display="block" loading={busy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      }
    />
  )
}
