import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Calculator } from '../js/calculator.js';
import { convert, evaluate } from '../js/engine.js';
import { FORMATS, formatNumber, formatQuantity } from '../js/format.js';
import { CATEGORIES, category, setRates, unitIn } from '../js/units.js';
import { evaluateNotes } from '../js/notes.js';

const { punkt, leer, komma, keines } = FORMATS;
const type = (keys, rad = true) => {
  const c = new Calculator(() => rad);
  for (const k of keys.split(' ')) (k === '=' ? c.equals() : c.press(k));
  return c;
};
const show = (c, f = punkt) => formatNumber(c.value, f);
const line = c => c.parts(punkt, v => formatNumber(v, punkt)).map(p => p.text).join('');

test('Grundrechnung und Reihenfolge', () => {
  assert.equal(show(type('2 + 3 * 4 =')), '14');
  assert.equal(show(type('( 2 + 3 ) * 4 =')), '20');
  assert.equal(show(type('1 0 / 4 =')), '2,5');
  assert.equal(show(type('8 / 2 / 2 =')), '2');
});

test('Gleitkommareste sind nicht sichtbar', () => {
  assert.equal(show(type('0 . 1 + 0 . 2 =')), '0,3');
  assert.equal(show(type('0 . 1 + 0 . 2 - 0 . 3 =')), '0');
  assert.equal(show(type('1 / 3 =')), '0,3333333333');
});

test('Prozent bezieht sich bei plus und minus auf den ersten Wert', () => {
  assert.equal(show(type('1 0 0 + 1 0 % =')), '110');
  assert.equal(show(type('2 0 0 - 2 5 % =')), '150');
  assert.equal(show(type('2 0 0 * 1 0 % =')), '20');
});

test('Eingabe: führende Null, zweites Komma, Operator ersetzen', () => {
  assert.equal(line(type('0 0 7')), '7');
  assert.equal(line(type('. 5 . 5')), '0,55');
  assert.equal(line(type('5 + *')), '5 × ');
  assert.equal(line(type('5 * - 3')), '5 × −3');
  assert.equal(line(type('1 2 3 4 5 6 7 . 8')), '1.234.567,8');
  assert.equal(line(type('* 5')), '5');
  assert.equal(line(type('5 )')), '5');
});

test('Nach = weiterrechnen oder neu beginnen', () => {
  assert.equal(show(type('5 + 3 = * 2 =')), '16');
  assert.equal(show(type('5 + 3 = 2 =')), '2');
  assert.equal(show(type('1 / 3 = * 3 =')), '1');
  assert.equal(show(type('5 + 3 = +/- =')), '−8');
  assert.equal(show(type('5 + 3 = pi')), '3,1415926536');
});

test('Fehlermeldungen', () => {
  assert.equal(type('5 / 0 =').error, 'Division durch 0');
  assert.equal(type('neg 1 sqrt =').error, null);
  assert.equal(type('sqrt - 1 =').error, 'Nicht definiert');
  assert.equal(type('1 7 1 ! =').error, 'Zu groß');
  assert.equal(show(type('5 / 0 = 7')), '7');
});

test('Offene Klammern und offene Operatoren werden ergänzt', () => {
  assert.equal(show(type('2 * ( 3 + 4 =')), '14');
  assert.equal(show(type('2 * 3 +')), '6');
});

test('Cursor bewegen und mitten in der Zahl ändern', () => {
  assert.equal(show(type('1 3 left 2 =')), '123');
  assert.equal(show(type('1 2 3 left back =')), '13');
});

test('Einfügen mitten in der Eingabe multipliziert', () => {
  const c = type('3 4 left');
  c.press({ v: 5 });
  assert.equal(show(c), '60');
  assert.equal(show(type('( 1 + 2 ) 8 left back =')), '24');
});

test('Nach EE sind nur Ziffern und Minus erlaubt', () => {
  assert.equal(line(type('2 E log ( * 3')), '2E3');
  assert.equal(show(type('2 E - 3 =')), '0,002');
});

test('Wissenschaftlich', () => {
  assert.equal(show(type('sin 3 0 ) =', false)), '0,5');
  assert.equal(show(type('sin pi ) =')), '0');
  assert.equal(show(type('cos 9 0 =', false)), '0');
  assert.equal(type('tan 9 0 =', false).error, 'Nicht definiert');
  assert.equal(show(type('asin 1 =', false)), '90');
  assert.equal(show(type('5 ! =')), '120');
  assert.equal(show(type('3 sq + 2 cu =')), '17');
  assert.equal(show(type('2 ^ 3 ^ 2 =')), '512');
  assert.equal(show(type('8 1/x =')), '0,125');
  assert.equal(show(type('1/x 8 =')), '0,125');
  assert.equal(show(type('8 1 root 4 =')), '3');
  assert.equal(show(type('sqrt 9 ) + 1 =')), '4');
  assert.equal(show(type('cbrt 2 7 =')), '3');
  assert.equal(show(type('log 1 0 0 0 =')), '3');
  assert.equal(show(type('ln e sq =')), '2');
  assert.equal(show(type('5 E 3 =')), '5.000');
  assert.equal(show(type('5 E - 3 =')), '0,005');
  assert.equal(show(type('3 10^ 2 =')), '300');
  assert.equal(show(type('2 pi =')), '6,2831853072');
  assert.equal(show(type('9 - 5 +/- =')), '14');
});

test('Zahlenformat und Rundung', () => {
  assert.equal(formatNumber(1234567.89, punkt), '1.234.567,89');
  assert.equal(formatNumber(1234567.89, komma), '1,234,567.89');
  assert.equal(formatNumber(1234567.89, leer), '1\u202f234\u202f567,89');
  assert.equal(formatNumber(1234567.89, keines), '1234567.89');
  assert.equal(formatNumber(1.005, punkt, 2), '1,01');
  assert.equal(formatNumber(1 / 3, punkt, 5), '0,33333');
  assert.equal(formatNumber(-0.001, punkt, 2), '0');
  assert.equal(formatNumber(1e21, punkt), '1E21');
  assert.equal(formatNumber(1.5e-12, punkt), '1,5E−12');
  assert.equal(formatNumber(999999999999999, keines), '999999999999999');
});

test('Umrechnen', () => {
  const c = (cat, v, a, b) => convert({ v, u: unitIn(category(cat), a) }, unitIn(category(cat), b)).v;
  assert.equal(formatNumber(c('temperatur', 100, 'c', 'f'), punkt), '212');
  assert.equal(formatNumber(c('temperatur', -40, 'f', 'c'), punkt), '−40');
  assert.equal(formatNumber(c('laenge', 1, 'mi', 'km'), punkt), '1,609344');
  assert.equal(formatNumber(c('tempo', 36, 'kmh', 'ms'), punkt), '10');
  assert.equal(formatNumber(c('volumen', 1, 'm3', 'l'), punkt), '1.000');
});

test('Umrechnen: bekannte Werte aus allen Bereichen', () => {
  const known = [
    ['kraft', 1, 'kp', 'n', 9.80665], ['kraft', 1, 'lbf', 'n', 4.4482216152605], ['kraft', 1, 'kn', 'n', 1000],
    ['druck', 1, 'atm', 'hpa', 1013.25], ['druck', 1, 'bar', 'psi', 14.503773773], ['druck', 760, 'torr', 'atm', 1],
    ['druck', 1, 'nmm2', 'mpa', 1], ['druck', 1, 'at', 'bar', 0.980665],
    ['leistung', 1, 'ps', 'w', 735.49875], ['leistung', 1, 'hp', 'w', 745.699871582], ['energie', 1, 'kwh', 'mj', 3.6],
    ['energie', 1, 'btu', 'j', 1055.05585262], ['drehmoment', 1, 'lbft', 'nm', 1.3558179483],
    ['winkel', 180, 'grad', 'rad', Math.PI], ['winkel', 100, 'gon', 'grad', 90], ['winkel', 1, 'grad', 'bsek', 3600],
    ['verbrauch', 5, 'l100', 'kml', 20], ['verbrauch', 5, 'l100', 'mpg', 47.0429166667], ['verbrauch', 20, 'kml', 'l100', 5],
    ['beschleunigung', 1, 'g', 'ms2', 9.80665], ['dichte', 1, 'gcm3', 'kgm3', 1000], ['dichte', 1, 'lbft3', 'kgm3', 16.018463374],
    ['durchfluss', 1, 'm3h', 'lmin', 16.6666666667], ['frequenz', 3000, 'rpm', 'hz', 50], ['datenrate', 100, 'mbits', 'mbs', 12.5],
    ['daten', 1, 'tb', 'tib', 0.9094947018], ['ladung', 1, 'ah', 'c', 3600], ['widerstand', 4.7, 'kohm', 'ohm', 4700],
    ['kapazitaet', 1, 'uf', 'pf', 1e6], ['magnetfeld', 1, 't', 'g', 1e4], ['licht', 1, 'fc', 'lx', 10.7639104167],
    ['aktivitaet', 1, 'ci', 'gbq', 37], ['dosis', 1, 'sv', 'rem', 100], ['viskositaet', 1, 'cp', 'mpas', 1],
    ['laenge', 1, 'pc', 'lj', 3.2615637769], ['volumen', 1, 'bbl', 'l', 158.987294928], ['volumen', 1, 'galuk', 'l', 4.54609],
    ['flaeche', 1, 'mi2', 'ha', 258.9988110336], ['gewicht', 1, 'ozt', 'g', 31.1034768], ['gewicht', 1, 'st', 'kg', 6.35029318],
    ['tempo', 1, 'licht', 'kms', 299792.458], ['temperatur', 0, 'c', 'r', 491.67], ['volumen', 1, 'ft3', 'l', 28.316846592],
  ];
  for (const [cat, v, a, b, want] of known) {
    const got = convert({ v, u: unitIn(category(cat), a) }, unitIn(category(cat), b)).v;
    assert.ok(Math.abs(got - want) < 1e-9 * want, `${v} ${a} in ${b}: ${got} statt ${want}`);
  }
});

test('Einheiten: Kennungen eindeutig, Vorgaben vorhanden', () => {
  for (const c of CATEGORIES.slice(1)) {
    assert.equal(new Set(c.units.map(x => x.id)).size, c.units.length, c.name);
    assert.equal(new Set(c.units.map(x => x.sym)).size, c.units.length, c.name);
    assert.ok(unitIn(c, c.from) && unitIn(c, c.to), c.name);
  }
});

const notes = (text, num = punkt) => evaluateNotes(text, { num })
  .map(r => (r ? r.error ?? formatQuantity(r.value, num, 'voll') : ''));

test('Notizblock: Beispiel aus dem Entwurf', () => {
  setRates({ USD: 43.2 / 37.32 }); // Kurs, mit dem der Entwurf gerechnet hat
  assert.deepEqual(notes('price = $8 * 5\nfee = 8%\nfee on price in EUR'), ['40 USD', '0,08', '37,32 EUR']);
});

test('Notizblock: Text, Namen, Einheiten, Summe', () => {
  setRates(JSON.parse(readFileSync(new URL('../data/kurse.json', import.meta.url))).kurse);
  assert.deepEqual(notes('Einkauf für Samstag\nMilch: 1,50 €\nBrot: 3,20 €\nsumme'), ['', '1,50 EUR', '3,20 EUR', '4,70 EUR']);
  assert.deepEqual(notes('5 km + 300 m\n5 km + 300 m in m'), ['5,3 km', '5.300 m']);
  assert.deepEqual(notes('20 % von 50\n20 % off 50 €\n20 % auf 50'), ['10', '40 EUR', '60']);
  assert.deepEqual(notes('1.234,5 + 1\n1,5 * 2\n1.5 * 2'), ['1.235,5', '3', '3']);
  assert.deepEqual(notes('5 km + 3 kg'), ['Einheiten passen nicht zusammen']);
  assert.deepEqual(notes('90 km/h in m/s\n20 °C in °F\n10 m² in ft²'), ['25 m/s', '68 °F', '107,6391041671 ft²']);
  assert.deepEqual(notes('m = 4\nm² + 1\n10 / 0'), ['4', '17', 'Division durch 0']);
  assert.deepEqual(notes('constructor\n__proto__\n5 # Kommentar'), ['', '', '5']);
});

test('Notizblock: Groß- und Kleinschreibung, neue Einheiten', () => {
  assert.deepEqual(notes('5 MW in kW\n5 mW in W\n5 Nm\n5 nm in µm\n5 KM'), ['5.000 kW', '0,005 W', '5 Nm', '0,005 µm', '5 km']);
  assert.deepEqual(notes('100 N + 1 kN\n2 bar in N/mm²\n5 l/100km in km/l\n4,7 k\u2126 in Ω\n3 μm'), ['1.100 N', '0,2 N/mm²', '20 km/l', '4.700 Ω', '3 µm']);
  assert.deepEqual(notes('sin(30°)\n180 Grad in rad\n1 m² in cm²'), ['0,5', '3,1415926536 rad', '10.000 cm²']);
});

test('Jede Einheit lässt sich hin- und zurückrechnen', () => {
  for (const { units } of CATEGORIES) {
    for (const a of units) for (const b of units) {
      const back = convert(convert({ v: 7, u: a }, b), a).v;
      assert.ok(Math.abs(back - 7) < 1e-6 && Number.isFinite(back), `${a.sym} nach ${b.sym}`);
    }
  }
});

test('Parser lehnt Unlesbares ab', () => {
  for (const s of ['', '2 3', '(1', '1 +', ')', 'alert(1)', '@']) assert.throws(() => evaluate(s));
});
