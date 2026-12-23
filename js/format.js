// Zahlen anzeigen: Zahlenformat und Rundung aus den Einstellungen.

const NNBSP = '\u202f';

export const FORMATS = {
  komma: { name: 'Komma', dec: '.', grp: ',' },
  punkt: { name: 'Punkt', dec: ',', grp: '.' },
  leer: { name: 'Leerzeichen', dec: ',', grp: NNBSP },
  apostroph: { name: 'Apostroph', dec: '.', grp: "'" },
  keines: { name: 'Keines', dec: '.', grp: '' },
};

export function systemFormat(locale) {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234567.89);
  const of = type => parts.find(p => p.type === type)?.value;
  const grp = of('group') ?? '';
  return { name: 'System', dec: of('decimal') ?? ',', grp: /\s/.test(grp) ? NNBSP : grp };
}

export const getFormat = key => FORMATS[key] ?? systemFormat();

export const group = (digits, grp) => (grp ? digits.replace(/\B(?=(\d{3})+$)/g, grp) : digits);

function roundTo(a, n) {
  // Über den Dezimaltext runden, damit 1,005 auf zwei Stellen 1,01 ergibt.
  const shift = (x, by) => { const [m, e = 0] = String(x).split('e'); return Number(`${m}e${Number(e) + by}`); };
  return shift(Math.round(shift(a, n)), -n);
}

/** digits: 'voll' oder Zahl der Nachkommastellen */
export function formatNumber(v, fmt, digits = 'voll') {
  const a = Math.abs(v);
  let out;
  if (a >= 1e15 || (digits === 'voll' && a !== 0 && a < 1e-9)) {
    const [m, e] = a.toExponential(9).split('e');
    out = m.replace(/\.?0+$/, '').replace('.', fmt.dec) + 'E' + String(Number(e)).replace('-', '−');
  } else {
    const intLength = a < 1 ? 1 : Math.floor(Math.log10(a)) + 1;
    const places = Math.min(digits === 'voll' ? 10 : digits, Math.max(0, 15 - intLength));
    const r = roundTo(Number(a.toPrecision(15)), places);
    const [int, frac = ''] = r.toFixed(places).split('.');
    const f = frac.replace(/0+$/, '');
    out = group(int, fmt.grp) + (f && fmt.dec + f);
    if (r === 0) return out;
  }
  return (v < 0 ? '−' : '') + out;
}

export function formatQuantity(q, fmt, digits) {
  if (!q.u) return formatNumber(q.v, fmt, digits);
  if (q.u.dim !== 'waehrung' || Math.abs(q.v) >= 1e15) return `${formatNumber(q.v, fmt, digits)} ${q.u.sym}`;
  // Geldbeträge: höchstens zwei Stellen, und dann immer beide (43,20 statt 43,2).
  const places = digits === 'voll' ? 2 : Math.min(digits, 2);
  let s = formatNumber(q.v, fmt, places);
  const at = s.lastIndexOf(fmt.dec);
  if (places === 2 && at >= 0 && s.length - at === 2) s += '0';
  return `${s} ${q.u.sym}`;
}
