// Protokolle auf dem Originalformular (ab 2.24.0): je Messung (X-am 5000 und Prüfröhrchen) das Probenahmeprotokoll RLP (5 Seiten),
// je Probe der Probenbegleitschein (BBK). Das Formular ist Hintergrund, die Einträge stehen an seinen Feldern. Vorbelegt aus der App,
// jedes Feld lässt sich direkt auf dem Formular ändern; PDF und PNG wie bei den anderen Blättern (GSZMittel.teiler).
// Ansicht #protokoll/<art>/<id> – xam: Messung X-am (id = Zeit), roe: Röhrchenmessung (id), probe: Probe (id = Zeit).
// Die Vorlagen (Bilder der Formularseiten) liegen im Dropbox-App-Ordner unter Einsatz/_App/Probenahme/Formulare, nicht in der Web-App.
// Eigene Einträge: localStorage gsz-protokolle { '<art>:<id>': { Feld: Wert } }; was dort fehlt, kommt aus der Vorbelegung.
'use strict';
(function () {
  const E = window.GSZEinsatz, GSZ = window.GSZ, B = window.GSZBericht, MI = window.GSZMittel, M = window.GSZMessen;
  if (!E || !GSZ || !B || !MI || !MI.teiler || !M) return;
  const { esc, meldung } = E, zt = M.zahlText;
  const ORDNER = '_App/Probenahme/Formulare/', LS = 'gsz-protokolle', BREITE = 595.3, HOEHE = 841.9, TINTE = '#0a2a8a';

  // ---------------------------------------------------------------- Felder der Formulare in pt von oben links (aus den Formularfeldern des PDF ausgemessen)
  // Textfeld t…/w… [id, Seite, x, y, Breite, Höhe, Beschriftung, Vorschläge], Kästchen k… ebenso, Röhrchen r… [id, Seite, [[x, y] je Stelle], Beschriftung]
  const OPT = { E: ['Vol.%', 'ppm', 'ppb', 'mg/m³'], D: ['µSv/h', 'mSv/h', 'Sv/h'], I: ['E', 'GS'], V: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'],
    S: ['Ammoniak', 'Diethylamine', 'Salzsäure (HCl)', 'Schwefelwasserstoff', 'Chlor', 'Schwefeldioxid', 'Stickstoffdioxid', 'Acetylen', 'Kohlenstoffmonoxid', 'Ethylen', 'Phosphin', 'Wasserstoff', 'Methylmercaptan', 'Propylen', 'Kohlenstoffdioxid'] };
  const RLP = { art: 'rlp', seiten: 5, schrift: 9, datei: n => `rlp-${n}.png`, felder: [
    ['t1', 1, 163, 91.7, 78, 12.8, 'Probenummer'], ['t2', 1, 163, 114.2, 78, 12.8, 'Datum'], ['t3', 1, 302.4, 114.2, 17, 12.8, 'Beginn Stunde'],
    ['t4', 1, 332.3, 114.2, 17, 12.8, 'Beginn Minute'], ['t5', 1, 437.3, 114.2, 17, 12.8, 'Ende Stunde'], ['t6', 1, 466.9, 114.2, 17, 12.8, 'Ende Minute'],
    ['t7', 1, 163, 136.7, 347.4, 12.8, 'Einsatzstelle'], ['t8', 1, 163, 159.2, 347.4, 12.8, 'Probenahmestelle'], ['k1', 1, 242.9, 185.4, 7.4, 7.4, 'Personenschaden nein'],
    ['k2', 1, 327.8, 185.4, 7.4, 7.4, 'Personenschaden ja'], ['k3', 1, 72.6, 243.6, 7.4, 7.4, 'Probenart C (chemisch)'],
    ['k4', 1, 157.8, 243.6, 7.4, 7.4, 'Probenart B (biologisch)'], ['k5', 1, 242.9, 243.6, 7.4, 7.4, 'Probenart RN (radiologisch/nuklear)'],
    ['w1', 1, 482, 240.9, 28.4, 12.8, 'Verfahren-Nr. nach BBK', 'V'], ['k6', 1, 72.6, 271.3, 7.4, 7.4, 'Luft'], ['k7', 1, 157.8, 271.3, 7.4, 7.4, 'Boden'],
    ['k8', 1, 242.9, 271.3, 7.4, 7.4, 'Pasten'], ['k9', 1, 327.8, 271.3, 7.4, 7.4, 'Flüssigkeiten'], ['k10', 1, 412.9, 271.3, 7.4, 7.4, 'Bewuchs'],
    ['k11', 1, 157.8, 292.6, 7.4, 7.4, 'Wasser: Löschwasser'], ['k12', 1, 242.9, 292.6, 7.4, 7.4, 'Wasser: Abwasser'], ['k13', 1, 327.8, 292.6, 7.4, 7.4, 'Wasser: Gewässer'],
    ['k14', 1, 157.8, 310, 7.4, 7.4, 'Wischprobe trocken'], ['k15', 1, 242.9, 310, 7.4, 7.4, 'Wischprobe mit Wasser'],
    ['k16', 1, 327.8, 310, 7.4, 7.4, 'Wischprobe mit Ethanol'], ['k17', 1, 72.6, 327.4, 7.4, 7.4, 'Feststoffe (Pulver)'], ['k18', 1, 242.9, 327.4, 7.4, 7.4, 'Sonstiges'],
    ['t9', 1, 326, 324.7, 184.4, 12.8, 'Sonstiges (Probenart)'], ['k19', 1, 72.6, 385.9, 7.4, 7.4, 'Tenax-Röhrchen'],
    ['t10', 1, 201.8, 405.7, 12.8, 12.8, 'Tenax a) 1 Hub Ortskennung 1'], ['t11', 1, 223.5, 405.7, 12.8, 12.8, 'Tenax a) 1 Hub Ortskennung 2'],
    ['t12', 1, 245.1, 405.7, 12.8, 12.8, 'Tenax a) 1 Hub Ortskennung 3'], ['t13', 1, 295.3, 405.7, 17, 12.8, 'Tenax a) 1 Hub Beginn Stunde'],
    ['t14', 1, 324.9, 405.7, 17, 12.8, 'Tenax a) 1 Hub Beginn Minute'], ['t15', 1, 394.5, 405.7, 11.3, 12.8, 'Tenax a) 1 Hub Röhrchennummer 1'],
    ['t16', 1, 415.9, 405.7, 11.3, 12.8, 'Tenax a) 1 Hub Röhrchennummer 2'], ['t17', 1, 437.3, 405.7, 11.3, 12.8, 'Tenax a) 1 Hub Röhrchennummer 3'],
    ['t18', 1, 459, 405.7, 11.3, 12.8, 'Tenax a) 1 Hub Röhrchennummer 4'], ['t19', 1, 480.2, 405.7, 11.3, 12.8, 'Tenax a) 1 Hub Röhrchennummer 5'],
    ['t20', 1, 201.8, 444.4, 12.8, 12.8, 'Tenax b) 10 Hub Ortskennung 1'], ['t21', 1, 223.5, 444.4, 12.8, 12.8, 'Tenax b) 10 Hub Ortskennung 2'],
    ['t22', 1, 245.1, 444.4, 12.8, 12.8, 'Tenax b) 10 Hub Ortskennung 3'], ['t23', 1, 295.3, 444.4, 17, 12.8, 'Tenax b) 10 Hub Beginn Stunde'],
    ['t24', 1, 324.9, 444.4, 17, 12.8, 'Tenax b) 10 Hub Beginn Minute'], ['t25', 1, 394.5, 444.4, 11.3, 12.8, 'Tenax b) 10 Hub Röhrchennummer 1'],
    ['t26', 1, 415.9, 444.4, 11.3, 12.8, 'Tenax b) 10 Hub Röhrchennummer 2'], ['t27', 1, 437.3, 444.4, 11.3, 12.8, 'Tenax b) 10 Hub Röhrchennummer 3'],
    ['t28', 1, 459, 444.4, 11.3, 12.8, 'Tenax b) 10 Hub Röhrchennummer 4'], ['t29', 1, 480.2, 444.4, 11.3, 12.8, 'Tenax b) 10 Hub Röhrchennummer 5'],
    ['k20', 1, 72.6, 485.6, 7.4, 7.4, 'Aktivkohleröhrchen'], ['t30', 1, 232.3, 482.6, 22.7, 12.8, 'Aktivkohleröhrchen Hubzahl'],
    ['k21', 1, 72.6, 521.1, 7.4, 7.4, 'Silikagelröhrchen'], ['t31', 1, 232.3, 518.4, 22.7, 12.8, 'Silikagelröhrchen Hubzahl'], ['k22', 1, 72.6, 562.4, 7.4, 7.4, 'PE-Beutel'],
    ['k23', 1, 214.3, 562.4, 7.4, 7.4, 'PE-Flasche 250 ml'], ['k24', 1, 356.2, 562.4, 7.4, 7.4, 'Tupfer'], ['k25', 1, 157.8, 584, 7.4, 7.4, 'Glasflasche 4 ml'],
    ['k26', 1, 214.3, 584, 7.4, 7.4, 'Glasflasche 100 ml'], ['k27', 1, 285.3, 584, 7.4, 7.4, 'Glasflasche 250 ml'], ['k28', 1, 356.2, 584, 7.4, 7.4, 'Glasflasche 500 ml'],
    ['t32', 1, 184.6, 638.7, 148.2, 12.8, 'Vermutete Inhaltsstoffe'], ['k29', 1, 356.2, 642.1, 7.4, 7.4, 'Inhaltsstoffe unbekannt'],
    ['k30', 1, 157.8, 663.6, 7.4, 7.4, 'Konsistenz wässrig'], ['k31', 1, 242.9, 663.6, 7.4, 7.4, 'Konsistenz zähflüssig'],
    ['k32', 1, 356.2, 663.6, 7.4, 7.4, 'Konsistenz wachsartig/fest'], ['k33', 1, 157.8, 685, 7.4, 7.4, 'Phasenbildung keine'],
    ['k34', 1, 242.9, 685, 7.4, 7.4, 'Phasenbildung zwei Phasen'], ['k35', 1, 356.2, 685, 7.4, 7.4, 'Phasenbildung andere'],
    ['t33', 1, 368.6, 682.3, 84.9, 12.8, 'Phasenbildung andere (Text)'], ['t34', 1, 127.9, 702.5, 42.1, 12.8, 'pH-Wert'],
    ['t35', 1, 276.6, 702.5, 63.5, 12.8, 'Farbe der Probe'], ['t36', 1, 418.3, 702.5, 35.2, 12.8, 'Temperatur der Probe °C'],
    ['k36', 1, 200.1, 726.9, 7.4, 7.4, 'Öltestpapier positiv'], ['k37', 1, 271.2, 726.9, 7.4, 7.4, 'Öltestpapier negativ'],
    ['k38', 1, 200.1, 748.2, 7.4, 7.4, 'Wassernachweispaste positiv'], ['k39', 1, 271.2, 748.2, 7.4, 7.4, 'Wassernachweispaste negativ'],
    ['t37', 1, 177.5, 767.9, 162.6, 12.8, 'Sonstige Schnelltests'], ['t38', 1, 425.1, 767.9, 99.2, 12.8, 'Aussage/Wert'],
    ['k40', 2, 72.5, 118, 7.4, 7.4, 'Geruch: kein Geruch'], ['k41', 2, 185.9, 118, 7.4, 7.4, 'Geruch schwach'], ['k42', 2, 299.5, 118, 7.4, 7.4, 'Geruch mäßig'],
    ['k43', 2, 412.9, 118, 7.4, 7.4, 'Geruch stark'], ['k44', 2, 72.5, 139.4, 7.4, 7.4, 'Geruch nicht feststellbar'],
    ['k45', 2, 72.5, 166.6, 7.4, 7.4, 'Geruch scharf stechend'], ['k46', 2, 185.9, 166.6, 7.4, 7.4, 'Geruch süß'], ['k47', 2, 299.5, 166.6, 7.4, 7.4, 'Geruch aromatisch'],
    ['k48', 2, 412.9, 166.6, 7.4, 7.4, 'Geruch mineralölartig'], ['k49', 2, 72.5, 188.1, 7.4, 7.4, 'Geruch faule Eier'],
    ['k50', 2, 185.9, 188.1, 7.4, 7.4, 'Geruch fäkalartig'], ['k51', 2, 299.5, 188.1, 7.4, 7.4, 'Geruch muffig'], ['k52', 2, 412.9, 188.1, 7.4, 7.4, 'Geruch fischig'],
    ['k53', 2, 72.5, 209.6, 7.4, 7.4, 'Geruch sauer (essigartig)'], ['k54', 2, 185.9, 209.6, 7.4, 7.4, 'Geruch knoblauchartig'],
    ['k55', 2, 299.5, 209.6, 7.4, 7.4, 'Geruch undefinierbar'], ['k56', 2, 412.9, 209.6, 7.4, 7.4, 'Geruch andere'],
    ['t39', 2, 425.1, 206.6, 92.1, 12.8, 'Geruch andere (Text)'], ['t40', 2, 134.5, 272.1, 35.6, 12.8, 'Windstärke m/s'],
    ['t41', 2, 304.9, 272.1, 77.5, 12.8, 'Windrichtung (aus)'], ['t42', 2, 446.5, 272.1, 49.5, 12.8, 'Luftdruck mbar'],
    ['k57', 2, 136.4, 298.4, 7.4, 7.4, 'Wetter sonnig/wolkenfrei'], ['k58', 2, 256.9, 298.4, 7.4, 7.4, 'Wetter bewölkt'], ['k59', 2, 356.3, 298.4, 7.4, 7.4, 'Wetter Regen'],
    ['k60', 2, 441.1, 298.4, 7.4, 7.4, 'Wetter Schnee'], ['k61', 2, 136.4, 321.9, 7.4, 7.4, 'Wetter Nebel'], ['k62', 2, 256.9, 321.9, 7.4, 7.4, 'Wetter Bodenfrost'],
    ['k63', 2, 356.3, 321.9, 7.4, 7.4, 'Wetter andere'], ['t43', 2, 368.6, 318.5, 127.4, 12.8, 'Wetter andere (Text)'],
    ['t44', 2, 177, 341.3, 42.5, 12.8, 'Temperatur Luft °C'], ['t45', 2, 311.9, 341.3, 42.4, 12.8, 'Temperatur Boden °C'],
    ['t46', 2, 453.4, 341.3, 42.6, 12.8, 'Temperatur Gewässer °C'], ['t47', 2, 212.6, 363.9, 56.6, 12.8, 'Wassertiefe der Probenahme cm'],
    ['t48', 2, 453.4, 363.9, 42.6, 12.8, 'Sichttiefe cm'], ['k64', 2, 72.5, 390.3, 7.4, 7.4, 'stehendes Gewässer'], ['k65', 2, 214.4, 390.3, 7.4, 7.4, 'fließendes Gewässer'],
    ['t49', 2, 453.4, 386.9, 42.6, 12.8, 'Fließgeschwindigkeit m/s'], ['t50', 2, 70.9, 504.8, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 1'],
    ['t51', 2, 70.9, 527.3, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 2'], ['t52', 2, 70.9, 549.8, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 3'],
    ['t53', 2, 70.9, 572.3, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 4'], ['t54', 2, 70.9, 594.5, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 5'],
    ['t55', 2, 70.9, 617.3, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 6'], ['t56', 2, 70.9, 639.8, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 7'],
    ['t57', 2, 70.9, 662.3, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 8'], ['t58', 2, 70.9, 684.8, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 9'],
    ['t59', 2, 70.9, 707.3, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 10'], ['t60', 2, 70.9, 729.5, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 11'],
    ['t61', 2, 70.9, 752, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 12'], ['t62', 2, 70.9, 774.8, 460.6, 12.8, 'Beschreibung der Entnahmestelle Zeile 13'],
    ['k66', 3, 72.8, 140.4, 7.4, 7.4, 'Ex'], ['t63', 3, 255.3, 137.7, 56.5, 12.8, 'Ex Nullwert %UEG'], ['t64', 3, 411, 137.7, 56.5, 12.8, 'Ex Messwert %UEG'],
    ['k67', 3, 72.8, 161.7, 7.4, 7.4, 'O₂'], ['t65', 3, 255.3, 159, 56.5, 12.8, 'O₂ Nullwert Vol.%'], ['t66', 3, 411, 159, 56.5, 12.8, 'O₂ Messwert Vol.%'],
    ['k68', 3, 72.8, 183.1, 7.4, 7.4, 'CO'], ['t67', 3, 255.3, 180.4, 56.5, 12.8, 'CO Nullwert ppm'], ['t68', 3, 411, 180.4, 56.5, 12.8, 'CO Messwert ppm'],
    ['k69', 3, 72.8, 204.8, 7.4, 7.4, 'CO₂'], ['t69', 3, 255.3, 201.3, 56.5, 12.8, 'CO₂ Nullwert Vol.%'], ['t70', 3, 411, 201.3, 56.5, 12.8, 'CO₂ Messwert Vol.%'],
    ['k70', 3, 72.8, 226, 7.4, 7.4, 'H₂S'], ['t71', 3, 255.3, 222.8, 56.5, 12.8, 'H₂S Nullwert ppm'], ['t72', 3, 411, 222.8, 56.5, 12.8, 'H₂S Messwert ppm'],
    ['k71', 3, 72.8, 247.5, 7.4, 7.4, 'PH₃'], ['t73', 3, 255.3, 244.3, 56.5, 12.8, 'PH₃ Nullwert ppm'], ['t74', 3, 411, 244.3, 56.5, 12.8, 'PH₃ Messwert ppm'],
    ['k72', 3, 72.8, 269, 7.4, 7.4, 'weiterer Sensor'], ['t75', 3, 85, 265.6, 78, 12.8, 'weiterer Sensor Name'],
    ['t76', 3, 255.3, 265.6, 56.5, 12.8, 'weiterer Sensor Nullwert'], ['w2', 3, 316.9, 265.6, 30.5, 12.8, 'weiterer Sensor Einheit Nullwert', 'E'],
    ['t77', 3, 411, 265.6, 56.5, 12.8, 'weiterer Sensor Messwert'], ['w3', 3, 472.6, 265.6, 30.5, 12.8, 'weiterer Sensor Einheit Messwert', 'E'],
    ['k73', 3, 72.8, 296.3, 7.4, 7.4, 'PID'], ['k74', 3, 242.7, 296.3, 7.4, 7.4, 'PID Messgas unbekannt'], ['k75', 3, 398.6, 296.3, 7.4, 7.4, 'PID anderes Messgas'],
    ['t78', 3, 411, 292.9, 92.1, 12.8, 'PID Messgas'], ['t79', 3, 255.3, 313.8, 56.5, 12.8, 'PID Nullwert Skt/ppm'],
    ['t80', 3, 411, 313.8, 56.5, 12.8, 'PID Messwert Skt/ppm'], ['k76', 3, 72.8, 344.1, 7.4, 7.4, 'IMS'], ['t81', 3, 255.3, 340.7, 56.5, 12.8, 'IMS RIP Nullwert'],
    ['t82', 3, 411, 340.7, 56.5, 12.8, 'IMS RIP Messwert'], ['t83', 3, 255.3, 361.8, 56.5, 12.8, 'IMS RIN Nullwert'], ['t84', 3, 411, 361.8, 56.5, 12.8, 'IMS RIN Messwert'],
    ['t85', 3, 255.3, 382.2, 212.2, 12.8, 'IMS Stoffidentifikation'], ['t86', 3, 255.3, 402.9, 84.9, 12.8, 'IMS Bibliothek'],
    ['t87', 3, 411, 402.9, 56.5, 12.8, 'IMS Intensität'], ['k77', 3, 72.8, 432.8, 7.4, 7.4, 'weiteres Messgerät'], ['t88', 3, 85, 429.7, 78, 12.8, 'weiteres Messgerät Name'],
    ['t89', 3, 255.3, 429.7, 56.5, 12.8, 'weiteres Messgerät Nullwert'], ['w4', 3, 314.5, 429.7, 32.9, 12.8, 'weiteres Messgerät Einheit Nullwert', 'E'],
    ['t90', 3, 411, 429.7, 56.5, 12.8, 'weiteres Messgerät Messwert'], ['w5', 3, 472.6, 429.7, 30.5, 12.8, 'weiteres Messgerät Einheit Messwert', 'E'],
    ['k78', 3, 72.8, 472.4, 7.4, 7.4, 'Dosisleistung'], ['t91', 3, 255.3, 469.1, 56.5, 12.8, 'Dosisleistung Nullwert µSv/h'],
    ['t92', 3, 411, 469.1, 56.5, 12.8, 'Dosisleistung Messwert'], ['w6', 3, 470.3, 469.1, 32.9, 12.8, 'Dosisleistung Einheit', 'D'],
    ['k79', 3, 72.8, 499.8, 7.4, 7.4, 'Kontamination'], ['t93', 3, 255.3, 496.6, 56.5, 12.8, 'Kontamination Nullwert Impulse/s'],
    ['t94', 3, 411, 496.6, 56.5, 12.8, 'Kontamination Messwert Impulse/s'], ['k80', 3, 157.7, 521, 7.4, 7.4, 'Kontamination nein'],
    ['k81', 3, 214.4, 521, 7.4, 7.4, 'Kontamination ja'], ['t95', 3, 411, 518.3, 99.4, 12.8, 'Kontamination Messgerät'], ['k82', 3, 157.7, 548.5, 7.4, 7.4, 'Strahlungsart α'],
    ['k83', 3, 214.4, 548.5, 7.4, 7.4, 'Strahlungsart β'], ['k84', 3, 271.1, 548.5, 7.4, 7.4, 'Strahlungsart γ'], ['t96', 3, 411, 545.8, 99.4, 12.8, 'Nuklid'],
    ['k85', 3, 72.8, 596.5, 7.4, 7.4, 'Einzelprüfröhrchen'], ['t97', 3, 127.7, 620, 120, 12.8, 'Röhrchen Hersteller'],
    ['t98', 3, 70.6, 666.9, 177.1, 12.8, 'Röhrchen 1 Bezeichnung'], ['t99', 3, 269.4, 666.9, 49.2, 12.8, 'Röhrchen 1 Messwert'],
    ['w7', 3, 340.1, 666.9, 35.5, 12.8, 'Röhrchen 1 Einheit', 'E'], ['t100', 3, 397, 666.9, 134.5, 12.8, 'Röhrchen 1 Bemerkungen'],
    ['t101', 3, 70.6, 692.5, 177.1, 12.8, 'Röhrchen 2 Bezeichnung'], ['t102', 3, 269.4, 692.5, 49.2, 12.8, 'Röhrchen 2 Messwert'],
    ['w8', 3, 340.1, 692.5, 35.5, 12.8, 'Röhrchen 2 Einheit', 'E'], ['t103', 3, 397, 692.5, 134.5, 12.8, 'Röhrchen 2 Bemerkungen'],
    ['t104', 3, 70.6, 717.9, 177.1, 12.8, 'Röhrchen 3 Bezeichnung'], ['t105', 3, 269.4, 717.9, 49.2, 12.8, 'Röhrchen 3 Messwert'],
    ['w9', 3, 340.1, 717.9, 35.5, 12.8, 'Röhrchen 3 Einheit', 'E'], ['t106', 3, 397, 717.9, 134.5, 12.8, 'Röhrchen 3 Bemerkungen'],
    ['t107', 3, 70.6, 743.4, 177.1, 12.8, 'Röhrchen 4 Bezeichnung'], ['t108', 3, 269.4, 743.4, 49.2, 12.8, 'Röhrchen 4 Messwert'],
    ['w10', 3, 340.1, 743.4, 35.5, 12.8, 'Röhrchen 4 Einheit', 'E'], ['t109', 3, 397, 743.4, 134.5, 12.8, 'Röhrchen 4 Bemerkungen'],
    ['t110', 3, 70.6, 768.7, 177.1, 12.8, 'Röhrchen 5 Bezeichnung'], ['t111', 3, 269.4, 768.7, 49.2, 12.8, 'Röhrchen 5 Messwert'],
    ['w11', 3, 340.1, 768.7, 35.5, 12.8, 'Röhrchen 5 Einheit', 'E'], ['t112', 3, 397, 768.7, 134.5, 12.8, 'Röhrchen 5 Bemerkungen'],
    ['k86', 4, 72.8, 120.9, 7.4, 7.4, 'Simultantest Set I'], ['k87', 4, 320.8, 120.9, 7.4, 7.4, 'Simultantest Set II'],
    ['k88', 4, 72.8, 331.3, 7.4, 7.4, 'Simultantest Set III'], ['k89', 4, 320.8, 331.3, 7.4, 7.4, 'weiteres Simultantest-Set'],
    ['t113', 4, 350.1, 328, 141.6, 12.8, 'weiteres Set Name'], ['t114', 4, 343.1, 379.9, 83.4, 12.8, 'weiteres Set Röhrchen 1'],
    ['k90', 4, 455.5, 367.7, 7.4, 7.4, 'weiteres Set Röhrchen 1 Markierung 1'], ['k91', 4, 483.9, 367.7, 7.4, 7.4, 'weiteres Set Röhrchen 1 Markierung 2'],
    ['t115', 4, 343.1, 415.3, 83.4, 12.8, 'weiteres Set Röhrchen 2'], ['k92', 4, 455.5, 403.1, 7.4, 7.4, 'weiteres Set Röhrchen 2 Markierung 1'],
    ['k93', 4, 483.9, 403.1, 7.4, 7.4, 'weiteres Set Röhrchen 2 Markierung 2'], ['t116', 4, 343.1, 450.7, 83.4, 12.8, 'weiteres Set Röhrchen 3'],
    ['k94', 4, 455.5, 438.8, 7.4, 7.4, 'weiteres Set Röhrchen 3 Markierung 1'], ['k95', 4, 483.9, 438.8, 7.4, 7.4, 'weiteres Set Röhrchen 3 Markierung 2'],
    ['t117', 4, 343.1, 486.2, 83.4, 12.8, 'weiteres Set Röhrchen 4'], ['k96', 4, 455.5, 474.6, 7.4, 7.4, 'weiteres Set Röhrchen 4 Markierung 1'],
    ['k97', 4, 483.9, 474.6, 7.4, 7.4, 'weiteres Set Röhrchen 4 Markierung 2'], ['t118', 4, 343.1, 521.4, 83.4, 12.8, 'weiteres Set Röhrchen 5'],
    ['k98', 4, 455.5, 509.6, 7.4, 7.4, 'weiteres Set Röhrchen 5 Markierung 1'], ['k99', 4, 483.9, 509.6, 7.4, 7.4, 'weiteres Set Röhrchen 5 Markierung 2'],
    ['k100', 4, 72.8, 563.3, 7.4, 7.4, 'Polytec IV (Gastec)'], ['k101', 4, 289.9, 589.6, 7.4, 7.4, 'Polytec Bereich 1 verfärbt'],
    ['k102', 4, 326.6, 589.6, 7.4, 7.4, 'Polytec Bereich 2 verfärbt'], ['k103', 4, 354.9, 589.6, 7.4, 7.4, 'Polytec Bereich 3 verfärbt'],
    ['k104', 4, 371.9, 589.6, 7.4, 7.4, 'Polytec Bereich 4 verfärbt'], ['k105', 4, 390.4, 589.6, 7.4, 7.4, 'Polytec Bereich 5 verfärbt'],
    ['k106', 4, 435.6, 589.6, 7.4, 7.4, 'Polytec Bereich 6 verfärbt'], ['k107', 4, 468.2, 589.6, 7.4, 7.4, 'Polytec Bereich 7 verfärbt'],
    ['w12', 4, 283.8, 605.8, 18.4, 12.8, 'Polytec Bereich 1 Intensität', 'I'], ['w14', 4, 320.3, 605.8, 18.4, 12.8, 'Polytec Bereich 2 Intensität', 'I'],
    ['w15', 4, 347.4, 605.8, 18.4, 12.8, 'Polytec Bereich 3 Intensität', 'I'], ['w16', 4, 366.2, 605.8, 18.4, 12.8, 'Polytec Bereich 4 Intensität', 'I'],
    ['w17', 4, 385.8, 605.8, 18.4, 12.8, 'Polytec Bereich 5 Intensität', 'I'], ['w19', 4, 430.7, 605.8, 18.4, 12.8, 'Polytec Bereich 6 Intensität', 'I'],
    ['w18', 4, 464.6, 605.8, 18.4, 12.8, 'Polytec Bereich 7 Intensität', 'I'], ['w20', 4, 71.3, 715.5, 169.5, 12.8, 'Polytec Substanz 1', 'S'],
    ['t119', 4, 269.4, 715.8, 63.3, 12.8, 'Polytec Substanz 1 Konzentration'], ['w21', 4, 354.3, 715.8, 30.9, 12.8, 'Polytec Substanz 1 Einheit', 'E'],
    ['w22', 4, 71.3, 740.8, 169.5, 12.8, 'Polytec Substanz 2', 'S'], ['t120', 4, 269.4, 740.8, 63.3, 12.8, 'Polytec Substanz 2 Konzentration'],
    ['w23', 4, 354.3, 740.8, 30.9, 12.8, 'Polytec Substanz 2 Einheit', 'E'], ['w24', 4, 71.3, 766.1, 169.5, 12.8, 'Polytec Substanz 3', 'S'],
    ['t121', 4, 269.4, 766.1, 63.3, 12.8, 'Polytec Substanz 3 Konzentration'], ['w25', 4, 354.3, 766.1, 30.9, 12.8, 'Polytec Substanz 3 Einheit', 'E'],
    ['r1', 4, [[78.8, 157.9], [186.4, 157.9], [202.3, 157.9], [265, 157.9]], 'Set I Nitrose Gase'],
    ['r2', 4, [[78.8, 189.1], [184.9, 189.1], [198.4, 189.1], [221.3, 189.1], [236.3, 189.1], [265, 189.1]], 'Set I Ammoniak'],
    ['r3', 4, [[78.8, 220.3], [183.2, 220.3], [195.5, 220.3], [206.9, 220.3], [221.3, 220.3], [265, 220.3]], 'Set I Kohlenstoffmonoxid'],
    ['r4', 4, [[78.8, 251.4], [186, 251.4], [202.7, 251.4], [265, 251.4]], 'Set I Blausäure'],
    ['r5', 4, [[78.8, 282.8], [182.4, 282.8], [194.5, 282.8], [206.9, 282.8], [221.3, 282.8], [265.1, 282.8]], 'Set I Salzsäure'],
    ['r6', 4, [[326.3, 157.9], [429.8, 157.9], [440.6, 157.9], [454.1, 157.9], [511.7, 157.9]], 'Set II Phosgen'],
    ['r7', 4, [[326.3, 189.1], [432.6, 189.1], [449.1, 189.1], [511.7, 189.1]], 'Set II Phosphin'],
    ['r8', 4, [[326.3, 220.3], [431.1, 220.3], [445.6, 220.3], [464.6, 220.3], [479.6, 220.3], [511.7, 220.3]], 'Set II Schwefelwasserstoff'],
    ['r9', 4, [[326.3, 251.4], [431.1, 251.4], [453.2, 251.4], [468.2, 251.4], [511.7, 251.4]], 'Set II Chlor'],
    ['r10', 4, [[326.3, 282.8], [434.4, 282.8], [453.2, 282.8], [511.7, 282.8]], 'Set II Schwefeldioxid'],
    ['r11', 4, [[80.1, 367.7], [186.2, 367.7], [202.3, 367.7], [222.8, 367.7], [238.3, 367.7], [264.6, 367.7]], 'Set III Chlorierte KW'],
    ['r12', 4, [[80.1, 398.8], [186.2, 398.8], [206.8, 398.8], [224.2, 398.8], [242.1, 398.8], [265.1, 398.8]], 'Set III Aliphaten'],
    ['r13', 4, [[80.1, 430.1], [186.2, 430.1], [203.5, 430.1], [221.3, 430.1], [264.6, 430.1]], 'Set III Alkohole'],
    ['r14', 4, [[80.1, 461.1], [184.9, 461.1], [197.3, 461.1], [211.4, 461.1], [237.4, 461.1], [264.6, 461.1], [253.1, 461.1]], 'Set III Aromaten'],
    ['r15', 4, [[80.1, 492.4], [182.6, 492.4], [192.8, 492.4], [205.8, 492.4], [264.6, 492.4]], 'Set III Ketone'],
    ['r16', 4, [[326.3, 381.8], [431.1, 382], [447, 382], [462.6, 382], [475.4, 382], [491.6, 382], [511.7, 382]], 'weiteres Set Röhrchen 1'],
    ['r17', 4, [[326.3, 416.7], [432.6, 417.4], [447, 417.4], [462.9, 417.4], [475.4, 417.4], [491.6, 417.4], [511.7, 417.4]], 'weiteres Set Röhrchen 2'],
    ['r18', 4, [[326.3, 452.6], [432.6, 452.6], [447, 452.6], [462.9, 452.6], [475.4, 452.6], [491.6, 452.6], [511.7, 452.6]], 'weiteres Set Röhrchen 3'],
    ['r19', 4, [[326.3, 488.3], [432.6, 488.3], [447, 488.3], [462.6, 488.3], [475.4, 488.3], [491.6, 488.3], [511.7, 488.3]], 'weiteres Set Röhrchen 4'],
    ['r20', 4, [[326.3, 523.6], [432.6, 523.6], [447, 523.6], [462.9, 523.6], [475.4, 523.6], [491.6, 523.6], [511.7, 523.6]], 'weiteres Set Röhrchen 5'],
    ['t122', 5, 241, 214.3, 35.7, 12.8, 'Aufbewahrungstemperatur °C'], ['k108', 5, 72.8, 334.5, 7.4, 7.4, 'Probe zur Auswertung ja'],
    ['k109', 5, 171.9, 334.5, 7.4, 7.4, 'Probe zur Auswertung nein'], ['t123', 5, 170.4, 357.4, 112.9, 12.8, 'Veranlasst durch'],
    ['t124', 5, 382.7, 357.4, 141.6, 12.8, 'Veranlasst durch Funktion'], ['t125', 5, 170.4, 395.8, 112.9, 12.8, 'Ansprechpartner'],
    ['t126', 5, 382.7, 395.8, 141.6, 12.8, 'Ansprechpartner Funktion'], ['t127', 5, 170.4, 421.5, 353.8, 12.8, 'Telefonnummern'],
    ['t128', 5, 170.4, 446.8, 353.8, 12.8, 'E-Mail-Adresse'], ['t129', 5, 170.4, 485.8, 112.9, 12.8, 'Protokollführer'], ['t130', 5, 382.7, 485.8, 141.6, 12.8, 'Probenehmer'],
    ['t131', 5, 170.4, 511.1, 112.9, 12.8, 'Funkrufname FZ'], ['t132', 5, 382.7, 511.1, 141.6, 12.8, 'Funkgruppe'],
    ['t133', 5, 170.4, 550.1, 112.9, 12.8, 'Kurierfahrzeug (FZ-Kennung)']
  ] };
  const BBK = { art: 'bbk', seiten: 1, schrift: 11, datei: () => 'begleitschein.png', felder: [
    ['k1', 1, 136.6, 343.2, 25, 24.7, 'Kann enthalten: chemisch'], ['k2', 1, 285, 343.2, 25.3, 24.7, 'Kann enthalten: radiologisch'], ['k3', 1, 433.8, 343.2, 24.9, 24.7, 'Kann enthalten: biologisch'],
    ['t1', 1, 113, 404.3, 188.5, 15, 'Probe Nr.'], ['t2', 1, 357.6, 404.3, 188.4, 15, 'Einheit'], ['t3', 1, 177.4, 438.3, 368.6, 15, 'Name Probenehmer'],
    ['t4', 1, 97.2, 472.2, 204.3, 15, 'Name Probenehmer, zweite Zeile'], ['t5', 1, 361.7, 472.2, 184.3, 15, 'Uhrzeit'], ['t6', 1, 173.3, 506.2, 372.7, 15, 'Ort Entnahmestelle'],
    ['k4', 1, 434.2, 538.3, 24.2, 23.8, 'Radioaktive Probe: Beutel außen kontaminationsfrei'], ['t7', 1, 209.3, 574.2, 336.7, 15, 'Ortsdosisleistung µSv/h'],
    ['t8', 1, 109.2, 608, 436.8, 15, 'pH-Wert'], ['t9', 1, 113, 642, 433, 15, 'Sonstiges'], ['t10', 1, 49, 675.9, 497, 15, 'Sonstiges, Zeile 2'], ['t11', 1, 49, 709.8, 497, 15, 'Sonstiges, Zeile 3'],
  ] };
  for (const f of [RLP, BBK]) f.felder = f.felder.map(([id, s, ...r]) => id[0] === 'r' ? { id, typ: 'r', s, pos: r[0], l: r[1] } : { id, typ: id[0] === 'k' ? 'k' : 't', s, x: r[0], y: r[1], w: r[2], h: r[3], l: r[4], o: r[5] });

  // ---------------------------------------------------------------- Vorbelegung aus den Daten der App
  const zwei = n => String(n).padStart(2, '0');
  const datum = t => { const d = new Date(t); return `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const hm = t => { const d = new Date(t); return [zwei(d.getHours()), zwei(d.getMinutes())]; };
  const koord = pin => pin ? `${pin.lat.toFixed(5)}, ${pin.lon.toFixed(5)}` : '';
  const punktNr = zeit => { const p = window.GSZMesswerte && GSZMesswerte.messpunkte().find(x => x.zeit === zeit && x.art !== 'probe'); return p ? 'Messpunkt ' + p.nr : ''; };
  // Seite 3: Kästchen und Messwert je Kanal (X-am und Mehrgasmessgerät der Röhrchenmessung)
  const KANAL = { ex: ['k66', 't64'], o2: ['k67', 't66'], co: ['k68', 't68'], co2: ['k69', 't70'], pid: ['k73', 't80'] };
  // Seite 4: Röhrchen der Simultantest-Sets je Kanal der App – Stelle hinter der 1. bzw. 2. Markierung auf dem Formular (0 = keine Verfärbung)
  const SET = { set1: ['k86', ['r3', 2, 4], ['r4', 2], ['r5', 2, 4], ['r1', 2], ['r2', 2, 4]], set2: ['k87', ['r10', 2], ['r9', 3], ['r8', 2, 4], ['r7', 2], ['r6', 3]],
    set3: ['k88', ['r15', 2, 3], ['r14', 3, 6], ['r13', 2, 3], ['r12', 3, 4], ['r11', 2, 4]] };
  // gemeinsam für beide Messungen: Datum, Beginn, Einsatzstelle, Probenart C/Luft, Ansprechpartner (Abschnittsleiter Gefahrstoffe)
  function messung(t) {
    const [h, m] = hm(t), v = { t2: datum(t), t3: h, t4: m, k3: true, k6: true }, e = B.aktiv() && t >= B.einsatz.beginn ? B.einsatz : null;
    const al = e && e.abschnitte && e.abschnitte.leiter;
    if (e) v.t7 = e.ort || e.stichwort || '';
    if (al && al.name) Object.assign(v, { t125: al.name, t126: 'Abschnittsleiter Gefahrstoffe', t132: al.kanal || '' });
    return v;
  }
  const kanaele = (v, werte) => { for (const [id, [k, t]] of Object.entries(KANAL)) { const w = M.zahl(werte[id]); if (w !== null) { v[k] = true; v[t] = zt(w); } } };
  // Beschreibung der Entnahmestelle (Seite 2): 13 Zeilen, lange Texte umbrochen
  function beschreibung(v, texte) {
    const zeilen = [];
    for (const t of texte.filter(Boolean)) { let z = ''; for (const w of t.split(' ')) { if (z && (z + ' ' + w).length > 95) { zeilen.push(z); z = w; } else z = z ? z + ' ' + w : w; } zeilen.push(z); }
    zeilen.slice(0, 13).forEach((z, i) => { v['t' + (50 + i)] = z; });
  }
  const LAGE = { brand: 'Brand (Simultantest und Einzelröhrchen)', einzel: 'einzelne Röhrchen', bekannt: 'bekannter Gefahrstoff', unbekannt: 'unbekannter Gefahrstoff (Blatt A–E)' };

  function quelle(art, id) {
    const ui = window.GSZMessenUI, pr = window.GSZProbenahme;
    if (art === 'xam') {
      const m = B.aktiv() && B.einsatz.messungen.find(x => String(x.zeit) === id), g = m && B.gueltig(m);
      if (!g) return null;
      const n = B.einsatz.messungen.slice().sort((p, q) => p.zeit - q.zeit).indexOf(m) + 1, v = messung(m.zeit);
      Object.assign(v, { t1: punktNr(m.zeit) || `Messung ${n}`, t8: [g.ort, koord(g.pin)].filter(Boolean).join(' · ') });
      kanaele(v, g.werte);
      beschreibung(v, ['Messung mit dem Mehrgasmessgerät Dräger X-am 5000.', g.extra && `Weitere Messung: ${g.extra}`]);
      return { form: RLP, titel: 'Messprotokoll', unter: `Messung ${n} · ${hm(m.zeit).join(':')} Uhr${g.ort ? ' · ' + g.ort : ''}`, eltern: `messung/zeigen/${m.zeit}`, datei: `Messprotokoll Messung ${n}`, v };
    }
    if (art === 'roe' && ui) {
      const mm = ui.daten().messungen.find(x => x.id === id);
      if (!mm) return null;
      const v = messung(mm.beginn), z = ui.zeilen(mm), einzel = z.filter(r => r[0] !== 'Mehrgasmessgerät' && r[0] !== 'Blatt A' && !r[5]), frei = mm.lage === 'frei';
      if (mm.ende) [v.t5, v.t6] = hm(mm.ende);
      Object.assign(v, { t1: punktNr(mm.beginn), t8: [ui.ortText({ ...mm, trupp: '' }), koord(mm.pin)].filter(Boolean).join(' · '), t130: mm.trupp || '' });
      kanaele(v, mm.mehrgas || {});
      if (einzel.length) Object.assign(v, { k85: true, t97: 'Dräger' });
      einzel.slice(0, 5).forEach(([name, erg, bew], i) => {
        const w = /^([<>≤≥]?\s*\d[\d.,]*)\s+(\S.*)$/.exec(erg), k = 98 + 3 * i;
        v['t' + k] = name;
        if (w) Object.assign(v, { ['t' + (k + 1)]: w[1], ['w' + (7 + i)]: w[2], ['t' + (k + 2)]: bew }); else v['t' + (k + 2)] = [erg, bew].filter(Boolean).join(' – ');
      });
      for (const s of M.SETS) {
        const w = (mm.sets || {})[s.id], f = SET[s.id];
        if (!w || !Object.keys(w).length) continue;
        if (f) {
          v[f[0]] = true;
          for (const [i, st] of Object.entries(w)) { const [r, ...stellen] = f[Number(i) + 1] || []; const k = s.kanaele[i].marken.slice(0, Number(st)).filter(x => x !== null).length; if (r) v[r] = k ? stellen[k - 1] : 0; }
        } else if (!v.k89) {
          // weiteres Set (z. B. Leitsubstanzen vfdb): Röhrchen beschriften, erreichte Markierung ankreuzen
          Object.assign(v, { k89: true, t113: s.name.replace(/^Simultantest(-Set)? ?/, '') });
          s.kanaele.slice(0, 5).forEach((kn, i) => { v['t' + (114 + i)] = kn.name; const st = Number(w[i]); if (st) v['k' + (89 + 2 * i + st)] = true; });
        }
      }
      beschreibung(v, [frei ? `${ui.lageText(mm)}.` : `Messung mit Prüfröhrchen nach der Dräger-Messstrategie 1.6, Lage: ${LAGE[mm.lage] || LAGE.unbekannt}.`,
        ...z.filter(r => r[5] === 'frei').map(([n, e, b]) => `${n}: ${[e, b].filter(Boolean).join(' – ')}`),
        ...z.filter(r => r[0] === 'Blatt A').map(r => `Blatt A: ${r[1]}`), ...einzel.slice(5).map(([n, e, b]) => `${n}: ${[e, b].filter(Boolean).join(' – ')}`)]);
      return { form: RLP, titel: 'Messprotokoll', unter: `${frei ? 'Eigene Messung' : 'Prüfröhrchen'} · ${datum(mm.beginn)} ${hm(mm.beginn).join(':')} Uhr${mm.ort ? ' · ' + mm.ort : ''}`, eltern: 'messen/verlauf', datei: `Messprotokoll ${frei ? 'eigene Messung' : 'Röhrchen'} ${datum(mm.beginn)} ${hm(mm.beginn).join('-')}`, v };
    }
    if (art === 'probe' && pr) {
      const p = pr.proben().find(x => String(x.zeit) === id);
      if (!p) return null;
      const kat = (/^(RN|C|B)/.exec(p.code || '') || [])[1];
      const v = { t1: p.nr, t2: 'Gefahrstoffzug Rhein-Lahn-Kreis, TE Miehlen', t5: `${datum(p.zeit)}, ${hm(p.zeit).join(':')} Uhr`, t6: [p.ort, koord(p.pin)].filter(Boolean).join(' · '),
        t9: `${p.code} ${p.titel}`, t10: p.bemerkung || '', ...(kat ? { [{ C: 'k1', RN: 'k2', B: 'k3' }[kat]]: true } : {}) };
      return { form: BBK, titel: 'Probenbegleitschein', unter: `Probe ${p.nr} · ${p.code} ${p.titel}`, eltern: `probe/${encodeURIComponent(p.code)}`, datei: `Probenbegleitschein ${p.nr}`, v };
    }
    return null;
  }

  // ---------------------------------------------------------------- eigene Einträge
  let speicher = (() => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || {}; } catch { return {}; } })();
  const sichern = () => { try { localStorage.setItem(LS, JSON.stringify(speicher)); } catch { meldung('Speicher voll – Eintrag nicht gesichert.', 5000); } };

  // ---------------------------------------------------------------- Seite als SVG (nur die Einträge, das Formular liegt darunter)
  let mess = null;
  const breite = (t, px) => { mess = mess || document.createElement('canvas').getContext('2d'); mess.font = `${px}px Helvetica, Arial, sans-serif`; return mess.measureText(t).width; };
  const r2 = v => Math.round(v * 100) / 100;
  function svgSeite(form, s, w) {
    const teile = [];
    for (const f of form.felder) {
      const x = w[f.id];
      if (f.s !== s || x === undefined || x === null || x === '' || x === false) continue;
      if (f.typ === 't') {
        // zu lang: kleiner bis 5 pt, dann gestaucht – nie über das Feld hinaus
        const platz = (f.w - 2) * .97, t = String(x); let px = Math.min(form.schrift, f.h * .75); const b = breite(t, px);
        if (b > platz) px = Math.max(5, px * platz / b);
        teile.push(`<text x="${r2(f.x + 1)}" y="${r2(f.y + f.h * .78)}" font-size="${r2(px)}"${breite(t, px) > platz ? ` textLength="${r2(platz)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(t)}</text>`);
      } else if (f.typ === 'k') {
        const i = f.w * .12, a = f.x + i, b = f.x + f.w - i, o = f.y + i, u = f.y + f.h - i;
        teile.push(`<path d="M${r2(a)} ${r2(o)}L${r2(b)} ${r2(u)}M${r2(b)} ${r2(o)}L${r2(a)} ${r2(u)}" stroke="${TINTE}" stroke-width="${r2(Math.max(1.1, f.w * .14))}" stroke-linecap="round" fill="none"/>`);
      } else if (f.pos[x]) {
        const [cx, cy] = f.pos[x].map(v => r2(v + 4.25));
        teile.push(`<circle cx="${cx}" cy="${cy}" r="3.6" fill="none" stroke="${TINTE}" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="2.1" fill="${TINTE}"/>`);
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BREITE} ${HOEHE}" width="${BREITE}" height="${HOEHE}" font-family="Helvetica, Arial, sans-serif" fill="${TINTE}">${teile.join('')}</svg>`;
  }

  // ---------------------------------------------------------------- Stile
  const st = document.createElement('style');
  st.textContent = `
  .em-planseite > .pf-blatt { flex: 1 1 auto; min-height: 12rem; }
  .pf-blatt { overflow: auto; overscroll-behavior: contain; border-radius: var(--radius-m); background: var(--surface3); padding: .6rem; display: flex; flex-direction: column; gap: .6rem; align-items: flex-start; }
  .pf-seite { position: relative; flex: none; margin-inline: auto; width: calc(min(100%, 62rem) * var(--z, 1)); container-type: inline-size; background: #fff; box-shadow: 0 1px 4px rgba(0, 0, 0, .3); }
  .pf-seite > img { display: block; width: 100%; height: auto; aspect-ratio: ${BREITE} / ${HOEHE}; }
  .pf-seite > input { position: absolute; box-sizing: border-box; margin: 0; padding: 0 .15cqw; min-height: 0; border: 0; border-radius: 0; background: rgba(255, 200, 0, .18); color: ${TINTE};
    font: calc(var(--fs) * 100cqw / ${BREITE}) Helvetica, Arial, sans-serif; line-height: 1; }
  .pf-seite > input:focus { outline: 2px solid var(--akzent); outline-offset: 1px; background: #fff; }
  .pf-seite > button { position: absolute; box-sizing: border-box; margin: 0; padding: 0; min-width: 0; min-height: 0; border: 0; background: none; display: grid; place-items: center; cursor: pointer; }
  .pf-seite > button > i { display: block; width: var(--b); aspect-ratio: 1; box-sizing: border-box; }
  .pf-k > i { background: rgba(255, 200, 0, .25); }
  .pf-k[aria-pressed="true"] > i { background: center / 100% no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.5 1.5l7 7M8.5 1.5l-7 7' stroke='%230a2a8a' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"); }
  .pf-r > i { border-radius: 50%; border: 1px solid rgba(10, 42, 138, .35); }
  .pf-r[aria-pressed="true"] > i { border: 1.5px solid ${TINTE}; background: radial-gradient(circle, ${TINTE} 0 45%, transparent 47%); }
  .pf-seite > button:focus-visible { outline: 2px solid var(--akzent); }
  .pf-hinweis { margin: 0; }
  `;
  document.head.appendChild(st);

  // ---------------------------------------------------------------- Ansicht
  const pz = (v, ganz) => `${r2(v / ganz * 100)}%`;
  function seiteHtml(form, s, w, url) {
    const teile = form.felder.filter(f => f.s === s).map(f => {
      if (f.typ === 't') return `<input data-f="${f.id}" aria-label="${esc(f.l)}" value="${esc(w[f.id] ?? '')}"${f.o ? ` list="pf-${f.o}"` : ''} autocomplete="off" spellcheck="false"
        style="left:${pz(f.x, BREITE)};top:${pz(f.y, HOEHE)};width:${pz(f.w, BREITE)};height:${pz(f.h, HOEHE)};--fs:${Math.min(form.schrift, f.h * .75)}">`;
      if (f.typ === 'k') { const g = Math.max(f.w, 15), x = f.x + f.w / 2 - g / 2, y = f.y + f.h / 2 - g / 2;
        return `<button type="button" class="pf-k" data-f="${f.id}" aria-label="${esc(f.l)}" aria-pressed="${!!w[f.id]}" style="left:${pz(x, BREITE)};top:${pz(y, HOEHE)};width:${pz(g, BREITE)};height:${pz(g, HOEHE)};--b:${r2(f.w / g * 100)}%"><i></i></button>`; }
      return f.pos.map(([x, y], i) => `<button type="button" class="pf-r" data-f="${f.id}" data-i="${i}" aria-label="${esc(f.l)}: ${i ? `Verfärbung bis Stelle ${i}` : 'keine Verfärbung'}" aria-pressed="${w[f.id] === i}"
        style="left:${pz(x - .75, BREITE)};top:${pz(y - .75, HOEHE)};width:${pz(10, BREITE)};height:${pz(10, HOEHE)};--b:85%"><i></i></button>`).join('');
    });
    return `<div class="pf-seite" data-seite="${s}"><img alt="${form.seiten > 1 ? `Seite ${s} von ${form.seiten}` : 'Formular'}" src="${esc(url)}">${teile.join('')}</div>`;
  }
  // Vorlagen aus dem App-Ordner: { urls, bilder } der Formularseiten, null wenn sie fehlen
  async function vorlagen(form) {
    const a = E.ad && E.ad();
    if (a && a.verbunden && a.verbunden() && !(E.dateien || []).length && E.listeHolen) await E.listeHolen(false);
    const namen = Array.from({ length: form.seiten }, (_, i) => ORDNER + form.datei(i + 1));
    const da = namen.every(n => (E.dateien || []).some(d => !d.ordner && String(d.pfad).normalize('NFC') === n));
    const urls = da ? await Promise.all(namen.map(n => E.objektUrl(n))).catch(() => null) : null;
    return urls && { urls, bilder: await Promise.all(urls.map(u => new Promise(ok => { const b = new Image(); b.onload = () => ok(b); b.onerror = () => ok(null); b.src = u; }))) };
  }
  // Beim Beenden des Einsatzes: alle Protokolle mit ihren Werten festhalten – danach findet quelle() die X-am-Messungen nicht mehr
  function fuerBericht(ab) {
    const ui = window.GSZMessenUI, pr = window.GSZProbenahme, namen = new Set();
    const ids = [...(B.aktiv() ? B.einsatz.messungen.filter(m => m.zeit >= ab).map(m => ['xam', String(m.zeit)]) : []),
      ...(ui ? ui.daten().messungen.filter(mm => mm.beginn >= ab && (mm.ende || mm.lage !== 'frei')).map(mm => ['roe', mm.id]) : []),
      ...(pr ? pr.proben().filter(p => p.zeit >= ab).map(p => ['probe', String(p.zeit)]) : [])];
    return ids.map(([art, id]) => {
      const q = quelle(art, id);
      if (!q) return null;
      let datei = q.datei;
      for (let i = 2; namen.has(datei); i++) datei = `${q.datei} (${i})`;
      namen.add(datei);
      return { art, id, titel: q.titel, unter: q.unter, datei, werte: { ...q.v, ...(speicher[`${art}:${id}`] || {}) } };
    }).filter(Boolean);
  }
  // PDF eines festgehaltenen Protokolls; null, wenn die Formularvorlagen fehlen
  async function pdf(art, werte) {
    const form = art === 'probe' ? BBK : RLP, v = await vorlagen(form);
    return v && MI.teiler('', async () => v.bilder.map((b, i) => ({ svg: svgSeite(form, i + 1, werte), quer: false, grund: b }))).erzeugen('pdf');
  }
  const el = E.ansichtElement('protokollansicht');
  let lauf = 0;
  async function zeigen(param) {
    const nr = ++lauf, [art, id] = String(param || '').split('/').map(decodeURIComponent), q = quelle(art, id);
    el.innerHTML = '';
    if (!q) { el.appendChild(E.kopf({ titel: 'Protokoll', eltern: art === 'probe' ? 'probe' : 'messen' }));
      el.insertAdjacentHTML('beforeend', '<section class="kachel ez-karte"><div class="ez-leer">Diese Messung oder Probe gibt es auf diesem Gerät nicht (mehr). Messungen mit dem X-am gehören zum laufenden Einsatz.</div></section>'); return; }
    const { form } = q, schl = `${art}:${id}`;
    el.appendChild(E.kopf({ titel: q.titel, unter: esc(q.unter), eltern: q.eltern }));
    const c = document.createElement('div'); c.className = 'em-seite em-planseite hoch'; c.innerHTML = '<div class="ez-leer">Formular wird geladen …</div>'; el.appendChild(c);
    const a = E.ad && E.ad(), v = await vorlagen(form);
    if (nr !== lauf) return;
    if (!v) { c.innerHTML = `<section class="kachel ez-karte"><div class="ez-leer">Die Formularvorlagen liegen im Dropbox-App-Ordner (Einsatz › _App › Probenahme › Formulare). ${a && a.verbinden && !(a.verbunden && a.verbunden()) ? 'Dazu einmal mit Dropbox verbinden.' : 'Dort fehlen sie noch.'}</div></section>`; return; }
    const { urls, bilder } = v;
    const werte = () => ({ ...quelle(art, id).v, ...(speicher[schl] || {}) });
    const teiler = MI.teiler(q.datei, async () => { const w = werte(); return bilder.map((b, i) => ({ svg: svgSeite(form, i + 1, w), quer: false, grund: b })); });
    let zoom = 1, warten = 0;
    const bereit = () => { clearTimeout(warten); warten = setTimeout(() => teiler.vorbereiten(JSON.stringify(werte())), 1200); };
    const w0 = werte();
    c.innerHTML = `${teiler.leiste()}<p class="ez-klein pf-hinweis">${form === RLP ? 'Vorbelegt aus der Messung' : 'Vorbelegt aus der Probe'}. Felder auf dem Formular antippen und ergänzen, Kästchen und Punkte durch Antippen setzen.</p>
      ${Object.entries(OPT).map(([k, l]) => `<datalist id="pf-${k}">${l.map(o => `<option value="${esc(o)}">`).join('')}</datalist>`).join('')}
      <div class="pf-blatt" tabindex="-1" role="region" aria-label="${esc(q.titel)}" style="--z:1">${urls.map((u, i) => seiteHtml(form, i + 1, w0, u)).join('')}</div>`;
    teiler.vorbereiten(JSON.stringify(w0));
    const setzen = (f, wert) => { (speicher[schl] = speicher[schl] || {})[f] = wert; sichern(); bereit(); };
    c.addEventListener('input', e => { const i = e.target.closest('input[data-f]'); if (i) setzen(i.dataset.f, i.value); });
    c.addEventListener('click', e => {
      const k = e.target.closest('[data-plan], [data-zoom], button[data-f]'); if (!k) return;
      if (k.dataset.plan) return teiler.ausgeben(k.dataset.plan, k.hasAttribute('data-teilen'));
      if (k.dataset.zoom) { zoom = k.dataset.zoom === '0' ? 1 : Math.min(4, Math.max(1, zoom + Number(k.dataset.zoom))); c.querySelector('.pf-blatt').style.setProperty('--z', zoom); return; }
      const f = k.dataset.f;
      if (k.classList.contains('pf-k')) { const an = k.getAttribute('aria-pressed') !== 'true'; k.setAttribute('aria-pressed', an); setzen(f, an); return; }
      const i = Number(k.dataset.i), an = k.getAttribute('aria-pressed') !== 'true';
      c.querySelectorAll(`button[data-f="${f}"]`).forEach(b => b.setAttribute('aria-pressed', an && b === k));
      setzen(f, an ? i : null);
    });
  }
  GSZ.ansicht('protokoll', { element: el, titel: () => 'Protokoll', anzeigen(p) { E.zoomErlauben(true); zeigen(p); }, verlassen() { E.zoomErlauben(false); lauf++; } });
  window.GSZProtokolle = { werte: (art, id) => { const q = quelle(art, id); return q && { ...q.v, ...(speicher[`${art}:${id}`] || {}) }; }, svgSeite: (art, id, s) => { const q = quelle(art, id); return q && svgSeite(q.form, s, window.GSZProtokolle.werte(art, id)); }, fuerBericht, pdf };
})();
