/**
 * SELL-X product logo, option A (customer comment 12, chosen 2026-12-02): bold wordmark with the X
 * in the accent colour. The text follows the theme (currentColor); the source files are in
 * discussions/02_2026-10-16_continue-development-local/outputs/sellx-logos.
 */
export function SellxLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 480 156" role="img" aria-label="SELL-X">
      <text x="28" y="108" fontFamily="'Montserrat','Segoe UI','Helvetica Neue',Arial,sans-serif" fontSize="92" fontWeight="800"
        letterSpacing="2" fill="currentColor">SELL</text>
      <rect x="262" y="66" width="34" height="13" rx="3" fill="currentColor" />
      <g transform="translate(312 30)" strokeLinecap="round">
        <path d="M8 8 L92 92" stroke="#E6007E" strokeWidth="22" />
        <path d="M92 8 L8 92" stroke="currentColor" strokeWidth="22" />
      </g>
    </svg>
  );
}
