/** The app's robot (app/lib/coach_chat.dart, _FitBotPainter), on the same 64-unit grid: Levlofit AI, the coach. */
export function FitBot({ size = 44 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="shrink-0">
      <circle cx="32" cy="32" r="32" fill="#3a3a3e" />
      <g fill="#f0eee9">
        <rect x="31" y="12" width="2" height="7" rx="1" />
        <rect x="13" y="21" width="4" height="12" rx="2" />
        <rect x="47" y="21" width="4" height="12" rx="2" />
        <rect x="16" y="18" width="32" height="28" rx="10" />
      </g>
      <g fill="#ff6a1a">
        <circle cx="32" cy="11" r="2.6" />
        <rect x="16" y="22.5" width="32" height="4.5" />
      </g>
      <rect x="20" y="29" width="24" height="12" rx="6" fill="#3a3a3e" />
      <g fill="#ff6a1a">
        <rect x="25.5" y="32.5" width="4" height="5" rx="2" />
        <rect x="34.5" y="32.5" width="4" height="5" rx="2" />
      </g>
    </svg>
  );
}
