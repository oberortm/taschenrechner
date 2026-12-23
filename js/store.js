// Alles bleibt im Speicher dieses Browsers (localStorage).
const PREFIX = 'taschenrechner.';

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

/** Gibt false zurück, wenn der Browser nicht speichern kann (voll oder gesperrt). */
export function write(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch { return false; }
}

export function clearAll() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch { /* gesperrter Speicher enthält auch nichts */ }
}

const DEFAULTS = { format: 'system', rundung: 'voll', haptik: true, start: 'rechner', thema: 'system' };
export const settings = { ...DEFAULTS, ...read('einstellungen', {}) };

export function setSetting(key, value) {
  settings[key] = value;
  write('einstellungen', settings);
}

export const history = {
  list: read('verlauf', []),
  add(entry) {
    this.list.unshift(entry);
    // Ist der Speicher voll, machen die ältesten Einträge Platz.
    while (!write('verlauf', this.list) && this.list.length > 50) this.list.splice(-Math.ceil(this.list.length / 10));
  },
  clear() { this.list = []; write('verlauf', []); },
};
