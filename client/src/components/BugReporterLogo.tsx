// ─── BugReporterLogo ──────────────────────────────────────────────────────────
//
// CSS gradient text — avoids SVG linearGradient url() references which break
// inside backdrop-filter compositing layers (a known browser limitation).
//
// Technique: background-clip: text + transparent text fill, which works
// reliably everywhere including blurred nav bars.
//
// Usage:
//   <BugReporterLogo />            // default width ~180 (scales via font-size)
//   <BugReporterLogo width={120} />

interface Props {
  width?: number;
}

// Base design: Quicksand 500, 30px font = ~170px rendered width
// Scale font-size proportionally to the requested width.
const BASE_WIDTH    = 170;
const BASE_FONT_PX  = 30;

export function BugReporterLogo({ width = 180 }: Props) {
  const fontSize = Math.round((width / BASE_WIDTH) * BASE_FONT_PX);

  return (
    <span
      aria-label="BugReport"
      style={{
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        fontWeight: 700,
        fontSize: `${fontSize}px`,
        letterSpacing: '-0.5px',
        lineHeight: 1,
        display: 'inline-block',

        // CSS gradient text — no SVG, no ID collisions, works in backdrop-filter
        // paddingBottom gives descenders (g, y, p…) room so they aren't clipped
        paddingBottom: '4px',
        background: 'linear-gradient(90deg, #3b82f6 0%, #22d3ee 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      }}
    >
      BugReport
    </span>
  );
}
