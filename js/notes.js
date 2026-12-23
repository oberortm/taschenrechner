// Notizblock: jede Zeile ist Text oder eine Rechnung, Ergebnisse können Namen bekommen.
import { evaluate, MathError } from './engine.js';
import { units } from './units.js';

const ASSIGN = /^\s*([\p{L}_][\p{L}\d_]*)\s*=(?!=)\s*(.+)$/u;
const LABEL = /^\s*[\p{L}][^:=]*:\s*(?=.*\d)(.+)$/u;
const SUM = /^\s*(summe|sum|total|gesamt)\s*$/iu;

/** Gibt je Zeile { value } , { error } oder null (nur Text) zurück. */
export function evaluateNotes(text, { num, rad = true }) {
  const vars = new Map();
  let block = [];
  return text.split('\n').map(raw => {
    const line = raw.replace(/(^|\s)(#|\/\/).*$/, '');
    if (!line.trim()) { if (!raw.trim()) block = []; return null; }

    const assign = ASSIGN.exec(line);
    const src = assign?.[2] ?? LABEL.exec(line)?.[1] ?? line;
    try {
      let value;
      if (SUM.test(src) && !vars.has(src.trim())) {
        if (!block.length) return null;
        const own = new Map(block.map((v, i) => [`z${i}`, v]));
        value = evaluate([...own.keys()].join(' + '), { vars: own, units });
        block = [];
      } else {
        value = evaluate(src, { vars, units, num, rad });
        if (!value.pct) block.push(value);
      }
      if (assign) vars.set(assign[1], value);
      return { value };
    } catch (e) {
      // Fehler nur zeigen, wenn die Zeile sicher eine Rechnung war. Alles andere ist Text.
      return e instanceof MathError ? { error: e.message } : null;
    }
  });
}
