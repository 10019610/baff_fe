'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.14.0 — LDS 고르기 창(M-078 · 위키 lds §14-4): 드롭다운 · 달력. 달력 제어형 · 마지막 날(1.14.0 §14-13).
// 브라우저 기본 고르기 창(<select> 목록 · <input type="date"> 달력)은 기기마다 모양이 달라 LDS 가 그린다.
// 넓은 화면 = 칸 아래 카드 · 폰 = 아래에서 올라오는 시트(CSS 가 화면 폭으로 고른다). 폼 제출은 숨은 칸(name).
// 🔴 복붙 이식 대상: 외부 util import 금지(cn 번들) · 색은 lds.css 시맨틱 토큰만.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { clsx, type ClassValue } from 'clsx'

import { usePresence, type Presence } from './motion'
import { addDays, addMonths, formatYmd, formatYmdShort, monthGrid, parseYmd, todayYmd, toYmd, WEEKDAYS, type Ymd } from './date'

function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

/** 바깥을 누르면 닫는다(폰 시트의 어두운 배경은 안쪽이라 따로 닫는다). */
function useOutsideClose(open: boolean, rootRef: React.RefObject<HTMLDivElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
  }, [open, rootRef, close])
}

function Trigger({
  id,
  open,
  controls,
  popup,
  disabled,
  text,
  shortText,
  placeholder,
  onClick,
  onKeyDown,
  triggerRef,
  ariaLabel,
  title,
}: {
  id: string
  open: boolean
  controls: string
  popup: 'listbox' | 'dialog'
  disabled?: boolean | undefined
  text: string
  /** 칸이 좁을 때 보이는 짧은 글(CSS 컨테이너 쿼리가 고른다 · 화면 읽기는 text) */
  shortText?: string | undefined
  placeholder: string
  onClick: () => void
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
  /** 🆕 §14-14 화면 읽기 이름 — 주면 고른 값 글 대신 이 이름으로 읽힌다 */
  ariaLabel?: string | undefined
  /** 🆕 §14-14 M-104 짧은 글을 보일 때 원래 이름(누르고 있으면 보임) */
  title?: string | undefined
}) {
  return (
    <button
      ref={triggerRef}
      id={id}
      type="button"
      className="lds-pick__trigger"
      aria-haspopup={popup}
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <span className={cn('lds-pick__value', !text && 'lds-pick__placeholder')} data-short={(text && shortText) || undefined}>
        {text || placeholder}
      </span>
      <span className="lds-chevron" aria-hidden="true" />
    </button>
  )
}

function Panel({
  title,
  presence,
  onClose,
  wide,
  children,
}: {
  title: string
  presence: Exclude<Presence, null>
  onClose: () => void
  wide?: boolean
  children: ReactNode
}) {
  const closing = presence === 'closing'
  return (
    <>
      <div className="lds-pick__backdrop" data-state={presence} aria-hidden="true" onClick={closing ? undefined : onClose} />
      {/* 닫히는 중에는 화면 읽기 · 손동작에서 빼고 모양만 내려간다 */}
      <div
        className={cn('lds-pick__panel', wide && 'lds-pick__panel--calendar')}
        data-state={presence}
        aria-hidden={closing || undefined}
        inert={closing || undefined}
      >
        <p className="lds-pick__title">{title}</p>
        {children}
      </div>
    </>
  )
}

// ── 드롭다운 ──
export type PickOption = {
  value: string
  label: string
  group?: string
  /** 🆕 §14-14 M-104 작은 고르기(size small) 단추에 보일 짧은 글 — 목록 · 화면 읽기는 label */
  short?: string
}

export function Dropdown({
  id,
  name,
  label,
  options,
  defaultValue = '',
  placeholder = '골라 주세요',
  disabled,
  value: controlled,
  onChange,
  ariaLabel,
  size = 'medium',
}: {
  id: string
  name?: string
  /** 폰 시트 맨 위 제목 · 목록 이름 */
  label: string
  options: readonly PickOption[]
  defaultValue?: string
  placeholder?: string
  disabled?: boolean
  /** 주면 부르는 쪽이 값을 쥔다(고르면 다른 칸이 바뀌는 폼 · M-088 §14-10) */
  value?: string
  onChange?: (value: string) => void
  /** 🆕 §14-14 단추의 화면 읽기 이름(「삼성전자 칸」) — 보이는 이름표(Field) 없이 줄마다 놓는 고르기 */
  ariaLabel?: string
  /** 🆕 §14-14 M-104 small = 줄 옆 작은 고르기(Button small 과 같은 높이 · 글자 · 폭은 글자만큼) */
  size?: 'medium' | 'small'
}) {
  const [inner, setInner] = useState(defaultValue)
  const value = controlled ?? inner
  const setValue = (v: string) => {
    if (controlled === undefined) setInner(v)
    onChange?.(v)
  }
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = `${id}-list`
  const selected = options.find((o) => o.value === value)
  const small = size === 'small'
  const shown = small ? (selected?.short ?? selected?.label) : selected?.label

  const close = useCallback(() => setOpen(false), [])
  useOutsideClose(open, rootRef, close)
  const presence = usePresence(open)

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const choose = (v: string) => {
    setValue(v)
    setOpen(false)
    triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    listRef.current?.focus()
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active])

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      show()
    }
  }
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1
    const moves: Record<string, () => void> = {
      ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
      ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => options[active] && choose(options[active].value),
      ' ': () => options[active] && choose(options[active].value),
      Escape: () => {
        setOpen(false)
        triggerRef.current?.focus()
      },
      Tab: () => setOpen(false),
    }
    const move = moves[e.key]
    if (!move) return
    if (e.key !== 'Tab') e.preventDefault()
    move()
  }

  return (
    <div ref={rootRef} className={cn('lds-pick', small && 'lds-pick--small')}>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <Trigger
        id={id}
        open={open}
        controls={listId}
        popup="listbox"
        disabled={disabled}
        text={shown ?? ''}
        title={small && selected?.short ? selected.label : undefined}
        placeholder={placeholder}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onTriggerKey}
        triggerRef={triggerRef}
        ariaLabel={ariaLabel}
      />
      {presence ? (
        <Panel title={label} presence={presence} onClose={close}>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            tabIndex={-1}
            className="lds-pick__list"
            aria-activedescendant={`${id}-opt-${active}`}
            onKeyDown={onListKey}
          >
            {options.map((o, i) => (
              <OptionRow
                key={`${o.group ?? ''}:${o.value}`}
                id={`${id}-opt-${i}`}
                index={i}
                option={o}
                groupStart={o.group !== undefined && o.group !== options[i - 1]?.group}
                selected={o.value === value}
                active={i === active}
                onPick={() => choose(o.value)}
                onHover={() => setActive(i)}
              />
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  )
}

function OptionRow({
  id,
  index,
  option,
  groupStart,
  selected,
  active,
  onPick,
  onHover,
}: {
  id: string
  index: number
  option: PickOption
  groupStart: boolean
  selected: boolean
  active: boolean
  onPick: () => void
  onHover: () => void
}) {
  return (
    <>
      {groupStart ? (
        <li role="presentation" className="lds-pick__group">
          {option.group}
        </li>
      ) : null}
      <li
        id={id}
        role="option"
        aria-selected={selected}
        data-index={index}
        data-active={active || undefined}
        className="lds-pick__option"
        onClick={onPick}
        onMouseEnter={onHover}
      >
        {option.label}
      </li>
    </>
  )
}

// ── 달력 ──
const ARROW_DAYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

export function DatePicker({
  id,
  name,
  label,
  defaultValue = '',
  placeholder = '날짜를 골라 주세요',
  clearable,
  disabled,
  value: controlled,
  onChange,
  max,
}: {
  id: string
  name?: string
  /** 폰 시트 맨 위 제목 */
  label: string
  /** 'YYYY-MM-DD' */
  defaultValue?: string
  placeholder?: string
  /** 「지우기」 단추(선택 칸) */
  clearable?: boolean
  disabled?: boolean
  /** 🆕 §14-13 주면 제어형 — 폼이 날짜를 쥔다(defaultValue 는 무시) */
  value?: string
  /** 🆕 §14-13 고르면 'YYYY-MM-DD' · 지우면 '' */
  onChange?: (value: string) => void
  /** 🆕 §14-13 이 날 뒤는 고를 수 없다('YYYY-MM-DD') */
  max?: string
}) {
  const [inner, setInner] = useState(parseYmd(defaultValue) ? defaultValue : '')
  const value = controlled !== undefined ? (parseYmd(controlled) ? controlled : '') : inner
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState<Ymd>(() => parseYmd(value) ?? { y: 1970, m: 1, d: 1 })
  const [today, setToday] = useState<Ymd | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const panelId = `${id}-calendar`

  const close = useCallback(() => setOpen(false), [])
  useOutsideClose(open, rootRef, close)
  const presence = usePresence(open)

  // 오늘은 연 순간 그 기기 날짜로(서버 그림과 어긋나지 않게 칸에는 쓰지 않는다)
  const show = () => {
    const now = todayYmd()
    setToday(now)
    setFocus(parseYmd(value) ?? now)
    setOpen(true)
  }
  // 'YYYY-MM-DD' 는 글자 순서가 날짜 순서다
  const afterMax = (v: string) => max !== undefined && v !== '' && v > max
  const choose = (v: string) => {
    if (afterMax(v)) return
    setInner(v)
    onChange?.(v)
    setOpen(false)
    triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    gridRef.current?.querySelector<HTMLElement>(`[data-ymd="${toYmd(focus)}"]`)?.focus()
  }, [open, focus])

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key in ARROW_DAYS) {
      e.preventDefault()
      setFocus((f) => addDays(f, ARROW_DAYS[e.key] ?? 0))
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault()
      setFocus((f) => addMonths(f, e.key === 'PageUp' ? -1 : 1))
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
  }

  const selected = value
  const todayKey = today ? toYmd(today) : ''
  return (
    <div ref={rootRef} className="lds-pick">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <Trigger
        id={id}
        open={open}
        controls={panelId}
        popup="dialog"
        disabled={disabled}
        text={formatYmd(value)}
        shortText={formatYmdShort(value)}
        placeholder={placeholder}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            show()
          }
        }}
        triggerRef={triggerRef}
      />
      {presence ? (
        <Panel title={label} presence={presence} onClose={close} wide>
          <div id={panelId} role="dialog" aria-label={`${label} 달력`} className="lds-cal">
            <div className="lds-cal__head">
              <button type="button" className="lds-cal__nav lds-cal__nav--prev" aria-label="이전 달" onClick={() => setFocus((f) => addMonths(f, -1))}>
                <span className="lds-chevron" aria-hidden="true" />
              </button>
              <p className="lds-cal__month" aria-live="polite">
                {focus.y}년 {focus.m}월
              </p>
              <button type="button" className="lds-cal__nav lds-cal__nav--next" aria-label="다음 달" onClick={() => setFocus((f) => addMonths(f, 1))}>
                <span className="lds-chevron" aria-hidden="true" />
              </button>
            </div>
            <div className="lds-cal__week" aria-hidden="true">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div ref={gridRef} role="group" aria-label={`${focus.y}년 ${focus.m}월`} className="lds-cal__grid" onKeyDown={onGridKey}>
              {monthGrid(focus.y, focus.m)
                .flat()
                .map((d, i) => {
                  if (d === null) return <span key={`blank-${i}`} />
                  const key = toYmd({ y: focus.y, m: focus.m, d })
                  return (
                    <button
                      key={key}
                      type="button"
                      className="lds-cal__day"
                      data-ymd={key}
                      data-today={key === todayKey || undefined}
                      aria-pressed={key === selected}
                      aria-label={formatYmd(key)}
                      aria-disabled={afterMax(key) || undefined}
                      tabIndex={d === focus.d ? 0 : -1}
                      onClick={() => choose(key)}
                    >
                      {d}
                    </button>
                  )
                })}
            </div>
            <div className="lds-cal__foot">
              <button type="button" className="lds-cal__text-btn" disabled={today !== null && afterMax(toYmd(today))} onClick={() => today && choose(toYmd(today))}>
                오늘
              </button>
              {clearable ? (
                <button type="button" className="lds-cal__text-btn lds-cal__text-btn--sub" onClick={() => choose('')}>
                  지우기
                </button>
              ) : null}
            </div>
          </div>
        </Panel>
      ) : null}
    </div>
  )
}
