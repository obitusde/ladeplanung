// Zwischenspeicher im Sheet: Umzug aus den Skripteigenschaften, Lesen, Schreiben.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const code = fs.readFileSync(path.join(__dirname, '../apps-script/Code.js'), 'utf8');
const block = code.slice(code.indexOf('// SPEICHER-START'), code.indexOf('// SPEICHER-ENDE'));

function baueBlatt() {
  const b = { zellen: [], max: 3 };
  b.getLastRow = () => b.zellen.length;
  b.getMaxRows = () => b.max;
  b.insertRowsAfter = (_, n) => { b.max += n; };
  b.setFrozenRows = () => {};
  b.getRange = (z, s, n, m) => {
    assert(z + n - 1 <= b.max, 'außerhalb des Blatts');
    const r = {
      setNumberFormat: () => r,
      setValues: (w) => { w.forEach((zeile, i) => { b.zellen[z - 1 + i] = zeile.slice(); }); return r; },
      getValues: () => b.zellen.slice(z - 1, z - 1 + n).map((x) => x.slice(0, m)),
    };
    return r;
  };
  return b;
}

const eigenschaften = { GITHUB_TOKEN: 'geheim', UMWEG_a: 'x|1|2', UMWEG_b: 'y|3|4', EINGABE_r: 'e#f4' };
let blatt = null;
const ss = { getSheetByName: () => blatt, getNumSheets: () => 1, insertSheet: () => (blatt = baueBlatt()) };
const props = {
  getProperties: () => Object.assign({}, eigenschaften),
  deleteProperty: (k) => { delete eigenschaften[k]; },
};
const oeffne = new Function('tabelle_', 'PropertiesService', 'SpreadsheetApp',
  block + '; return speicherOeffnen_;')(() => ss, { getScriptProperties: () => props }, { flush: () => {} });

let sp = oeffne();
assert.deepStrictEqual(Object.keys(eigenschaften), ['GITHUB_TOKEN'], 'nur der Schlüssel bleibt');
assert.strictEqual(sp.werte.UMWEG_b, 'y|3|4');
assert.strictEqual(blatt.zellen.length, 4);
sp.setze('UMWEG_a', 'neu');
sp.setze('UMWEG_c', 'z');
sp = oeffne();
assert.strictEqual(sp.werte.UMWEG_a, 'neu');
assert.strictEqual(sp.werte.UMWEG_c, 'z');
assert.strictEqual(sp.werte.EINGABE_r, 'e#f4');
assert.strictEqual(blatt.zellen.length, 5, 'keine doppelten Zeilen');
assert(!('GITHUB_TOKEN' in sp.werte));
console.log('test-speicher: alles in Ordnung');
