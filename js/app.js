import { Calculator } from './calculator.js';
import { convert } from './engine.js';
import { formatNumber, formatQuantity, getFormat, systemFormat, FORMATS } from './format.js';
import { CATEGORIES, category, setRates, unitIn } from './units.js';
import { evaluateNotes } from './notes.js';
import { GLYPHS, ICONS } from './icons.js';
import { settings, setSetting, history, read, write, clearAll } from './store.js';
import { LINKS, ANDERE_APPS, MEDIENINHABER } from './config.js';

const $ = id => document.getElementById(id);
const main = $('main');
const wide = matchMedia('(min-width: 1080px)');

/** Baut ein Element: h('p', { class: 'x', onclick }, 'Text', kind) */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // nur für die eigenen Symbole aus icons.js
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

const fmt = () => getFormat(settings.format);
const num = v => formatNumber(v, fmt(), settings.rundung);
const quantity = q => formatQuantity(q, fmt(), settings.rundung);
const say = text => { $('status').textContent = text; };
const buzz = () => { if (settings.haptik) navigator.vibrate?.(10); };

/* ---------- Zustand ---------- */

let rad = read('winkel', 'rad') === 'rad';
let second = false;
let memory = read('speicher', 0);
let ratesDate = null;
const calc = new Calculator(() => rad);
const convCalc = new Calculator();
const conv = read('umrechnen', { kat: 'waehrung', wahl: {} });

function convUnits() {
  const cat = category(conv.kat);
  const w = conv.wahl[cat.id] ?? {};
  return {
    cat,
    from: unitIn(cat, w.von) ?? unitIn(cat, cat.from) ?? cat.units[0],
    to: unitIn(cat, w.nach) ?? unitIn(cat, cat.to) ?? cat.units[1] ?? cat.units[0],
  };
}
function saveUnits(from, to) {
  conv.wahl[conv.kat] = { von: from.id, nach: to.id };
  write('umrechnen', conv);
}

/* ---------- Anzeige ---------- */

function buildDisplay(c, afterMove) {
  const expr = h('div', { class: 'expr' });
  const result = h('output', { class: 'result', 'aria-live': 'off' });
  expr.addEventListener('click', e => {
    const at = e.target.closest?.('[data-i]');
    let to = c.tokens.length;
    if (at) {
      const box = at.getBoundingClientRect();
      to = Number(at.dataset.i) - (e.clientX < box.left + box.width / 2 ? 1 : 0);
    } else if (expr.firstChild && e.clientX < expr.querySelector('.line').getBoundingClientRect().left) to = 0;
    c.move(to);
    afterMove();
  });

  function draw(text, isError) {
    const caret = h('i', { class: 'caret' });
    const line = h('span', { class: 'line' });
    if (c.caret === 0) line.append(caret);
    for (const p of c.parts(fmt(), num)) {
      line.append(h('span', { 'data-i': p.index }, p.text));
      if (p.index === c.caret) line.append(caret);
    }
    if (c.done) caret.remove();
    expr.replaceChildren(line);
    result.textContent = text;
    result.classList.toggle('error', isError);
    fit(result, isError ? 24 : 64, isError ? 16 : 24);
    fit(expr, 26, 18);
    const x = caret.isConnected ? caret.offsetLeft : expr.scrollWidth;
    expr.scrollLeft = x - expr.clientWidth + 8;
  }
  return { expr, result, draw };
}

function fit(el, max, min) {
  el.style.fontSize = `${max}px`;
  const css = getComputedStyle(el);
  const room = el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const text = document.createRange();
  text.selectNodeContents(el);
  const { width } = text.getBoundingClientRect();
  if (width > room && room > 0) el.style.fontSize = `${Math.max(min, Math.floor(max * room / width))}px`;
}

function calcText(c, show) {
  if (c.error) return [c.error, true];
  return [c.valid ? show(c.value) : '–', false];
}

/* ---------- Tasten ---------- */

const KEY_NAMES = {
  C: 'Alles löschen', '(': 'Klammer auf', ')': 'Klammer zu', '/': 'geteilt durch', '*': 'mal', '-': 'minus', '+': 'plus',
  '=': 'ist gleich', back: 'Letztes Zeichen löschen', '.': 'Dezimalzeichen',
};
const BASIC = ['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', 'back', '0', '.', '='];

function keyButton(key, content, label, extra = {}) {
  // Kürzel wie mc oder Rad gehören in den Namen, damit die Sprachsteuerung sie findet.
  const name = /^\w{2,}|^m[+-]$/.test(content) ? `${content}, ${label}` : label;
  const b = h('button', { type: 'button', class: 'key', 'data-key': key, 'aria-label': name, ...extra });
  if (content.startsWith('<')) b.innerHTML = content; else b.textContent = content;
  return b;
}

function basicPad(press) {
  const pad = h('div', { class: 'pad basic', onclick: e => onPad(e, press) });
  for (const k of BASIC) {
    // Mit Dezimalpunkt zeigt die Taste einen Punkt statt des Kommas.
    const content = k === '.' && fmt().dec === '.' ? '<span class="dot-key">.</span>' : GLYPHS[k];
    pad.append(keyButton(k, content, KEY_NAMES[k] ?? k));
  }
  return pad;
}

function onPad(e, press) {
  const b = e.target.closest('button[data-key]');
  if (!b) return;
  buzz();
  press(b.dataset.key);
}

const sup = (a, b) => `<span>${a}<sup>${b}</sup></span>`;
const root = n => `<span class="root"><sup>${n}</sup><svg viewBox="0 0 13 20" aria-hidden="true"><path d="M1 12.5 4 19 8 1.5h4.5"/></svg>x</span>`;

function sciKeys() {
  const alt = (a, b) => (second ? b : a);
  return [
    ['2nd', '2nd', 'Zweite Belegung', { 'aria-pressed': String(second) }],
    ['angle', rad ? 'Rad' : 'Deg', rad ? 'Winkel im Bogenmaß, auf Grad umschalten' : 'Winkel in Grad, auf Bogenmaß umschalten'],
    ['mc', 'mc', 'Speicher löschen'], ['m+', 'm+', 'Zum Speicher addieren'], ['m-', 'm-', 'Vom Speicher abziehen'],
    ['sq', sup('x', '2'), 'Quadrat'], ['cu', sup('x', '3'), 'Hoch drei'],
    alt(['^', sup('x', 'y'), 'x hoch y'], ['root', '<span><sup>y</sup>√x</span>', 'y-te Wurzel aus x']),
    ['sqrt', root(2), 'Quadratwurzel'], ['cbrt', root(3), 'Kubikwurzel'],
    ['1/x', '<span class="frac"><sup>1</sup>⁄<sub>x</sub></span>', 'Kehrwert'],
    alt(['ln', 'ln', 'Natürlicher Logarithmus'], ['log2', '<span>log<sub>2</sub></span>', 'Logarithmus zur Basis 2']),
    ['log', '<span>log<sub>10</sub></span>', 'Logarithmus zur Basis 10'],
    alt(['e^', sup('e', 'x'), 'e hoch x'], ['2^', sup('2', 'x'), '2 hoch x']), ['10^', sup('10', 'x'), '10 hoch x'],
    ...['sin', 'cos', 'tan'].map(f => alt([f, f, { sin: 'Sinus', cos: 'Kosinus', tan: 'Tangens' }[f]],
      [`a${f}`, sup(f, '−1'), { sin: 'Arkussinus', cos: 'Arkuskosinus', tan: 'Arkustangens' }[f]])),
    ['!', 'x!', 'Fakultät'], ['E', 'EE', 'Mal zehn hoch'],
    ['pi', 'π', 'Pi'], ['e', 'e', 'Eulersche Zahl'], ['mr', 'mr', memory ? `Speicher einfügen, ${num(memory)}` : 'Speicher einfügen, leer', { 'data-filled': memory !== 0 }],
    ['+/-', '+/−', 'Vorzeichen wechseln'], ['/', '÷', KEY_NAMES['/']],
    ['(', '(', KEY_NAMES['(']], [')', ')', KEY_NAMES[')']], ['%', '%', 'Prozent'], ['back', ICONS.back, KEY_NAMES.back], ['*', '×', KEY_NAMES['*']],
    ['7', '7'], ['8', '8'], ['9', '9'], ['C', 'C', KEY_NAMES.C], ['-', '−', KEY_NAMES['-']],
    ['4', '4'], ['5', '5'], ['6', '6'], ['.', fmt().dec, KEY_NAMES['.']], ['+', '+', KEY_NAMES['+']],
    ['1', '1'], ['2', '2'], ['3', '3'], ['0', '0'], ['=', '=', KEY_NAMES['=']],
  ];
}

/* ---------- Rechner und Wissenschaftlich ---------- */

let onKey = null; // nimmt Tasten der Tastatur entgegen, solange ein Rechner offen ist

function calculatorView(scientific) {
  const display = buildDisplay(calc, draw);
  const pad = scientific ? h('div', { class: 'pad sci', onclick: e => onPad(e, press) }) : basicPad(press);

  function drawPad() {
    const focused = document.activeElement?.dataset?.key;
    const keys = sciKeys().map(([k, c, l, x]) => keyButton(k, c, l ?? k, x));
    // Zwei Hälften: am Handy untereinander, am Laptop nebeneinander.
    pad.replaceChildren(h('div', { class: 'half' }, keys.slice(0, 25)), h('div', { class: 'half' }, keys.slice(25)));
    if (focused) pad.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus();
  }
  function draw() { display.draw(...calcText(calc, num)); }

  function press(key) {
    if (key === '=') {
      if (calc.equals()) {
        const text = calc.parts(fmt(), num).map(p => p.text).join('');
        addHistory({ t: Date.now(), a: text, v: calc.value });
        say(num(calc.value));
      } else if (calc.error) say(calc.error);
    } else if (key === '2nd') { second = !second; drawPad(); return; }
    else if (key === 'angle') {
      rad = !rad;
      write('winkel', rad ? 'rad' : 'deg');
      if (!calc.done && !calc.error) calc.update();
      drawPad();
    } else if (key === 'm+' || key === 'm-' || key === 'mc') {
      if (key !== 'mc' && (!calc.valid || calc.error)) return;
      memory = key === 'mc' ? 0 : memory + (key === 'm+' ? calc.value : -calc.value);
      if (!Number.isFinite(memory)) memory = 0;
      write('speicher', memory);
      say(memory ? `Speicher ${num(memory)}` : 'Speicher leer');
      drawPad();
      return;
    } else if (key === 'mr') calc.press({ v: memory });
    else calc.press(key);
    draw();
  }

  if (scientific) drawPad();
  onKey = press;
  return {
    title: scientific ? 'Wissenschaftlich' : 'Rechner',
    class: scientific ? 'calc is-sci' : 'calc',
    nodes: [h('div', { class: 'display' }, display.expr, display.result), pad],
    ready: draw,
  };
}

/* ---------- Umrechnen ---------- */

function converterView() {
  const { cat, from, to } = convUnits();
  if (!from) { conv.kat = 'laenge'; return converterView(); }
  const display = buildDisplay(convCalc, draw);
  const converted = v => {
    try { return convert({ v, u: from }, to).v; } catch { return NaN; }
  };
  const show = v => {
    if (v === 0 && !!from.inv !== !!to.inv) return '–'; // 0 Liter auf 100 km hat keinen Kehrwert
    const r = converted(v);
    return Number.isFinite(r) ? quantity({ v: r, u: to }).slice(0, -to.sym.length - 1) : 'Zu groß';
  };
  function draw() { display.draw(...calcText(convCalc, show)); }
  function press(key) {
    if (key === '=') {
      if (convCalc.equals()) {
        const r = converted(convCalc.value);
        if (Number.isFinite(r)) {
          const text = convCalc.parts(fmt(), num).map(p => p.text).join('');
          addHistory({ t: Date.now(), a: `${text} ${from.sym}`, v: r, e: to.sym, g: to.dim === 'waehrung' });
          say(`${show(convCalc.value)} ${to.name}`);
        }
      } else if (convCalc.error) say(convCalc.error);
    } else convCalc.press(key);
    draw();
  }
  function swap() {
    saveUnits(to, from);
    render();
    main.querySelector('.swap')?.focus();
  }
  const unitLink = (href, u, what) => h('a', { class: 'unit', href, 'aria-label': `${what} ${u.sym}, ${u.name}, ändern` }, u.sym);
  onKey = press;
  return {
    title: 'Umrechnen',
    class: 'calc is-conv',
    nodes: [
      h('div', { class: 'conv-head' },
        h('a', { class: 'cat', href: '#/umrechnen/kategorie', 'aria-label': `Kategorie ${cat.name}, ändern` }, cat.name),
        h('button', { type: 'button', class: 'swap', 'aria-label': 'Einheiten tauschen', onclick: swap, html: ICONS.tausch })),
      h('div', { class: 'display' },
        h('div', { class: 'conv-row' }, unitLink('#/umrechnen/von', from, 'Von'), display.expr),
        h('div', { class: 'conv-row' }, unitLink('#/umrechnen/nach', to, 'Nach'), display.result),
        cat.id === 'waehrung' ? h('p', { class: 'hint' }, `EZB-Referenzkurs vom ${ratesDate ?? '–'}`) : null),
      basicPad(press),
    ],
    ready: draw,
  };
}

function converterChoice(kind) {
  const { cat, from, to } = convUnits();
  if (kind === 'kategorie') {
    return optionView('Kategorie', CATEGORIES.filter(c => c.units.length).map(c => ({ value: c.id, name: c.name })), cat.id,
      v => { conv.kat = v; write('umrechnen', conv); }, '#/umrechnen');
  }
  const isFrom = kind === 'von';
  return optionView(isFrom ? 'Umrechnen von' : 'Umrechnen nach',
    cat.units.map(x => ({ value: x.id, name: x.name, sub: x.sym })), (isFrom ? from : to).id,
    v => {
      const x = unitIn(cat, v);
      if (isFrom) saveUnits(x, x === to ? from : to);
      else saveUnits(x === from ? to : from, x);
    }, '#/umrechnen');
}

/* ---------- Notizblock ---------- */

function notesView() {
  const area = h('textarea', {
    class: 'notes-text', 'aria-label': 'Notizblock', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off',
    'aria-describedby': 'notes-help', placeholder: 'preis = 8 € * 5\nrabatt = 20 %\nrabatt off preis in USD',
  });
  area.value = read('notiz', '');
  const rows = h('div', { class: 'notes-rows', 'aria-hidden': 'true' });
  const spoken = h('ul', { class: 'sr', 'aria-label': 'Ergebnisse' });
  let warned = false;

  function draw() {
    const lines = area.value.split('\n');
    const results = evaluateNotes(area.value, { num: fmt(), rad });
    const current = document.activeElement === area
      ? area.value.slice(0, area.selectionStart).split('\n').length - 1
      : results.findLastIndex(Boolean);
    const text = r => (r?.error ?? (r ? quantity(r.value) : ''));
    rows.replaceChildren(...lines.map((line, i) => h('div', { class: 'row' },
      h('span', { class: 'ghost' }, line || '\u200b'),
      h('span', { class: `res${i === current ? ' now' : ''}${results[i]?.error ? ' error' : ''}` }, text(results[i])))));
    spoken.replaceChildren(...results.flatMap((r, i) => (r ? [h('li', {}, `Zeile ${i + 1}: ${text(r)}`)] : [])));
  }
  area.addEventListener('input', () => {
    if (!write('notiz', area.value) && !warned) {
      warned = true;
      say('Die Notiz kann in diesem Browser nicht gespeichert werden.');
    }
    draw();
  });
  for (const ev of ['keyup', 'click', 'focus', 'blur']) area.addEventListener(ev, draw);
  return {
    title: 'Notizblock',
    class: 'notes',
    nodes: [
      h('p', { id: 'notes-help', class: 'sr' }, 'Jede Zeile wird sofort ausgerechnet. Mit Name = Wert kannst du ein Ergebnis weiterverwenden.'),
      h('div', { class: 'notes-sheet' }, area, rows), spoken,
    ],
    ready: draw,
  };
}

/* ---------- Verlauf ---------- */

const time = new Intl.DateTimeFormat('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
let shown = 50;

function addHistory(entry) {
  history.add(entry);
  drawPanel();
}

function historyList(after) {
  if (!history.list.length) return [h('p', { class: 'empty' }, 'Noch keine Rechnungen. Jedes Ergebnis nach = steht dann hier.')];
  const result = e => {
    if (!e.e) return num(e.v);
    return e.g ? quantity({ v: e.v, u: { dim: 'waehrung', sym: e.e } }) : `${num(e.v)} ${e.e}`;
  };
  return [
    h('ul', { class: 'history' }, history.list.slice(0, shown).map(e => h('li', {},
      h('button', { type: 'button', onclick: () => { calc.load(e.v); after(); } },
        h('time', { datetime: new Date(e.t).toISOString() }, time.format(e.t)),
        h('span', { class: 'h-expr' }, e.a),
        h('span', { class: 'h-res' }, h('i', {}, '='), ' ', result(e)))))),
    history.list.length > shown
      ? h('button', { type: 'button', class: 'quiet', onclick: () => { shown += 100; redrawHistory(); } }, 'Ältere anzeigen') : null,
    h('button', { type: 'button', class: 'quiet', onclick: deleteHistory }, 'Verlauf löschen'),
  ].filter(Boolean);
}

let undoTimer;
function deleteHistory() {
  const old = history.list;
  history.clear();
  const undo = h('button', { type: 'button', class: 'quiet', onclick: () => {
    history.list = [...history.list, ...old];
    write('verlauf', history.list);
    redrawHistory();
  } }, 'Rückgängig');
  redrawHistory();
  const box = $('sheet').open ? $('sheet').querySelector('.scroll') : $('panel').querySelector('.scroll');
  box?.append(undo);
  undo.focus();
  say('Verlauf gelöscht');
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => undo.remove(), 10000);
}

const redrawHistory = () => { drawPanel(); if ($('sheet').open) drawSheet(); };

function toCalculator() {
  if (route()[0] === 'verlauf') {
    if (['rechner', 'wissenschaftlich'].includes(lastView[0])) closeSheet(); else location.replace('#/rechner');
  } else if (['rechner', 'wissenschaftlich'].includes(route()[0])) render();
  else location.hash = '#/rechner';
}

const panelVisible = () => wide.matches && main.classList.contains('calc');
function drawPanel() {
  $('panel').hidden = !panelVisible();
  if (panelVisible()) $('panel').replaceChildren(h('h2', {}, 'Verlauf'), h('div', { class: 'scroll' }, historyList(toCalculator)));
  $('menu').classList.toggle('has-panel', panelVisible());
}

const sheet = $('sheet');
function drawSheet() {
  sheet.replaceChildren(
    h('button', { type: 'button', class: 'grip', 'aria-label': 'Verlauf schließen', onclick: closeSheet }, h('i')),
    h('div', { class: 'scroll' }, historyList(toCalculator)));
}
function openSheet() {
  drawSheet();
  if (!sheet.open) sheet.showModal();
}
function closeSheet() {
  if (route()[0] !== 'verlauf') { sheet.close(); return; }
  if (cameFrom) window.history.back(); else location.replace(`#/${lastView.join('/')}`);
}
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
// Nach unten ziehen schließt das Blatt, wenn die Liste ganz oben steht.
let dragY = null, dragged = 0;
sheet.addEventListener('touchstart', e => {
  const top = (sheet.querySelector('.scroll')?.scrollTop ?? 0) <= 0;
  dragY = top || e.target.closest('.grip') ? e.touches[0].clientY : null;
  dragged = 0;
}, { passive: true });
sheet.addEventListener('touchmove', e => {
  if (dragY === null) return;
  dragged = e.touches[0].clientY - dragY;
  sheet.style.transform = dragged > 10 ? `translateY(${dragged}px)` : '';
}, { passive: true });
for (const ev of ['touchend', 'touchcancel']) sheet.addEventListener(ev, () => {
  sheet.style.transform = '';
  if (ev === 'touchend' && dragY !== null && dragged > 90) closeSheet();
  dragY = null;
});

/* ---------- Einstellungen ---------- */

function optionView(title, options, current, choose, back, note) {
  const name = 'wahl';
  const list = h('fieldset', { class: `options${options.some(o => o.sub) ? ' two-line' : ''}` }, h('legend', { class: 'sr' }, title),
    options.map(o => h('label', { class: 'option' },
      h('input', { type: 'radio', name, value: String(o.value), checked: o.value === current, 'aria-label': o.label,
        onchange: () => { buzz(); choose(o.value); } }),
      h('span', { class: 'mark on', html: ICONS.an }), h('span', { class: 'mark off', html: ICONS.aus }),
      o.swatch ? h('span', { class: `swatch ${o.swatch}` })
        : h('span', { class: 'o-text' }, h('span', { class: 'o-name' }, o.name), o.sub ? h('span', { class: 'o-sub' }, o.sub) : null))));
  return {
    title,
    class: 'page choice',
    nodes: [
      h('h1', {}, title), list, note ? h('p', { class: 'text' }, note) : null,
      h('div', { class: 'closebar' }, h('a', { href: back, class: 'close' }, h('span', {}, 'Schließen'), h('span', { class: 'round', html: ICONS.haken }))),
    ],
  };
}

const SETTINGS = {
  zahlenformat() {
    const options = [['system', systemFormat()], ...Object.entries(FORMATS)]
      .map(([value, f]) => ({ value, name: f.name, sub: formatNumber(1234567.89, f) }));
    return optionView('Zahlenformat', options, settings.format, v => setSetting('format', v), '#/einstellungen');
  },
  rundung() {
    const options = ['voll', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map(v => ({ value: v, name: v === 'voll' ? 'Voll' : `${v} NST`, sub: formatNumber(1 / 3, fmt(), v) }));
    return optionView('Rundung', options, settings.rundung, v => setSetting('rundung', v), '#/einstellungen');
  },
  haptik() {
    return optionView('Haptik', [{ value: true, name: 'Ein' }, { value: false, name: 'Aus' }], settings.haptik,
      v => { setSetting('haptik', v); buzz(); }, '#/einstellungen',
      'vibrate' in navigator ? null : 'Dieser Browser kann nicht vibrieren. Auf dem iPhone erlaubt Apple das Webseiten nicht.');
  },
  startseite() {
    return optionView('Startseite', [['rechner', 'Rechner'], ['wissenschaftlich', 'Wissenschaftlich'], ['umrechnen', 'Umrechnen'], ['notizblock', 'Notizblock']]
      .map(([value, name]) => ({ value, name })), settings.start, v => setSetting('start', v), '#/einstellungen');
  },
  erscheinungsbild() {
    return optionView('Erscheinungsbild', [
      { value: 'system', name: 'System' }, { value: 'hell', label: 'Hell', swatch: 'hell' },
      { value: 'dunkel', label: 'Dunkel', swatch: 'dunkel' }, { value: 'schwarz', label: 'Schwarz', swatch: 'schwarz' },
    ], settings.thema, v => { setSetting('thema', v); window.applyTheme(v); }, '#/einstellungen');
  },
  faq() {
    return textView('FAQ', [
      ['Was bedeutet Rad?', 'Die Taste zeigt, wie Winkel gerade gerechnet werden: Rad ist Bogenmaß, Deg sind Grad. Tippen schaltet um. Für sin(30°) = 0,5 muss dort Deg stehen.'],
      ['Wie rechnet die Prozent-Taste?', '100 + 10 % ergibt 110, weil sich die 10 % auf die 100 beziehen. 200 × 10 % ergibt 20.'],
      ['Was machen mc, m+, m− und mr?', 'm+ zählt das Ergebnis zum Speicher dazu, m− zieht es ab, mr fügt den Speicher ein und mc leert ihn. Ein Punkt neben mr zeigt, dass etwas gespeichert ist.'],
      ['Wie ändere ich etwas mitten in der Rechnung?', 'Tippe in die kleine Zeile über dem Ergebnis. Der Strich springt dorthin.'],
      ['Was kann der Notizblock?', 'Er rechnet jede Zeile aus, zum Beispiel „preis = 8 € * 5“, „gebühr = 8 %“ und darunter „gebühr auf preis in USD“. „auf“ schlägt Prozente auf, „off“ zieht sie ab, „von“ nimmt den Anteil. „summe“ zählt die Zeilen bis zur letzten Leerzeile zusammen, und nach # steht ein Kommentar.'],
      ['Woher kommen die Wechselkurse?', `Es sind die Referenzkurse der Europäischen Zentralbank vom ${ratesDate ?? '–'}. Sie dienen zur Information. Deine Bank rechnet mit eigenen Kursen.`],
      ['Geht es auch mit der Tastatur?', 'Ja. Ziffern, + − * / ( ) % ^ !, Enter für =, Escape für C, und die Pfeiltasten bewegen den Strich.'],
      ['Funktioniert der Rechner ohne Internet?', 'Ja, nach dem ersten Öffnen. Am Handy kannst du ihn über „Zum Home-Bildschirm“ wie eine App ablegen.'],
    ].flatMap(([q, a]) => [h('h2', {}, q), h('p', {}, a)]));
  },
  ueber() {
    const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
    const wipe = h('button', { type: 'button', class: 'quiet left', onclick: () => {
      if (wipe.dataset.sure) { clearAll(); location.replace(location.pathname); return; }
      wipe.dataset.sure = '1';
      wipe.textContent = 'Wirklich alles löschen? Das geht nicht rückgängig.';
    } }, 'Alle Daten löschen');
    return textView('Über', [
      h('p', {}, 'Ein minimalistischer Taschenrechner. Gratis und Open Source.'),
      h('h2', {}, 'Offenlegung'),
      h('p', {}, `Medieninhaber: ${MEDIENINHABER.name}, ${MEDIENINHABER.ort}`),
      h('h2', {}, 'Datenschutz'),
      h('p', {}, 'Rechnungen, Verlauf, Notizen und Einstellungen bleiben im Speicher dieses Browsers. Sie werden an niemanden geschickt. Es gibt keine Cookies, keine Werbung und keine Statistik.'),
      h('p', {}, 'Schriften und Wechselkurse liegen beim Rechner selbst. Beim Laden sieht nur der Server, auf dem er liegt, deine IP-Adresse, wie bei jeder Webseite.'),
      h('p', {}, 'Die Links zu GitHub öffnen eine fremde Seite mit eigenen Datenschutzregeln.'),
      wipe,
      h('h2', {}, 'Lizenz'),
      h('p', {}, 'Der Code steht unter der MIT-Lizenz: Jeder darf ihn verwenden, ändern und weitergeben. ', link(LINKS.repo, 'Code auf GitHub')),
      h('p', {}, 'Schriften: Open Runde, Inter und JetBrains Mono, alle unter der SIL Open Font License 1.1.'),
      h('p', {}, 'Wechselkurse: Europäische Zentralbank. Alle Ergebnisse ohne Gewähr.'),
    ]);
  },
};

function textView(title, nodes) {
  return {
    title, class: 'page choice',
    nodes: [h('h1', {}, title), h('div', { class: 'text' }, nodes),
      h('div', { class: 'closebar' }, h('a', { href: '#/einstellungen', class: 'close' }, h('span', {}, 'Schließen'), h('span', { class: 'round', html: ICONS.haken })))],
  };
}

function settingsView() {
  const item = (name, icon, href, external) => h('li', {}, h('a', external ? { href, target: '_blank', rel: 'noopener noreferrer' } : { href },
    h('span', { html: ICONS[icon] }), name, external ? h('span', { class: 'sr' }, ' (öffnet eine neue Seite)') : null));
  const apps = ANDERE_APPS.filter(a => a.url);
  return {
    title: 'Einstellungen', class: 'page settings',
    nodes: [
      h('h1', {}, 'Einstellungen'),
      h('ul', {}, item('Zahlenformat', 'format', '#/einstellungen/zahlenformat'), item('Rundung', 'rundung', '#/einstellungen/rundung'),
        item('Haptik', 'haptik', '#/einstellungen/haptik'), item('Startseite', 'start', '#/einstellungen/startseite'),
        item('Erscheinungsbild', 'thema', '#/einstellungen/erscheinungsbild')),
      h('ul', {}, item('App bewerten', 'bewerten', LINKS.bewerten, true), item('FAQ', 'faq', '#/einstellungen/faq'),
        item('Feedback', 'feedback', LINKS.feedback, true), item('Über', 'ueber', '#/einstellungen/ueber')),
      apps.length ? h('ul', {}, apps.map(a => item(a.name, a.icon, a.url, true))) : null,
    ],
  };
}

/* ---------- Navigation ---------- */

const MENU = [['einstellungen', 'Einstellungen'], ['rechner', 'Rechner'], ['umrechnen', 'Umrechnen'],
  ['wissenschaftlich', 'Wissenschaftlich'], ['notizblock', 'Notizblock'], ['verlauf', 'Verlauf']];
const START = ['rechner', 'wissenschaftlich', 'umrechnen', 'notizblock'].includes(settings.start) ? settings.start : 'rechner';

let lastView = [START];
let cameFrom = false; // es gibt innerhalb der App eine vorherige Seite
let first = true;

const route = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);

function viewFor([a, b]) {
  switch (a) {
    case 'rechner': return calculatorView(false);
    case 'wissenschaftlich': return calculatorView(true);
    case 'umrechnen': return ['kategorie', 'von', 'nach'].includes(b) ? converterChoice(b) : converterView();
    case 'notizblock': return notesView();
    case 'einstellungen': return Object.hasOwn(SETTINGS, b ?? '') ? SETTINGS[b]() : settingsView();
    default: return null;
  }
}

function drawMenu(active) {
  const menu = $('menu');
  // Nur einmal aufbauen: Neue Elemente würden die Animation abbrechen.
  if (!menu.firstChild) {
    menu.append(h('ul', {}, MENU.map(([id, name]) => h('li', { class: id }, h('a', { href: `#/${id}` }, name)))));
    menu.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i));
  }
  for (const a of menu.querySelectorAll('a')) {
    if (a.hash === `#/${active}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

// Am Handy ersetzt die Auswahl das Menü im Browserverlauf. „Zurück“ führt so zur vorigen Seite statt ins Menü.
let replacing = false;
$('menu').addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || wide.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  replacing = true;
  location.replace(a.hash);
});

function render() {
  let r = route();
  if (r[0] === 'main') return; // Sprunglink „Zum Inhalt“
  if (!r.length) r = [START];
  const isMenu = r[0] === 'menue', isHistory = r[0] === 'verlauf';
  const target = isMenu || isHistory ? lastView : r;

  onKey = null;
  const view = viewFor(target);
  if (!view) { location.replace(`#/${START}`); return; }
  lastView = target;

  document.body.classList.toggle('menu-open', isMenu);
  document.body.classList.toggle('sub', view.class.includes('choice'));
  main.className = view.class;
  main.setAttribute('aria-label', view.title);
  main.replaceChildren(...view.nodes.filter(Boolean));
  if (!main.querySelector('h1')) main.prepend(h('h1', { class: 'sr' }, view.title));
  document.title = isMenu ? 'Menü' : isHistory ? 'Verlauf' : view.title;
  drawMenu(target[0]);
  $('dots').href = isMenu ? `#/${lastView.join('/')}` : '#/menue';
  $('dots').setAttribute('aria-label', isMenu ? 'Menü schließen' : 'Menü');
  drawPanel();
  view.ready?.();
  if (isHistory) openSheet(); else if (sheet.open) sheet.close();
}

window.addEventListener('hashchange', () => {
  if (route()[0] === 'main') { main.focus(); return; }
  if (!replacing) cameFrom = true;
  replacing = false;
  render();
  if (!isTypingTarget() && !sheet.open) {
    window.scrollTo(0, 0);
    if (route()[0] === 'menue') $('menu').querySelector('[aria-current]')?.focus({ focusVisible: false });
    else main.focus({ focusVisible: false });
    // In langen Listen gleich zur gewählten Zeile springen.
    const chosen = main.querySelector('.option:has(:checked)');
    if (chosen && chosen.getBoundingClientRect().bottom > innerHeight - 160) chosen.scrollIntoView({ block: 'center' });
  }
});
wide.addEventListener('change', render);
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  // Beim Tippen im Notizblock ändert die Bildschirmtastatur die Höhe. Dann nicht neu aufbauen.
  resizeTimer = setTimeout(() => { if (main.classList.contains('calc') && !sheet.open) render(); }, 150);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.applyTheme(settings.thema));

/* ---------- Tastatur ---------- */

const isTypingTarget = () => document.activeElement?.matches('textarea, input');
const KEYBOARD = { ',': '.', '.': '.', Enter: '=', '=': '=', Escape: 'C', Delete: 'C', Backspace: 'back', ArrowLeft: 'left', ArrowRight: 'right', x: '*', ':': '/' };

document.addEventListener('keydown', e => {
  if (!onKey || sheet.open || isTypingTarget() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.body.classList.contains('menu-open') && !wide.matches) return;
  // Enter auf einem Link oder Knopf außerhalb des Tastenfelds behält seine normale Wirkung.
  if (e.key === 'Enter' && document.activeElement?.matches('a, button:not(.key)')) return;
  const key = KEYBOARD[e.key] ?? (/^[\d+\-*/()%^!]$/.test(e.key) ? e.key : null);
  if (!key) return;
  e.preventDefault();
  onKey(key);
});

/* ---------- Start ---------- */

function useRates(data) {
  setRates(data.kurse);
  ratesDate = data.datum.split('-').reverse().join('.');
}

async function loadRates() {
  const saved = read('kurse', null);
  if (saved) useRates(saved);
  try {
    const res = await fetch('data/kurse.json');
    if (!res.ok) return;
    const data = await res.json();
    if (saved && data.datum <= saved.datum) return;
    useRates(data);
    write('kurse', data);
    if (['umrechnen', 'notizblock'].includes(route()[0] ?? START) && !isTypingTarget() && !first) render();
  } catch { /* ohne Netz gelten die zuletzt gespeicherten Kurse */ }
}

await Promise.all([loadRates(), document.fonts.ready]);
render();
first = false;

if (window.isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
