'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.11.0 — LDS 공통 부품 · 손이 닿는 것(M-087 · 위키 lds §14-9): 스위치 · 여러 줄 입력칸 · 파일 올리기 · 코드 보기 · 복사 · 비밀번호 칸 · 고르기 카드(M-088 §14-10) · 슬라이더(1.11.0 §13-9).
// 🔴 복붙 이식 대상: 외부 util import 금지 · 색은 lds.css 시맨틱 토큰만.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type DragEvent, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { clsx } from 'clsx'

import { Icon } from './icons'

// ── 스위치 ──
/** 즉시 반영되는 켜고 끄기에만(저장 버튼이 따로 있는 폼은 체크). 이름 왼쪽 · 스위치 줄 맨 오른쪽 · 동그라미가 미끄러진다. */
export function Switch({
  label,
  description,
  checked,
  defaultChecked = false,
  onChange,
  disabled,
  name,
}: {
  label: string
  description?: ReactNode
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (next: boolean) => void
  disabled?: boolean
  name?: string
}) {
  const [inner, setInner] = useState(defaultChecked)
  const on = checked ?? inner
  const id = useId()
  const toggle = () => {
    if (disabled) return
    if (checked === undefined) setInner(!on)
    onChange?.(!on)
  }
  return (
    <div className={clsx('lds-switch-row', disabled && 'lds-switch-row--disabled')}>
      <div className="lds-switch-row__text">
        <label htmlFor={id} className="lds-switch-row__label">
          {label}
        </label>
        {description ? <p className="lds-switch-row__desc">{description}</p> : null}
      </div>
      <button id={id} type="button" role="switch" aria-checked={on} disabled={disabled} className="lds-switch" onClick={toggle}>
        <span className="lds-switch__knob" aria-hidden="true" />
      </button>
      {name ? <input type="hidden" name={name} value={on ? 'on' : 'off'} /> : null}
    </div>
  )
}

// ── 여러 줄 입력칸 ──
const LINE_PX = 24
const PAD_PX = 26
const MIN_ROWS = 3
const MAX_ROWS = 10

/** 쓰는 만큼 늘어난다(3 ~ 10줄 뒤 스크롤). maxLength 가 있으면 아래 오른쪽 「120 / 500」 · 넘으면 빨강. */
export function TextArea({
  minRows = MIN_ROWS,
  maxRows = MAX_ROWS,
  maxLength,
  value,
  defaultValue,
  onChange,
  className,
  ...rest
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows'> & { minRows?: number; maxRows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [len, setLen] = useState(String(value ?? defaultValue ?? '').length)
  const fit = () => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    const max = maxRows * LINE_PX + PAD_PX
    el.style.height = `${Math.max(minRows * LINE_PX + PAD_PX, Math.min(el.scrollHeight, max))}px`
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden'
  }
  useLayoutEffect(fit)
  const over = maxLength !== undefined && len > maxLength
  return (
    <div className="lds-textarea-wrap">
      <textarea
        ref={ref}
        className={clsx('lds-textarea', 'lds-textarea--grow', over && 'lds-textarea--over', className)}
        value={value}
        defaultValue={defaultValue}
        aria-invalid={over || undefined}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
          setLen(e.target.value.length)
          onChange?.(e)
        }}
        {...rest}
      />
      {maxLength !== undefined ? (
        <p className={clsx('lds-textarea__count', over && 'lds-textarea__count--over')} aria-live={over ? 'polite' : 'off'}>
          {len.toLocaleString('ko-KR')} / {maxLength.toLocaleString('ko-KR')}
        </p>
      ) : null}
    </div>
  )
}

// ── 비밀번호 칸 ──
/** 눈 아이콘으로 보이기 · 숨기기. */
export function PasswordInput({ className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [shown, setShown] = useState(false)
  return (
    <div className="lds-password">
      <input {...rest} type={shown ? 'text' : 'password'} className={clsx('lds-input', className)} />
      <button type="button" className="lds-password__eye" onClick={() => setShown(!shown)} aria-pressed={shown}>
        <Icon name={shown ? 'eye-off' : 'eye'} label={shown ? '비밀번호 숨기기' : '비밀번호 보기'} />
      </button>
    </div>
  )
}

// ── 파일 올리기 ──
export type PickedFile = { file: File; error?: string | undefined; preview?: string | undefined }
const KB = 1024
const MB = KB * KB

export function formatBytes(n: number): string {
  if (n < KB) return `${n}B`
  if (n < MB) return `${Math.round(n / KB)}KB`
  return `${(n / MB).toFixed(1)}MB`
}

/** accept 가 「image/*,.pdf」 꼴이면 그 규칙으로 본다. */
export function checkFile(file: File, accept?: string, maxBytes?: number): string | undefined {
  if (maxBytes !== undefined && file.size > maxBytes) return `${formatBytes(maxBytes)}보다 커요`
  if (!accept) return undefined
  const ok = accept.split(',').map((a) => a.trim().toLowerCase()).some((a) => {
    if (a.startsWith('.')) return file.name.toLowerCase().endsWith(a)
    if (a.endsWith('/*')) return file.type.startsWith(a.slice(0, -1))
    return file.type === a
  })
  return ok ? undefined : '받지 않는 종류예요'
}

/** 점선 상자 — 끌어다 놓거나 눌러서 고른다. 사진은 미리보기 · 안 맞으면 그 줄에 빨간 이유. 폼 제출은 숨은 file 칸(name) 그대로. */
export function FileDrop({
  name,
  accept,
  maxBytes,
  multiple = true,
  hint,
  onFiles,
}: {
  name?: string
  accept?: string
  maxBytes?: number
  multiple?: boolean
  hint?: string
  onFiles?: (files: File[]) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [picked, setPicked] = useState<PickedFile[]>([])
  const id = useId()
  const live = useRef<PickedFile[]>([])
  useEffect(() => () => live.current.forEach(release), [])

  const sync = (next: PickedFile[]) => {
    setPicked(next)
    live.current = next
    const good = next.filter((p) => !p.error).map((p) => p.file)
    onFiles?.(good)
    if (input.current && typeof DataTransfer !== 'undefined') {
      const dt = new DataTransfer()
      good.forEach((f) => dt.items.add(f))
      input.current.files = dt.files
    }
  }
  const add = (list: FileList | null) => {
    if (!list?.length) return
    const fresh = Array.from(list).map((file) => ({ file, error: checkFile(file, accept, maxBytes), preview: previewOf(file) }))
    if (!multiple) picked.forEach(release)
    sync(multiple ? [...picked, ...fresh] : fresh.slice(0, 1))
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    add(e.dataTransfer.files)
  }
  const rule = [hint, maxBytes ? `${formatBytes(maxBytes)}까지` : null].filter(Boolean).join(' · ')

  return (
    <div className="lds-drop-wrap">
      <label
        htmlFor={id}
        className={clsx('lds-drop', over && 'lds-drop--over')}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <Icon name="upload" size="large" />
        <span className="lds-drop__title">끌어다 놓거나 눌러서 고르세요</span>
        {rule ? <span className="lds-drop__rule">{rule}</span> : null}
        <input
          ref={input}
          id={id}
          className="lds-drop__input"
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          onChange={(e) => add(e.target.files)}
        />
      </label>
      {picked.length ? (
        <ul className="lds-drop__list">
          {picked.map((p, i) => (
            <FileLine key={`${p.file.name}-${i}`} picked={p} onRemove={() => {
                release(p)
                sync(picked.filter((_, j) => j !== i))
              }} />
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function previewOf(file: File): string | undefined {
  if (!file.type.startsWith('image/') || typeof URL.createObjectURL !== 'function') return undefined
  return URL.createObjectURL(file)
}

function release(p: PickedFile) {
  if (p.preview) URL.revokeObjectURL(p.preview)
}

function FileLine({ picked, onRemove }: { picked: PickedFile; onRemove: () => void }) {
  const { file, error, preview: url } = picked
  return (
    <li className={clsx('lds-drop__item', error && 'lds-drop__item--bad')}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일 미리보기(blob 주소) */}
      {url ? <img className="lds-drop__thumb" src={url} alt="" /> : <span className="lds-drop__thumb lds-drop__thumb--file"><Icon name="file-text" /></span>}
      <div className="lds-drop__info">
        <p className="lds-drop__name">{file.name}</p>
        <p className="lds-drop__meta">{error ?? formatBytes(file.size)}</p>
      </div>
      <button type="button" className="lds-drop__remove" onClick={onRemove}>
        <Icon name="x" size="small" label={`${file.name} 빼기`} />
      </button>
    </li>
  )
}

// ── 코드 보기 · 복사 ──
const COPIED_MS = 2000
const FOLD_LINES = 8

/** 누르면 그 자리에서 「복사했어요」 + 체크로 2초 바뀐다(잠깐 알림 없이).
 *  클립보드가 막히면(권한 · 오래된 브라우저) 「직접 복사해 주세요」로 바꾸고 onFail 을 부른다 — CodeBlock 은 글을 선택해 준다. */
export function CopyButton({ text, label = '복사', onFail }: { text: string; label?: string; onFail?: () => void }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const t = setTimeout(() => setState('idle'), COPIED_MS)
    return () => clearTimeout(t)
  }, [state])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('done')
    } catch {
      setState('failed')
      onFail?.()
    }
  }
  const shown = state === 'done' ? '복사했어요' : state === 'failed' ? '직접 복사해 주세요' : label
  return (
    <button type="button" className={clsx('lds-copy', state === 'done' && 'lds-copy--done', state === 'failed' && 'lds-copy--failed')} onClick={copy}>
      <Icon name={state === 'done' ? 'check' : 'copy'} size="small" />
      <span aria-live="polite">{shown}</span>
    </button>
  )
}

/** 옅은 면 · 고정폭 · 맨 위 이름 + 복사 · 길면 8줄로 접고 「모두 보기」 · 줄 바꿈 없이 옆으로 밀기. */
export function CodeBlock({ code, title, foldAt = FOLD_LINES }: { code: string; title?: string; foldAt?: number }) {
  const lines = code.replace(/\n$/, '').split('\n')
  const long = lines.length > foldAt
  const [open, setOpen] = useState(!long)
  const pre = useRef<HTMLPreElement>(null)
  const titleId = useId()
  const selectAll = () => {
    setOpen(true)
    const el = pre.current
    const sel = typeof window !== 'undefined' ? window.getSelection() : null
    if (!el || !sel) return
    const range = document.createRange()
    range.selectNodeContents(el)
    sel.removeAllRanges()
    sel.addRange(range)
  }
  return (
    <figure className="lds-code" aria-labelledby={titleId}>
      <figcaption className="lds-code__head">
        <span id={titleId} className="lds-code__title">{title ?? '코드'}</span>
        <CopyButton text={code} onFail={selectAll} />
      </figcaption>
      <pre ref={pre} className="lds-code__pre" tabIndex={0}>
        <code>{open ? lines.join('\n') : lines.slice(0, foldAt).join('\n')}</code>
      </pre>
      {long ? (
        <button type="button" className="lds-code__more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? '접기' : `모두 보기 (${lines.length}줄)`}
        </button>
      ) : null}
    </figure>
  )
}

// ── 고르기 카드 ──
export type RadioCardOption = { value: string; title: ReactNode; description?: ReactNode; note?: ReactNode; disabled?: boolean }

/** 줄 전체가 누르는 자리 · 고른 줄은 주 색 테두리 + 동그라미 채움. 고르는 것마다 설명 · 메모가 붙을 때(둘 중 고르기는 Segmented). */
export function RadioCards({
  name,
  label,
  options,
  value: controlled,
  defaultValue = '',
  onChange,
}: {
  name: string
  label: string
  options: readonly RadioCardOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
}) {
  const [inner, setInner] = useState(defaultValue)
  const value = controlled ?? inner
  return (
    <div role="radiogroup" aria-label={label} className="lds-radio-cards">
      {options.map((o) => (
        <label key={o.value} className={clsx('lds-radio-card', value === o.value && 'lds-radio-card--on', o.disabled && 'lds-radio-card--disabled')}>
          <input
            type="radio"
            className="lds-radio-card__input"
            name={name}
            value={o.value}
            checked={value === o.value}
            disabled={o.disabled}
            onChange={() => {
              if (controlled === undefined) setInner(o.value)
              onChange?.(o.value)
            }}
          />
          <span className="lds-radio-card__dot" aria-hidden="true" />
          <span className="lds-radio-card__text">
            <span className="lds-radio-card__title">{o.title}</span>
            {o.description ? <span className="lds-radio-card__desc">{o.description}</span> : null}
            {o.note ? <span className="lds-radio-card__note">{o.note}</span> : null}
          </span>
        </label>
      ))}
    </div>
  )
}

// ── 슬라이더(🆕 §13-9) ──
const SLIDER_MAX = 100

/** 진짜 range 칸 — 화살표 키 · Home · End · 폼 name 이 그대로 듣는다. 이름 + 오른쪽 지금 값(「40%」) · 채운 쪽은 주 색. */
export function Slider({
  label,
  value,
  defaultValue = 0,
  min = 0,
  max = SLIDER_MAX,
  step = 1,
  unit = '%',
  name,
  disabled,
  onChange,
}: {
  label: string
  /** 제어형 — 주면 화면이 값을 쥔다(onChange 로 바꾼다) */
  value?: number | undefined
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  unit?: string
  name?: string | undefined
  disabled?: boolean | undefined
  onChange?: ((next: number) => void) | undefined
}) {
  const [inner, setInner] = useState(defaultValue)
  const v = value ?? inner
  const id = useId()
  const fill = max > min ? ((v - min) / (max - min)) * 100 : 0
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value)
    if (value === undefined) setInner(next)
    onChange?.(next)
  }
  return (
    <div className={clsx('lds-slider', disabled && 'lds-slider--disabled')}>
      <div className="lds-slider__head">
        <label htmlFor={id} className="lds-slider__label">
          {label}
        </label>
        <output htmlFor={id} className="lds-slider__value">
          {v.toLocaleString('ko-KR')}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="lds-slider__input"
        min={min}
        max={max}
        step={step}
        value={v}
        name={name}
        disabled={disabled}
        aria-valuetext={`${v.toLocaleString('ko-KR')}${unit}`}
        style={{ '--lds-slider-fill': `${fill}%` } as CSSProperties}
        onChange={change}
      />
    </div>
  )
}
