/**
 * Íconos SVG expresivos para filtros visuales de la carta (estilo intuitivo de 1 mirada).
 * Todos usan `currentColor` para adaptarse automáticamente al estado activo/inactivo.
 */
export const CATEGORY_ICONS = {
  all: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/>
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/>
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/>
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>
  </svg>`,

  ofertas: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12.5 3.5c.8 2.6-.5 4.4-1.5 5.4-.5-1.1-.8-2.2-.8-3.2C7.8 7.6 6 10.6 6 13.6A6 6 0 0018 13c0-3.2-2.2-6.5-5.5-9.5z"/>
    <path d="M10.2 16.5a2 2 0 003.6 0"/>
  </svg>`,

  combos: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 11h9v4a4.5 4.5 0 01-9 0v-4z"/>
    <path d="M13 12h1.6a1.8 1.8 0 010 3.6H13"/>
    <path d="M6.5 8.5c0-.9.7-1.4.7-2.2M9.8 8.5c0-.9.7-1.4.7-2.2"/>
    <path d="M15.5 18.5c1.8-2.6 3.5-4.3 4.8-3.5 1.1.7.7 3.2-1.8 4.4"/>
    <path d="M14.5 19.5h6"/>
  </svg>`,

  'espresso-bar': `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 9.5h11.5v4.8a5.2 5.2 0 01-10.4 0v-4.8z"/>
    <path d="M16 10.8h1.8a2.2 2.2 0 010 4.4H16"/>
    <path d="M3.5 19.5h14.5"/>
    <path d="M8 6.8c0-1 .8-1.5.8-2.5M12 6.8c0-1 .8-1.5.8-2.5"/>
  </svg>`,

  metodos: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5.5 6h13l-5 7v2.5h-3V13l-5-7z"/>
    <path d="M8 15.5h8v2a3 3 0 01-3 3h-2a3 3 0 01-3-3v-2z"/>
    <path d="M10.5 3.5h3"/>
  </svg>`,

  salados: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 12c1.2-3.5 4.2-5.5 7-5.5s5.8 2 7 5.5"/>
    <path d="M4 12h16v2.2a2.8 2.8 0 01-2.8 2.8H6.8A2.8 2.8 0 014 14.2V12z"/>
    <path d="M7 14.5h10"/>
    <path d="M9 10l1 2M15 10l-1 2"/>
  </svg>`,

  postres: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 11.5l7.5-4.5 7.5 4.5v6.5a1.5 1.5 0 01-1.5 1.5H6a1.5 1.5 0 01-1.5-1.5v-6.5z"/>
    <path d="M4.5 13.5c2 1.2 3.5 1.2 5 0s3.5-1.2 5 0 3.5 1.2 5 0"/>
    <circle cx="12" cy="5" r="1.6"/>
  </svg>`,

  adicionales: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.5 9.5h9l-1 9.5a1.8 1.8 0 01-1.8 1.6H10.3A1.8 1.8 0 018.5 19l-1-9.5z"/>
    <path d="M6.5 9.5h11"/>
    <path d="M8.5 9.5a3.5 3.5 0 017 0"/>
    <path d="M13.5 5l2-2.2"/>
  </svg>`,

  'cafe-250g': `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6.5 7.5L8 4h8l1.5 3.5V19a1.5 1.5 0 01-1.5 1.5H8A1.5 1.5 0 016.5 19V7.5z"/>
    <path d="M6.5 7.5h11"/>
    <ellipse cx="12" cy="14" rx="2.6" ry="3.4" transform="rotate(-18 12 14)"/>
    <path d="M11.2 11.1c.6 1.5.5 3.2 1.4 5.7"/>
  </svg>`
};

/**
 * Respaldo visual instantáneo en formato Data URI si alguna foto referencial externa falla.
 */
export const FALLBACK_THUMB_SVG = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect width="120" height="120" fill="#082f2d"/>
    <circle cx="60" cy="60" r="44" fill="#124540"/>
    <path d="M36 52h36v18a18 18 0 01-36 0V52z" fill="#f5ebd6"/>
    <path d="M72 56h6a7 7 0 010 14h-6" fill="none" stroke="#f5ebd6" stroke-width="5" stroke-linecap="round"/>
    <rect x="33" y="88" width="46" height="5" rx="2.5" fill="#c48b47"/>
    <path d="M47 41c0-5 4-6 4-10M59 41c0-5 4-6 4-10" fill="none" stroke="#c48b47" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`
)}`;
