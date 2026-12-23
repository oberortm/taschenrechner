// Holt die aktuellen Referenzkurse der Europäischen Zentralbank und schreibt data/kurse.json.
import { writeFile } from 'node:fs/promises';

const res = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml');
if (!res.ok) throw new Error(`EZB antwortet mit ${res.status}`);
const xml = await res.text();

const datum = /time=['"](\d{4}-\d\d-\d\d)['"]/.exec(xml)?.[1];
const kurse = Object.fromEntries(
  [...xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)].map(([, code, rate]) => [code, Number(rate)]),
);
if (!datum || !(kurse.USD > 0) || Object.keys(kurse).length < 20) throw new Error('Die Antwort der EZB sieht anders aus als erwartet');

await writeFile(new URL('../data/kurse.json', import.meta.url),
  `${JSON.stringify({ quelle: 'Europäische Zentralbank', datum, basis: 'EUR', kurse }, null, 2)}\n`);
console.log(`${Object.keys(kurse).length} Kurse vom ${datum}`);
