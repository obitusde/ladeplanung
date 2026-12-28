// Test von ordneSpalten_() aus apps-script/Code.js: altes Blatt Ladepunkte → neue Spaltenreihenfolge, Inhalte wandern mit.
// Aufruf: node tests/test-spalten.js
const fs = require('fs');
const path = require('path');

const quelle = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.js'), 'utf8');
const SpreadsheetApp = { flush() {}, openById: () => mappe };
let mappe = null;
const Utilities = { formatDate: () => '2026-12-28 08.00.00' };
const gs = new Function('SpreadsheetApp', 'Utilities', quelle + '; return { ordneSpalten_, SPALTEN_PUNKTE, punkteZeile_, leistungenAus_, leistungsZeile_, leistungsKlasse_, TOMTOM_KW, trageLeistungenEin_ };')(SpreadsheetApp, Utilities);

let fehler = 0;
const pruefe = (bedingung, text) => { if (!bedingung) { fehler++; console.log('FEHLER ' + text); } };

// Blatt als Spaltenliste; moveColumns wie in Apps Script: Ziel-Index vor dem Verschieben, Rest rückt nach rechts
function bauBlatt(koepfe, zeilen) {
  let spalten = koepfe.map((k, i) => [k].concat(zeilen.map(z => z[i])));
  return {
    get spalten() { return spalten; },
    getLastColumn: () => spalten.length,
    getMaxRows: () => zeilen.length + 1,
    getRange: (r, c, nr, nc) => ({
      getValues: () => [spalten.slice(c - 1, c - 1 + nc).map(s => s[r - 1])],
      spalte: c,
    }),
    moveColumns(bereich, ziel) {
      const von = bereich.spalte - 1;
      const [s] = spalten.splice(von, 1);
      spalten.splice(ziel - 1 > von ? ziel - 2 : ziel - 1, 0, s);
    },
  };
}

const alt = ['id', 'Maps-Link', 'Name', 'Adresse', 'Lat', 'Lon', 'Betreiber', 'kW', '75 kW', '50 kW', 'ab 100 kW', 'Anzahl', 'Richtung', 'Favorit', 'Notiz', 'Status', 'Straße', 'Eigene'];
const zeile = alt.map(k => 'p001:' + k);
const blatt = bauBlatt(alt, [zeile]);
pruefe(gs.ordneSpalten_(blatt) === true, 'verschoben');
const koepfe = blatt.spalten.map(s => s[0]);
pruefe(JSON.stringify(koepfe) === JSON.stringify(gs.SPALTEN_PUNKTE.concat(['Eigene'])), 'neue Reihenfolge, eigene Spalte hinten: ' + koepfe);
pruefe(blatt.spalten.every(s => s[1] === 'p001:' + s[0]), 'Inhalte bei ihrem Kopf geblieben');
pruefe(gs.ordneSpalten_(blatt) === false, 'zweiter Lauf ändert nichts');
pruefe(gs.punkteZeile_({ id: 'p1', Notiz: 'x' }).length === gs.SPALTEN_PUNKTE.length, 'punkteZeile_ volle Breite');

// Leistungen 50 / 75 / ab 100
const gleich = (a, b, t) => pruefe(JSON.stringify(a) === JSON.stringify(b), t + ': ' + JSON.stringify(a));
gleich([11, 43, 50, 75, 82, 100, 400].map(gs.leistungsKlasse_), [null, 50, 50, 75, 75, 100, 100], 'Klassen');
gleich(gs.leistungenAus_(['ja', '', 'x'], 300), [50, 100], 'aus den Spalten');
gleich(gs.leistungenAus_(['nein', '', ''], 75), [75], 'leer oder nein → aus kW');
gleich(gs.leistungenAus_(['', '', ''], null), [], 'nichts bekannt');
gleich(gs.leistungsZeile_('p011', ['', '', ''], null), { kw: 150, zellen: ['ja', 'ja', 'ja'] }, 'gemischt laut TomTom');
gleich(gs.leistungsZeile_('p009', ['', '', ''], 315), { kw: 50, zellen: ['ja', '', ''] }, 'TomTom vor eigener Angabe');
gleich(gs.leistungsZeile_('p066', ['', '', ''], 150), { kw: 150, zellen: ['', '', 'ja'] }, 'ohne TomTom aus kW');
gleich(gs.leistungsZeile_('p011', ['ja', '', ''], 50), null, 'schon eingetragen bleibt');
pruefe(Object.keys(gs.TOMTOM_KW).length === 85, '85 Stationen');

// Ganzer Ablauf auf einem nachgebauten Blatt (Raster, Zeile 1 = Köpfe)
{
  let raster = [['id', 'Maps-Link', 'Name', 'Straße', 'Notiz', 'kW', 'Anzahl'], ['p011', 'l', 'Appenweier', '', 'McDo', '', 4], ['p009', 'l', 'Porsche', '', '', 315, 2]];
  let kopien = 0, name = '';
  const breite = () => raster[0].length;
  const b = {
    getLastColumn: breite, getMaxColumns: breite, getLastRow: () => raster.length, getMaxRows: () => raster.length,
    insertColumnsAfter() { raster.forEach(z => z.push('')); },
    getParent: () => mappe,
    copyTo: () => { kopien++; return { setName(n) { name = n; } }; },
    moveColumns(bereich, ziel) { raster.forEach(z => { const [w] = z.splice(bereich.spalte - 1, 1); z.splice(ziel - 1, 0, w); }); },
    getRange: (r, c, nr = 1, nc = 1) => ({ spalte: c,
      getValues: () => raster.slice(r - 1, r - 1 + nr).map(z => z.slice(c - 1, c - 1 + nc)),
      setValue(w) { raster[r - 1][c - 1] = w; return this; }, setFontWeight() { return this; } }),
  };
  mappe = { getSheetByName: () => b };
  SpreadsheetApp.getActiveSpreadsheet = () => mappe;
  SpreadsheetApp.getUi = () => ({ alert() {}, ButtonSet: {} });
  gs.trageLeistungenEin_();
  const zeile = i => Object.fromEntries(raster[0].map((k, j) => [k, raster[i][j]]));
  gleich(raster[0].slice(0, 10), ['id', 'Maps-Link', 'Name', 'Straße', 'Notiz', 'kW', '50 kW', '75 kW', 'ab 100 kW', 'Anzahl'], 'Spalten neben kW');
  gleich([zeile(1)['50 kW'], zeile(1)['ab 100 kW'], zeile(1).kW, zeile(1).Anzahl, zeile(1).Notiz], ['ja', 'ja', 150, 4, 'McDo'], 'gemischte Station');
  gleich([zeile(2)['50 kW'], zeile(2)['ab 100 kW'], zeile(2).kW, zeile(2).Anzahl], ['ja', '', 50, 2], 'Porsche');
  pruefe(kopien === 1 && name.startsWith('Ladepunkte Sicherung'), 'vorher gesichert');
  const vorher = JSON.stringify(raster);
  gs.trageLeistungenEin_();
  pruefe(kopien === 1 && JSON.stringify(raster) === vorher, 'zweites Mal ändert nichts');
}

console.log(fehler === 0 ? 'Spalten: alle Prüfungen bestanden' : fehler + ' Fehler');
process.exit(fehler ? 1 : 0);
