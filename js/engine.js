// Parser für alle Rechnungen. Rechner, Umrechnen und Notizblock benutzen dieselbe Grammatik.
// Ein Wert ist { v: Zahl, u: Einheit oder null, pct: stammt aus einer Prozentangabe }.

export class MathError extends Error {}   // Eingabe ist lesbar, Ergebnis aber nicht definiert
export class SyntaxErr extends Error {}   // Eingabe ist unvollständig oder unlesbar

const UNDEFINED = 'Nicht definiert';
const EXP = 'ᴇ';                          // Taste EE im wissenschaftlichen Rechner

const CONSTANTS = { pi: Math.PI, 'π': Math.PI, e: Math.E };
const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'log2', 'sqrt', 'cbrt', 'abs', 'wurzel']);
const PREPOSITIONS = {
  on: 'on', auf: 'on',
  of: 'of', von: 'of',
  off: 'off',
};
const CONVERT = new Set(['in', 'to', 'nach', 'als']);

const val = (v, u = null, pct = false) => ({ v, u, pct });

function check(v) {
  if (Number.isNaN(v)) throw new MathError(UNDEFINED);
  if (!Number.isFinite(v)) throw new MathError('Zu groß');
  return v;
}

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function numberPattern({ dec, grp }) {
  const other = dec === ',' ? '.' : ',';
  // Punkt und Komma gelten beide als Dezimalzeichen. Volle Dreiergruppen (1.234) sind Tausender,
  // wenn das eingestellte Zahlenformat dieses Zeichen so verwendet.
  const decimals = `[${escapeRe(dec + other)}]`;
  const g = !grp ? null : /\s/.test(grp) ? '[ \\u00a0\\u202f\\u2009]' : escapeRe(grp);
  const int = g ? `(?:\\d{1,3}(?:${g}\\d{3})+(?!\\d)|\\d+)` : '\\d+';
  return new RegExp(`(?:(${int})(?:${decimals}(\\d*))?|${decimals}(\\d+))(?:[eE]([+-]?\\d+)(?![\\p{L}\\d]))?`, 'uy');
}

function tokenize(src, env) {
  const tokens = [];
  const number = numberPattern(env.num ?? { dec: '.', grp: '' });
  const ident = /[\p{L}_°][\p{L}\d_]*/uy;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }

    number.lastIndex = i;
    const n = number.exec(src);
    if (n) {
      const digits = (n[1] ?? '0').replace(/\D/g, '');
      tokens.push({ t: 'num', v: Number(`${digits}.${n[2] || n[3] || '0'}e${n[4] ?? 0}`) });
      i = number.lastIndex;
      continue;
    }
    if (env.units) {
      const u = env.units.matchSpecial(src, i, env.vars);
      if (u) { tokens.push({ t: 'unit', u: u.unit }); i += u.length; continue; }
      const cur = env.units.symbol(c);
      if (cur) { tokens.push({ t: 'cur', u: cur }); i++; continue; }
    }
    if (c === EXP) { tokens.push({ t: 'op', v: EXP }); i++; continue; }
    ident.lastIndex = i;
    const id = ident.exec(src);
    if (id) { tokens.push({ t: 'id', v: id[0] }); i = ident.lastIndex; continue; }

    const op = { '×': '*', '·': '*', '÷': '/', ':': '/', '−': '-', '–': '-', '→': '→' }[c] ?? c;
    if (!'+-*/^()%!²³√∛⁻→'.includes(op)) throw new SyntaxErr(`Unbekanntes Zeichen ${c}`);
    if (op === '⁻') {
      if (src[i + 1] !== '¹') throw new SyntaxErr('Unbekannter Exponent');
      tokens.push({ t: 'op', v: '⁻¹' }); i += 2; continue;
    }
    if (op === '*' && src[i + 1] === '*') { tokens.push({ t: 'op', v: '^' }); i += 2; continue; }
    tokens.push({ t: 'op', v: op });
    i++;
  }
  return tokens;
}

export function convert(q, unit) {
  if (!q.u) return val(q.v, unit);
  if (q.u.dim !== unit.dim) throw new MathError('Einheiten passen nicht zusammen');
  if (q.u === unit) return val(q.v, unit);
  const base = q.u.inv ? q.u.f / q.v : q.v * q.u.f + (q.u.o ?? 0);
  return val(check(unit.inv ? unit.f / base : (base - (unit.o ?? 0)) / unit.f), unit);
}

function add(a, b, sign) {
  if (b.pct && !a.pct) return val(check(a.v * (1 + sign * b.v)), a.u);
  const rhs = a.u && b.u ? convert(b, a.u) : b;
  let r = a.v + sign * rhs.v;
  // Reste aus der Gleitkommarechnung (0,1 + 0,2 − 0,3) sind null.
  if (Math.abs(r) < 5e-16 * Math.max(Math.abs(a.v), Math.abs(rhs.v))) r = 0;
  return val(check(r), a.u ?? b.u, a.pct && b.pct);
}

function mul(a, b) {
  if (a.u && b.u) throw new MathError('Einheiten passen nicht zusammen');
  return val(check(a.v * b.v), a.u ?? b.u);
}

function div(a, b) {
  if (b.u) {
    if (!a.u) throw new MathError('Einheiten passen nicht zusammen');
    b = convert(b, a.u);
    a = val(a.v);
  }
  if (b.v === 0) throw new MathError('Division durch 0');
  return val(check(a.v / b.v), a.u);
}

const plain = q => { if (q.u) throw new MathError('Nur ohne Einheit'); return q.v; };

function pow(a, b) {
  const x = plain(a), y = plain(b);
  if (x === 0 && y < 0) throw new MathError('Division durch 0');
  return val(check(x ** y));
}

function factorial(q) {
  const n = plain(q);
  if (n < 0 || !Number.isInteger(n)) throw new MathError(UNDEFINED);
  if (n > 170) throw new MathError('Zu groß');
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return val(r);
}

function call(name, q, rad) {
  if (name === 'abs') return val(Math.abs(q.v), q.u);
  // sin(30°) gilt unabhängig davon, ob der Rechner auf Rad oder Deg steht.
  const angle = q.u?.dim === 'winkel' && ['sin', 'cos', 'tan'].includes(name);
  const x = angle ? q.v * q.u.f : plain(q);
  const toRad = rad || angle ? x : x * Math.PI / 180;
  const fromRad = r => (rad ? r : r * 180 / Math.PI);
  const clean = r => (Math.abs(r) < 1e-15 ? 0 : r);
  switch (name) {
    case 'sin': return val(clean(check(Math.sin(toRad))));
    case 'cos': return val(clean(check(Math.cos(toRad))));
    case 'tan':
      if (Math.abs(Math.cos(toRad)) < 1e-15) throw new MathError(UNDEFINED);
      return val(clean(check(Math.tan(toRad))));
    case 'asin': return val(check(fromRad(Math.asin(x))));
    case 'acos': return val(check(fromRad(Math.acos(x))));
    case 'atan': return val(check(fromRad(Math.atan(x))));
    case 'sqrt': case 'wurzel': return val(check(Math.sqrt(x)));
    case 'cbrt': return val(check(Math.cbrt(x)));
    default: {
      if (x <= 0) throw new MathError(UNDEFINED);
      return val({ ln: Math.log, log: Math.log10, log2: Math.log2 }[name](x));
    }
  }
}

/**
 * Rechnet einen Text aus.
 * env.rad: Winkel im Bogenmaß, env.vars: Map mit Werten, env.units: Einheiten (nur Notizblock),
 * env.num: Dezimal- und Tausenderzeichen der Eingabe.
 */
export function evaluate(src, env = {}) {
  const toks = tokenize(src, env);
  let p = 0;
  if (!toks.length) throw new SyntaxErr('Leer');

  const isOp = v => toks[p]?.t === 'op' && toks[p].v === v;
  const eat = v => isOp(v) && (p++, true);
  const need = v => { if (!eat(v)) throw new SyntaxErr(`${v} fehlt`); };
  const word = () => (toks[p]?.t === 'id' && !env.vars?.has(toks[p].v) ? toks[p].v.toLowerCase() : null);

  function unitHere() {
    const k = toks[p];
    if (!env.units || !k) return null;
    if (k.t === 'unit' || k.t === 'cur') return k.u;
    if (k.t === 'id' && !env.vars?.has(k.v)) return env.units.find(k.v);
    return null;
  }
  function withUnit(q) {
    const u = q.u ? null : unitHere();
    if (!u) return q;
    p++;
    return val(q.v, u);
  }

  function top() {
    let a = sum();
    for (;;) {
      const kind = env.units && Object.hasOwn(PREPOSITIONS, word() ?? '') ? PREPOSITIONS[word()] : null;
      if (kind) {
        p++;
        const b = sum(), x = plain(a);
        a = val(check(b.v * { on: 1 + x, of: x, off: 1 - x }[kind]), b.u);
      } else if (env.units && (CONVERT.has(word()) || isOp('→'))) {
        p++;
        const u = unitHere();
        if (!u) throw new SyntaxErr('Einheit fehlt');
        p++;
        a = convert(a, u);
      } else return a;
    }
  }
  function sum() {
    let a = product();
    for (;;) {
      if (eat('+')) a = add(a, product(), 1);
      else if (eat('-')) a = add(a, product(), -1);
      else return a;
    }
  }
  function startsFactor() {
    const k = toks[p];
    if (!k) return false;
    if (k.t === 'op') return ['(', '√', '∛'].includes(k.v);
    if (k.t !== 'id') return false;
    return !!env.vars?.has(k.v) || FUNCTIONS.has(k.v.toLowerCase()) || Object.hasOwn(CONSTANTS, k.v.toLowerCase());
  }
  function product() {
    let a = unary();
    for (;;) {
      if (eat('*')) a = mul(a, unary());
      else if (eat('/')) a = div(a, unary());
      else if (env.units && word() === 'x') { p++; a = mul(a, unary()); }
      else if (startsFactor()) a = mul(a, unary());
      else return a;
    }
  }
  function unary() {
    if (eat('-')) { const q = unary(); return { ...q, v: -q.v }; }
    if (eat('+')) return unary();
    const base = postfix();
    return eat('^') ? pow(base, unary()) : base;
  }
  function postfix() {
    let q = primary();
    for (;;) {
      if (eat('!')) q = factorial(q);
      else if (eat('%')) q = val(plain(q) / 100, null, true);
      else if (eat('²')) q = pow(q, val(2));
      else if (eat('³')) q = pow(q, val(3));
      else if (eat('⁻¹')) q = pow(q, val(-1));
      else return withUnit(q);
    }
  }
  function primary() {
    const k = toks[p++];
    if (!k) throw new SyntaxErr('Unvollständig');
    if (k.t === 'num') {
      if (!eat(EXP)) return withUnit(val(check(k.v)));
      const neg = eat('-');
      const e = toks[p++];
      if (e?.t !== 'num') throw new SyntaxErr('Exponent fehlt');
      const exp = neg ? -e.v : e.v;
      return val(check(Number.isInteger(exp) && !/e/.test(k.v) ? Number(`${k.v}e${exp}`) : k.v * 10 ** exp));
    }
    if (k.t === 'cur') {
      const n = toks[p++];
      if (n?.t !== 'num') throw new SyntaxErr('Betrag fehlt');
      return val(n.v, k.u);
    }
    if (k.t === 'op') {
      if (k.v === '(') { const q = top(); need(')'); return q; }
      if (k.v === '√') return call('sqrt', unary(), env.rad);
      if (k.v === '∛') return call('cbrt', unary(), env.rad);
      throw new SyntaxErr('Unvollständig');
    }
    if (k.t === 'id') {
      if (env.vars?.has(k.v)) return { ...env.vars.get(k.v) };
      const name = k.v.toLowerCase();
      if (FUNCTIONS.has(name)) {
        if (eat('(')) { const q = top(); need(')'); return call(name, q, env.rad); }
        return call(name, unary(), env.rad);
      }
      if (Object.hasOwn(CONSTANTS, name)) return val(CONSTANTS[name]);
    }
    throw new SyntaxErr('Unbekannt');
  }

  const result = top();
  if (p < toks.length) throw new SyntaxErr('Unvollständig');
  return result;
}
