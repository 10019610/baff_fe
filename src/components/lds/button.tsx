'use client'
// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.3.0 — Lumpen Design System (LDS) Button. SSOT: lumpen-admin. 1.1.0 = 모양 셋(fill · weak · text · M-078 위키 lds §14-7). 1.2.0 = loadingLabel(M-088 §14-10). 1.2.1 = 로딩은 모두 가운데 스피너 · loadingLabel 은 화면 읽기 이름만(M-091). 1.3.0 = linkAs(링크 부품으로 그리기 · M-109 §4).
import {
  forwardRef,
  useState,
  type ComponentType,
  type ReactNode,
  type ButtonHTMLAttributes,
  type AnchorHTMLAttributes,
  type Ref,
} from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx, type ClassValue } from 'clsx'

// LDS는 복붙 이식 대상 — cn을 번들한다(외부 util import 금지).
function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

const buttonVariants = cva('lds-btn', {
  variants: {
    color: {
      primary: 'lds-btn--primary',
      danger: 'lds-btn--danger',
      light: 'lds-btn--light',
      dark: 'lds-btn--dark',
    },
    size: {
      small: 'lds-btn--small',
      medium: 'lds-btn--medium',
      large: 'lds-btn--large',
      xlarge: 'lds-btn--xlarge',
    },
    // 모양 — 꽉 찬(주 행동) · 옅은(같은 줄 보조) · 글자(곁 행동). 테두리형은 두지 않는다(§14-7).
    variant: {
      fill: '',
      weak: 'lds-btn--weak',
      text: 'lds-btn--text',
    },
    display: {
      inline: 'lds-btn--inline',
      block: 'lds-btn--block',
      full: 'lds-btn--full',
    },
  },
  defaultVariants: { color: 'primary', size: 'medium', display: 'inline', variant: 'fill' },
})

interface CommonProps extends VariantProps<typeof buttonVariants> {
  loading?: boolean
  // onClick이 Promise를 반환하는 동안 자동 로딩. button 전용(anchor 무시). controlled loading이 우선.
  autoLoading?: boolean
  // 로딩 때 화면 읽기 이름(「저장하는 중」). 보이는 건 늘 가운데 스피너(M-091 · 위키 lds §14-10).
  loadingLabel?: ReactNode
  disabled?: boolean
  className?: string
  children: ReactNode
}

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'className' | 'children'> & {
    as?: 'button'
  }
// 링크 부품(Next Link 등) — Next 에 묶이지 않게 모양만 받는다. ListRow · TextLink 의 linkAs 와 같은 뜻.
export type ButtonLinkLike = ComponentType<
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string; ref?: Ref<HTMLAnchorElement> }
>
type ButtonAsAnchor = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'color' | 'className' | 'children'> & {
    as: 'a'
    // 있으면 이 부품으로 그린다(화면 안 이동). disabled · 로딩이면 href 없는 <a> 로 그린다.
    linkAs?: ButtonLinkLike
  }
export type LdsButtonProps = ButtonAsButton | ButtonAsAnchor

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, LdsButtonProps>(
  function Button(props, ref) {
    const { color, size, display, variant, className, children } = props
    // loading은 controlled 우선: loading prop을 명시하면 그 값, 아니면 autoLoading의 내부 pending.
    const isControlled = props.loading !== undefined
    const autoLoading = props.autoLoading ?? false
    const [pending, setPending] = useState(false)
    const loading = isControlled ? Boolean(props.loading) : pending
    const classes = cn(
      buttonVariants({ color, size, display, variant }),
      loading && 'lds-btn--loading',
      className,
    )
    const content = (
      <>
        {loading && <span className="lds-btn__spinner" aria-hidden="true" />}
        <span className="lds-btn__label" aria-hidden={loading && props.loadingLabel ? true : undefined}>{children}</span>
        {loading && props.loadingLabel ? <span className="lds-sr-only">{props.loadingLabel}</span> : null}
      </>
    )

    if (props.as === 'a') {
      /* eslint-disable @typescript-eslint/no-unused-vars -- LDS 전용 props를 DOM spread에서 의도적으로 제거 */
      const {
        as: _as,
        color: _color,
        size: _size,
        display: _display,
        variant: _variant,
        loading: _loading,
        autoLoading: _autoLoading,
        loadingLabel: _loadingLabel,
        disabled,
        className: _className,
        children: _children,
        linkAs,
        href,
        target,
        rel,
        tabIndex,
        onClick,
        'aria-busy': ariaBusy,
        'aria-disabled': ariaDisabled,
        ...anchorRest
      } = props
      /* eslint-enable @typescript-eslint/no-unused-vars */
      const isDisabled = Boolean(disabled || loading)
      const anchorProps = {
        ...anchorRest,
        className: classes,
        target,
        rel: target === '_blank' ? rel ?? 'noopener noreferrer' : rel,
        // LDS 상태를 강제하되, 아니면 소비자 값을 보존한다(native 전량 전달 계약)
        'aria-disabled': isDisabled || ariaDisabled || undefined,
        'aria-busy': loading || ariaBusy || undefined,
        tabIndex: isDisabled ? -1 : tabIndex,
        onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (isDisabled) {
            e.preventDefault()
            return
          }
          onClick?.(e)
        },
      }
      // 링크 부품은 href 가 꼭 있어야 한다 — 막혔거나 href 가 없으면 <a> 로 그린다
      if (linkAs && href !== undefined && !isDisabled) {
        const L = linkAs
        return (
          <L {...anchorProps} href={href} ref={ref as Ref<HTMLAnchorElement>}>
            {content}
          </L>
        )
      }
      return (
        <a {...anchorProps} ref={ref as Ref<HTMLAnchorElement>} href={isDisabled ? undefined : href}>
          {content}
        </a>
      )
    }

    /* eslint-disable @typescript-eslint/no-unused-vars -- LDS 전용 props를 DOM spread에서 의도적으로 제거 */
    const {
      as: _as,
      color: _color,
      size: _size,
      display: _display,
      variant: _variant,
      loading: _loading,
      autoLoading: _autoLoading,
      loadingLabel: _loadingLabel,
      disabled,
      className: _className,
      children: _children,
      type,
      onClick,
      'aria-busy': ariaBusy,
      ...buttonRest
    } = props
    /* eslint-enable @typescript-eslint/no-unused-vars */
    const isDisabled = Boolean(disabled || loading)
    // autoLoading + controlled 아님: onClick이 Promise면 그 동안 pending. finally로 항상 해제.
    // (pending 중엔 disabled라 재클릭이 막힌다 — 중복 실행 없음)
    const handleClick =
      autoLoading && !isControlled
        ? (e: React.MouseEvent<HTMLButtonElement>) => {
            const result: unknown = onClick?.(e)
            if (result && typeof (result as Promise<unknown>).then === 'function') {
              setPending(true)
              Promise.resolve(result).finally(() => setPending(false))
            }
          }
        : onClick
    return (
      <button
        {...buttonRest}
        ref={ref as Ref<HTMLButtonElement>}
        className={classes}
        type={type ?? 'button'}
        disabled={isDisabled}
        onClick={handleClick}
        // LDS 상태를 강제하되, 아니면 소비자 값을 보존한다
        aria-busy={loading || ariaBusy || undefined}
      >
        {content}
      </button>
    )
  },
)
