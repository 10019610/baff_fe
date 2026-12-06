// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// LDS 움직임 도우미(위키 lds §14-0) — 고르기 창 · 서랍 · 잠깐 알림이 같이 쓴다.
import { useEffect, useState } from 'react'

/** 닫힐 때 바로 없애지 않고 나가는 움직임이 끝난 뒤 없앤다(「닫힐 때도 거꾸로」).
 *  lds.css --lds-motion-exit(180ms) 보다 조금 길게 기다린다 — 그사이 다시 열면 바로 'open'. */
export const EXIT_MS = 200
export type Presence = 'open' | 'closing' | null

export function usePresence(open: boolean): Presence {
  const [closing, setClosing] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    setClosing(!open)
  }
  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => setClosing(false), EXIT_MS)
    return () => clearTimeout(t)
  }, [closing])
  if (open) return 'open'
  return closing ? 'closing' : null
}
