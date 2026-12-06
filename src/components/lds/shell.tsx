'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.11.0 — LDS 공통 틀(M-078 · 위키 lds §14-5): 틀(왼쪽 메뉴 · 폰 머리말 · 서랍) · 스테이지 띠 · 알림 · 잠깐 알림.
// 🔴 복붙 이식 대상: 외부 util import 금지 · 색은 lds.css 시맨틱 토큰만 · 아이콘은 밖에서 넘긴다(아이콘 묶음 전).
import { useEffect, useId, useState, type ComponentType, type MouseEvent, type ReactNode } from 'react'
import { clsx } from 'clsx'

import { Icon, type IconName } from './icons'
import { usePresence } from './motion'

/** 링크 부품 — 기본은 <a>. Next 앱은 next/link 를 넘긴다. */
type LinkLike = ComponentType<{
  href: string
  className?: string
  children?: ReactNode
  'aria-current'?: 'page' | undefined
  onClick?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined
}>

export type NavLeaf = { href: string; label: string; icon?: ReactNode }
export type NavItem = NavLeaf & { children?: NavLeaf[] }
export type NavGroup = { label: string; items: NavItem[] }
export type ShellUser = { name: string; role: string; action?: ReactNode }

const TOAST_MS = 3000

function isCurrent(href: string, current: string): boolean {
  return current === href || current.startsWith(`${href}/`)
}

// ── 왼쪽 메뉴 ──
function NavRow({ item, current, linkAs: L, onNavigate }: { item: NavItem; current: string; linkAs: LinkLike; onNavigate?: (() => void) | undefined }) {
  const inside = item.children?.some((c) => isCurrent(c.href, current)) ?? false
  const [open, setOpen] = useState(inside)
  const listId = useId()
  if (!item.children?.length) {
    const here = isCurrent(item.href, current)
    return (
      <li>
        <L href={item.href} className="lds-nav__link" aria-current={here ? 'page' : undefined} onClick={onNavigate}>
          {item.icon ? <span className="lds-nav__icon" aria-hidden="true">{item.icon}</span> : null}
          <span className="lds-nav__label">{item.label}</span>
        </L>
      </li>
    )
  }
  return (
    <li>
      <button type="button" className="lds-nav__link" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
        {item.icon ? <span className="lds-nav__icon" aria-hidden="true">{item.icon}</span> : null}
        <span className="lds-nav__label">{item.label}</span>
        <span className="lds-chevron" aria-hidden="true" />
      </button>
      {open ? (
        <ul id={listId} className="lds-nav__sublist">
          {item.children.map((c) => (
            <NavRow key={c.href} item={c} current={current} linkAs={L} onNavigate={onNavigate} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function SideNav({
  brand,
  groups,
  current,
  user,
  linkAs,
  onNavigate,
}: {
  brand: ReactNode
  groups: NavGroup[]
  current: string
  user?: ShellUser | undefined
  linkAs: LinkLike
  onNavigate?: (() => void) | undefined
}) {
  return (
    <nav className="lds-nav" aria-label="메뉴">
      <div className="lds-nav__brand">{brand}</div>
      <div className="lds-nav__scroll">
        {groups.map((g) => (
          <section key={g.label}>
            <p className="lds-nav__group">{g.label}</p>
            <ul className="lds-nav__list">
              {g.items.map((item) => (
                <NavRow key={item.href} item={item} current={current} linkAs={linkAs} onNavigate={onNavigate} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {user ? (
        <div className="lds-nav__foot">
          <div className="lds-user">
            <span className="lds-user__avatar" aria-hidden="true">{user.name.charAt(0)}</span>
            <span className="lds-user__text">
              <span className="lds-user__name">{user.name}</span>
              <span className="lds-user__role">{user.role}</span>
            </span>
            {user.action}
          </div>
        </div>
      ) : null}
    </nav>
  )
}

/** 틀 — 넓은 틀(900px 이상)은 왼쪽 메뉴, 좁은 틀은 위 머리말 + 왼쪽에서 밀려 나오는 서랍.
 *  폭은 화면이 아니라 틀 폭으로 가른다(컨테이너 쿼리). */
export function AppShell({
  brand,
  groups,
  current,
  title,
  user,
  stage,
  linkAs = 'a' as unknown as LinkLike,
  viewport = false,
  children,
}: {
  brand: ReactNode
  groups: NavGroup[]
  current: string
  title: string
  user?: ShellUser | undefined
  stage?: ReactNode
  linkAs?: LinkLike
  /** 실제 앱 — 화면 높이를 꽉 채우고 본문만 스크롤한다(견본 액자는 끈 채로 부모 높이를 따른다). */
  viewport?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const presence = usePresence(open)
  const close = () => setOpen(false)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  const nav = { brand, groups, current, user, linkAs }
  return (
    <div className={clsx('lds-shell', viewport && 'lds-shell--viewport')}>
      {stage}
      <div className="lds-shell__body">
        <header className="lds-shell__top">
          <button type="button" className="lds-shell__menu-btn" aria-label="메뉴 열기" aria-expanded={open} onClick={() => setOpen(true)}>
            <span className="lds-burger" aria-hidden="true" />
          </button>
          <span className="lds-shell__title">{title}</span>
        </header>
        <aside className="lds-shell__side">
          <SideNav {...nav} />
        </aside>
        {presence ? (
          <>
            <div className="lds-shell__backdrop" data-state={presence} onClick={close} aria-hidden="true" />
            <div
              className="lds-shell__drawer"
              role="dialog"
              aria-modal="true"
              aria-label="메뉴"
              data-state={presence}
              aria-hidden={presence === 'closing' || undefined}
              inert={presence === 'closing' || undefined}
            >
              <SideNav {...nav} onNavigate={close} />
            </div>
          </>
        ) : null}
        <main className="lds-shell__main">{children}</main>
      </div>
    </div>
  )
}

/** 스테이지 띠 — 스테이지 · 미리보기 사이트에서만 맨 위에(운영에는 넣지 않는다). */
export function StageBand({ commit, children = '스테이지 화면이에요 · 시험 DB라 운영 데이터가 아니에요' }: { commit?: string; children?: ReactNode }) {
  return (
    <div className="lds-stage" role="note">
      <span>{children}</span>
      {commit ? <span className="lds-stage__commit">{commit.slice(0, 7)}</span> : null}
    </div>
  )
}

export type NoticeTone = 'info' | 'positive' | 'warning' | 'danger'

/** 화면 안에 머무는 알림 — 문제(danger)만 화면 읽기에 바로 알린다. */
export function Notice({ tone = 'info', title, children, action }: { tone?: NoticeTone; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={clsx('lds-callout', `lds-callout--${tone}`)} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="lds-callout__dot" aria-hidden="true" />
      <div className="lds-callout__text">
        <p className="lds-callout__title">{title}</p>
        {children ? <div className="lds-callout__body">{children}</div> : null}
        {action ? <div className="lds-callout__action">{action}</div> : null}
      </div>
    </div>
  )
}

export type ToastTone = 'default' | 'positive' | 'warning' | 'danger'

/** 잠깐 알림 — 아래에서 올라와 3초 뒤 내려가며 사라진다(alert() 대신). 알림 자리는 늘 두어 화면 읽기가 놓치지 않게.
 *  tone 은 왼쪽 점 색 · persistent 면 저절로 닫히지 않고 닫기 버튼이 붙는다(실패를 놓치지 않게 · M-088 §14-10). */
export function Toast({
  open,
  onClose,
  children,
  duration = TOAST_MS,
  tone = 'default',
  persistent = false,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  duration?: number
  tone?: ToastTone
  persistent?: boolean
}) {
  const presence = usePresence(open)
  useEffect(() => {
    if (!open || persistent) return
    const t = setTimeout(onClose, duration)
    return () => clearTimeout(t)
  }, [open, onClose, duration, persistent])
  return (
    <div className="lds-toast-zone" aria-live={tone === 'danger' ? 'assertive' : 'polite'}>
      {presence ? (
        <div className={clsx('lds-toast', tone !== 'default' && `lds-toast--${tone}`)} data-state={presence}>
          {tone !== 'default' ? <span className="lds-toast__dot" aria-hidden="true" /> : null}
          <span className="lds-toast__text">{children}</span>
          {persistent ? (
            <button type="button" className="lds-toast__close" onClick={onClose}>
              닫기
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

// ── 아래 고정 메뉴(🆕 §14-12 · 데스크 M-177) ──
export type BottomNavItem = { href: string; label: string; icon: IconName; current?: boolean }

/**
 * 폰 아래 떠 있는 둥근 메뉴 — 왼쪽 「뒤로」 원(선택) + 탭(아이콘 위 · 글자 아래). 지금 탭은 굵게 · aria-current.
 * 메뉴 높이만큼 빈 자리를 먼저 둬서 마지막 카드를 가리지 않는다(화면이 아래 여백을 따로 주지 않는다).
 */
export function BottomNav({
  label,
  back,
  items,
  linkAs: L = 'a' as unknown as LinkLike,
}: {
  label: string
  back?: { href: string; label?: string }
  items: BottomNavItem[]
  linkAs?: LinkLike
}) {
  return (
    <>
      <div className="lds-bottomnav__space" aria-hidden="true" />
      <nav aria-label={label} className="lds-bottomnav" data-no-press>
        <div className="lds-bottomnav__bar">
          {back ? (
            <L href={back.href} className="lds-bottomnav__back">
              <Icon name="arrow-left" label={back.label ?? '뒤로'} />
            </L>
          ) : null}
          {items.map((t) => (
            <L key={t.href} href={t.href} className="lds-bottomnav__tab" aria-current={t.current ? 'page' : undefined}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </L>
          ))}
        </div>
      </nav>
    </>
  )
}
