// Einheiten. f rechnet in die Grundeinheit der Kategorie um, o ist ein Versatz (nur Temperatur).

const u = (id, sym, name, f, alias = [], o = 0) => ({ id, sym, name, f, alias, o });

export const CATEGORIES = [
  { id: 'waehrung', name: 'Währung', from: 'EUR', to: 'USD', units: [] },
  { id: 'laenge', name: 'Länge', from: 'km', to: 'mi', units: [
    u('mm', 'mm', 'Millimeter', 0.001), u('cm', 'cm', 'Zentimeter', 0.01), u('dm', 'dm', 'Dezimeter', 0.1),
    u('m', 'm', 'Meter', 1), u('km', 'km', 'Kilometer', 1000), u('zoll', 'Zoll', 'Zoll', 0.0254, ['inch']),
    u('ft', 'ft', 'Fuß', 0.3048, ['fuß']), u('yd', 'yd', 'Yard', 0.9144, ['yard']),
    u('mi', 'mi', 'Meile', 1609.344, ['meile', 'meilen', 'miles']), u('sm', 'sm', 'Seemeile', 1852, ['seemeile', 'seemeilen']),
  ] },
  { id: 'flaeche', name: 'Fläche', from: 'm2', to: 'ar', units: [
    u('cm2', 'cm²', 'Quadratzentimeter', 1e-4, ['cm2']), u('m2', 'm²', 'Quadratmeter', 1, ['m2']), u('ar', 'a', 'Ar', 100),
    u('ha', 'ha', 'Hektar', 1e4), u('km2', 'km²', 'Quadratkilometer', 1e6, ['km2']),
    u('ft2', 'ft²', 'Quadratfuß', 0.09290304, ['ft2']), u('ac', 'ac', 'Acre', 4046.8564224, ['acre']),
  ] },
  { id: 'volumen', name: 'Volumen', from: 'l', to: 'gal', units: [
    u('ml', 'ml', 'Milliliter', 0.001), u('cl', 'cl', 'Zentiliter', 0.01), u('dl', 'dl', 'Deziliter', 0.1),
    u('l', 'l', 'Liter', 1, ['liter']), u('m3', 'm³', 'Kubikmeter', 1000, ['m3']),
    u('floz', 'fl oz', 'Flüssigunze (US)', 0.0295735295625), u('gal', 'gal', 'Gallone (US)', 3.785411784, ['gallone', 'gallonen']),
  ] },
  { id: 'gewicht', name: 'Gewicht', from: 'kg', to: 'lb', units: [
    u('mg', 'mg', 'Milligramm', 1e-6), u('g', 'g', 'Gramm', 0.001), u('dag', 'dag', 'Dekagramm', 0.01, ['deka']),
    u('kg', 'kg', 'Kilogramm', 1), u('t', 't', 'Tonne', 1000, ['tonne', 'tonnen']),
    u('oz', 'oz', 'Unze', 0.028349523125), u('lb', 'lb', 'Pfund (lb)', 0.45359237, ['lbs']),
  ] },
  { id: 'temperatur', name: 'Temperatur', from: 'c', to: 'f', units: [
    u('c', '°C', 'Grad Celsius', 1, ['celsius'], 273.15),
    u('f', '°F', 'Grad Fahrenheit', 5 / 9, ['fahrenheit'], 273.15 - 32 * 5 / 9),
    u('k', 'K', 'Kelvin', 1, ['kelvin']),
  ] },
  { id: 'tempo', name: 'Geschwindigkeit', from: 'kmh', to: 'mph', units: [
    u('kmh', 'km/h', 'Kilometer pro Stunde', 1 / 3.6, ['kmh']), u('ms', 'm/s', 'Meter pro Sekunde', 1),
    u('mph', 'mph', 'Meilen pro Stunde', 0.44704), u('kn', 'kn', 'Knoten', 1852 / 3600, ['knoten']),
  ] },
  { id: 'zeit', name: 'Zeit', from: 'h', to: 'min', units: [
    u('s', 's', 'Sekunde', 1, ['sek', 'sekunde', 'sekunden']), u('min', 'min', 'Minute', 60, ['minute', 'minuten']),
    u('h', 'h', 'Stunde', 3600, ['std', 'stunde', 'stunden']), u('d', 'd', 'Tag', 86400, ['tag', 'tage', 'tagen']),
    u('wo', 'Wo.', 'Woche', 604800, ['woche', 'wochen']), u('jahr', 'J.', 'Jahr (365 Tage)', 31536000, ['jahre', 'jahren']),
  ] },
  { id: 'daten', name: 'Datenmenge', from: 'gb', to: 'mb', units: [
    u('bit', 'bit', 'Bit', 0.125), u('byte', 'B', 'Byte', 1), u('kb', 'kB', 'Kilobyte', 1e3), u('mb', 'MB', 'Megabyte', 1e6),
    u('gb', 'GB', 'Gigabyte', 1e9), u('tb', 'TB', 'Terabyte', 1e12),
    u('kib', 'KiB', 'Kibibyte', 1024), u('mib', 'MiB', 'Mebibyte', 1024 ** 2), u('gib', 'GiB', 'Gibibyte', 1024 ** 3),
  ] },
  { id: 'energie', name: 'Energie', from: 'kcal', to: 'kj', units: [
    u('j', 'J', 'Joule', 1, ['joule']), u('kj', 'kJ', 'Kilojoule', 1000), u('kcal', 'kcal', 'Kilokalorie', 4184),
    u('wh', 'Wh', 'Wattstunde', 3600), u('kwh', 'kWh', 'Kilowattstunde', 3.6e6),
  ] },
];

const CURRENCY_NAMES = {
  EUR: 'Euro', USD: 'US-Dollar', GBP: 'Britisches Pfund', CHF: 'Schweizer Franken', JPY: 'Japanischer Yen',
  AUD: 'Australischer Dollar', BRL: 'Brasilianischer Real', CAD: 'Kanadischer Dollar', CNY: 'Chinesischer Yuan',
  CZK: 'Tschechische Krone', DKK: 'Dänische Krone', HKD: 'Hongkong-Dollar', HUF: 'Ungarischer Forint',
  IDR: 'Indonesische Rupiah', ILS: 'Israelischer Schekel', INR: 'Indische Rupie', ISK: 'Isländische Krone',
  KRW: 'Südkoreanischer Won', MXN: 'Mexikanischer Peso', MYR: 'Malaysischer Ringgit', NOK: 'Norwegische Krone',
  NZD: 'Neuseeland-Dollar', PHP: 'Philippinischer Peso', PLN: 'Polnischer Złoty', RON: 'Rumänischer Leu',
  SEK: 'Schwedische Krone', SGD: 'Singapur-Dollar', THB: 'Thailändischer Baht', TRY: 'Türkische Lira', ZAR: 'Südafrikanischer Rand',
};
const SYMBOLS = { '€': 'EUR', $: 'USD', '£': 'GBP', '¥': 'JPY' };

for (const c of CATEGORIES) for (const x of c.units) x.dim = c.id;

let byName, special;
function index() {
  byName = new Map();
  special = [];
  for (const c of CATEGORIES) for (const x of c.units) {
    for (const n of [x.sym, x.name, ...x.alias]) {
      const key = n.toLowerCase();
      if (!byName.has(key)) byName.set(key, x);
      // Namen, die nicht aus reinen Buchstaben bestehen, erkennt der Parser vorab (km/h, m², °C).
      if (/^[^\s(]+$/.test(n) && !/^\p{L}+$/u.test(n) && !n.endsWith('.')) special.push([n, x]);
    }
  }
  special.sort((a, b) => b[0].length - a[0].length);
}
index();

/** kurse: Inhalt von data/kurse.json, Kurse je 1 Euro */
export function setRates(kurse) {
  const cat = CATEGORIES[0];
  const all = { EUR: 1, ...kurse };
  const known = Object.keys(CURRENCY_NAMES).filter(k => all[k] > 0);
  cat.units = known.map(k => ({ id: k, sym: k, name: CURRENCY_NAMES[k], f: 1 / all[k], alias: [], o: 0, dim: cat.id }));
  index();
}

export const category = id => CATEGORIES.find(c => c.id === id) ?? CATEGORIES[1];
export const unitIn = (cat, id) => cat.units.find(x => x.id === id);

export const units = {
  find: name => byName.get(name.toLowerCase()) ?? null,
  symbol: c => (SYMBOLS[c] ? byName.get(SYMBOLS[c].toLowerCase()) ?? null : null),
  matchSpecial(src, i, vars) {
    for (const [n, unit] of special) {
      if (src.substr(i, n.length).toLowerCase() !== n.toLowerCase()) continue;
      if (/[\p{L}\d]/u.test(src[i + n.length] ?? '')) continue;
      const lead = /^\p{L}+/u.exec(n)?.[0];
      if (lead && vars?.has(src.substr(i, lead.length))) continue;
      return { unit, length: n.length };
    }
    return null;
  },
};
