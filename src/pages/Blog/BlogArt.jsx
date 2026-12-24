/**
 * Clean vector-editorial SVG covers for Health Blog articles.
 * Zero external network dependencies, crisp scaling on all screens (350px+).
 */
const ART_THEMES = {
  "safe-medicine-storage": {
    bg1: "#ede9fe",
    bg2: "#ddd6fe",
    accent: "#6558d3",
    soft: "#a78bfa",
    renderGlyph: () => (
      <g transform="translate(200 120)">
        <rect x="-56" y="-44" width="112" height="88" rx="18" fill="#ffffff" />
        <rect x="-42" y="-28" width="84" height="56" rx="10" fill="#f5f3ff" />
        <path d="M-8 -18h16v12h12v16H8v12H-8V10h-12V-6h12z" fill="#6558d3" />
        <rect x="-24" y="-58" width="48" height="16" rx="8" fill="#6558d3" />
      </g>
    ),
  },
  "daily-vitamins-guide": {
    bg1: "#ecfdf5",
    bg2: "#d1fae5",
    accent: "#059669",
    soft: "#34d399",
    renderGlyph: () => (
      <g transform="translate(200 120)">
        <g transform="rotate(-24)">
          <rect x="-54" y="-22" width="108" height="44" rx="22" fill="#ffffff" />
          <path d="M0 -22h32a22 22 0 0 1 0 44H0z" fill="#059669" />
          <circle cx="-26" cy="-4" r="5" fill="#d1fae5" />
          <circle cx="-14" cy="8" r="3" fill="#a7f3d0" />
        </g>
        <circle cx="54" cy="-34" r="14" fill="#fbbf24" opacity="0.9" />
      </g>
    ),
  },
  "simple-skincare-routine": {
    bg1: "#f0fdfa",
    bg2: "#ccfbf1",
    accent: "#0f766e",
    soft: "#2dd4bf",
    renderGlyph: () => (
      <g transform="translate(200 120)">
        <path
          d="M0 -56 C30 -18 46 8 46 28 A46 46 0 0 1 -46 28 C-46 8 -30 -18 0 -56 Z"
          fill="#ffffff"
        />
        <path
          d="M0 -34 C20 -6 30 12 30 26 A30 30 0 0 1 -30 26 C-30 12 -20 -6 0 -34 Z"
          fill="#0f766e"
          opacity="0.16"
        />
        <circle cx="-12" cy="24" r="7" fill="#0f766e" opacity="0.35" />
        <path d="M46 -30 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#0f766e" />
      </g>
    ),
  },
  "reading-prescription-label": {
    bg1: "#eff6ff",
    bg2: "#dbeafe",
    accent: "#2563eb",
    soft: "#60a5fa",
    renderGlyph: () => (
      <g transform="translate(200 120)">
        <rect x="-48" y="-58" width="96" height="116" rx="14" fill="#ffffff" />
        <rect x="-32" y="-36" width="64" height="10" rx="5" fill="#2563eb" />
        <rect x="-32" y="-14" width="52" height="8" rx="4" fill="#bfdbfe" />
        <rect x="-32" y="4" width="60" height="8" rx="4" fill="#bfdbfe" />
        <rect x="-32" y="22" width="42" height="8" rx="4" fill="#bfdbfe" />
        <circle cx="34" cy="36" r="18" fill="#2563eb" />
        <path d="M26 36l6 6 12-12" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
  },
  "hydration-and-sleep": {
    bg1: "#f5f3ff",
    bg2: "#e0e7ff",
    accent: "#4f46e5",
    soft: "#818cf8",
    renderGlyph: () => (
      <g transform="translate(200 120)">
        <path
          d="M-6 -46 A48 48 0 1 0 42 22 A36 36 0 1 1 -6 -46 Z"
          fill="#ffffff"
        />
        <circle cx="34" cy="-28" r="5" fill="#4f46e5" opacity="0.7" />
        <circle cx="54" cy="-8" r="3.5" fill="#818cf8" />
        <path d="M18 -46 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#4f46e5" />
      </g>
    ),
  },
  "sun-protection-tips": {
    bg1: "#fffbeb",
    bg2: "#fef3c7",
    accent: "#d97706",
    soft: "#fbbf24",
    renderGlyph: () => (
      <g transform="translate(200 120)">
        <circle cx="0" cy="0" r="30" fill="#ffffff" />
        <circle cx="0" cy="0" r="20" fill="#f59e0b" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <rect
            key={angle}
            x="-4"
            y="-56"
            width="8"
            height="16"
            rx="4"
            fill="#d97706"
            transform={`rotate(${angle})`}
          />
        ))}
      </g>
    ),
  },
};

export default function BlogArt({ articleId }) {
  const theme = ART_THEMES[articleId] || ART_THEMES["safe-medicine-storage"];
  const gradId = `blog-grad-${articleId}`;

  return (
    <svg
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.bg1} />
          <stop offset="100%" stopColor={theme.bg2} />
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#${gradId})`} />
      <circle cx="52" cy="44" r="56" fill={theme.soft} opacity="0.18" />
      <circle cx="364" cy="204" r="78" fill={theme.accent} opacity="0.1" />
      <circle cx="330" cy="36" r="18" fill="#ffffff" opacity="0.55" />
      {theme.renderGlyph()}
    </svg>
  );
}
