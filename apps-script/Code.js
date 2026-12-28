/**
 * Ladeplanung Cupra Born — Apps Script, an das Sheet „Ladestationen" gebunden.
 *
 * Version 0.29.0 — Spalten „50 kW“, „75 kW“, „ab 100 kW“ (ja = gibt es dort) neben „kW“ (Christof 28.12.2026: nach Leistung
 *                  aufteilen). Wartung → „Leistungen eintragen“ füllt sie einmal aus TomTom (Stand 27.12.2026), mit Sicherung des
 *                  Blatts; routes.json je Punkt „leistungen“: [50, 75, 100]. Leere Spalten → aus „kW“ abgeleitet.
 * Version 0.28.0 — Gemerkte Ergebnisse (UMWEG_…, EINGABE_…) stehen im Blatt „Zwischenspeicher" statt in den
 *                  Skripteigenschaften (über 50 Einträge ließen sich dort nicht mehr bearbeiten, 26.12.2026). Vorhandene
 *                  Werte ziehen beim ersten Zugriff um. Schlüssel bleiben in den Skripteigenschaften.
 * Version 0.27.2 — Umwege: Fahrtrichtung 360° als 0° (ORS lehnte 360 mit HTTP 500 ab, p030 hin).
 * Version 0.27.1 — Umwege schneller: 1,1 s Pause je Abfrage (Abfrage selbst ≈ 0,5 s → unter 40/min), 4,5 min je Lauf
 *                  (erster echter Lauf 24.10.2026: 66 von 219 in einem Lauf).
 * Version 0.27.0 — Richtung je Strecke: Die Richtung im Sheet gilt für die Strecke ab Morges; fährt eine andere Strecke an der
 *                  Station entgegengesetzt (Neuenrade – Ingolstadt), bekommt die Zuordnung „richtung" getauscht (vorher
 *                  erschienen Freudenberg, Ehringshausen, Siegen dort auf der falschen Fahrbahn). Umweg: an gekürzten
 *                  Streckenenden keine Fahrtrichtung vorgeben (Schleife in der Stadt, Tesla Savona 31 min); unter 5 km vor
 *                  Start oder Ziel kein Umweg (man ist dort ohnehin).
 * Version 0.26.0 — Umwege je Station und Fahrtrichtung (Christof 24.10.2026: „schnell entscheiden, zu welcher Ladestation ich
 *                  fahre"): ORS A → B gegen A → Station → B, A/B 30 km vor/nach der Station, Weg frei gewählt (Parallel-
 *                  Autobahn A 5/A 67 zählt so als sinnvolle Route). Gemerkt (seit 0.28.0 im Blatt „Zwischenspeicher"), in routes.json je
 *                  Zuordnung „umweg": { hin: [min, km], rueck: [min, km] }. Wartung → „Umwege berechnen".
 * Version 0.25.0 — Seite „Meine Fahrten" (?seite=fahrten, Christof 22.10.2026: „schnell sehen, wie lange so eine Fahrt dauert –
 *                  Fahren + Laden + Pause + Stau"): je Ziel Ø Unterwegs mit Anteilen, darunter die einzelnen Fahrten (aufklappbar).
 * Version 0.24.0 — Nach der ersten Fahrt mit „Fahrt live" (Christof 22.10.2026): je Messwert Gegenwind und Regen (Open-Meteo,
 *                  Spalten „Gegenwind km/h", „Regen mm/h") – für später, ob Wind die Abweichungen erklärt. Fahrtenbuch: dieselbe
 *                  Fahrt = Zeiten überschneiden sich (vorher Start ± 10 min; die zu spät gestartete Uhr ergab zwei Zeilen),
 *                  GPX ersetzt eine Zeile aus der App, nicht umgekehrt; ohne Stau-Angabe bleibt das Feld leer. Start/Ende mit
 *                  Uhrzeit; „Grund" beim Aussortieren nennt Quelle und Zeit statt Zeilennummern (die sich danach verschieben).
 * Version 0.23.0 — Fahrtenbuch: Blatt „Reisen“ (eine Zeile je ausgewertete Fahrt, Orte per Geocoder, Fahrzeit laut ORS als
 *                  Vergleich, gleiche Fahrt ersetzt). Doppelte Messwerte (Zeit überschneidet sich, Akku ±3 %) wandern vor jeder
 *                  Kalibrierung nach „Fahrten aussortiert“ (GPX vor gemessen vor Rest, sonst die neuere).
 * Version 0.22.1 — Rückmeldung nach dem Kalibrieren: „Ausgleich für wechselndes Tempo" statt „Verbrauchstempo"; Seite Messwerte ohne den Begriff.
 * Version 0.22.0 — Seite „Messwerte" (?seite=messwerte&stuecke=…): mehrere Messstücke speichern, einmal kalibrieren
 *                  (speichereMesswerte). Quelle „GPX" aus „Fahrt auswerten": Verbrauchstempo / Ø-Tempo → modell.tempo.verbrauch,
 *                  Zeilen „gemessen" damit hochgerechnet. Temperatur älterer Fahrten aus dem Open-Meteo-Archiv.
 * Version 0.21.1 — Ladepreise: Preisseiten einzeln abrufen (ein Verbindungsfehler brach sonst die ganze Suche ab).
 * Version 0.21.0 — Ladepreise: Suche über die eingebaute Google-Suche des Modells (OpenRouter engine native, Rückfall
 *                  Standardsuche), dazu der Text der offiziellen Preisseite, soweit abrufbar; bei „unsicher" ein Grund.
 *                  Speichern setzt den Stand auch ohne Änderung auf heute (= zuletzt geprüft).
 * Version 0.20.0 — „Hinzufügen" lässt sich per Adresse vorbelegen (Name, Betreiber, kW, Anzahl, Link) – für „Übernehmen"
 *                  aus den Bundesdaten in der App; Maps-Links mit „query=lat,lon" werden erkannt.
 * Version 0.19.4 — Texte: „Fahrt beenden" statt „Angekommen" (App v0.22.0).
 * Version 0.19.3 — Formularseiten auf dem Handy hochskaliert, wenn sie in Desktop-Breite erscheinen (Text war zu klein).
 * Version 0.19.2 — Kalibrierformular zeigt, wenn die km vom Kilometerzähler stammen (App v0.21.0).
 * Version 0.19.1 — Kalibrierformular übernimmt „Akku bei Ankunft“ vom OBD-Adapter (App v0.20.0).
 * Version 0.19.0 — Reisetempo kommt aus der Route (Fahrzeit des Routendienstes); sobald echte Fahrten mit
 *                  Bordcomputer-Tempo vorliegen, wird daraus ein Faktor je Route gelernt (modell.json: tempo).
 * Version 0.18.2 — Vergleichsformular: Fahrzeit-Feld mit normaler Tastatur („:“ war nicht eingebbar).
 * Version 0.18.1 — Preise: Tesla nur Fremdfahrzeug ohne Mitgliedschaft, AMAG inkl. Porsche Zentren (Feld „auch").
 * Version 0.18.0 — Routen-Link: ganze Adresse geokodieren (vorher nur die Straße → falscher Ort), Name und id aus den
 *                  Orten („Neuenrade – Ingolstadt"); falsche Route nach Wien entfernt. Ladepreise: preise.json,
 *                  Seite „Preise" (?seite=preise) mit Aktualisieren über OpenRouter (Websuche) und Bestätigen.
 * Version 0.17.1 — Brig nicht mehr fest eingetragen (kommt per Link, sonst doppelt).
 * Version 0.17.0 — Routen per geteiltem Google-Maps-Link: Spalte „Maps-Link" im Blatt Routen, Feld in der Wartung;
 *                  Start/Via/Ziel, Name und id füllt das Script (Stufe 2 teilweise).
 * Version 0.16.3 — Route Morges – Brig (A9 durchs Wallis); „Routen berechnen" meldet Zeilen ohne id, Start oder Ziel.
 * Version 0.16.2 — Straßennamen ohne Leerzeichen („A 96" → „A96"), in „Straße" auch „/" als Trenner.
 * Version 0.16.1 — Spalten im Blatt Ladepunkte nach Handarbeit geordnet (id, Link, Name, Straße, Notiz, kW, Anzahl,
 *                  Richtung, Favorit, dann Betreiber, Adresse, Lat, Lon, Status); ordnet sich beim Veröffentlichen selbst.
 *                  Blatt „Gelöscht" nach Spaltennamen befüllt.
 * Version 0.16.0 — Ingolstadt als zwei Routen (über München / über Augsburg); Spalte „Straße" je Ladepunkt (von Hand,
 *                  Vorrang im Titel; mehrere mit Komma → die, auf der die Route fährt); Linienformat 4 mit höchstem Punkt;
 *                  Export 1.2 mit Fahrzeit; „Routen berechnen" übernimmt vorher die Routen-Vorgaben.
 * Version 0.15.1 — Test: Veröffentlichen vom Handy (keine inhaltliche Änderung).
 * Version 0.15.0 — Maps-Links im neueren Teilen-Format ohne Koordinaten: Adresse aus dem Link wird geokodiert
 *                  (mindestens straßengenau), Status „Koordinaten aus Adresse".
 * Version 0.14.1 — Fahrzeit bei Vergleichswerten Pflicht, ohne Fahrzeit zählen sie nicht; veralteter Status „keiner Route
 *                  zugeordnet (> 2 km)" wird entfernt; Betreiber EWE Go, leerer Betreiber im Export aus dem Namen.
 *                  Robuste Kalibrierung: Ausreißer (> 35 % neben dem Median) nicht verwenden, erst Gesamtfaktor, dann
 *                  vorsichtige Einzelfaktoren, Heizung nur bei ≥ 10 °C Temperaturspanne; Spalte „Kalibrierung" je Zeile.
 * Version 0.14.0 — Vergleichswerte aus ABRP / My CUPRA (Formular „Vergleich"), Spalte „Quelle", Gewichte und Abweichung je Quelle;
 *                  Fahrten-Blatt wird vor dem Schreiben auf genug Spalten erweitert.
 * Version 0.13.0 — Verbrauchsmodell: Fahrten speichern (Formular „Kalibrieren"), Temperatur von Open-Meteo, Kalibrierung, modell.json.
 * Version 0.12.1 — Export enthält den Maps-Link je Punkt.
 * Version 0.12.0 — Löschen (ins Blatt „Gelöscht"), Nähe-Warnung bis 300 m, Seite „Wartung & Status".
 * Version 0.11.0 — Web-App-Formular zum Bearbeiten und Hinzufügen von Ladepunkten (nur eigenes Google-Konto).
 * Version 0.10.0 — Höhenprofil über 2 km geglättet (gleitender Median) vor dem 10-m-Filter; Straßennamen gekürzt.
 * Version 0.9.1 — Zuordnungskorridor 10 km.
 * Version 0.9.0 — Zuordnung bis 5 km mit Querabstand, Straße und Raststätten-Kennung; Höhenfilter 10 m.
 * Version 0.8.0 — Savona als zwei Varianten (Simplon, Gr. St. Bernhard), Mont Blanc gestrichen; routenVorgabenUebernehmen().
 * Version 0.7.0 — Alle Schritte auch direkt im Editor ausführbar (schritt1_… bis schritt5_…).
 * Version 0.6.0 — bereinigePunkte(): Porsche Destination entfernen, Dubletten zusammenführen.
 * Version 0.5.0 — Etappe 6: exportJson() mit Zuordnung und GitHub-Upload.
 * Version 0.4.0 — Etappe 4/5: berechneRouten() mit Kumulierung, Ausdünnung, Rundung.
 * Version 0.3.0 — Etappe 3: aufloeseLinks().
 * Version 0.2.0 — Etappe 2: setup() und Menü.
 *
 * Grundlage: Umsetzungsbrief v5.0, Stufe 1.
 */

const VERSION = '0.29.0';

// Das Sheet „Ladestationen". In der Web-App gibt es kein aktives Sheet, daher Rückfall auf die ID.
const SHEET_ID = '1t7mFq1DEODDg_8TQ3rWCGfjkNyJXm0jL5kZSI2AWeaE';

function tabelle_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SHEET_ID);
}

const BLATT_PUNKTE = 'Ladepunkte';
const BLATT_ROUTEN = 'Routen';
const BLATT_SICHERUNG = 'Alt-Import (Sicherung)';
const BLATT_GELOESCHT = 'Gelöscht'; // gelöschte Stationen werden hierher verschoben, nicht endgültig entfernt

// Beim Hinzufügen: ≤ 25 m gilt als dieselbe Station, bis 300 m wird nachgefragt (z. B. Raststätten-Gegenseite).
const NAEHE_WARNUNG_M = 300;

// Sammelt Meldungen, während die Wartungsseite Schritte ausführt (sonst null).
let MELDUNGS_PUFFER = null;

// Reihenfolge im Blatt (Christof, 18.09.2026): was er von Hand pflegt vorne, was das Script füllt hinten.
// Das Script liest und schreibt nach Spaltennamen; ordneSpalten_() bringt ein älteres Blatt in diese Reihenfolge.
const SPALTEN_PUNKTE = ['id', 'Maps-Link', 'Name', 'Straße', 'Notiz', 'kW', '50 kW', '75 kW', 'ab 100 kW',
  'Anzahl', 'Richtung', 'Favorit',
  'Betreiber', 'Adresse', 'Lat', 'Lon', 'Status'];

/** Zeile in der Reihenfolge von SPALTEN_PUNKTE aus einem Objekt { Spaltenname: Wert }. */
function punkteZeile_(werte) {
  return SPALTEN_PUNKTE.map(function (k) { return werte[k] === undefined ? '' : werte[k]; });
}
const SPALTEN_ROUTEN = ['id', 'Name', 'Start', 'Via', 'Ziel', 'Länge km', 'Fahrzeit', 'Stand', 'Maps-Link'];

const RICHTUNGEN = ['hin', 'rueck', 'beide'];

// Start aller Stammstrecken: Koordinate aus Christofs geteiltem Routenlink (Brief, Stufe 2).
const START_MORGES = '46.5043239,6.4912739';

// Via-Punkte, geprüft am 15.09.2026 gegen das Straßennetz (OSRM nearest/route):
// Simplon aus Christofs Maps-Link, 8 m neben der Simplonstrasse.
const VIA_SIMPLON = '46.245838,8.02474';
// Mitten im Straßentunnel Grosser St. Bernhard, weit genug von der Passstraße entfernt,
// damit der Router weder den Pass noch den Mont-Blanc-Tunnel wählt.
const VIA_GR_ST_BERNHARD = '45.85658,7.16605';
const ZIEL_SAVONA = '44.3090500,8.4771500';
// Ingolstadt über Augsburg (Christof, 18.09.2026), geprüft am 18.09.2026 mit OSRM (0 m neben der Straße):
// B 17 bei Hurlach (erzwingt Landsberg → Augsburg) und B 300 bei Aichach (A 8 bei Friedberg-Derching, dann B 300).
const VIA_B17 = '48.13813,10.83188';
const VIA_B300 = '48.52578,11.23978';
const ZIEL_INGOLSTADT = '48.7650800,11.4237200';

// Zeilen für das Blatt „Routen": id, Name, Start, Via, Ziel.
// Zwei Savona- und zwei Ingolstadt-Varianten auf Christofs Wunsch (15. und 18.09.2026) — bewusste Abweichung vom Brief
// („eine Route pro Strecke"); die Mont-Blanc-Route ist gestrichen.
const STAMMSTRECKEN = [
  ['neuenrade', 'Morges – Neuenrade', START_MORGES, '', '51.2847342,7.7950369'],
  // Ohne Via wählt OpenRouteService den Weg über München (A 96 – A 99 – A 9); die id bleibt für bestehende Fahrten.
  ['ingolstadt', 'Morges – Ingolstadt (München)', START_MORGES, '', ZIEL_INGOLSTADT],
  ['ingolstadt_augsburg', 'Morges – Ingolstadt (Augsburg)', START_MORGES, VIA_B17 + ';' + VIA_B300, ZIEL_INGOLSTADT],
  ['savona_simplon', 'Morges – Savona (Simplon)', START_MORGES, VIA_SIMPLON, ZIEL_SAVONA],
  ['savona_bernhard', 'Morges – Savona (Gr. St. Bernhard)', START_MORGES, VIA_GR_ST_BERNHARD, ZIEL_SAVONA],
  // Weitere Routen legt Christof seit v0.17.0 per Google-Maps-Link an (Wartung → „Route hinzufügen").
];
// savona: Mont-Blanc-Variante; markomannenstrasse_2a: am 19.09.2026 falsch aus einem Link erzeugt (Wuppertal → Wien)
const ROUTEN_ENTFERNT = ['savona', 'markomannenstrasse_2a'];

// ---------------------------------------------------------------------------
// Menü
// ---------------------------------------------------------------------------

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Ladeplanung')
    .addItem('Links auflösen', 'aufloeseLinks')
    .addItem('Routen berechnen (geänderte)', 'berechneRouten')
    .addItem('Routen neu berechnen (alle)', 'berechneRoutenNeu')
    .addItem('Export nach GitHub', 'exportJson')
    .addSeparator()
    .addItem('Punkte bereinigen (Dubletten, Entfernte)', 'bereinigePunkte')
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Zugänge')
      .addItem('ORS-Schlüssel hinterlegen', 'orsSchluesselHinterlegen')
      .addItem('GitHub-Token hinterlegen', 'githubTokenHinterlegen'))
    .addItem('Setup (Blätter anlegen)', 'setup')
    .addToUi();
}

// ---------------------------------------------------------------------------
// Direkt im Apps-Script-Editor ausführbar: Funktion oben in der Liste wählen, „Ausführen".
// Die Ergebnisse stehen dann im Ausführungsprotokoll unten statt in einem Dialog.
// ---------------------------------------------------------------------------

function schritt0_RoutenVorgabenUebernehmen() { routenVorgabenUebernehmen(); }
function schritt1_PunkteBereinigenVorschau() { bereinigeIntern_('vorschau'); }
function schritt2_PunkteBereinigen() { bereinigeIntern_('ausfuehren'); }
function schritt3_LinksAufloesen() { aufloeseLinks(); }
function schritt4_RoutenBerechnen() { berechneRouten(); }
function schritt5_Export() { exportJson(); }

/**
 * Meldungen: im Sheet als Dialog, im Editor nur im Ausführungsprotokoll.
 * SpreadsheetApp.getUi() wirft außerhalb des Sheets einen Fehler — daher dieser Umweg.
 */
function meldungsUi_() {
  let echt = null;
  try { echt = SpreadsheetApp.getUi(); } catch (e) { echt = null; }
  return {
    imSheet: echt !== null,
    ButtonSet: echt ? echt.ButtonSet : { OK: 'OK', YES_NO: 'YES_NO' },
    Button: echt ? echt.Button : { YES: 'YES' },
    alert: function (titel, text, knoepfe) {
      console.log(titel + (text ? '\n' + text : ''));
      if (MELDUNGS_PUFFER) MELDUNGS_PUFFER.push(titel + (text ? '\n' + text : ''));
      return echt ? echt.alert(titel, text, knoepfe) : null;
    },
  };
}

// ---------------------------------------------------------------------------
// Web-App: Formular zum Bearbeiten und Hinzufügen (Christof, 15.09.2026).
// Nur mit dem eigenen Google-Konto nutzbar (appsscript.json: webapp.access = MYSELF),
// daher steht kein Kennwort in der öffentlichen App. Aufruf: …/exec?id=p023 oder …/exec?neu=1
// ---------------------------------------------------------------------------

const APP_URL = 'https://obitusde.github.io/ladeplanung/';
const FORMULAR_FELDER = ['Name', 'Betreiber', 'kW', 'Anzahl', 'Richtung', 'Favorit', 'Notiz', 'Straße'];

function doGet(e) {
  const p = (e && e.parameter) || {};
  const modell = { appUrl: APP_URL, formularUrl: ScriptApp.getService().getUrl(), version: VERSION };
  if (p.seite === 'vergleich') {
    const routesText = githubLies_('routes.json');
    if (!routesText) return einfacheSeite_('routes.json nicht gefunden — bitte zuerst in der Wartung veröffentlichen.');
    modell.routen = vergleichsRouten_(JSON.parse(routesText));
    modell.vorwahl = { route: String(p.route || ''), richtung: p.richtung === 'rueck' ? 'rueck' : 'hin', nach: String(p.nach || '') };
    const seite = HtmlService.createTemplateFromFile('Vergleich');
    seite.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
    return seite.evaluate()
      .setTitle('Ladeplanung – Vergleichswert eintragen')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (p.seite === 'messwerte') {
    let stuecke = null;
    try { stuecke = JSON.parse(p.stuecke || '[]'); } catch (e) { stuecke = null; }
    let reise = null;
    try { reise = p.reise ? JSON.parse(p.reise) : null; } catch (e) { reise = null; }
    if (!Array.isArray(stuecke) || (!stuecke.length && !reise)) return einfacheSeite_('Keine Messwerte übergeben – bitte in der App „Messwerte senden" oder „Fahrt auswerten" nutzen.');
    modell.stuecke = stuecke.slice(0, MESSWERTE_MAX);
    modell.reise = reise && typeof reise === 'object' ? reise : null;
    const seite = HtmlService.createTemplateFromFile('Messwerte');
    seite.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
    return seite.evaluate()
      .setTitle('Ladeplanung – Messwerte speichern')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (p.seite === 'kalibrieren') {
    let fahrt = null;
    try { fahrt = JSON.parse(p.fahrt || ''); } catch (e) { fahrt = null; }
    if (!fahrt || typeof fahrt !== 'object') return einfacheSeite_('Keine Fahrtdaten übergeben – bitte in der App „Fahrt beenden" tippen.');
    modell.fahrt = fahrt;
    const seite = HtmlService.createTemplateFromFile('Kalibrieren');
    seite.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
    return seite.evaluate()
      .setTitle('Ladeplanung – Fahrt kalibrieren')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (p.seite === 'preise') {
    const text = githubLies_(PREISE_DATEI);
    modell.preise = text ? JSON.parse(text) : { anbieter: [] };
    modell.schluessel = !!PropertiesService.getScriptProperties().getProperty('OPENROUTER_API_KEY');
    const seite = HtmlService.createTemplateFromFile('Preise');
    seite.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
    return seite.evaluate()
      .setTitle('Ladeplanung – Ladepreise')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (p.seite === 'fahrten') {
    modell.gruppen = reisenGruppen_(reisenLesen_());
    const seite = HtmlService.createTemplateFromFile('Fahrten');
    seite.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
    return seite.evaluate()
      .setTitle('Ladeplanung – Meine Fahrten')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (p.seite === 'wartung') {
    modell.status = wartungStatus_();
    modell.fokus = p.fokus === 'route' ? 'route' : ''; // aus dem App-Menü „Route hinzufügen"
    const seite = HtmlService.createTemplateFromFile('Wartung');
    seite.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
    return seite.evaluate()
      .setTitle('Ladeplanung – Wartung & Status')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (p.id) {
    const punkt = /^p\d{1,5}$/.test(p.id) ? liesPunkt_(p.id) : null;
    if (!punkt) return einfacheSeite_('Ladepunkt „' + p.id + '" nicht gefunden.');
    modell.modus = 'bearbeiten';
    modell.punkt = punkt;
  } else {
    modell.modus = 'neu';
    modell.punkt = vorbelegungNeu_(p);
  }
  const vorlage = HtmlService.createTemplateFromFile('Formular');
  vorlage.modellJson = JSON.stringify(modell).replace(/</g, '\\u003c');
  return vorlage.evaluate()
    .setTitle(modell.modus === 'neu' ? 'Ladepunkt hinzufügen' : 'Ladepunkt bearbeiten')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function einfacheSeite_(text) {
  const sicher = String(text).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  return HtmlService.createHtmlOutput('<p style="font:18px system-ui;padding:16px">' + sicher +
    '</p><p style="font:18px system-ui;padding:0 16px"><a href="' + APP_URL + '" target="_top">Zurück zur App</a></p>')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Wird vom Formular aufgerufen (google.script.run): ändert nur die Formularfelder, danach Export. */
function speicherePunkt(daten) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    const fehler = pruefeFormular_(daten, false);
    if (fehler) return { ok: false, fehler: fehler };
    const t = punkteBlattMitIndex_();
    const zeile = findeZeile_(t.blatt, t.sp, daten.id);
    if (!zeile) return { ok: false, fehler: 'Ladepunkt ' + daten.id + ' nicht gefunden.' };

    const neu = normalisiereFormular_(daten);
    const alt = t.blatt.getRange(zeile, 1, 1, t.blatt.getLastColumn()).getValues()[0];
    const geaendert = FORMULAR_FELDER.filter(function (f) { return String(alt[t.sp[f] - 1]) !== String(neu[f]); });
    if (geaendert.length === 0) return { ok: true, meldung: 'Keine Änderungen — nichts gespeichert.' };
    geaendert.forEach(function (f) { t.blatt.getRange(zeile, t.sp[f]).setValue(neu[f]); });
    SpreadsheetApp.flush();

    // Name oder Betreiber geleert → wieder aus dem Link ergänzen
    if (neu.Name === '' || neu.Betreiber === '') aufloeseLinks();
    const exp = exportJson();
    return {
      ok: true,
      meldung: 'Gespeichert: ' + geaendert.join(', ') + '.',
      warnung: exp.fehler ? 'Export fehlgeschlagen:\n' + exp.meldungen.join('\n') : '',
      punkt: punktAusExport_(exp.json, daten.id),
    };
  } finally {
    sperre.releaseLock();
  }
}

/** Wird vom Formular aufgerufen: prüft den Link, warnt vor Dubletten, legt die Zeile an, ergänzt und exportiert. */
function legePunktAn(daten) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    const fehler = pruefeFormular_(daten, true);
    if (fehler) return { ok: false, fehler: fehler };
    const link = String(daten.link).trim();

    let info;
    try {
      info = linkInfo_(link);
    } catch (e) {
      return { ok: false, fehler: 'Link nicht auflösbar: ' + e.message };
    }
    if (info.lat === null) {
      return { ok: false, fehler: 'Im Link stehen weder Koordinaten noch eine genaue Adresse. In Google Maps lange auf die Station drücken (Stecknadel), „Teilen" → „Link kopieren" und diesen Link einfügen.' };
    }

    const t = punkteBlattMitIndex_();
    const werte = t.blatt.getLastRow() >= 2 ? t.blatt.getRange(2, 1, t.blatt.getLastRow() - 1, t.blatt.getLastColumn()).getValues() : [];
    const bestehende = werte.map(function (z) {
      return { id: String(z[t.sp.id - 1]).trim(), name: String(z[t.sp.Name - 1]), lat: z[t.sp.Lat - 1], lon: z[t.sp.Lon - 1] };
    });
    if (!daten.trotzdem) {
      const naechste = naechsteStation_(bestehende, info.lat, info.lon);
      if (naechste && naechste.abstand_m <= DUBLETTE_MAX_M) return { ok: false, dublette: naechste };
      if (naechste && naechste.abstand_m <= NAEHE_WARNUNG_M) return { ok: false, naehe: naechste };
    }

    // ids gelöschter Stationen werden nicht neu vergeben
    const id = naechsteId_(bestehende.map(function (b) { return b.id; }).concat(geloeschteIds_()));
    const neu = normalisiereFormular_(daten);
    const zeile = new Array(t.blatt.getLastColumn()).fill('');
    zeile[t.sp.id - 1] = id;
    zeile[t.sp['Maps-Link'] - 1] = link;
    zeile[t.sp.Lat - 1] = runde_(info.lat, 6);
    zeile[t.sp.Lon - 1] = runde_(info.lon, 6);
    FORMULAR_FELDER.forEach(function (f) { zeile[t.sp[f] - 1] = neu[f]; });
    if (info.ausAdresse) zeile[t.sp.Status - 1] = STATUS_AUS_ADRESSE;
    t.blatt.appendRow(zeile);
    SpreadsheetApp.flush();

    aufloeseLinks(); // ergänzt nur leere Felder: Name mit Ort, Adresse, Betreiber
    const exp = exportJson();
    const punkt = punktAusExport_(exp.json, id);
    return {
      ok: true,
      meldung: 'Angelegt als ' + id + (punkt && punkt.name ? ': ' + punkt.name : '') + '.' +
        (info.ausAdresse ? '\nDer Link enthielt keine Koordinaten – sie wurden aus der Adresse ermittelt. Lage bei Bedarf in Google Maps prüfen.' : ''),
      warnung: exp.fehler ? 'Export fehlgeschlagen:\n' + exp.meldungen.join('\n') : '',
      punkt: punkt,
    };
  } finally {
    sperre.releaseLock();
  }
}

/** Wird vom Formular aufgerufen: verschiebt die Zeile ins Blatt „Gelöscht" (zurückholbar) und veröffentlicht. */
function loeschePunkt(id) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    if (!/^p\d{1,5}$/.test(String(id))) return { ok: false, fehler: 'Ungültige id.' };
    const t = punkteBlattMitIndex_();
    const zeile = findeZeile_(t.blatt, t.sp, id);
    if (!zeile) return { ok: false, fehler: 'Ladepunkt ' + id + ' nicht gefunden — vielleicht schon gelöscht?' };

    const ss = tabelle_();
    const koepfe = t.blatt.getRange(1, 1, 1, t.blatt.getLastColumn()).getValues()[0];
    let archiv = ss.getSheetByName(BLATT_GELOESCHT);
    if (!archiv) {
      archiv = ss.insertSheet(BLATT_GELOESCHT, ss.getSheets().length);
      archiv.getRange(1, 1, 1, koepfe.length + 1).setValues([koepfe.concat(['gelöscht am'])]).setFontWeight('bold');
      archiv.setFrozenRows(1);
    }
    const werte = t.blatt.getRange(zeile, 1, 1, koepfe.length).getValues()[0];
    // nach Spaltennamen, weil sich die Reihenfolge im Blatt Ladepunkte ändern kann; fehlende Köpfe hinten anhängen
    let archivKoepfe = archiv.getRange(1, 1, 1, archiv.getLastColumn()).getValues()[0];
    koepfe.forEach(function (k) {
      if (k === '' || archivKoepfe.indexOf(k) !== -1) return;
      archiv.getRange(1, archivKoepfe.length + 1).setValue(k).setFontWeight('bold');
      archivKoepfe = archivKoepfe.concat([k]);
    });
    archiv.appendRow(archivKoepfe.map(function (k) {
      if (k === 'gelöscht am') return new Date();
      const i = koepfe.indexOf(k);
      return i === -1 ? '' : werte[i];
    }));
    t.blatt.deleteRow(zeile);
    SpreadsheetApp.flush();

    const exp = exportJson();
    return {
      ok: true,
      meldung: 'Gelöscht: ' + id + ' ' + werte[t.sp.Name - 1] + '.\nDie Zeile liegt im Blatt „' + BLATT_GELOESCHT + '" und kann von dort zurückkopiert werden.',
      warnung: exp.fehler ? 'Veröffentlichen fehlgeschlagen:\n' + exp.meldungen.join('\n') : '',
    };
  } finally {
    sperre.releaseLock();
  }
}

/**
 * Wartungsseite: führt eine Aktion samt Folgeschritten aus, damit nichts in der falschen
 * Reihenfolge angestoßen wird (z. B. Routen berechnen → veröffentlichen).
 */
function wartungAusfuehren(aktion, wert) {
  const ablaeufe = {
    route_link: [function () { legeRouteAusLinkAn_(wert); }, berechneRouten, exportJson],
    export: [exportJson],
    leistungen: [trageLeistungenEin_, exportJson],
    umwege: [function () { exportJson({ umwegeRechnen: true }); }],
    links: [aufloeseLinks, exportJson],
    routen: [routenVorgabenUebernehmen, berechneRouten, exportJson],
    routen_neu: [routenVorgabenUebernehmen, berechneRoutenNeu, exportJson],
    bereinigen_vorschau: [function () { bereinigeIntern_('vorschau'); }],
    bereinigen: [function () { bereinigeIntern_('ausfuehren'); }, exportJson],
    kalibrieren: [function () {
      const erg = kalibriereUndVeroeffentliche_();
      meldungsUi_().alert('Verbrauchsmodell v' + VERSION, erg.text + (erg.fehler ? '\n' + erg.fehler : ''));
    }],
  };
  const schritte = ablaeufe[aktion];
  if (!schritte) return { ok: false, text: 'Unbekannte Aktion: ' + aktion };

  const sperre = LockService.getScriptLock();
  if (!sperre.tryLock(30000)) return { ok: false, text: 'Gerade läuft schon eine andere Änderung — bitte in einer Minute noch einmal.' };
  MELDUNGS_PUFFER = [];
  try {
    schritte.forEach(function (schritt) { schritt(); });
    return { ok: true, text: MELDUNGS_PUFFER.join('\n\n') || 'Fertig.', status: wartungStatus_() };
  } catch (e) {
    return { ok: false, text: MELDUNGS_PUFFER.concat(['Fehler: ' + e.message]).join('\n\n'), status: wartungStatus_() };
  } finally {
    MELDUNGS_PUFFER = null;
    sperre.releaseLock();
  }
}

/** Zustand für die Wartungsseite: Stationen, Routen (aktuell oder neu zu berechnen), letzte Veröffentlichung. */
function wartungStatus_() {
  const ss = tabelle_();
  const speicher = speicherOeffnen_();
  const status = { punkte: 0, ohneKoordinaten: 0, nichtAufloesbar: 0, ohneRoute: [], routen: [], letzterExport: '' };

  const punkte = ss.getSheetByName(BLATT_PUNKTE);
  if (punkte && punkte.getLastRow() >= 2) {
    const sp = spaltenIndex_(punkte);
    punkte.getRange(2, 1, punkte.getLastRow() - 1, punkte.getLastColumn()).getValues().forEach(function (z) {
      const id = String(z[sp.id - 1]).trim();
      if (!id) return;
      status.punkte++;
      const st = String(z[sp.Status - 1]);
      if (z[sp.Lat - 1] === '' && String(z[sp['Maps-Link'] - 1]).trim() !== '') status.ohneKoordinaten++;
      if (st.indexOf(STATUS_FEHLER_PRAEFIX) === 0) status.nichtAufloesbar++;
      if (istOhneRouteStatus_(st)) status.ohneRoute.push(id + ' ' + z[sp.Name - 1]);
    });
  }

  const routen = ss.getSheetByName(BLATT_ROUTEN);
  if (routen && routen.getLastRow() >= 2) {
    const sp = spaltenIndex_(routen);
    routen.getRange(2, 1, routen.getLastRow() - 1, routen.getLastColumn()).getValues().forEach(function (z) {
      const f = function (name) { return String(z[sp[name] - 1]).trim(); };
      const id = f('id');
      if (!id) return;
      const standRoh = z[sp.Stand - 1];
      const stand = standRoh instanceof Date ? Utilities.formatDate(standRoh, 'Europe/Zurich', 'dd.MM.yyyy HH:mm') : String(standRoh);
      const eingabe = [f('Start'), f('Via'), f('Ziel')].join('|');
      const aktuell = stand !== '' && stand.indexOf('Fehler') !== 0 && speicher.werte['EINGABE_' + id] === eingabe + '#f' + LINIEN_FORMAT;
      status.routen.push({ id: id, name: f('Name'), laenge: f('Länge km'), stand: stand, aktuell: aktuell });
    });
  }

  try {
    const text = githubLies_('routes.json');
    if (text) {
      const json = JSON.parse(text);
      status.letzterExport = json.erzeugt || '';
      const aufgaben = umwegAufgaben_(json);
      status.umwege = { alle: aufgaben.length, fertig: umwegAnhaengen_(json, aufgaben, speicher.werte).fertig };
    }
  } catch (e) {
    status.letzterExport = '';
  }

  const fahrtenBlatt = ss.getSheetByName(BLATT_FAHRTEN);
  status.modell = { gespeichert: fahrtenBlatt ? Math.max(0, fahrtenBlatt.getLastRow() - 1) : 0, kalibrierung: null };
  try {
    const text = githubLies_('modell.json');
    if (text) status.modell.kalibrierung = JSON.parse(text).kalibrierung || null;
  } catch (e) {
    status.modell.kalibrierung = null;
  }
  return status;
}

// ---------------------------------------------------------------------------
// Verbrauchsmodell (Christof, 15.09.2026). Die App errechnet den Akkubedarf je Strecke.
// Optional: „Akku jetzt" / „Fahrt beenden" in der App → Formular → Zeile im Blatt „Fahrten" →
// Kalibrierung über alle gespeicherten Fahrten → modell.json im Repo.
// Physikalischer Kern identisch zu energieAnteile() in index.html (geprüft in tests/test-modell.js).
// Startwerte abgeglichen mit EV Database, Born 58 kWh bei 110 km/h:
// 18,1 kWh/100 km bei 23 °C ohne Klima, 23,2 kWh/100 km bei −10 °C mit Heizung.
// ---------------------------------------------------------------------------

const BLATT_FAHRTEN = 'Fahrten';
const BLATT_AUSSORTIERT = 'Fahrten aussortiert';   // doppelte Messwerte landen hier, nicht im Papierkorb
const BLATT_REISEN = 'Reisen';                     // Fahrtenbuch: eine Zeile je ausgewertete Fahrt (ohne Spur)
const SPALTEN_REISEN = [
  'erfasst', 'Start', 'Ende', 'von', 'nach', 'km', 'Unterwegs h', 'Fahren h', 'Ø km/h Fahren', 'Laden min', 'Ladestopps',
  'geladen kWh', 'Ø kW Laden', 'Laden Details', 'Pausen min', 'Stau min', 'zähfließend min', 'Verbrauch kWh', 'Ø kWh/100 km',
  'Temp Ø', 'Routendienst h', 'Faktor Fahrzeit', 'Datei', 'Notiz',
];
const SPALTEN_FAHRTEN = [
  'erfasst', 'Route', 'Richtung', 'Start', 'Ende', 'Start Lat', 'Start Lon', 'Ende Lat', 'Ende Lon',
  'km', 'hm auf', 'hm ab', 'Dauer h', 'Ø km/h Bordcomputer', 'km/h verwendet', 'Zusatzgewicht kg',
  'Temp Start', 'Temp Ende', 'Temp Ø', 'Akku Start %', 'Akku Ende %', 'Akku erwartet %',
  'Verbrauch kWh', 'Anteil Fahrt kWh', 'Anteil Höhe kWh', 'Anteil Heizung kWh', 'Modell kWh', 'Abweichung %',
  'verwenden', 'Notiz', 'Quelle', 'Kalibrierung', 'Gegenwind km/h', 'Regen mm/h',
];
const ZEIT_FORMAT = 'dd.MM.yyyy HH:mm';   // Start/Ende mit Uhrzeit (vorher nur das Datum sichtbar)
// Gewicht je Quelle in der Kalibrierung: echte Fahrten zählen voll, Schätzungen anderer Apps nur wenig.
const QUELLEN_VERGLEICH = ['ABRP', 'My CUPRA'];
const MIN_FAHRTEN_EINZELFAKTOREN = 5;
const TEMPERATUR_ERSATZ_C = 15;

const MODELL_STANDARD = {
  version: 1,
  fahrzeug: { name: 'Cupra Born 58 kWh', kapazitaet_kwh: 58, masse_kg: 1811, fahrer_kg: 80 },
  physik: { cda: 0.63, crr: 0.008, eta: 0.78, rekuperation: 0.6, hilfsleistung_kw: 0.3, heiz_kw_pro_grad: 0.14, heiz_schwelle_c: 18 },
  korrektur: { gesamt: 1, fahrt: 1, hoehe: 1, heizung: 1 },
};

/** Energieanteile in kWh (unkorrigiert): Fahrwiderstand, Höhe (bergauf minus Rückgewinnung), Heizung/Nebenverbraucher. */
function energieAnteile_(modell, km, hmAuf, hmAb, kmh, temperatur, zusatzKg) {
  const ph = modell.physik;
  const masse = modell.fahrzeug.masse_kg + modell.fahrzeug.fahrer_kg + (Number(zusatzKg) || 0);
  const geschw = Math.max(20, Number(kmh) || 0);
  const v = geschw / 3.6;
  const stunden = km / geschw;
  const luftdichte = 1.293 * 273.15 / (273.15 + temperatur);
  const leistungRad = 0.5 * luftdichte * ph.cda * v * v * v + ph.crr * masse * 9.81 * v;
  return {
    fahrt: leistungRad / ph.eta / 1000 * stunden,
    hoehe: masse * 9.81 * (hmAuf / ph.eta - hmAb * ph.eta * ph.rekuperation) / 3.6e6,
    heiz: (ph.hilfsleistung_kw + Math.max(0, ph.heiz_schwelle_c - temperatur) * ph.heiz_kw_pro_grad) * stunden,
  };
}

/** Korrigierter Energiebedarf in kWh (nie negativ). */
function energieKwh_(modell, a) {
  const k = modell.korrektur;
  return Math.max(0, k.gesamt * (k.fahrt * a.fahrt + k.hoehe * a.hoehe + k.heizung * a.heiz));
}

// Tempo (Christof, 19.09.2026): Grundlage ist der Schnitt der Route aus der Fahrzeit des Routendienstes.
// Echte Fahrten (Quelle „gemessen", Ø km/h Bordcomputer) ergeben einen Faktor darauf — fährt Christof
// schneller als der Router rechnet, steigt er über 1. ABRP-Werte zählen hier nicht, die haben ihr eigenes Tempo.
const TEMPO_FAKTOR_MIN = 0.6, TEMPO_FAKTOR_MAX = 1.4;

// Verbrauchstempo (Christof, 17.10.2026, GPX Ovronnaz → Neuenrade): Wer abwechselnd zügig fährt und im Stau steht,
// braucht mehr als bei gleichmäßigem Ø-Tempo (Luftwiderstand ~ v²). Zeilen der Quelle „GPX" (App „Fahrt auswerten")
// tragen in „km/h verwendet" das energiegleiche Tempo aus dem Verlauf (√ Mittel von v² je 5 km) und in
// „Ø km/h Bordcomputer" das Ø-Tempo beim Fahren. Ihr Verhältnis ist der Verbrauchsfaktor: Zeilen „gemessen"
// (nur Ø-Tempo bekannt) rechnet die Kalibrierung damit hoch, die App ebenso ihr Reisetempo für den Verbrauch.
const QUELLE_GPX = 'GPX';
const VERBRAUCH_FAKTOR_MIN = 1, VERBRAUCH_FAKTOR_MAX = 1.4;
const MESSWERTE_MAX = 20;   // Stücke je Aufruf der Seite „Messwerte" (alles steckt in der Adresse)

/** Verbrauchsfaktor aus GPX-Zeilen { quelle, km, kmh, bordcomputer, verwenden }, km-gewichtet; ohne: 1. */
function verbrauchFaktor_(zeilen) {
  let summe = 0, gewicht = 0, n = 0;
  (zeilen || []).forEach(function (z) {
    if (String(z.quelle || '').trim() !== QUELLE_GPX) return;
    if (String(z.verwenden || '').trim().toLowerCase() === 'nein') return;
    const v = Number(z.kmh), b = Number(z.bordcomputer), km = Number(z.km);
    if (!(v > 20) || !(b > 20) || !(km >= 10)) return;
    summe += v / b * km;
    gewicht += km;
    n++;
  });
  if (!gewicht) return { faktor: 1, fahrten: 0 };
  return { faktor: runde_(Math.max(VERBRAUCH_FAKTOR_MIN, Math.min(VERBRAUCH_FAKTOR_MAX, summe / gewicht)), 3), fahrten: n };
}

const AUSREISSER_ABWEICHUNG = 0.35;  // Verhältnis Wert/Physik mehr als 35 % neben dem Median → nicht verwenden
const MIN_TEMPERATURSPANNE_C = 10;    // darunter lässt sich der Heizungsanteil nicht von den übrigen Anteilen trennen

/**
 * Kalibrierung aus Fahrten [{ w, real, a: [fahrt, hoehe, heiz], temp }] (kWh).
 * 1. Ausreißer (ab 3 Werten): Verhältnis Wert/Physik weicht mehr als 35 % vom Median ab → nicht verwenden.
 * 2. Gesamtfaktor aus den übrigen Werten (gewichtete kleinste Quadrate).
 * 3. Ab MIN_FAHRTEN_EINZELFAKTOREN: Einzelfaktoren relativ zum Gesamtfaktor, per Ridge-Regression Richtung 1.
 *    Die Heizung nur, wenn die Temperaturen mindestens 10 °C auseinanderliegen — sonst ist ihr Anteil nicht bestimmbar.
 *    (15.09.2026: sechs ABRP-Werte bei ~24 °C mit einem Ausreißer trieben ihn in v0.14.0 auf den Anschlag 2,5.)
 * Gibt { korrektur, methode, abweichung, ausreisser: [bool je Fahrt] } zurück.
 */
function kalibriere_(fahrten, kapazitaet) {
  const k = { gesamt: 1, fahrt: 1, hoehe: 1, heizung: 1 };
  const begrenze = function (x, min, max) { return Math.min(max, Math.max(min, x)); };
  const physik = function (f) { return f.a[0] + f.a[1] + f.a[2]; };

  const ausreisser = fahrten.map(function () { return false; });
  if (fahrten.length >= 3) {
    const verhaeltnis = fahrten.map(function (f) { return f.real / Math.max(0.1, physik(f)); });
    const sortiert = verhaeltnis.slice().sort(function (a, b) { return a - b; });
    const mitte = Math.floor(sortiert.length / 2);
    const median = sortiert.length % 2 ? sortiert[mitte] : (sortiert[mitte - 1] + sortiert[mitte]) / 2;
    verhaeltnis.forEach(function (v, i) { ausreisser[i] = Math.abs(v / median - 1) > AUSREISSER_ABWEICHUNG; });
  }
  const gute = fahrten.filter(function (f, i) { return !ausreisser[i]; });
  let methode = 'Physik-Startwerte';

  if (gute.length > 0) {
    let zaehler = 0, nenner = 0;
    gute.forEach(function (f) {
      const m = physik(f);
      zaehler += f.w * f.real * m;
      nenner += f.w * m * m;
    });
    k.gesamt = begrenze(nenner > 0 ? zaehler / nenner : 1, 0.6, 1.6);
    methode = 'Gesamtfaktor aus ' + gute.length + ' Wert(en)';
  }

  if (gute.length >= MIN_FAHRTEN_EINZELFAKTOREN) {
    const temps = gute.map(function (f) { return f.temp; }).filter(function (t) { return typeof t === 'number' && isFinite(t); });
    const spanne = temps.length ? Math.max.apply(null, temps) - Math.min.apply(null, temps) : 0;
    const mitHeizung = spanne >= MIN_TEMPERATURSPANNE_C;
    const idx = mitHeizung ? [0, 1, 2] : [0, 1];
    const A = idx.map(function () { return idx.map(function () { return 0; }); });
    const b = idx.map(function () { return 0; });
    let skala = 0;
    gute.forEach(function (f) {
      const ziel = f.real / k.gesamt - (mitHeizung ? 0 : f.a[2]); // ohne Heizungsfaktor: Anteil fest mit 1
      skala += f.w * physik(f) * physik(f);
      idx.forEach(function (ii, i) {
        b[i] += f.w * f.a[ii] * ziel;
        idx.forEach(function (jj, j) { A[i][j] += f.w * f.a[ii] * f.a[jj]; });
      });
    });
    const lambda = 0.1 * skala / gute.length; // gleich stark für alle Anteile: kleine Anteile bleiben nahe 1
    for (let i = 0; i < idx.length; i++) { A[i][i] += lambda; b[i] += lambda; }
    const c = loeseLGS_(A, b);
    k.fahrt = begrenze(c[0], 0.7, 1.3);
    k.hoehe = begrenze(c[1], 0.5, 1.5);
    if (mitHeizung) k.heizung = begrenze(c[2], 0.5, 2);
    methode = 'Gesamt- und Einzelfaktoren aus ' + gute.length + ' Werten' + (mitHeizung ? '' : ' (Heizung fest, Temperaturen zu ähnlich)');
  }
  if (gute.length < fahrten.length) methode += ', ' + (fahrten.length - gute.length) + ' Ausreißer nicht verwendet';

  let summe = 0, gewichte = 0;
  gute.forEach(function (f) {
    summe += f.w * Math.abs(energieKwh_({ korrektur: k }, { fahrt: f.a[0], hoehe: f.a[1], heiz: f.a[2] }) - f.real);
    gewichte += f.w;
  });
  return { korrektur: k, methode: methode, abweichung: gewichte > 0 ? runde_(summe / gewichte / kapazitaet * 100, 1) : null, ausreisser: ausreisser };
}

/** Gauß-Elimination mit Pivotsuche für ein kleines n×n-System; bei Singularität alle Faktoren 1. */
function loeseLGS_(A, b) {
  const n = b.length;
  const m = A.map(function (z, i) { return z.concat([b[i]]); });
  for (let s = 0; s < n; s++) {
    let p = s;
    for (let r = s + 1; r < n; r++) if (Math.abs(m[r][s]) > Math.abs(m[p][s])) p = r;
    const t = m[s]; m[s] = m[p]; m[p] = t;
    if (Math.abs(m[s][s]) < 1e-12) return b.map(function () { return 1; });
    for (let r = s + 1; r < n; r++) {
      const f = m[r][s] / m[s][s];
      for (let c = s; c <= n; c++) m[r][c] -= f * m[s][c];
    }
  }
  const x = b.map(function () { return 0; });
  for (let s = n - 1; s >= 0; s--) {
    let summe = m[s][n];
    for (let c = s + 1; c < n; c++) summe -= m[s][c] * x[c];
    x[s] = summe / m[s][s];
  }
  return x;
}

function loese3_(A, b) { return loeseLGS_(A, b); }

/**
 * Rechnet alle Zeilen des Blatts „Fahrten" nach und kalibriert — rein rechnerisch (testbar ohne Apps Script).
 * zeilen: [{ km, hmAuf, hmAb, kmh, temp, zusatzKg, start, ende, quelle, bordcomputer, dauer, verwenden, notiz }]
 * Gibt { modell, zeilen: [{ real, a, gueltig, verwenden, ausreisser, modellKwh, abweichung, status }], text } zurück.
 */
/**
 * Faktor zwischen gefahrenem und geplantem Tempo aus echten Fahrten. zeilen: { route, km, bordcomputer, quelle, verwenden },
 * routenTempo: { routeId: km/h }. Gewichtet nach Kilometern. Ohne brauchbare Fahrt: Faktor 1, fahrten 0.
 */
function tempoFaktor_(zeilen, routenTempo) {
  let summe = 0, gewicht = 0, n = 0;
  (zeilen || []).forEach(function (z) {
    const quelle = String(z.quelle || '').trim() || 'gemessen';
    const bord = Number(z.bordcomputer);
    const geplant = Number((routenTempo || {})[z.route]);
    const km = Number(z.km);
    if (quelle !== 'gemessen' || !(bord > 20) || !(geplant > 20) || !(km >= 10)) return;
    if (String(z.verwenden || '').trim().toLowerCase() === 'nein') return;
    summe += bord / geplant * km;
    gewicht += km;
    n++;
  });
  if (!gewicht) return { faktor: 1, fahrten: 0 };
  return { faktor: runde_(Math.max(TEMPO_FAKTOR_MIN, Math.min(TEMPO_FAKTOR_MAX, summe / gewicht)), 3), fahrten: n };
}

function kalibriereZeilen_(zeilen, routenTempo) {
  const kap = MODELL_STANDARD.fahrzeug.kapazitaet_kwh;
  const verbrauch = verbrauchFaktor_(zeilen);
  const fahrten = [];
  const erg = zeilen.map(function (z) {
    const quelle = String(z.quelle || '').trim() || 'gemessen';
    const temp = typeof z.temp === 'number' && isFinite(z.temp) ? z.temp : TEMPERATUR_ERSATZ_C;
    // echte Fahrten mit nur Ø-Tempo: auf das Verbrauchstempo hochrechnen (GPX hat es schon, ABRP/My CUPRA ihr eigenes)
    const kmh = (Number(z.kmh) || 120) * (quelle === 'gemessen' ? verbrauch.faktor : 1);
    const a = energieAnteile_(MODELL_STANDARD, Number(z.km), Number(z.hmAuf), Number(z.hmAb), kmh, temp, Number(z.zusatzKg) || 0);
    const real = (Number(z.start) - Number(z.ende)) / 100 * kap;
    const gueltig = isFinite(a.fahrt) && isFinite(real) && real > 0.5 && Number(z.km) >= 10;
    const gewicht = gewichtFuer_(quelle, z.bordcomputer !== '' && z.bordcomputer !== undefined && z.bordcomputer !== null, !!z.dauer);
    const abgewaehlt = String(z.verwenden || '').trim().toLowerCase() === 'nein';
    const e = { a: a, real: real, quelle: quelle, notiz: String(z.notiz || ''), gueltig: gueltig, gewicht: gewicht,
      verwenden: gueltig && gewicht > 0 && !abgewaehlt, ausreisser: false, modellKwh: null, abweichung: null, status: '' };
    if (!gueltig) e.status = 'nicht verwendet: ungültig (unter 10 km oder Akku nicht gesunken)';
    else if (abgewaehlt) e.status = 'nicht verwendet: auf „nein" gesetzt';
    else if (gewicht === 0) e.status = 'nicht verwendet: Fahrzeit fehlt';
    if (e.verwenden) {
      e.fahrtIndex = fahrten.length;
      fahrten.push({ w: gewicht, real: real, a: [a.fahrt, a.hoehe, a.heiz], temp: temp });
    }
    return e;
  });

  const kal = kalibriere_(fahrten, kap);
  const modell = JSON.parse(JSON.stringify(MODELL_STANDARD));
  modell.erzeugt = new Date().toISOString();
  modell.korrektur = kal.korrektur;

  erg.forEach(function (e) {
    if (e.verwenden && kal.ausreisser[e.fahrtIndex]) { e.ausreisser = true; e.verwenden = false; }
    if (e.gueltig) {
      e.modellKwh = energieKwh_(modell, e.a);
      e.abweichung = (e.modellKwh - e.real) / kap * 100;
    }
    if (e.ausreisser) e.status = 'nicht verwendet: Ausreißer (Modell ' + Math.round(e.modellKwh / kap * 100) + ' %, Wert ' + Math.round(e.real / kap * 100) + ' %)';
    else if (e.verwenden) e.status = 'verwendet (Gewicht ' + String(e.gewicht).replace('.', ',') + ')';
  });

  modell.tempo = tempoFaktor_(zeilen, routenTempo); // { faktor, fahrten } – die App rechnet damit das Reisetempo
  modell.tempo.stand = modell.erzeugt;
  modell.tempo.verbrauch = verbrauch.faktor;          // × Reisetempo = Tempo für den Verbrauch
  modell.tempo.verbrauch_fahrten = verbrauch.fahrten;

  const verwendet = erg.filter(function (e) { return e.verwenden; });
  modell.kalibrierung = {
    fahrten: verwendet.length, abweichung_prozent: kal.abweichung, stand: modell.erzeugt, methode: kal.methode,
    quellen: quellenStatistik_(verwendet.map(function (e) { return { quelle: e.quelle, diff: e.abweichung }; })),
  };

  const k = kal.korrektur;
  let text = 'Verbrauchsmodell: ' + kal.methode + '.';
  if (verwendet.length) {
    text += '\nKorrektur: gesamt ' + runde_(k.gesamt, 2) + ', Fahrt ' + runde_(k.fahrt, 2) + ', Höhe ' + runde_(k.hoehe, 2) + ', Heizung ' + runde_(k.heizung, 2) +
      '\nØ Abweichung: ' + String(kal.abweichung).replace('.', ',') + ' % Akku je Wert.';
  }
  text += '\nTempo: ' + (modell.tempo.fahrten
    ? 'Faktor ' + String(modell.tempo.faktor).replace('.', ',') + ' auf den Schnitt der Route (aus ' + modell.tempo.fahrten + ' echten Fahrt(en))'
    : 'Schnitt der Route (noch keine echte Fahrt mit Bordcomputer-Tempo)');
  text += '\nAusgleich für wechselndes Tempo: ' + (verbrauch.fahrten
    ? '× ' + String(verbrauch.faktor).replace('.', ',') + ' (aus ' + verbrauch.fahrten + ' GPX-Abschnitt(en))'
    : 'noch keiner (keine GPX-Auswertung)');
  const ausreisser = erg.filter(function (e) { return e.ausreisser; });
  if (ausreisser.length) text += '\nNicht verwendet (Ausreißer): ' + ausreisser.map(function (e) { return e.notiz || '–'; }).join('; ');
  const q = modell.kalibrierung.quellen;
  Object.keys(q).forEach(function (name) {
    text += '\n' + name + ': ' + q[name].n + ' × Ø ' + String(q[name].abweichung).replace('.', ',') + ' % Abweichung (Modell im Schnitt ' +
      (q[name].tendenz >= 0 ? '+' : '') + String(q[name].tendenz).replace('.', ',') + ' %)';
  });
  return { modell: modell, zeilen: erg, text: text };
}

/** Wird vom Kalibrierungsformular aufgerufen: Fahrt speichern, Temperaturen holen, neu kalibrieren. */
function speichereFahrt(daten) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    const fehler = pruefeFahrt_(daten);
    if (fehler) return { ok: false, fehler: fehler };
    const f = normalisiereFahrt_(daten);
    const z = fahrtZeile_(f, 'gemessen');
    const kmh = z.kmh, tMittel = z.tMittel;
    fahrtenBlatt_().appendRow(z.zeile);
    SpreadsheetApp.flush();

    const kal = kalibriereUndVeroeffentliche_();
    const vorher = f.erwartet === null ? '' : 'Erwartet waren ' + Math.round(f.erwartet) + ' %, tatsächlich ' + f.ende_soc + ' % (' +
      (f.ende_soc - Math.round(f.erwartet) >= 0 ? '+' : '') + (f.ende_soc - Math.round(f.erwartet)) + ').\n';
    return {
      ok: true,
      meldung: 'Fahrt gespeichert: ' + runde_(f.km, 0) + ' km, ' + (tMittel === null ? 'Temperatur unbekannt (15 °C angenommen)' : 'Ø ' + runde_(tMittel, 0) + ' °C') +
        ', ' + Math.round(kmh) + ' km/h' + (f.bordcomputer_kmh ? ' (Bordcomputer)' : ' (aus der Fahrzeit geschätzt)') + '.\n' + vorher + '\n' + kal.text,
      warnung: kal.fehler || '',
    };
  } finally {
    sperre.releaseLock();
  }
}

/**
 * Zeile fürs Blatt „Fahrten" aus einer normalisierten Fahrt (holt die Temperaturen bei Open-Meteo).
 * kmh: f.kmh (z. B. Verbrauchstempo aus GPX), sonst Bordcomputer, sonst aus der Fahrzeit.
 */
function fahrtZeile_(f, quelle) {
  const wStart = wetterBei_(f.start_lat, f.start_lon, f.start_zeit), wEnde = wetterBei_(f.ende_lat, f.ende_lon, f.ende_zeit);
  const tStart = wStart ? wStart.temp : null;
  const tEnde = wEnde ? wEnde.temp : null;
  const vorhanden = [tStart, tEnde].filter(function (t) { return t !== null; });
  const tMittel = vorhanden.length ? vorhanden.reduce(function (a, b) { return a + b; }, 0) / vorhanden.length : null;
  const dauer = (new Date(f.ende_zeit).getTime() - new Date(f.start_zeit).getTime()) / 3.6e6;
  const kmh = f.kmh || f.bordcomputer_kmh || (dauer > 0 ? f.km / dauer : f.geschwindigkeit);

  const zeile = SPALTEN_FAHRTEN.map(function () { return ''; });
  const setze = function (spalte, wert) { zeile[SPALTEN_FAHRTEN.indexOf(spalte)] = wert; };
  setze('erfasst', new Date());
  setze('Route', f.route); setze('Richtung', f.richtung);
  setze('Start', new Date(f.start_zeit)); setze('Ende', new Date(f.ende_zeit));
  setze('Start Lat', f.start_lat); setze('Start Lon', f.start_lon); setze('Ende Lat', f.ende_lat); setze('Ende Lon', f.ende_lon);
  setze('km', runde_(f.km, 1)); setze('hm auf', Math.round(f.hm_auf)); setze('hm ab', Math.round(f.hm_ab));
  setze('Dauer h', runde_(dauer, 2)); setze('Ø km/h Bordcomputer', f.bordcomputer_kmh || ''); setze('km/h verwendet', Math.round(kmh));
  setze('Zusatzgewicht kg', f.zusatzgewicht);
  setze('Temp Start', tStart === null ? '' : runde_(tStart, 1)); setze('Temp Ende', tEnde === null ? '' : runde_(tEnde, 1));
  setze('Temp Ø', tMittel === null ? '' : runde_(tMittel, 1));
  setze('Akku Start %', f.start_soc); setze('Akku Ende %', f.ende_soc);
  setze('Akku erwartet %', f.erwartet === null ? '' : Math.round(f.erwartet));
  setze('verwenden', 'ja'); setze('Notiz', f.notiz); setze('Quelle', quelle);
  const gw = gegenwind_(f.start_lat, f.start_lon, f.ende_lat, f.ende_lon, [wStart, wEnde]);
  const regen = [wStart, wEnde].filter(function (w) { return w && isFinite(w.regen); });
  setze('Gegenwind km/h', gw === null ? '' : Math.round(gw));
  setze('Regen mm/h', regen.length ? runde_(regen.reduce(function (a, w) { return a + w.regen; }, 0) / regen.length, 1) : '');
  return { zeile: zeile, kmh: kmh, tMittel: tMittel };
}

/**
 * Seite „Messwerte": mehrere Messstücke auf einmal speichern und einmal kalibrieren (Christof, 17.10.2026).
 * Stücke kommen aus der App (zwischen zwei Akkuwerten, ab 50 km, Quelle „gemessen") oder aus „Fahrt auswerten"
 * (GPX, zwischen Ladestopps, Quelle „GPX" mit Verbrauchstempo in kmh und Ø-Tempo beim Fahren in bordcomputer_kmh).
 */
function speichereMesswerte(liste, reise) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    liste = Array.isArray(liste) ? liste : [];
    if (liste.length === 0 && !reise) return { ok: false, fehler: 'Keine Messwerte übergeben.' };
    if (liste.length > MESSWERTE_MAX) return { ok: false, fehler: 'Höchstens ' + MESSWERTE_MAX + ' Messwerte auf einmal.' };
    const fehler = [];
    liste.forEach(function (d, i) { const t = pruefeFahrt_(d); if (t) fehler.push('Stück ' + (i + 1) + ': ' + t); });
    if (fehler.length) return { ok: false, fehler: fehler.join('\n') };

    const teile = [];
    if (reise) {
      try { teile.push(speichereReise_(reise)); } catch (e) { teile.push('Fahrtenbuch nicht gespeichert: ' + e.message); }
    }
    if (liste.length) {
      const zeilen = liste.map(function (d) {
        const f = normalisiereFahrt_(d);
        f.kmh = Number(d.kmh) >= 20 && Number(d.kmh) <= 200 ? Number(d.kmh) : null;
        return fahrtZeile_(f, d.quelle === QUELLE_GPX ? QUELLE_GPX : 'gemessen').zeile;
      });
      const blatt = fahrtenBlatt_();
      const erste = blatt.getLastRow() + 1;
      blatt.getRange(erste, 1, zeilen.length, SPALTEN_FAHRTEN.length).setValues(zeilen);
      ['erfasst', 'Start', 'Ende'].forEach(function (s) { blatt.getRange(erste, SPALTEN_FAHRTEN.indexOf(s) + 1, zeilen.length, 1).setNumberFormat(ZEIT_FORMAT); });
      SpreadsheetApp.flush();
      const km = liste.reduce(function (s, d) { return s + Number(d.km); }, 0);
      teile.push(liste.length + ' Messwert(e) gespeichert (' + Math.round(km) + ' km).');
    }
    const kal = liste.length ? kalibriereUndVeroeffentliche_() : { text: '', fehler: '' };
    return { ok: true, meldung: teile.join('\n') + (kal.text ? '\n\n' + kal.text : ''), warnung: kal.fehler || '' };
  } finally {
    sperre.releaseLock();
  }
}

/**
 * Doppelte Messwerte (Christof 18.10.2026: „Fahrt beenden" in Herbolzheim und die GPX-Auswertung derselben Strecke).
 * Zwei Zeilen mit Start- und Endzeit gelten als doppelt, wenn sich die Zeiten überschneiden und der Akku am Start oder
 * am Ende höchstens 3 % auseinanderliegt. Es bleibt die genauere: GPX vor „gemessen" vor den übrigen, bei Gleichstand
 * die zuletzt erfasste. Rein rechnerisch: zeilen [{ start, ende, quelle, startSoc, endeSoc, erfasst }] → [{ index, grund }].
 */
function dublettenFinden_(zeilen) {
  const rang = function (q) { q = String(q || '').trim() || 'gemessen'; return q === QUELLE_GPX ? 3 : q === 'gemessen' ? 2 : 1; };
  const zeit = function (x) { const t = x instanceof Date ? x.getTime() : x ? new Date(x).getTime() : NaN; return isFinite(t) ? t : null; };
  const weg = {};
  for (let a = 0; a < zeilen.length; a++) {
    for (let b = a + 1; b < zeilen.length; b++) {
      const x = zeilen[a], y = zeilen[b];
      const xs = zeit(x.start), xe = zeit(x.ende), ys = zeit(y.start), ye = zeit(y.ende);
      if (xs === null || xe === null || ys === null || ye === null) continue;
      if (Math.max(xs, ys) >= Math.min(xe, ye)) continue;                        // keine Überschneidung
      const gleich = Math.abs(Number(x.startSoc) - Number(y.startSoc)) <= 3 || Math.abs(Number(x.endeSoc) - Number(y.endeSoc)) <= 3;
      if (!gleich) continue;
      const besserA = rang(x.quelle) > rang(y.quelle) ||
        (rang(x.quelle) === rang(y.quelle) && (zeit(x.erfasst) || 0) >= (zeit(y.erfasst) || 0));
      const verlierer = besserA ? b : a, gewinner = besserA ? a : b;
      if (weg[gewinner]) continue;
      weg[verlierer] = 'doppelt mit ' + (String(zeilen[gewinner].quelle || '').trim() || 'gemessen') + ' ' + zeitText_(zeilen[gewinner].start) + '–' +
        zeitText_(zeilen[gewinner].ende).slice(-5) + ' (genauer)';
    }
  }
  return Object.keys(weg).map(function (i) { return { index: Number(i), grund: weg[i] }; }).sort(function (p, q) { return p.index - q.index; });
}

/** „21.10. 08:54" (Ortszeit des Scripts); rein rechnerisch. */
function zeitText_(x) {
  const d = x instanceof Date ? x : new Date(x);
  if (isNaN(d)) return '?';
  const zwei = function (n) { return String(n).padStart(2, '0'); };
  return zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '. ' + zwei(d.getHours()) + ':' + zwei(d.getMinutes());
}

/** Doppelte Zeilen aus „Fahrten" nach „Fahrten aussortiert" verschieben (mit Datum und Grund). Gibt die Anzahl zurück. */
function sortiereDoppelteAus_(blatt) {
  if (blatt.getLastRow() < 3) return 0;
  const sp = spaltenIndex_(blatt);
  const werte = blatt.getRange(2, 1, blatt.getLastRow() - 1, SPALTEN_FAHRTEN.length).getValues();
  const feld = function (z, name) { return sp[name] ? z[sp[name] - 1] : ''; };
  const weg = dublettenFinden_(werte.map(function (z) {
    return { start: feld(z, 'Start'), ende: feld(z, 'Ende'), quelle: feld(z, 'Quelle'), startSoc: feld(z, 'Akku Start %'),
      endeSoc: feld(z, 'Akku Ende %'), erfasst: feld(z, 'erfasst') };
  }));
  if (!weg.length) return 0;
  const ss = tabelle_();
  let archiv = ss.getSheetByName(BLATT_AUSSORTIERT);
  if (!archiv) {
    archiv = ss.insertSheet(BLATT_AUSSORTIERT, ss.getSheets().length);
    const kopf = SPALTEN_FAHRTEN.concat(['aussortiert am', 'Grund']);
    if (archiv.getMaxColumns() < kopf.length) archiv.insertColumnsAfter(archiv.getMaxColumns(), kopf.length - archiv.getMaxColumns());
    archiv.getRange(1, 1, 1, kopf.length).setValues([kopf]).setFontWeight('bold');
    archiv.setFrozenRows(1);
  }
  // nach Spaltennamen schreiben: fehlende Köpfe (neue Spalten in „Fahrten") hinten anhängen
  let kopfArchiv = archiv.getRange(1, 1, 1, archiv.getLastColumn()).getValues()[0].map(String);
  SPALTEN_FAHRTEN.concat(['aussortiert am', 'Grund']).forEach(function (k) {
    if (kopfArchiv.indexOf(k) !== -1) return;
    if (archiv.getMaxColumns() <= kopfArchiv.length) archiv.insertColumnsAfter(archiv.getMaxColumns(), 1);
    archiv.getRange(1, kopfArchiv.length + 1).setValue(k).setFontWeight('bold');
    kopfArchiv.push(k);
  });
  weg.forEach(function (w) {
    const z = werte[w.index];
    archiv.appendRow(kopfArchiv.map(function (k) {
      if (k === 'aussortiert am') return new Date();
      if (k === 'Grund') return w.grund;
      const i = SPALTEN_FAHRTEN.indexOf(k);
      return i === -1 ? '' : z[i];
    }));
  });
  weg.slice().reverse().forEach(function (w) { blatt.deleteRow(w.index + 2); });   // erst kopiert, dann aus „Fahrten" entfernt
  return weg.length;
}

/**
 * Fahrtenbuch (Christof 18.10.2026): eine Zeile je ausgewertete Fahrt im Blatt „Reisen", ohne Spur. Orte über den
 * Geocoder, Fahrzeit laut Routendienst (ORS, ohne Verkehr) als Vergleich. Dieselbe Fahrt (Start ± 10 min) wird ersetzt.
 */
function speichereReise_(r) {
  const zahl = function (x) { const n = Number(x); return isFinite(n) ? n : ''; };
  const start = new Date(r.start), ende = new Date(r.ende);
  if (isNaN(start) || isNaN(ende) || ende <= start) throw new Error('Fahrtenbuch: Zeiten ungültig');
  const ort = function (lat, lon) { try { return adresseZuKoordinate_(lat, lon).ort; } catch (e) { return ''; } };
  let routendienst = '';
  try {
    const schluessel = PropertiesService.getScriptProperties().getProperty('ORS_API_KEY');
    if (schluessel) routendienst = runde_(holeRoute_([[Number(r.start_lon), Number(r.start_lat)], [Number(r.ende_lon), Number(r.ende_lat)]], schluessel).dauer_s / 3600, 2);
  } catch (e) { routendienst = ''; }
  const fahrenH = zahl(r.fahren_min) === '' ? '' : runde_(r.fahren_min / 60, 2);
  const laden = Array.isArray(r.ladestopps) ? r.ladestopps : [];
  const zeile = SPALTEN_REISEN.map(function () { return ''; });
  const setze = function (spalte, wert) { zeile[SPALTEN_REISEN.indexOf(spalte)] = wert; };
  setze('erfasst', new Date()); setze('Start', start); setze('Ende', ende);
  setze('von', ort(r.start_lat, r.start_lon)); setze('nach', ort(r.ende_lat, r.ende_lon));
  setze('km', runde_(zahl(r.km), 1)); setze('Unterwegs h', runde_(zahl(r.unterwegs_min) / 60, 2)); setze('Fahren h', fahrenH);
  setze('Ø km/h Fahren', fahrenH ? Math.round(r.km / fahrenH) : '');
  setze('Laden min', Math.round(zahl(r.laden_min) || 0)); setze('Ladestopps', laden.length);
  const kwh = laden.reduce(function (s, l) { return s + (Number(l.kwh) || 0); }, 0);
  const ladeMin = laden.reduce(function (s, l) { return s + (Number(l.kwh) > 0 ? Number(l.min) || 0 : 0); }, 0);
  setze('geladen kWh', kwh ? runde_(kwh, 1) : ''); setze('Ø kW Laden', kwh && ladeMin ? Math.round(kwh / (ladeMin / 60)) : '');
  setze('Laden Details', laden.map(function (l) {
    return String(l.name || 'Ladestopp').slice(0, 40) + ' ' + Math.round(l.min) + ' min' + (Number(l.kwh) > 0 ? ' ' + l.an + '→' + l.ab + ' % ' + runde_(l.kwh, 1) + ' kWh' : '');
  }).join('; '));
  setze('Pausen min', Math.round(zahl(r.pausen_min) || 0));
  // „Fahrt live" in der App kennt keinen Stau → leer statt 0
  setze('Stau min', r.stau_min === null || r.stau_min === undefined || zahl(r.stau_min) === '' ? '' : Math.round(zahl(r.stau_min)));
  setze('zähfließend min', r.zaeh_min === null || r.zaeh_min === undefined || zahl(r.zaeh_min) === '' ? '' : Math.round(zahl(r.zaeh_min)));
  setze('Verbrauch kWh', zahl(r.verbrauch_kwh) ? runde_(r.verbrauch_kwh, 1) : '');
  setze('Ø kWh/100 km', zahl(r.verbrauch_kwh) && zahl(r.verbrauch_km) ? runde_(r.verbrauch_kwh / r.verbrauch_km * 100, 1) : '');
  setze('Temp Ø', zahl(r.temp) === '' ? '' : runde_(r.temp, 1));
  setze('Routendienst h', routendienst); setze('Faktor Fahrzeit', routendienst && fahrenH ? runde_(fahrenH / routendienst, 2) : '');
  setze('Datei', String(r.datei || '').slice(0, 80)); setze('Notiz', normalisiereFormular_({ Notiz: r.notiz || '' }).Notiz);

  const ss = tabelle_();
  let blatt = ss.getSheetByName(BLATT_REISEN);
  if (!blatt) {
    blatt = ss.insertSheet(BLATT_REISEN, ss.getSheets().length);
    if (blatt.getMaxColumns() < SPALTEN_REISEN.length) blatt.insertColumnsAfter(blatt.getMaxColumns(), SPALTEN_REISEN.length - blatt.getMaxColumns());
    blatt.getRange(1, 1, 1, SPALTEN_REISEN.length).setValues([SPALTEN_REISEN]).setFontWeight('bold');
    blatt.setFrozenRows(1);
  }
  const vorhanden = blatt.getLastRow() >= 2
    ? blatt.getRange(2, 1, blatt.getLastRow() - 1, SPALTEN_REISEN.length).getValues().map(function (z) {
      return { start: z[SPALTEN_REISEN.indexOf('Start')], ende: z[SPALTEN_REISEN.indexOf('Ende')], datei: z[SPALTEN_REISEN.indexOf('Datei')] };
    }) : [];
  const wahl = reiseZiel_(vorhanden, { start: start, ende: ende, datei: r.datei });
  if (wahl.behalten) return 'Fahrtenbuch: diese Fahrt steht schon aus der GPX-Auswertung drin (Zeile bleibt).';
  const ziel = wahl.index >= 0 ? wahl.index + 2 : blatt.getLastRow() + 1;
  const ersetzt = wahl.index >= 0;
  blatt.getRange(ziel, 1, 1, SPALTEN_REISEN.length).setValues([zeile]);
  ['erfasst', 'Start', 'Ende'].forEach(function (s) { blatt.getRange(2, SPALTEN_REISEN.indexOf(s) + 1, Math.max(1, blatt.getLastRow() - 1), 1).setNumberFormat(ZEIT_FORMAT); });
  return 'Fahrtenbuch' + (ersetzt ? ' (ersetzt)' : '') + ': ' + (zeile[3] || '?') + ' → ' + (zeile[4] || '?') + ', ' + Math.round(r.km) + ' km' +
    (routendienst && fahrenH ? ', gefahren ' + String(runde_(fahrenH, 1)).replace('.', ',') + ' h statt ' + String(runde_(routendienst, 1)).replace('.', ',') + ' h laut Routendienst' : '');
}

/**
 * Dieselbe Fahrt im Fahrtenbuch (rein rechnerisch): Zeiten überschneiden sich. GPX (Datei *.gpx) ersetzt eine Zeile aus der
 * App, eine Zeile aus der App ersetzt keine GPX-Zeile (behalten). → { index (−1 = neue Zeile), behalten }.
 */
function reiseZiel_(vorhanden, neu) {
  const zeit = function (x) { const d = x instanceof Date ? x : new Date(x); return isNaN(d) ? null : d.getTime(); };
  const gpx = function (datei) { return /\.gpx$/i.test(String(datei || '').trim()); };
  const s = zeit(neu.start), e = zeit(neu.ende);
  for (let i = 0; i < vorhanden.length; i++) {
    const a = zeit(vorhanden[i].start), b = zeit(vorhanden[i].ende);
    if (a === null || s === null) continue;
    const ueberlappt = b !== null && e !== null ? Math.max(a, s) < Math.min(b, e) : Math.abs(a - s) <= 10 * 60e3;
    if (!ueberlappt) continue;
    if (gpx(vorhanden[i].datei) && !gpx(neu.datei)) return { index: i, behalten: true };
    return { index: i, behalten: false };
  }
  return { index: -1, behalten: false };
}

/** Blatt „Reisen" als Liste (nach Spaltennamen); leer, wenn es das Blatt noch nicht gibt. */
function reisenLesen_() {
  const blatt = tabelle_().getSheetByName(BLATT_REISEN);
  if (!blatt || blatt.getLastRow() < 2) return [];
  const werte = blatt.getRange(1, 1, blatt.getLastRow(), blatt.getLastColumn()).getValues();
  const kopf = werte[0].map(String);
  return werte.slice(1).filter(function (z) { return z.some(function (x) { return x !== ''; }); }).map(function (z) {
    const o = {};
    kopf.forEach(function (k, i) { o[k] = z[i] instanceof Date ? z[i].toISOString() : z[i]; });
    return o;
  });
}

/**
 * „Meine Fahrten" (rein rechnerisch): Fahrten je Ziel („nach"), neueste zuerst, mit Ø-Werten in Minuten. Fahren ohne Stau =
 * Fahren − Stau; Sonstiges = Unterwegs − Fahren − Laden − Pausen (kurze Halte, Ein-/Ausparken), nicht negativ.
 */
function reisenGruppen_(reisen) {
  const zahl = function (x) { const n = Number(String(x === undefined || x === null ? '' : x).replace(',', '.')); return isFinite(n) ? n : 0; };
  const fahrten = reisen.map(function (r) {
    const unterwegs = zahl(r['Unterwegs h']) * 60, fahren = zahl(r['Fahren h']) * 60, stau = Math.min(zahl(r['Stau min']), fahren);
    const laden = zahl(r['Laden min']), pausen = zahl(r['Pausen min']);
    return {
      start: r.Start, ende: r.Ende, von: String(r.von || '?'), nach: String(r.nach || '?'), km: zahl(r.km),
      unterwegs: unterwegs, fahren: fahren - stau, stau: stau, laden: laden, pausen: pausen,
      sonst: Math.max(0, unterwegs - fahren - laden - pausen), ladestopps: zahl(r.Ladestopps), kwh: zahl(r['geladen kWh']),
      kw: zahl(r['Ø kW Laden']), details: String(r['Laden Details'] || ''), verbrauch: zahl(r['Ø kWh/100 km']), temp: r['Temp Ø'],
      routendienst: zahl(r['Routendienst h']) * 60, quelle: /\.gpx$/i.test(String(r.Datei || '')) ? 'GPX' : String(r.Datei || ''),
      stauBekannt: String(r['Stau min']) !== '',
    };
  }).filter(function (f) { return f.unterwegs > 0; });
  const gruppen = {};
  fahrten.forEach(function (f) { (gruppen[f.nach] = gruppen[f.nach] || []).push(f); });
  return Object.keys(gruppen).map(function (nach) {
    const liste = gruppen[nach].sort(function (a, b) { return String(b.start).localeCompare(String(a.start)); });
    const mittel = function (feld) { return liste.reduce(function (s, f) { return s + f[feld]; }, 0) / liste.length; };
    const mitRd = liste.filter(function (f) { return f.routendienst > 0; });
    return { nach: nach, anzahl: liste.length, unterwegs: mittel('unterwegs'), fahren: mittel('fahren'), stau: mittel('stau'),
      laden: mittel('laden'), pausen: mittel('pausen'), sonst: mittel('sonst'), km: mittel('km'),
      faktor: mitRd.length ? mitRd.reduce(function (s, f) { return s + (f.fahren + f.stau) / f.routendienst; }, 0) / mitRd.length : null,
      fahrten: liste };
  }).sort(function (a, b) { return String(b.fahrten[0].start).localeCompare(String(a.fahrten[0].start)); });
}

function pruefeFahrt_(d) {
  if (!d || typeof d !== 'object') return 'Keine Fahrtdaten übermittelt.';
  if (!/^[a-z0-9_]{1,40}$/.test(String(d.route || ''))) return 'Unbekannte Route.';
  if (d.richtung !== 'hin' && d.richtung !== 'rueck') return 'Unbekannte Richtung.';
  const soc = function (x) { const n = Number(x); return String(x).trim() !== '' && isFinite(n) && n >= 0 && n <= 100; };
  if (!soc(d.start_soc)) return 'Akkustand beim Start bitte als Zahl von 0 bis 100.';
  if (!soc(d.ende_soc)) return 'Akkustand bei Ankunft bitte als Zahl von 0 bis 100.';
  if (Number(d.ende_soc) >= Number(d.start_soc)) return 'Der Akkustand bei Ankunft muss kleiner sein als beim Start. (Unterwegs geladen? Dann diese Fahrt nicht speichern.)';
  if (!(Number(d.km) >= 1)) return 'Die Strecke ist zu kurz für eine Kalibrierung.';
  if (isNaN(new Date(d.start_zeit)) || isNaN(new Date(d.ende_zeit)) || new Date(d.ende_zeit) <= new Date(d.start_zeit)) return 'Start- oder Ankunftszeit ungültig.';
  for (const feld of ['start_lat', 'start_lon', 'ende_lat', 'ende_lon']) if (!isFinite(Number(d[feld]))) return 'Position fehlt.';
  const bc = String(d.bordcomputer_kmh === undefined || d.bordcomputer_kmh === null ? '' : d.bordcomputer_kmh).trim();
  if (bc !== '' && !(Number(bc) >= 20 && Number(bc) <= 200)) return 'Ø-Geschwindigkeit bitte zwischen 20 und 200 km/h.';
  const zg = String(d.zusatzgewicht === undefined || d.zusatzgewicht === null ? '' : d.zusatzgewicht).trim();
  if (zg !== '' && !(Number(zg) >= 0 && Number(zg) <= 1000)) return 'Zusatzgewicht bitte zwischen 0 und 1000 kg.';
  return '';
}

function normalisiereFahrt_(d) {
  const zahl = function (x, ersatz) { const s = String(x === undefined || x === null ? '' : x).trim(); return s === '' ? ersatz : Number(s); };
  return {
    route: d.route, richtung: d.richtung, start_zeit: d.start_zeit, ende_zeit: d.ende_zeit,
    start_lat: Number(d.start_lat), start_lon: Number(d.start_lon), ende_lat: Number(d.ende_lat), ende_lon: Number(d.ende_lon),
    km: Number(d.km), hm_auf: zahl(d.hm_auf, 0), hm_ab: zahl(d.hm_ab, 0),
    start_soc: Number(d.start_soc), ende_soc: Number(d.ende_soc), erwartet: zahl(d.erwartet, null),
    geschwindigkeit: zahl(d.geschwindigkeit, 120), bordcomputer_kmh: zahl(d.bordcomputer_kmh, null),
    zusatzgewicht: zahl(d.zusatzgewicht, 0),
    notiz: [normalisiereFormular_({ Notiz: d.notiz }).Notiz, d.km_quelle === 'Kilometerzähler' ? 'km vom Kilometerzähler (Route ' + String(zahl(d.km_route, '?')).replace('.', ',') + ' km)' : '']
      .filter(function (t) { return t; }).join(' · '),
  };
}

function fahrtenBlatt_() {
  const ss = tabelle_();
  let blatt = ss.getSheetByName(BLATT_FAHRTEN);
  if (!blatt) {
    blatt = ss.insertSheet(BLATT_FAHRTEN, ss.getSheets().length);
    blatt.setFrozenRows(1);
  }
  // Neue Blätter haben nur 26 Spalten — vor dem Schreiben der Köpfe erweitern
  if (blatt.getMaxColumns() < SPALTEN_FAHRTEN.length) {
    blatt.insertColumnsAfter(blatt.getMaxColumns(), SPALTEN_FAHRTEN.length - blatt.getMaxColumns());
  }
  // Fehlende Köpfe ergänzen: leeres Blatt oder ältere Fassung ohne spätere Spalten (z. B. „Quelle")
  const koepfe = blatt.getRange(1, 1, 1, SPALTEN_FAHRTEN.length).getValues()[0];
  koepfe.forEach(function (k, i) {
    if (k === '') blatt.getRange(1, i + 1).setValue(SPALTEN_FAHRTEN[i]).setFontWeight('bold');
  });
  if (blatt.getMaxRows() > 1) ['Start', 'Ende'].forEach(function (s) {
    blatt.getRange(2, SPALTEN_FAHRTEN.indexOf(s) + 1, blatt.getMaxRows() - 1, 1).setNumberFormat(ZEIT_FORMAT);
  });
  return blatt;
}

/** Gewicht einer Zeile in der Kalibrierung. */
function gewichtFuer_(quelle, hatBordcomputer, hatDauer) {
  // Vergleichswerte ohne Fahrzeit zählen nicht: das angenommene Tempo verfälscht sie stärker, als sie nützen
  // (15.09.2026: drei ABRP-Werte mit angenommenen 120 km/h drückten den Faktor auf 0,80 statt 0,92).
  if (QUELLEN_VERGLEICH.indexOf(quelle) !== -1) return hatDauer ? 0.3 : 0;
  return hatBordcomputer ? 1 : 0.5;
}

/** Abweichung Modell − Wert je Quelle in Prozentpunkten Akku: { quelle: { n, abweichung, tendenz } }. */
function quellenStatistik_(eintraege) {
  const s = {};
  eintraege.forEach(function (e) {
    const q = s[e.quelle] || (s[e.quelle] = { n: 0, abs: 0, summe: 0 });
    q.n++;
    q.abs += Math.abs(e.diff);
    q.summe += e.diff;
  });
  const erg = {};
  Object.keys(s).forEach(function (k) {
    erg[k] = { n: s[k].n, abweichung: runde_(s[k].abs / s[k].n, 1), tendenz: runde_(s[k].summe / s[k].n, 1) };
  });
  return erg;
}

// ---------------------------------------------------------------------------
// Vergleichswerte aus ABRP / My CUPRA (Christof, 15.09.2026): Strecke von Station X nach Y,
// Akku Start und Ankunft laut App. Kilometer und Höhenmeter rechnet das Script aus den Routendaten.
// ---------------------------------------------------------------------------

/** Routen mit ihren Stationen für die Auswahllisten im Formular. */
function vergleichsRouten_(json) {
  return json.routen.map(function (r) {
    const stationen = [];
    json.punkte.forEach(function (p) {
      const z = (p.zuordnung || []).filter(function (x) { return x.route === r.id; })[0];
      if (z) stationen.push({ id: p.id, name: kurznameServer_(p.name), km: Math.round(z.km), richtung: p.richtung, quer_km: z.quer_km || 0 });
    });
    return { id: r.id, name: r.name, laenge_km: r.laenge_km, stationen: stationen };
  });
}

function kurznameServer_(name) {
  const kurz = String(name || '')
    .replace(/[-\s]*(ladestation|ladepunkt|ladesäule|charging station|station de recharge|stazione di ricarica)(?=$|[\s,.-])/gi, ' ')
    .replace(/\s+/g, ' ').trim();
  return kurz || String(name || '');
}

/** Position auf der Route: 'anfang' (km 0), 'ende' (Routenende) oder eine zugeordnete Station. */
function positionAufRoute_(json, linie, routeId, id) {
  if (id === 'anfang' || id === 'ende') {
    const p = id === 'anfang' ? linie[0] : linie[linie.length - 1];
    const route = json.routen.filter(function (r) { return r.id === routeId; })[0];
    const teile = String(route ? route.name : '').split(/\s+[–-]\s+/);
    return { km: p[2], hm_hin: p[3], hm_rueck: p[4], lat: p[0], lon: p[1], quer: 0, name: (id === 'anfang' ? teile[0] : teile[1]) || id };
  }
  const punkt = json.punkte.filter(function (x) { return x.id === id; })[0];
  const z = punkt && (punkt.zuordnung || []).filter(function (x) { return x.route === routeId; })[0];
  if (!z) return null;
  return { km: z.km, hm_hin: z.hm_hin, hm_rueck: z.hm_rueck, lat: punkt.lat, lon: punkt.lon, quer: z.quer_km || 0, name: kurznameServer_(punkt.name) };
}

/** Kilometer, Anstieg und Gefälle in Fahrtrichtung — identisch zu streckenwerte() in index.html. */
function streckenwerte_(richtung, von, bis) {
  const hin = richtung === 'hin';
  return {
    km: Math.max(0, hin ? bis.km - von.km : von.km - bis.km),
    auf: Math.max(0, hin ? bis.hm_hin - von.hm_hin : von.hm_rueck - bis.hm_rueck),
    ab: Math.max(0, hin ? bis.hm_rueck - von.hm_rueck : von.hm_hin - bis.hm_hin),
  };
}

/** „2:10", „2h10", „2.10" oder Minuten („130") → Minuten; leer → null; unlesbar → NaN. */
function parseFahrzeit_(text) {
  const t = String(text === undefined || text === null ? '' : text).trim();
  if (t === '') return null;
  let m = t.match(/^(\d{1,2})\s*[:h.]\s*(\d{1,2})\s*(min)?$/i);
  if (m && Number(m[2]) < 60) return Number(m[1]) * 60 + Number(m[2]);
  m = t.match(/^(\d{1,3})\s*(min)?$/i);
  if (m) return Number(m[1]);
  return NaN;
}

function pruefeVergleich_(d) {
  if (!d || typeof d !== 'object') return 'Keine Daten übermittelt.';
  if (QUELLEN_VERGLEICH.indexOf(d.quelle) === -1) return 'Bitte die Quelle wählen: ABRP oder My CUPRA.';
  if (!/^[a-z0-9_]{1,40}$/.test(String(d.route || ''))) return 'Bitte eine Route wählen.';
  if (d.richtung !== 'hin' && d.richtung !== 'rueck') return 'Bitte die Richtung wählen.';
  const ort = /^(anfang|ende|p\d{1,5})$/;
  if (!ort.test(String(d.von || '')) || !ort.test(String(d.nach || ''))) return 'Bitte „Von" und „Nach" wählen.';
  if (d.von === d.nach) return '„Von" und „Nach" müssen verschieden sein.';
  const soc = function (x) { const n = Number(x); return String(x === undefined || x === null ? '' : x).trim() !== '' && isFinite(n) && n >= 0 && n <= 100; };
  if (!soc(d.start_soc)) return 'Akku Start bitte als Zahl von 0 bis 100.';
  if (!soc(d.ende_soc)) return 'Akku Ankunft bitte als Zahl von 0 bis 100.';
  if (Number(d.ende_soc) >= Number(d.start_soc)) return 'Akku Ankunft muss kleiner sein als Akku Start.';
  const minuten = parseFahrzeit_(d.fahrzeit);
  if (minuten === null) return 'Bitte die Fahrzeit laut App eintragen (z. B. 2:10) – ohne sie ist der Vergleich zu ungenau.';
  if (!(minuten > 0)) return 'Fahrzeit bitte als 2:10 oder in Minuten.';
  const t = String(d.temperatur === undefined || d.temperatur === null ? '' : d.temperatur).trim();
  if (t !== '' && !(Number(t) >= -30 && Number(t) <= 45)) return 'Temperatur bitte zwischen −30 und 45 °C.';
  return '';
}

/** Das veröffentlichte Modell (mit Korrekturen), sonst die Startwerte. */
function aktuellesModell_() {
  try {
    const text = githubLies_('modell.json');
    const m = text ? JSON.parse(text) : null;
    if (m && m.physik && m.fahrzeug && m.korrektur) return m;
  } catch (e) { /* Startwerte */ }
  return MODELL_STANDARD;
}

/** Wird vom Formular „Vergleichswert" aufgerufen: Zeile im Blatt „Fahrten", danach Kalibrierung. */
function speichereVergleich(daten) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    const fehler = pruefeVergleich_(daten);
    if (fehler) return { ok: false, fehler: fehler };

    const routesText = githubLies_('routes.json');
    const linienText = githubLies_(LINIEN_ORDNER + '/' + daten.route + '.json');
    if (!routesText || !linienText) return { ok: false, fehler: 'Routendaten nicht gefunden — bitte in der Wartung „Routen berechnen".' };
    const json = JSON.parse(routesText);
    const linie = JSON.parse(linienText).linie;

    const von = positionAufRoute_(json, linie, daten.route, daten.von);
    const nach = positionAufRoute_(json, linie, daten.route, daten.nach);
    if (!von || !nach) return { ok: false, fehler: 'Eine der Stationen ist dieser Route nicht zugeordnet.' };
    const w = streckenwerte_(daten.richtung, von, nach);
    if (w.km < 1) return { ok: false, fehler: '„Nach" muss in Fahrtrichtung hinter „Von" liegen.' };
    const km = w.km + von.quer + nach.quer;

    const minuten = parseFahrzeit_(daten.fahrzeit);
    const kmh = minuten ? km / (minuten / 60) : null;
    if (kmh !== null && (kmh < 30 || kmh > 180)) return { ok: false, fehler: 'Fahrzeit passt nicht zur Strecke (' + Math.round(kmh) + ' km/h bei ' + Math.round(km) + ' km).' };

    const tEingabe = String(daten.temperatur === undefined || daten.temperatur === null ? '' : daten.temperatur).trim();
    const temp = tEingabe !== '' ? Number(tEingabe) : temperaturBei_((von.lat + nach.lat) / 2, (von.lon + nach.lon) / 2, new Date().toISOString());
    const tempRechnung = temp === null ? TEMPERATUR_ERSATZ_C : temp;

    const kap = MODELL_STANDARD.fahrzeug.kapazitaet_kwh;
    const modellVorher = aktuellesModell_();
    const vorher = energieKwh_(modellVorher, energieAnteile_(modellVorher, km, w.auf, w.ab, kmh || 120, tempRechnung, 0)) / kap * 100;
    const start = Number(daten.start_soc), ende = Number(daten.ende_soc);

    const blatt = fahrtenBlatt_();
    const zeile = SPALTEN_FAHRTEN.map(function () { return ''; });
    const setze = function (spalte, wert) { zeile[SPALTEN_FAHRTEN.indexOf(spalte)] = wert; };
    setze('erfasst', new Date()); setze('Route', daten.route); setze('Richtung', daten.richtung);
    setze('Start Lat', runde_(von.lat, 5)); setze('Start Lon', runde_(von.lon, 5)); setze('Ende Lat', runde_(nach.lat, 5)); setze('Ende Lon', runde_(nach.lon, 5));
    setze('km', runde_(km, 1)); setze('hm auf', Math.round(w.auf)); setze('hm ab', Math.round(w.ab));
    setze('Dauer h', minuten ? runde_(minuten / 60, 2) : '');
    setze('km/h verwendet', Math.round(kmh || 120));
    setze('Zusatzgewicht kg', 0);
    setze('Temp Ø', temp === null ? '' : runde_(temp, 1));
    setze('Akku Start %', start); setze('Akku Ende %', ende); setze('Akku erwartet %', Math.round(start - vorher));
    setze('verwenden', 'ja');
    setze('Notiz', normalisiereFormular_({ Notiz: von.name + ' → ' + nach.name + (daten.notiz ? ' · ' + daten.notiz : '') }).Notiz);
    setze('Quelle', daten.quelle);
    blatt.appendRow(zeile);
    SpreadsheetApp.flush();

    const kal = kalibriereUndVeroeffentliche_();
    return {
      ok: true,
      meldung: daten.quelle + ': ' + Math.round(start - ende) + ' % Akku für ' + Math.round(km) + ' km (' + von.name + ' → ' + nach.name + ').\n' +
        'Das Modell sagte bisher ' + Math.round(vorher) + ' % bei ' + Math.round(kmh || 120) + ' km/h' + (kmh ? '' : ' (angenommen)') +
        ', ' + Math.round(tempRechnung) + ' °C' + (temp === null ? ' (angenommen)' : '') + '.',
      kalibrierung: kal.text,
      warnung: kal.fehler || '',
      zeile: { von: von.name, nach: nach.name, km: Math.round(km), referenz: Math.round(start - ende), modell: Math.round(vorher), quelle: daten.quelle },
    };
  } finally {
    sperre.releaseLock();
  }
}

/** Stündliche Temperatur von Open-Meteo (kostenlos, ohne Schlüssel) zur nächstgelegenen Stunde; null, wenn nicht verfügbar. */
function temperaturBei_(lat, lon, iso) {
  const w = wetterBei_(lat, lon, iso);
  return w ? w.temp : null;
}

/**
 * Wetter zur nächstgelegenen Stunde bei Open-Meteo: { temp °C, wind km/h (10 m), richtung ° (woher), regen mm/h } oder null.
 * Vorhersage-Dienst reicht 5 Tage zurück; ältere Fahrten (GPX-Auswertung) aus dem Archiv. Kurz zwischengespeichert,
 * weil Start und Ende eines Stücks oft dieselbe Abfrage brauchen.
 */
function wetterBei_(lat, lon, iso) {
  try {
    const tag = new Date(iso).toISOString().slice(0, 10);
    const alt = Date.now() - new Date(iso).getTime() > 4 * 864e5;
    const felder = 'temperature_2m,wind_speed_10m,wind_direction_10m,precipitation';
    const url = alt
      ? 'https://archive-api.open-meteo.com/v1/archive?latitude=' + lat + '&longitude=' + lon + '&start_date=' + tag + '&end_date=' + tag + '&hourly=' + felder + '&timezone=UTC'
      : 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&hourly=' + felder + '&past_days=5&forecast_days=1&timezone=UTC';
    wetterBei_.cache = wetterBei_.cache || {};
    let j = wetterBei_.cache[url];
    if (!j) {
      const antwort = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      if (antwort.getResponseCode() !== 200) return null;
      j = wetterBei_.cache[url] = JSON.parse(antwort.getContentText());
    }
    const ziel = new Date(iso).getTime(), h = j.hourly;
    let beste = -1, abstand = Infinity;
    h.time.forEach(function (t, i) {
      const d = Math.abs(new Date(t + ':00Z').getTime() - ziel);
      if (d < abstand && h.temperature_2m[i] !== null) { abstand = d; beste = i; }
    });
    if (beste < 0 || abstand > 2 * 3600e3) return null;
    const zahl = function (x) { return x === null || x === undefined ? null : Number(x); };
    return { temp: zahl(h.temperature_2m[beste]), wind: zahl(h.wind_speed_10m && h.wind_speed_10m[beste]),
      richtung: zahl(h.wind_direction_10m && h.wind_direction_10m[beste]), regen: zahl(h.precipitation && h.precipitation[beste]) };
  } catch (e) {
    return null;
  }
}

/**
 * Gegenwind in km/h (positiv = von vorn, negativ = Rückenwind) für die Fahrt von A nach B, gemittelt über die Wetterwerte
 * an Start und Ende. Fahrtrichtung = Kurs von A nach B (grob, reicht für die Frage „hatte ich Gegenwind?"). Rein rechnerisch.
 */
function gegenwind_(lat1, lon1, lat2, lon2, wetter) {
  const rad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  const kurs = Math.atan2(y, x) / rad;   // wohin ich fahre, 0 = Nord
  const werte = (wetter || []).filter(function (w) { return w && isFinite(w.wind) && isFinite(w.richtung); })
    .map(function (w) { return w.wind * Math.cos((w.richtung - kurs) * rad); });   // Wind von vorn: woher = wohin
  return werte.length ? werte.reduce(function (a, b) { return a + b; }, 0) / werte.length : null;
}

/** Liest das Blatt „Fahrten", kalibriert (kalibriereZeilen_), trägt Ergebnisse und Status ein und veröffentlicht modell.json. */
function kalibriereUndVeroeffentliche_() {
  const blatt = fahrtenBlatt_();
  const aussortiert = sortiereDoppelteAus_(blatt);   // doppelte Messwerte nach „Fahrten aussortiert" (Christof 18.10.2026)
  const sp = spaltenIndex_(blatt);
  const werte = blatt.getLastRow() >= 2 ? blatt.getRange(2, 1, blatt.getLastRow() - 1, SPALTEN_FAHRTEN.length).getValues() : [];
  const feld = function (z, name) { return sp[name] ? z[sp[name] - 1] : ''; };

  // Schnitt je Route aus der Fahrzeit des Routendienstes (routes.json) – Grundlage fürs Reisetempo
  const routenTempo = {};
  try {
    const text = githubLies_('routes.json');
    if (text) JSON.parse(text).routen.forEach(function (r) {
      if (r.dauer_s > 0 && r.laenge_km > 0) routenTempo[r.id] = runde_(r.laenge_km / (r.dauer_s / 3600), 1);
    });
  } catch (e) { /* ohne Routen: Faktor bleibt 1 */ }

  const erg = kalibriereZeilen_(werte.map(function (z) {
    return {
      route: String(feld(z, 'Route')).trim(),
      km: feld(z, 'km'), hmAuf: feld(z, 'hm auf'), hmAb: feld(z, 'hm ab'), kmh: feld(z, 'km/h verwendet'),
      temp: feld(z, 'Temp Ø') === '' ? null : Number(feld(z, 'Temp Ø')), zusatzKg: feld(z, 'Zusatzgewicht kg'),
      start: feld(z, 'Akku Start %'), ende: feld(z, 'Akku Ende %'), quelle: feld(z, 'Quelle'),
      bordcomputer: feld(z, 'Ø km/h Bordcomputer'), dauer: feld(z, 'Dauer h') !== '',
      verwenden: feld(z, 'verwenden'), notiz: feld(z, 'Notiz'),
    };
  }), routenTempo);

  if (werte.length > 0) {
    blatt.getRange(2, sp['Verbrauch kWh'], erg.zeilen.length, 6).setValues(erg.zeilen.map(function (e) {
      if (!e.gueltig) return ['', '', '', '', '', ''];
      return [runde_(e.real, 2), runde_(e.a.fahrt, 2), runde_(e.a.hoehe, 2), runde_(e.a.heiz, 2), runde_(e.modellKwh, 2), runde_(e.abweichung, 1)];
    }));
    blatt.getRange(2, sp['Kalibrierung'], erg.zeilen.length, 1).setValues(erg.zeilen.map(function (e) { return [e.status]; }));
  }

  let fehler = '';
  try {
    githubSchreibe_('modell.json', JSON.stringify(erg.modell, null, 1), 'modell.json kalibriert: ' + erg.modell.kalibrierung.methode + ' (Apps Script v' + VERSION + ')');
  } catch (e) {
    fehler = 'Modell konnte nicht veröffentlicht werden: ' + e.message;
  }
  const text = (aussortiert ? aussortiert + ' doppelte Zeile(n) nach „' + BLATT_AUSSORTIERT + '" verschoben.\n' : '') + erg.text;
  return { modell: erg.modell, text: text, fehler: fehler };
}

function punkteBlattMitIndex_() {
  const blatt = tabelle_().getSheetByName(BLATT_PUNKTE);
  if (!blatt) throw new Error('Blatt „' + BLATT_PUNKTE + '" fehlt');
  spalteSicherstellen_(blatt, 'Straße');
  LEISTUNGEN.forEach(function (l) { spalteSicherstellen_(blatt, l.spalte); });
  return { blatt: blatt, sp: spaltenIndex_(blatt) };
}

/**
 * Bringt die Spalten in die Reihenfolge von SPALTEN_PUNKTE (ganze Spalten verschieben, Inhalte und
 * Prüfregeln wandern mit). Unbekannte eigene Spalten bleiben rechts. Gibt true zurück, wenn verschoben wurde.
 */
function ordneSpalten_(blatt) {
  let verschoben = false;
  for (let ziel = 1; ziel <= SPALTEN_PUNKTE.length; ziel++) {
    const koepfe = blatt.getRange(1, 1, 1, blatt.getLastColumn()).getValues()[0];
    const ist = koepfe.indexOf(SPALTEN_PUNKTE[ziel - 1]) + 1;
    if (ist === 0 || ist === ziel) continue;
    blatt.moveColumns(blatt.getRange(1, ist, blatt.getMaxRows(), 1), ziel);
    verschoben = true;
  }
  if (verschoben) SpreadsheetApp.flush();
  return verschoben;
}

// ---------------------------------------------------------------------------
// Leistungen je Station (Script v0.29.0, Christof 28.12.2026): Spalten „50 kW", „75 kW", „ab 100 kW" mit „ja".
// TomTom nennt, welche Leistungen es gibt, nicht wie viele Säulen davon. Klassen: 40–59, 60–99, ab 100 kW.
// ---------------------------------------------------------------------------

const LEISTUNGEN = [
  { spalte: '50 kW', wert: 50, ab: 40 },
  { spalte: '75 kW', wert: 75, ab: 60 },
  { spalte: 'ab 100 kW', wert: 100, ab: 100 },
];

/** CCS-Leistungen je Station laut TomTom, abgefragt am 27.12.2026 (p066 Tesla Savona: dort ohne Angabe). */
const TOMTOM_KW = {
  p001: [50], p002: [50], p004: [150], p005: [100], p006: [150, 400], p007: [180, 400], p008: [150], p009: [50],
  p010: [300], p011: [50, 75, 150], p012: [50, 75, 150], p013: [150, 300], p014: [150], p015: [300], p016: [50, 300],
  p017: [150, 300], p018: [300], p019: [150, 300], p022: [150], p023: [50, 300], p025: [75], p026: [300],
  p027: [150, 300, 400], p028: [200, 400], p029: [50, 300], p030: [150, 300], p031: [50, 300], p033: [50, 300],
  p036: [50, 75, 150], p037: [50, 75, 150], p038: [50, 300], p039: [50, 75, 150], p040: [50, 75, 150],
  p041: [50, 75, 150], p042: [50, 75, 150], p043: [50, 300], p044: [250], p045: [250], p046: [125], p047: [250],
  p048: [300], p049: [150], p050: [300], p051: [300], p052: [300], p053: [150, 300], p054: [130, 320], p055: [250],
  p056: [200, 400], p059: [150], p060: [400], p061: [300], p062: [250], p063: [130], p064: [125], p065: [250],
  p067: [50], p068: [400], p069: [150, 300], p070: [150], p071: [75], p072: [300], p073: [300], p074: [150, 300],
  p075: [100], p076: [100], p077: [100], p078: [100], p079: [100], p080: [100], p081: [100], p082: [100],
  p083: [100], p084: [100], p085: [100], p086: [100], p087: [400], p088: [100], p089: [100], p090: [100],
  p091: [125], p058: [150], p024: [150], p092: [150, 400], p093: [300],
};

/** Klasse einer Leistung (50, 75, 100) oder null darunter. */
function leistungsKlasse_(kw) {
  const passend = LEISTUNGEN.filter(function (l) { return kw >= l.ab; });
  return passend.length ? passend[passend.length - 1].wert : null;
}

/** Aus den drei Spalten (alles außer leer, „nein" und 0 gilt als ja); sind alle leer, aus der Spalte kW. */
function leistungenAus_(zellen, kw) {
  const ja = LEISTUNGEN.filter(function (l, i) {
    return ['', 'nein', '0', 'false'].indexOf(String(zellen[i] === undefined ? '' : zellen[i]).trim().toLowerCase()) === -1;
  }).map(function (l) { return l.wert; });
  if (ja.length) return ja;
  const klasse = kw ? leistungsKlasse_(kw) : null;
  return klasse ? [klasse] : [];
}

/** Neue Werte einer Zeile oder null, wenn dort schon etwas steht (von Hand Geändertes bleibt). */
function leistungsZeile_(id, zellen, kw) {
  if (zellen.some(function (z) { return String(z).trim() !== ''; })) return null;
  const tt = TOMTOM_KW[id];
  const klassen = tt ? tt.map(leistungsKlasse_) : leistungenAus_(zellen, kw);
  if (!klassen.some(function (k) { return k; })) return null;
  return {
    kw: tt ? Math.max.apply(null, tt) : kw,
    zellen: LEISTUNGEN.map(function (l) { return klassen.indexOf(l.wert) !== -1 ? 'ja' : ''; }),
  };
}

/** Wartung → „Leistungen eintragen": Blatt sichern, Spalten anlegen, leere Zeilen füllen, kW nach TomTom. */
function trageLeistungenEin_() {
  const t = punkteBlattMitIndex_();
  if (t.blatt.getLastRow() < 2) throw new Error('Keine Stationen im Blatt');
  if (ordneSpalten_(t.blatt)) t.sp = spaltenIndex_(t.blatt);
  const bereich = t.blatt.getRange(2, 1, t.blatt.getLastRow() - 1, t.blatt.getLastColumn());
  const aenderungen = [];
  bereich.getValues().forEach(function (z, i) {
    const id = String(z[t.sp.id - 1]).trim();
    if (!id) return;
    const altKw = zahlOderNull_(z[t.sp.kW - 1]);
    const neu = leistungsZeile_(id, LEISTUNGEN.map(function (l) { return z[t.sp[l.spalte] - 1]; }), altKw);
    if (neu) aenderungen.push({ zeile: i + 2, id: id, name: z[t.sp.Name - 1], altKw: altKw, neu: neu });
  });
  const ui = meldungsUi_();
  if (!aenderungen.length) {
    ui.alert('Leistungen', 'Nichts zu tun – überall steht schon etwas.', ui.ButtonSet.OK);
    return;
  }
  const sicherung = 'Ladepunkte Sicherung ' + Utilities.formatDate(new Date(), 'Europe/Zurich', 'yyyy-MM-dd HH.mm.ss');
  t.blatt.copyTo(t.blatt.getParent()).setName(sicherung);
  aenderungen.forEach(function (a) {
    LEISTUNGEN.forEach(function (l, i) { t.blatt.getRange(a.zeile, t.sp[l.spalte]).setValue(a.neu.zellen[i]); });
    if (a.neu.kw && a.neu.kw !== a.altKw) t.blatt.getRange(a.zeile, t.sp.kW).setValue(a.neu.kw);
  });
  SpreadsheetApp.flush();
  const kw = aenderungen.filter(function (a) { return a.neu.kw && a.neu.kw !== a.altKw; });
  ui.alert('Leistungen', aenderungen.length + ' Stationen eingetragen, vorher gesichert im Blatt „' + sicherung + '".' +
    (kw.length ? '\nkW nach TomTom geändert:\n' + kw.map(function (a) {
      return a.id + ' ' + a.name + ': ' + (a.altKw || 'leer') + ' → ' + a.neu.kw;
    }).join('\n') : ''), ui.ButtonSet.OK);
}

/** Hängt eine fehlende Spalte mit Kopf rechts an (z. B. „Straße" ab v0.16.0). */
function spalteSicherstellen_(blatt, name) {
  const breite = blatt.getLastColumn();
  const koepfe = blatt.getRange(1, 1, 1, breite).getValues()[0];
  if (koepfe.indexOf(name) !== -1) return;
  if (blatt.getMaxColumns() <= breite) blatt.insertColumnsAfter(breite, 1);
  blatt.getRange(1, breite + 1).setValue(name).setFontWeight('bold');
  SpreadsheetApp.flush();
}

function findeZeile_(blatt, sp, id) {
  if (blatt.getLastRow() < 2) return 0;
  const ids = blatt.getRange(2, sp.id, blatt.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === id) return i + 2;
  return 0;
}

function liesPunkt_(id) {
  const t = punkteBlattMitIndex_();
  const zeile = findeZeile_(t.blatt, t.sp, id);
  if (!zeile) return null;
  const z = t.blatt.getRange(zeile, 1, 1, t.blatt.getLastColumn()).getValues()[0];
  const f = function (name) { const v = z[t.sp[name] - 1]; return v === null || v === undefined ? '' : v; };
  return {
    id: id, link: String(f('Maps-Link')), Adresse: String(f('Adresse')), Name: String(f('Name')),
    Betreiber: String(f('Betreiber')), kW: f('kW') === '' ? '' : Number(f('kW')), Anzahl: f('Anzahl') === '' ? '' : Number(f('Anzahl')),
    Richtung: String(f('Richtung')) || 'beide', Favorit: String(f('Favorit')) === 'ja', Notiz: String(f('Notiz')),
    'Straße': String(f('Straße')),
  };
}

/**
 * Vorbelegung für „Hinzufügen" aus der Adresse (…/exec?neu=1&link=…&name=…&betreiber=…&kw=…&anzahl=…),
 * z. B. „Übernehmen" einer Station aus den Bundesdaten in der App. Nur Text und ganze Zahlen.
 */
function vorbelegungNeu_(p) {
  const text = function (v, max) { return String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); };
  const ganz = function (v, max) { const s = String(v || '').trim(); return /^\d{1,4}$/.test(s) && Number(s) >= 1 && Number(s) <= max ? s : ''; };
  return {
    link: text(p.link, 500), Name: text(p.name, 120), Betreiber: text(p.betreiber, 60),
    kW: ganz(p.kw, 1000), Anzahl: ganz(p.anzahl, 99), Richtung: 'beide',
    uebernommen: !!(p.name || p.betreiber),
  };
}

/** Prüft die Formulareingaben; gibt einen Fehlertext oder '' zurück. */
function pruefeFormular_(d, neu) {
  if (!d || typeof d !== 'object') return 'Keine Daten übermittelt.';
  if (neu && !istMapsLink_(String(d.link || '').trim())) {
    return 'Bitte einen Google-Maps-Link einfügen (https://maps.app.goo.gl/… oder https://www.google.com/maps/…).';
  }
  if (!neu && !/^p\d{1,5}$/.test(String(d.id || ''))) return 'Ungültige id.';
  const kw = String(d.kW === undefined || d.kW === null ? '' : d.kW).trim();
  if (kw !== '' && !(Number(kw) > 0 && Number(kw) <= 1000)) return 'Leistung bitte als Zahl zwischen 1 und 1000 kW.';
  const anzahl = String(d.Anzahl === undefined || d.Anzahl === null ? '' : d.Anzahl).trim();
  if (anzahl !== '' && !(Number.isInteger(Number(anzahl)) && Number(anzahl) >= 1 && Number(anzahl) <= 99)) {
    return 'Ladepunkte bitte als ganze Zahl zwischen 1 und 99.';
  }
  if (d.Richtung && RICHTUNGEN.indexOf(d.Richtung) === -1) return 'Unbekannte Richtung.';
  return '';
}

/** Formularwerte → Zellwerte. Text, der mit = + - @ beginnt, wird als Text markiert (keine Formel). */
function normalisiereFormular_(d) {
  const text = function (v, max) {
    let s = String(v === undefined || v === null ? '' : v).trim().slice(0, max);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return s;
  };
  const zahl = function (v) { const s = String(v === undefined || v === null ? '' : v).trim(); return s === '' ? '' : Number(s); };
  return {
    Name: text(d.Name, 120), Betreiber: text(d.Betreiber, 60), kW: zahl(d.kW), Anzahl: zahl(d.Anzahl),
    Richtung: RICHTUNGEN.indexOf(d.Richtung) !== -1 ? d.Richtung : 'beide',
    Favorit: d.Favorit === true || d.Favorit === 'ja' ? 'ja' : '',
    Notiz: text(d.Notiz, 500),
    'Straße': text(d['Straße'], 40),
  };
}

/** Nächste freie id nach der höchsten vorhandenen: p047 → p048. Lücken werden nicht neu vergeben. */
function naechsteId_(ids) {
  let max = 0;
  ids.forEach(function (id) { const m = String(id).match(/^p(\d+)$/); if (m) max = Math.max(max, Number(m[1])); });
  return 'p' + ('00' + (max + 1)).slice(-Math.max(3, String(max + 1).length));
}

/** Nächstgelegene bestehende Station mit Abstand in Metern, oder null, wenn keine Koordinaten vorhanden sind. */
function naechsteStation_(bestehende, lat, lon) {
  let beste = null;
  bestehende.forEach(function (b) {
    if (b.lat === '' || b.lon === '' || b.lat === null || b.lat === undefined) return;
    const m = haversine_(Number(b.lat), Number(b.lon), lat, lon) * 1000;
    if (!beste || m < beste.abstand_m) beste = { id: b.id, name: b.name, abstand_m: Math.round(m) };
  });
  return beste;
}

function geloeschteIds_() {
  const archiv = tabelle_().getSheetByName(BLATT_GELOESCHT);
  if (!archiv || archiv.getLastRow() < 2) return [];
  return archiv.getRange(2, 1, archiv.getLastRow() - 1, 1).getValues().map(function (z) { return String(z[0]).trim(); });
}

/** Kurzfassung eines exportierten Punktes für die Rückmeldung im Formular. */
function punktAusExport_(json, id) {
  if (!json) return null;
  const p = json.punkte.filter(function (x) { return x.id === id; })[0];
  if (!p) return null;
  const namen = {};
  json.routen.forEach(function (r) { namen[r.id] = r.name; });
  return {
    id: p.id, name: p.name, adresse: p.adresse, betreiber: p.betreiber,
    zuordnung: p.zuordnung.map(function (z) {
      return { route: namen[z.route] || z.route, km: Math.round(z.km), quer_km: z.quer_km, strasse: z.strasse, raststaette: z.raststaette };
    }),
  };
}

// ---------------------------------------------------------------------------
// Zugänge — Geheimnisse per Eingabedialog in die Script Properties, nie ins Sheet.
// ---------------------------------------------------------------------------

function orsSchluesselHinterlegen() { hinterlegeGeheimnis_('ORS_API_KEY', 'OpenRouteService-Schlüssel'); }
function githubTokenHinterlegen() { hinterlegeGeheimnis_('GITHUB_TOKEN', 'GitHub-Token'); }

function hinterlegeGeheimnis_(schluessel, bezeichnung) {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const hinweis = props.getProperty(schluessel) ? 'Es ist bereits ein Wert hinterlegt — ein neuer ersetzt ihn.\n\n' : '';
  const antwort = ui.prompt(bezeichnung + ' hinterlegen',
    hinweis + 'Wert einfügen. Er wird nur in den Script Properties gespeichert, nicht im Sheet und nicht im Repo.',
    ui.ButtonSet.OK_CANCEL);
  if (antwort.getSelectedButton() !== ui.Button.OK) return;

  const wert = antwort.getResponseText().trim();
  if (!wert) { ui.alert('Kein Wert eingegeben — nichts geändert.'); return; }
  props.setProperty(schluessel, wert);
  ui.alert(bezeichnung + ' gespeichert (' + wert.length + ' Zeichen).');
}

// ---------------------------------------------------------------------------
// setup() — legt beide Blätter an, übernimmt das alte Blatt einmalig. Idempotent.
// ---------------------------------------------------------------------------

function setup() {
  const ss = tabelle_();
  const meldungen = [];

  const punkte = blattMitKoepfen_(ss, BLATT_PUNKTE, SPALTEN_PUNKTE, meldungen);
  const routen = blattMitKoepfen_(ss, BLATT_ROUTEN, SPALTEN_ROUTEN, meldungen);

  // Ladepunkte: nur befüllen, solange das Blatt noch keine Datenzeilen hat.
  if (punkte.getLastRow() < 2) {
    const anzahl = importiereAltblatt_(ss, punkte);
    if (anzahl > 0) {
      meldungen.push(anzahl + ' Ladepunkte aus dem alten Blatt übernommen, altes Blatt heißt jetzt „' + BLATT_SICHERUNG + '".');
    } else {
      punkte.appendRow(punkteZeile_({ id: 'p001', Name: 'Beispiel – Zeile löschen oder überschreiben', Betreiber: 'Ionity', kW: 350, Anzahl: 6, Richtung: 'beide', Notiz: 'Coop, McDonald\'s' }));
      meldungen.push('Beispielzeile in „' + BLATT_PUNKTE + '" angelegt.');
    }
  }

  // Routen: die drei Stammstrecken, nur wenn das Blatt noch leer ist.
  if (routen.getLastRow() < 2) {
    routen.getRange(2, 1, STAMMSTRECKEN.length, STAMMSTRECKEN[0].length).setValues(STAMMSTRECKEN);
    meldungen.push('Drei Stammstrecken in „' + BLATT_ROUTEN + '" eingetragen.');
  }

  setzeValidierungen_(punkte);

  if (meldungen.length === 0) meldungen.push('Alles war schon eingerichtet — nichts geändert.');
  const ui = meldungsUi_();
  ui.alert('Setup v' + VERSION, meldungen.join('\n'), ui.ButtonSet.OK);
}

/**
 * Gleicht das Blatt „Routen" mit STAMMSTRECKEN ab: fehlende Zeilen anhängen, abweichende
 * Name/Start/Via/Ziel überschreiben, Routen aus ROUTEN_ENTFERNT löschen. Idempotent.
 * Länge, Fahrzeit und Stand bleiben unberührt — berechneRouten() erkennt die geänderte Eingabe.
 */
function routenVorgabenUebernehmen() {
  const ui = meldungsUi_();
  const blatt = tabelle_().getSheetByName(BLATT_ROUTEN);
  if (!blatt) { ui.alert('Routen-Vorgaben', 'Blatt „' + BLATT_ROUTEN + '" fehlt — zuerst Setup ausführen.', ui.ButtonSet.OK); return; }
  const sp = spaltenIndex_(blatt);
  const meldungen = [];

  for (let z = blatt.getLastRow(); z >= 2; z--) {
    const id = String(blatt.getRange(z, sp.id).getValue()).trim();
    if (ROUTEN_ENTFERNT.indexOf(id) !== -1) { blatt.deleteRow(z); meldungen.push('entfernt: ' + id); }
  }

  const werte = blatt.getLastRow() >= 2 ? blatt.getRange(2, 1, blatt.getLastRow() - 1, blatt.getLastColumn()).getValues() : [];
  STAMMSTRECKEN.forEach(function (s) {
    const soll = { id: s[0], Name: s[1], Start: s[2], Via: s[3], Ziel: s[4] };
    let index = -1;
    werte.forEach(function (z, i) { if (String(z[sp.id - 1]).trim() === s[0]) index = i; });

    if (index === -1) {
      const zeile = blatt.getLastRow() + 1;
      Object.keys(soll).forEach(function (k) { schreibeText_(blatt, zeile, sp[k], soll[k]); });
      meldungen.push('neu: ' + s[0]);
      return;
    }
    const geaendert = Object.keys(soll).filter(function (k) { return String(werte[index][sp[k] - 1]).trim() !== soll[k]; });
    geaendert.forEach(function (k) { schreibeText_(blatt, index + 2, sp[k], soll[k]); });
    if (geaendert.length > 0) meldungen.push(s[0] + ': ' + geaendert.join(', ') + ' aktualisiert');
  });

  if (meldungen.length === 0) meldungen.push('Alles entsprach schon den Vorgaben — nichts geändert.');
  ui.alert('Routen-Vorgaben v' + VERSION, meldungen.join('\n'), ui.ButtonSet.OK);
}

/** Schreibt als reinen Text, damit „46.2,8.0" im deutschen Gebietsschema nicht als Zahl gelesen wird. */
function schreibeText_(blatt, zeile, spalte, wert) {
  blatt.getRange(zeile, spalte).setNumberFormat('@').setValue(wert);
}

/**
 * Holt oder erzeugt ein Blatt und setzt die Spaltenköpfe.
 * Bestehende, abweichende Köpfe werden nicht überschrieben, nur gemeldet.
 */
function blattMitKoepfen_(ss, name, koepfe, meldungen) {
  let blatt = ss.getSheetByName(name);
  if (!blatt) {
    blatt = ss.insertSheet(name);
    meldungen.push('Blatt „' + name + '" angelegt.');
  }

  const vorhanden = blatt.getRange(1, 1, 1, koepfe.length).getValues()[0];
  const leer = vorhanden.every(function (w) { return w === ''; });
  const gleich = vorhanden.every(function (w, i) { return w === koepfe[i]; });

  if (leer) {
    blatt.getRange(1, 1, 1, koepfe.length).setValues([koepfe]).setFontWeight('bold');
    blatt.setFrozenRows(1);
  } else if (!gleich) {
    meldungen.push('Achtung: Spaltenköpfe in „' + name + '" weichen ab — nicht verändert.');
  }
  return blatt;
}

/**
 * Sucht ein Blatt mit Maps-Links in Spalte A (das ursprüngliche Blatt ohne Köpfe)
 * und übernimmt dessen Zeilen: A → Maps-Link, B → Notiz, C → Richtung.
 * Leerzeilen fallen weg. Das Blatt bleibt als Sicherung erhalten.
 * Gibt die Zahl der übernommenen Zeilen zurück.
 */
function importiereAltblatt_(ss, punkte) {
  const kandidaten = ss.getSheets().filter(function (b) {
    return [BLATT_PUNKTE, BLATT_ROUTEN, BLATT_SICHERUNG].indexOf(b.getName()) === -1;
  });

  for (let k = 0; k < kandidaten.length; k++) {
    const blatt = kandidaten[k];
    if (blatt.getLastRow() === 0) continue;

    const werte = blatt.getRange(1, 1, blatt.getLastRow(), Math.max(3, blatt.getLastColumn())).getValues();
    const zeilen = [];

    werte.forEach(function (w) {
      const link = String(w[0]).trim();
      if (!istMapsLink_(link)) return;
      const nr = zeilen.length + 1;
      const id = 'p' + ('00' + nr).slice(-3);
      const richtungText = String(w[2]).trim();
      const richtung = richtungAusAltText_(richtungText);
      const status = (richtungText && richtung === 'beide') ? 'Richtung unklar: ' + richtungText : '';
      zeilen.push(punkteZeile_({ id: id, 'Maps-Link': link, Richtung: richtung, Notiz: String(w[1]).trim(), Status: status }));
    });

    if (zeilen.length === 0) continue;

    punkte.getRange(2, 1, zeilen.length, SPALTEN_PUNKTE.length).setValues(zeilen);
    if (!ss.getSheetByName(BLATT_SICHERUNG)) blatt.setName(BLATT_SICHERUNG);
    return zeilen.length;
  }
  return 0;
}

function istMapsLink_(text) {
  return /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps)/i.test(text);
}

/**
 * Übersetzt die alte Fahrtrichtungs-Angabe:
 * „Morges-Neuenrade" → hin (Fahrt ab Morges), „Neuenrade-Morges" → rueck, sonst beide.
 */
function richtungAusAltText_(text) {
  const t = String(text || '').toLowerCase().replace(/\s+/g, '').replace(/–/g, '-');
  if (/^morges-/.test(t)) return 'hin';
  if (/-morges$/.test(t)) return 'rueck';
  return 'beide';
}

// ---------------------------------------------------------------------------
// aufloeseLinks() — ergänzt Name, Adresse, Koordinaten und Betreiber aus dem Maps-Link.
// Gefüllte Felder bleiben unangetastet, die Spalte „Notiz" wird nie gelesen oder geschrieben.
// ---------------------------------------------------------------------------

// Teilstring im Maps-Namen (klein geschrieben) → Betreiber. Erster Treffer gewinnt.
const BETREIBER_MUSTER = [
  ['enbw', 'EnBW'], ['ionity', 'Ionity'], ['tesla', 'Tesla'], ['amag', 'AMAG'], ['porsche', 'Porsche'],
  ['fastned', 'Fastned'], ['allego', 'Allego'], ['aral', 'Aral pulse'], ['shell', 'Shell Recharge'],
  ['gofast', 'GOFAST'], ['swisscharge', 'Swisscharge'], ['electra', 'Electra'], ['atlante', 'Atlante'],
  ['free to x', 'Free To X'], ['ewiva', 'Ewiva'], ['be charge', 'Be Charge'], ['e.on', 'E.ON'],
  ['totalenergies', 'TotalEnergies'], ['lidl', 'Lidl'], ['kaufland', 'Kaufland'], ['ewe go', 'EWE Go'], ['migrol', 'Migrol'],
];

const STATUS_FEHLER_PRAEFIX = 'nicht auflösbar';
const MAX_LAUFZEIT_MS = 5 * 60 * 1000; // Reserve zur Sechs-Minuten-Grenze

function aufloeseLinks() {
  const ui = meldungsUi_();
  const blatt = tabelle_().getSheetByName(BLATT_PUNKTE);
  if (!blatt || blatt.getLastRow() < 2) {
    ui.alert('Links auflösen', 'Blatt „' + BLATT_PUNKTE + '" fehlt oder ist leer — zuerst Setup ausführen.', ui.ButtonSet.OK);
    return;
  }

  const sp = spaltenIndex_(blatt);
  const werte = blatt.getRange(2, 1, blatt.getLastRow() - 1, blatt.getLastColumn()).getValues();
  const start = Date.now();
  const bilanz = { ergaenzt: 0, fehler: 0, vollstaendig: 0, abgebrochen: false };

  for (let i = 0; i < werte.length; i++) {
    if (Date.now() - start > MAX_LAUFZEIT_MS) { bilanz.abgebrochen = true; break; }

    const z = werte[i];
    const zeile = i + 2;
    const feld = function (name) { return z[sp[name] - 1]; };
    const setze = function (name, wert) { blatt.getRange(zeile, sp[name]).setValue(wert); };

    const link = String(feld('Maps-Link')).trim();
    if (!link) continue;

    const fehltName = feld('Name') === '';
    const fehltKoord = feld('Lat') === '' || feld('Lon') === '';
    const fehltAdresse = feld('Adresse') === '';
    const fehltBetreiber = feld('Betreiber') === '';
    if (!fehltName && !fehltKoord && !fehltAdresse && !fehltBetreiber) { bilanz.vollstaendig++; continue; }

    try {
      let lat = feld('Lat');
      let lon = feld('Lon');
      let linkName = '';
      let ausAdresse = false;

      if (fehltName || fehltKoord) {
        const info = linkInfo_(link);
        if (info.lat === null) throw new Error('weder Koordinaten noch genaue Adresse im Link gefunden');
        linkName = info.name;
        if (fehltKoord) {
          ausAdresse = !!info.ausAdresse;
          lat = runde_(info.lat, 6);
          lon = runde_(info.lon, 6);
          setze('Lat', lat);
          setze('Lon', lon);
        }
      }

      let ort = '';
      if (fehltAdresse || fehltName) {
        const geo = adresseZuKoordinate_(Number(lat), Number(lon));
        ort = geo.ort;
        if (fehltAdresse && geo.adresse) setze('Adresse', geo.adresse);
      }

      const name = fehltName ? nameMitOrt_(linkName || 'Ladepunkt', ort) : feld('Name');
      if (fehltName) setze('Name', name);

      if (fehltBetreiber) {
        const betreiber = betreiberAusName_(name);
        if (betreiber) setze('Betreiber', betreiber);
      }

      if (String(feld('Status')).indexOf(STATUS_FEHLER_PRAEFIX) === 0) setze('Status', '');
      if (ausAdresse) setze('Status', STATUS_AUS_ADRESSE);
      bilanz.ergaenzt++;
    } catch (e) {
      setze('Status', STATUS_FEHLER_PRAEFIX + ': ' + e.message);
      bilanz.fehler++;
    }
  }

  const text = [
    bilanz.ergaenzt + ' Zeilen ergänzt',
    bilanz.vollstaendig + ' Zeilen waren schon vollständig',
    bilanz.fehler + ' Zeilen nicht auflösbar (siehe Spalte Status)',
  ];
  if (bilanz.abgebrochen) text.push('\nZeitlimit erreicht — bitte „Links auflösen" noch einmal starten.');
  ui.alert('Links auflösen v' + VERSION, text.join('\n'), ui.ButtonSet.OK);
}

/** Spaltenkopf → Spaltennummer (1-basiert). */
function spaltenIndex_(blatt) {
  const koepfe = blatt.getRange(1, 1, 1, blatt.getLastColumn()).getValues()[0];
  const index = {};
  koepfe.forEach(function (k, i) { if (k !== '') index[k] = i + 1; });
  return index;
}

/**
 * Folgt Weiterleitungen einzeln (followRedirects: false) bis zu einer Maps-URL mit Inhalt.
 * Eine Zustimmungsseite von Google wird über ihren continue-Parameter übersprungen.
 */
function folgeWeiterleitungen_(url) {
  let aktuell = url;
  for (let schritt = 0; schritt < 6; schritt++) {
    if (/consent\.google\./.test(aktuell)) {
      const weiter = aktuell.match(/[?&]continue=([^&]+)/);
      if (!weiter) throw new Error('Google-Zustimmungsseite ohne Weiterleitung');
      aktuell = decodeURIComponent(weiter[1]);
      continue;
    }
    if (/\/maps\/(place|dir|search)\//.test(aktuell) || /!3d-?\d/.test(aktuell)) return aktuell;

    const antwort = UrlFetchApp.fetch(aktuell, { followRedirects: false, muteHttpExceptions: true });
    const code = antwort.getResponseCode();
    if (code < 300 || code >= 400) return aktuell;
    const kopf = antwort.getAllHeaders();
    const ziel = kopf.Location || kopf.location;
    if (!ziel) return aktuell;
    aktuell = Array.isArray(ziel) ? ziel[0] : ziel;
  }
  return aktuell;
}

/**
 * Liest Name und Koordinaten aus einer aufgelösten Maps-URL.
 * Vorrang haben die Paare !3d<lat>!4d<lon> (exakter Ort), danach @lat,lon oder q=lat,lon.
 * Gibt { name, lat, lon } zurück; lat/lon sind null, wenn nichts gefunden wurde.
 */
function werteMapsUrlAus_(url) {
  const u = String(url);
  let name = '';
  const mName = u.match(/\/maps\/place\/([^\/@?]+)/);
  if (mName) {
    try { name = decodeURIComponent(mName[1].replace(/\+/g, ' ')).trim(); } catch (e) { name = ''; }
  }

  const paare = [];
  const muster = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g;
  let treffer;
  while ((treffer = muster.exec(u)) !== null) paare.push(treffer);
  if (paare.length > 0) {
    const letztes = paare[paare.length - 1];
    return { name: name, lat: Number(letztes[1]), lon: Number(letztes[2]) };
  }

  // query= aus „Übernehmen" in der App (…/maps/search/?api=1&query=lat,lon)
  const ersatz = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || u.match(/[?&](?:q|query)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i);
  if (ersatz) return { name: name, lat: Number(ersatz[1]), lon: Number(ersatz[2]) };

  // Neueres Teilen-Format ohne Koordinaten: „Name, Straße Nr, PLZ Ort, Land"
  const teile = name.split(',');
  if (teile.length >= 2 && /\d/.test(name)) {
    const ersterIstAdresse = /\d/.test(teile[0]);
    return {
      name: ersterIstAdresse ? name : teile[0].trim(),
      lat: null, lon: null,
      adresse: ersterIstAdresse ? name : teile.slice(1).join(',').trim(),
    };
  }
  return { name: name, lat: null, lon: null };
}

const STATUS_AUS_ADRESSE = 'Koordinaten aus Adresse';

/** Fehlen Koordinaten, wird die Adresse aus dem Link geokodiert – nur wenn mindestens straßengenau, sonst bleibt lat null. */
function koordinatenAusAdresse_(info) {
  if (info.lat !== null || !info.adresse) return info;
  const antwort = Maps.newGeocoder().setLanguage('de').geocode(info.adresse);
  const erstes = antwort.status === 'OK' && antwort.results && antwort.results[0];
  if (!erstes || erstes.geometry.location_type === 'APPROXIMATE') return info;
  info.lat = erstes.geometry.location.lat;
  info.lon = erstes.geometry.location.lng;
  info.ausAdresse = true;
  return info;
}

function linkInfo_(link) {
  return koordinatenAusAdresse_(werteMapsUrlAus_(folgeWeiterleitungen_(link)));
}

/** Rückwärts-Geokodierung über den eingebauten Maps-Dienst (kein Schlüssel nötig). */
function adresseZuKoordinate_(lat, lon) {
  const antwort = Maps.newGeocoder().setLanguage('de').reverseGeocode(lat, lon);
  if (antwort.status !== 'OK' || !antwort.results || antwort.results.length === 0) return { adresse: '', ort: '' };
  const erstes = antwort.results[0];
  let ort = '';
  (erstes.address_components || []).forEach(function (k) {
    if (!ort && k.types.indexOf('locality') !== -1) ort = k.long_name;
  });
  return { adresse: erstes.formatted_address || '', ort: ort };
}

/** Hängt den Ort an, damit gleichnamige Stationen („EnBW Ladestation") unterscheidbar sind. */
function nameMitOrt_(name, ort) {
  if (!ort || name.toLowerCase().indexOf(ort.toLowerCase()) !== -1) return name;
  return name + ' ' + ort;
}

function betreiberAusName_(name) {
  const n = String(name || '').toLowerCase();
  for (let i = 0; i < BETREIBER_MUSTER.length; i++) {
    if (n.indexOf(BETREIBER_MUSTER[i][0]) !== -1) return BETREIBER_MUSTER[i][1];
  }
  return '';
}

function runde_(zahl, stellen) {
  const f = Math.pow(10, stellen);
  return Math.round(zahl * f) / f;
}

// ---------------------------------------------------------------------------
// bereinigePunkte() — auf Christofs Wunsch (15.09.2026): ausdrücklich genannte
// Stationen entfernen, Dubletten (≤ 25 m) zusammenführen. Zeigt vorher, was passiert,
// und handelt erst nach Bestätigung. Ein zweiter Lauf findet nichts mehr.
// Einzige Ausnahme von der Notiz-Regel: bei Dubletten werden die Notizen vereinigt.
// ---------------------------------------------------------------------------

// Sicherung über den Namen, damit nie eine falsche Zeile mit gleicher id gelöscht wird.
const ENTFERNEN = [{ id: 'p003', nameEnthaelt: 'Porsche Destination' }];
const DUBLETTE_MAX_M = 25;

/** Menüpunkt: zeigt den Plan und fragt nach. */
function bereinigePunkte() { bereinigeIntern_('menue'); }

/** modus: 'menue' (mit Rückfrage), 'vorschau' (nur anzeigen), 'ausfuehren' (ohne Rückfrage, für den Editor). */
function bereinigeIntern_(modus) {
  const ui = meldungsUi_();
  const blatt = tabelle_().getSheetByName(BLATT_PUNKTE);
  if (!blatt || blatt.getLastRow() < 2) {
    ui.alert('Punkte bereinigen', 'Blatt „' + BLATT_PUNKTE + '" fehlt oder ist leer.', ui.ButtonSet.OK);
    return;
  }
  const sp = spaltenIndex_(blatt);
  const zeilen = blatt.getRange(2, 1, blatt.getLastRow() - 1, blatt.getLastColumn()).getValues().map(function (z, i) {
    const feld = function (name) { return z[sp[name] - 1]; };
    return {
      zeile: i + 2, id: String(feld('id')).trim(), name: String(feld('Name')), lat: feld('Lat'), lon: feld('Lon'),
      notiz: String(feld('Notiz')), favorit: String(feld('Favorit')), richtung: String(feld('Richtung')),
      betreiber: feld('Betreiber'), kw: feld('kW'), anzahl: feld('Anzahl'),
    };
  });

  const plan = planeBereinigung_(zeilen);
  if (plan.loeschen.length === 0) {
    ui.alert('Punkte bereinigen v' + VERSION, 'Nichts zu tun — keine Dubletten, nichts zu entfernen.', ui.ButtonSet.OK);
    return;
  }
  if (modus === 'vorschau') {
    ui.alert('Punkte bereinigen v' + VERSION + ' — Vorschau, nichts geändert', plan.beschreibung.join('\n'), ui.ButtonSet.OK);
    return;
  }
  if (modus === 'menue') {
    const antwort = ui.alert('Punkte bereinigen v' + VERSION, plan.beschreibung.join('\n') + '\n\nAusführen?', ui.ButtonSet.YES_NO);
    if (antwort !== ui.Button.YES) return;
  } else {
    console.log('Ausführung ohne Rückfrage:\n' + plan.beschreibung.join('\n'));
  }

  // Erst Felder der verbleibenden Zeilen ändern, dann von unten nach oben löschen.
  plan.aenderungen.forEach(function (a) {
    Object.keys(a.felder).forEach(function (f) { blatt.getRange(a.zeile, sp[f]).setValue(a.felder[f]); });
  });
  plan.loeschen.slice().sort(function (x, y) { return y - x; }).forEach(function (z) { blatt.deleteRow(z); });

  ui.alert('Punkte bereinigen v' + VERSION, plan.loeschen.length + ' Zeilen gelöscht, ' + plan.aenderungen.length + ' Zeilen ergänzt.', ui.ButtonSet.OK);
}

/**
 * Plant die Bereinigung, ohne etwas zu schreiben (testbar).
 * zeilen: [{ zeile, id, name, lat, lon, notiz, favorit, richtung, betreiber, kw, anzahl }]
 * Gibt { loeschen: [Zeilennummern], aenderungen: [{ zeile, felder }], beschreibung: [Text] } zurück.
 */
function planeBereinigung_(zeilen) {
  const loeschen = [], aenderungen = [], beschreibung = [];
  const weg = {};

  zeilen.forEach(function (z) {
    ENTFERNEN.forEach(function (e) {
      if (z.id === e.id && z.name.indexOf(e.nameEnthaelt) !== -1 && !weg[z.zeile]) {
        weg[z.zeile] = true;
        loeschen.push(z.zeile);
        beschreibung.push('Löschen: ' + z.id + ' ' + z.name);
      }
    });
  });

  for (let i = 0; i < zeilen.length; i++) {
    const a = zeilen[i];
    if (weg[a.zeile] || a.lat === '' || a.lon === '') continue;
    const neu = { Notiz: a.notiz, Favorit: a.favorit, Richtung: a.richtung, Betreiber: a.betreiber, kW: a.kw, Anzahl: a.anzahl };

    for (let j = i + 1; j < zeilen.length; j++) {
      const b = zeilen[j];
      if (weg[b.zeile] || b.lat === '' || b.lon === '') continue;
      if (haversine_(Number(a.lat), Number(a.lon), Number(b.lat), Number(b.lon)) * 1000 > DUBLETTE_MAX_M) continue;

      weg[b.zeile] = true;
      loeschen.push(b.zeile);
      neu.Notiz = vereinigeNotizen_(neu.Notiz, b.notiz);
      if (b.favorit === 'ja') neu.Favorit = 'ja';
      if (neu.Richtung !== b.richtung) neu.Richtung = 'beide';
      if (neu.Betreiber === '') neu.Betreiber = b.betreiber;
      if (neu.kW === '') neu.kW = b.kw;
      if (neu.Anzahl === '') neu.Anzahl = b.anzahl;
      beschreibung.push('Zusammenführen: ' + b.id + ' → ' + a.id + ' (' + a.name + ')');
    }

    const felder = {};
    const alt = { Notiz: a.notiz, Favorit: a.favorit, Richtung: a.richtung, Betreiber: a.betreiber, kW: a.kw, Anzahl: a.anzahl };
    Object.keys(neu).forEach(function (k) { if (neu[k] !== alt[k]) felder[k] = neu[k]; });
    if (Object.keys(felder).length > 0) aenderungen.push({ zeile: a.zeile, id: a.id, felder: felder });
  }

  return { loeschen: loeschen, aenderungen: aenderungen, beschreibung: beschreibung };
}

/** Vereinigt kommagetrennte Notizen ohne Wiederholung, Reihenfolge bleibt erhalten. */
function vereinigeNotizen_(a, b) {
  const teile = [], gesehen = {};
  [a, b].forEach(function (t) {
    String(t || '').split(',').forEach(function (s) {
      const x = s.trim();
      if (x && !gesehen[x.toLowerCase()]) { gesehen[x.toLowerCase()] = true; teile.push(x); }
    });
  });
  return teile.join(', ');
}

// ---------------------------------------------------------------------------
// berechneRouten() — holt jede Route samt Höhen von OpenRouteService, rechnet
// kumulierte Kilometer und Höhenmeter, dünnt aus und legt die Linie als
// linien/<id>.json im Repo ab, aus dem exportJson() später liest.
// ---------------------------------------------------------------------------

const ORS_URL = 'https://api.openrouteservice.org/v2/directions/driving-car/geojson';
const ERDRADIUS_KM = 6371.0088;
const AUSDUENNUNG_KM = 0.25;
const AUSDUENNUNG_HM = 10;
const FANGRADIUS_M = 2000; // so weit darf ORS einen Punkt zur nächsten Straße verschieben
const MAX_START_NEUE_ROUTE_MS = 3 * 60 * 1000; // danach keine neue Route mehr beginnen (Verlauf und Export brauchen noch Zeit)

const GITHUB_REPO = 'obitusde/ladeplanung';
const GITHUB_BRANCH = 'main';
const LINIEN_ORDNER = 'linien';

/** Berechnet nur Routen, deren Start/Via/Ziel sich geändert haben oder die noch fehlen. */
function berechneRouten() { berechneRoutenIntern_(false); }

/** Berechnet alle Routen neu. */
function berechneRoutenNeu() { berechneRoutenIntern_(true); }

function berechneRoutenIntern_(erzwingen) {
  const ui = meldungsUi_();
  const ss = tabelle_();
  const props = PropertiesService.getScriptProperties();
  const schluessel = props.getProperty('ORS_API_KEY');
  if (!schluessel || !props.getProperty('GITHUB_TOKEN')) {
    ui.alert('Routen berechnen', 'Es fehlen Zugänge: ORS_API_KEY und GITHUB_TOKEN müssen in den Skripteigenschaften stehen.', ui.ButtonSet.OK);
    return;
  }
  const blatt = ss.getSheetByName(BLATT_ROUTEN);
  if (!blatt || blatt.getLastRow() < 2) {
    ui.alert('Routen berechnen', 'Blatt „' + BLATT_ROUTEN + '" fehlt oder ist leer — zuerst Setup ausführen.', ui.ButtonSet.OK);
    return;
  }

  const speicher = speicherOeffnen_();
  const meldungen = ergaenzeRoutenAusLinks_(blatt); // Zeilen nur mit Maps-Link → Start/Via/Ziel, Name, id
  const sp = spaltenIndex_(blatt);
  const werte = blatt.getRange(2, 1, blatt.getLastRow() - 1, blatt.getLastColumn()).getValues();
  const start = Date.now();
  let abgebrochen = false;

  for (let i = 0; i < werte.length; i++) {
    const z = werte[i];
    const zeile = i + 2;
    const feld = function (name) { return String(z[sp[name] - 1]).trim(); };
    const setze = function (name, wert) { blatt.getRange(zeile, sp[name]).setValue(wert); };

    const id = feld('id');
    if (!id) {
      if (feld('Name') || feld('Start') || feld('Ziel')) meldungen.push('Zeile ' + zeile + ' („' + feld('Name') + '"): id fehlt — übersprungen');
      continue;
    }

    const eingabe = [feld('Start'), feld('Via'), feld('Ziel')].join('|');
    const stand = feld('Stand');
    // Das Linienformat gehört zum Fingerabdruck: ändert sich die Rechnung, wird automatisch neu berechnet.
    const aktuell = stand !== '' && stand.indexOf('Fehler') !== 0 && speicher.werte['EINGABE_' + id] === eingabe + '#f' + LINIEN_FORMAT;
    if (aktuell && !erzwingen) { meldungen.push(id + ': unverändert, übersprungen'); continue; }

    if (Date.now() - start > MAX_START_NEUE_ROUTE_MS) { abgebrochen = true; break; }

    try {
      if (!feld('Start') || !feld('Ziel')) throw new Error('Start oder Ziel fehlt');
      const eintraege = [feld('Start')]
        .concat(feld('Via').split(';'))
        .concat([feld('Ziel')])
        .map(function (s) { return s.trim(); })
        .filter(function (s) { return s !== ''; });
      const punkte = eintraege.map(koordinateAusEingabe_);

      const route = holeRoute_(punkte, schluessel);
      const voll = kumuliere_(route.koordinaten);
      const linie = duenneAus_(voll);
      const letzter = linie[linie.length - 1];
      const strassen = strassenAbschnitte_(route.schritte, voll);

      const datei = {
        version: VERSION,
        id: id,
        name: feld('Name'),
        eingabe: eingabe,
        erzeugt: new Date().toISOString(),
        ors_distanz_km: runde_(route.distanz_m / 1000, 2),
        ors_dauer_s: Math.round(route.dauer_s),
        laenge_km: letzter[2],
        hm_hin: letzter[3],
        hm_rueck: letzter[4],
        stuetzpunkte_voll: voll.length,
        format: LINIEN_FORMAT,
        strassen: strassen,
        hoechster: hoechsterPunkt_(voll),
        linie: linie,
      };
      githubSchreibe_(LINIEN_ORDNER + '/' + id + '.json', JSON.stringify(datei), 'Linie ' + id + ' berechnet (Apps Script v' + VERSION + ')');

      setze('Länge km', runde_(route.distanz_m / 1000, 1));
      setze('Fahrzeit', formatiereDauer_(route.dauer_s));
      setze('Stand', Utilities.formatDate(new Date(), 'Europe/Zurich', 'dd.MM.yyyy HH:mm'));
      speicher.setze('EINGABE_' + id, eingabe + '#f' + LINIEN_FORMAT);

      meldungen.push(id + ': ' + letzter[2] + ' km, Anstieg ' + letzter[3] + ' m hin / ' + letzter[4] +
        ' m rück, ' + voll.length + ' → ' + linie.length + ' Stützpunkte');
    } catch (e) {
      setze('Stand', 'Fehler: ' + e.message);
      meldungen.push(id + ': Fehler — ' + e.message);
    }
  }

  if (abgebrochen) meldungen.push('\nZeitlimit erreicht — bitte „Routen berechnen" noch einmal starten.');
  ui.alert('Routen berechnen v' + VERSION, meldungen.join('\n'), ui.ButtonSet.OK);
}

/** „lat,lon" oder Maps-Link → [lon, lat] für ORS. */
function koordinateAusEingabe_(text) {
  const m = String(text).match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (m) return [Number(m[2]), Number(m[1])];
  if (istMapsLink_(text)) {
    const info = linkInfo_(text);
    if (info.lat === null) throw new Error('Link ohne Koordinaten: ' + text);
    return [info.lon, info.lat];
  }
  throw new Error('weder Koordinate noch Maps-Link: ' + text);
}

// ---------------------------------------------------------------------------
// Routen aus geteilten Google-Maps-Links (Christof, 19.09.2026): Route in Google Maps planen,
// Zwischenziele als Stopps, „Teilen" → Link. Geprüft mit einem echten Link vom 19.09.2026:
//   https://www.google.ch/maps/dir/Morges,+1110/Brig-Glis/@…/data=!4m14!4m13!1m5!1m1!1s0x…!2m2!1d6.4961301!2d46.5088127!1m5…!3e0
// Pfadsegmente = Wegpunkte in Reihenfolge (Name oder „lat,lon"), im data-Block je benanntem Punkt
// „!2m2!1d<lon>!2d<lat>". Passt die Zuordnung nicht eindeutig (z. B. mit der Hand gezogene Umwege,
// die zusätzliche Koordinaten erzeugen), wird sichtbar abgebrochen statt geraten.
// ---------------------------------------------------------------------------

const START_FANG_KM = 3; // Start so nah an Christofs Startpunkt → genau dieser (alle Stammstrecken beginnen dort)

/** Rein rechnerisch: /maps/dir/-URL → [{ name, lat, lon }] (lat null = nur Name bekannt). Wirft bei Unklarem. */
function routenpunkteAusUrl_(url) {
  const teil = String(url).split('/maps/dir/')[1];
  if (!teil) throw new Error('kein Routenlink – in Google Maps eine Route planen und „Teilen" → „Link kopieren"');
  const pfad = teil.split(/[?#]/)[0].split('/');
  const segmente = [];
  for (let i = 0; i < pfad.length; i++) {
    if (pfad[i].charAt(0) === '@' || pfad[i].indexOf('data=') === 0) break;
    segmente.push(decodeURIComponent(pfad[i].replace(/\+/g, ' ')).trim());
  }
  while (segmente.length && segmente[segmente.length - 1] === '') segmente.pop();
  if (segmente.length < 2) throw new Error('Route braucht mindestens Start und Ziel');
  if (segmente.some(function (x) { return x === ''; })) throw new Error('ein Wegpunkt ist leer (z. B. „Mein Standort") – bitte einen Ort wählen');

  const datenTeil = (teil.match(/data=([^?#]*)/) || [])[1] || '';
  const paare = [];
  const muster = /!1d(-?\d+(?:\.\d+)?)!2d(-?\d+(?:\.\d+)?)/g;
  let m;
  while ((m = muster.exec(datenTeil)) !== null) paare.push({ lat: Number(m[2]), lon: Number(m[1]) });

  const punkte = segmente.map(function (x) {
    const k = x.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    return k ? { name: '', text: '', lat: Number(k[1]), lon: Number(k[2]) } : { name: ortAusText_(x), text: x, lat: null, lon: null };
  });
  const benannt = punkte.filter(function (p) { return p.lat === null; });
  if (paare.length === punkte.length) {
    punkte.forEach(function (p, i) { if (p.lat === null) { p.lat = paare[i].lat; p.lon = paare[i].lon; } });
  } else if (paare.length === benannt.length) {
    benannt.forEach(function (p, i) { p.lat = paare[i].lat; p.lon = paare[i].lon; });
  } else if (paare.length > 0) {
    throw new Error(punkte.length + ' Wegpunkte, aber ' + paare.length + ' Koordinaten im Link – wurde die Route mit dem Finger verschoben? ' +
      'Bitte stattdessen Zwischenziele als Stopp hinzufügen');
  }
  return punkte;
}

/**
 * Ort aus einem Wegpunkt-Text: „Dahler Str. 6b, 58809 Neuenrade" → „Neuenrade", „Morges, 1110" → „Morges",
 * „Brig-Glis" → „Brig-Glis". Nur eine Vermutung; routeAusLink_ nimmt, wenn möglich, den Ort vom Geocoder.
 */
function ortAusText_(text) {
  const teile = String(text).split(',').map(function (t) { return t.trim(); }).filter(function (t) { return t; });
  for (let i = 0; i < teile.length; i++) {
    const m = teile[i].match(/^(?:[A-Z]{1,2}-)?\d{4,5}\s+(.+)$/);
    if (m) return m[1].replace(/\s+\(.*\)$/, '').replace(/\s+[A-Z]{2}$/, '').trim(); // „Savona SV" → „Savona"
  }
  return teile[0] || '';
}

/** Kennung aus einem Ortsnamen: „Brig-Glis" → „brig_glis", „Zürich" → „zuerich". */
function routenId_(name, vorhandene) {
  const basis = String(name || 'route').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'route';
  let id = basis, n = 2;
  while (vorhandene.indexOf(id) !== -1) id = basis + '_' + n++;
  return id;
}

/** Rein rechnerisch: Wegpunkte → Zeilenwerte { Name, Ort (Ziel), Start, Via, Ziel }. Start bei Morges → Christofs Startpunkt. */
function routenZeileAusPunkten_(punkte) {
  const text = function (p) { return runde_(p.lat, 6) + ',' + runde_(p.lon, 6); };
  const s0 = START_MORGES.split(',').map(Number);
  const start = punkte[0], ziel = punkte[punkte.length - 1], via = punkte.slice(1, -1);
  const amStart = haversine_(start.lat, start.lon, s0[0], s0[1]) <= START_FANG_KM;
  const namen = via.map(function (p) { return p.name; }).filter(function (x) { return x; });
  return {
    Name: (amStart ? 'Morges' : start.name || 'Start') + ' – ' + (ziel.name || 'Ziel') + (namen.length ? ' (' + namen.join(', ') + ')' : ''),
    Ort: (amStart ? '' : (start.name || 'start') + ' ') + (ziel.name || 'route'), // für die id: „neuenrade_ingolstadt"
    Start: amStart ? START_MORGES : text(start),
    Via: via.map(text).join(';'),
    Ziel: text(ziel),
  };
}

/** Link auflösen (Kurzlink folgen), Wegpunkte lesen, fehlende Koordinaten/Namen über den Google-Geocoder ergänzen. */
function routeAusLink_(link) {
  const url = folgeWeiterleitungen_(String(link).trim());
  const punkte = routenpunkteAusUrl_(url);
  const geocoder = Maps.newGeocoder().setLanguage('de');
  const ortAus = function (ergebnis) {
    const teile = (ergebnis && ergebnis.address_components) || [];
    const ort = teile.filter(function (t) { return t.types.indexOf('locality') !== -1 || t.types.indexOf('postal_town') !== -1; })[0];
    return ort ? ort.long_name : '';
  };
  punkte.forEach(function (p) {
    if (p.lat === null) {
      // die ganze Adresse suchen – nur die Straße („Dahler Str. 6b") fand am 19.09.2026 Wuppertal statt Neuenrade
      const r = geocoder.geocode(p.text);
      const erstes = r.status === 'OK' && r.results && r.results[0];
      if (!erstes) throw new Error('Ort „' + p.text + '" nicht gefunden');
      p.lat = erstes.geometry.location.lat;
      p.lon = erstes.geometry.location.lng;
      p.name = ortAus(erstes) || p.name;
    } else {
      const r = geocoder.reverseGeocode(p.lat, p.lon);
      p.name = ortAus(r.results && r.results[0]) || p.name;
    }
  });
  return routenZeileAusPunkten_(punkte);
}

/**
 * Zeilen im Blatt Routen mit Maps-Link, aber ohne Start oder Ziel: Start/Via/Ziel, leeren Namen und leere id
 * aus dem Link füllen. Fehler landen in „Stand". Gibt Meldungen zurück.
 */
function ergaenzeRoutenAusLinks_(blatt) {
  spalteSicherstellen_(blatt, 'Maps-Link');
  const sp = spaltenIndex_(blatt);
  const meldungen = [];
  if (blatt.getLastRow() < 2) return meldungen;
  const werte = blatt.getRange(2, 1, blatt.getLastRow() - 1, blatt.getLastColumn()).getValues();
  const ids = werte.map(function (z) { return String(z[sp.id - 1]).trim(); }).filter(function (x) { return x; });
  werte.forEach(function (z, i) {
    const f = function (k) { return String(z[sp[k] - 1]).trim(); };
    if (!f('Maps-Link') || (f('Start') && f('Ziel'))) return;
    const zeile = i + 2;
    try {
      const r = routeAusLink_(f('Maps-Link'));
      ['Start', 'Via', 'Ziel'].forEach(function (k) { schreibeText_(blatt, zeile, sp[k], r[k]); });
      if (!f('Name')) blatt.getRange(zeile, sp.Name).setValue(r.Name);
      let id = f('id');
      if (!id) { id = routenId_(r.Ort, ids); ids.push(id); schreibeText_(blatt, zeile, sp.id, id); }
      meldungen.push(id + ': aus dem Maps-Link übernommen – ' + (f('Name') || r.Name));
    } catch (e) {
      blatt.getRange(zeile, sp.Stand).setValue('Fehler: ' + e.message);
      meldungen.push('Zeile ' + zeile + ': Maps-Link – ' + e.message);
    }
  });
  if (meldungen.length) SpreadsheetApp.flush();
  return meldungen;
}

/** Wartung: Route aus einem Link anlegen (vollständige Zeile anhängen; berechnen und veröffentlichen folgen). */
function legeRouteAusLinkAn_(link) {
  const ui = meldungsUi_();
  if (!istMapsLink_(String(link || '').trim())) throw new Error('Bitte einen Google-Maps-Link einfügen (https://maps.app.goo.gl/…).');
  const blatt = tabelle_().getSheetByName(BLATT_ROUTEN);
  spalteSicherstellen_(blatt, 'Maps-Link');
  const r = routeAusLink_(link);
  const sp = spaltenIndex_(blatt);
  const werte = blatt.getLastRow() >= 2 ? blatt.getRange(2, 1, blatt.getLastRow() - 1, blatt.getLastColumn()).getValues() : [];
  const gleich = werte.filter(function (z) {
    return ['Start', 'Via', 'Ziel'].every(function (k) { return String(z[sp[k] - 1]).trim() === r[k]; });
  })[0];
  if (gleich) throw new Error('Diese Route gibt es schon: ' + gleich[sp.Name - 1] + ' (' + gleich[sp.id - 1] + ')');
  const id = routenId_(r.Ort, werte.map(function (z) { return String(z[sp.id - 1]).trim(); }));
  const zeile = blatt.getLastRow() + 1;
  schreibeText_(blatt, zeile, sp.id, id);
  blatt.getRange(zeile, sp.Name).setValue(r.Name);
  ['Start', 'Via', 'Ziel'].forEach(function (k) { schreibeText_(blatt, zeile, sp[k], r[k]); });
  blatt.getRange(zeile, sp['Maps-Link']).setValue(String(link).trim());
  SpreadsheetApp.flush();
  ui.alert('Route angelegt', id + ': ' + r.Name + (r.Via ? '\nVia: ' + r.Via : ''), ui.ButtonSet.OK);
}

function holeRoute_(punkte, schluessel) {
  const antwort = UrlFetchApp.fetch(ORS_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: schluessel, Accept: 'application/geo+json' },
    payload: JSON.stringify({
      coordinates: punkte,
      elevation: true,
      instructions: true, // nur für die Straßennamen je Abschnitt
      radiuses: punkte.map(function () { return FANGRADIUS_M; }),
    }),
    muteHttpExceptions: true,
  });

  const code = antwort.getResponseCode();
  const text = antwort.getContentText();
  if (code !== 200) {
    let meldung = text.slice(0, 200);
    try {
      const j = JSON.parse(text);
      if (j.error) meldung = typeof j.error === 'string' ? j.error : (j.error.message || JSON.stringify(j.error));
    } catch (e) { /* Rohtext behalten */ }
    throw new Error('ORS HTTP ' + code + ': ' + meldung);
  }

  const json = JSON.parse(text);
  const f = json.features && json.features[0];
  if (!f || !f.geometry || !f.geometry.coordinates || f.geometry.coordinates.length < 2) throw new Error('ORS lieferte keine Geometrie');
  if (f.geometry.coordinates[0].length < 3) throw new Error('ORS lieferte keine Höhenwerte');
  const summe = (f.properties && f.properties.summary) || {};
  const schritte = [];
  ((f.properties && f.properties.segments) || []).forEach(function (segment) {
    (segment.steps || []).forEach(function (s) {
      schritte.push({ von: s.way_points ? s.way_points[0] : 0, name: s.name || '' });
    });
  });
  return { koordinaten: f.geometry.coordinates, distanz_m: summe.distance || 0, dauer_s: summe.duration || 0, schritte: schritte };
}

/**
 * Straßennamen je Abschnitt aus den ORS-Schritten: [[km_ab, name], …], gleiche Namen zusammengefasst.
 * Unbenannte Abschnitte (ORS schreibt „-") bleiben als leerer Name erhalten.
 */
function strassenAbschnitte_(schritte, voll) {
  const erg = [];
  (schritte || []).forEach(function (s) {
    const i = Math.max(0, Math.min(voll.length - 1, s.von));
    const name = s.name && s.name !== '-' ? String(s.name).trim() : '';
    if (erg.length > 0 && erg[erg.length - 1][1] === name) return;
    erg.push([runde_(voll[i][2], 2), name]);
  });
  return erg;
}

/** Straße bei Streckenkilometer km; liegt km auf einem unbenannten Stück, der nächste benannte Abschnitt bis 3 km. */
function strasseBeiKm_(strassen, km) {
  if (!strassen || strassen.length === 0) return '';
  let i = 0;
  while (i + 1 < strassen.length && strassen[i + 1][0] <= km) i++;
  if (strassen[i][1]) return kurzStrasse_(strassen[i][1]);

  let davor = i - 1, danach = i + 1;
  while (davor >= 0 && !strassen[davor][1]) davor--;
  while (danach < strassen.length && !strassen[danach][1]) danach++;
  const abstandDavor = davor >= 0 ? km - strassen[davor + 1][0] : Infinity;
  const abstandDanach = danach < strassen.length ? strassen[danach][0] - km : Infinity;
  if (Math.min(abstandDavor, abstandDanach) > 3) return '';
  return kurzStrasse_(abstandDavor <= abstandDanach ? strassen[davor][1] : strassen[danach][1]);
}

/**
 * Kurzform für die Anzeige: Autobahnnummer, wenn vorhanden („Autostrada dei Trafori, A26" → „A26"),
 * sonst der erste Teil vor dem Komma („Kantonsstrasse, 9" → „Kantonsstrasse").
 */
function kurzStrasse_(name) {
  const n = String(name || '').trim();
  if (!n) return '';
  const autobahn = n.match(/(?:^|[\s,])(A ?\d{1,3})(?=$|[\s,])/);
  if (autobahn) return autobahn[1];
  return n.split(',')[0].trim();
}

// Höhenmeter sind ein Näherungswert zur Einschätzung der Reichweite. Die Höhendaten rauschen
// stark, in engen Tälern (Gondoschlucht, Apennin) um mehr als 50 m. Deshalb zweistufig:
//  1. Profil im 100-m-Raster über 2 km mit gleitendem Median glätten (entfernt Ausreißer an Talwänden),
//  2. Anstieg/Gefälle erst ab 10 m Änderung seit dem letzten gezählten Punkt zählen.
// Geprüft am 15.09.2026: Simplon-Route 3225 m statt 9180 m ungefiltert, Passhöhe bleibt erhalten.
const HOEHEN_SCHWELLE_M = 10;
const GLAETTUNG_FENSTER_KM = 2;
const GLAETTUNG_RASTER_KM = 0.1;
// Bei jeder Änderung an Rechnung oder Linienformat erhöhen — erzwingt Neuberechnung der Routen.
// 4 (18.09.2026): zusätzlich hoechster (höchster Punkt).
const LINIEN_FORMAT = 4;

/**
 * [lon, lat, höhe] in voller Auflösung → [lat, lon, km, anstieg_hin, anstieg_rueck, höhe_geglättet].
 * Der Anstieg in Rückrichtung ist das kumulierte Gefälle in Hinrichtung.
 */
function kumuliere_(koordinaten) {
  const n = koordinaten.length;
  const kms = new Array(n);
  let km = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) km += haversine_(koordinaten[i - 1][1], koordinaten[i - 1][0], koordinaten[i][1], koordinaten[i][0]);
    kms[i] = km;
  }
  const glatt = glaetteHoehen_(kms, koordinaten.map(function (p) { return p[2]; }));

  const erg = [];
  let auf = 0, ab = 0;
  let bezug = n > 0 ? glatt[0] : 0;
  for (let i = 0; i < n; i++) {
    const d = glatt[i] - bezug;
    if (d >= HOEHEN_SCHWELLE_M) { auf += d; bezug = glatt[i]; }
    else if (-d >= HOEHEN_SCHWELLE_M) { ab -= d; bezug = glatt[i]; }
    erg.push([koordinaten[i][1], koordinaten[i][0], kms[i], auf, ab, glatt[i]]);
  }
  return erg;
}

/**
 * Gleitender Median über GLAETTUNG_FENSTER_KM. Wegen der ungleichmäßigen Punktdichte
 * (dicht in Kurven, dünn auf Geraden) wird zuerst auf ein gleichmäßiges Raster interpoliert
 * und das Ergebnis danach wieder auf die Originalpunkte übertragen.
 */
function glaetteHoehen_(kms, hoehen) {
  const n = hoehen.length;
  const laenge = n > 0 ? kms[n - 1] : 0;
  if (n < 3 || laenge <= 0) return hoehen.slice();

  const schritte = Math.max(1, Math.round(laenge / GLAETTUNG_RASTER_KM));
  const raster = new Array(schritte + 1);
  let j = 0;
  for (let s = 0; s <= schritte; s++) {
    const k = laenge * s / schritte;
    while (j + 1 < n - 1 && kms[j + 1] < k) j++;
    const spann = kms[j + 1] - kms[j];
    const t = spann > 0 ? Math.max(0, Math.min(1, (k - kms[j]) / spann)) : 0;
    raster[s] = hoehen[j] + t * (hoehen[j + 1] - hoehen[j]);
  }

  const radius = Math.max(1, Math.round(GLAETTUNG_FENSTER_KM / 2 / (laenge / schritte)));
  const median = raster.map(function (_, s) {
    const fenster = raster.slice(Math.max(0, s - radius), s + radius + 1).sort(function (a, b) { return a - b; });
    return fenster[Math.floor(fenster.length / 2)];
  });

  return kms.map(function (k) {
    const pos = k / laenge * schritte;
    const s0 = Math.min(schritte, Math.floor(pos));
    const s1 = Math.min(schritte, s0 + 1);
    return median[s0] + (pos - s0) * (median[s1] - median[s0]);
  });
}

/**
 * Behält einen Stützpunkt, wenn seit dem letzten behaltenen mehr als 250 m zurückgelegt
 * wurden oder sich die Höhe um mehr als 10 m geändert hat; erster und letzter immer.
 * Rundet auf [lat, lon] 5 Stellen, km 2 Stellen, Höhenmeter ganzzahlig.
 */
function duenneAus_(voll) {
  if (voll.length === 0) return [];
  const behalten = [voll[0]];
  let letzter = voll[0];
  for (let i = 1; i < voll.length - 1; i++) {
    const p = voll[i];
    if (p[2] - letzter[2] > AUSDUENNUNG_KM || Math.abs(p[5] - letzter[5]) > AUSDUENNUNG_HM) {
      behalten.push(p);
      letzter = p;
    }
  }
  if (voll.length > 1) behalten.push(voll[voll.length - 1]);
  return behalten.map(function (p) {
    return [runde_(p[0], 5), runde_(p[1], 5), runde_(p[2], 2), Math.round(p[3]), Math.round(p[4])];
  });
}

/** Höchster Punkt der geglätteten Linie: [km, Höhe m] — für die Routeninfo in der App. */
function hoechsterPunkt_(voll) {
  let best = null;
  voll.forEach(function (p) { if (best === null || p[5] > best[5]) best = p; });
  return best ? [runde_(best[2], 1), Math.round(best[5])] : null;
}

// ---------------------------------------------------------------------------
// Straßen (Christof, 18.09.2026): Die Straßennamen von OpenRouteService fehlen oft auf langen Stücken
// (A 96, A 45), weil sie nur an Abbiegungen stehen. Daher Spalte „Straße" je Station, von Hand gepflegt.
// Automatisch aus OpenStreetMap ging nicht: Overpass lehnt Anfragen aus Apps Script ab (HTTP 406).
// ---------------------------------------------------------------------------

const STRASSE_KEINE = '–';             // im Blatt: bewusst keine Straße

/** Straßennummer ohne Leerzeichen (Christof, 18.09.2026): „A 96" → „A96", „B 17" → „B17", „SS 33" → „SS33". */
function ohneLeerzeichen_(name) {
  return String(name || '').trim().replace(/\b([A-Z]{1,3})\s+(\d)/g, '$1$2');
}

/** Straße für den Titel: die der Route an dieser Stelle, wenn sie bei der Station liegt; sonst die erste der Station. */
function waehleStrasse_(stationsStrassen, routenStrasse) {
  const liste = String(stationsStrassen || '').split(/[,\/;]/).map(ohneLeerzeichen_)
    .filter(function (x) { return x !== '' && x !== STRASSE_KEINE && x !== '-'; });
  const route = ohneLeerzeichen_(routenStrasse);
  if (route && liste.indexOf(route) !== -1) return route;
  return liste[0] || route || '';
}

/** Straße für eine Zuordnung: Straße(n) der Station abgestimmt mit der Straße der Route an dieser Stelle. */
function strasseFuerZuordnung_(stationsStrassen, route, km) {
  return waehleStrasse_(stationsStrassen, strasseBeiKm_(route.strassen, km));
}

// ---------------------------------------------------------------------------
// exportJson() — ordnet Punkte den Routen zu (Querabstand ≤ 5 km), baut
// routes.json und lädt sie ins Repo. Reine Rechenarbeit, kein Routing-Aufruf.
// ---------------------------------------------------------------------------

// 10 km statt der 2 km aus dem Brief (Christof, 15.09.2026): Stationen an Ausfahrten und an
// parallelen Autobahnen (A5/A67) gehören dazu — er trägt ohnehin nur sinnvolle Punkte ein.
// Der Querabstand wird mit exportiert und angezeigt.
const ZUORDNUNG_MAX_KM = 10;
const STATUS_OHNE_ROUTE = 'keiner Route zugeordnet (> ' + ZUORDNUNG_MAX_KM + ' km)';

/** Erkennt den Status auch in älteren Fassungen („… (> 2 km)"), damit er beim Export verschwindet. */
function istOhneRouteStatus_(status) {
  return String(status || '').indexOf('keiner Route zugeordnet') === 0;
}
const RASTSTAETTE_MAX_KM = 0.5;
const RASTSTAETTE_MUSTER = /rastst[äa]tte|rasthof|rastanlage|rastplatz|autobahn|autogrill|aire de service|area di servizio/i;

// SPEICHER-START
// Gemerkte Rechenergebnisse im Blatt „Zwischenspeicher" (v0.28.0). Schlüssel (API, Token) bleiben in den Skripteigenschaften.
const BLATT_SPEICHER = 'Zwischenspeicher';
const SPEICHER_PRAEFIXE = /^(UMWEG_|EINGABE_)/;

/** Gibt { werte, setze(schluessel, wert) } zurück; zieht alte Werte aus den Skripteigenschaften um. */
function speicherOeffnen_() {
  const ss = tabelle_();
  let blatt = ss.getSheetByName(BLATT_SPEICHER);
  if (!blatt) {
    blatt = ss.insertSheet(BLATT_SPEICHER, ss.getNumSheets());
    blatt.getRange(1, 1, 1, 2).setValues([['Schlüssel', 'Wert']]);
    blatt.setFrozenRows(1);
  }
  const werte = {};
  const zeilen = {};
  let letzte = Math.max(1, blatt.getLastRow());
  if (letzte >= 2) {
    blatt.getRange(2, 1, letzte - 1, 2).getValues().forEach(function (z, i) {
      if (z[0] === '') return;
      werte[z[0]] = String(z[1]);
      zeilen[z[0]] = i + 2;
    });
  }
  const schreibe = function (ab, liste) {
    const fehlt = ab + liste.length - 1 - blatt.getMaxRows();
    if (fehlt > 0) blatt.insertRowsAfter(blatt.getMaxRows(), fehlt);
    blatt.getRange(ab, 1, liste.length, 2).setNumberFormat('@').setValues(liste);
  };
  const setze = function (schluessel, wert) {
    const zeile = zeilen[schluessel] || (zeilen[schluessel] = ++letzte);
    werte[schluessel] = String(wert);
    schreibe(zeile, [[schluessel, String(wert)]]);
  };

  // Umzug: erst ins Blatt schreiben, dann löschen – bricht etwas ab, geht nichts verloren.
  const props = PropertiesService.getScriptProperties();
  const alle = props.getProperties();
  const alt = Object.keys(alle).filter(function (k) { return SPEICHER_PRAEFIXE.test(k); });
  if (alt.length) {
    const neu = alt.filter(function (k) { return !(k in werte); });
    if (neu.length) {
      schreibe(letzte + 1, neu.map(function (k) { return [k, String(alle[k])]; }));
      neu.forEach(function (k) { werte[k] = String(alle[k]); zeilen[k] = ++letzte; });
    }
    SpreadsheetApp.flush();
    alt.forEach(function (k) { props.deleteProperty(k); });
  }
  return { werte: werte, setze: setze };
}
// SPEICHER-ENDE

/** Gibt { meldungen, json, fehler } zurück — das Formular zeigt daraus die Zuordnung an. */
function exportJson(optionen) {
  const ui = meldungsUi_();
  let json = null;
  const ss = tabelle_();
  const routenBlatt = ss.getSheetByName(BLATT_ROUTEN);
  const punkteBlatt = ss.getSheetByName(BLATT_PUNKTE);
  if (!routenBlatt || !punkteBlatt) {
    ui.alert('Export', 'Blätter fehlen — zuerst Setup ausführen.', ui.ButtonSet.OK);
    return;
  }
  const meldungen = [];

  try {
    // Routen: Linien aus dem Repo, Name aus dem Sheet.
    const spR = spaltenIndex_(routenBlatt);
    const routen = [];
    if (routenBlatt.getLastRow() >= 2) {
      routenBlatt.getRange(2, 1, routenBlatt.getLastRow() - 1, routenBlatt.getLastColumn()).getValues().forEach(function (z) {
        const id = String(z[spR.id - 1]).trim();
        if (!id) return;
        const text = githubLies_(LINIEN_ORDNER + '/' + id + '.json');
        if (text === null) { meldungen.push(id + ': noch nicht berechnet — übersprungen'); return; }
        const datei = JSON.parse(text);
        const eingabe = [spR.Start, spR.Via, spR.Ziel].map(function (s) { return String(z[s - 1]).trim(); }).join('|');
        if (datei.eingabe !== eingabe) meldungen.push(id + ': Start/Via/Ziel geändert, Linie veraltet — bitte Routen berechnen');
        if (datei.format !== LINIEN_FORMAT) meldungen.push(id + ': Linie im alten Format — bitte Routen berechnen');
        routen.push({
          id: id, name: String(z[spR.Name - 1]).trim() || datei.name, linie: datei.linie, strassen: datei.strassen || [],
          hoechster: datei.hoechster || null, dauer_s: datei.ors_dauer_s || null,
        });
      });
    }
    if (routen.length === 0) throw new Error('keine berechnete Route vorhanden');

    spalteSicherstellen_(punkteBlatt, 'Straße');
    LEISTUNGEN.forEach(function (l) { spalteSicherstellen_(punkteBlatt, l.spalte); });
    if (ordneSpalten_(punkteBlatt)) meldungen.push('Spalten im Blatt „' + BLATT_PUNKTE + '" neu geordnet');
    const spP = spaltenIndex_(punkteBlatt);
    const punkte = [];
    const statusZeilen = [];
    if (punkteBlatt.getLastRow() >= 2) {
      punkteBlatt.getRange(2, 1, punkteBlatt.getLastRow() - 1, punkteBlatt.getLastColumn()).getValues().forEach(function (z, i) {
        const feld = function (name) { return z[spP[name] - 1]; };
        if (String(feld('id')).trim() === '' || feld('Lat') === '' || feld('Lon') === '') return;
        punkte.push({
          id: String(feld('id')).trim(),
          name: String(feld('Name')).trim(),
          adresse: String(feld('Adresse')).trim(),
          lat: Number(feld('Lat')),
          lon: Number(feld('Lon')),
          betreiber: String(feld('Betreiber')).trim() || betreiberAusName_(String(feld('Name'))),
          kw: zahlOderNull_(feld('kW')),
          leistungen: leistungenAus_(LEISTUNGEN.map(function (l) { return feld(l.spalte); }), zahlOderNull_(feld('kW'))),
          anzahl: zahlOderNull_(feld('Anzahl')),
          richtung: RICHTUNGEN.indexOf(String(feld('Richtung')).trim()) !== -1 ? String(feld('Richtung')).trim() : 'beide',
          favorit: String(feld('Favorit')).trim().toLowerCase() === 'ja',
          notiz: String(feld('Notiz')).trim(),
          link: String(feld('Maps-Link')).trim(), // für „In Google Maps ansehen" (öffnet die genaue Ortskarte)
          strasse: String(feld('Straße') || '').trim(), // „A 96, A 7" oder „–" (keine); Auswahl je Route in baueExport_
        });
        statusZeilen.push({ zeile: i + 2, status: String(feld('Status')) });
      });
    }

    json = baueExport_(routen, punkte, new Date().toISOString());
    // Umwege: gemerkte anhängen; über Wartung → „Umwege berechnen" fehlende mit ORS rechnen (Zeitlimit beachtet)
    const speicher = speicherOeffnen_();
    const aufgaben = umwegAufgaben_(json);
    if (optionen && optionen.umwegeRechnen) {
      const erg = berechneUmwege_(aufgaben, speicher.werte,
        PropertiesService.getScriptProperties().getProperty('ORS_API_KEY'), speicher.setze);
      meldungen.push('Umwege: ' + erg.neu + ' neu berechnet' + (erg.fehler.length ? ', Fehler: ' + erg.fehler.slice(0, 5).join('; ') : ''));
    }
    const umwege = umwegAnhaengen_(json, aufgaben, speicher.werte);
    meldungen.push('Umwege: ' + umwege.fertig + ' von ' + aufgaben.length + ' fertig' +
      (umwege.fertig < aufgaben.length ? ' – Wartung → „Umwege berechnen" (bei „Zeitlimit" nochmal tippen)' : ''));
    if (umwege.auffaellig.length) meldungen.push('Umweg auffällig (Richtung/Koordinaten prüfen): ' + umwege.auffaellig.join(', '));
    githubSchreibe_('routes.json', JSON.stringify(json), 'routes.json exportiert (Apps Script v' + VERSION + ')');

    // Status-Spalte: nicht zugeordnete Punkte kennzeichnen, erledigte Kennzeichnung entfernen.
    const ohne = [];
    json.punkte.forEach(function (p, k) {
      const s = statusZeilen[k];
      if (p.zuordnung.length === 0) {
        ohne.push(p.id);
        if (s.status === '' || (istOhneRouteStatus_(s.status) && s.status !== STATUS_OHNE_ROUTE)) {
          punkteBlatt.getRange(s.zeile, spP.Status).setValue(STATUS_OHNE_ROUTE);
        }
      } else if (istOhneRouteStatus_(s.status)) {
        punkteBlatt.getRange(s.zeile, spP.Status).setValue('');
      }
    });

    json.routen.forEach(function (r) {
      const n = json.punkte.filter(function (p) { return p.zuordnung.some(function (zu) { return zu.route === r.id; }); }).length;
      meldungen.push(r.id + ': ' + n + ' Punkte, ' + r.laenge_km + ' km, Anstieg ' + r.hm_hin + ' m hin / ' + r.hm_rueck + ' m rück');
    });
    meldungen.push(json.punkte.length + ' Punkte exportiert' + (ohne.length ? ', ohne Route: ' + ohne.join(', ') : ''));
  } catch (e) {
    meldungen.push('Fehler: ' + e.message);
  }

  ui.alert('Export v' + VERSION, meldungen.join('\n'), ui.ButtonSet.OK);
  return { meldungen: meldungen, json: json, fehler: meldungen.some(function (m) { return m.indexOf('Fehler:') === 0; }) };
}

/** Fahrtrichtung der Linie bei km als Vektor [Ost, Nord] (für den Vergleich zweier Strecken). */
function richtungsVektor_(linie, km) {
  const a = umwegPunktBeiKm_(linie, km - 0.5), b = umwegPunktBeiKm_(linie, km + 0.5);
  return [(b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]];
}

/**
 * Richtung im Sheet („hin" = nur auf der Fahrt ab Morges) gilt für die Strecke ab Morges, an der die Station am nächsten liegt.
 * Fährt eine andere Strecke an der Station entgegengesetzt (Neuenrade – Ingolstadt auf der A 45), bekommt deren Zuordnung
 * z.richtung = getauscht; die App nimmt z.richtung vor p.richtung. Ohne Strecke ab Morges bleibt alles wie im Sheet.
 */
function richtungJeStrecke_(p, zuordnung, vorbereitet) {
  if (p.richtung !== 'hin' && p.richtung !== 'rueck') return;
  const linieVon = {};
  vorbereitet.forEach(function (v) { linieVon[v.r.id] = v.r.linie; });
  const [mLat, mLon] = START_MORGES.split(',').map(Number);
  const abMorges = zuordnung.filter(function (z) {
    const l = linieVon[z.route];
    return l && haversine_(l[0][0], l[0][1], mLat, mLon) <= 3;
  }).sort(function (a, b) { return a.quer_km - b.quer_km; })[0];
  if (!abMorges) return;
  const bezug = richtungsVektor_(linieVon[abMorges.route], abMorges.km);
  zuordnung.forEach(function (z) {
    if (z === abMorges || !linieVon[z.route]) return;
    const v = richtungsVektor_(linieVon[z.route], z.km);
    if (bezug[0] * v[0] + bezug[1] * v[1] < 0) z.richtung = p.richtung === 'hin' ? 'rueck' : 'hin';
  });
}

/**
 * Baut das routes.json-Objekt. Rein rechnerisch (testbar ohne Apps Script).
 * routen: [{ id, name, linie }], punkte: [{ id, name, …, lat, lon }] ohne zuordnung.
 */
function baueExport_(routen, punkte, zeitstempel) {
  const vorbereitet = routen.map(function (r) {
    let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity, summe = 0;
    r.linie.forEach(function (p) {
      summe += p[0];
      if (p[0] < minLat) minLat = p[0];
      if (p[0] > maxLat) maxLat = p[0];
      if (p[1] < minLon) minLon = p[1];
      if (p[1] > maxLon) maxLon = p[1];
    });
    const lat0 = summe / r.linie.length;
    const randLat = ZUORDNUNG_MAX_KM / 110.574;
    const randLon = ZUORDNUNG_MAX_KM / (111.320 * Math.cos(lat0 * Math.PI / 180));
    return {
      r: r, lat0: lat0,
      box: [minLat - randLat, maxLat + randLat, minLon - randLon, maxLon + randLon],
    };
  });

  const punkteMitZuordnung = punkte.map(function (p) {
    const zuordnung = [];
    vorbereitet.forEach(function (v) {
      if (p.lat < v.box[0] || p.lat > v.box[1] || p.lon < v.box[2] || p.lon > v.box[3]) return;
      const pr = projiziere_(v.r.linie, p.lat, p.lon, v.lat0);
      if (pr.q <= ZUORDNUNG_MAX_KM) {
        zuordnung.push({
          route: v.r.id, km: runde_(pr.km, 2), hm_hin: Math.round(pr.hm_hin), hm_rueck: Math.round(pr.hm_rueck),
          quer_km: runde_(pr.q, 1),
          // Straße der Station (Spalte „Straße") vor der Straße der Route an dieser Stelle
          strasse: strasseFuerZuordnung_(p.strasse, v.r, pr.km),
          raststaette: pr.q <= RASTSTAETTE_MAX_KM && istRaststaette_(p),
        });
      }
    });
    richtungJeStrecke_(p, zuordnung, vorbereitet);
    const kopie = {};
    Object.keys(p).forEach(function (k) { kopie[k] = p[k]; });
    kopie.lat = runde_(p.lat, 5);
    kopie.lon = runde_(p.lon, 5);
    kopie.zuordnung = zuordnung;
    return kopie;
  });

  return {
    version: '1.2', // punkte seit Script v0.29.0 mit leistungen; 1.1: zuordnung um quer_km, strasse, raststaette; 1.2: routen um dauer_s, hoechster; punkte um strasse; zuordnung.umweg optional
    erzeugt: zeitstempel,
    routen: routen.map(function (r) {
      const letzter = r.linie[r.linie.length - 1];
      return {
        id: r.id, name: r.name, laenge_km: letzter[2], hm_hin: letzter[3], hm_rueck: letzter[4],
        dauer_s: r.dauer_s || null, hoechster: r.hoechster || null,
        linie: r.linie,
      };
    }),
    punkte: punkteMitZuordnung,
  };
}

// ---------------------------------------------------------------------------
// Umwege (Script v0.26.0, Christof 24.10.2026). Je Station, Zuordnung und erlaubter Fahrtrichtung zwei ORS-Abfragen:
// A → B und A → Station → B, A/B 30 km vor/nach der Station auf der Stammstrecke (an den Enden gekürzt). Der Routendienst
// wählt den Weg frei – liegt die Station an einer Parallel-Autobahn (A 67 neben A 5), fährt er ab der Gabelung dort.
// Probelauf mit OSRM: echte Raststätten 1–3 min, EnBW Karlsruhe (0,2 km neben der A 5) ≈ 7 min, Lorsch West 3,7 min.
// ---------------------------------------------------------------------------

const UMWEG_FENSTER_KM = 30;
const UMWEG_ZIEL_KM = 5;            // so nah an Start/Ziel der Strecke: kein Umweg (Tesla Savona, EnBW Lenting)
const UMWEG_ZUSCHLAG = 1.2;          // ab 3 min: Ampeln, Kreisel, Suchen – der Routendienst rechnet ohne
const UMWEG_ZUSCHLAG_AB_MIN = 3;
const UMWEG_FORMAT = 'u2';           // erhöhen erzwingt Neuberechnung aller Umwege
const UMWEG_PRAEFIX = 'UMWEG_';
const UMWEG_PAUSE_MS = 1100;         // ORS kostenlos: 40 Abfragen je Minute (Abfrage ≈ 0,5 s + Pause)
const UMWEG_ZEIT_MS = 4.5 * 60 * 1000; // danach aufhören (Apps Script bricht nach 6 min ab, Export braucht ≈ 30 s)
const ORS_URL_SUMME = 'https://api.openrouteservice.org/v2/directions/driving-car';

function umwegPunktBeiKm_(linie, km) {
  km = Math.max(linie[0][2], Math.min(linie[linie.length - 1][2], km));
  for (let i = 1; i < linie.length; i++) {
    if (linie[i][2] >= km) {
      const a = linie[i - 1], b = linie[i], f = b[2] > a[2] ? (km - a[2]) / (b[2] - a[2]) : 0;
      return [a[1] + f * (b[1] - a[1]), a[0] + f * (b[0] - a[0])];   // [lon, lat] für ORS
    }
  }
  const z = linie[linie.length - 1];
  return [z[1], z[0]];
}

/** Fahrtrichtung in Grad (0 = Nord) bei km, damit A/B auf der richtigen Fahrbahn liegen. */
function umwegKurs_(linie, km, hin) {
  const a = umwegPunktBeiKm_(linie, km - 0.3), b = umwegPunktBeiKm_(linie, km + 0.3);
  const p = hin ? a : b, q = hin ? b : a, rad = Math.PI / 180;
  const y = Math.sin((q[0] - p[0]) * rad) * Math.cos(q[1] * rad);
  const x = Math.cos(p[1] * rad) * Math.sin(q[1] * rad) - Math.sin(p[1] * rad) * Math.cos(q[1] * rad) * Math.cos((q[0] - p[0]) * rad);
  return Math.round(Math.atan2(y, x) / rad + 360) % 360;   // erst runden, dann % 360 (359,6 → 360 lehnt ORS ab, p030 am 28.10.2026)
}

/**
 * Aufgaben aus routes.json: je Punkt, Zuordnung und erlaubter Richtung { schluessel, fp, punkt, route, richtung, a, b, s, kursA, kursB }.
 * fp (Fingerabdruck) = Station + Linie + Fenster – ändert sich etwas davon, wird neu gerechnet. Rein rechnerisch.
 */
function umwegAufgaben_(json) {
  const routen = {};
  (json.routen || []).forEach(function (r) { routen[r.id] = r; });
  const aufgaben = [];
  (json.punkte || []).forEach(function (p) {
    (p.zuordnung || []).forEach(function (z) {
      const r = routen[z.route];
      if (!r || !r.linie || r.linie.length < 2) return;
      const l = r.linie, anfang = l[0][2], ende = l[l.length - 1][2];
      if (Math.min(ende - z.km, z.km - anfang) < UMWEG_ZIEL_KM) return;   // an Start oder Ziel: kein Umweg
      const soll = z.richtung || p.richtung;   // Richtung je Strecke (v0.27.0)
      const richtungen = soll === 'hin' ? ['hin'] : soll === 'rueck' ? ['rueck'] : ['hin', 'rueck'];
      richtungen.forEach(function (ri) {
        const hin = ri === 'hin';
        const rohA = z.km + (hin ? -UMWEG_FENSTER_KM : UMWEG_FENSTER_KM), rohB = z.km + (hin ? UMWEG_FENSTER_KM : -UMWEG_FENSTER_KM);
        const kmA = Math.max(anfang, Math.min(ende, rohA)), kmB = Math.max(anfang, Math.min(ende, rohB));
        if (Math.abs(kmA - kmB) < 2) return;   // Strecke zu kurz
        aufgaben.push({
          schluessel: UMWEG_PRAEFIX + p.id + '_' + z.route + '_' + ri,
          fp: [runde_(p.lat, 5), runde_(p.lon, 5), r.laenge_km, l.length, runde_(z.km, 1), UMWEG_FENSTER_KM, UMWEG_FORMAT].join(','),   // u2: Enden ohne Kurs
          punkt: p.id, name: p.name, route: z.route, richtung: ri, quer_km: z.quer_km,
          a: umwegPunktBeiKm_(l, kmA), b: umwegPunktBeiKm_(l, kmB), s: [p.lon, p.lat],
          // am gekürzten Ende (Start/Ziel in der Stadt) keine Fahrtrichtung – sonst erzwungene Schleife
          kursA: kmA === rohA ? umwegKurs_(l, kmA, hin) : null, kursB: kmB === rohB ? umwegKurs_(l, kmB, hin) : null,
        });
      });
    });
  });
  return aufgaben;
}

/** Umweg aus den zwei Fahrten: [min, km], ab 3 min mit Zuschlag; nie negativ (Fangpunkt-Ungenauigkeit). */
function umwegWert_(direktS, direktM, mitS, mitM) {
  let min = Math.max(0, (mitS - direktS) / 60);
  if (min >= UMWEG_ZUSCHLAG_AB_MIN) min *= UMWEG_ZUSCHLAG;
  return [runde_(min, 1), runde_(Math.max(0, (mitM - direktM) / 1000), 1)];
}

/**
 * Gemerkte Umwege an die Zuordnungen hängen: z.umweg = { hin: [min, km], rueck: [min, km] }. Gibt { fertig, auffaellig } zurück;
 * auffällig = Umweg viel größer als der Abstand zur Strecke (falsche Richtung, Gegenseite, Koordinate). Rein rechnerisch.
 */
function umwegAnhaengen_(json, aufgaben, gemerkt) {
  const punkte = {};
  (json.punkte || []).forEach(function (p) { punkte[p.id] = p; });
  let fertig = 0;
  const auffaellig = [];
  aufgaben.forEach(function (a) {
    const wert = String(gemerkt[a.schluessel] || '').split('|');
    if (wert[0] !== a.fp || wert.length < 3) return;
    const min = Number(wert[1]), km = Number(wert[2]);
    if (!isFinite(min) || !isFinite(km)) return;
    const z = (punkte[a.punkt].zuordnung || []).filter(function (x) { return x.route === a.route; })[0];
    if (!z) return;
    z.umweg = z.umweg || {};
    z.umweg[a.richtung] = [min, km];
    fertig++;
    if (km > 2 * (a.quer_km || 0) + 8 || min > 20) auffaellig.push(a.punkt + ' ' + a.richtung + ' +' + Math.round(min) + ' min/+' + Math.round(km) + ' km');
  });
  return { fertig: fertig, auffaellig: auffaellig };
}

/** Fehlende Umwege mit ORS rechnen, bis das Zeitbudget aufgebraucht ist. merke(schluessel, wert) speichert. */
function berechneUmwege_(aufgaben, gemerkt, schluessel, merke) {
  const start = Date.now();
  const erg = { neu: 0, fehler: [], abgebrochen: false };
  if (!schluessel) { erg.fehler.push('ORS_API_KEY fehlt'); return erg; }
  for (let i = 0; i < aufgaben.length; i++) {
    const a = aufgaben[i];
    if (String(gemerkt[a.schluessel] || '').split('|')[0] === a.fp) continue;
    if (Date.now() - start > UMWEG_ZEIT_MS) { erg.abgebrochen = true; break; }
    try {
      const direkt = orsSumme_([a.a, a.b], [a.kursA, a.kursB], schluessel);
      Utilities.sleep(UMWEG_PAUSE_MS);
      const mit = orsSumme_([a.a, a.s, a.b], [a.kursA, null, a.kursB], schluessel);
      Utilities.sleep(UMWEG_PAUSE_MS);
      const w = umwegWert_(direkt.s, direkt.m, mit.s, mit.m);
      merke(a.schluessel, a.fp + '|' + w[0] + '|' + w[1]);
      erg.neu++;
    } catch (e) {
      erg.fehler.push(a.punkt + ' ' + a.richtung + ': ' + e.message);
      if (/HTTP (401|403|429)/.test(e.message)) break;   // Schlüssel/Kontingent: weitere Versuche sinnlos
    }
  }
  return erg;
}

/** ORS-Fahrt (nur Summe): { s, m }. Mit Fahrtrichtung an A/B; lehnt ORS die Richtung ab, einmal ohne. */
function orsSumme_(koordinaten, kurse, schluessel) {
  const anfrage = function (mitKurs) {
    const nutzlast = { coordinates: koordinaten, radiuses: koordinaten.map(function (k, i) { return i === 0 || i === koordinaten.length - 1 ? 350 : 1000; }) };
    if (mitKurs) nutzlast.bearings = kurse.map(function (k) { return k === null ? [] : [k, 45]; });
    return UrlFetchApp.fetch(ORS_URL_SUMME, {
      method: 'post', contentType: 'application/json', headers: { Authorization: schluessel },
      payload: JSON.stringify(nutzlast), muteHttpExceptions: true,
    });
  };
  let antwort = anfrage(true);
  if (antwort.getResponseCode() === 400) antwort = anfrage(false);
  const code = antwort.getResponseCode();
  if (code !== 200) throw new Error('ORS HTTP ' + code + ': ' + antwort.getContentText().slice(0, 120));
  const r = (JSON.parse(antwort.getContentText()).routes || [])[0];
  if (!r || !r.summary) throw new Error('ORS ohne Route');
  return { s: r.summary.duration || 0, m: r.summary.distance || 0 };
}

/**
 * Raststätte, wenn der Punkt nur in eine Fahrtrichtung erreichbar ist oder Name, Adresse
 * oder Notiz darauf hinweisen. Wird nur gesetzt, wenn er direkt an der Linie liegt.
 */
function istRaststaette_(p) {
  if (p.richtung === 'hin' || p.richtung === 'rueck') return true;
  return RASTSTAETTE_MUSTER.test([p.name, p.adresse, p.notiz].join(' '));
}

function zahlOderNull_(wert) {
  if (wert === '' || wert === null) return null;
  const n = Number(wert);
  return isNaN(n) ? null : n;
}

// ---------------------------------------------------------------------------
// GitHub — Lesen und Schreiben von Dateien im Repo über die Contents-API.
// ---------------------------------------------------------------------------

function githubKopf_() {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('GITHUB_TOKEN fehlt in den Skripteigenschaften');
  return { Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' };
}

function githubUrl_(pfad) {
  return 'https://api.github.com/repos/' + GITHUB_REPO + '/contents/' + pfad;
}

/** Legt eine Datei an oder ersetzt sie. Der sha der bestehenden Datei wird vorher geholt. */
function githubSchreibe_(pfad, inhalt, nachricht) {
  const kopf = githubKopf_();
  kopf.Accept = 'application/vnd.github+json';

  const alt = UrlFetchApp.fetch(githubUrl_(pfad) + '?ref=' + GITHUB_BRANCH, { headers: kopf, muteHttpExceptions: true });
  let sha = null;
  if (alt.getResponseCode() === 200) {
    sha = JSON.parse(alt.getContentText()).sha;
  } else if (alt.getResponseCode() !== 404) {
    throw new Error('GitHub GET ' + pfad + ' HTTP ' + alt.getResponseCode() + ': ' + alt.getContentText().slice(0, 200));
  }

  const body = { message: nachricht, content: Utilities.base64Encode(inhalt, Utilities.Charset.UTF_8), branch: GITHUB_BRANCH };
  if (sha) body.sha = sha;
  const antwort = UrlFetchApp.fetch(githubUrl_(pfad), {
    method: 'put', contentType: 'application/json', headers: kopf, payload: JSON.stringify(body), muteHttpExceptions: true,
  });
  const code = antwort.getResponseCode();
  if (code !== 200 && code !== 201) {
    throw new Error('GitHub PUT ' + pfad + ' HTTP ' + code + ': ' + antwort.getContentText().slice(0, 200));
  }
}

/** Liest eine Datei als Text; null, wenn sie nicht existiert. */
function githubLies_(pfad) {
  const kopf = githubKopf_();
  kopf.Accept = 'application/vnd.github.raw+json';
  const antwort = UrlFetchApp.fetch(githubUrl_(pfad) + '?ref=' + GITHUB_BRANCH, { headers: kopf, muteHttpExceptions: true });
  if (antwort.getResponseCode() === 404) return null;
  if (antwort.getResponseCode() !== 200) {
    throw new Error('GitHub GET ' + pfad + ' HTTP ' + antwort.getResponseCode() + ': ' + antwort.getContentText().slice(0, 200));
  }
  return antwort.getContentText('UTF-8');
}

// ---------------------------------------------------------------------------
// Projektion — Kernalgorithmus des Streckenkilometer-Modells (Brief, Abschnitt 2).
// Dieselbe Rechnung steckt später im Frontend.
// ---------------------------------------------------------------------------

/**
 * Projiziert (lat, lon) auf die Linie [[lat, lon, km, hm_hin, hm_rueck], …].
 * Lokale äquirektanguläre Projektion um lat0 = Mittel der Routenbreiten.
 * Gibt { q: Querabstand km, km, hm_hin, hm_rueck } zurück, interpoliert im nächsten Segment.
 */
function projiziere_(linie, lat, lon, lat0) {
  if (lat0 === undefined) {
    let summe = 0;
    for (let i = 0; i < linie.length; i++) summe += linie[i][0];
    lat0 = summe / linie.length;
  }
  const fx = 111.320 * Math.cos(lat0 * Math.PI / 180);
  const fy = 110.574;
  const px = lon * fx, py = lat * fy;

  let bester = { q: Infinity, km: 0, hm_hin: 0, hm_rueck: 0 };
  for (let i = 0; i < linie.length - 1; i++) {
    const a = linie[i], b = linie[i + 1];
    const ax = a[1] * fx, ay = a[0] * fy;
    const dx = b[1] * fx - ax, dy = b[0] * fy - ay;
    const l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + t * dx, cy = ay + t * dy;
    const q = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
    if (q < bester.q) {
      bester = {
        q: q,
        km: a[2] + t * (b[2] - a[2]),
        hm_hin: a[3] + t * (b[3] - a[3]),
        hm_rueck: a[4] + t * (b[4] - a[4]),
      };
    }
  }
  return bester;
}

function haversine_(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * ERDRADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

function formatiereDauer_(sekunden) {
  const h = Math.floor(sekunden / 3600);
  const min = Math.round((sekunden - h * 3600) / 60);
  return h + ' h ' + ('0' + min).slice(-2) + ' min';
}

function setzeValidierungen_(punkte) {
  const zeilen = punkte.getMaxRows() - 1;
  const sp = spaltenIndex_(punkte);
  const spalteRichtung = sp.Richtung;
  const spalteFavorit = sp.Favorit;

  punkte.getRange(2, spalteRichtung, zeilen, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(RICHTUNGEN, true).setAllowInvalid(false).build()
  );
  punkte.getRange(2, spalteFavorit, zeilen, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['ja'], true).setAllowInvalid(false).build()
  );
}


// ---------------------------------------------------------------------------
// Ladepreise (Christof, 19.09.2026): nur Direktangebote der Betreiber, kein Roaming. EnBW nur S/M/L,
// Tesla für Fremdfahrzeuge. preise.json im Repo, die App zeigt je Station den Preis ihres Betreibers.
// Aktualisieren: je Anbieter und Land ein Sprachmodell über OpenRouter mit Websuche (Plugin „web"),
// Hinweis auf die offizielle Preisseite. Nichts wird ohne Bestätigung auf der Seite „Preise" übernommen.
// Die Schweizer Ladepreiskarte (api.chargeprice.app/v1/opendata/charging_prices_ch) braucht einen
// eigenen Schlüssel (geprüft 19.09.2026) – daher auch für die Schweiz dieser Weg.
// ---------------------------------------------------------------------------

const PREISE_DATEI = 'preise.json';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const PREIS_MODELL_STANDARD = 'google/gemini-3.8-flash'; // änderbar über die Skripteigenschaft PREIS_MODELL
const LAENDER = { CH: 'Schweiz', DE: 'Deutschland', AT: 'Österreich', IT: 'Italien' };

/** Frage an das Modell für einen Anbieter-Eintrag, optional mit dem Text der offiziellen Seite. Rein rechnerisch (testbar). */
function preisFrage_(a, seitenText) {
  const land = LAENDER[a.land] || a.land;
  const besonders = a.betreiber === 'EnBW' ? ' Nur die Tarife S, M und L der EnBW mobility+ App an EnBW-eigenen Ladesäulen, keinen Ad-hoc-Preis.'
    : a.betreiber === 'Tesla' ? ' Nur der Preis für Fremdfahrzeuge (Nicht-Tesla) ohne Mitgliedschaft, als ein Tarif „Fremdfahrzeug" mit Spanne von–bis, weil je Standort verschieden.'
    : a.auch && a.auch.length ? ' Gilt auch für ' + a.auch.join(', ') + ' (gleiches Netz).'
    : '';
  return 'Aktuelle Ladepreise des Betreibers ' + a.betreiber + ' in ' + land + ' an seinen eigenen Ladestationen, ' +
    'nur Direktangebote des Betreibers (App oder Ladekarte des Betreibers), kein Roaming über andere Anbieter.' + besonders +
    '\nOffizielle Quelle, wenn möglich: ' + (a.suche || '–') +
    (seitenText ? '\nText dieser offiziellen Seite, heute abgerufen (Ausschnitte, kann unvollständig sein):\n"""\n' + seitenText + '\n"""' : '') +
    '\nBisherige Werte (' + a.waehrung + '): ' + JSON.stringify({ tarife: a.tarife, hinweis: a.hinweis }) +
    '\nAntworte NUR mit JSON in genau dieser Form: {"tarife":[{"name":"…","kwh":0.00,"kwh_bis":0.00,"grund_monat":0,"minute":0,"kw_bis":0}],' +
    '"hinweis":"kurz, deutsch","quelle":"URL","sicher":true,"grund":""}. kwh in ' + a.waehrung + ' je kWh, kwh_bis nur bei Spannen, minute nur bei ' +
    'Minutenpreisen, kw_bis nur bei leistungsabhängigen Preisen. "sicher":true, wenn du die Preise heute auf der offiziellen Seite oder in ' +
    'einer verlässlichen aktuellen Quelle bestätigt hast – auch wenn sie gleich geblieben sind; eine Spanne ist in Ordnung, wenn die Quelle ' +
    'eine nennt. Sonst gib die bisherigen Werte zurück, setze "sicher":false und nenne in "grund" kurz auf Deutsch, warum ' +
    '(z. B. „Seite nennt keine Preise", „Preis je Standort verschieden"). Nichts erfinden.';
}

/** Antwort des Modells → { tarife, hinweis, quelle, sicher } oder Fehler. Rein rechnerisch (testbar). */
function preisAntwortLesen_(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) throw new Error('keine JSON-Antwort');
  const j = JSON.parse(m[0]);
  if (!Array.isArray(j.tarife)) throw new Error('tarife fehlen');
  const zahl = function (v) { return v === undefined || v === null || v === '' ? undefined : Number(v); };
  const tarife = j.tarife.map(function (t) {
    const e = { name: String(t.name || '').slice(0, 40), kwh: zahl(t.kwh), grund_monat: zahl(t.grund_monat) || 0 };
    if (!(e.kwh >= 0.05 && e.kwh <= 2)) throw new Error('unplausibler Preis ' + t.kwh + ' bei ' + e.name);
    ['kwh_bis', 'minute', 'kw_bis'].forEach(function (k) { const v = zahl(t[k]); if (v > 0) e[k] = v; });
    if (e.kwh_bis !== undefined && !(e.kwh_bis > e.kwh && e.kwh_bis <= 2)) delete e.kwh_bis;
    return e;
  });
  const sicher = j.sicher !== false;
  return { tarife: tarife, hinweis: String(j.hinweis || '').slice(0, 200), quelle: String(j.quelle || '').slice(0, 300), sicher: sicher,
    grund: sicher ? '' : String(j.grund || '').slice(0, 200) };
}

/** Sichtbarer Text einer HTML-Seite (ohne Skripte, Stile, Tags). Rein rechnerisch (testbar). */
function seitenText_(html) {
  return String(html || '')
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&(euro|lt|gt|quot|szlig|[aouAOU]uml);/g, function (m, n) {
      return { euro: '€', lt: '<', gt: '>', quot: '"', szlig: 'ß', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü' }[n];
    })
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(Number(n)); })
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

/** Ausschnitte rund um Preisangaben (Zahl mit Währung), höchstens 4000 Zeichen; ohne Preisangabe leer. Rein rechnerisch. */
function preisAuszug_(text) {
  const muster = /\d+[.,]\d{2}\s*(€|EUR|CHF|Fr\.|Rp\.|ct|Cent)|(€|EUR|CHF|Fr\.)\s*\d+[.,]\d{2}/gi;
  const stellen = [];
  let m;
  while ((m = muster.exec(text)) !== null && stellen.length < 40) stellen.push(m.index);
  if (!stellen.length) return '';
  const stuecke = [];
  let bis = -1;
  stellen.forEach(function (i) {
    const von = Math.max(i - 200, bis + 1), ende = Math.min(text.length, i + 200);
    if (ende <= von) return;
    stuecke.push(text.slice(von, ende));
    bis = ende;
  });
  return stuecke.join(' … ').slice(0, 4000);
}

/** Seite „Preise": Vorschläge für alle Anbieter holen (parallel). Übernimmt nichts. */
function preiseVorschlagen() {
  const schluessel = PropertiesService.getScriptProperties().getProperty('OPENROUTER_API_KEY');
  if (!schluessel) return { ok: false, text: 'OPENROUTER_API_KEY fehlt in den Skripteigenschaften.' };
  const modell = PropertiesService.getScriptProperties().getProperty('PREIS_MODELL') || PREIS_MODELL_STANDARD;
  const preise = JSON.parse(githubLies_(PREISE_DATEI) || '{"anbieter":[]}');
  // Offizielle Preisseiten selbst lesen, soweit sie Preise im Text haben (EWE Go ja; Tesla sperrt, EnBW/AMAG laden per Skript nach)
  // Einzeln abrufen: ein Verbindungsfehler (nicht nur ein HTTP-Fehler) würde fetchAll für alle abbrechen
  const auszuege = preise.anbieter.map(function (a) {
    if (!a.suche) return '';
    try {
      const s = UrlFetchApp.fetch(a.suche, { muteHttpExceptions: true, followRedirects: true });
      return s.getResponseCode() === 200 ? preisAuszug_(seitenText_(s.getContentText())) : '';
    } catch (e) { return ''; }
  });
  // Erst mit der eingebauten Suche des Modells (Gemini: Google-Suche), bei Fehler nochmal mit der Standardsuche von OpenRouter
  const anfrage = function (a, i, plugin) {
    return {
      url: OPENROUTER_URL, method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + schluessel, 'HTTP-Referer': APP_URL, 'X-Title': 'Ladeplanung' },
      payload: JSON.stringify({
        model: modell, temperature: 0,
        plugins: [plugin],
        messages: [
          { role: 'system', content: 'Du recherchierst Ladepreise für Elektroautos. Antworte nur mit gültigem JSON.' },
          { role: 'user', content: preisFrage_(a, auszuege[i]) },
        ],
      }),
    };
  };
  let antworten = UrlFetchApp.fetchAll(preise.anbieter.map(function (a, i) { return anfrage(a, i, { id: 'web', engine: 'native', max_results: 5 }); }));
  const nochmal = [];
  antworten.forEach(function (r, i) { if (r.getResponseCode() !== 200) nochmal.push(i); });
  if (nochmal.length) {
    const zweite = UrlFetchApp.fetchAll(nochmal.map(function (i) { return anfrage(preise.anbieter[i], i, { id: 'web', max_results: 5 }); }));
    antworten = antworten.slice();
    nochmal.forEach(function (i, k) { antworten[i] = zweite[k]; });
  }
  const vorschlaege = preise.anbieter.map(function (a, i) {
    try {
      const code = antworten[i].getResponseCode();
      const j = JSON.parse(antworten[i].getContentText());
      if (code !== 200) throw new Error('OpenRouter HTTP ' + code + ': ' + ((j.error && j.error.message) || '').slice(0, 150));
      return { alt: a, neu: preisAntwortLesen_(j.choices[0].message.content), seite: !!auszuege[i] };
    } catch (e) {
      return { alt: a, fehler: e.message };
    }
  });
  return { ok: true, modell: modell, suche: nochmal.length ? 'teils Standardsuche' : 'Google-Suche des Modells', vorschlaege: vorschlaege };
}

/** Seite „Preise": bestätigte Werte übernehmen → preise.json mit neuem Stand (Datum = zuletzt geprüft, auch ohne Änderung). */
function preiseSpeichern(anbieter) {
  const sperre = LockService.getScriptLock();
  sperre.waitLock(30000);
  try {
    if (!Array.isArray(anbieter) || anbieter.length === 0) return { ok: false, text: 'Keine Preise übergeben.' };
    anbieter.forEach(function (a) {
      if (!a.betreiber || !a.land || !Array.isArray(a.tarife)) throw new Error('unvollständiger Eintrag');
      a.tarife.forEach(function (t) { if (!(t.kwh >= 0.05 && t.kwh <= 2)) throw new Error('unplausibler Preis bei ' + a.betreiber); });
    });
    const datei = { version: 1, stand: Utilities.formatDate(new Date(), 'Europe/Zurich', 'yyyy-MM-dd'), anbieter: anbieter };
    githubSchreibe_(PREISE_DATEI, JSON.stringify(datei, null, 1), 'preise.json aktualisiert (Apps Script v' + VERSION + ')');
    return { ok: true, text: 'Gespeichert – in der App nach 1–2 Minuten sichtbar.', preise: datei };
  } catch (e) {
    return { ok: false, text: 'Fehler: ' + e.message };
  } finally {
    sperre.releaseLock();
  }
}
