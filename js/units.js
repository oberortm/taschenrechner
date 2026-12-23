// Einheiten. f rechnet in die Grundeinheit der Kategorie um, o ist ein Versatz (nur Temperatur).
// inv: Kehrwert, bei dem ein größerer Wert weniger bedeutet (Verbrauch in l/100km gegen km/l).

const u = (id, sym, name, f, alias = [], o = 0) => ({ id, sym, name, f, alias, o });
const inverse = unit => ({ ...unit, inv: true });

const INCH = 0.0254, FOOT = 0.3048, YARD = 0.9144, MILE = 1609.344;
const POUND = 0.45359237, G = 9.80665, GALLON = 3.785411784, GALLON_UK = 4.54609;

export const CATEGORIES = [
  { id: 'waehrung', name: 'Währung', from: 'EUR', to: 'USD', units: [] },
  { id: 'laenge', name: 'Länge', from: 'km', to: 'mi', units: [
    u('nm', 'nm', 'Nanometer', 1e-9), u('um', 'µm', 'Mikrometer', 1e-6),
    u('mm', 'mm', 'Millimeter', 0.001), u('cm', 'cm', 'Zentimeter', 0.01), u('dm', 'dm', 'Dezimeter', 0.1),
    u('m', 'm', 'Meter', 1), u('km', 'km', 'Kilometer', 1000), u('zoll', 'Zoll', 'Zoll', INCH, ['inch']),
    u('ft', 'ft', 'Fuß', FOOT, ['fuß']), u('yd', 'yd', 'Yard', YARD, ['yard']),
    u('mi', 'mi', 'Meile', MILE, ['meile', 'meilen', 'miles']), u('sm', 'sm', 'Seemeile', 1852, ['seemeile', 'seemeilen']),
    u('ae', 'AE', 'Astronomische Einheit', 149597870700), u('lj', 'Lj', 'Lichtjahr', 9460730472580800, ['lichtjahre']),
    u('pc', 'pc', 'Parsec', 149597870700 * 648000 / Math.PI),
  ] },
  { id: 'flaeche', name: 'Fläche', from: 'm2', to: 'ar', units: [
    u('mm2', 'mm²', 'Quadratmillimeter', 1e-6, ['mm2']), u('cm2', 'cm²', 'Quadratzentimeter', 1e-4, ['cm2']),
    u('dm2', 'dm²', 'Quadratdezimeter', 0.01, ['dm2']), u('m2', 'm²', 'Quadratmeter', 1, ['m2']), u('ar', 'a', 'Ar', 100),
    u('ha', 'ha', 'Hektar', 1e4), u('km2', 'km²', 'Quadratkilometer', 1e6, ['km2']),
    u('in2', 'in²', 'Quadratzoll', INCH ** 2, ['in2']), u('ft2', 'ft²', 'Quadratfuß', 0.09290304, ['ft2']),
    u('yd2', 'yd²', 'Quadratyard', YARD ** 2, ['yd2']), u('ac', 'ac', 'Acre', 4046.8564224, ['acre']),
    u('mi2', 'mi²', 'Quadratmeile', MILE ** 2, ['mi2']),
  ] },
  { id: 'volumen', name: 'Volumen', from: 'l', to: 'gal', units: [
    u('mm3', 'mm³', 'Kubikmillimeter', 1e-6, ['mm3']), u('cm3', 'cm³', 'Kubikzentimeter', 0.001, ['cm3']),
    u('dm3', 'dm³', 'Kubikdezimeter', 1, ['dm3']), u('m3', 'm³', 'Kubikmeter', 1000, ['m3']),
    u('ml', 'ml', 'Milliliter', 0.001), u('cl', 'cl', 'Zentiliter', 0.01), u('dl', 'dl', 'Deziliter', 0.1),
    u('l', 'l', 'Liter', 1, ['liter']), u('hl', 'hl', 'Hektoliter', 100),
    u('tl', 'TL', 'Teelöffel (5 ml)', 0.005, ['teelöffel']), u('el', 'EL', 'Esslöffel (15 ml)', 0.015, ['esslöffel']),
    u('cup', 'cup', 'Tasse (US)', GALLON / 16, ['cups']), u('floz', 'fl oz', 'Flüssigunze (US)', 0.0295735295625),
    u('pt', 'pt', 'Pint (US)', GALLON / 8, ['pint']), u('qt', 'qt', 'Quart (US)', GALLON / 4),
    u('gal', 'gal', 'Gallone (US)', GALLON, ['gallone', 'gallonen']), u('galuk', 'gal (UK)', 'Gallone (UK)', GALLON_UK),
    u('bbl', 'bbl', 'Barrel Erdöl', GALLON * 42, ['barrel']),
    u('in3', 'in³', 'Kubikzoll', INCH ** 3 * 1000, ['in3']), u('ft3', 'ft³', 'Kubikfuß', FOOT ** 3 * 1000, ['ft3']),
  ] },
  { id: 'gewicht', name: 'Gewicht', from: 'kg', to: 'lb', units: [
    u('ug', 'µg', 'Mikrogramm', 1e-9), u('mg', 'mg', 'Milligramm', 1e-6), u('g', 'g', 'Gramm', 0.001),
    u('dag', 'dag', 'Dekagramm', 0.01, ['deka']), u('kg', 'kg', 'Kilogramm', 1),
    u('t', 't', 'Tonne', 1000, ['tonne', 'tonnen']), u('karat', 'Karat', 'Karat (Edelsteine)', 0.0002),
    u('pfd', 'Pfund', 'Pfund (500 g)', 0.5), u('oz', 'oz', 'Unze', 0.028349523125),
    u('ozt', 'oz tr', 'Feinunze', 0.0311034768, ['feinunze', 'feinunzen']), u('lb', 'lb', 'Pfund (lb)', POUND, ['lbs']),
    u('st', 'st', 'Stone', POUND * 14, ['stone']), u('ust', 'sh tn', 'Tonne (US)', POUND * 2000),
  ] },
  { id: 'temperatur', name: 'Temperatur', from: 'c', to: 'f', units: [
    u('c', '°C', 'Grad Celsius', 1, ['celsius'], 273.15),
    u('f', '°F', 'Grad Fahrenheit', 5 / 9, ['fahrenheit'], 273.15 - 32 * 5 / 9),
    u('k', 'K', 'Kelvin', 1, ['kelvin']), u('r', '°R', 'Grad Rankine', 5 / 9, ['rankine']),
  ] },
  { id: 'tempo', name: 'Geschwindigkeit', from: 'kmh', to: 'mph', units: [
    u('kmh', 'km/h', 'Kilometer pro Stunde', 1 / 3.6, ['kmh']), u('ms', 'm/s', 'Meter pro Sekunde', 1),
    u('mmin', 'm/min', 'Meter pro Minute', 1 / 60), u('kms', 'km/s', 'Kilometer pro Sekunde', 1000),
    u('mph', 'mph', 'Meilen pro Stunde', 0.44704), u('fts', 'ft/s', 'Fuß pro Sekunde', FOOT),
    u('kn', 'kn', 'Knoten', 1852 / 3600, ['knoten']), u('licht', 'c₀', 'Lichtgeschwindigkeit', 299792458),
  ] },
  { id: 'zeit', name: 'Zeit', from: 'h', to: 'min', units: [
    u('ns', 'ns', 'Nanosekunde', 1e-9), u('us', 'µs', 'Mikrosekunde', 1e-6), u('ms', 'ms', 'Millisekunde', 0.001),
    u('s', 's', 'Sekunde', 1, ['sek', 'sekunde', 'sekunden']), u('min', 'min', 'Minute', 60, ['minute', 'minuten']),
    u('h', 'h', 'Stunde', 3600, ['std', 'stunde', 'stunden']), u('d', 'd', 'Tag', 86400, ['tag', 'tage', 'tagen']),
    u('wo', 'Wo.', 'Woche', 604800, ['woche', 'wochen']), u('mon', 'Mon.', 'Monat (30 Tage)', 2592000, ['monat', 'monate', 'monaten']),
    u('jahr', 'J.', 'Jahr (365 Tage)', 31536000, ['jahr', 'jahre', 'jahren']),
  ] },
  { id: 'daten', name: 'Datenmenge', from: 'gb', to: 'mb', units: [
    u('bit', 'bit', 'Bit', 0.125), u('kbit', 'kbit', 'Kilobit', 125), u('mbit', 'Mbit', 'Megabit', 125e3), u('gbit', 'Gbit', 'Gigabit', 125e6),
    u('byte', 'B', 'Byte', 1), u('kb', 'kB', 'Kilobyte', 1e3), u('mb', 'MB', 'Megabyte', 1e6),
    u('gb', 'GB', 'Gigabyte', 1e9), u('tb', 'TB', 'Terabyte', 1e12), u('pb', 'PB', 'Petabyte', 1e15),
    u('kib', 'KiB', 'Kibibyte', 1024), u('mib', 'MiB', 'Mebibyte', 1024 ** 2), u('gib', 'GiB', 'Gibibyte', 1024 ** 3), u('tib', 'TiB', 'Tebibyte', 1024 ** 4),
  ] },
  { id: 'datenrate', name: 'Datenrate', from: 'mbits', to: 'mbs', units: [
    u('bits', 'bit/s', 'Bit pro Sekunde', 1), u('kbits', 'kbit/s', 'Kilobit pro Sekunde', 1e3),
    u('mbits', 'Mbit/s', 'Megabit pro Sekunde', 1e6), u('gbits', 'Gbit/s', 'Gigabit pro Sekunde', 1e9),
    u('kbs', 'kB/s', 'Kilobyte pro Sekunde', 8e3), u('mbs', 'MB/s', 'Megabyte pro Sekunde', 8e6), u('gbs', 'GB/s', 'Gigabyte pro Sekunde', 8e9),
  ] },
  { id: 'kraft', name: 'Kraft', from: 'n', to: 'kp', units: [
    u('un', 'µN', 'Mikronewton', 1e-6), u('mn', 'mN', 'Millinewton', 0.001), u('n', 'N', 'Newton', 1, ['newton']),
    u('dan', 'daN', 'Dekanewton', 10), u('kn', 'kN', 'Kilonewton', 1000), u('men', 'MN', 'Meganewton', 1e6),
    u('p', 'p', 'Pond', G / 1000, ['pond']), u('kp', 'kp', 'Kilopond', G, ['kilopond']),
    u('dyn', 'dyn', 'Dyn', 1e-5), u('lbf', 'lbf', 'Pound-force', POUND * G),
  ] },
  { id: 'druck', name: 'Druck', from: 'bar', to: 'psi', units: [
    u('pa', 'Pa', 'Pascal', 1, ['pascal']), u('hpa', 'hPa', 'Hektopascal', 100), u('kpa', 'kPa', 'Kilopascal', 1000),
    u('mpa', 'MPa', 'Megapascal', 1e6), u('gpa', 'GPa', 'Gigapascal', 1e9), u('mbar', 'mbar', 'Millibar', 100), u('bar', 'bar', 'Bar', 1e5),
    u('nmm2', 'N/mm²', 'Newton pro Quadratmillimeter', 1e6), u('atm', 'atm', 'Physikalische Atmosphäre', 101325),
    u('at', 'kp/cm²', 'Technische Atmosphäre', G * 1e4), u('torr', 'Torr', 'Torr', 101325 / 760),
    u('mmhg', 'mmHg', 'Millimeter Quecksilbersäule', 133.322387415), u('psi', 'psi', 'Pfund pro Quadratzoll', POUND * G / INCH ** 2),
  ] },
  { id: 'energie', name: 'Energie', from: 'kcal', to: 'kj', units: [
    u('j', 'J', 'Joule', 1, ['joule']), u('kj', 'kJ', 'Kilojoule', 1000), u('mj', 'MJ', 'Megajoule', 1e6), u('gj', 'GJ', 'Gigajoule', 1e9),
    u('cal', 'cal', 'Kalorie', 4.184, ['kalorie']), u('kcal', 'kcal', 'Kilokalorie', 4184, ['kalorien']),
    u('wh', 'Wh', 'Wattstunde', 3600), u('kwh', 'kWh', 'Kilowattstunde', 3.6e6), u('mwh', 'MWh', 'Megawattstunde', 3.6e9),
    u('ev', 'eV', 'Elektronenvolt', 1.602176634e-19), u('btu', 'BTU', 'British Thermal Unit', 1055.05585262),
  ] },
  { id: 'leistung', name: 'Leistung', from: 'kw', to: 'ps', units: [
    u('mw', 'mW', 'Milliwatt', 0.001), u('w', 'W', 'Watt', 1, ['watt']), u('kw', 'kW', 'Kilowatt', 1000), u('mew', 'MW', 'Megawatt', 1e6), u('gw', 'GW', 'Gigawatt', 1e9),
    u('ps', 'PS', 'Pferdestärke', 75 * G), u('hp', 'hp', 'Horsepower', 550 * FOOT * POUND * G), u('btuh', 'BTU/h', 'BTU pro Stunde', 1055.05585262 / 3600),
  ] },
  { id: 'drehmoment', name: 'Drehmoment', from: 'nm', to: 'lbft', units: [
    u('ncm', 'Ncm', 'Newtonzentimeter', 0.01), u('nm', 'Nm', 'Newtonmeter', 1, ['newtonmeter']), u('knm', 'kNm', 'Kilonewtonmeter', 1000),
    u('kpm', 'kpm', 'Kilopondmeter', G), u('lbft', 'lbf·ft', 'Pound-foot', POUND * G * FOOT), u('lbin', 'lbf·in', 'Pound-inch', POUND * G * INCH),
  ] },
  { id: 'winkel', name: 'Winkel', from: 'grad', to: 'rad', units: [
    u('grad', '°', 'Grad', Math.PI / 180, ['grad']), u('rad', 'rad', 'Radiant', 1), u('mrad', 'mrad', 'Milliradiant', 0.001),
    u('gon', 'gon', 'Gon', Math.PI / 200), u('bmin', '′', 'Bogenminute', Math.PI / 10800, ['bogenminuten']),
    u('bsek', '″', 'Bogensekunde', Math.PI / 648000, ['bogensekunden']), u('umdr', 'U', 'Umdrehung', 2 * Math.PI, ['umdrehungen']),
  ] },
  { id: 'verbrauch', name: 'Verbrauch', from: 'l100', to: 'mpg', units: [
    inverse(u('l100', 'l/100km', 'Liter pro 100 Kilometer', 100)), u('kml', 'km/l', 'Kilometer pro Liter', 1),
    u('mpg', 'mpg', 'Meilen pro Gallone (US)', MILE / 1000 / GALLON), u('mpguk', 'mpg (UK)', 'Meilen pro Gallone (UK)', MILE / 1000 / GALLON_UK),
  ] },
  { id: 'beschleunigung', name: 'Beschleunigung', from: 'ms2', to: 'g', units: [
    u('ms2', 'm/s²', 'Meter pro Sekunde²', 1), u('g', 'g₀', 'Erdbeschleunigung', G), u('fts2', 'ft/s²', 'Fuß pro Sekunde²', FOOT), u('gal', 'Gal', 'Gal', 0.01),
  ] },
  { id: 'dichte', name: 'Dichte', from: 'gcm3', to: 'kgm3', units: [
    u('kgm3', 'kg/m³', 'Kilogramm pro Kubikmeter', 1), u('gcm3', 'g/cm³', 'Gramm pro Kubikzentimeter', 1000), u('kgl', 'kg/l', 'Kilogramm pro Liter', 1000),
    u('gl', 'g/l', 'Gramm pro Liter', 1), u('lbft3', 'lb/ft³', 'Pfund pro Kubikfuß', POUND / FOOT ** 3),
  ] },
  { id: 'durchfluss', name: 'Durchfluss', from: 'lmin', to: 'm3h', units: [
    u('m3s', 'm³/s', 'Kubikmeter pro Sekunde', 1), u('m3h', 'm³/h', 'Kubikmeter pro Stunde', 1 / 3600), u('ls', 'l/s', 'Liter pro Sekunde', 0.001),
    u('lmin', 'l/min', 'Liter pro Minute', 1 / 60000), u('lh', 'l/h', 'Liter pro Stunde', 1 / 3.6e6), u('gpm', 'gal/min', 'Gallonen pro Minute (US)', GALLON / 60000),
  ] },
  { id: 'frequenz', name: 'Frequenz', from: 'mhz', to: 'khz', units: [
    u('mihz', 'mHz', 'Millihertz', 0.001), u('hz', 'Hz', 'Hertz', 1, ['hertz']), u('khz', 'kHz', 'Kilohertz', 1e3), u('mhz', 'MHz', 'Megahertz', 1e6),
    u('ghz', 'GHz', 'Gigahertz', 1e9), u('thz', 'THz', 'Terahertz', 1e12), u('rpm', 'U/min', 'Umdrehungen pro Minute', 1 / 60, ['rpm']),
  ] },
  { id: 'spannung', name: 'Spannung', from: 'v', to: 'mv', units: [
    u('uv', 'µV', 'Mikrovolt', 1e-6), u('mv', 'mV', 'Millivolt', 0.001), u('v', 'V', 'Volt', 1, ['volt']), u('kv', 'kV', 'Kilovolt', 1000), u('mev', 'MV', 'Megavolt', 1e6),
  ] },
  { id: 'strom', name: 'Stromstärke', from: 'a', to: 'ma', units: [
    u('na', 'nA', 'Nanoampere', 1e-9), u('ua', 'µA', 'Mikroampere', 1e-6), u('ma', 'mA', 'Milliampere', 0.001), u('a', 'A', 'Ampere', 1, ['ampere']), u('ka', 'kA', 'Kiloampere', 1000),
  ] },
  { id: 'widerstand', name: 'Widerstand', from: 'kohm', to: 'ohm', units: [
    u('mohm', 'mΩ', 'Milliohm', 0.001), u('ohm', 'Ω', 'Ohm', 1, ['ohm']), u('kohm', 'kΩ', 'Kiloohm', 1000, ['kohm']), u('meohm', 'MΩ', 'Megaohm', 1e6, ['mohm']),
  ] },
  { id: 'ladung', name: 'Elektrische Ladung', from: 'mah', to: 'c', units: [
    u('uc', 'µC', 'Mikrocoulomb', 1e-6), u('mc', 'mC', 'Millicoulomb', 0.001), u('c', 'C', 'Coulomb', 1, ['coulomb']),
    u('mah', 'mAh', 'Milliamperestunde', 3.6), u('ah', 'Ah', 'Amperestunde', 3600),
  ] },
  { id: 'kapazitaet', name: 'Kapazität', from: 'uf', to: 'nf', units: [
    u('pf', 'pF', 'Pikofarad', 1e-12), u('nf', 'nF', 'Nanofarad', 1e-9), u('uf', 'µF', 'Mikrofarad', 1e-6), u('mf', 'mF', 'Millifarad', 0.001), u('f', 'F', 'Farad', 1, ['farad']),
  ] },
  { id: 'induktivitaet', name: 'Induktivität', from: 'mh', to: 'uh', units: [
    u('nh', 'nH', 'Nanohenry', 1e-9), u('uh', 'µH', 'Mikrohenry', 1e-6), u('mh', 'mH', 'Millihenry', 0.001), u('h', 'H', 'Henry', 1, ['henry']),
  ] },
  { id: 'magnetfeld', name: 'Magnetfeld', from: 'mt', to: 'g', units: [
    u('ut', 'µT', 'Mikrotesla', 1e-6), u('mt', 'mT', 'Millitesla', 0.001), u('t', 'T', 'Tesla', 1, ['tesla']), u('g', 'G', 'Gauß', 1e-4, ['gauß', 'gauss']),
  ] },
  { id: 'licht', name: 'Beleuchtungsstärke', from: 'lx', to: 'fc', units: [
    u('lx', 'lx', 'Lux', 1, ['lux']), u('klx', 'klx', 'Kilolux', 1000), u('fc', 'fc', 'Footcandle', 1 / FOOT ** 2),
  ] },
  { id: 'stoffmenge', name: 'Stoffmenge', from: 'mol', to: 'mmol', units: [
    u('umol', 'µmol', 'Mikromol', 1e-6), u('mmol', 'mmol', 'Millimol', 0.001), u('mol', 'mol', 'Mol', 1), u('kmol', 'kmol', 'Kilomol', 1000),
  ] },
  { id: 'viskositaet', name: 'Viskosität', from: 'mpas', to: 'pas', units: [
    u('mpas', 'mPa·s', 'Millipascalsekunde', 0.001), u('pas', 'Pa·s', 'Pascalsekunde', 1), u('cp', 'cP', 'Zentipoise', 0.001), u('p', 'P', 'Poise', 0.1, ['poise']),
  ] },
  { id: 'aktivitaet', name: 'Radioaktivität', from: 'mbq', to: 'mci', units: [
    u('bq', 'Bq', 'Becquerel', 1, ['becquerel']), u('kbq', 'kBq', 'Kilobecquerel', 1e3), u('mbq', 'MBq', 'Megabecquerel', 1e6), u('gbq', 'GBq', 'Gigabecquerel', 1e9),
    u('uci', 'µCi', 'Mikrocurie', 3.7e4), u('mci', 'mCi', 'Millicurie', 3.7e7), u('ci', 'Ci', 'Curie', 3.7e10, ['curie']),
  ] },
  { id: 'dosis', name: 'Strahlendosis', from: 'msv', to: 'usv', units: [
    u('usv', 'µSv', 'Mikrosievert', 1e-6), u('msv', 'mSv', 'Millisievert', 0.001), u('sv', 'Sv', 'Sievert', 1, ['sievert']),
    u('mrem', 'mrem', 'Millirem', 1e-5), u('rem', 'rem', 'Rem', 0.01),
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

// Das Mikrozeichen gibt es in Unicode doppelt, ebenso das Ohm.
const normal = text => text.replace(/μ/g, 'µ').replace(/\u2126/g, 'Ω');

let exact, loose, special;
function index() {
  exact = new Map(); // mW und MW sind verschieden
  loose = new Map(); // „KM“ soll trotzdem gehen, wenn es nichts Genaues gibt
  special = [];
  for (const c of CATEGORIES) for (const x of c.units) {
    for (const n of [x.sym, x.name, ...x.alias]) {
      if (!exact.has(n)) exact.set(n, x);
      const key = n.toLowerCase();
      if (!loose.has(key)) loose.set(key, x);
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

const symbolAt = (src, i, vars, same) => {
  for (const [n, unit] of special) {
    if (!same(src.substr(i, n.length), n)) continue;
    if (/[\p{L}\d]/u.test(src[i + n.length] ?? '')) continue;
    const lead = /^\p{L}+/u.exec(n)?.[0];
    if (lead && vars?.has(src.substr(i, lead.length))) continue;
    return { unit, length: n.length };
  }
  return null;
};

export const units = {
  find: name => exact.get(normal(name)) ?? loose.get(normal(name).toLowerCase()) ?? null,
  symbol: c => (SYMBOLS[c] ? exact.get(SYMBOLS[c]) ?? null : null),
  matchSpecial(text, i, vars) {
    const src = normal(text);
    const a = symbolAt(src, i, vars, (x, y) => x === y);
    const b = symbolAt(src, i, vars, (x, y) => x.toLowerCase() === y.toLowerCase());
    return a && (!b || a.length >= b.length) ? a : b;
  },
};
