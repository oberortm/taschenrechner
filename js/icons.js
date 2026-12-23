// Alle Zeichen und Symbole sind für dieses Projekt gezeichnet.
const svg = (box, width, body, cls) =>
  `<svg class="${cls}" viewBox="${box}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

// Tasten des einfachen Rechners, Mittelpunkt 0/0, drei Einheiten sind ein Pixel.
const glyph = body => svg('-36 -36 72 72', 7, body, 'glyph');
export const GLYPHS = {
  C: glyph('<path d="M16-11a19 19 0 1 0 0 22"/>'),
  '(': glyph('<path d="M4-25C-10-11-10 11 4 25"/>'),
  ')': glyph('<path d="M-7-25C7-11 7 11-7 25"/>'),
  '/': glyph('<path d="M-25 0h50"/><g fill="currentColor" stroke="none"><circle cy="-18" r="5.6"/><circle cy="18" r="5.6"/></g>'),
  '*': glyph('<path d="M-20-20 20 20M20-20-20 20"/>'),
  '-': glyph('<path d="M-25 0h50"/>'),
  '+': glyph('<path d="M-25 0h50M0-25v50"/>'),
  '=': glyph('<path d="M-25-9h50M-25 9h50"/>'),
  0: glyph('<ellipse rx="20.5" ry="29"/>'),
  1: glyph('<path d="M-9-18 4-27v54"/>'),
  2: glyph('<path d="M-13-18C-10-31 14-31 14-13c0 4-1 6-3 9L-13 27h27"/>'),
  3: glyph('<path d="M-14-27h27L-2-5a16 16 0 1 1-11 27"/>'),
  4: glyph('<path d="M-1-29-14 9h26M12-9v36"/>'),
  5: glyph('<path d="M14-27H-9l-5 27a16.3 16.3 0 1 1 1 23"/>'),
  6: glyph('<circle cy="11" r="16"/><path d="M-14 3 4-27"/>'),
  7: glyph('<path d="M-14-25h27L-4 29"/>'),
  8: glyph('<circle cy="-16" r="14.5"/><circle cy="14" r="16.5"/>'),
  9: glyph('<circle cy="-11" r="16"/><path d="M14-3-4 27"/>'),
  '.': glyph('<path d="M0 25-5 43" stroke-width="9"/>'),
  back: glyph('<path d="M-17-23h44v46h-44L-31 0ZM-5-7 9 7M9-7-5 7"/>'),
};

const icon = body => svg('0 0 24 24', 2, body, 'icon');
export const ICONS = {
  format: icon('<path d="M8 13v2.5c0 1.4-.6 2.3-1.7 3M16.5 13v2"/>'),
  rundung: icon('<path d="M3 17h.01M8.5 7.5A2 2 0 0 0 6.5 9.5v5a2 2 0 0 0 4 0v-5a2 2 0 0 0-2-2ZM17 7.5a2 2 0 0 0-2 2v5a2 2 0 0 0 4 0v-5a2 2 0 0 0-2-2Z"/>'),
  haptik: icon('<rect x="7.5" y="3" width="9" height="18" rx="1.5"/><path d="M4.2 8v8M19.8 8v8M1.2 10v4M22.8 10v4"/>'),
  start: icon('<path d="M12 2.5V11M7.7 5.2a8.5 8.5 0 1 0 8.6 0"/>'),
  thema: icon('<path d="M12 2.5a9.5 9.5 0 1 0 0 19c1.7 0 2-1 2-2.2 0-2 1-3.3 3-3.3h2.2c1.5 0 2.3-1 2.3-2.8C21.5 7 17.5 2.5 12 2.5Z"/><path d="M7 13.5h.01M7.5 9h.01M12 6.8h.01M16.5 9h.01"/>'),
  bewerten: icon('<path d="M10 5.5c.9 4.3 2.4 5.8 7 7-4.6 1.2-6.1 2.7-7 7-.9-4.3-2.4-5.8-7-7 4.6-1.2 6.1-2.7 7-7ZM17 1.8v4M15 3.8h4M21.3 6.8v3M19.8 8.3h3"/>'),
  faq: icon('<path d="M7 8.5C7 5.5 9 4 12 4s5.5 1.7 5.5 4.5c0 3.5-5.5 3.3-5.5 6.5M12 20h.01"/>'),
  feedback: icon('<rect x="2.5" y="4.5" width="19" height="15" rx="1"/><path d="m3 5.5 9 8 9-8"/>'),
  ueber: icon('<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5h.01M11.2 11.5h.8c.3 0 .5.2.5.5V16h1"/>'),
  wetter: icon('<path d="M7 20.5h10a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.3 14 3.5 3.5 0 0 0 7 20.5ZM5 11.5a4 4 0 1 1 7.5-3.3"/>'),
  radio: icon('<circle cx="12" cy="12" r="2.5"/><path d="M7 17a7 7 0 0 1 0-10M17 7a7 7 0 0 1 0 10M3.7 20.3a11.7 11.7 0 0 1 0-16.6M20.3 3.7a11.7 11.7 0 0 1 0 16.6"/>'),
  back: svg('0 0 24 24', 1.7, '<path d="M9 5h11.5v14H9L2.5 12ZM12 9.5l5 5M17 9.5l-5 5"/>', 'icon'),
  tausch: icon('<path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4"/>'),
  haken: icon('<path d="m6.5 12.5 4 4 7.5-8"/>'),
  an: icon('<circle cx="12" cy="12" r="9.5"/><path d="m8.3 12.3 2.6 2.6 4.9-5.2"/>'),
  aus: icon('<circle cx="12" cy="12" r="9.5"/>'),
};
