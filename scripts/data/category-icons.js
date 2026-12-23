/**
 * Íconos SVG expresivos para filtros visuales de la nueva carta de Ramos Coffee.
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

  clasicos: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 9.5h11.5v4.8a5.2 5.2 0 01-10.4 0v-4.8z"/>
    <path d="M16 10.8h1.8a2.2 2.2 0 010 4.4H16"/>
    <path d="M3.5 19.5h14.5"/>
    <path d="M8 6.8c0-1 .8-1.5.8-2.5M12 6.8c0-1 .8-1.5.8-2.5"/>
  </svg>`,

  'cold-brew': `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.5 6.5h9l-1 12.2a1.8 1.8 0 01-1.8 1.6h-3.4a1.8 1.8 0 01-1.8-1.6l-1-12.2z"/>
    <path d="M6.5 6.5h11"/>
    <rect x="9.5" y="10" width="3" height="3" rx="0.6" transform="rotate(-12 11 11.5)"/>
    <rect x="12" y="13.5" width="2.8" height="2.8" rx="0.6" transform="rotate(14 13.4 14.9)"/>
    <path d="M14.5 6.5l2-3"/>
  </svg>`,

  especiales: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.8 7.2 18.4l.9-5.4L4.2 9.2l5.4-.8L12 3.5z"/>
  </svg>`,

  frappes: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.5 9.5h9l-1 9.5a1.8 1.8 0 01-1.8 1.6h-3.4A1.8 1.8 0 018.5 19l-1-9.5z"/>
    <path d="M6.5 9.5h11"/>
    <path d="M8.5 9.5a3.5 3.5 0 017 0"/>
    <path d="M13.5 5l2-2.2"/>
  </svg>`,

  extras: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 7h8l-1 12.2a1.8 1.8 0 01-1.8 1.6h-2.4A1.8 1.8 0 019 19.2L8 7z"/>
    <path d="M9.5 7l-1-3"/>
    <circle cx="15" cy="6.5" r="2.5"/>
    <path d="M8.5 12h7"/>
  </svg>`,

  postres: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 11.5l7.5-4.5 7.5 4.5v6.5a1.5 1.5 0 01-1.5 1.5H6a1.5 1.5 0 01-1.5-1.5v-6.5z"/>
    <path d="M4.5 13.5c2 1.2 3.5 1.2 5 0s3.5-1.2 5 0 3.5 1.2 5 0"/>
    <circle cx="12" cy="5" r="1.6"/>
  </svg>`,

  salados: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 12c1.2-3.5 4.2-5.5 7-5.5s5.8 2 7 5.5"/>
    <path d="M4 12h16v2.2a2.8 2.8 0 01-2.8 2.8H6.8A2.8 2.8 0 014 14.2V12z"/>
    <path d="M7 14.5h10"/>
    <path d="M9 10l1 2M15 10l-1 2"/>
  </svg>`
};

export const BRAND_ICONS = {
  instagram: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5"/>
    <circle cx="12" cy="12" r="4"/>
    <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none"/>
  </svg>`,

  tiktok: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
    <path d="M16.6 5.82A4.28 4.28 0 0115.54 3h-3.09v12.4a2.59 2.59 0 01-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 004.3 1.38V7.3s-1.88.09-3.24-1.48z"/>
  </svg>`,

  maps: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 21.5s-6.5-5.6-6.5-10.7a6.5 6.5 0 1113 0c0 5.1-6.5 10.7-6.5 10.7z"/>
    <circle cx="12" cy="10.8" r="2.4" fill="currentColor" stroke="none"/>
  </svg>`,

  pedidosya: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
    <path d="M6.2 4h7.1c3.5 0 5.7 2.1 5.7 5.3 0 3.3-2.3 5.5-5.9 5.5H10l-.8 5.2H5.6L8.2 4H6.2zm4.3 7.6h2.2c1.6 0 2.7-.8 2.7-2.2 0-1.3-.9-2.1-2.4-2.1h-1.8l-.7 4.3z"/>
  </svg>`
};

/**
 * Respaldo visual instantáneo en formato Data URI si alguna foto referencial falla.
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
