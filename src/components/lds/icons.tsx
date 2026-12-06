// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 브랜치 beb2dae(PR 150 · 승인 전) · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// @ds-version 1.10.0 — LDS 아이콘(M-078 · 위키 lds §14-8) · 저장 · 방패 · 사람 더하기 · 도는 아이콘(1.10.0 §13-9). 그림은 lucide v0.577.0 에서 옮겨 담았다(ISC 허가 · https://lucide.dev/license).
// 🔴 복붙 이식 대상: 외부 묶음 import 금지 · 색은 글자 색(currentColor)을 따른다.
// 새 아이콘은 node_modules/lucide-react/dist/esm/icons/<이름>.js 의 __iconNode 를 그대로 옮겨 더한다.

type IconNode = [tag: 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', attrs: Record<string, string>][]

const ICONS = {
  'arrow-left': [["path", {"d":"m12 19-7-7 7-7"}], ["path", {"d":"M19 12H5"}]],
  'arrow-left-right': [["path", {"d":"M8 3 4 7l4 4"}], ["path", {"d":"M4 7h16"}], ["path", {"d":"m16 21 4-4-4-4"}], ["path", {"d":"M20 17H4"}]],
  'chart-bar': [["path", {"d":"M3 3v16a2 2 0 0 0 2 2h16"}], ["path", {"d":"M18 17V9"}], ["path", {"d":"M13 17V5"}], ["path", {"d":"M8 17v-3"}]],
  'book-open': [["path", {"d":"M12 7v14"}], ["path", {"d":"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"}]],
  'calculator': [["rect", {"width":"16", "height":"20", "x":"4", "y":"2", "rx":"2"}], ["line", {"x1":"8", "x2":"16", "y1":"6", "y2":"6"}], ["line", {"x1":"16", "x2":"16", "y1":"14", "y2":"18"}], ["path", {"d":"M16 10h.01"}], ["path", {"d":"M12 10h.01"}], ["path", {"d":"M8 10h.01"}], ["path", {"d":"M12 14h.01"}], ["path", {"d":"M8 14h.01"}], ["path", {"d":"M12 18h.01"}], ["path", {"d":"M8 18h.01"}]],
  'check': [["path", {"d":"M20 6 9 17l-5-5"}]],
  'chevron-down': [["path", {"d":"m6 9 6 6 6-6"}]],
  'chevron-left': [["path", {"d":"m15 18-6-6 6-6"}]],
  'chevron-right': [["path", {"d":"m9 18 6-6-6-6"}]],
  'chevron-up': [["path", {"d":"m18 15-6-6-6 6"}]],
  'clipboard-check': [["rect", {"width":"8", "height":"4", "x":"8", "y":"2", "rx":"1", "ry":"1"}], ["path", {"d":"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"}], ["path", {"d":"m9 14 2 2 4-4"}]],
  'coins': [["path", {"d":"M13.744 17.736a6 6 0 1 1-7.48-7.48"}], ["path", {"d":"M15 6h1v4"}], ["path", {"d":"m6.134 14.768.866-.5 2 3.464"}], ["circle", {"cx":"16", "cy":"8", "r":"6"}]],
  'database': [["ellipse", {"cx":"12", "cy":"5", "rx":"9", "ry":"3"}], ["path", {"d":"M3 5V19A9 3 0 0 0 21 19V5"}], ["path", {"d":"M3 12A9 3 0 0 0 21 12"}]],
  'download': [["path", {"d":"M12 15V3"}], ["path", {"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}], ["path", {"d":"m7 10 5 5 5-5"}]],
  'eye': [["path", {"d":"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}], ["circle", {"cx":"12", "cy":"12", "r":"3"}]],
  'eye-off': [["path", {"d":"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"}], ["path", {"d":"M14.084 14.158a3 3 0 0 1-4.242-4.242"}], ["path", {"d":"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"}], ["path", {"d":"m2 2 20 20"}]],
  'file-text': [["path", {"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}], ["path", {"d":"M14 2v5a1 1 0 0 0 1 1h5"}], ["path", {"d":"M10 9H8"}], ["path", {"d":"M16 13H8"}], ["path", {"d":"M16 17H8"}]],
  'folder': [["path", {"d":"M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"}], ["path", {"d":"M8 10v4"}], ["path", {"d":"M12 10v2"}], ["path", {"d":"M16 10v6"}]],
  'image': [["rect", {"width":"18", "height":"18", "x":"3", "y":"3", "rx":"2", "ry":"2"}], ["circle", {"cx":"9", "cy":"9", "r":"2"}], ["path", {"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]],
  'inbox': [["polyline", {"points":"22 12 16 12 14 15 10 15 8 12 2 12"}], ["path", {"d":"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"}]],
  'dashboard': [["rect", {"width":"7", "height":"9", "x":"3", "y":"3", "rx":"1"}], ["rect", {"width":"7", "height":"5", "x":"14", "y":"3", "rx":"1"}], ["rect", {"width":"7", "height":"9", "x":"14", "y":"12", "rx":"1"}], ["rect", {"width":"7", "height":"5", "x":"3", "y":"16", "rx":"1"}]],
  question: [["path", {"d":"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"}], ["path", {"d":"M12 17h.01"}]],
  'chart-pie': [["path", {"d":"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"}], ["path", {"d":"M21.21 15.89A10 10 0 1 1 8 2.83"}]],
  'chart-line': [["path", {"d":"M3 3v16a2 2 0 0 0 2 2h16"}], ["path", {"d":"m19 9-5 5-4-4-3 3"}]],
  'loader': [["path", {"d":"M21 12a9 9 0 1 1-6.219-8.56"}]],
  'menu': [["path", {"d":"M4 5h16"}], ["path", {"d":"M4 12h16"}], ["path", {"d":"M4 19h16"}]],
  'palette': [["path", {"d":"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"}], ["circle", {"cx":"13.5", "cy":"6.5", "r":".5", "fill":"currentColor"}], ["circle", {"cx":"17.5", "cy":"10.5", "r":".5", "fill":"currentColor"}], ["circle", {"cx":"6.5", "cy":"12.5", "r":".5", "fill":"currentColor"}], ["circle", {"cx":"8.5", "cy":"7.5", "r":".5", "fill":"currentColor"}]],
  'pencil': [["path", {"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}], ["path", {"d":"m15 5 4 4"}]],
  'plus': [["path", {"d":"M5 12h14"}], ["path", {"d":"M12 5v14"}]],
  'search': [["path", {"d":"m21 21-4.34-4.34"}], ["circle", {"cx":"11", "cy":"11", "r":"8"}]],
  'settings': [["path", {"d":"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}], ["circle", {"cx":"12", "cy":"12", "r":"3"}]],
  'trash': [["path", {"d":"M10 11v6"}], ["path", {"d":"M14 11v6"}], ["path", {"d":"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}], ["path", {"d":"M3 6h18"}], ["path", {"d":"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]],
  'users': [["path", {"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}], ["path", {"d":"M16 3.128a4 4 0 0 1 0 7.744"}], ["path", {"d":"M22 21v-2a4 4 0 0 0-3-3.87"}], ["circle", {"cx":"9", "cy":"7", "r":"4"}]],
  'x': [["path", {"d":"M18 6 6 18"}], ["path", {"d":"m6 6 12 12"}]],
  'info': [["circle", {"cx":"12", "cy":"12", "r":"10"}], ["path", {"d":"M12 16v-4"}], ["path", {"d":"M12 8h.01"}]],
  'alert': [["path", {"d":"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}], ["path", {"d":"M12 9v4"}], ["path", {"d":"M12 17h.01"}]],
  'calendar': [["path", {"d":"M8 2v4"}], ["path", {"d":"M16 2v4"}], ["rect", {"width":"18", "height":"18", "x":"3", "y":"4", "rx":"2"}], ["path", {"d":"M3 10h18"}]],
  'copy': [["rect", {"width":"14", "height":"14", "x":"8", "y":"8", "rx":"2", "ry":"2"}], ["path", {"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]],
  'upload': [["path", {"d":"M12 3v12"}], ["path", {"d":"m17 8-5-5-5 5"}], ["path", {"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]],
  'external': [["path", {"d":"M15 3h6v6"}], ["path", {"d":"M10 14 21 3"}], ["path", {"d":"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}]],
  'smartphone': [["rect",{"width":"14", "height":"20", "x":"5", "y":"2", "rx":"2", "ry":"2"}], ["path",{"d":"M12 18h.01"}]],
  'megaphone': [["path",{"d":"M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"}], ["path",{"d":"M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"}], ["path",{"d":"M8 6v8"}]],
  'gavel': [["path",{"d":"m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381"}], ["path",{"d":"m16 16 6-6"}], ["path",{"d":"m21.5 10.5-8-8"}], ["path",{"d":"m8 8 6-6"}], ["path",{"d":"m8.5 7.5 8 8"}]],
  'banknote': [["rect",{"width":"20", "height":"12", "x":"2", "y":"6", "rx":"2"}], ["circle",{"cx":"12", "cy":"12", "r":"2"}], ["path",{"d":"M6 12h.01M18 12h.01"}]],
  'activity': [["path",{"d":"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"}]],
  'log-out': [["path",{"d":"m16 17 5-5-5-5"}], ["path",{"d":"M21 12H9"}], ["path",{"d":"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"}]],
  'refresh-cw': [["path",{"d":"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}], ["path",{"d":"M21 3v5h-5"}], ["path",{"d":"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}], ["path",{"d":"M8 16H3v5"}]],
  'ellipsis': [["circle",{"cx":"12", "cy":"12", "r":"1"}], ["circle",{"cx":"19", "cy":"12", "r":"1"}], ["circle",{"cx":"5", "cy":"12", "r":"1"}]],
  'send': [["path",{"d":"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"}], ["path",{"d":"m21.854 2.147-10.94 10.939"}]],
  'link': [["path",{"d":"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"}], ["path",{"d":"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"}]],
  'lock': [["rect",{"width":"18", "height":"11", "x":"3", "y":"11", "rx":"2", "ry":"2"}], ["path",{"d":"M7 11V7a5 5 0 0 1 10 0v4"}]],
  'trending-up': [["path",{"d":"M16 7h6v6"}], ["path",{"d":"m22 7-8.5 8.5-5-5L2 17"}]],
  'trending-down': [["path",{"d":"M16 17h6v-6"}], ["path",{"d":"m22 17-8.5-8.5-5 5L2 7"}]],
  'save': [["path",{"d":"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}], ["path",{"d":"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}], ["path",{"d":"M7 3v4a1 1 0 0 0 1 1h7"}]],
  'shield-check': [["path",{"d":"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}], ["path",{"d":"m9 12 2 2 4-4"}]],
  'user-plus': [["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}], ["circle",{"cx":"9", "cy":"7", "r":"4"}], ["line",{"x1":"19", "x2":"19", "y1":"8", "y2":"14"}], ["line",{"x1":"22", "x2":"16", "y1":"11", "y2":"11"}]],
} satisfies Record<string, IconNode>

export type IconName = keyof typeof ICONS
export const ICON_NAMES = Object.keys(ICONS) as IconName[]

const SIZES = { small: 16, medium: 20, large: 24 } as const
const STROKE = 1.75

/** 아이콘 — 크기 셋(16 · 20 · 24) · 선 1.75 고정 · 글자 색을 따른다. 뜻이 있으면 label(화면 읽기), 없으면 숨김.
 *  🆕 §13-9 spin = 제자리에서 돈다(로딩 · 다시 불러오는 중) — 「동작 줄이기」면 느리게. */
export function Icon({
  name,
  size = 'medium',
  label,
  className,
  spin = false,
}: {
  name: IconName
  size?: keyof typeof SIZES
  label?: string | undefined
  className?: string | undefined
  spin?: boolean | undefined
}) {
  const px = SIZES[size]
  const cls = ['lds-icon', spin ? 'lds-icon--spin' : null, className].filter(Boolean).join(' ')
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cls}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {(ICONS[name] as IconNode).map(([Tag, attrs], i) => (
        <Tag key={i} {...attrs} />
      ))}
    </svg>
  )
}
