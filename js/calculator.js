// Zustand eines Rechners: Eingabe als Liste von Tasten, Cursor, Ergebnis.
import { evaluate, SyntaxErr } from './engine.js';
import { group } from './format.js';

// src: Text für den Parser, show: Text für die Anzeige
const T = {
  '+': { src: '+', show: ' + ' }, '-': { src: '-', show: ' − ' }, '*': { src: '*', show: ' × ' }, '/': { src: '/', show: ' ÷ ' },
  neg: { src: '-', show: '−' }, '(': { src: '(', show: '(' }, ')': { src: ')', show: ')' },
  '^': { src: '^', show: '^' }, E: { src: 'ᴇ', show: 'E' }, '%': { src: '%', show: '%' }, '!': { src: '!', show: '!' },
  sq: { src: '²', show: '²' }, cu: { src: '³', show: '³' }, inv: { src: '⁻¹', show: '⁻¹' },
  pi: { src: ' π ', show: 'π' }, e: { src: ' e ', show: 'e' }, '1/': { src: '1/', show: '1/' },
  sqrt: { src: ' sqrt(', show: '√(' }, cbrt: { src: ' cbrt(', show: '³√(' },
  sin: { src: ' sin(', show: 'sin(' }, cos: { src: ' cos(', show: 'cos(' }, tan: { src: ' tan(', show: 'tan(' },
  asin: { src: ' asin(', show: 'sin⁻¹(' }, acos: { src: ' acos(', show: 'cos⁻¹(' }, atan: { src: ' atan(', show: 'tan⁻¹(' },
  ln: { src: ' ln(', show: 'ln(' }, log: { src: ' log(', show: 'log(' }, log2: { src: ' log2(', show: 'log₂(' },
};
const BINARY = new Set(['+', '-', '*', '/']);
const POSTFIX = new Set(['%', '!', 'sq', 'cu', 'inv', '^', 'E']);
const OPENERS = new Set(['(', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'log2']);
const isDigit = t => typeof t === 'string' && /^\d$/.test(t);
const isNum = t => isDigit(t) || t === '.';
const startsValue = t => isNum(t) || typeof t === 'object' || t === 'pi' || t === 'e' || OPENERS.has(t);
const endsValue = t => t !== undefined && (isNum(t) || typeof t === 'object' || [')', 'pi', 'e', '%', '!', 'sq', 'cu', 'inv'].includes(t));

export class Calculator {
  tokens = [];
  caret = 0;
  done = false;       // nach „=“: die nächste Ziffer beginnt neu
  error = null;
  value = 0;
  valid = true;       // value gehört zur aktuellen Eingabe

  constructor(getRad = () => true) { this.getRad = getRad; }

  clear() { Object.assign(this, { tokens: [], caret: 0, done: false, error: null, value: 0, valid: true }); }

  /** Setzt einen fertigen Wert als Eingabe ein, zum Beispiel aus dem Verlauf. */
  load(v) { this.clear(); this.insert({ v }); this.update(); }

  insert(...ts) { this.tokens.splice(this.caret, 0, ...ts); this.caret += ts.length; }

  get prev() { return this.tokens[this.caret - 1]; }

  numberRun() {
    let a = this.caret, b = this.caret;
    while (a > 0 && isNum(this.tokens[a - 1])) a--;
    while (b < this.tokens.length && isNum(this.tokens[b])) b++;
    return { a, b, list: this.tokens.slice(a, b) };
  }

  press(key) {
    if (key === 'C') return this.clear();
    if (key === 'back') return this.backspace();
    if (key === 'left' || key === 'right') return this.move(this.caret + (key === 'left' ? -1 : 1));
    if (this.done || this.error) {
      const keep = !this.error && (BINARY.has(key) || POSTFIX.has(key) || key === '+/-');
      const v = this.value;
      this.clear();
      if (keep) this.insert({ v });
    }
    this.apply(key);
    this.update();
  }

  apply(key) {
    const prev = this.prev;
    const times = () => { if (endsValue(this.prev)) this.insert('*'); };

    // Nach EE folgt nur eine ganze Hochzahl, mit oder ohne Minus.
    const afterE = prev === 'E' || (prev === 'neg' && this.tokens[this.caret - 2] === 'E');
    if (afterE && !isDigit(key) && key !== '-' && key !== '+/-') return;

    if (typeof key === 'object') { times(); this.insert(key); return; }
    if (isDigit(key)) {
      const { a, list } = this.numberRun();
      if (list.length === 1 && list[0] === '0' && this.caret > a) { this.tokens[a] = key; return; }
      if (!isNum(prev)) times();
      this.insert(key);
      return;
    }
    if (key === '.') {
      if (this.numberRun().list.includes('.')) return;
      if (!isDigit(prev)) { times(); this.insert('0'); }
      this.insert('.');
      return;
    }
    if (BINARY.has(key)) {
      if (key === '-' && !endsValue(prev)) {
        if (prev === '+' || prev === '-') this.tokens[this.caret - 1] = '-';
        else if (prev !== 'neg') this.insert('neg');
        return;
      }
      while (BINARY.has(this.prev) || this.prev === 'neg') this.tokens.splice(--this.caret, 1);
      if (endsValue(this.prev)) this.insert(key);
      return;
    }
    if (POSTFIX.has(key)) {
      if (key === 'E' && (!isNum(prev) || this.numberHasExponent())) return;
      if (endsValue(prev)) this.insert(key);
      return;
    }
    if (key === ')') {
      const before = this.tokens.slice(0, this.caret);
      const open = before.filter(t => OPENERS.has(t)).length - before.filter(t => t === ')').length;
      if (open > 0 && endsValue(prev)) this.insert(')');
      return;
    }
    if (key === '10^') { times(); this.insert('1', '0', '^'); return; }
    if (key === '2^') { times(); this.insert('2', '^'); return; }
    if (key === 'e^') { times(); this.insert('e', '^'); return; }
    if (key === '1/x') {
      if (endsValue(prev)) this.insert('inv'); else this.insert('1/');
      return;
    }
    if (key === 'root') { if (endsValue(prev)) this.insert('^', '(', '1/'); return; }
    if (key === '+/-') return this.toggleSign();
    if (T[key]) { if (endsValue(prev)) this.insert('*'); this.insert(key); }
  }

  numberHasExponent() {
    const { a } = this.numberRun();
    return this.tokens[a - 1] === 'E' || (this.tokens[a - 1] === 'neg' && this.tokens[a - 2] === 'E');
  }

  /** Anfang des Werts direkt vor dem Cursor. */
  operandStart() {
    let i = this.caret;
    while (i > 0 && ['%', '!', 'sq', 'cu', 'inv'].includes(this.tokens[i - 1])) i--;
    if (this.tokens[i - 1] === ')') {
      let depth = 0;
      while (i > 0) {
        const t = this.tokens[--i];
        if (t === ')') depth++;
        else if (OPENERS.has(t) && --depth === 0) break;
      }
      return i;
    }
    if (isNum(this.tokens[i - 1])) { while (i > 0 && isNum(this.tokens[i - 1])) i--; return i; }
    return endsValue(this.tokens[i - 1]) ? i - 1 : i;
  }

  toggleSign() {
    const i = this.operandStart();
    if (this.tokens[i - 1] === 'neg') { this.tokens.splice(i - 1, 1); this.caret--; }
    else { this.tokens.splice(i, 0, 'neg'); this.caret++; }
  }

  backspace() {
    if (this.error || this.done) { this.done = false; this.error = null; this.caret = this.tokens.length; }
    if (this.caret > 0) this.tokens.splice(--this.caret, 1);
    this.update();
  }

  move(to) {
    if (this.done) this.done = false;
    this.caret = Math.max(0, Math.min(this.tokens.length, to));
  }

  source(tokens) {
    const vars = new Map();
    const src = tokens.map((t, i) => {
      // Wer mitten in der Eingabe etwas einfügt, kann zwei Werte nebeneinander stellen. Das heißt mal.
      const next = tokens[i + 1];
      const times = next !== undefined && endsValue(t) && startsValue(next) && !(isNum(t) && isNum(next)) ? '*' : '';
      if (typeof t === 'object') { vars.set(`wert${i}`, { v: t.v, u: null, pct: false }); return ` wert${i} ${times}`; }
      return (T[t]?.src ?? t) + times;
    }).join('');
    return { src, vars };
  }

  run(tokens) {
    const { src, vars } = this.source(tokens);
    return evaluate(src, { vars, rad: this.getRad() }).v;
  }

  /** Eingabe so weit ergänzt, dass sie sich ausrechnen lässt. */
  completed() {
    const list = [...this.tokens];
    while (list.length && !endsValue(list.at(-1))) list.pop();
    let open = 0;
    for (const t of list) open += OPENERS.has(t) ? 1 : t === ')' ? -1 : 0;
    while (open-- > 0) list.push(')');
    return list;
  }

  update() {
    this.error = null;
    const list = this.completed();
    if (!list.length) { this.value = 0; this.valid = !this.tokens.length; return; }
    try { this.value = this.run(list); this.valid = true; } catch { this.valid = false; }
  }

  /** Taste „=“. Gibt true zurück, wenn es ein Ergebnis gibt. */
  equals() {
    const list = this.completed();
    if (!list.length || this.done) return false;
    this.tokens = list;
    this.caret = list.length;
    try {
      this.value = this.run(list);
      this.done = this.valid = true;
      return true;
    } catch (e) {
      this.error = e instanceof SyntaxErr ? 'Ungültige Eingabe' : e.message;
      return false;
    }
  }

  /** Anzeige als Liste { text, index }: index ist die Cursorposition hinter diesem Zeichen. */
  parts(fmt, formatValue) {
    const out = [];
    for (let i = 0; i < this.tokens.length; i++) {
      const t = this.tokens[i];
      if (!isNum(t)) {
        out.push({ text: typeof t === 'object' ? formatValue(t.v) : T[t].show, index: i + 1 });
        continue;
      }
      let end = i;
      while (end < this.tokens.length && isNum(this.tokens[end])) end++;
      const run = this.tokens.slice(i, end);
      const intLength = run.includes('.') ? run.indexOf('.') : run.length;
      const grouped = group(run.slice(0, intLength).join(''), fmt.grp);
      let g = 0;
      for (let k = 0; k < run.length; k++) {
        let text = run[k] === '.' ? fmt.dec : run[k];
        if (k < intLength) {
          while (!isDigit(grouped[g])) { out.at(-1).text += grouped[g]; g++; }
          text = grouped[g++];
        }
        out.push({ text, index: i + k + 1 });
      }
      i = end - 1;
    }
    return out;
  }
}
