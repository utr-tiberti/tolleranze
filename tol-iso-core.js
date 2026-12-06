/* Generato da Tolleranze_ISO_UTR_6.8.html con estrai_core.py — NON modificare a mano */
/* ══════════ TOL-ISO:JS START — da copiare nel calcolatore ══════════
   Modulo autonomo: unica variabile globale = TolISO. Nessuna dipendenza.
   API:  TolISO.limits(kind, letter, grade, D)  → scostamenti/limiti di una classe
         TolISO.fit(D, 'H7', 'g6')              → accoppiamento
         TolISO.dim('25 k6')                    → quota tollerata per disegni/sketch (scostamenti in mm)
         TolISO.parse('25 H7/g6')               → {D, hole, shaft}
         TolISO.mount()                         → aggancia la UI a #view-tol
         TolISO.setLang('it'|'en')              → da chiamare in applyLang()
         TolISO.selfTest()                      → {pass, fail, failures}            */
var TolISO = (function () {
  'use strict';

  /* ══════════ PROVENIENZA DEI DATI ══════════
     Le tabelle qui sotto non sono numeri «messi nel codice»: ognuna dichiara norma, edizione, quale tabella della norma,
     unità, come viene usata (algoritmo) e come è provata (test). `stato` distingue tre cose diverse:
       verificato-esterno = i valori sono stati confrontati con fonti indipendenti (vedi verifica/)
       derivato           = non è una tabella: è calcolato con la regola della norma dai valori delle altre tabelle
       da-verificare      = riportato a memoria e non ancora confrontato con niente                                        */
  var NORME = {
    ISO_286_1: { sigla: 'ISO 286-1', edizione: '2010', titolo: 'Geometrical product specifications (GPS) — ISO code system for tolerances on linear sizes — Part 1: Basis of tolerances, deviations and fits',
                 stato: 'corrente (ultima conferma 2021); Technical Corrigendum 1:2013 LETTO e applicato (unica modifica numerica fino a 500 mm: ef 18…30 = \u221228)', fonte: 'iso.org/standard/45975.html · Tab. 4 letta su copia PDF il 24/09/2026', verificato_il: '2026-09-24',
                 nota: 'da qui: gradi IT, scostamenti fondamentali, regola di derivazione dei fori (ES = \u2212ei + \u0394) e definizione degli accoppiamenti. Tabella 4 (scostamenti fondamentali degli alberi a…j) letta il 24/09/2026: cd, ef, fg sono tabulate fino a 50 mm e vuote oltre. Le altre formule sono quelle della parte 1 applicate dall\'app; i valori che ne escono sono verificati contro fonti esterne.' },
    ISO_2768_1: { sigla: 'ISO 2768-1', edizione: '1989', titolo: 'General tolerances — Part 1: Tolerances for linear and angular dimensions without individual tolerance indications',
                  stato: 'corrente (confermata). Tabella 1 (dimensioni lineari) TRASCRITTA da due fonti esterne concordi (amesweb.info e prospetto HLH Rapid, 11/10/2026), NON dal testo ufficiale; Tabelle 2 (smussi e raggi) e 3 (angoli) e la Parte 2 (geometriche H/K/L) NON sono nel modulo', fonte: 'iso.org (ISO 2768-1:1989)', verificato_il: '2026-10-11',
                  nota: 'da qui: le tolleranze generali f/m/c/v per le quote lineari senza indicazione, 8 fasce da 0,5 a 4000 mm (nel modulo fino a 500 mm come il resto). «ISO 2768-mK» sul cartiglio: m vale per le lineari, K per le geometriche (non coperte).' },
    ISO_286_2: { sigla: 'ISO 286-2', edizione: '2010', titolo: 'Geometrical product specifications (GPS) — ISO code system for tolerances on linear sizes — Part 2: Tables of standard tolerance classes and limit deviations for holes and shafts',
                 stato: 'corrente (ultima conferma 2021); esiste il Technical Corrigendum 1:2013, NON confrontato', fonte: 'iso.org/standard/54915.html', verificato_il: '2026-09-20',
                 nota: 'da qui: le tabelle degli scostamenti limite. Nel modulo i valori dei fori sono DERIVATI dalle tabelle degli alberi con la regola della parte 1, non trascritti.' }
  };
  var PROVENIENZA = {
    GEN2768: { norma: 'ISO_2768_1', tabella: 'tolleranze generali per dimensioni lineari (Tab. 1): scostamenti ± per le classi f, m, c, v nelle 8 fasce 0,5…3, 3…6, 6…30, 30…120, 120…400, 400…1000, 1000…2000, 2000…4000 mm',
               unita: 'mm (±), nel modulo in \u00B5m', stato: 'verificato-esterno',
               algoritmo: 'gen2768(classe, D): fascia col limite superiore incluso («oltre X fino a Y»), scostamento simmetrico ±t; v non prevista sotto 3 mm, f non prevista oltre 2000 mm; sotto 0,5 mm lo scostamento va scritto sul disegno. 2 fonti concordi, 30 caselle.',
               test: ['40 m = ±0,3', '25 f = ±0,1', '3 c = ±0,2', '2 v non prevista', '0,4 non prevista'] },
    IT: { norma: 'ISO_286_1', tabella: 'gradi di tolleranza normalizzati IT01…IT18 per le 13 fasce dimensionali principali fino a 500 mm',
          unita: '\u00B5m (micrometri)', stato: 'verificato-esterno',
          algoritmo: 'itVal(fascia, grado) = IT[fascia][grado+1]; l\'ampiezza della zona di tolleranza è questo valore, usato da tutte le classi.',
          test: ['IT righe', 'IT crescente per grado', 'IT non decrescente per fascia', '80 h11 = 0/-190'] },
    FD_MAIN: { norma: 'ISO_286_1', tabella: 'scostamenti fondamentali degli alberi per le lettere d, e, f, g, h, cd, ef, fg (queste tre fino a 50 mm, Tab. 4 + Cor.1:2013), k, m, n, p (fasce principali)',
          unita: '\u00B5m', stato: 'verificato-esterno',
          algoritmo: 'lettere a…h: lo scostamento è quello SUPERIORE (es), l\'inferiore è es \u2212 IT. Lettere k…zc: è l\'INFERIORE (ei), il superiore è ei + IT. k vale solo per IT4…IT7, altrimenti 0.',
          test: ['25 k6 = 15/2', '47 p6 = 42/26', '30 f7 = -20/-41', 'monotonia', 'ordine a<b<c…'] },
    FD_FINE: { norma: 'ISO_286_1', tabella: 'scostamenti fondamentali degli alberi per a, b, c, r, s, t, u, v, x, y, z, za, zb, zc (25 fasce intermedie)',
          unita: '\u00B5m', stato: 'verificato-esterno',
          algoritmo: 'come FD_MAIN, ma su fasce più fitte; null = posizione non prevista dalla norma per quella dimensione → la classe viene rifiutata invece di interpolare.',
          test: ['26 a11 = -300/-430', '40 s6 = 59/43', '28 t6 = 54/41', 'v6 Ø12 non prevista'] },
    J_SHAFT: { norma: 'ISO_286_2', tabella: 'scostamenti tabellati della posizione j per alberi (j5, j6, j7 e j8 fino a 3 mm)',
          unita: '\u00B5m', stato: 'verificato-esterno',
          algoritmo: 'valore tabellato = scostamento INFERIORE (ei); il superiore è ei + IT. La posizione j non segue una formula: fuori da questi gradi la classe è rifiutata.',
          test: ['25 j5 = 5/-4', '25 j6 = 9/-4', '25 j7 = 13/-8', 'j9 errore'] },
    J_HOLE: { norma: 'ISO_286_2', tabella: 'scostamenti tabellati della posizione J per fori (J6, J7, J8)',
          unita: '\u00B5m', stato: 'verificato-esterno',
          algoritmo: 'valore tabellato = scostamento SUPERIORE (ES); l\'inferiore è ES \u2212 IT.',
          test: ['170 J6 = 18/-7', '170 J7 = 26/-14', '170 J8 = 41/-22'] },
    FORI: { norma: 'ISO_286_1', tabella: 'nessuna: i fori sono DERIVATI dagli alberi con la regola della norma',
          unita: '\u00B5m', stato: 'derivato',
          algoritmo: 'A…H: EI = \u2212es. K, M, N fino a IT8 e P…ZC fino a IT7: ES = \u2212ei + \u0394, con \u0394 = IT(grado) \u2212 IT(grado\u22121). Oltre quei gradi \u0394 = 0. Eccezione di norma: M6 oltre 250 fino a 315 = \u22129. js/JS = \u00B1IT/2 esatto (i vecchi regoli arrotondano al micron).',
          test: ['20 K7 = 6/-15', '20 P7 = -14/-35', '280 M6 = -9/-41', 'simmetria a…h', '5 N9 = 0/-30'] },
    FASCE: { norma: 'ISO_286_1', tabella: 'fasce dimensionali: 13 principali e 25 intermedie, da 0 a 500 mm',
          unita: 'mm', stato: 'verificato-esterno',
          algoritmo: 'fineIdx(D) trova la fascia col limite superiore INCLUSO («oltre X fino a Y»): Ø18 sta nella fascia 10…18, Ø18,001 in quella 18…30. Oltre 500 mm il modulo rifiuta.',
          test: ['D=18 → IT7 18', 'D=18.001 → IT7 21', 'D=500 ok', 'D=500.1 errore'] }
  };
  function provenienza(tab) { return tab ? (PROVENIENZA[tab] ? { tabella: tab, dati: PROVENIENZA[tab], norma: NORME[PROVENIENZA[tab].norma] } : null) : { norme: NORME, tabelle: PROVENIENZA }; }

  /* ── Fasce dimensionali (limite superiore incluso: "oltre X fino a Y") ── */
  var R_MAIN = [3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500];
  var R_FINE = [3, 6, 10, 14, 18, 24, 30, 40, 50, 65, 80, 100, 120, 140, 160, 180, 200, 225, 250, 280, 315, 355, 400, 450, 500];
  /* indice fascia fine → indice fascia principale */
  var F2M = [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 11, 11, 12, 12];

  /* ── Gradi IT [µm] per fascia principale: IT01, IT0, IT1 … IT18 (ISO 286-1 tab. 1) ── */
  var IT = [
    [0.3, 0.5, 0.8, 1.2, 2,   3,  4,  6,  10, 14, 25,  40,  60,  100, 140, 250,  400,  600,  1000, 1400],
    [0.4, 0.6, 1,   1.5, 2.5, 4,  5,  8,  12, 18, 30,  48,  75,  120, 180, 300,  480,  750,  1200, 1800],
    [0.4, 0.6, 1,   1.5, 2.5, 4,  6,  9,  15, 22, 36,  58,  90,  150, 220, 360,  580,  900,  1500, 2200],
    [0.5, 0.8, 1.2, 2,   3,   5,  8,  11, 18, 27, 43,  70,  110, 180, 270, 430,  700,  1100, 1800, 2700],
    [0.6, 1,   1.5, 2.5, 4,   6,  9,  13, 21, 33, 52,  84,  130, 210, 330, 520,  840,  1300, 2100, 3300],
    [0.6, 1,   1.5, 2.5, 4,   7,  11, 16, 25, 39, 62,  100, 160, 250, 390, 620,  1000, 1600, 2500, 3900],
    [0.8, 1.2, 2,   3,   5,   8,  13, 19, 30, 46, 74,  120, 190, 300, 460, 740,  1200, 1900, 3000, 4600],
    [1,   1.5, 2.5, 4,   6,   10, 15, 22, 35, 54, 87,  140, 220, 350, 540, 870,  1400, 2200, 3500, 5400],
    [1.2, 2,   3.5, 5,   8,   12, 18, 25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300],
    [2,   3,   4.5, 7,   10,  14, 20, 29, 46, 72, 115, 185, 290, 460, 720, 1150, 1850, 2900, 4600, 7200],
    [2.5, 4,   6,   8,   12,  16, 23, 32, 52, 81, 130, 210, 320, 520, 810, 1300, 2100, 3200, 5200, 8100],
    [3,   5,   7,   9,   13,  18, 25, 36, 57, 89, 140, 230, 360, 570, 890, 1400, 2300, 3600, 5700, 8900],
    [4,   6,   8,   10,  15,  20, 27, 40, 63, 97, 155, 250, 400, 630, 970, 1550, 2500, 4000, 6300, 9700]
  ];
  var IT_NAMES = ['IT01', 'IT0', 'IT1', 'IT2', 'IT3', 'IT4', 'IT5', 'IT6', 'IT7', 'IT8', 'IT9', 'IT10', 'IT11', 'IT12', 'IT13', 'IT14', 'IT15', 'IT16', 'IT17', 'IT18'];
  function itVal(m, grade) { return IT[m][grade + 1]; }

  /* ── Scostamenti fondamentali ALBERI [µm] (ISO 286-1 tab. 2 e 3).
        a…h = scostamento superiore es (≤0) · k…zc = scostamento inferiore ei (≥0).
        FD_MAIN: 13 valori per fascia principale · FD_FINE: 25 valori per fascia fine · null = non prevista ── */
  var FD_MAIN = {
    d:  [-20, -30, -40, -50, -65, -80, -100, -120, -145, -170, -190, -210, -230],
    e:  [-14, -20, -25, -32, -40, -50, -60, -72, -85, -100, -110, -125, -135],
    f:  [-6, -10, -13, -16, -20, -25, -30, -36, -43, -50, -56, -62, -68],
    g:  [-2, -4, -5, -6, -7, -9, -10, -12, -14, -15, -17, -18, -20],
    h:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    cd: [-34, -46, -56, -70, -85, -100, null, null, null, null, null, null, null],   /* ISO 286-1:2010 Tab. 4: cd, ef, fg tabulate fino a 50 mm, vuote oltre */
    ef: [-10, -14, -18, -23, -28, -35, null, null, null, null, null, null, null],     /* 18…30: −28 per ISO 286-1:2010/Cor.1:2013 (il testo 2010 stampava −25) */
    fg: [-4, -6, -8, -10, -12, -15, null, null, null, null, null, null, null],
    k:  [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5],          /* valido per IT4…IT7; altrimenti 0 */
    m:  [2, 4, 6, 7, 8, 9, 11, 13, 15, 17, 20, 21, 23],
    n:  [4, 8, 10, 12, 15, 17, 20, 23, 27, 31, 34, 37, 40],
    p:  [6, 12, 15, 18, 22, 26, 32, 37, 43, 50, 56, 62, 68]
  };
  var FD_FINE = {
    a:  [-270, -270, -280, -290, -290, -300, -300, -310, -320, -340, -360, -380, -410, -460, -520, -580, -660, -740, -820, -920, -1050, -1200, -1350, -1500, -1650],
    b:  [-140, -140, -150, -150, -150, -160, -160, -170, -180, -190, -200, -220, -240, -260, -280, -310, -340, -380, -420, -480, -540, -600, -680, -760, -840],
    c:  [-60, -70, -80, -95, -95, -110, -110, -120, -130, -140, -150, -170, -180, -200, -210, -230, -240, -260, -280, -300, -330, -360, -400, -440, -480],
    r:  [10, 15, 19, 23, 23, 28, 28, 34, 34, 41, 43, 51, 54, 63, 65, 68, 77, 80, 84, 94, 98, 108, 114, 126, 132],
    s:  [14, 19, 23, 28, 28, 35, 35, 43, 43, 53, 59, 71, 79, 92, 100, 108, 122, 130, 140, 158, 170, 190, 208, 232, 252],
    t:  [null, null, null, null, null, null, 41, 48, 54, 66, 75, 91, 104, 122, 134, 146, 166, 180, 196, 218, 240, 268, 294, 330, 360],
    u:  [18, 23, 28, 33, 33, 41, 48, 60, 70, 87, 102, 124, 144, 170, 190, 210, 236, 258, 284, 315, 350, 390, 435, 490, 540],
    v:  [null, null, null, null, 39, 47, 55, 68, 81, 102, 120, 146, 172, 202, 228, 252, 284, 310, 340, 385, 425, 475, 530, 595, 660],
    x:  [20, 28, 34, 40, 45, 54, 64, 80, 97, 122, 146, 178, 210, 248, 280, 310, 350, 385, 425, 475, 525, 590, 660, 740, 820],
    y:  [null, null, null, null, null, 63, 75, 94, 114, 144, 174, 214, 254, 300, 340, 380, 425, 470, 520, 580, 650, 730, 820, 920, 1000],
    z:  [26, 35, 42, 50, 60, 73, 88, 112, 136, 172, 210, 258, 310, 365, 415, 465, 520, 575, 640, 710, 790, 900, 1000, 1100, 1250],
    za: [32, 42, 52, 64, 77, 98, 118, 148, 180, 226, 274, 335, 400, 470, 535, 600, 670, 740, 820, 920, 1000, 1150, 1300, 1450, 1600],
    zb: [40, 50, 67, 90, 108, 136, 160, 200, 242, 300, 360, 445, 525, 620, 700, 780, 880, 960, 1050, 1200, 1300, 1500, 1650, 1850, 2100],
    zc: [60, 80, 97, 130, 150, 188, 218, 274, 325, 405, 480, 585, 690, 800, 900, 1000, 1150, 1250, 1350, 1550, 1700, 1900, 2100, 2400, 2600]
  };
  /* j (albero): scostamento inferiore ei · J (foro): scostamento superiore ES — valori tabellati, non da formula */
  var J_SHAFT = {
    5: [-2, -2, -2, -3, -4, -5, -7, -9, -11, -13, -16, -18, -20],
    6: [-2, -2, -2, -3, -4, -5, -7, -9, -11, -13, -16, -18, -20],
    7: [-4, -4, -5, -6, -8, -10, -12, -15, -18, -21, -26, -28, -32],
    8: [-6, null, null, null, null, null, null, null, null, null, null, null, null]
  };
  var J_HOLE = {
    6: [2, 5, 5, 6, 8, 10, 13, 16, 18, 22, 25, 29, 33],
    7: [4, 6, 8, 10, 12, 14, 18, 22, 26, 30, 36, 39, 43],
    8: [6, 10, 12, 15, 20, 24, 28, 34, 41, 47, 55, 60, 66]
  };

  var LETTERS = ['a', 'b', 'c', 'cd', 'd', 'e', 'ef', 'f', 'fg', 'g', 'h', 'js', 'j', 'k', 'm', 'n', 'p', 'r', 's', 't', 'u', 'v', 'x', 'y', 'z', 'za', 'zb', 'zc'];
  var UPPER_DEV = { a: 1, b: 1, c: 1, cd: 1, d: 1, e: 1, ef: 1, f: 1, fg: 1, g: 1, h: 1 };   /* lettere con es come scostamento fondamentale */

  function fineIdx(D) { for (var i = 0; i < R_FINE.length; i++) if (D <= R_FINE[i]) return i; return -1; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  /* ── ISO 2768-1 Tab. 1 (v5.1): tolleranze generali per dimensioni lineari, in µm (±). null = casella vuota nella norma. ── */
  var GEN2768 = { ranges: [[0.5, 3], [3, 6], [6, 30], [30, 120], [120, 400], [400, 1000], [1000, 2000], [2000, 4000]],
                  f: [50, 50, 100, 150, 200, 300, 500, null], m: [100, 100, 200, 300, 500, 800, 1200, 2000],
                  c: [200, 300, 500, 800, 1200, 2000, 3000, 4000], v: [null, 500, 1000, 1500, 2500, 4000, 6000, 8000] };
  function gen2768(cls, D) {
    cls = String(cls || '').toLowerCase(); if (!GEN2768[cls]) return { ok: false, err: 'genCls' };
    if (!(D >= 0.5)) return { ok: false, err: 'genSmall' };
    for (var i = 0; i < GEN2768.ranges.length; i++) { var r = GEN2768.ranges[i]; if (D <= r[1] && (i === 0 ? D >= r[0] : D > r[0])) { var tt = GEN2768[cls][i]; if (tt === null) return { ok: false, err: 'genNa' }; return { ok: true, t: tt, from: r[0], to: r[1], cls: cls }; } }
    return { ok: false, err: 'genBig' };
  }
  /* quota con scostamenti numerici o generali: stesso oggetto di limits(), così misura, lotto e rapporto non cambiano */
  function numLimits(D, up, lo, name, src, extra) {
    var o = { ok: true, kind: 'dim', letter: '', grade: '', name: name, num: true, src: src || 'num', D: D, up: up, lo: lo, it: r1(up - lo), max: r6(D + up / 1000), min: r6(D + lo / 1000), mean: r6(D + (up + lo) / 2000), from: null, to: null, fd: null, fdTipo: null, fdSimmetrico: up === -lo };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  function limitsOf(p) {
    if (!p) return null;
    if (p.num) {
      if (p.num.src === '2768') { var g = gen2768(p.num.cls, p.D); if (!g.ok) return g; return numLimits(p.D, g.t, -g.t, 'ISO 2768-' + g.cls, '2768', { cls2768: g.cls, from: g.from, to: g.to, dia: !!p.num.dia }); }
      return numLimits(p.D, p.num.up, p.num.lo, p.num.name, 'num', { dia: !!p.num.dia });
    }
    var c = p.hole || p.shaft; return c ? limits(c.kind, c.letter, c.grade, p.D) : null;
  }
  function tolMm(um) { return String(Math.round(Math.abs(um) * 10) / 10000).replace('.', lang === 'en' ? '.' : ','); }   /* v5.6: al decimo di µm (−0,0015 restava −0,002) */
  function devMm(um) { return um === 0 ? '0' : (um > 0 ? '+' : '\u2212') + tolMm(um); }
  function sgnNum(str) { return parseFloat(String(str).replace(/\s+/g, '').replace('\u2212', '-').replace(',', '.')); }
  function rangeBounds(fi, fine) {
    var arr = fine ? R_FINE : R_MAIN;
    return [fi === 0 ? 0 : arr[fi - 1], arr[fi]];
  }
  /* scostamento fondamentale dell'albero per lettera e fascia fine (null se non prevista) */
  function shaftFD(L, fi) {
    if (FD_MAIN[L]) return FD_MAIN[L][F2M[fi]];
    if (FD_FINE[L]) return FD_FINE[L][fi];
    return null;
  }

  /* ── NUCLEO: scostamenti limite di una classe di tolleranza ──
     kind 'hole'|'shaft' · letter (maiuscole/minuscole indifferenti) · grade 1…18 · D mm
     → {ok:true, up, lo, it, max, min, mean, from, to}  oppure {ok:false, err:<codice>} */
  function limits(kind, letter, grade, D) {
    var L = String(letter).toLowerCase();
    grade = parseInt(grade, 10);
    D = Number(D);
    if (!(D > 0) || D > 500 || !isFinite(D)) return { ok: false, err: 'range' };
    if (LETTERS.indexOf(L) < 0) return { ok: false, err: 'letter' };
    if (!(grade >= 1 && grade <= 18)) return { ok: false, err: 'grade' };
    if (grade <= 2 && L !== 'h' && L !== 'js') return { ok: false, err: 'gradelow' };
    if (grade >= 14 && D <= 1) return { ok: false, err: 'it14' };
    if ((L === 'a' || L === 'b') && D <= 1) return { ok: false, err: 'ab1' };

    var fi = fineIdx(D), m = F2M[fi], it = itVal(m, grade), up, lo;
    var delta = (m === 0 || grade < 3 || grade > 8) ? 0 : itVal(m, grade) - itVal(m, grade - 1);

    if (L === 'js') { up = it / 2; lo = -it / 2; }
    else if (L === 'j') {
      var tab = kind === 'hole' ? J_HOLE[grade] : J_SHAFT[grade];
      if (!tab || tab[m] === null) return { ok: false, err: 'jgrade' };
      if (kind === 'hole') { up = tab[m]; lo = up - it; } else { lo = tab[m]; up = lo + it; }
    }
    else if (kind === 'shaft') {
      if (L === 'k') { lo = (grade >= 4 && grade <= 7) ? FD_MAIN.k[m] : 0; up = lo + it; }
      else {
        var fd = shaftFD(L, fi);
        if (fd === null) return { ok: false, err: 'size' };
        if (UPPER_DEV[L]) { up = fd; lo = up - it; } else { lo = fd; up = lo + it; }
      }
    }
    else { /* FORO */
      if (UPPER_DEV[L]) {                       /* A…H: EI = −es */
        var fdh = shaftFD(L, fi);
        if (fdh === null) return { ok: false, err: 'size' };
        lo = -fdh; up = lo + it;
      } else if (L === 'k') {
        if (grade <= 8) up = (m === 0) ? 0 : -FD_MAIN.k[m] + delta;
        else { if (m !== 0) return { ok: false, err: 'kgrade' }; up = 0; }
        lo = up - it;
      } else if (L === 'm') {
        if (grade <= 8) up = (m === 0) ? -2 : -FD_MAIN.m[m] + delta;
        else up = -FD_MAIN.m[m];
        if (grade === 6 && m === 10) up = -9;   /* eccezione di norma: M6, oltre 250 fino a 315 */
        lo = up - it;
      } else if (L === 'n') {
        if (grade <= 8) up = (m === 0) ? -4 : -FD_MAIN.n[m] + delta;
        else { if (D <= 1) return { ok: false, err: 'n1' }; up = (m === 0) ? -4 : 0; }
        lo = up - it;
      } else {                                   /* P…ZC: ES = −ei (+Δ fino a IT7) */
        var fdp = shaftFD(L, fi);
        if (fdp === null) return { ok: false, err: 'size' };
        up = -fdp + (grade <= 7 ? delta : 0);
        lo = up - it;
      }
    }
    up = r1(up); lo = r1(lo);
    var rb = FD_FINE[L] ? rangeBounds(fi, true) : rangeBounds(m, false);   /* fascia realmente usata dalla norma per questa lettera */
    /* SCOSTAMENTO FONDAMENTALE (ISO 286-1): è quello dei due che sta più vicino alla linea dello zero, ed è
       quello che la LETTERA della classe determina; l'altro esce dal grado IT. Finora il modulo restituiva i due
       scostamenti senza dire quale fosse il fondamentale, e chi lo voleva doveva ricavarselo dalla lettera.
       a…h (e A…H) hanno es/EI come fondamentale, j…zc (e J…ZC) hanno ei/ES. js/JS sono simmetriche: la norma
       le dà come ±IT/2, quindi non c'è UN fondamentale e lo si dichiara. */
    var fdSym = (L === 'js'), fdUp = fdSym ? false : (kind === 'hole' ? !UPPER_DEV[L] : !!UPPER_DEV[L]);
    var fdTipo = fdSym ? (kind === 'hole' ? 'JS' : 'js') : (kind === 'hole' ? (fdUp ? 'ES' : 'EI') : (fdUp ? 'es' : 'ei'));
    return { ok: true, kind: kind, letter: kind === 'hole' ? L.toUpperCase() : L, grade: grade, D: D,
             up: up, lo: lo, it: it, max: r6(D + up / 1000), min: r6(D + lo / 1000), mean: r6(D + (up + lo) / 2000),   /* v4.9: arrotondati al µm/1000 (6,35 h6 dava min = 6,340999…) */
             from: rb[0], to: rb[1],
             fd: fdSym ? up : (fdUp ? up : lo), fdTipo: fdTipo, fdSimmetrico: fdSym };
  }

  /* "H7" / "g6" → {kind, letter, grade} (maiuscola = foro, minuscola = albero) */
  function parseClass(s) {
    var mt = /^\s*([A-Za-z]{1,2})\s*(\d{1,2})\s*$/.exec(s || '');
    if (!mt) return null;
    var let_ = mt[1], isUp = let_ === let_.toUpperCase(), isLo = let_ === let_.toLowerCase();
    if (!isUp && !isLo) return null;
    if (LETTERS.indexOf(let_.toLowerCase()) < 0) return null;
    if (parseInt(mt[2], 10) > 18 || parseInt(mt[2], 10) < 1 || /^0/.test(mt[2])) return null;   /* v5.6: «h44» non è un grado ISO (prima «Albero hNaN»); v6.0: IT0 e IT01 esistono ma l'app va da IT1: «3 h01» non diventa h1 (Matteo) */
    return { kind: isUp ? 'hole' : 'shaft', letter: let_, grade: parseInt(mt[2], 10) };
  }
  /* "25 H7/g6" · "Ø25 g6" · "12,5 H8" → {D, hole, shaft} */
  /* v4.8: le scritture comuni dei disegnatori: «40 H7 g6», «40H7g6», «40 H7-g6», «40 mm H7», «Ø 25,0 H7», e classe prima del numero «H7 25»
     (spazi strani, tab e spazio unificatore diventano spazi normali; il resto deve tornare tutto, niente pezzi buttati via) */
  function parse(str) {
    var s = String(str || '').replace(/[\s  ]+/g, ' ');
    /* v4.9: la Ⓔ (requisito d'inviluppo, ISO 8015/14405) viene tolta e segnalata: l'app controlla la dimensione, non l'inviluppo */
    var env = /[ⒺⓔⒺ]|\(E\)/.test(s); if (env) s = s.replace(/[ⒺⓔⒺ]|\(E\)/g, ' ').replace(/\s+/g, ' ').trim();
    var CL = '([A-Za-z]{1,2}\\s?\\d{1,2})', NUM = '[Øø⌀]?\\s*(\\d+(?:[.,]\\d+)?|[.,]\\d+)\\s*(?:mm)?';   /* v4.9: anche «.5 H7» senza lo zero */
    var mt = new RegExp('^\\s*' + NUM + '\\s*' + CL + '(?:\\s*[\\/\\-]\\s*|\\s+|(?=[A-Za-z]))?' + '(?:' + CL + ')?\\s*$').exec(s);
    if (!mt) { var mr = new RegExp('^\\s*' + CL + '\\s+' + NUM + '\\s*$').exec(s); if (mr) mt = [mr[0], mr[2], mr[1], undefined]; }
    if (!mt) {
      /* v5.1: quote con scostamenti numerici («40 ±0,05», «40 +0,02/−0,01», «40 0/-0,1») e tolleranze generali («40 2768-m», «40 ISO 2768 m», «40 mK») */
      var sN = s.replace(/^\s*[Øø⌀]\s*/, '').replace(/\s*mm\b/gi, '').replace(/[\u2012\u2013\u2014]/g, '\u2212').trim(), D0 = NaN,   /* v6.0: il trattino lungo di PDF e Word «–» vale come meno (Claudio) */
           num = null, N = '(\\d+(?:[.,]\\d+)?|[.,]\\d+)';
      var mg = new RegExp('^' + N + '\\s*(?:ISO\\s*)?2768\\s*[-\u2212\\s]?\\s*([fmcv])(?:[KHL])?$', 'i').exec(sN) || new RegExp('^' + N + '\\s+([fmcv])[KHL]$').exec(sN);
      if (mg) { D0 = parseFloat(mg[1].replace(',', '.')); num = { src: '2768', cls: mg[2].toLowerCase(), name: 'ISO 2768-' + mg[2].toLowerCase() }; }
      else {
        var ms = new RegExp('^' + N + '\\s*(?:\u00B1|\\+\\s*/?\\s*[-\u2212])\\s*' + N + '$').exec(sN);   /* v5.6: anche «+-» e «+ -», non solo «±» e «+/-» */
        if (ms) { D0 = parseFloat(ms[1].replace(',', '.')); var tt = r1(parseFloat(ms[2].replace(',', '.')) * 1000); if (tt > 0) num = { src: 'num', up: tt, lo: -tt, name: '\u00B1' + tolMm(tt) }; }
        else {
          /* v5.6: fra il Ø e il primo scostamento ci vuole uno spazio o un segno: prima «40 +0,05» diventava Ø4 con scostamenti «0» e «+0,05» */
          var ma = new RegExp('^' + N + '(?:\\s+|(?=[+\\-\u2212]))([+\\-\u2212]?\\s*' + N.slice(1, -1) + ')\\s*(?:/|\\s)\\s*([+\\-\u2212]?\\s*' + N.slice(1, -1) + ')$').exec(sN);
          /* v5.6: un solo scostamento con segno («25 +0,1», «40 −0,05»): l'altro è zero, come si legge sul disegno */
          if (!ma) { var m1 = new RegExp('^' + N + '\\s*([+\\-\u2212]\\s*' + N.slice(1, -1) + ')$').exec(sN); if (m1) ma = [m1[0], m1[1], m1[2], '0']; }
          if (ma && /[+\-\u2212]/.test(ma[2] + ma[3])) { D0 = parseFloat(ma[1].replace(',', '.')); var a1 = sgnNum(ma[2]), b1 = sgnNum(ma[3]), upN = r1(Math.max(a1, b1) * 1000), loN = r1(Math.min(a1, b1) * 1000); if (upN !== loN) num = { src: 'num', up: upN, lo: loN, name: upN === -loN ? '\u00B1' + tolMm(upN) : devMm(upN) + '/' + devMm(loN) }; }
        }
      }
      if (num && D0 > 0) { num.dia = /^\s*[Øø⌀]/.test(s); var oN = { D: D0, hole: null, shaft: null, num: num };   /* v6.0: il «Ø» davanti alle quote numeriche e alla 2768 compare nei testi solo se l'hai scritto: una lunghezza non è un diametro (Priya, Beatrice) */
         if (env) oN.envelope = true; return oN; }
      return null;
    }
    var out = { D: parseFloat(mt[1].replace(',', '.')), hole: null, shaft: null };
    var c1 = parseClass(mt[2]), c2 = mt[3] ? parseClass(mt[3]) : null;
    if (!c1 || (mt[3] && !c2)) return null;
    if (c2 && c1.kind === c2.kind) return null;
    if (c2 && c1.kind === 'shaft') { var sw = c1; c1 = c2; c2 = sw; }   /* «40 g6/H7» = «40 H7/g6» */
    [c1, c2].forEach(function (c) { if (c) out[c.kind] = c; });
    if (env) out.envelope = true;
    return out;
  }

  /* v4.8 — LETTURA RIGOROSA DI UN NUMERO (misure, Ø, campi del forzato e di Trova accoppiamento).
     Prima si usava parseFloat, che si ferma al primo carattere che non capisce e butta via il resto SENZA DIRLO:
     «25,,035» diventava 25 e un foro H7 fuori di 14 µm usciva DENTRO. Ora il testo deve essere TUTTO un numero
     (cifre, al massimo una virgola o un punto, eventuale «mm» in fondo), altrimenti NaN = «non capisco».
     '' → null (campo vuoto). Il punto delle migliaia non esiste qui: «1.025» è 1,025 mm. */
  function numIn(str) {
    var s = String(str === undefined || str === null ? '' : str).replace(/[\s  ]+/g, ' ').trim();
    if (s === '') return null;
    var mt = /^\+?(\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:mm)?$/i.exec(s);
    return mt ? parseFloat(mt[1].replace(',', '.')) : NaN;
  }
  /* Perché il campo unico non si capisce: un messaggio che dice cosa correggere, non solo «errore» */
  function whyBad(str) {
    var s = String(str || '').trim(), it = lang !== 'en';
    if (!s) return '';
    /* v4.9: «40 ±0,05», «40 +0,02/-0,01» → quote con scostamenti numerici: non previste, e lo diciamo (ISO 2768 non coperta) */
    if (/±|\+\s*\d+(?:[.,]\d+)?\s*\/\s*[-−]\s*\d/.test(s)) return it ? 'Scostamenti numerici: scrivili in mm come «40 ±0,05» oppure «40 +0,02/−0,01».' : 'Numeric deviations: write them in mm as «40 ±0.05» or «40 +0.02/−0.01».';
    if (/2768/.test(s)) return it ? 'Tolleranze generali: scrivi «40 2768-m» (classi f, m, c, v) oppure scegli la classe nel menu «Tolleranze generali».' : 'General tolerances: write «40 2768-m» (classes f, m, c, v) or choose the class in the «General tolerances» menu.';
    var two = /([A-Za-z]{1,2})\s?\d{1,2}\s*[\/\- ]?\s*([A-Za-z]{1,2})\s?\d{1,2}\s*$/.exec(s);
    if (two) {
      var a = two[1], b = two[2], up = function (x) { return x === x.toUpperCase(); }, lo = function (x) { return x === x.toLowerCase(); };
      if (up(a) && up(b)) return it ? 'Due fori: l\'albero si scrive in minuscolo, es. 25 H7/g6.' : 'Two holes: the shaft is written in lower case, e.g. 25 H7/g6.';
      if (lo(a) && lo(b)) return it ? 'Due alberi: il foro si scrive in MAIUSCOLO, es. 25 H7/g6.' : 'Two shafts: the hole is written in CAPITALS, e.g. 25 H7/g6.';
    }
    if (/[A-Z][a-z]|[a-z][A-Z]/.test(s.replace(/mm/gi, ''))) return it ? 'Lettere miste (es. «Js»): MAIUSCOLO = foro (JS7), minuscolo = albero (js6).' : 'Mixed case (e.g. “Js”): CAPITALS = hole (JS7), lower case = shaft (js6).';
    if (/^\s*[A-Za-z]/.test(s) && !/^\s*[Øø⌀]/.test(s)) return it ? 'Prima il diametro, poi la classe: es. 25 H7.' : 'Diameter first, then the class: e.g. 25 H7.';
    var m = /(\d)\s*([A-Za-z]{1,2})\s?(\d{1,2})/.exec(s);
    if (m && LETTERS.indexOf(m[2].toLowerCase()) >= 0 && (parseInt(m[3], 10) < 1 || /^0/.test(m[3]))) return it ? 'Gradi IT0 e IT01: non coperti, l\'app va da IT1 a IT18.' : 'IT0 and IT01 grades: not covered, the app goes from IT1 to IT18.';
    if (m && LETTERS.indexOf(m[2].toLowerCase()) < 0) return (it ? 'La lettera «' + m[2] + '» non esiste in ISO 286. ' : 'Letter “' + m[2] + '” does not exist in ISO 286. ') + T[lang].bad;
    return T[lang].bad;
  }

  /* ── Accoppiamento foro/albero: giochi e interferenze in µm ── */
  function fit(D, holeCls, shaftCls) {
    var h = typeof holeCls === 'string' ? parseClass(holeCls) : holeCls;
    var s = typeof shaftCls === 'string' ? parseClass(shaftCls) : shaftCls;
    if (!h || !s) return { ok: false, err: 'class' };
    var H = limits('hole', h.letter, h.grade, D), S = limits('shaft', s.letter, s.grade, D);
    if (!H.ok) return H; if (!S.ok) return S;
    var gmax = r1(H.up - S.lo), gmin = r1(H.lo - S.up);
    var type = gmin >= 0 ? 'clearance' : (gmax <= 0 ? 'interference' : 'transition');
    return { ok: true, hole: H, shaft: S, type: type, gmax: gmax, gmin: gmin,
             clrMax: gmax > 0 ? gmax : 0, clrMin: gmin > 0 ? gmin : 0,
             intMax: gmin < 0 ? -gmin : 0, intMin: gmax < 0 ? -gmax : 0 };
  }

  /* ── GLOSSARIO (v4.5): significato delle lettere di posizione, dei gradi IT e dei termini, in parole semplici.
        Le lettere sono descritte per l'ALBERO (minuscole); per il FORO (maiuscole) il senso è speculare e il testo lo dice.
        type: clr = dalla parte del gioco · base = scostamento zero · trn = a cavallo dello zero · itf = dalla parte dell'interferenza. ── */
  var GLOSS = {
    letters: [
      ['a', 'clr', 'Gioco molto grande', 'Very large clearance', 'parti grezze o che lavorano molto calde; raro', 'rough parts or parts running very hot; rare'],
      ['b', 'clr', 'Gioco molto grande', 'Very large clearance', 'come a, un po\' meno', 'as a, slightly less'],
      ['c', 'clr', 'Gioco grande', 'Large clearance', 'perni e cerniere grezze, parti smontabili a mano (H11/c11)', 'rough pins and hinges, hand-removable parts (H11/c11)'],
      ['cd', 'clr', 'Gioco grande', 'Large clearance', 'tra c e d; solo fino a 50 mm, uso raro', 'between c and d; only up to 50 mm, rare'],
      ['d', 'clr', 'Gioco ampio', 'Wide clearance', 'parti che ruotano libere, macchine agricole (H9/d9)', 'free-running parts, agricultural machinery (H9/d9)'],
      ['e', 'clr', 'Gioco medio', 'Medium clearance', 'alberi lunghi su più supporti, temperatura variabile (H8/e8)', 'long shafts on several supports, varying temperature (H8/e8)'],
      ['ef', 'clr', 'Gioco medio', 'Medium clearance', 'tra e e f; solo fino a 50 mm, meccanica fine', 'between e and f; only up to 50 mm, fine mechanics'],
      ['f', 'clr', 'Gioco normale', 'Normal clearance', 'alberi che girano in supporti e bronzine (H8/f7, H7/f7)', 'shafts turning in supports and bushes (H8/f7, H7/f7)'],
      ['fg', 'clr', 'Gioco piccolo', 'Small clearance', 'tra f e g; solo fino a 50 mm, meccanica fine', 'between f and g; only up to 50 mm, fine mechanics'],
      ['g', 'clr', 'Gioco piccolo', 'Small clearance', 'scorrevole di precisione: perni, guide lubrificate (H7/g6)', 'precision sliding: pins, lubricated guides (H7/g6)'],
      ['h', 'base', 'Scostamento zero (pezzo base)', 'Zero deviation (basic member)', 'H = FORO BASE, il sistema più usato: il foro resta fisso e si sceglie l\'albero (H7/g6, H7/k6, H7/p6). h = ALBERO BASE, speculare; con H7 si monta a mano con gioco minimo zero (H7/h6)', 'H = HOLE BASIS, the most used system: the hole stays fixed and the shaft is chosen (H7/g6, H7/k6, H7/p6). h = SHAFT BASIS, mirror image; with H7 it is hand-assembled with zero minimum clearance (H7/h6)'],
      ['js', 'trn', 'Simmetrica, ±IT/2', 'Symmetrical, ±IT/2', 'incerto leggero: metà sopra e metà sotto il nominale (H7/js6)', 'light transition: half above and half below nominal (H7/js6)'],
      ['j', 'trn', 'Quasi simmetrica', 'Nearly symmetrical', 'incerto leggero, valori tabellati; esiste solo per pochi gradi', 'light transition, tabulated values; only a few grades exist'],
      ['k', 'trn', 'Incerto', 'Transition', 'si monta con un mazzuolo di gomma: sedi cuscinetti sull\'albero, pulegge (H7/k6); gli anelli del cuscinetto hanno tolleranze proprie del costruttore, non ISO 286', 'rubber-mallet assembly: bearing seats on shafts, pulleys (H7/k6); the bearing rings have the maker\'s own tolerances, not ISO 286'],
      ['m', 'trn', 'Incerto stretto', 'Tight transition', 'si monta con mazzuolo, si smonta senza danni (H7/m6)', 'mallet assembly, removable without damage (H7/m6)'],
      ['n', 'trn', 'Incerto forzato', 'Tight transition, press-fit side', 'ingranaggi e boccole che non devono girare; smontaggio a pressa (H7/n6)', 'gears and bushes that must not turn; press removal (H7/n6)'],
      ['p', 'itf', 'Forzato leggero', 'Light interference', 'boccole e ruote dentate montate a pressa (H7/p6)', 'bushes and gears pressed in (H7/p6)'],
      ['r', 'itf', 'Forzato medio', 'Medium interference', 'alberi nei mozzi, a pressa o a caldo (H7/r6)', 'shafts in hubs, press or shrink fit (H7/r6)'],
      ['s', 'itf', 'Forzato pesante', 'Heavy interference', 'montaggio a caldo, trasmette coppia senza chiavetta (H7/s6)', 'shrink fit, transmits torque without a key (H7/s6)'],
      ['t', 'itf', 'Forzato molto pesante', 'Very heavy interference', 'calettamenti permanenti', 'permanent shrink fits'],
      ['u', 'itf', 'Forzato molto pesante', 'Very heavy interference', 'calettamenti permanenti, pezzi che non si smontano più (H7/u6)', 'permanent shrink fits, parts never taken apart (H7/u6)'],
      ['v', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare'], ['x', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare'], ['y', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare'],
      ['z', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare'], ['za', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare'], ['zb', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare'], ['zc', 'itf', 'Forzato estremo', 'Extreme interference', 'raro', 'rare']
    ],
    grades: [
      [1, 4, 'Calibri e strumenti di misura', 'Gauges and measuring instruments', 'lappatura, rettifica finissima', 'lapping, very fine grinding'],
      [5, 5, 'Precisione molto alta', 'Very high precision', 'rettifica fine; cuscinetti di precisione', 'fine grinding; precision bearings'],
      [6, 7, 'Precisione normale per accoppiamenti', 'Normal precision for fits', 'rettifica, alesatura, tornitura fine (H7, g6, k6, p6…)', 'grinding, reaming, fine turning (H7, g6, k6, p6…)'],
      [8, 9, 'Meccanica corrente', 'General machining', 'tornitura e fresatura accurate (H8/f7, H9/d9)', 'accurate turning and milling (H8/f7, H9/d9)'],
      [10, 11, 'Meccanica grossolana', 'Coarse machining', 'tornitura e fresatura normali, foratura (H11/c11)', 'ordinary turning and milling, drilling (H11/c11)'],
      [12, 14, 'Parti non accoppiate', 'Non-mating parts', 'quote generali, lamiera, grezzi lavorati', 'general dimensions, sheet metal, machined blanks'],
      [15, 18, 'Molto grossolano', 'Very coarse', 'fusione, stampaggio, saldatura', 'casting, forging, welding']
    ],
    terms: {
      it: [['Dimensione nominale', 'La quota scritta sul disegno (es. Ø25): da lì si misurano gli scostamenti.'],
           ['Linea dello zero', 'Il nominale visto come riga di riferimento: sopra = scostamenti positivi, sotto = negativi.'],
           ['Scostamento superiore / inferiore', 'Quanto il limite massimo (ES, es) e il limite minimo (EI, ei) distano dal nominale, in µm. Maiuscolo per il foro, minuscolo per l\'albero.'],
           ['Tolleranza', 'La differenza fra limite massimo e minimo: quanto può variare il pezzo e restare buono. Non ha segno.'],
           ['µm (micrometro)', 'Un millesimo di millimetro: 21 µm = 0,021 mm. In officina si dice ancora «micron», nome uscito dal Sistema Internazionale nel 1967.'],
           ['Grado IT', 'Il numero della classe (il 7 di H7): dice quanto è larga la tolleranza. Più il numero è basso, più la lavorazione è precisa.'],
           ['Lettera di posizione', 'La lettera della classe (la H di H7): dice dove sta la tolleranza rispetto al nominale. Maiuscola = foro, minuscola = albero.'],
           ['Foro base (H)', 'Sistema in cui il foro ha sempre scostamento inferiore 0 e si sceglie l\'albero per ottenere gioco o interferenza. È il più usato: i fori si fanno con utensili a misura fissa.'],
           ['Albero base (h)', 'Sistema speculare: albero con scostamento superiore 0, si sceglie il foro. Utile con alberi commerciali rettificati.'],
           ['Gioco', 'Foro più grande dell\'albero: le parti scorrono o ruotano. Gioco minimo = foro min − albero max; gioco massimo = foro max − albero min.'],
           ['Interferenza (forzato)', 'Albero più grande del foro: si monta a pressa o a caldo e le parti restano unite. Interferenza minima = albero min − foro max; massima = albero max − foro min.'],
           ['Incerto (di transizione)', 'A seconda dei pezzi reali può uscire un piccolo gioco o una piccola interferenza.'],
           ['DENTRO / FUORI', 'La misura letta sta fra i due limiti (pezzo conforme) oppure no.'],
           ['App. A', 'Appendice A di ISO 286-1: l\'elenco degli accoppiamenti consigliati dalla norma per coprire i casi più comuni.'],
           ['Fascia di diametri', 'La norma raggruppa i diametri in fasce (es. oltre 18 fino a 30 mm): tutti i Ø di una fascia hanno gli stessi scostamenti. Il Ø sul confine (30) sta nella fascia di sotto.'],
           ['AL LIMITE', 'La misura è più vicina al limite di mezza divisione dello strumento (dalle cifre scritte: «25,02» = centesimo, mezza divisione 5 µm): con quello strumento non si può dire se il pezzo è buono. Rimisurare con uno strumento più fine.'],
           ['Risoluzione', 'Il passo più piccolo che lo strumento mostra: calibro 0,01 o 0,02 mm, micrometro 0,001 mm. L\'app la deduce dai decimali scritti; una misura senza decimali («40») non dice la risoluzione.'],
           ['Incertezza U (k = 2)', 'L\'intervallo attorno al risultato entro cui sta, con circa il 95 % di probabilità, il valore vero (VIM, GUM). Non è l\'errore della misura e non è la U del certificato dello strumento: va stimata per QUESTA misura (strumento, temperatura, pezzo, operatore). Scritta nel Rapporto in µm applica ISO 14253-1: conforme solo se dentro i limiti di almeno U.'],
           ['NON DECIDIBILE', 'La misura cade a meno di U dal limite: non si può dire se il pezzo è buono o no. Si rimisura con uno strumento migliore o si decide con il cliente.'],
           ['Scostamento fondamentale', 'Lo scostamento più vicino alla linea dello zero (ISO 286-1): lo fissa la lettera e dice dove sta la tolleranza; l\'altro scostamento si ottiene aggiungendo o togliendo il grado IT.'],
           ['Classe di tolleranza', 'Lettera + grado, per esempio H7 o g6: posizione (scostamento fondamentale) e ampiezza (grado IT) insieme.'],
           ['Grado di tolleranza normalizzato', 'Il nome della norma per i gradi IT01, IT0, IT1…IT18.'],
           ['Accoppiamento', 'Foro e albero dello stesso nominale montati insieme (es. perno in boccola): secondo i limiti dà gioco, incerto o interferenza.'],
           ['Massimo materiale', 'Il pezzo con più materiale: albero al massimo, foro al minimo. Il tampone «passa» controlla questo limite.'],
           ['Tampone passa / non passa', 'Calibro fisso per i fori: il lato PASSA (al minimo del foro) deve entrare, il lato NON PASSA (al massimo) no. Dice buono o scarto, non quanto.'],
           ['Sede di cuscinetto', 'Albero o alloggiamento per un cuscinetto (es. k6, m6 sull\'albero; H7, K7, M7 nell\'alloggiamento): gli anelli del cuscinetto hanno tolleranze proprie del costruttore, non ISO 286.'],
           ['Linguetta (cava)', 'DIN 6885: linguetta h9; cava sull\'albero N9 e nel mozzo JS9 per l\'accoppiamento normale, P9 e P9 per quello stretto.'],
           ['Cpk', 'Indice di capacità del processo: distanza della media dal limite più vicino divisa per 3 deviazioni standard. Sopra 1,33 il processo è considerato capace; con pochi pezzi è solo indicativo.'],
           ['Si possono ancora togliere', 'Quanto materiale si può ancora asportare prima del limite di scarto: per il foro fino al massimo, per l\'albero fino al minimo. Sul limite = 0 µm. Con una quota numerica (±, ISO 2768) non si sa se è foro o albero: si dicono tutti e due.'],
           ['Tolleranze generali (ISO 2768)', 'Tolleranza che vale per le quote senza tolleranza scritta: nel cartiglio si indica la classe, f (fine), m (media), c (grossolana) o v (molto grossolana). L\'app copre la Tab. 1 della ISO 2768-1 (quote lineari). Per fori e alberi si scrive invece la classe ISO 286 (H7, g6) o gli scostamenti sulla quota (±0,05).'],
           ['Rugosità Rz', 'Misura della rugosità di una superficie: distanza fra il picco più alto e la valle più profonda del profilo, in µm. Nel forzato le creste si schiacciano durante la pressatura: l\'app toglie 0,8·(Rz foro + Rz albero) dall\'interferenza. Ra è un\'altra misura (media aritmetica) e non si converte con precisione in Rz.'],
           ['Ovalità e conicità', 'Ovalità: differenza fra il diametro massimo e il minimo nella stessa sezione. Conicità: differenza di diametro fra due sezioni lungo la lunghezza. Sono errori di forma, non scostamenti ISO 286: l\'app controlla una lettura alla volta, quindi per un cilindro si misura in più sezioni e direzioni e si controlla ogni lettura (+ Lotto).']],
      en: [['Nominal size', 'The size written on the drawing (e.g. Ø25): deviations are measured from it.'],
           ['Zero line', 'The nominal seen as a reference line: above = positive deviations, below = negative.'],
           ['Upper / lower deviation', 'How far the maximum limit (ES, es) and the minimum limit (EI, ei) are from nominal, in µm. Capitals for the hole, lower case for the shaft.'],
           ['Tolerance', 'The difference between maximum and minimum limit: how much the part may vary and still be good. It has no sign.'],
           ['µm (micrometre)', 'One thousandth of a millimetre: 21 µm = 0.021 mm. Workshops still say “micron”, a name dropped from the SI in 1967.'],
           ['IT grade', 'The number of the class (the 7 in H7): how wide the tolerance is. The lower the number, the more precise the machining.'],
           ['Position letter', 'The letter of the class (the H in H7): where the tolerance sits with respect to nominal. Capital = hole, lower case = shaft.'],
           ['Hole basis (H)', 'System where the hole always has lower deviation 0 and the shaft is chosen to get clearance or interference. The most used: holes are made with fixed-size tools.'],
           ['Shaft basis (h)', 'Mirror system: shaft with upper deviation 0, the hole is chosen. Useful with ground commercial shafts.'],
           ['Clearance', 'Hole larger than shaft: parts slide or rotate. Min clearance = hole min − shaft max; max clearance = hole max − shaft min.'],
           ['Interference (press fit)', 'Shaft larger than hole: assembled by press or heat, parts stay together. Min interference = shaft min − hole max; max = shaft max − hole min.'],
           ['Transition', 'Depending on the actual parts, a small clearance or a small interference may result.'],
           ['IN / OUT', 'The reading lies between the two limits (conforming part) or not.'],
           ['Annex A', 'Annex A of ISO 286-1: the list of fits recommended by the standard to cover the most common cases.'],
           ['Size range', 'The standard groups sizes into ranges (e.g. over 18 up to 30 mm): all sizes in a range have the same deviations. A size on the boundary (30) belongs to the lower range.'],
           ['BORDERLINE', 'The reading is closer to the limit than half the instrument division (from the digits typed: “25.02” = hundredth, half division 5 µm): with that instrument you cannot tell whether the part is good. Re-measure with a finer instrument.'],
           ['Resolution', 'The smallest step the instrument shows: caliper 0.01 or 0.02 mm, micrometer 0.001 mm. The app infers it from the decimals typed; a reading without decimals (“40”) does not tell the resolution.'],
           ['Uncertainty U (k = 2)', 'The interval around the result that contains the true value with about 95 % probability (VIM, GUM). It is not the measurement error, nor the U on the instrument certificate: it must be estimated for THIS measurement (instrument, temperature, part, operator). Typed in the Report in µm it applies ISO 14253-1: pass only if inside the limits by at least U.'],
           ['INCONCLUSIVE', 'The reading lies within U of the limit: you cannot tell whether the part is good. Re-measure with a better instrument or agree with the customer.'],
           ['Fundamental deviation', 'The deviation closest to the zero line (ISO 286-1): set by the letter, it tells where the tolerance sits; the other deviation is obtained by adding or subtracting the IT grade.'],
           ['Tolerance class', 'Letter + grade, e.g. H7 or g6: position (fundamental deviation) and width (IT grade) together.'],
           ['Standard tolerance grade', 'The standard\'s name for grades IT01, IT0, IT1…IT18.'],
           ['Fit', 'Hole and shaft of the same nominal size assembled together (e.g. pin in bush): depending on the limits it gives clearance, transition or interference.'],
           ['Maximum material', 'The part with most material: shaft at its maximum, hole at its minimum. The GO side of a plug gauge checks this limit.'],
           ['Plug gauge GO / NO-GO', 'Fixed gauge for holes: the GO side (hole minimum) must enter, the NO-GO side (maximum) must not. It says good or scrap, not by how much.'],
           ['Bearing seat', 'Shaft or housing for a rolling bearing (e.g. k6, m6 on the shaft; H7, K7, M7 in the housing): bearing rings have the maker\'s own tolerances, not ISO 286.'],
           ['Keyway', 'DIN 6885: key h9; shaft keyway N9 and hub keyway JS9 for the normal fit, P9 and P9 for the tight fit.'],
           ['Cpk', 'Process capability index: distance from the mean to the nearest limit divided by 3 standard deviations. Above 1.33 the process is usually considered capable; with few parts it is only indicative.'],
           ['Stock left to remove', 'How much material can still be removed before the scrap limit: up to the maximum for the hole, down to the minimum for the shaft. At the limit = 0 µm. A numeric dimension (±, ISO 2768) does not say hole or shaft: both are given.'],
           ['General tolerances (ISO 2768)', 'Tolerance that applies to dimensions with no tolerance written on them: the title block states the class, f (fine), m (medium), c (coarse) or v (very coarse). The app covers Table 1 of ISO 2768-1 (linear dimensions). For holes and shafts you write the ISO 286 class (H7, g6) or the deviations on the dimension (±0.05).'],
           ['Roughness Rz', 'A measure of surface roughness: the distance between the highest peak and the deepest valley of the profile, in µm. In the press fit the asperities flatten during pressing: the app subtracts 0.8·(Rz hole + Rz shaft) from the interference. Ra is a different measure (arithmetic mean) and cannot be converted to Rz precisely.'],
           ['Out-of-roundness and taper', 'Out-of-roundness: difference between the largest and smallest diameter in the same section. Taper: difference in diameter between two sections along the length. These are form errors, not ISO 286 deviations: the app checks one reading at a time, so for a cylinder you measure in several sections and directions and check each reading (+ Batch).']]
    }
  };
  var HOLE_USE = {
    g: ['fori scorrevoli di precisione nel sistema albero base (G7/h6)', 'precision sliding holes in the shaft-basis system (G7/h6)'],
    j: ['incerto leggero nel sistema albero base (J7/h6); alloggiamenti di cuscinetti con anello esterno libero di scorrere', 'light transition in the shaft-basis system (J7/h6); bearing housings where the outer ring may slide'],
    js: ['incerto leggero, metà sopra e metà sotto il nominale (JS7/h6); cava per linguetta nel mozzo JS9 (DIN 6885, accoppiamento normale)', 'light transition, half above and half below nominal (JS7/h6); hub keyway JS9 (DIN 6885, normal fit)'],
    k: ['alloggiamenti di cuscinetti con l\'anello esterno fermo nel mozzo o nella scatola (K7), centraggi; l\'anello del cuscinetto ha tolleranze proprie del costruttore', 'bearing housings with the outer ring held in the hub or casing (K7), spigots; the bearing ring has the maker\'s own tolerances'],
    m: ['alloggiamenti di cuscinetti con carico rotante sull\'anello esterno (M7), boccole fisse', 'bearing housings with rotating load on the outer ring (M7), fixed bushes'],
    n: ['cava per linguetta sull\'albero N9 (DIN 6885, accoppiamento normale); alloggiamenti di cuscinetti molto caricati (N7)', 'shaft keyway N9 (DIN 6885, normal fit); heavily loaded bearing housings (N7)'],
    p: ['boccole piantate nel sistema albero base (P7/h6); cave per linguetta strette P9 (albero e mozzo)', 'bushes pressed in, shaft-basis system (P7/h6); tight keyways P9 (shaft and hub)']
  };
  function glossLetter(letter) { var L = letter.toLowerCase(); for (var i = 0; i < GLOSS.letters.length; i++) if (GLOSS.letters[i][0] === L) return GLOSS.letters[i]; return null; }
  function glossGrade(g) { for (var i = 0; i < GLOSS.grades.length; i++) if (g >= GLOSS.grades[i][0] && g <= GLOSS.grades[i][1]) return GLOSS.grades[i]; return null; }
  /* Spiegazione in parole di una classe («H7», «g6»), con i numeri del Ø se dato: {ok, html, text} o {ok:false, err} */
  function explain(cls, D, l) {
    /* v4.6: la lingua richiesta vale per TUTTO il testo, numeri compresi (num/mm/um e t('err') leggono «lang»): la si imposta per la durata
       della chiamata e si ripristina. Senza questo l'autoverifica all'avvio falliva con l'app in inglese (3 errori su 2066, iPhone, 03/10). */
    var prev = lang; if (l && T[l]) lang = l;
    try { return explainIn(cls, D); } finally { lang = prev; }
  }
  function explainIn(cls, D) {
    var l = lang, en = l === 'en', raw = String(cls || '').trim();
    /* v5.1: «±0,05», «+0,02/−0,01», «ISO 2768-m» */
    var pn = parse('1 ' + raw) || (D > 0 ? parse(fmtD(D) + ' ' + raw) : null);
    if (pn && pn.num) {
      if (pn.num.src === '2768') {
        var gcls = pn.num.cls, g = D > 0 ? gen2768(gcls, D) : null, gname = { f: en ? 'fine' : 'fine', m: en ? 'medium' : 'media', c: en ? 'coarse' : 'grossolana', v: en ? 'very coarse' : 'molto grossolana' }[gcls];
        var h1 = '<p><b>ISO 2768-' + gcls + '</b> = ' + (en ? 'general tolerance class «' + gname + '»: it applies to every linear dimension of the drawing that has NO tolerance of its own (no class, no ±). It is written once in the title block, e.g. «ISO 2768-mK»: m for lengths and diameters, K for the geometrical tolerances of Part 2 (not covered here).' : 'classe di tolleranza generale «' + gname + '»: vale per tutte le quote lineari del disegno che NON hanno una tolleranza propria (né classe né ±). Si scrive una volta nel cartiglio, es. «ISO 2768-mK»: m per lunghezze e diametri, K per le tolleranze geometriche della Parte 2 (qui non coperte).') + '</p>';
        h1 += '<p>' + (en ? 'Table 1, class ' + gcls + ': ' : 'Tabella 1, classe ' + gcls + ': ') + GEN2768.ranges.map(function (r, i) { var v = GEN2768[gcls][i]; return (i === 0 ? r[0] + '…' : '>' + r[0] + '…') + r[1] + ' mm \u00B1' + (v === null ? '\u2014' : tolMm(v)); }).join(' · ') + '.</p>';
        if (g && g.ok) h1 += '<p>' + (en ? 'At Ø' : 'A Ø') + fmtD(D) + ': <span class="num">\u00B1' + tolMm(g.t) + ' mm</span>' + (en ? ', so the part is good from ' : ', quindi il pezzo è buono da ') + '<span class="num">' + mm(D - g.t / 1000, false) + '</span>' + (en ? ' to ' : ' a ') + '<span class="num">' + mm(D + g.t / 1000, false) + ' mm</span>.</p>';
        else if (g) h1 += '<p><span class="bad">' + esc(t('err')[g.err]) + '</span></p>';
        return { ok: true, name: 'ISO 2768-' + gcls, html: h1, text: h1.replace(/<[^>]+>/g, '') };
      }
      var on = numLimits(D > 0 ? D : 0, pn.num.up, pn.num.lo, pn.num.name, 'num');
      var h2 = '<p><b>' + esc(pn.num.name) + '</b> = ' + (en ? 'numeric deviations written next to the nominal on the drawing, in mm: upper ' + devMm(on.up) + ', lower ' + devMm(on.lo) + '. They replace the ISO 286 class; the tolerance is ' + umAbs(on.it) + ' µm.' : 'scostamenti numerici scritti sul disegno accanto al nominale, in mm: superiore ' + devMm(on.up) + ', inferiore ' + devMm(on.lo) + '. Sostituiscono la classe ISO 286; la tolleranza è ' + umAbs(on.it) + ' µm.') + '</p>';
      if (D > 0) h2 += '<p>' + (en ? 'At Ø' : 'A Ø') + fmtD(D) + ': ' + (en ? 'the part is good from ' : 'il pezzo è buono da ') + '<span class="num">' + mm(on.min, isHalf(on)) + '</span>' + (en ? ' to ' : ' a ') + '<span class="num">' + mm(on.max, isHalf(on)) + ' mm</span>.</p>';
      return { ok: true, name: pn.num.name, html: h2, text: h2.replace(/<[^>]+>/g, '') };
    }
    var pc = parseClass(raw);
    if (!pc) return { ok: false, err: en ? 'Write a class like H7, g6, k6 or P7.' : 'Scrivi una classe come H7, g6, k6 o P7.' };
    var gl = glossLetter(pc.letter), gg = glossGrade(pc.grade), isH = pc.kind === 'hole', name = pc.letter + pc.grade;
    if (!gl || !gg) return { ok: false, err: en ? 'Class not recognised.' : 'Classe non riconosciuta.' };
    var who = isH ? (en ? 'hole' : 'foro') : (en ? 'shaft' : 'albero');
    var side;
    if (gl[1] === 'base') side = isH ? (en ? 'HOLE BASIS: the lower deviation is 0, the minimum size is exactly the nominal and the tolerance is all above it.' : 'FORO BASE: lo scostamento inferiore è 0, la dimensione minima è esattamente il nominale e tutta la tolleranza sta sopra.')
                                   : (en ? 'SHAFT BASIS: the upper deviation is 0, the maximum size is exactly the nominal and the tolerance is all below it.' : 'ALBERO BASE: lo scostamento superiore è 0, la dimensione massima è esattamente il nominale e tutta la tolleranza sta sotto.');
    else if (gl[1] === 'clr') side = isH ? (en ? 'the tolerance sits ABOVE the nominal (larger hole): paired with a shaft h it gives clearance.' : 'la tolleranza sta SOPRA il nominale (foro più grande): accoppiato a un albero h dà gioco.')
                                        : (en ? 'the tolerance sits BELOW the nominal (smaller shaft): paired with a hole H it gives clearance.' : 'la tolleranza sta SOTTO il nominale (albero più piccolo): accoppiato a un foro H dà gioco.');
    else if (gl[1] === 'trn' && D > 0 && D <= 500 && limits(pc.kind, pc.letter, pc.grade, D).ok) {
      /* v5.7: per le lettere «di transizione» la posizione dipende da Ø e grado: la si dice dai NUMERI (prima «a cavallo» anche per M6 −4/−17, k5 +11/+2, N9 0/−52) */
      var oq = limits(pc.kind, pc.letter, pc.grade, D), whereIt = oq.lo >= 0 ? 'tutta SOPRA il nominale' : (oq.up <= 0 ? 'tutta SOTTO il nominale' : 'a cavallo del nominale'), whereEn = oq.lo >= 0 ? 'entirely ABOVE the nominal' : (oq.up <= 0 ? 'entirely BELOW the nominal' : 'across the nominal');
      side = en ? 'at Ø' + fmtD(D) + ' the tolerance sits ' + whereEn + ' (' + um(oq.up) + ' / ' + um(oq.lo) + ' µm): with the basic ' + (isH ? 'shaft h' : 'hole H') + ' the fit is usually a transition (small clearance or small interference).'
                : 'a Ø' + fmtD(D) + ' la tolleranza sta ' + whereIt + ' (' + um(oq.up) + ' / ' + um(oq.lo) + ' µm): con ' + (isH ? 'l\'albero h' : 'il foro H') + ' di base l\'accoppiamento di solito è incerto (piccolo gioco o piccola interferenza).';
    }
    else if (gl[1] === 'trn' && pc.letter.toLowerCase() !== 'js') side = en ? 'the tolerance lies close to the nominal: depending on size and grade it can be above it, below it or across it; with the basic ' + (isH ? 'shaft h' : 'hole H') + ' the fit is usually a transition.' : 'la tolleranza sta vicino al nominale: secondo Ø e grado può stare sopra, sotto o a cavallo; con ' + (isH ? 'l\'albero h' : 'il foro H') + ' di base l\'accoppiamento di solito è incerto.';
    else if (gl[1] === 'trn') side = en ? 'the tolerance straddles the nominal: with the basic ' + (isH ? 'shaft h' : 'hole H') + ' the fit is a transition (small clearance or small interference).' : 'la tolleranza sta a cavallo del nominale: con ' + (isH ? 'l\'albero h' : 'il foro H') + ' di base l\'accoppiamento è incerto (piccolo gioco o piccola interferenza).';
    else side = isH ? (en ? 'the tolerance sits BELOW the nominal (smaller hole): paired with a shaft h it usually gives interference (at small sizes it may be a transition).' : 'la tolleranza sta SOTTO il nominale (foro più piccolo): accoppiato a un albero h di solito dà interferenza (ai Ø piccoli può uscire incerto).')
                    : (en ? 'the tolerance sits ABOVE the nominal (larger shaft): paired with a hole H it usually gives interference (at small sizes it may be a transition).' : 'la tolleranza sta SOPRA il nominale (albero più grande): accoppiato a un foro H di solito dà interferenza (ai Ø piccoli può uscire incerto).');
    var nm = en ? gl[3] : gl[2], use = en ? gl[5] : gl[4];
    /* v5.7: per i FORI l'uso tipico del foro, non quello dell'albero (prima K7 diceva «sedi cuscinetti sull'albero (H7/k6)»); dove non c'è un testo
       apposta, l'esempio «(H7/g6)» diventa lo speculare in albero base «(G7/h6)» */
    if (isH && gl[1] !== 'base') { var hu = HOLE_USE[pc.letter.toLowerCase()]; use = hu ? hu[en ? 1 : 0] : use.replace(/\(H(\d+)\/([a-z]+)(\d+)\)/g, function (m0, hg, lt0, sg) { return '(' + lt0.toUpperCase() + hg + '/h' + sg + ')'; }); }
    if (gl[1] === 'base') {
      nm = isH ? (en ? 'Lower deviation zero' : 'Scostamento inferiore zero') : (en ? 'Upper deviation zero' : 'Scostamento superiore zero');
      use = isH ? (en ? 'the most used system: the hole stays fixed and the shaft is chosen to get clearance, transition or interference (H7/g6, H7/k6, H7/p6)' : 'il sistema più usato: il foro resta fisso e si sceglie l\'albero per avere gioco, incerto o forzato (H7/g6, H7/k6, H7/p6)')
                : (en ? 'mirror image of the hole basis: the hole is chosen; with H7 it is hand-assembled with zero minimum clearance (H7/h6)' : 'speculare al foro base: si sceglie il foro; con H7 si monta a mano con gioco minimo zero (H7/h6)');
    }
    var p1 = '<b>' + esc(pc.letter) + '</b> = ' + nm + ' (' + who + '): ' + side + ' ' + (en ? 'Typical use: ' : 'Uso tipico: ') + esc(use) + '.';
    var p2 = '<b>' + pc.grade + '</b> = ' + (en ? 'grade IT' : 'grado IT') + pc.grade + ', ' + (en ? gg[3] : gg[2]).toLowerCase() + ' (' + esc(en ? gg[5] : gg[4]) + ').';
    var p3 = '', txt3 = '';
    if (D > 0 && D <= 500) {
      var o = limits(pc.kind, pc.letter, pc.grade, D);
      if (o.ok) { var half = isHalf(o), f = formats(o, en ? '.' : ',');
        p3 = (en ? 'At Ø' : 'A Ø') + fmtD(D) + (en ? ': the part is good from ' : ': il pezzo è buono da ') + '<span class="num">' + mm(o.min, half) + '</span>' + (en ? ' to ' : ' a ') + '<span class="num">' + mm(o.max, half) + ' mm</span> (' + (en ? 'tolerance ' : 'tolleranza ') + umAbs(o.it) + ' µm; ' + (en ? 'deviations ' : 'scostamenti ') + '<span class="num">' + um(o.up) + ' / ' + um(o.lo) + ' µm</span>).';   /* v6.1: la frase da dire al fornitore sta in cima (Claudio) */
        txt3 = (en ? 'At Ø' : 'A Ø') + fmtD(D) + ': ' + um(o.up) + ' / ' + um(o.lo) + ' µm → ' + f.lim + ' mm.'; }
      else p3 = '<span class="bad">' + esc(t('err')[o.err] || '') + '</span>';
    }
    var html = (p3 ? '<p>' + p3 + '</p>' : '') + '<p>' + p1 + '</p><p>' + p2 + '</p>';
    return { ok: true, name: name, html: html, text: html.replace(/<[^>]+>/g, '') };
  }

  /* ── Ricerca inversa (v4.1): quali coppie della parete (fori A9…S8, alberi a9…u6) danno il gioco/interferenza richiesto a questo Ø.
        opt.type 'clearance' | 'transition' | 'interference' · opt.min / opt.max in µm (vuoto o non numerico = nessun vincolo):
        gioco: min ≤ Gmin e Gmax ≤ max · interferenza: min ≤ Imin e Imax ≤ max · incerto: Imax ≤ min (qui «min» = interferenza massima ammessa) e Gmax ≤ max
        opt.basis 'hole' (solo fori H) | 'shaft' (solo alberi h) | 'all'.
        Ordine DICHIARATO e neutro: somma dei gradi IT crescente (dalla coppia più fine alla più grossolana), poi grado del foro, poi dell'albero, poi lettere.
        Nessun giudizio di «migliore»: pref = true segnala solo che la coppia è nell'Appendice A di ISO 286-1. ── */
  function findFits(D, opt) {
    opt = opt || {}; var type = opt.type || 'clearance', basis = opt.basis || 'hole';
    function numOrNull(v) { if (typeof v === 'number') return isFinite(v) ? v : null; var n = numIn(v); return (n === null || isNaN(n)) ? null : n; }   /* v4.8: lettura rigorosa (un campo non capito lo segnala l'interfaccia) */
    var lo = numOrNull(opt.min), hi = numOrNull(opt.max);
    var pref = {}; FITS.forEach(function (f) { pref[f[0] + '/' + f[1]] = true; });
    var HS = [], SS = [];
    /* v5.6: oltre alla parete, i gradi stretti dei centraggi (H4/h4, js4, k4, g4) e d7/d8 per i giochi ampi di precisione (Chiara, Bruno);
       valori dal calcolo ISO 286-1, controllati a mano su ISO 286-2 (k4 Ø25 +8/+2, d7 Ø100 −120/−155, H4 Ø20 +6/0) */
    var FX = { hole: ['H4', 'D8'], shaft: ['d7', 'd8', 'g4', 'h4', 'js4', 'k4'] };
    COLS.hole.concat(FX.hole).forEach(function (c) { if (basis === 'hole' && !/^H\d/.test(c)) return; var pc = parseClass(c), o = limits('hole', pc.letter, pc.grade, D); if (o.ok) HS.push([c, o]); });
    COLS.shaft.concat(FX.shaft).forEach(function (c) { if (basis === 'shaft' && !/^h\d/.test(c)) return; var pc = parseClass(c), o = limits('shaft', pc.letter, pc.grade, D); if (o.ok) SS.push([c, o]); });
    var out = [];
    HS.forEach(function (h) { var H = h[1]; SS.forEach(function (sh) { var S = sh[1];
      var gmax = r1(H.up - S.lo), gmin = r1(H.lo - S.up), ty = gmin >= 0 ? 'clearance' : (gmax <= 0 ? 'interference' : 'transition');
      if (ty !== type) return;
      var r = { hole: h[0], shaft: sh[0], type: ty, gmin: gmin, gmax: gmax, clrMax: gmax > 0 ? gmax : 0, clrMin: gmin > 0 ? gmin : 0, intMax: gmin < 0 ? -gmin : 0, intMin: gmax < 0 ? -gmax : 0, hg: H.grade, sg: S.grade, itSum: H.grade + S.grade, pref: !!pref[h[0] + '/' + sh[0]] };
      if (ty === 'clearance') { if (lo !== null && r.clrMin < lo) return; if (hi !== null && r.clrMax > hi) return; }
      else if (ty === 'interference') { if (lo !== null && r.intMin < lo) return; if (hi !== null && r.intMax > hi) return; }
      else { if (lo !== null && r.intMax > lo) return; if (hi !== null && r.clrMax > hi) return; }
      out.push(r); }); });
    /* v5.7: i gradi aggiunti (H4, h4, js4, k4, g4, D8, d7, d8) solo se nessuna coppia della parete rientra: prima H4/g4 e F7/js4 finivano in cima
       e H7/g6 al 19° posto (Elena, Tom) */
    out.forEach(function (r) { r.fx = FX.hole.indexOf(r.hole) >= 0 || FX.shaft.indexOf(r.shaft) >= 0; });
    /* v6.0: solo se la parete dà almeno 3 coppie: con una o due (Ø80, gioco 100…200: solo H5/d9 e H6/d9) restano anche H7/d8, H8/d8 (Diego) */
    if (out.filter(function (r) { return !r.fx; }).length >= 3) out = out.filter(function (r) { return !r.fx; });
    else if (D > 50) out = out.filter(function (r) { return !r.fx || (r.hg > 4 && r.sg > 4); });   /* oltre Ø50 i gradi 4 restano fuori (un H4 a Ø80 non è una scelta reale) */
    out.sort(function (a, b) { return (a.fx ? 1 : 0) - (b.fx ? 1 : 0) || a.itSum - b.itSum || a.hg - b.hg || a.sg - b.sg || (a.hole < b.hole ? -1 : a.hole > b.hole ? 1 : 0) || (a.shaft < b.shaft ? -1 : a.shaft > b.shaft ? 1 : 0); });
    return out;
  }

  /* ── Quota tollerata pronta per un disegno/sketch: TolISO.dim('25 k6') o TolISO.dim(25, 'k6')
        → {ok, text:'Ø25 k6', kind, up, lo (µm), upMm:'+0.015', loMm:'+0.002' (stringhe in mm, 3 o 4 decimali), max, min, mean (mm)} ── */
  function dim(a, b) {
    var D, c;
    if (b === undefined) { var p = parse(a); if (!p || (p.hole && p.shaft)) return { ok: false, err: 'class' }; D = p.D; c = p.hole || p.shaft; }
    else { D = Number(a); c = parseClass(b); if (!c) return { ok: false, err: 'class' }; }
    var o = limits(c.kind, c.letter, c.grade, D);
    if (!o.ok) return o;
    var q = parts(o, {});
    o.text = q.cls; o.upMm = q.up; o.loMm = q.lo; o.formats = formats(o, '.'); o.parts = q;
    return o;
  }

  /* ── FORMATTAZIONE: un solo posto per tutte le scritture in mm, usato dai pulsanti «Copia quota» di questo strumento
        e dagli altri progetti che incorporano il modulo (UTR Sketcher Alberi la usa per le quote del foglio).
        opt = { sep: separatore decimale ('.' o ','), trim: taglia gli zeri finali come si scrive sui disegni,
                minus: segno del negativo ('-' per il CAD, '\u2212' tipografico per il disegno) }
        parts(o, opt) → { up, lo, dev, max, min, nom, cls, both, lim, dec }  ·  devStr(um, opt) → scostamento in mm ('+0,015', '\u22120,19', '0') */
  function fmtOpt(opt) {
    opt = opt || {};
    return { sep: opt.sep || '.', trim: !!opt.trim, minus: opt.minus || '-', dec: opt.dec };
  }
  function mmStr(mm, dec, op) {
    var x = Math.abs(mm).toFixed(dec);
    if (op.trim && x.indexOf('.') >= 0) x = x.replace(/0+$/, '').replace(/\.$/, '.0');
    return (mm < 0 ? op.minus : '') + x.replace('.', op.sep);
  }
  function decDi(o) { return (o.up % 1 !== 0 || o.lo % 1 !== 0) ? 4 : 3; }
  function devStr(um, opt, dec) {
    var op = fmtOpt(opt);
    if (um === 0) return '0';
    return (um > 0 ? '+' : '') + mmStr(um / 1000, dec === undefined ? (um % 1 !== 0 ? 4 : 3) : dec, op);
  }
  function parts(o, opt) {
    var op = fmtOpt(opt), dec = op.dec === undefined ? decDi(o) : op.dec;
    var up = devStr(o.up, opt, dec), lo = devStr(o.lo, opt, dec);
    var dev = (o.up === -o.lo && o.up !== 0) ? '\u00B1' + mmStr(o.up / 1000, dec, op) : up + '/' + lo;
    var nom = String(o.D).replace('.', op.sep), dia = (o.num && !o.dia ? '' : '\u00D8') + nom;
    var nm = o.num ? (o.src === '2768' ? o.name : (o.up === -o.lo ? '\u00B1' + String(Math.abs(o.up) / 1000).replace('.', op.sep) : (o.up === 0 ? '0' : (o.up > 0 ? '+' : '\u2212') + String(Math.abs(o.up) / 1000).replace('.', op.sep)) + '/' + (o.lo === 0 ? '0' : (o.lo > 0 ? '+' : '\u2212') + String(Math.abs(o.lo) / 1000).replace('.', op.sep)))) : o.letter + o.grade;   /* v5.1 */
    return { up: up, lo: lo, dev: dev, max: mmStr(o.max, dec, op), min: mmStr(o.min, dec, op), nom: nom, dia: dia, dec: dec,
             cls: dia + ' ' + nm, both: o.num && o.src === 'num' ? dia + ' ' + nm : dia + ' ' + nm + ' (' + dev + ')', lim: mmStr(o.max, dec, op) + ' / ' + mmStr(o.min, dec, op) };
  }
  /* Formati per «Copia quota»: come prima (separatore scelto, niente taglio degli zeri, meno normale da incollare nel CAD) */
  function formats(o, sep) {
    var q = parts(o, { sep: sep || '.' });
    return { cls: q.cls, dev: q.dia + ' ' + q.dev, both: q.both, lim: q.lim };
  }

  /* ════════ UI ════════ */
  var lang = 'it', root = null, side = 'hole', tab = 'hole', filter = 'all', viewFi = -1;   /* viewFi: fascia mostrata nelle schede (-1 = quella del Ø) */
  var T = {
    it: { none: '— nessuno —', hole: 'Foro', shaft: 'Albero', fitL: 'Accoppiamento', fitTr: 'Accoppiamento incerto (di transizione)',
          up_h: 'scostamento superiore ES', lo_h: 'scostamento inferiore EI', up_s: 'scostamento superiore es', lo_s: 'scostamento inferiore ei',
          dmax: 'limite superiore (dimensione max)', dmin: 'limite inferiore (dimensione min)', dmean: 'centro tolleranza', itw: 'ampiezza tolleranza',
          range: 'fascia', over: 'oltre', upto: 'fino a', param: 'Grandezza', nominal: 'dimensione nominale', upDev: 'scostamento superiore', loDev: 'scostamento inferiore',
          clearance: 'CON GIOCO', transition: 'INCERTO', interference: 'CON INTERFERENZA',
          gmax: 'gioco massimo', gmin: 'gioco minimo', imax: 'interferenza massima', imin: 'interferenza minima',
          copy: 'Copia quota', copied: 'copiato', empty: 'Inserisci una dimensione nominale e scegli una classe di tolleranza.',
          scale: 'Linea 0 = Ø nominale · scala verticale: 1 tacca = {s} µm · altezze delle zone in scala esatta · larghezze schematiche',
          nomrange: 'Dimensioni nominali mm', bad: 'Scrittura non riconosciuta. Esempi: 25 H7 · 25 g6 · 25 H7/g6',
          err: { range: 'Dimensione nominale fuori campo: deve essere maggiore di 0 e al massimo 500 mm.',
                 letter: 'Lettera di posizione non valida.', grade: 'Grado IT non valido (1…18).',
                 gradelow: 'I gradi IT1 e IT2 sono previsti solo per H, h, JS, js.',
                 it14: 'I gradi IT14…IT18 non si applicano a dimensioni fino a 1 mm.',
                 ab1: 'Le posizioni a, b (A, B) non si applicano a dimensioni fino a 1 mm.',
                 jgrade: 'La posizione j/J esiste solo per j5…j7 (j8 fino a 3 mm) e J6…J8.',
                 size: 'Questa posizione non è prevista dalla norma per questa dimensione nominale.',
                 kgrade: 'Il foro K oltre IT8 è previsto solo fino a 3 mm.',
                 n1: 'Il foro N oltre IT8 non si applica a dimensioni fino a 1 mm.', class: 'Classe non valida.',
                 genSmall: 'ISO 2768 vale da 0,5 mm in su: sotto, lo scostamento va scritto sul disegno.', genNa: 'ISO 2768: classe non prevista per questa dimensione (v solo oltre 3 mm, f solo fino a 2000 mm).', genBig: 'ISO 2768 arriva a 4000 mm (il modulo a 500).', genCls: 'Classe ISO 2768 non valida: f, m, c o v.' } },
    en: { none: '— none —', hole: 'Hole', shaft: 'Shaft', fitL: 'Fit', fitTr: 'Transition fit',
          up_h: 'upper deviation ES', lo_h: 'lower deviation EI', up_s: 'upper deviation es', lo_s: 'lower deviation ei',
          dmax: 'upper limit of size (max)', dmin: 'lower limit of size (min)', dmean: 'tolerance centre', itw: 'tolerance width',
          range: 'range', over: 'over', upto: 'up to', param: 'Quantity', nominal: 'nominal size', upDev: 'upper deviation', loDev: 'lower deviation',
          clearance: 'CLEARANCE', transition: 'TRANSITION', interference: 'INTERFERENCE',
          gmax: 'maximum clearance', gmin: 'minimum clearance', imax: 'maximum interference', imin: 'minimum interference',
          copy: 'Copy dimension', copied: 'copied', empty: 'Enter a nominal size and choose a tolerance class.',
          scale: 'Line 0 = nominal Ø · vertical scale: 1 tick = {s} µm · zone heights exactly to scale · widths schematic',
          nomrange: 'Nominal sizes mm', bad: 'Entry not recognised. Examples: 25 H7 · 25 g6 · 25 H7/g6',
          err: { range: 'Nominal size out of range: must be greater than 0 and at most 500 mm.',
                 letter: 'Invalid position letter.', grade: 'Invalid IT grade (1…18).',
                 gradelow: 'Grades IT1 and IT2 are provided only for H, h, JS, js.',
                 it14: 'Grades IT14…IT18 do not apply to sizes up to 1 mm.',
                 ab1: 'Positions a, b (A, B) do not apply to sizes up to 1 mm.',
                 jgrade: 'Position j/J exists only for j5…j7 (j8 up to 3 mm) and J6…J8.',
                 size: 'This position is not provided by the standard for this nominal size.',
                 kgrade: 'Hole K above IT8 is provided only up to 3 mm.',
                 n1: 'Hole N above IT8 does not apply to sizes up to 1 mm.', class: 'Invalid class.',
                 genSmall: 'ISO 2768 applies from 0.5 mm up: below that the deviation must be written on the drawing.', genNa: 'ISO 2768: class not provided for this size (v only above 3 mm, f only up to 2000 mm).', genBig: 'ISO 2768 goes up to 4000 mm (the module to 500).', genCls: 'Invalid ISO 2768 class: f, m, c or v.' } }
  };
  function t(k) { return T[lang][k]; }

  var CHIPS = { hole: ['H6', 'H7', 'H8', 'H9', 'H11', 'G7', 'F7', 'F8', 'E8', 'D10', 'JS7', 'K7', 'M7', 'N7', 'P7', 'R7', 'S7'],
                shaft: ['h5', 'h6', 'h7', 'h8', 'h9', 'h11', 'g6', 'f7', 'e8', 'd9', 'js6', 'k6', 'm6', 'n6', 'p6', 'r6', 's6'] };
  /* Colonne della parete: unione della tabella a parete EVO (UNI ISO 286/2 1995, foto del 24/09/2026) e del regolo Talide, per lettera e poi per grado */
  var COLS = {
    hole:  ['A9', 'A11', 'B9', 'B11', 'C9', 'C11', 'D9', 'D10', 'D11', 'E7', 'E8', 'E9', 'EF8', 'F6', 'F7', 'F8', 'F9', 'G6', 'G7',
            'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12', 'H13', 'JS5', 'JS6', 'JS7', 'JS9', 'J6', 'J7', 'J8',
            'K6', 'K7', 'K8', 'M6', 'M7', 'M8', 'N6', 'N7', 'N8', 'N9', 'P6', 'P7', 'P8', 'P9', 'R7', 'R8', 'S7', 'S8'],
    shaft: ['a9', 'a11', 'b9', 'b11', 'c9', 'c11', 'd9', 'd10', 'd11', 'e7', 'e8', 'e9', 'f6', 'f7', 'f8', 'g5', 'g6', 'g7',
            'h5', 'h6', 'h7', 'h8', 'h9', 'h10', 'h11', 'h12', 'h13', 'js5', 'js6', 'js7', 'js8', 'j5', 'j6', 'j7',
            'k5', 'k6', 'k7', 'k8', 'm5', 'm6', 'm7', 'n5', 'n6', 'n7', 'p5', 'p6', 'p7', 'p8', 'r6', 'r7', 's6', 's7', 'u6']
  };


  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function num(v, dec) { var s = v.toFixed(dec); return lang === 'it' ? s.replace('.', ',') : s; }
  /* µm con segno: +21 · −7 · 0 · +10,5 */
  function um(v) {
    var a = Math.abs(v), s = (a % 1 === 0) ? String(a) : num(a, 1);
    return v > 0 ? '+' + s : (v < 0 ? '−' + s : '0');
  }
  function umAbs(v) { return (v % 1 === 0) ? String(v) : num(v, 1); }
  function mm(v, half) { return num(v, half ? 4 : 3); }
  function isHalf(o) { return (o.up % 1 !== 0) || (o.lo % 1 !== 0); }   /* 4 decimali solo con scostamenti al mezzo micron (js/JS, gradi fini) */
  function rangeTxt(a, b) { function f(x) { return String(x).replace('.', lang === 'en' ? '.' : ','); } return a === 0 ? '≤ ' + f(b) : t('over') + ' ' + f(a) + ' ' + t('upto') + ' ' + f(b); }   /* v5.6: «oltre 0,5» con la virgola */

  function fillSelects() {
    [['h', true], ['s', false]].forEach(function (p) {
      var sl = $('tol-' + p[0] + '-let'), sg = $('tol-' + p[0] + '-gr'), keepL = sl.value, keepG = sg.value, h = '';
      h += '<option value="">' + t('none') + '</option>';
      LETTERS.forEach(function (L) { var v = p[1] ? L.toUpperCase() : L; h += '<option value="' + v + '">' + v + '</option>'; });
      sl.innerHTML = h; sl.value = keepL;
      if (!sg.options.length) {
        h = ''; for (var g = 1; g <= 18; g++) h += '<option value="' + g + '">' + g + '</option>';
        sg.innerHTML = h; sg.value = keepG || '7';
      }
    });
  }
  function fillChips() {
    ['hole', 'shaft'].forEach(function (k) {
      var box = $('tol-' + (k === 'hole' ? 'h' : 's') + '-chips'), h = '';
      CHIPS[k].forEach(function (c) { h += '<button type="button" class="tol-chip" data-cls="' + c + '">' + c + '</button>'; });
      box.innerHTML = h;
    });
  }
  function dIn() {
    var v = String($('tol-d').value), n = numIn(String(v).replace(/^\s*[Øø⌀]\s*/, ''));
    if (n !== null && !isNaN(n)) return n;
    var p = parse(v); return p ? p.D : NaN;
  }
  function getState() {
    var D = dIn();   /* v4.8: «25», «Ø25», «25 H7/g6» → 25; scrittura non capita → NaN (prima: il numero iniziale, qualunque cosa seguisse) */
    var hl = $('tol-h-let').value, sl = $('tol-s-let').value;
    return { D: D, hole: hl ? { kind: 'hole', letter: hl, grade: parseInt($('tol-h-gr').value, 10) } : null,
             shaft: sl ? { kind: 'shaft', letter: sl, grade: parseInt($('tol-s-gr').value, 10) } : null };
  }
  var classTouched = true;
  function setClass(c) {
    numSel = null; classTouched = true;   /* v5.1: una classe scelta spegne la quota numerica */
    var p = c.kind === 'hole' ? 'h' : 's';
    $('tol-' + p + '-let').value = c.kind === 'hole' ? c.letter.toUpperCase() : c.letter.toLowerCase();
    $('tol-' + p + '-gr').value = String(c.grade);
  }

  function tile(sym, val, unit, desc, color) {
    return '<div class="tol-tile"><span class="s">' + sym + '</span><span class="v ' + (color || '') + '">' + val + '</span><span class="u">' + unit + '</span><span class="d">' + desc + '</span></div>';
  }
  function resBlock(o) {
    var isH = o.kind === 'hole', half = isHalf(o), col = isH ? 'tol-c-blue' : 'tol-c-amber';
    var h = '<div class="tol-res-h ' + (isH ? 'tol-hole' : 'tol-shaft') + '"><b>Ø' + esc(num(o.D, 3).replace(/[.,]?0+$/, '')) + ' ' + o.letter + o.grade + '</b><small>' +
            (isH ? t('hole') : t('shaft')) + ' · ' + t('range') + ' ' + rangeTxt(o.from, o.to) + ' mm · IT' + o.grade + ' = ' + umAbs(o.it) + ' µm</small></div>';
    h += '<div class="tol-tiles">';
    h += tile(isH ? 'ES' : 'es', um(o.up), 'µm', isH ? t('up_h') : t('up_s'), col);
    h += tile(isH ? 'EI' : 'ei', um(o.lo), 'µm', isH ? t('lo_h') : t('lo_s'), col);
    h += tile('D<sub>max</sub>', mm(o.max, half), 'mm', t('dmax'));
    h += tile('D<sub>min</sub>', mm(o.min, half), 'mm', t('dmin'));
    h += tile('D<sub>c</sub>', mm(o.mean, half || ((o.up + o.lo) / 2) % 1 !== 0), 'mm', t('dmean'), 'tol-c-purple');   /* v4.8: 4 decimali solo se servono */
    h += '</div>';
    var f = formats(o, lang === 'it' ? ',' : '.');
    h += '<div class="tol-copyrow tol-noprint"><span class="tol-hint">' + t('copy') + ':</span>';
    ['cls', 'dev', 'both', 'lim'].forEach(function (k) { h += '<button type="button" class="tol-chip tol-copy" data-copy="' + esc(f[k]) + '">' + esc(f[k]) + '</button>'; });
    h += '</div>';
    return h;
  }
  /* ── FORZATO: pressione di contatto e forza di montaggio (cilindri spessi, Lamé, elastico).
     δ (interferenza diametrale, mm) = p · d · [ (1/E_m)·((De²+d²)/(De²−d²) + ν_m) + (1/E_a)·((d²+di²)/(d²−di²) − ν_a) ]
     F assiale = p · π · d · L · μ · M trasmissibile = F · d/2 · σ tangenziale mozzo (bordo foro) = p · (De²+d²)/(De²−d²)
     Formule standard (Niemann/Roloff-Matek); verificate contro un'app indipendente (TolerangeLab): Ø25 H7/u6, De 50, L 25, E 205000, ν 0,29 → p 83,02/187,57 MPa. ── */
  /* v4.8: α (dilatazione termica, 1/K) per materiale — prima era fisso all'acciaio e col mozzo in alluminio chiedeva il doppio dei gradi.
     Tmax = temperatura oltre la quale scaldare il mozzo rovina il materiale (acciaio bonificato: rinvenimento; leghe di Al: perdita di resistenza). */
  var MAT = { steel: { E: 210000, nu: 0.30, Re: 355, a: 11.5e-6, Tmax: 250, it: 'Acciaio', en: 'Steel' }, cast: { E: 110000, nu: 0.26, Re: 200, a: 10.5e-6, Tmax: 250, brittle: true, it: 'Ghisa', en: 'Cast iron' },
              alu: { E: 70000, nu: 0.33, Re: 240, a: 23e-6, Tmax: 150, it: 'Alluminio', en: 'Aluminium' }, bronze: { E: 110000, nu: 0.34, Re: 200, a: 18e-6, Tmax: 250, it: 'Bronzo', en: 'Bronze' },
              /* v5.6: bonificato = 42CrMo4 +QT, EN 10083-3, 40 < d ≤ 100 mm: Re ≥ 650 MPa · titanio Ti6Al4V (grado 5, ricotto): E ≈ 114 GPa, ν 0,34,
                 Re ≥ 828 MPa (ASTM B348), α ≈ 8,6·10⁻⁶/K */
              steelQ: { E: 210000, nu: 0.30, Re: 650, a: 11.5e-6, Tmax: 250, it: 'Acciaio bonificato 42CrMo4', en: 'Q&T steel 42CrMo4' },
              ti: { E: 114000, nu: 0.34, Re: 828, a: 8.6e-6, Tmax: 300, it: 'Titanio Ti6Al4V', en: 'Titanium Ti6Al4V' } };
  var press = { De: null, di: 0, L: null, mu: 0.15, Rzh: 0, Rza: 0, mh: 'steel', ms: 'steel', Eh: null, nuh: null, Es: null, nus: null, Re: null };
  function pressCalc(d, deltaUm, q) {
    /* d, De, di, L in mm · delta in µm · E in MPa → p in MPa, F in N, M in N·mm, sigma in MPa */
    var De = q.De, di = q.di || 0, rz = Math.max(0, q.Rzh || 0) + Math.max(0, q.Rza || 0);
    /* v5.3: le creste della rugosità si schiacciano nel montaggio: interferenza efficace = nominale − 0,8·(Rz mozzo + Rz albero) (Niemann/Roloff-Matek); Rz = 0 → nessuna correzione */
    var dEffUm = Math.max(0, deltaUm - 0.8 * rz), delta = dEffUm / 1000;
    if (!(d > 0) || !(De > d) || !(di >= 0) || !(di < d) || !(q.L > 0) || !(q.Eh > 0) || !(q.Es > 0)) return null;
    var kh = (De * De + d * d) / (De * De - d * d), ks = (d * d + di * di) / (d * d - di * di);
    var c = (kh + q.nuh) / q.Eh + (ks - q.nus) / q.Es;
    var p = delta / (d * c);
    var F = p * Math.PI * d * q.L * q.mu, M = F * d / 2, sig = p * kh;
    /* v4.8: al bordo del foro c'è anche la pressione radiale −p: la verifica a snervamento va fatta sulla tensione equivalente
       di von Mises (stato piano) σ_eq = p·√(3De⁴ + d⁴)/(De² − d²) = p·√(kh² + kh + 1), non sulla sola σ tangenziale */
    var sigVM = p * Math.sqrt(kh * kh + kh + 1);
    /* v5.4: chiusura del foro di una boccola (albero cavo, di > 0) sotto la pressione esterna p: Lamé, σθ al foro = −2p·d²/(d²−di²), σr = 0 →
       Δdi = di·σθ/E_albero = 2·p·d²·di / (E·(d²−di²)); albero pieno → 0. In µm. Tonnellate-forza: 1 t = 9806,65 N */
    var closeUm = di > 0 ? 2 * p * d * d * di / (q.Es * (d * d - di * di)) * 1000 : 0;
    return { p: p, F: F, M: M, sig: sig, sigVM: sigVM, kh: kh, dEff: dEffUm, smooth: 0.8 * rz, tf: F / 9806.65, closeUm: closeUm };
  }
  function pressBlock(f, D) {
    if (!(f.intMax > 0)) return '';
    var q = { Rzh: press.Rzh || 0, Rza: press.Rza || 0, De: press.De || Math.round(2 * D * 100) / 100, di: press.di || 0, L: press.L || Math.round(D * 100) / 100, mu: (press.mu !== null && press.mu !== undefined) ? press.mu : 0.15,   /* v5.8: μ vuoto o scritto male dava null → errore di pagina e forzato fermo sul pezzo di prima (Diego) */
              Eh: press.Eh || MAT[press.mh].E, nuh: (press.nuh !== null ? press.nuh : MAT[press.mh].nu), Es: press.Es || MAT[press.ms].E, nus: (press.nus !== null ? press.nus : MAT[press.ms].nu), Re: press.Re || MAT[press.mh].Re };
    var L2 = lang === 'it' ? { title: 'Forzato: pressione e forza di montaggio', De: 'Ø esterno mozzo', di: 'Ø interno albero o boccola (0 = pieno)', L: 'Lunghezza accoppiamento', mu: 'Attrito μ', close: 'Boccola o albero cavo: il foro interno si chiude di {a}…{b} µm per effetto della pressatura (a interferenza minima…massima). Per avere il Ø finito dopo il montaggio, lavorarlo di quel tanto più grande, oppure alesarlo dopo la pressatura. Calcolo elastico a pressione uniforme; boccola con spallamento o flangia: la chiusura è un po\' minore.', Rzh: 'Rugosità Rz foro (mozzo)', Rza: 'Rugosità Rz albero', eff: 'Interferenza efficace (meno 0,8·ΣRz)', flat: 'Con questa rugosità l\'interferenza minima è tutta schiacciata: nel caso peggiore l\'accoppiamento non tiene. Ridurre la rugosità (rettifica, lappatura) o scegliere una classe più forzata.', mh: 'Materiale mozzo', ms: 'Materiale albero', Re: 'Snervamento mozzo Re',
                             col: ['', 'interf. min', 'interf. max'], rows: ['Interferenza', 'Pressione di contatto', 'Forza di montaggio (pressa)', 'Coppia trasmissibile', 'Tensione tangenziale mozzo (bordo foro)', 'Tensione equivalente mozzo (von Mises)'], hyp: 'Ipotesi di calcolo', dT: 'Calettamento a caldo: il mozzo va scaldato di circa', dTto: 'sopra la temperatura dell\'albero (da 20 °C a circa {T} °C)', cool: 'In alternativa si raffredda l\'albero o la boccola: con la stessa formula serve un ΔT di {T} °C.', coolIce: 'Basta il ghiaccio secco (−79 °C).', coolN2: 'Il ghiaccio secco non basta: serve l\'azoto liquido (−196 °C).', coolNo: 'Nemmeno l\'azoto liquido basta (a freddo anche α cala): combinare riscaldo del mozzo e raffreddamento dell\'albero, o ridurre l\'interferenza.', near: 'Attenzione: la tensione equivalente del mozzo arriva al {p} % dello snervamento Re: margine piccolo, verificare materiale e trattamento.', warn: 'La tensione equivalente nel mozzo (von Mises) supera lo snervamento: il mozzo si deforma in modo permanente. Ridurre l\'interferenza o aumentare lo spessore del mozzo.', brittle: 'Mozzo in ghisa: materiale fragile, il confronto con Re non basta; verificare con la resistenza a trazione e un coefficiente di sicurezza.', hot: 'Oltre circa {T} °C il materiale del mozzo si rovina (acciaio: rinvenimento; alluminio: perde resistenza): valutare il raffreddamento dell\'albero (ghiaccio secco, azoto liquido) o un\'interferenza minore.', alpha: 'con α del mozzo = {a}·10⁻⁶/K e 1 µm/mm di gioco di infilaggio',
                             note: 'Modello elastico dei cilindri spessi (Lamé), stato piano di tensione, pressione uniforme, mozzo e albero di uguale lunghezza (niente effetti di bordo), stesso μ per montaggio e coppia; senza effetti termici, albero cavo non verificato. Rugosità: lo schiacciamento delle creste riduce l\'interferenza di ≈ 0,8·(Rz mozzo + Rz albero), sottratto solo se inserisci le Rz (a 0 il calcolo è sul nominale, più ottimistico). Valori indicativi per dimensionare la pressa: per un forzato importante fa fede il calcolo del progettista.' }
                          : { title: 'Interference fit: pressure and assembly force', De: 'Hub outside Ø', di: 'Shaft or bushing bore Ø (0 = solid)', L: 'Joint length', mu: 'Friction μ', close: 'Bushing or hollow shaft: the inner bore closes by {a}…{b} µm when pressed in (at minimum…maximum interference). To get the finished Ø after assembly, machine it that much larger, or bore it after pressing. Elastic calculation with uniform pressure; a bushing with a shoulder or flange closes a little less.', Rzh: 'Roughness Rz bore (hub)', Rza: 'Roughness Rz shaft', eff: 'Effective interference (less 0.8·ΣRz)', flat: 'With this roughness the minimum interference is entirely flattened: in the worst case the joint will not hold. Reduce the roughness (grinding, lapping) or choose a heavier fit class.', mh: 'Hub material', ms: 'Shaft material', Re: 'Hub yield strength Re',
                             col: ['', 'min interf.', 'max interf.'], rows: ['Interference', 'Contact pressure', 'Assembly force (press)', 'Transmissible torque', 'Hub hoop stress (bore edge)', 'Hub equivalent stress (von Mises)'], hyp: 'Calculation inputs', dT: 'Shrink fit: heat the hub by about', dTto: 'above the shaft temperature (from 20 °C to about {T} °C)', cool: 'Alternatively cool the shaft or bushing: by the same formula it needs a ΔT of {T} °C.', coolIce: 'Dry ice (−79 °C) is enough.', coolN2: 'Dry ice is not enough: liquid nitrogen (−196 °C) is needed.', coolNo: 'Not even liquid nitrogen is enough (at low temperature α also drops): combine heating the hub and cooling the shaft, or reduce the interference.', near: 'Caution: the hub equivalent stress reaches {p} % of the yield strength Re: small margin, check material and heat treatment.', warn: 'The hub equivalent stress (von Mises) exceeds the yield strength: the hub deforms permanently. Reduce the interference or increase the hub thickness.', brittle: 'Cast-iron hub: brittle material, comparing with Re is not enough; check against the tensile strength with a safety factor.', hot: 'Above about {T} °C the hub material is damaged (steel: tempering; aluminium: loses strength): consider cooling the shaft (dry ice, liquid nitrogen) or a smaller interference.', alpha: 'with hub α = {a}·10⁻⁶/K and 1 µm/mm insertion clearance',
                             note: 'Elastic thick-cylinder model (Lamé), plane stress, uniform pressure, hub and shaft of equal length (no edge effects), same μ for assembly and torque; no thermal effects, hollow shaft not checked. Roughness: asperity flattening lowers the interference by ≈ 0.8·(Rz hub + Rz shaft), subtracted only if you enter the Rz values (at 0 the calculation uses the nominal value, more optimistic). Indicative values to size the press: for an important fit the designer\'s calculation prevails.' };
    var imin = Math.max(0, f.intMin || 0), imax = f.intMax, a = pressCalc(D, imin, q), b = pressCalc(D, imax, q);
    function inp(id, val, step, lbl) { return '<div><div class="tol-lbl">' + lbl + '</div><div class="tol-inp"><input type="text" inputmode="decimal" data-press="' + id + '" value="' + esc(String(val).replace('.', lang === 'it' ? ',' : '.')) + '"></div></div>'; }   /* v4.8: virgola in italiano */
    function sel(id, val, lbl) { var h = '<div><div class="tol-lbl">' + lbl + '</div><div class="tol-inp"><select data-press="' + id + '">'; Object.keys(MAT).forEach(function (k) { h += '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + MAT[k][lang] + '</option>'; });   /* v5.6: il nome intero, E sotto (prima «Acciaio (E 210 (» tagliato) */ return h + '</select></div></div>'; }
    var h = '<details class="tol-acc tol-press" id="tol-press-det"' + (press.open ? ' open' : '') + '><summary><span>' + L2.title + '</span><span class="chev"></span></summary><div class="body">';
    h += '<div class="grid">' + inp('De', q.De, 0.1, L2.De + ' <span>mm</span>') + inp('di', q.di, 0.1, L2.di + ' <span>mm</span>') + inp('L', q.L, 0.1, L2.L + ' <span>mm</span>') + inp('mu', q.mu, 0.01, L2.mu) + inp('Rzh', q.Rzh, 1, L2.Rzh + ' <span>µm</span>') + inp('Rza', q.Rza, 1, L2.Rza + ' <span>µm</span>') + sel('mh', press.mh, L2.mh + ' <span>E ' + (q.Eh / 1000) + ' GPa</span>') + sel('ms', press.ms, L2.ms + ' <span>E ' + (q.Es / 1000) + ' GPa</span>') + inp('Re', q.Re, 5, L2.Re + ' <span>MPa</span>') + '</div>';
    h += '<div class="note tol-print-only">' + L2.hyp + ': ' + L2.De + ' ' + num(q.De, 1) + ' mm · ' + L2.di + ' ' + num(q.di, 1) + ' mm · ' + L2.L + ' ' + num(q.L, 1) + ' mm · μ ' + num(q.mu, 2) +
         (q.Rzh + q.Rza > 0 ? ' · Rz ' + num(q.Rzh, 1) + ' + ' + num(q.Rza, 1) + ' µm' : '') + ' · ' + L2.mh + ' ' + MAT[press.mh][lang] + ' (E ' + (q.Eh / 1000) + ' GPa) · ' + L2.ms + ' ' + MAT[press.ms][lang] + ' (E ' + (q.Es / 1000) + ' GPa) · Re ' + q.Re + ' MPa</div>';
    if (press.bad) Object.keys(press.bad).forEach(function (k) { h += '<div class="warn">' + (lang === 'it' ? 'Valore non valido in «' : 'Invalid value in «') + String(L2[k] || k).replace(/<[^>]+>/g, '') + '»: «' + esc(press.bad[k]) + '». ' + (lang === 'it' ? 'Uso il valore predefinito: correggilo.' : 'Using the default value: please correct it.') + '</div>'; });
    if (!a || !b) {   /* v5.7: dice QUALE campo non va (Franco: dopo il cambio di Ø restava il mozzo vecchio e non si capiva cosa correggere) */
      var why = []; if (!(q.De > D)) why.push((lang === 'it' ? 'Ø esterno mozzo ' : 'hub OD ') + num(q.De, 1) + (lang === 'it' ? ' mm deve essere maggiore del Ø nominale ' : ' mm must be larger than the nominal Ø ') + fmtD(D) + ' mm');
      if (!(q.di >= 0 && q.di < D)) why.push((lang === 'it' ? 'Ø interno ' : 'bore ') + num(q.di, 1) + (lang === 'it' ? ' mm deve essere minore del Ø nominale' : ' mm must be smaller than the nominal Ø'));
      if (!(q.L > 0)) why.push(lang === 'it' ? 'la lunghezza deve essere maggiore di 0' : 'the length must be greater than 0');
      return h + '<div class="warn">' + (lang === 'it' ? 'Dati non validi: ' : 'Invalid data: ') + esc(why.join('; ') || (lang === 'it' ? 'controlla i campi' : 'check the fields')) + '.</div></div></details>'; }
    function n1(v) { return num(v, 1); } function n2(v) { return num(v, 2); }
    h += '<table><tr><th>' + L2.col[0] + '</th><th>' + L2.col[1] + '</th><th>' + L2.col[2] + '</th></tr>';
    h += '<tr><td>' + L2.rows[0] + '</td><td>' + umAbs(imin) + ' µm</td><td>' + umAbs(imax) + ' µm</td></tr>';
    if (q.Rzh + q.Rza > 0) h += '<tr><td>' + L2.eff + '</td><td>' + n1(a.dEff) + ' µm</td><td>' + n1(b.dEff) + ' µm</td></tr>';
    h += '<tr><td>' + L2.rows[1] + '</td><td><b>' + n1(a.p) + '</b> MPa</td><td><b>' + n1(b.p) + '</b> MPa</td></tr>';
    h += '<tr><td>' + L2.rows[2] + '</td><td><b>' + n2(a.F / 1000) + '</b> kN<br>≈ ' + n2(a.tf) + ' t</td><td><b>' + n2(b.F / 1000) + '</b> kN<br>≈ ' + n2(b.tf) + ' t</td></tr>';
    function th(v) { var p = n1(v).split(/[.,]/), dsep = lang === 'it' ? ',' : '.'; return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F') + (p[1] ? dsep + p[1] : ''); }   /* v5.7: 1 130 429,6 N·m, non 1130429,6 */
    h += '<tr><td>' + L2.rows[3] + '</td><td>' + th(a.M / 1000) + ' N·m</td><td>' + th(b.M / 1000) + ' N·m</td></tr>';
    h += '<tr><td>' + L2.rows[4] + '</td><td>' + n1(a.sig) + ' MPa</td><td>' + n1(b.sig) + ' MPa</td></tr>';
    h += '<tr><td>' + L2.rows[5] + '</td><td><b>' + n1(a.sigVM) + '</b> MPa</td><td><b>' + n1(b.sigVM) + '</b> MPa</td></tr></table>';
    if (q.di > 0) h += '<div class="note">' + L2.close.replace('{a}', n1(a.closeUm)).replace('{b}', n1(b.closeUm)) + '</div>';
    var M0 = MAT[press.mh] || MAT.steel, alpha = M0.a, dT = (imax / 1000 + 0.001 * D) / (alpha * D);
    /* v5.7: prima gli avvisi (snervamento, surriscaldo), poi le note (Tom: l'avviso di snervamento finiva fuori schermo sotto il calettamento) */
    if (b.sigVM > q.Re) h += '<div class="warn">' + L2.warn + ' (' + n1(b.sigVM) + ' MPa > Re ' + q.Re + ' MPa)</div>';
    else if (b.sigVM > 0.8 * q.Re) h += '<div class="warn">' + L2.near.replace('{p}', Math.round(b.sigVM / q.Re * 100)) + '</div>';   /* v5.6: avviso già dall'80 % (Chiara: 352 MPa su Re 355 senza avviso) */
    if (dT + 20 > M0.Tmax) h += '<div class="warn">' + L2.hot.replace('{T}', M0.Tmax) + '</div>';   /* v5.7: sulla temperatura FINALE 20 + ΔT (Franco: 258 °C senza avviso) */
    h += '<div class="note">' + L2.dT + ' <b>' + Math.round(dT) + ' °C</b> ' + L2.dTto.replace('{T}', Math.round(dT) + 20) + ' (' + L2.alpha.replace('{a}', num(alpha * 1e6, 1)) + ').</div>';
    /* v5.6: per boccole e riscaldi forti, l'alternativa del freddo con il ΔT sull'albero (α dell'albero).
       v5.7: si dice SE basta: ghiaccio secco −79 °C ≈ 99 K, azoto liquido −196 °C ≈ 216 K; soglie 90 e 180 K con margine perché a freddo α cala (Franco, Tom, Elena) */
    var aS = (MAT[press.ms] || MAT.steel).a, dTs = (imax / 1000 + 0.001 * D) / (aS * D);
    if (q.di > 0 || dT > 150) h += '<div class="note">' + L2.cool.replace('{T}', Math.round(dTs)) + ' ' + (dTs <= 90 ? L2.coolIce : (dTs <= 180 ? L2.coolN2 : L2.coolNo)) + '</div>';
    if (q.Rzh + q.Rza > 0 && a.dEff <= 0) h += '<div class="warn">' + L2.flat + '</div>';
    if (M0.brittle) h += '<div class="warn">' + L2.brittle + '</div>';
    h += '<div class="note">' + L2.note + '</div>';
    return h + '</div></details>';
  }
  /* ── COLLAUDO DELL'ACCOPPIAMENTO: misure reali di foro e albero → dentro/fuori per ciascuno e gioco/interferenza effettivi ── */
  var insp = { mh: '', ms: '', open: false };
  var numSel = null, gen = '';   /* v5.1: quota numerica attiva («±0,05», «+0,02/−0,01», «ISO 2768-m» scritta) · tolleranze generali del disegno (f/m/c/v) per le quote senza classe */
  var lastD = null;   /* v4.9: Ø dell'ultimo render: se cambia, misura e collaudo si azzerano (erano del pezzo precedente → falsi FUORI) */
  function inspectBlock(H, S, D) {
    var L = lang === 'it' ? { title: 'Collaudo: misure reali di foro e albero', mh: 'Foro misurato', ms: 'Albero misurato', gap: 'gioco effettivo', itf: 'interferenza effettiva', teo: 'teorico', okH: 'foro DENTRO', koH: 'foro FUORI', okS: 'albero DENTRO', koS: 'albero FUORI', both: 'Coppia conforme: entrambi i pezzi in tolleranza', bad: 'Coppia NON conforme', over: 'oltre il max', under: 'sotto il min', hint: 'Scrivi le due misure lette al collaudo (mm).' }
                          : { title: 'Inspection: measured hole and shaft', mh: 'Measured hole', ms: 'Measured shaft', gap: 'actual clearance', itf: 'actual interference', teo: 'theoretical', okH: 'hole IN', koH: 'hole OUT', okS: 'shaft IN', koS: 'shaft OUT', both: 'Pair conforms: both parts within tolerance', bad: 'Pair does NOT conform', over: 'above max', under: 'below min', hint: 'Enter the two readings from inspection (mm).' };
    var h = '<details class="tol-acc tol-insp" id="tol-insp-det"' + (insp.open ? ' open' : '') + '><summary><span>' + L.title + '</span><span class="chev"></span></summary><div class="body">';
    h += '<div class="grid"><div><div class="tol-lbl">' + L.mh + ' <span>mm</span></div><div class="tol-inp"><input type="text" inputmode="decimal" data-insp="mh" value="' + esc(insp.mh) + '" placeholder="' + esc(num(H.max, 3)) + '"></div></div>' +
         '<div><div class="tol-lbl">' + L.ms + ' <span>mm</span></div><div class="tol-inp"><input type="text" inputmode="decimal" data-insp="ms" value="' + esc(insp.ms) + '" placeholder="' + esc(num(S.min, 3)) + '"></div></div></div>';
    var qh = measParse(insp.mh, D), qs = measParse(insp.ms, D), mh = qh.v, ms = qs.v;   /* v4.8: lettura rigorosa («25,,035» non è più 25) */
    var okH = mh > 0 ? checkMeasure(H, mh) : null, okS = ms > 0 ? checkMeasure(S, ms) : null;
    var bad = (qh.bad ? '<div class="warn">' + esc(L.mh) + ': ' + esc(qh.msg) + '</div>' : '') + (qs.bad ? '<div class="warn">' + esc(L.ms) + ': ' + esc(qs.msg) + '</div>' : '');
    if (bad) return h + bad + '</div></details>';
    if (!okH && !okS) return h + '<div class="tol-hint">' + L.hint + '</div></div></details>';
    h += '<div class="res">';
    function cell(lbl2, c, isH) { if (!c) return ''; var txt = c.ok ? (umAbs(c.toMax) + ' µm ' + (lang === 'it' ? 'dal max' : 'from max') + ' · ' + umAbs(c.toMin) + ' µm ' + (lang === 'it' ? 'dal min' : 'from min')) : (umAbs(c.toMax < 0 ? -c.toMax : -c.toMin) + ' µm ' + (c.toMax < 0 ? L.over : L.under));
      txt += '<br>' + devPctTxt(c); var res0 = isH ? qh.res : qs.res; if (!(repU() > 0) && limitNear(c, res0)) txt += '<br><b>' + tu('mLim') + '</b>: ' + limHint(res0);   /* v5.6: stessa regola della misura singola (Chiara) */
      /* v5.9: una misura AL LIMITE (o NON DECIDIBILE con U) non porta più il «DENTRO» grande e verde: come nella misura singola dice solo AL LIMITE (5 tecnici su 8, terzo giro) */
      var zc = zoneOf(c, repU(), isH ? qh.res : qs.res), head = zc === 'ok' ? (isH ? L.okH : L.okS) : (zc === 'ko' ? (isH ? L.koH : L.koS) : (isH ? t('hole') : t('shaft')).toLowerCase() + ' ' + zoneTxt(zc, true));
      if (zc === 'ko') { var fxc = fixHint(c); if (fxc) txt += '<br>' + esc(fxc); }   /* v6.1: cosa si può fare del pezzo fuori */
      return '<div class="tol-tile"><span class="s">' + lbl2 + '</span><span class="v ' + (zc === 'ok' || zc === 'ko' ? zc : 'unc') + '">' + head + '</span><span class="d">' + txt + '</span></div>'; }
    h += cell(L.mh + ' ' + (mh > 0 ? qh.txt : ''), okH, true) + cell(L.ms + ' ' + (ms > 0 ? qs.txt : ''), okS, false);
    if (okH && okS) {
      var g = Math.round((mh - ms) * 10000) / 10, f = fit(D, H, S);
      var teo = f.type === 'clearance' ? (umAbs(f.clrMin) + '…' + umAbs(f.clrMax) + ' µm ' + (lang === 'it' ? 'gioco' : 'clearance')) : (f.type === 'interference' ? (umAbs(f.intMin) + '…' + umAbs(f.intMax) + ' µm ' + (lang === 'it' ? 'interf.' : 'interf.')) : ((lang === 'it' ? 'gioco fino a ' : 'clearance up to ') + umAbs(f.clrMax) + ' · ' + (lang === 'it' ? 'interf. fino a ' : 'interf. up to ') + umAbs(f.intMax) + ' µm'));
      h += '<div class="tol-tile"><span class="s">' + (g >= 0 ? L.gap : L.itf) + '</span><span class="v ' + (g >= 0 ? 'tol-c-green' : 'tol-c-red') + '">' + umAbs(Math.abs(g)) + ' µm</span><span class="d">' + L.teo + ': ' + teo + '</span></div>';
    }
    h += '</div>';
    /* v5.6: foro e albero scritti al contrario → lo diciamo (Sofia) */
    var swp = okH && okS && !(okH.ok && okS.ok) && checkMeasure(H, ms).ok && checkMeasure(S, mh).ok;
    /* v5.7: stessa regola del rapporto (U, AL LIMITE): prima «Coppia conforme» a schermo e «AL LIMITE» nel rapporto (Laura) */
    var zH = okH && zoneOf(okH, repU(), qh.res), zS = okS && zoneOf(okS, repU(), qs.res);
    /* v6.4: il verdetto segue gli esiti dei due riquadri (prima un albero appena sotto il min letto al decimo era «FUORI» qui e AL LIMITE nella misura singola) */
    if (okH && okS && zH !== 'ko' && zS !== 'ko' && (zH !== 'ok' || zS !== 'ok')) h += '<div class="verdict unc">' + (lang === 'it' ? 'Coppia da rimisurare: ' : 'Pair to re-measure: ') + [zH !== 'ok' ? t('hole') + ' ' + zoneTxt(zH, true) : '', zS !== 'ok' ? t('shaft') + ' ' + zoneTxt(zS, true) : ''].filter(Boolean).join(', ') + '</div>';
    else if (okH && okS) h += '<div class="verdict ' + (zH === 'ok' && zS === 'ok' ? 'ok' : 'ko') + '">' + (zH === 'ok' && zS === 'ok' ? L.both : L.bad + ' — ' + (zH === 'ko' ? L.koH : '') + (zH === 'ko' && zS === 'ko' ? ', ' : '') + (zS === 'ko' ? L.koS : '') + (swp ? ' · ' + lt('swap') : '')) + '</div>';
    return h + '</div></details>';
  }
  function fitBlock(f) {
    var col = f.type === 'clearance' ? 'tol-c-green' : (f.type === 'interference' ? 'tol-c-red' : 'tol-c-amber');
    var h = '<div class="tol-res-h tol-fit"><b class="' + col + '">' + f.hole.letter + f.hole.grade + '/' + f.shaft.letter + f.shaft.grade + ' — ' + t(f.type) + '</b><small>' + (f.type === 'transition' ? t('fitTr') : t('fitL')) + '</small>' + fitImg(f.type) + '</div><div class="tol-tiles">';
    if (f.type === 'clearance') { h += tile('G<sub>max</sub>', umAbs(f.clrMax), 'µm', t('gmax'), col) + tile('G<sub>min</sub>', umAbs(f.clrMin), 'µm', t('gmin'), col); }
    else if (f.type === 'interference') { h += tile('I<sub>max</sub>', umAbs(f.intMax), 'µm', t('imax'), col) + tile('I<sub>min</sub>', umAbs(f.intMin), 'µm', t('imin'), col); }
    else { h += tile('G<sub>max</sub>', umAbs(f.clrMax), 'µm', t('gmax'), 'tol-c-green') + tile('I<sub>max</sub>', umAbs(f.intMax), 'µm', t('imax'), 'tol-c-red'); }
    return h + '</div>';
  }

  /* ── GLOSSARIO (v4.5): scheda in fondo; il campo «Spiegami una classe» usa explain() col Ø corrente ── */
  function buildGloss() {
    var box = $('tol-gloss-body'); if (!box) return;
    var en = lang === 'en', h = '';
    h += '<h4>' + (en ? 'Position letters — hole (capital) / shaft (lower case)' : 'Lettere di posizione — foro (maiuscola) / albero (minuscola)') + '</h4><table><tr><th>' + (en ? 'Letter' : 'Lettera') + '</th><th>' + (en ? 'Where the tolerance sits' : 'Dove sta la tolleranza') + '</th><th>' + (en ? 'Typical use' : 'Uso tipico') + '</th></tr>';
    GLOSS.letters.forEach(function (g) {
      var tag = g[1] === 'base' ? '<span class="tag base">' + (en ? 'basis' : 'base') + '</span>' : g[1] === 'trn' ? '<span class="tag trn">' + (en ? 'transition' : 'incerto') + '</span>' : '';
      if (tag && (en ? g[3] : g[2]).toLowerCase().indexOf(en ? (g[1] === 'base' ? 'basi' : 'transition') : (g[1] === 'base' ? 'base' : 'incerto')) >= 0) tag = '';   /* v5.7: niente «Incerto incerto», «base base» */
      var col = g[1] === 'clr' ? 'tol-c-green' : g[1] === 'itf' ? 'tol-c-red' : g[1] === 'trn' ? 'tol-c-amber' : 'tol-c-blue';
      h += '<tr><td class="k"><span class="h">' + g[0].toUpperCase() + '</span> / <span class="s">' + g[0] + '</span></td><td><b class="' + col + '">' + (en ? g[3] : g[2]) + '</b>' + (tag ? ' ' + tag : '') + '</td><td>' + esc(en ? g[5] : g[4]) + '</td></tr>';
    });
    h += '</table><div class="tol-hint" style="margin-top:6px">' + (en ? 'Hole and shaft mirror each other: g (shaft, below nominal) and G (hole, above nominal) both give clearance with the basic member; p and P both give interference.' : 'Foro e albero sono speculari: g (albero, sotto il nominale) e G (foro, sopra il nominale) danno entrambi gioco col pezzo base; p e P danno entrambi interferenza.') + '</div>';
    h += '<h4>' + (en ? 'IT grades — how wide the tolerance is' : 'Gradi IT — quanto è larga la tolleranza') + '</h4><table><tr><th>IT</th><th>' + (en ? 'Meaning' : 'Significato') + '</th><th>' + (en ? 'Typical machining' : 'Lavorazione tipica') + '</th></tr>';
    GLOSS.grades.forEach(function (g) { h += '<tr><td class="k">IT' + g[0] + (g[1] > g[0] ? '…IT' + g[1] : '') + '</td><td>' + (en ? g[3] : g[2]) + '</td><td>' + esc(en ? g[5] : g[4]) + '</td></tr>'; });
    h += '</table><div class="tol-hint" style="margin-top:6px">' + (en ? 'The width in µm of each grade depends on the size: see the IT table below. Example at Ø25: IT6 = 13, IT7 = 21, IT8 = 33, IT11 = 130 µm.' : 'L\'ampiezza in µm di ogni grado dipende dalla dimensione: vedi la tabella IT qui sotto. Esempio a Ø25: IT6 = 13, IT7 = 21, IT8 = 33, IT11 = 130 µm.') + '</div>';
    h += '<h4>' + (en ? 'Words' : 'Parole') + '</h4><dl>';
    GLOSS.terms[lang].forEach(function (tm) { h += '<dt>' + esc(tm[0]) + '</dt><dd>' + esc(tm[1]) + '</dd>'; });
    box.innerHTML = h + '</dl>';
    renderGlossAns();
  }
  var GLOSS_SYN = { it: { boccola: 'interferenza', bussola: 'interferenza', calettamento: 'interferenza', pressa: 'interferenza', caldo: 'interferenza', forzato: 'interferenza', scorrevole: 'gioco', micron: 'µm', millesimo: 'µm', transizione: 'incerto', incertezza: 'incertezza u', limite: 'al limite', decimali: 'risoluzione', calibro: 'risoluzione', micrometro: 'risoluzione', percentuale: 'si possono ancora', togliere: 'si possono ancora', perno: 'accoppiamento', cuscinetto: 'sede di cuscinetto', linguetta: 'linguetta', centraggio: 'incerto', mozzo: 'interferenza', tampone: 'tampone', fondamentale: 'scostamento fondamentale', classe: 'classe di tolleranza', normalizzato: 'grado it', 'massimo materiale': 'massimo materiale', 'foro base': 'foro base', generali: 'tolleranze generali', '2768': 'tolleranze generali', cartiglio: 'tolleranze generali', lineare: 'tolleranze generali', lineari: 'tolleranze generali', rugosita: 'rugosita rz', rz: 'rugosita rz', ra: 'rugosita rz', ovalita: 'ovalita e conicita', ovalizzazione: 'ovalita e conicita', conicita: 'ovalita e conicita', azoto: 'interferenza', ghiaccio: 'interferenza', scaldare: 'interferenza', bronzina: 'interferenza', cuscinetti: 'sede di cuscinetto', usura: 'si possono ancora', asportare: 'si possono ancora', rettifica: 'grado it', rettificare: 'grado it' },
                    en: { bush: 'interference', bushing: 'interference', shrink: 'interference', press: 'interference', sliding: 'clearance', micron: 'µm', uncertainty: 'uncertainty u', borderline: 'borderline', decimals: 'resolution', caliper: 'resolution', micrometer: 'resolution', percent: 'stock left', stock: 'stock left', hub: 'interference', bearing: 'bearing seat', key: 'keyway', spigot: 'transition', plug: 'plug gauge', pin: 'fit', fundamental: 'fundamental deviation', 'maximum material': 'maximum material', general: 'general tolerances', '2768': 'general tolerances', roughness: 'roughness rz', rz: 'roughness rz', ra: 'roughness rz', ovality: 'out-of-roundness', roundness: 'out-of-roundness', taper: 'out-of-roundness', nitrogen: 'interference', wear: 'stock left', 'basic size': 'nominal size', 'limit of size': 'tolerance', 'limits of size': 'tolerance', 'transition fit': 'transition', 'clearance fit': 'clearance', 'interference fit': 'interference', grinding: 'it grade' } };
  function glossNorm(x) { return String(x).toLowerCase().replace(/[àá]/g, 'a').replace(/[èé]/g, 'e').replace(/[ìí]/g, 'i').replace(/[òó]/g, 'o').replace(/[ùú]/g, 'u').replace(/\s+/g, ' ').trim(); }
  /* v6.0: la ricerca per parola intera (prima «ISO» trovava «Risoluzione», perché «iso» sta dentro «riSOluzione»), senza le parole delle domande («cos'è la tolleranza»),
     sinonimi a parola (prima «rz» scattava dentro «terzo») e, se la frase intera non trova niente, ogni parola da sola (Claudio, Nadia, Diego, Matteo) */
  var GLOSS_STOP = { it: 'cos cosa cose e è la il lo le gli un una uno di del della delle dello dei degli dell nel nella come che chi quanto quando sono significa vuol dire serve perche differenza tra fra per si', en: 'what whats is are the a an of in on how does do mean means meaning difference between and to for' };
  function glossNorm2(x) { return glossNorm(x).replace(/['’`"?!.,;:()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function glossRe(q) { return new RegExp('(^|[^a-z0-9µ])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); }
  function glossFind(v) {
    var stop = {}; (GLOSS_STOP[lang] || '').split(' ').forEach(function (w) { stop[glossNorm(w)] = 1; });
    var words = glossNorm2(v).split(' ').filter(function (w) { return w && !stop[w]; });
    if (!words.length || words.join('').length < 2) return [];
    var syn = GLOSS_SYN[lang] || {}, T0 = GLOSS.terms[lang];
    function mapSyn(q) { var out = q;
      Object.keys(syn).forEach(function (k) { var hit = k.indexOf(' ') >= 0 ? q.indexOf(k) >= 0 : q.split(' ').some(function (w) { return w === k || (k.length >= 5 && w.indexOf(k) === 0); }); if (hit) out = syn[k]; });
      return out; }
    function search(q) { var re = glossRe(q), byName = T0.filter(function (tm) { return re.test(glossNorm(tm[0])); });
      return (byName.length ? byName : T0.filter(function (tm) { return re.test(glossNorm(tm[1])); })).slice(0, 3); }
    var res = search(mapSyn(words.join(' ')));
    if (!res.length && words.length > 1) for (var i = 0; i < words.length && !res.length; i++) if (words[i].length >= 3) res = search(mapSyn(words[i]));
    return res;
  }
  function renderGlossAns() {
    var q = $('tol-gloss-q'), a = $('tol-gloss-ans'); if (!q || !a) return;
    var v = q.value.trim(); if (!v) { a.innerHTML = ''; return; }
    var st = getState(), r = explain(v, st.D);
    /* v5.6: una parola («gioco», «scostamento», «boccola», «micron») cerca nelle Parole (prima rispondeva solo «Scrivi una classe come H7») */
    if (!r.ok) {
      /* v6.0: «IT5» spiegato col suo grado e, se c'è il Ø, con la tolleranza in µm (Matteo); una lettera sola («js», «m») con la sua riga */
      var mi = /^IT\s?(\d{1,2})$/i.exec(v), en = lang === 'en';
      /* v6.4: «IT01» e «IT0» hanno i loro valori (prima «IT01» dava IT1: +'01' = 1) */
      if (mi && /^0/.test(mi[1]) && (mi[1] === '0' || mi[1] === '01')) { var g0 = mi[1] === '01' ? -1 : 0, m0 = -1;
        if (st.D > 0 && st.D <= 500) for (m0 = 0; m0 < R_MAIN.length && st.D > R_MAIN[m0]; m0++);
        a.innerHTML = '<dl><dt>IT' + mi[1] + '</dt><dd>' + (m0 >= 0 ? (en ? 'At Ø' : 'A Ø') + fmtD(st.D) + (en ? ': total tolerance ' : ': tolleranza totale ') + umAbs(itVal(m0, g0)) + ' µm. ' : '') + esc(en ? 'Finest grades of ISO 286-1, for gauge blocks and reference standards. The app\'s classes go from IT1 to IT18.' : 'I gradi più fini di ISO 286-1, per blocchetti di riscontro e campioni. Le classi dell\'app vanno da IT1 a IT18.') + '</dd></dl>'; return; }
      if (mi && !/^0/.test(mi[1]) && +mi[1] >= 1 && +mi[1] <= 18) { var gg = glossGrade(+mi[1]), w = (st.D > 0 && st.D <= 500) ? limits('hole', 'H', +mi[1], st.D) : null;
        a.innerHTML = '<dl><dt>IT' + mi[1] + ' · ' + esc(gg[en ? 3 : 2]) + '</dt><dd>' + (w && w.ok ? (en ? 'At Ø' : 'A Ø') + fmtD(st.D) + (en ? ': total tolerance ' : ': tolleranza totale ') + umAbs(w.it) + ' µm. ' : '') + (en ? 'Typical use: ' : 'Uso tipico: ') + esc(gg[en ? 5 : 4]) + '</dd></dl>'; return; }
      /* v6.2 «Grado inverso»: una tolleranza in µm (o mm, anche ±) → il grado IT che ci sta dentro, al Ø corrente (lo ha Xometry, noi no) */
      var mu = /^\s*(±)?\s*([0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)\s*(µm|μm|um|micron|mm)?\s*$/i.exec(v);
      if (mu && !(!mu[1] && !mu[3] && mu[2] === '2768')) {   /* «2768» da solo è la norma delle tolleranze generali, non 2768 µm */
        var uTxt = (mu[3] || '').toLowerCase(), val = parseFloat(mu[2].replace(',', '.')), tot = (uTxt === 'mm' ? val * 1000 : val) * (mu[1] ? 2 : 1), box = '<span class="bad">';
        if (!mu[3] && val < 1) { a.innerHTML = box + esc(en ? 'Add the unit: «20 µm» or «0.02 mm».' : 'Scrivi l\'unità: «20 µm» oppure «0,02 mm».') + '</span>'; return; }
        if (!(st.D > 0 && st.D <= 500)) { a.innerHTML = box + esc(en ? 'The IT grade depends on the diameter: write the Ø first (at the top, 0 to 500 mm).' : 'Il grado IT dipende dal diametro: scrivi prima il Ø (in alto, da 0 a 500 mm).') + '</span>'; return; }
        var its = []; for (var gi = 1; gi <= 18; gi++) its[gi] = limits('hole', 'H', gi, st.D).it;
        var dtT = (mu[1] ? '±' + mu[2] + (uTxt === 'mm' ? ' mm' : ' µm') + ' = ' + (en ? 'total ' : 'totale ') : '') + umAbs(Math.round(tot * 10) / 10) + ' µm' + (en ? ' at Ø' : ' a Ø') + fmtD(st.D), ddT;
        if (tot < its[1] - 1e-9) ddT = en ? 'Tighter than IT1 (' + umAbs(its[1]) + ' µm at this Ø): only IT0 and IT01 are narrower (gauge blocks, reference standards; not covered by the app).' : 'Più stretta di IT1 (' + umAbs(its[1]) + ' µm a questo Ø): più stretti ci sono solo IT0 e IT01 (blocchetti di riscontro, campioni; l\'app non li copre).';
        else {
          var fitG = 1; for (var gj = 1; gj <= 18; gj++) if (its[gj] <= tot + 1e-9) fitG = gj;
          var gr = glossGrade(fitG), nx = fitG < 18 ? fitG + 1 : 0;
          ddT = (Math.abs(its[fitG] - tot) < 0.05 ? (en ? 'It is exactly IT' + fitG : 'È esattamente IT' + fitG) : (en ? 'IT' + fitG + ' fits inside it' : 'Ci sta dentro IT' + fitG)) + ' (' + umAbs(its[fitG]) + ' µm). '
               + (nx ? (en ? 'IT' + nx + ' (' + umAbs(its[nx]) + ' µm) would already be ' + umAbs(Math.round((its[nx] - tot) * 10) / 10) + ' µm too wide. ' : 'IT' + nx + ' (' + umAbs(its[nx]) + ' µm) sarebbe già largo di ' + umAbs(Math.round((its[nx] - tot) * 10) / 10) + ' µm. ') : '')
               + (gr ? (en ? 'IT' + fitG + ': ' + gr[3].toLowerCase() + ' (' + gr[5] + ').' : 'IT' + fitG + ': ' + gr[2].toLowerCase() + ' (' + gr[4] + ').') : '');
        }
        a.innerHTML = '<dl><dt>' + esc(dtT) + '</dt><dd>' + esc(ddT) + '</dd></dl>'; return;
      }
      var gl = /^[A-Za-z]{1,2}$/.test(v) ? glossLetter(v) : null;
      if (gl) { a.innerHTML = '<dl><dt>' + esc(v) + ' · ' + esc(gl[en ? 3 : 2]) + '</dt><dd>' + (en ? 'Typical use: ' : 'Uso tipico: ') + esc(gl[en ? 5 : 4]) + (v === v.toUpperCase() ? (en ? ' (described for the shaft; for the hole it mirrors)' : ' (descritta per l\'albero; per il foro è speculare)') : '') + '</dd></dl>'; return; }
      var wv = /^(iso\s*)?2768(-1)?$/i.test(v) ? (en ? 'general tolerances' : 'tolleranze generali') : v;
      if (!/\d/.test(wv)) { var hits = glossFind(wv);
        if (hits.length) { a.innerHTML = '<dl>' + hits.map(function (tm) { return '<dt>' + esc(tm[0]) + '</dt><dd>' + esc(tm[1]) + '</dd>'; }).join('') + '</dl>'; return; }
        /* v6.0: una parola non trovata non è «scrivi una classe» (Claudio: «cos'è la tolleranza», «alesatura»…): lo si dice */
        a.innerHTML = '<span class="bad">' + esc(en ? 'Word not found. Try another word (clearance, press fit, deviation, Cpk…), a class (H7, g6) or a dimension (40 ±0.05).' : 'Parola non trovata. Prova un\'altra parola (gioco, forzato, scostamento, Cpk…), una classe (H7, g6) o una quota (40 ±0,05).') + '</span>'; return; }
    }
    a.innerHTML = r.ok ? r.html : '<span class="bad">' + esc(r.err) + '</span>';
  }
  function openGloss(cls) {
    var det = $('tol-acc-gloss'); if (!det) return;
    if (cls) $('tol-gloss-q').value = cls;
    det.open = true; renderGlossAns();
    try { det.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {}
  }
  function glossBtnLabel() {
    var st = getState(), cur = tab === 'fit' ? (st.hole || st.shaft) : st[side], c = tab !== 'fit' ? (sideName(st) || 'H7') : (cur ? cur.letter + cur.grade : 'H7');
    var full = (lang === 'en' ? 'What is ' : 'Cos\'è ') + c + '?', gb = $('tol-sum-gloss');
    if (gb) { gb.setAttribute('aria-label', full); gb.title = full; }
    /* v4.8: sul telefono stretto «H7 ?» basta, così i quattro tasti della barra stanno su una riga (la barra copriva un terzo dello schermo) */
    try { if (window.matchMedia && window.matchMedia('(max-width: 419px)').matches) return c + ' ?'; } catch (e) {}
    return full;
  }

  /* ── TROVA ACCOPPIAMENTO (v4.1): interfaccia sopra findFits(). Si ricalcola solo quando la scheda è aperta. ── */
  function noIT4(r) { return r.hg > 4 && r.sg > 4; }
  function okIT(D) { return function (r) { return D <= 50 || noIT4(r); }; }   /* v6.0: i gradi 4 sono realistici fino a Ø50 (orologeria, stampi: H4/g4 a Ø2, Matteo); oltre no (Tom, Ø250) */
  var finder = { type: 'clearance', basis: 'hole', sort: 'fine', a: '', b: '', all: false }, FIND_SHOW = 30;
  var FL = { it: { lbl: { clearance: ['gioco minimo', 'gioco massimo'], transition: ['interferenza massima', 'gioco massimo'], interference: ['interferenza minima', 'interferenza massima'] },
                   basis: { hole: 'foro base H', shaft: 'albero base h', all: 'tutte le coppie' }, seg: { clearance: 'gioco', transition: 'incerto', interference: 'forzato' },
                   hint: 'Coppie della tabella (fori A9…S8, alberi a9…u6, più H4, h4, js4, k4, g4, d7, d8) che a questo Ø rispettano i limiti scritti in µm (0,020 mm = 20 µm); campo vuoto = nessun vincolo. Ordine a scelta: dalla più fine, dalla più economica da lavorare (gradi IT più larghi) o prima le App. A (coppie consigliate da ISO 286-1). La scelta finale dipende dall\'uso.',
                   sort: { fine: 'dalla più fine', coarse: 'dalla più economica', appA: 'prima le App. A' }, badN: 'Scrivi solo numeri in µm (es. 20).', swap: 'Il primo valore è più grande del secondo: scambiali.', mmHint: 'Sembrano millimetri: qui i valori vanno in µm (0,02 mm = 20 µm).',
                   none: 'Nessuna coppia della tabella rientra in questi limiti a questo Ø: allarga il campo o cambia sistema.', narrow: 'Tra i due limiti ci sono {w} µm, ma a questo Ø la coppia più fine ({p}) varia già di {s} µm: allarga il campo ad almeno {s} µm.', n: 'coppie trovate', one: 'coppia trovata', nearest: 'Le più vicine ai limiti scritti:', off: 'fuori di', more: 'Mostra tutte le', less: 'Mostra solo le prime', appA: 'App. A', noD: 'Scrivi prima il Ø in alto.' },
             en: { lbl: { clearance: ['minimum clearance', 'maximum clearance'], transition: ['maximum interference', 'maximum clearance'], interference: ['minimum interference', 'maximum interference'] },
                   basis: { hole: 'hole basis H', shaft: 'shaft basis h', all: 'all pairs' }, seg: { clearance: 'clearance', transition: 'transition', interference: 'interference' },
                   hint: 'Pairs from the chart (holes A9…S8, shafts a9…u6, plus H4, h4, js4, k4, g4, d7, d8) that meet the limits entered in µm (0.020 mm = 20 µm) at this Ø; empty field = no constraint. Order of your choice: finest first, cheapest to machine first (wider IT grades) or App. A first (pairs recommended by ISO 286-1). The final choice depends on the application.',
                   sort: { fine: 'finest first', coarse: 'cheapest first', appA: 'App. A first' }, badN: 'Type numbers only, in µm (e.g. 20).', swap: 'The first value is larger than the second: swap them.', mmHint: 'These look like millimetres: values here are in µm (0.02 mm = 20 µm).',
                   none: 'No pair from the chart meets these limits at this Ø: widen the range or change the system.', narrow: 'The two limits are {w} µm apart, but at this Ø the finest pair ({p}) already varies by {s} µm: widen the range to at least {s} µm.', n: 'pairs found', one: 'pair found', nearest: 'Closest to the limits entered:', off: 'off by', more: 'Show all', less: 'Show only the first', appA: 'App. A', noD: 'Enter the Ø at the top first.' } };
  function fl(k) { return FL[lang][k]; }
  function findRangeTxt(r) {
    if (r.type === 'clearance') return tu('clr') + ' ' + umAbs(r.clrMin) + '…' + umAbs(r.clrMax) + ' µm';
    if (r.type === 'interference') return tu('itf') + ' ' + umAbs(r.intMin) + '…' + umAbs(r.intMax) + ' µm';
    return tu('clr') + ' ≤ ' + umAbs(r.clrMax) + ' · ' + tu('itf') + ' ≤ ' + umAbs(r.intMax) + ' µm';
  }
  function buildFinder() {
    var det = $('tol-find-det'), out = $('tol-find-out'); if (!det || !out) return;
    Array.prototype.forEach.call($('tol-find-type').children, function (b) { b.classList.toggle('on', b.getAttribute('data-ft') === finder.type); b.textContent = fl('seg')[b.getAttribute('data-ft')]; });
    var lb = fl('lbl')[finder.type]; $('tol-find-l1').textContent = lb[0]; $('tol-find-l2').textContent = lb[1];
    var sel = $('tol-find-basis'); Array.prototype.forEach.call(sel.options, function (o) { o.textContent = fl('basis')[o.value]; }); sel.value = finder.basis;
    var so = $('tol-find-sort'); if (so) { Array.prototype.forEach.call(so.options, function (o) { o.textContent = fl('sort')[o.value]; }); so.value = finder.sort; }
    if ($('tol-find-a').value !== finder.a) $('tol-find-a').value = finder.a; if ($('tol-find-b').value !== finder.b) $('tol-find-b').value = finder.b;
    $('tol-find-hint').textContent = fl('hint');
    if (!det.open) return;
    var st = getState(), dOk = st.D > 0 && st.D <= 500;
    if (!dOk) { $('tol-find-n').textContent = ''; out.innerHTML = '<div class="none">' + fl('noD') + '</div>'; return; }
    /* v4.8: i due valori devono essere numeri (prima «abc» veniva ignorato in silenzio), nell'ordine giusto e in µm */
    var na = numIn(finder.a), nb = numIn(finder.b), badA = na !== null && isNaN(na), badB = nb !== null && isNaN(nb);
    $('tol-find-a').parentNode.classList.toggle('tol-bad', badA); $('tol-find-b').parentNode.classList.toggle('tol-bad', badB);
    if (badA || badB) { $('tol-find-n').textContent = ''; out.innerHTML = '<div class="none">' + fl('badN') + '</div>'; return; }
    if (finder.type !== 'transition' && na !== null && nb !== null && na > nb) { $('tol-find-n').textContent = ''; out.innerHTML = '<div class="none">' + fl('swap') + '</div>'; return; }
    var mmLike = [na, nb].filter(function (x) { return x !== null && x > 0 && x < 1; }).length > 0;
    var res = findFits(st.D, { type: finder.type, min: finder.a, max: finder.b, basis: finder.basis });
    if (finder.sort === 'coarse') res = res.slice().reverse();
    else if (finder.sort === 'appA') res = res.filter(function (r) { return r.pref; }).concat(res.filter(function (r) { return !r.pref; }));
    var cur = (st.hole && st.shaft) ? st.hole.letter + st.hole.grade + '/' + st.shaft.letter + st.shaft.grade : '';
    var col = finder.type === 'clearance' ? 'tol-c-green' : (finder.type === 'interference' ? 'tol-c-red' : 'tol-c-amber');
    /* v4.9: le coppie più vicine ai limiti scritti (di quanto sforano), cliccabili come le altre. v6.0: anche quando i risultati sono meno di 3 (Ø20 gioco 10…40: solo H4/f6, e H7/g6 7…41 fuori di 4 µm non compariva; Nadia, Priya) */
    function nearHtml(excl, max) {
      var aa = parseFloat(String(finder.a).replace(',', '.')), bb = parseFloat(String(finder.b).replace(',', '.')), lo0 = isFinite(aa) ? aa : null, hi0 = isFinite(bb) ? bb : null;
      var all = findFits(st.D, { type: finder.type, basis: finder.basis }).filter(okIT(st.D));
      function dist(r) { var d = 0; if (finder.type === 'clearance') { if (lo0 !== null) d += Math.max(0, lo0 - r.clrMin); if (hi0 !== null) d += Math.max(0, r.clrMax - hi0); }
        else if (finder.type === 'interference') { if (lo0 !== null) d += Math.max(0, lo0 - r.intMin); if (hi0 !== null) d += Math.max(0, r.intMax - hi0); }
        else { if (lo0 !== null) d += Math.max(0, r.intMax - lo0); if (hi0 !== null) d += Math.max(0, r.clrMax - hi0); } return r1(d); }
      var near = all.filter(function (r) { return excl.indexOf(r.hole + '/' + r.shaft) < 0; }).map(function (r) { return { r: r, d: dist(r) }; }).sort(function (x, y) { return x.d - y.d || x.r.itSum - y.r.itSum; }).slice(0, max), hh = '';
      if (near.length) {
        hh += '<div class="n">' + fl('nearest') + '</div>';
        near.forEach(function (n) { var r = n.r, pair = r.hole + '/' + r.shaft; hh += '<button type="button" class="tol-findrow" data-fit="' + pair + '"><b>' + pair + '</b><i class="' + col + '">' + findRangeTxt(r) + '</i><span>' + fl('off') + ' ' + umAbs(n.d) + ' µm' + (r.pref ? '<em class="appa">' + fl('appA') + '</em>' : '') + '</span></button>'; });
      }
      return hh;
    }
    $('tol-find-n').textContent = res.length ? (res.length + ' ' + (res.length === 1 ? fl('one') : fl('n')) + ' · Ø' + fmtD(st.D)) : '';
    if (!res.length) {
      /* perché non c'è niente? se l'utente ha scritto due limiti più vicini della variazione della coppia più fine, glielo diciamo con i numeri */
      var msg = fl('none'), a = parseFloat(String(finder.a).replace(',', '.')), b = parseFloat(String(finder.b).replace(',', '.'));
      var wTr = finder.type === 'transition' ? a + b : b - a;   /* v6.0: «incerto» 3…6 = 3 µm di interferenza + 6 di gioco = 9 µm (Matteo) */
      if (isFinite(a) && isFinite(b) && (finder.type === 'transition' || b > a)) {
        var free = findFits(st.D, { type: finder.type, basis: finder.basis }).filter(okIT(st.D)), best = null;   /* v5.6: i gradi 4 solo se rispettano i limiti, mai come «più fine» o «più vicine» */
        free.forEach(function (r) { var sp = r1(r.gmax - r.gmin); if (!best || sp < best.sp) best = { sp: sp, pair: r.hole + '/' + r.shaft }; });
        if (best && best.sp > r1(wTr)) msg = fl('narrow').replace('{w}', umAbs(r1(wTr))).replace('{p}', best.pair).replace(/\{s\}/g, umAbs(best.sp));
      }
      var h0 = '<div class="none">' + (mmLike ? fl('mmHint') : msg) + '</div>';
      if (!mmLike && (isFinite(a) || isFinite(b))) h0 += nearHtml([], 3);
      out.innerHTML = h0; return;
    }
    var shown = finder.all ? res : res.slice(0, FIND_SHOW), h = '';
    shown.forEach(function (r) { var pair = r.hole + '/' + r.shaft; h += '<button type="button" class="tol-findrow' + (pair === cur ? ' on' : '') + '" data-fit="' + pair + '"><b>' + pair + '</b><i class="' + col + '">' + findRangeTxt(r) + '</i><span>IT' + r.hg + '+IT' + r.sg + (r.pref ? '<em class="appa">' + fl('appA') + '</em>' : '') + '</span></button>'; });
    if (res.length > FIND_SHOW) h += '<button type="button" class="tol-chip more" data-findmore="1">' + (finder.all ? fl('less') + ' ' + FIND_SHOW : fl('more') + ' ' + res.length) + '</button>';
    if (res.length < 3 && !mmLike && (isFinite(parseFloat(String(finder.a).replace(',', '.'))) || isFinite(parseFloat(String(finder.b).replace(',', '.'))))) h += nearHtml(res.map(function (r) { return r.hole + '/' + r.shaft; }), 3 - res.length + 1);
    out.innerHTML = h;
  }

  /* ── RAPPORTO DI CONTROLLO (v4.0): dati del pezzo + quota, limiti, misura, esito. Testo (WhatsApp), anteprima, stampa A4 solo del rapporto. ── */
  var rep = { azienda: '', pezzo: '', disegno: '', operatore: '', data: '', note: '', strumento: '', U: '', temp: '', cliente: '', ordine: '', lotto: '', qta: '', rev: '', taratura: '', open: false };
  var REP_KEEP = ['azienda', 'pezzo', 'disegno', 'operatore', 'note', 'strumento', 'U', 'cliente', 'ordine', 'lotto', 'qta', 'rev', 'taratura'];   /* v5.0: tutto salvato tranne data e temperatura */
  var RL = { it: { title: 'RAPPORTO DI CONTROLLO', pezzo: 'Pezzo', disegno: 'Disegno', op: 'Operatore', data: 'Data', note: 'Note', quota: 'Quota', lim: 'Limiti', mis: 'Misura', ctl: 'Controllo', esito: 'ESITO', ok: 'CONFORME', ko: 'NON CONFORME', fitq: 'Accoppiamento', gap: 'Gioco effettivo', itf: 'Interferenza effettiva', teo: 'teorico', pair: 'Coppia', sign: 'Firma operatore', sign2: 'Visto', needM: 'Scrivi prima la misura nel campo «misurato», poi tocca Rapporto.', needF: 'Scrivi prima le misure di foro e albero nel Collaudo, poi tocca Rapporto.', needQ: 'Prima imposta un Ø e una classe di tolleranza.', badM: 'La misura scritta non è valida: correggila (solo il numero in mm), poi tocca Rapporto.', strum: 'Strumento', U: 'Incertezza U estesa (k = 2)', temp: 'Temperatura (annotata)', cliente: 'Cliente', ordine: 'Ordine', gen: 'tolleranze generali ISO 2768-1', numq: 'quota con scostamenti numerici', lotto: 'Lotto / matricola', qta: 'Quantità', rev: 'rev.', cal: 'Taratura valida fino al', pcs: 'Pezzi', piece: 'Pezzo', pairs: 'Coppie', pair: 'Coppia', gapRange: 'Gioco (+) / interferenza (−) effettivo', stats: 'Statistica', lotOk: 'LOTTO CONFORME', lotKo: 'LOTTO NON CONFORME', lotUnc: 'LOTTO NON DECIDIBILE', limz: 'AL LIMITE — non decidibile con questa lettura: rimisurare con uno strumento più fine', no: 'n.', koL: 'non conformi', reMeas: 'da rimisurare', calExp: 'SCADUTA: la taratura vale fino al {d}, il controllo è del {c}', badU: 'L\'incertezza U non è valida: scrivila in µm, solo il numero (es. 2). Se la tua è 0,002 mm, scrivi 2 (oppure «0,002 mm»).', azienda: 'Azienda', uBadV: 'NON VALUTABILE: correggi l\'incertezza U (in µm)', calV: 'NON VALUTABILE: taratura dello strumento scaduta', dateBadC: 'Data non capita in «Data»: «{v}». Questa data del controllo non esiste o non si legge: correggila prima di firmare (es. {ex}).', dateV: 'NON VALUTABILE: correggi la data del controllo', dateBad: 'Data non capita in «{f}»: «{v}». Scrivila come 14/03/2027, 03/2027 o 2027-03: finché non si legge, la validità non viene controllata.', tFlip: 'a {t} °C, riportata a 20 °C (acciaio, ≈ {x} µm) la misura cambia esito: rimisura a 20 °C', uncT: 'NON DECIDIBILE (temperatura)', uBig: 'U = {U} µm è grande rispetto alla tolleranza ({T} µm): con 2U ≥ tolleranza nessun pezzo può risultare conforme. Serve un metodo di misura migliore.', tBad: 'Temperatura non valida: scrivi solo il numero in °C (es. 22).', tDil: 'Pezzo a {t} °C: un Ø{d} in acciaio è {s} di circa {x} µm rispetto a 20 °C (α = 11,5·10⁻⁶/K). I limiti valgono a 20 °C (ISO 1): misura a 20 °C o tienine conto.', tBig: 'più grande', tSmall: 'più piccolo', out: 'fuori', undec: 'non decidibili', badLot: 'Nel lotto c\'è una misura non valida (in rosso): correggila o toglila, poi tocca Rapporto.', min: 'min', max: 'max', mean: 'media', range: 'campo', nomdev: 'dal nominale', unc: 'NON DECIDIBILE (entro l\'incertezza)', local: 'da due misure locali', ruleL: 'Regola decisionale', rule0: 'senza U: la misura è confrontata con i limiti; se dista da un limite meno di mezza divisione dello strumento (dedotta dalle cifre scritte) l\'esito è AL LIMITE, non decidibile. Incertezza di misura non stimata: per ISO 14253-1 scrivere U', ruleU: 'ISO 14253-1 con U = {U} µm: conforme se dentro i limiti di almeno U, non conforme se fuori di almeno U, altrimenti non decidibile', foot: 'Limiti secondo ISO 286-1:2010 e ISO 286-2:2010, a 20 °C (ISO 1); il modulo è confrontato con tabelle di costruttori (Talide, Walter, EVO: 2930 caselle, 0 errori), non con il testo di ISO 286-2. Strumento di consultazione: per il collaudo fa fede la norma. ISO 2768-1 Tab. 1 trascritta da fonti esterne (solo quote lineari). Non copre il requisito d\'inviluppo Ⓔ e i pollici. App realizzata da NextCore AI Department per UTR Tiberti · utr-tiberti.github.io/tolleranze' },
             en: { title: 'INSPECTION REPORT', pezzo: 'Part', disegno: 'Drawing', op: 'Inspector', data: 'Date', note: 'Notes', quota: 'Dimension', lim: 'Limits', mis: 'Reading', ctl: 'Check', esito: 'RESULT', ok: 'PASS', ko: 'FAIL', fitq: 'Fit', gap: 'Actual clearance', itf: 'Actual interference', teo: 'theoretical', pair: 'Pair', sign: 'Inspector signature', sign2: 'Approved', needM: 'Type the reading into the «measured» field first, then tap Report.', needF: 'Enter the hole and shaft readings in Inspection first, then tap Report.', needQ: 'Set a Ø and a tolerance class first.', badM: 'The reading entered is not valid: correct it (only the number in mm), then tap Report.', strum: 'Instrument', U: 'Expanded uncertainty U (k = 2)', temp: 'Temperature (noted)', cliente: 'Customer', ordine: 'Order', gen: 'ISO 2768-1 general tolerances', numq: 'dimension with numeric deviations', lotto: 'Lot / serial no.', qta: 'Quantity', rev: 'rev.', cal: 'Calibration due', pcs: 'Parts', piece: 'Part', pairs: 'Pairs', pair: 'Pair', gapRange: 'Actual clearance (+) / interference (−)', stats: 'Statistics', lotOk: 'BATCH PASS', lotKo: 'BATCH FAIL', lotUnc: 'BATCH INCONCLUSIVE', limz: 'BORDERLINE — cannot be decided with this reading: re-measure with a finer instrument', no: 'No.', koL: 'fail', reMeas: 're-measure', calExp: 'EXPIRED: calibration valid until {d}, inspection dated {c}', badU: 'The uncertainty U is not valid: type it in µm, number only (e.g. 2). If yours is 0.002 mm, type 2 (or «0.002 mm»).', azienda: 'Company', uBadV: 'CANNOT BE ASSESSED: fix the uncertainty U (in µm)', calV: 'CANNOT BE ASSESSED: instrument calibration expired', dateBadC: 'Date not understood in «Date»: «{v}». This inspection date does not exist or cannot be read: correct it before signing (e.g. {ex}).', dateV: 'CANNOT BE ASSESSED: correct the inspection date', dateBad: 'Date not understood in «{f}»: «{v}». Write it as 14/03/2027, 03/2027 or 2027-03: until it can be read, validity is not checked.', tFlip: 'at {t} °C, brought back to 20 °C (steel, ≈ {x} µm) the reading changes result: re-measure at 20 °C', uncT: 'INCONCLUSIVE (temperature)', uBig: 'U = {U} µm is large compared with the tolerance ({T} µm): with 2U ≥ tolerance no part can be proven to conform. A better measuring method is needed.', tBad: 'Invalid temperature: type only the number in °C (e.g. 22).', tDil: 'Part at {t} °C: a steel Ø{d} is about {x} µm {s} than at 20 °C (α = 11.5·10⁻⁶/K). Limits apply at 20 °C (ISO 1): measure at 20 °C or allow for it.', tBig: 'larger', tSmall: 'smaller', out: 'out', undec: 'inconclusive', badLot: 'The batch contains an invalid reading (in red): correct or remove it, then tap Report.', min: 'min', max: 'max', mean: 'mean', range: 'range', nomdev: 'from nominal', unc: 'INCONCLUSIVE (within the uncertainty)', local: 'from two local readings', ruleL: 'Decision rule', rule0: 'no U: the reading is compared with the limits; if it is closer to a limit than half the instrument division (inferred from the digits typed) the result is BORDERLINE, not decidable. Measurement uncertainty not estimated: enter U for ISO 14253-1', ruleU: 'ISO 14253-1 with U = {U} µm: pass if inside the limits by at least U, fail if outside by at least U, otherwise inconclusive', foot: 'Limits per ISO 286-1:2010 and ISO 286-2:2010, at 20 °C (ISO 1); the module is compared with manufacturers\' tables (Talide, Walter, EVO: 2930 cells, 0 errors), not with the text of ISO 286-2. Reference tool: the standard prevails for inspection. ISO 2768-1 Table 1 transcribed from external sources (linear dimensions only). Does not cover the envelope requirement Ⓔ or inches. App built by NextCore AI Department for UTR Tiberti · utr-tiberti.github.io/tolleranze' } };
  function rl(k) { return RL[lang][k]; }
  function loadRep() { try { var r = JSON.parse(localStorage.getItem('tolIso.rep') || 'null'); if (r) REP_KEEP.forEach(function (k) { rep[k] = r[k] || ''; }); } catch (e) {} }
  function saveRep() { try { var o = {}; REP_KEEP.forEach(function (k) { o[k] = rep[k]; }); localStorage.setItem('tolIso.rep', JSON.stringify(o)); } catch (e) {} }
  function todayStr() { var d = new Date(), dd = ('0' + d.getDate()).slice(-2), mm = ('0' + (d.getMonth() + 1)).slice(-2), y = d.getFullYear(); return lang === 'en' ? (y + '-' + mm + '-' + dd) : (dd + '/' + mm + '/' + y); }   /* v4.9: IT gg/mm/aaaa, EN ISO 8601; la stampa usa la stessa data del campo */
  function fitTypeTxt(f) { return f.type === 'clearance' ? t('clearance') : (f.type === 'interference' ? t('interference') : t('transition')); }
  function fitTeoTxt(f) { return f.type === 'clearance' ? (umAbs(f.clrMin) + '…' + umAbs(f.clrMax) + ' µm ' + tu('clr')) : (f.type === 'interference' ? (umAbs(f.intMin) + '…' + umAbs(f.intMax) + ' µm ' + tu('itf')) : (tu('clr') + ' ≤ ' + umAbs(f.clrMax) + ' · ' + tu('itf') + ' ≤ ' + umAbs(f.intMax) + ' µm')); }
  /* v4.8 — REGOLA DECISIONALE. Senza incertezza U: confronto diretto della misura con i limiti (lo si dichiara nel rapporto).
     Con U (µm, scritta dall'operatore): ISO 14253-1 — conforme solo se la misura sta dentro di almeno U da entrambi i limiti,
     non conforme se è fuori di almeno U, altrimenti NON DECIDIBILE (la misura cade nella fascia d'incertezza attorno al limite). */
  /* v5.6: U si legge anche con l'unità («2 µm», «2 um», «0,002 mm» → 2 µm). Un valore sotto 0,1 µm senza unità è quasi certamente in mm
     («0,002»): NON lo si usa e lo si dice in rosso nel rapporto (prima diventava «U = 0,0 µm» e il pezzo usciva CONFORME) */
  function repUraw() {
    var s = String(rep.U || '').replace(/[\s\u00A0]+/g, ' ').trim(); if (!s) return { v: 0 };
    s = s.replace(/^[±]\s*/, '');   /* v6.0: «±0,4» come si scrive sul certificato (Matteo) */
    var isMm = /mm\s*$/i.test(s); s = s.replace(/\s*(\u00B5m|\u03BCm|um|micron|mm)\s*$/i, '');
    var n = numIn(s); if (n === null || isNaN(n) || !(n > 0)) return { v: 0, bad: true };
    if (isMm) n = Math.round(n * 1e6) / 1e3; else if (n < 0.1) return { v: 0, bad: true };
    return { v: n };
  }
  function repU() { return repUraw().v; }
  /* v5.6: taratura scaduta rispetto alla data del controllo (gg/mm/aaaa, gg.mm.aaaa, aaaa-mm-gg, mm/aaaa, aaaa-mm; il mese da solo vale fino all'ultimo giorno) */
  /* v5.9: anche gg/mm/aa, mm/aa, «marzo 2026», «14 marzo 2027», «March 2026» e il solo anno (per la taratura vale fino al 31/12); prima ignorati in silenzio (Rosa, Diego) */
  var MONTHS = { gen: 1, gennaio: 1, jan: 1, january: 1, feb: 2, febbraio: 2, february: 2, mar: 3, marzo: 3, march: 3, apr: 4, aprile: 4, april: 4, mag: 5, maggio: 5, may: 5, giu: 6, giugno: 6, jun: 6, june: 6, lug: 7, luglio: 7, jul: 7, july: 7, ago: 8, agosto: 8, aug: 8, august: 8, set: 9, sett: 9, settembre: 9, sep: 9, sept: 9, september: 9, ott: 10, ottobre: 10, oct: 10, october: 10, nov: 11, novembre: 11, november: 11, dic: 12, dicembre: 12, dec: 12, december: 12 };
  function yr(y) { return y.length === 2 ? 2000 + (+y) : +y; }
  /* v6.4: una data impossibile («32/13/2026», «31/02/2027») non diventa un'altra data: è «non capita» e dà l'avviso */
  function mkD(y, mo, d) { var r = new Date(y, mo, d); return (r.getFullYear() === y && r.getMonth() === mo && r.getDate() === d) ? r : null; }
  function dateOf(str, endOfMonth) {
    var s = String(str || '').trim(), m;
    if ((m = /^(\d{1,2})\s+([A-Za-z\u00C0-\u00FF]+)\.?\s+(?:del\s+|of\s+)?(\d{4}|\d{2})$/.exec(s)) && MONTHS[m[2].toLowerCase()]) return mkD(yr(m[3]), MONTHS[m[2].toLowerCase()] - 1, +m[1]);
    if ((m = /^([A-Za-z\u00C0-\u00FF]+)\.?\s+(?:del\s+|of\s+)?(\d{4}|\d{2})$/.exec(s)) && MONTHS[m[1].toLowerCase()]) { var mo = MONTHS[m[1].toLowerCase()], yy = yr(m[2]); return endOfMonth ? new Date(yy, mo, 0) : new Date(yy, mo - 1, 1); }
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2})$/.exec(s)) && +m[2] <= 12 && +m[1] <= 31) return mkD(2000 + (+m[3]), +m[2] - 1, +m[1]);
    if ((m = /^(\d{1,2})[\/.\-](\d{2})$/.exec(s)) && +m[1] >= 1 && +m[1] <= 12) return endOfMonth ? new Date(2000 + (+m[2]), +m[1], 0) : new Date(2000 + (+m[2]), +m[1] - 1, 1);
    if (endOfMonth && (m = /^(\d{4})$/.exec(s)) && +m[1] > 1990 && +m[1] < 2100) return new Date(+m[1], 11, 31);
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(s))) return mkD(+m[3], +m[2] - 1, +m[1]);
    if ((m = /^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/.exec(s))) return mkD(+m[1], +m[2] - 1, +m[3]);
    if ((m = /^(\d{1,2})[\/.\-](\d{4})$/.exec(s))) return endOfMonth ? new Date(+m[2], +m[1], 0) : new Date(+m[2], +m[1] - 1, 1);
    if ((m = /^(\d{4})[\/.\-](\d{1,2})$/.exec(s))) return endOfMonth ? new Date(+m[1], +m[2], 0) : new Date(+m[1], +m[2] - 1, 1);
    return null;
  }
  /* v5.9: temperatura annotata → {v: °C} | {bad: true} | {v: null} se vuota; spostamento in µm del Ø a quella temperatura rispetto a 20 °C (acciaio, α = 11,5·10⁻⁶/K,
     come l'avviso di dilatazione): sotto i 2 °C di scarto non conta */
  function repTemp() {
    var raw = String(rep.temp || '').trim(); if (!raw) return { v: null };
    var neg = /^[\-\u2212]/.test(raw), tc = numIn(raw.replace(/\s*°?\s*C\s*$/i, '').replace(/^[\-\u2212]\s*/, ''));
    if (tc !== null && !isNaN(tc) && neg) tc = -tc;
    return (tc === null || isNaN(tc) || tc < -40 || tc > 120) ? { bad: true } : { v: tc };
  }
  function repTShift(D) { var rt = repTemp(); if (rt.bad || rt.v === null || Math.abs(rt.v - 20) < 2 || !(D > 0)) return 0; return D * 11.5e-6 * (rt.v - 20) * 1000; }
  function calExpired() { var a = dateOf(rep.taratura, true), b = dateOf(rep.data || todayStr(), false); return !!(a && b && a < b); }
  /* v5.7: avvisi del rapporto — U scritta male, taratura scaduta, U troppo grande per la tolleranza (2U ≥ T: zona di conformità vuota),
     temperatura scritta male o lontana da 20 °C (dilatazione dell'acciaio, solo informativa: i limiti valgono a 20 °C, ISO 1) */
  function repWarns(Tum, D0) {
    var w = []; if (repUraw().bad) w.push(rl('badU'));
    if (calExpired()) w.push(rl('calExp').replace('{d}', rep.taratura).replace('{c}', rep.data || todayStr()));
    var U = repU(); if (U > 0 && Tum > 0 && 2 * U >= Tum - 1e-9) w.push(rl('uBig').replace('{U}', umAbs(U)).replace('{T}', umAbs(Math.round(Tum * 10) / 10)));
    if (String(rep.taratura || '').trim() && !dateOf(rep.taratura, true)) w.push(rl('dateBad').replace('{f}', rl('cal')).replace('{v}', rep.taratura));   /* v5.9 */
    if (String(rep.data || '').trim() && !dateOf(rep.data, false)) w.push(rl('dateBadC').replace('{v}', rep.data).replace('{ex}', todayStr()));   /* v6.6 (Elisa): la data del CONTROLLO ha il suo messaggio, non quello della scadenza della taratura */
    var rt0 = repTemp(); if (rt0.bad || rt0.v !== null) { var tc = rt0.v;
      if (rt0.bad) w.push(rl('tBad'));
      else if (Math.abs(tc - 20) >= 2 && D0 > 0) { var x = Math.round(D0 * 11.5e-6 * Math.abs(tc - 20) * 1e4) / 10; w.push(rl('tDil').replace('{t}', String(tc).replace('.', lang === 'en' ? '.' : ',')).replace('{d}', fmtD(D0)).replace('{x}', umAbs(x)).replace('{s}', tc > 20 ? rl('tBig') : rl('tSmall'))); } }
    return w;
  }
  function decide(c, U) {
    if (!(U > 0)) return c.ok ? 'ok' : 'ko';
    if (c.toMax >= U && c.toMin >= U) return 'ok';
    if (c.toMax <= -U || c.toMin <= -U) return 'ko';
    return 'unc';
  }
  /* v5.6 — UNA regola per schermata, lotto e rapporto: con U decide ISO 14253-1; senza U, se la lettura dista dal limite meno di mezza
     divisione dello strumento (dalle cifre scritte) è AL LIMITE = non decidibile con quello strumento (prima: «non si può decidere» e poi CONFORME) */
  function zoneRaw(c, U, res) { if (U > 0) return decide(c, U); if (res > 0 && limitNear(c, res)) return 'lim'; return c.ok ? 'ok' : 'ko'; }
  /* v5.9: nel RAPPORTO (tmp = true) con la temperatura annotata fuori da 20 °C ±2: se riportata a 20 °C la misura cambia esito (CONFORME ↔ FUORI, o entra/esce dalla zona
     AL LIMITE / NON DECIDIBILE) l'esito è NON DECIDIBILE e va rimisurata a 20 °C, invece del CONFORME stampato con un avviso (Nadia, Matteo, Diego) */
  var repTFlips = 0;
  function zoneOf(c, U, res, tmp) {
    var z = zoneRaw(c, U, res); if (!tmp) return z;
    var s = repTShift(c.D); if (!s) return z;
    var c2 = { ok: c.toMax + s >= -1e-6 && c.toMin - s >= -1e-6, toMax: c.toMax + s, toMin: c.toMin - s, D: c.D };
    if (zoneRaw(c2, U, res) === z) return z;
    repTFlips++; return 'unc';
  }
  function zCls(z) { return z === 'lim' ? 'unc' : z; }
  function partLines(o, m, txt, res) {
    /* righe di un pezzo misurato: quota, limiti, misura (con le cifre scritte), controllo, esito parziale */
    var c = checkMeasure(o, m), isH = o.kind === 'hole', half = isHalf(o), z = zoneOf(c, repU(), res, true);
    var ctl = c.ok ? (umAbs(c.toMax) + ' µm ' + tu('mFromMax') + ' · ' + umAbs(c.toMin) + ' µm ' + tu('mFromMin')) : (umAbs(c.toMax < 0 ? -c.toMax : -c.toMin) + ' µm ' + (c.toMax < 0 ? tu('mOver') : tu('mUnder')));
    return { ok: z === 'ok', zone: z, rows: [
      [rl('quota'), o.num ? ((o.dia ? 'Ø' : '') + fmtD(o.D) + ' ' + o.name + (o.src === '2768' ? ' (' + rl('gen') + ' · ' + t('range') + ' ' + rangeTxt(o.from, o.to) + ' mm)' : ' (' + rl('numq') + ')')) : ('Ø' + fmtD(o.D) + ' ' + o.letter + o.grade + ' (' + (isH ? t('hole') : t('shaft')) + ') · ' + t('range') + ' ' + rangeTxt(o.from, o.to) + ' mm · IT' + o.grade + ' = ' + umAbs(o.it) + ' µm')],
      [rl('lim'), 'max ' + mmQ(o.max, o) + ' · min ' + mmQ(o.min, o) + ' mm (' + (o.num ? (devMm(o.up) + ' / ' + devMm(o.lo) + ' mm') : ((isH ? 'ES' : 'es') + ' ' + um(o.up) + ' · ' + (isH ? 'EI' : 'ei') + ' ' + um(o.lo) + ' µm')) + ')'],
      [rl('mis'), (txt || num(m, 3)) + ' mm'],
      [rl('ctl'), devPctTxt(c) + ' · ' + ctl + (z === 'lim' ? ' · ' + tu('mLim') + ' (' + limHint(res) + ')' : '')] ] };
  }
  function zoneTxt(z, short) { return z === 'ok' ? rl('ok') : (z === 'ko' ? rl('ko') : (z === 'lim' ? (short ? tu('mLim') : rl('limz')) : (short ? tu('mUnc') : rl('unc')))); }
  /* «letta con risoluzione 0,01 mm: a 5 µm dal limite…» — sotto il millesimo la risoluzione si scrive in µm (prima «risoluzione 0 mm») */
  function umFine(v) { var x = String(parseFloat(v.toFixed(3))); return lang === 'it' ? x.replace('.', ',') : x; }   /* v6.0: «mezza divisione (0,1 µm)» a 4 decimali: la metà di 0,1 è 0,05 (Priya, Matteo) */
  function limHint(res) { if (res >= 1000) return tu('mLimInt'); return tu('mLimHint').replace('{r}', res > 1 ? tolMm(res) + ' mm' : umFine(res) + ' µm').replace('{h}', umFine(res / 2)); }
  /* limiti con i decimali che servono: una quota «1,5 +0,002/−0,0015» non diventa «−0,002» */
  function mmQ(v, o) { var d = 3, xs = [o.up, o.lo]; xs.forEach(function (x) { var s = String(Math.abs(x)), k = (s.split('.')[1] || '').length; d = Math.max(d, Math.min(3 + k, 6)); }); return num(v, d); }
  /* Dati del rapporto per la situazione corrente: {err} se manca qualcosa, altrimenti {head, rows, ok, cls, verdict} */
  function reportData() {
    var st = getState(); if (!dInRange(st.D)) return { err: 'needQ' };
    var U = repU(); repTFlips = 0;
    var useLot = tab !== 'fit' && lot.m.length > 0 && lot.q && lot.q === lotQuota();
    var useLotF = tab === 'fit' && lotF.m.length > 0 && lotF.q && lotF.q === lotQuota();   /* v5.5 */
    var head = [[rl('pezzo'), rep.pezzo], [rl('disegno'), rep.disegno + (rep.rev ? ' ' + rl('rev') + ' ' + rep.rev : '')]];
    if (rep.cliente) head.push([rl('cliente'), rep.cliente]); if (rep.ordine) head.push([rl('ordine'), rep.ordine]); if (rep.lotto) head.push([rl('lotto'), rep.lotto]);
    if (rep.qta || useLot || useLotF) head.push([rl('qta'), rep.qta || String(useLotF ? lotF.m.length : lot.m.length)]);
    head.push([rl('data'), rep.data || todayStr()], [rl('op'), rep.operatore], [rl('strum'), rep.strumento]);
    if (rep.taratura) head.push([rl('cal'), rep.taratura]);
    head.push([rl('U'), U > 0 ? umAbs(U) + ' µm' : (repUraw().bad ? rep.U + ' (?)' : '')], [rl('temp'), rep.temp ? rep.temp + ' °C' : '']);
    if (rep.azienda) head.unshift([rl('azienda'), rep.azienda]);   /* v5.6: intestazione dell'azienda che fa il controllo, per mandarlo fuori */
    var rows = [], zone, verdict, lotOut = null;
    if (useLot) {
      /* v5.0: rapporto di lotto: quota, limiti, una riga per pezzo, statistica, esito del lotto */
      var ol = lotLimits(); if (!ol) return { err: 'needQ' };
      var ls = lotStats(ol, U, true); if (ls.nBad) return { err: 'badLot' };
      var pl0 = partLines(ol, ls.rows[0].v, ls.rows[0].txt), halfL = isHalf(ol);
      rows.push(pl0.rows[0], pl0.rows[1]);
      rows.push([rl('pcs'), ls.n + ' · ' + lotCounts(ls)]);
      ls.rows.forEach(function (r) { rows.push([rl('piece') + ' ' + (r.i + 1), r.txt + ' mm · ' + devPctTxt(r.c).split(' · ')[0] + ' · ' + zoneTxt(r.z, true)]); });
      rows.push([rl('stats'), stTxt(ls.st, ol)]);
      zone = ls.zone; verdict = lotVerdict(ls, false);
      lotOut = { ls: ls, o: ol, half: halfL };
    } else if (tab !== 'fit') {
      var o = sideObj(st); if (!o || !o.ok) return { err: 'needQ' };
      var mq = measState(); if (mq.bad) return { err: 'badM' }; var m = mq.v === undefined ? null : mq.v; if (m === null) return { err: 'needM' };
      var pl = partLines(o, m, mq.txt, mq.res); rows = pl.rows; zone = pl.zone; verdict = zoneTxt(zone);
    } else if (useLotF) {
      /* v5.5: rapporto di lotto di accoppiamenti: quota, limiti di foro e albero, una riga per coppia, statistica, esito del lotto */
      var LF = lotFitLimits(); if (!LF) return { err: 'needQ' };
      var lsF = lotStatsF(LF, U, true); if (lsF.nBad) return { err: 'badLot' };
      var r0 = lsF.rows[0], pH = partLines(LF.H, r0.hv, r0.ht), pS = partLines(LF.S, r0.sv, r0.st), hhF = isHalf(LF.H), hsF = isHalf(LF.S);
      rows.push([rl('fitq'), 'Ø' + fmtD(LF.D) + ' ' + LF.H.letter + LF.H.grade + '/' + LF.S.letter + LF.S.grade + ' — ' + fitTypeTxt(LF.f) + ' · ' + rl('teo') + ': ' + fitTeoTxt(LF.f)]);
      rows.push([t('hole').toUpperCase() + ' · ' + pH.rows[0][0], pH.rows[0][1]], pH.rows[1], [t('shaft').toUpperCase() + ' · ' + pS.rows[0][0], pS.rows[0][1]], pS.rows[1]);
      rows.push([rl('pairs'), lsF.n + ' · ' + lotCounts(lsF)]);
      lsF.rows.forEach(function (r) { rows.push([rl('pair') + ' ' + (r.i + 1), r.ht + ' / ' + r.st + ' mm · ' + gapTxt(r.g) + ' · ' + zoneTxt(r.z, true) + pairWhy(r)]); });   /* v5.6: dice quale pezzo non va */
      rows.push([t('hole') + ' · ' + rl('stats'), stTxt(lsF.sh, LF.H)]);
      rows.push([t('shaft') + ' · ' + rl('stats'), stTxt(lsF.ss, LF.S)]);
      rows.push([rl('gapRange'), gapSgn(lsF.gmin) + ' … ' + gapSgn(lsF.gmax) + ' µm']);
      zone = lsF.zone; verdict = lotVerdict(lsF, true);
      lotOut = { fit: true, ls: lsF, H: LF.H, S: LF.S };
    } else {
      var H = st.hole && limits('hole', st.hole.letter, st.hole.grade, st.D), S = st.shaft && limits('shaft', st.shaft.letter, st.shaft.grade, st.D);
      if (!(H && H.ok && S && S.ok)) return { err: 'needQ' };
      var qh = measParse(insp.mh, st.D), qs = measParse(insp.ms, st.D), mh = qh.v, ms = qs.v;
      if (qh.bad || qs.bad) return { err: 'badM' };
      if (!(mh > 0 && ms > 0)) return { err: 'needF' };
      var f = fit(st.D, H, S), ph = partLines(H, mh, qh.txt, qh.res), ps = partLines(S, ms, qs.txt, qs.res), g = Math.round((mh - ms) * 10000) / 10;
      rows.push([rl('fitq'), 'Ø' + fmtD(st.D) + ' ' + H.letter + H.grade + '/' + S.letter + S.grade + ' — ' + fitTypeTxt(f) + ' · ' + rl('teo') + ': ' + fitTeoTxt(f)]);
      ph.rows.forEach(function (r, i) { rows.push([(i === 0 ? t('hole').toUpperCase() + ' · ' : '') + r[0], r[1]]); });
      rows.push([t('hole'), zoneTxt(ph.zone)]);
      ps.rows.forEach(function (r, i) { rows.push([(i === 0 ? t('shaft').toUpperCase() + ' · ' : '') + r[0], r[1]]); });
      rows.push([t('shaft'), zoneTxt(ps.zone)]);
      rows.push([g >= 0 ? rl('gap') : rl('itf'), umAbs(Math.abs(g)) + ' µm (' + rl('local') + ')']);
      zone = (ph.zone === 'ko' || ps.zone === 'ko') ? 'ko' : ((ph.zone === 'unc' || ps.zone === 'unc') ? 'unc' : ((ph.zone === 'lim' || ps.zone === 'lim') ? 'lim' : 'ok'));
      var which = function (zz) { var a = []; if (ph.zone === zz) a.push(t('hole')); if (ps.zone === zz) a.push(t('shaft')); return a.join(', '); };
      verdict = zoneTxt(zone) + (zone === 'ok' ? '' : ' — ' + which(zone));
    }
    rows.push([rl('ruleL'), U > 0 ? rl('ruleU').replace('{U}', umAbs(U)) : rl('rule0')]);
    if (repUraw().bad) { zone = 'unc'; verdict = rl('uBadV'); }   /* v5.6: con U scritta male niente CONFORME stampato */
    else if (calExpired()) { zone = 'unc'; verdict = rl('calV'); }
    else if (String(rep.data || '').trim() && !dateOf(rep.data, false)) { zone = 'unc'; verdict = rl('dateV'); }   /* v6.6: con una data impossibile niente CONFORME stampato accanto alla firma (Elisa) */   /* v5.7: strumento scaduto = esito sospeso (Laura) */
    else if (repTFlips > 0 && zone === 'unc') {   /* v5.9: la temperatura ribalta l'esito di almeno un pezzo → lo si dice (senza U non può essere altro che la temperatura) */
      var rtF = repTemp(), xT = Math.round(st.D * 11.5e-6 * Math.abs(rtF.v - 20) * 1e4) / 10;
      verdict = (U > 0 ? verdict : verdict.replace(rl('unc'), rl('uncT'))) + ' — ' + rl('tFlip').replace('{t}', String(rtF.v).replace('.', lang === 'en' ? '.' : ',')).replace('{x}', umAbs(xT));
    }
    var parts0 = [ol, o, LF && LF.H, LF && LF.S, H, S].filter(function (p) { return p && p.ok !== false && p.max > p.min; }), Tum = parts0.length ? Math.min.apply(null, parts0.map(function (p) { return (p.max - p.min) * 1000; })) : 0;
    return { head: head, rows: rows, ok: zone === 'ok', cls: zCls(zone), verdict: zone === 'lim' ? rl('limz') : verdict, note: rep.note, lot: lotOut, warns: repWarns(Tum, st.D) };
  }
  function reportText(d) {
    /* v5.7: con l'Azienda compilata il rapporto è suo, non di UTR (Tom); il programma si cita in fondo */
    var L = [rl('title') + (rep.azienda ? ' — ' + rep.azienda : '')];
    L.push(d.head.map(function (h) { return h[0] + ': ' + (h[1] || '—'); }).join(' · '));
    d.rows.forEach(function (r) { L.push(r[0] + ': ' + r[1]); });
    (d.warns || []).forEach(function (w) { L.push('!! ' + w); });
    L.push(rl('esito') + ': ' + d.verdict);
    if (d.note) L.push(rl('note') + ': ' + d.note);
    L.push('(' + (lang === 'en' ? 'ISO 286 Tolerances' : 'Tolleranze ISO 286') + ' v' + API.version + ' · UTR Tiberti)');
    return L.join('\n');
  }
  function renderRep() {
    var box = $('tol-rep'), pb = $('tol-rep-print-box'); if (!box || !pb) return;
    if (!rep.open) { box.hidden = true; return; }
    var d = reportData();
    if (d.err) { box.hidden = true; return; }   /* v4.8: resta «aperto» e riappare quando la misura torna valida (prima si chiudeva da solo) */
    var h = '<table>' + d.rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>';
    var wh = (d.warns || []).map(function (w) { return '<div class="esito ko">' + esc(w) + '</div>'; }).join('');
    h += wh + '<div class="esito ' + d.cls + '">' + rl('esito') + ': ' + esc(d.verdict) + '</div>';
    var dimR = rep.dis ? dimNow() : '';   /* v6.5: disegno quotato allegato (pagina 2 della stampa) */
    if (dimR) h += '<div class="tol-hint">' + (lang === 'it' ? 'Disegno quotato allegato: esce nella seconda pagina della stampa. ' : 'Dimensioned drawing attached: printed on the second page. ') + '<button type="button" class="tol-chip" data-dimrm="1">' + (lang === 'it' ? 'Togli il disegno' : 'Remove drawing') + '</button></div>';
    $('tol-rep-prev').innerHTML = h;
    var ph = '<h2>' + rl('title') + (rep.azienda ? ' — ' + esc(rep.azienda) : '') + '</h2><table>' + d.head.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1] || '') + '</td></tr>'; }).join('') + '</table>';
    var pieceLbl = (d.lot && d.lot.fit ? rl('pair') : rl('piece')) + ' ';
    ph += '<table>' + d.rows.filter(function (r) { return !(d.lot && r[0].indexOf(pieceLbl) === 0); }).map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>';
    if (d.lot && d.lot.fit) {   /* v5.5: una riga per coppia, in tabella */
      ph += '<table class="lot"><tr><th>' + (lang === 'en' ? 'No.' : 'N.') + '</th><th>' + t('hole') + ' (mm)</th><th>' + t('shaft') + ' (mm)</th><th>' + rl('gapRange') + '</th><th>' + rl('esito') + '</th></tr>';
      d.lot.ls.rows.forEach(function (r) { ph += '<tr><td>' + (r.i + 1) + '</td><td>' + esc(r.ht) + '</td><td>' + esc(r.st) + '</td><td>' + gapSgn(r.g) + ' µm</td><td>' + zoneTxt(r.z, true) + esc(pairWhy(r)) + '</td></tr>'; });
      ph += '</table>';
    } else if (d.lot) {   /* v5.0: una riga per pezzo, in tabella */
      ph += '<table class="lot"><tr><th>' + (lang === 'en' ? 'No.' : 'N.') + '</th><th>' + rl('mis') + ' (mm)</th><th>' + rl('nomdev') + '</th><th>' + tu('mFromMin') + ' / ' + tu('mFromMax') + '</th><th>' + rl('esito') + '</th></tr>';
      d.lot.ls.rows.forEach(function (r) { ph += '<tr><td>' + (r.i + 1) + '</td><td>' + esc(r.txt) + '</td><td>' + esc(devPctTxt(r.c).split(' · ')[0].replace(' ' + tu('mDev'), '')) + '</td><td>' + sgn(r.c.toMin) + ' / ' + sgn(r.c.toMax) + ' µm</td><td>' + zoneTxt(r.z, true) + '</td></tr>'; });
      ph += '</table>';
    }
    ph += wh + '<div class="esito ' + d.cls + '">' + rl('esito') + ': ' + esc(d.verdict) + '</div>';
    if (d.note) ph += '<p><b>' + rl('note') + ':</b> ' + esc(d.note) + '</p>';
    ph += '<div class="sign"><div>' + rl('sign') + '</div><div>' + rl('sign2') + '</div></div><div class="foot">' + rl('foot') + '</div>';
    if (dimR) ph += '<div class="tol-rep-dim">' + dimR + '</div>';
    pb.innerHTML = ph;
    box.hidden = false;
  }
  function openRep() {
    var d = reportData();
    if (d.err) { rep.open = false; renderRep(); showAlert(rl(d.err)); return false; }
    if (!rep.data) rep.data = todayStr();
    Array.prototype.forEach.call($('tol-rep').querySelectorAll('[data-rep]'), function (i) { i.value = rep[i.getAttribute('data-rep')] || ''; });
    rep.open = true; renderRep();
    try { $('tol-rep').scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {}
    return true;
  }

  /* ── LOTTO (v5.0): più pezzi della stessa quota (FORO/ALBERO). Le misure restano scritte come battute (tolIso.lot) e sono legate alla
        quota (lot.q = «20 H7»): su un'altra quota il riquadro lo dice e offre «Nuovo lotto». Statistica su quelle valide; una misura non valida
        blocca il Rapporto finché non è corretta. ── */
  var lot = { q: '', m: [], open: false };
  var lotF = { q: '', m: [] };   /* v5.5: lotto di ACCOPPIAMENTI (scheda ACCOPPIAMENTO): una coppia «foro albero» per riga, legata alla quota «25 H7/g6» */
  function LS() { return tab === 'fit' ? lotF : lot; }   /* il lotto attivo dipende dalla scheda */
  var LT = { it: { cut: 'Il lotto tiene al massimo 500 misure: {x} sono rimaste fuori. Dividi la serie in più lotti.', title: 'LOTTO', lbl: 'Misure dei pezzi <span>una per riga o separate da spazio, in mm</span>', empty: 'Nessuna misura ancora: scrivile qui sopra e tocca «Aggiungi al lotto», oppure dopo ogni pezzo scrivi la misura in alto e tocca «+ Lotto».', other: 'Lotto aperto per {q}; la quota attuale è {c}.', newFor: 'Nuovo lotto per {c}', report: 'Il Rapporto ora stampa tutto il lotto.', inval: 'non valida', nPcs: 'pezzi', nPairs: 'coppie', nPc: 'pezzo', nPair: 'coppia', lblF: 'Coppie misurate <span>una coppia per riga: foro e albero, in mm (es. 25,012 24,990)</span>', emptyF: 'Nessuna coppia ancora: scrivile qui sopra (una per riga) e tocca «Aggiungi al lotto», oppure dopo ogni coppia scrivi le due misure nel Collaudo e tocca «+ Lotto».', ok: 'conformi', ko: 'non conformi', unc: 'non decidibili', okS: 'conforme', koS: 'non conforme', uncS: 'non decidibile', lim: 'al limite', invalS: 'non valida', invalP: 'non valide', far: 'troppo lontana dal Ø: è in mm?', nonum: 'non è un numero', badEs: 'LOTTO NON VALUTABILE: ci sono righe non valide (in rosso). Correggile o toglile con ✕.', noneEs: 'Nessuna misura valida nel lotto.', swap: 'foro e albero scambiati?', sd: 's', cpk: 'Cpk', ind: 'indicativo', typo: 'molto lontana: battuta bene?', last: 'Ultimo', no1: 'n.', dup: 'Il pezzo 2 è uguale al pezzo 1 messo con «+ Lotto»: se è lo stesso pezzo, toglilo con ✕.', idx: 'Colonna del numero pezzo ({x}) tolta: non sono misure.' },
             en: { cut: 'A batch holds at most 500 readings: {x} were left out. Split the series into several batches.', title: 'BATCH', lbl: 'Readings of the parts <span>one per line or space-separated, in mm</span>', empty: 'No readings yet: type them above and tap «Add to batch», or after each part type the reading at the top and tap «+ Batch».', other: 'Batch open for {q}; the current dimension is {c}.', newFor: 'New batch for {c}', report: 'The Report now prints the whole batch.', inval: 'invalid', nPcs: 'parts', nPairs: 'pairs', nPc: 'part', nPair: 'pair', lblF: 'Measured pairs <span>one pair per line: hole and shaft, in mm (e.g. 25.012 24.990)</span>', emptyF: 'No pairs yet: type them above (one per line) and tap «Add to batch», or after each pair type the two readings in Inspection and tap «+ Batch».', ok: 'pass', ko: 'fail', unc: 'inconclusive', okS: 'pass', koS: 'fail', uncS: 'inconclusive', lim: 'borderline', invalS: 'invalid', invalP: 'invalid', far: 'too far from the Ø: is it in mm?', nonum: 'not a number', badEs: 'BATCH CANNOT BE ASSESSED: there are invalid lines (in red). Fix them or remove them with ✕.', noneEs: 'No valid reading in the batch.', swap: 'hole and shaft swapped?', sd: 's', cpk: 'Cpk', ind: 'indicative', typo: 'very far off: typed correctly?', last: 'Last', no1: 'No.', dup: 'Part 2 equals part 1 added with «+ Batch»: if it is the same part, remove it with ✕.', idx: 'Part-number column ({x}) removed: those are not readings.' } };
  function lt(k) { return LT[lang][k]; }
  function loadLot() { try { var r = JSON.parse(localStorage.getItem('tolIso.lot') || 'null'); if (r && Array.isArray(r.m)) { lot.q = String(r.q || ''); lot.m = r.m.map(String).slice(0, 500); } } catch (e) {}
    try { var rf = JSON.parse(localStorage.getItem('tolIso.lotF') || 'null'); if (rf && Array.isArray(rf.m)) { lotF.q = String(rf.q || ''); lotF.m = rf.m.map(String).slice(0, 500); } } catch (e) {} }
  function saveLot() { try { localStorage.setItem('tolIso.lot', JSON.stringify({ q: lot.q, m: lot.m })); localStorage.setItem('tolIso.lotF', JSON.stringify({ q: lotF.q, m: lotF.m })); } catch (e) {} }
  function lotQuota() { if (tab !== 'fit') return currentQuota(); var q = currentQuota(); return (q && q.indexOf('/') > 0) ? q : null; }   /* in ACCOPPIAMENTO serve la coppia completa foro/albero */
  function lotLimits() { var pq = lot.q ? parse(lot.q) : null, o = limitsOf(pq); return (o && o.ok) ? o : null; }
  /* aggiunge una o più misure (testo libero: «20,006 20,012» o righe). Ritorna quante ne ha aggiunte; 0 se la quota non è valida o non coincide. */
  /* v5.6: misure incollate: separatori misti. «20,006, 20,012» (virgola + spazio = separatore), «20.006,20.012» (punto decimale e virgola fra
     le misure), «20 ,011» (spazio battuto prima della virgola = un numero solo, prima diventava due pezzi, uno inventato da 20,000),
     intestazione di colonna incollata da Excel (prima riga con lettere e senza cifre) tolta */
  /* v5.8: colonna del numero pezzo davanti alle misure («1<tab>25,008», come la esportano la CMM e Excel): i numeri 1, 2, 3… non sono misure
     (Rosa: su Ø25 i pezzi 24, 25, 26 passavano per misure vere e le altre righe diventavano «non valide»). Si toglie solo se TUTTE le righe
     cominciano con un intero crescente seguito da tab, «;» o spazio, almeno 3 righe con la misura; le righe di sole lettere (intestazione) si saltano */
  var lotIdxLast = '';
  function lotDropIndex(lines) {
    var re = /^\s*(\d{1,4})([\t; ]+)(.*)$/, idx = [], withVal = 0, ok = true;
    lines.forEach(function (l) {
      if (!/\S/.test(l) || (/[A-Za-z\u00C0-\u00FF]/.test(l) && !/\d/.test(l))) return;
      var m = re.exec(l);
      if (!m || /^[.,]\d/.test(m[3].trim()) || (idx.length && +m[1] <= idx[idx.length - 1])) { ok = false; return; }   /* «20 ,011» = un numero solo */
      idx.push(+m[1]); if (/\S/.test(m[3])) withVal++;
    });
    lotIdxLast = '';
    if (!ok || idx.length < 3 || withVal < 3) return lines;
    lotIdxLast = idx[0] + '…' + idx[idx.length - 1];
    return lines.map(function (l) { var m = re.exec(l); return m ? m[3] : l; });
  }
  function lotSplit(raw) {
    var lines = String(raw || '').replace(/mm/ig, ' ').split(/\r?\n/);
    if (lines.length > 1 && /[A-Za-z\u00C0-\u00FF]/.test(lines[0]) && !/\d/.test(lines[0])) lines.shift();
    lines = lotDropIndex(lines);
    var s = lines.join('\n').replace(/(\d)[ \t]+([.,]\d)/g, '$1$2').replace(/,\s+/g, ' ').replace(/(\d+\.\d+),(?=\d+\.\d)/g, '$1 ');
    return s.split(/[\s;]+/).filter(function (x) { return x !== ''; });
  }
  function lotAdd(raw, q, paste) {
    var S = LS(); q = q || lotQuota(); if (!q) return 0;
    if (S.q && S.q !== q && S.m.length) return 0;
    var toks = tab === 'fit' ? lotPairs(raw) : lotSplit(raw); if (!toks.length) return 0;
    /* v5.6: «+ Lotto» mette nel lotto la misura del campo; se poi si incolla tutta la serie che comincia con lo stesso valore, non lo contiamo due volte */
    /* v5.7: niente più pezzo tolto in silenzio (Luigi, Samir: in serie due letture uguali di fila sono normali): si avvisa e decide l'operatore */
    S.dup = !!(paste && S.auto && S.m.length === 1 && numIn(String(toks[0]).split(' ')[0]) === numIn(String(S.m[0]).split(' ')[0]) && (tab !== 'fit' || numIn(String(toks[0]).split(' ')[1]) === numIn(String(S.m[0]).split(' ')[1])));
    S.auto = !paste && !S.m.length;
    if (paste) S.idx = lotIdxLast;   /* v5.8: avviso «colonna del numero pezzo tolta» */
    var all = S.m.concat(toks); S.cut = Math.max(0, all.length - 500);   /* v6.4: oltre 500 misure si dice quante sono rimaste fuori (prima tagliate in silenzio) */
    S.q = q; S.m = all.slice(0, 500); saveLot(); return toks.length - S.cut;
  }
  /* v5.5: «foro albero» per riga; su una riga sola le misure si accoppiano a due a due. Voci con ≠ 2 numeri restano e vengono segnalate come non valide */
  function lotPairs(raw) {
    var ln0 = String(raw || '').replace(/mm/ig, ' ').split(/\r?\n/);
    if (ln0.length > 1 && /[A-Za-z\u00C0-\u00FF]/.test(ln0[0]) && !/\d/.test(ln0[0])) ln0.shift();   /* v6.4: intestazione «N Foro Albero» da Excel saltata come nel lotto dei pezzi */
    var lines = lotDropIndex(ln0).map(function (l) { return l.trim(); }).filter(Boolean), out = [];
    function toks(l) { return l.replace(/(\d)[ \t]+([.,]\d)/g, '$1$2').replace(/,\s+/g, ' ').split(/[\s;\/]+/).filter(Boolean); }   /* v5.6: come lotSplit */
    if (lines.length > 1) lines.forEach(function (l) { out.push(toks(l).join(' ')); });
    else if (lines.length === 1) { var t2 = toks(lines[0]); for (var i = 0; i < t2.length; i += 2) out.push(t2.slice(i, i + 2).join(' ')); }
    return out;
  }
  function lotDel(i) { var S = LS(); S.m.splice(i, 1); if (!S.m.length) S.q = ''; saveLot(); }
  function lotClear() { var S = LS(); S.m = []; S.q = ''; S.dup = false; S.idx = ''; S.cut = 0; saveLot(); }
  function lotFitLimits() {
    var pq = lotF.q ? parse(lotF.q) : null; if (!pq || !pq.hole || !pq.shaft) return null;
    var H = limits('hole', pq.hole.letter, pq.hole.grade, pq.D), S = limits('shaft', pq.shaft.letter, pq.shaft.grade, pq.D);
    return (H && H.ok && S && S.ok) ? { D: pq.D, H: H, S: S, f: fit(pq.D, H, S) } : null;
  }
  /* righe e statistica del lotto di accoppiamenti: per coppia, foro e albero rispetto ai limiti (e a U), gioco(+)/interferenza(−) effettivo in µm.
     Coppia conforme solo se lo sono entrambi i pezzi. */
  function lotStatsF(L, U, tmp) {
    var rows = [], hv = [], sv = [], gs = [], nOk = 0, nKo = 0, nUnc = 0, nLim = 0, nBad = 0, dh = 3, ds = 3;
    lotF.m.forEach(function (raw, i) {
      var t2 = String(raw).split(/\s+/).filter(Boolean), qh = t2.length === 2 ? measParse(t2[0], L.D) : {}, qs = t2.length === 2 ? measParse(t2[1], L.D) : {};
      if (t2.length !== 2 || qh.bad || qs.bad || qh.v === undefined || qs.v === undefined) { nBad++; rows.push({ i: i, raw: raw, bad: true, why: t2.length !== 2 ? '' : badWhy(qh.bad ? qh : qs) }); return; }
      var ch = checkMeasure(L.H, qh.v), cs = checkMeasure(L.S, qs.v), zh = zoneOf(ch, U || 0, qh.res, tmp), zs = zoneOf(cs, U || 0, qs.res, tmp);
      var z = (zh === 'ko' || zs === 'ko') ? 'ko' : ((zh === 'unc' || zs === 'unc') ? 'unc' : ((zh === 'lim' || zs === 'lim') ? 'lim' : 'ok')), g = Math.round((qh.v - qs.v) * 10000) / 10;
      /* v5.6: coppia scritta al contrario (prima l'albero): scambiandole tornerebbero dentro entrambe → lo diciamo invece di uno scarto finto */
      var sw = z === 'ko' && checkMeasure(L.H, qs.v).ok && checkMeasure(L.S, qh.v).ok;
      hv.push(qh.v); sv.push(qs.v); gs.push(g); dh = Math.max(dh, decOf(qh.txt)); ds = Math.max(ds, decOf(qs.txt));
      if (z === 'ok') nOk++; else if (z === 'ko') nKo++; else if (z === 'lim') nLim++; else nUnc++;
      rows.push({ i: i, raw: raw, hv: qh.v, sv: qs.v, ht: qh.txt || num(qh.v, 3), st: qs.txt || num(qs.v, 3), ch: ch, cs: cs, zh: zh, zs: zs, z: z, g: g, near: z === 'lim', swap: sw });
    });
    return { rows: rows, n: lotF.m.length, nVal: hv.length, nOk: nOk, nKo: nKo, nUnc: nUnc, nLim: nLim, nBad: nBad, sh: statsOf(hv, dh, L.H), ss: statsOf(sv, ds, L.S), gmin: gs.length ? Math.min.apply(null, gs) : null, gmax: gs.length ? Math.max.apply(null, gs) : null, zone: nKo > 0 ? 'ko' : ((nUnc + nLim) > 0 ? 'unc' : 'ok') };
  }
  /* quale pezzo della coppia non va: «foro NON CONFORME · albero AL LIMITE» */
  function pairWhy(r) { return (r.zh !== 'ok' ? ' · ' + t('hole') + ' ' + zoneTxt(r.zh, true) : '') + (r.zs !== 'ok' ? ' · ' + t('shaft') + ' ' + zoneTxt(r.zs, true) : '') + (r.swap ? ' · ' + lt('swap') : ''); }
  /* v5.6: esito del lotto con gli scarti SEPARATI dai pezzi da rimisurare (prima «LOTTO NON CONFORME — n. 11 …» elencava anche i non decidibili, dentro i limiti) */
  function lotVerdict(ls, fit) {
    function lst(bad) { return ls.rows.filter(function (r) { return !r.bad && (bad ? r.z === 'ko' : (r.z === 'unc' || r.z === 'lim')); })
      .map(function (r) { return rl('no') + ' ' + (r.i + 1) + ' (' + (fit ? r.ht + ' / ' + r.st + pairWhy(r) : r.txt) + ')'; }).join(', '); }
    if (ls.zone === 'ok') return rl('lotOk');
    var u = lst(false), out = ls.zone === 'ko' ? rl('lotKo') + ' — ' + rl('koL') + ': ' + lst(true) : rl('lotUnc');
    if (u) out += (ls.zone === 'ko' ? ' · ' : ' — ') + rl('reMeas') + ': ' + u;
    return out;
  }
  /* conteggi del lotto, al singolare quando è uno (prima «1 conformi», «4 non valida») */
  function lotCounts(ls, bold) {
    function b(n) { return bold ? '<b>' + n + '</b>' : String(n); }
    function c(n, pl, sg) { return b(n) + ' ' + (n === 1 ? lt(sg) : lt(pl)); }
    return c(ls.nOk, 'ok', 'okS') + ' · ' + c(ls.nKo, 'ko', 'koS') + (ls.nUnc ? ' · ' + c(ls.nUnc, 'unc', 'uncS') : '') + (ls.nLim ? ' · ' + b(ls.nLim) + ' ' + lt('lim') : '') + (ls.nBad ? ' · ' + c(ls.nBad, 'invalP', 'invalS') : '');
  }
  function gapTxt(g) { return (g >= 0 ? (lang === 'en' ? 'clearance ' : 'gioco ') : 'interf. ') + umAbs(Math.abs(g)) + ' µm'; }
  function gapSgn(g) { return (g < 0 ? '−' : '+') + umAbs(Math.abs(g)); }
  /* righe e statistica del lotto rispetto ai limiti o (di solito lotLimits()) e all'incertezza U del rapporto */
  /* v5.6: statistica con i decimali delle letture (prima min/max a 3 decimali: 3,0004 fuori su h5 compariva «max 3,000», cioè sul limite),
     deviazione standard s e Cpk (indicativo, solo da 25 valori) */
  function statsOf(vals, dec, o) {
    if (!vals.length) return null;
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), mean = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    var sd = vals.length > 1 ? Math.sqrt(vals.reduce(function (a, v) { return a + (v - mean) * (v - mean); }, 0) / (vals.length - 1)) : 0;
    var cpk = (o && sd > 0) ? Math.min(o.max - mean, mean - o.min) / (3 * sd) : null;
    return { min: mn, max: mx, mean: Math.round(mean * 1e6) / 1e6, range: r1((mx - mn) * 1000), dec: dec, sd: Math.round(sd * 1e7) / 1e4, cpk: cpk === null ? null : Math.round(cpk * 100) / 100, n: vals.length };
  }
  function decOf(txt) { return Math.max(3, Math.min(((String(txt).split(/[.,]/)[1]) || '').length, 6)); }
  function stTxt(st, o) {
    var d = st.dec;
    return rl('min') + ' ' + num(st.min, d) + ' · ' + rl('max') + ' ' + num(st.max, d) + ' · ' + rl('mean') + ' ' + num(st.mean, Math.min(d + 1, 4)) + ' mm · ' + rl('range') + ' ' + umAbs(st.range) + ' µm' +
      (st.n > 1 ? ' · ' + lt('sd') + ' ' + umAbs(Math.round(st.sd * 10) / 10) + ' µm' : '') + (o && st.cpk !== null && st.n >= 25 ? ' · ' + lt('cpk') + ' ' + num(st.cpk, 2) + ' (' + lt('ind') + ')' : '');
  }
  /* v5.6: perché una riga del lotto non è valida (prima solo «non valida»: 21,5 su Ø20 non diceva che sembrava un errore di unità) */
  function badWhy(q) { return q.bad === 'far' ? lt('far') : lt('nonum'); }
  /* righe e statistica del lotto rispetto ai limiti o (di solito lotLimits()), all'incertezza U del rapporto e alla risoluzione delle letture */
  function lotStats(o, U, tmp) {
    var rows = [], vals = [], nOk = 0, nKo = 0, nUnc = 0, nLim = 0, nBad = 0, dec = 3;
    lot.m.forEach(function (raw, i) {
      var q = measParse(raw, o.D);
      if (q.bad || q.v === undefined) { nBad++; rows.push({ i: i, raw: raw, bad: true, why: badWhy(q) }); return; }
      var c = checkMeasure(o, q.v), z = zoneOf(c, U || 0, q.res, tmp); vals.push(q.v); dec = Math.max(dec, decOf(q.txt));
      if (z === 'ok') nOk++; else if (z === 'ko') nKo++; else if (z === 'lim') nLim++; else nUnc++;
      rows.push({ i: i, raw: raw, v: q.v, txt: q.txt || num(q.v, 3), c: c, z: z, near: z === 'lim' });
    });
    return { rows: rows, n: lot.m.length, nVal: vals.length, nOk: nOk, nKo: nKo, nUnc: nUnc, nLim: nLim, nBad: nBad, st: statsOf(vals, dec, o), zone: nKo > 0 ? 'ko' : ((nUnc + nLim) > 0 ? 'unc' : 'ok') };
  }
  function sgn(v) { return (v < 0 ? '−' : '') + umAbs(Math.abs(v)); }   /* segno meno tipografico anche nella tabella del lotto */
  /* v5.6: con righe non valide o senza misure valide il lotto NON è verde (prima «LOTTO CONFORME» con l'unica riga non valida) */
  function lotEsitoHtml(ls, fit) {
    if (ls.nBad) return '<div class="esito unc">' + esc(lt('badEs')) + '</div>';
    if (!ls.nVal) return '<div class="esito unc">' + esc(lt('noneEs')) + '</div>';
    return '<div class="esito ' + ls.zone + '">' + esc(lotVerdict(ls, fit)) + '</div>';
  }
  function renderLot() {
    var box = $('tol-lot'); if (!box) return;
    if (!lot.open) { box.hidden = true; return; }
    if (tab === 'fit') { renderLotFit(box); return; }
    var cq = lotQuota(), o = lotLimits(), h = '';
    $('tol-lot-ttl').innerHTML = lt('title') + (lot.q || cq ? ' · <span style="text-transform:none">' + esc(lot.q || cq) + '</span>' : '');   /* la classe resta com'è scritta: «h6» maiuscolo sarebbe un foro */
    $('tol-lot-lbl').innerHTML = lt('lbl');
    if (lot.q && cq && lot.q !== cq) h += '<div class="esito unc">' + esc(lt('other').replace('{q}', lot.q).replace('{c}', cq)) + ' <button type="button" class="tol-chip" id="tol-lot-new">' + esc(lt('newFor').replace('{c}', cq)) + '</button></div>';
    if (!lot.m.length || !o) { $('tol-lot-prev').innerHTML = h + '<div class="tol-hint">' + lt('empty') + '</div>'; box.hidden = false; return; }
    var ls = lotStats(o, repU()), half = isHalf(o), tb = '', Tl = (o.max - o.min) * 1000;
    tb += '<table>'; var tbBad = '';   /* v6.0: le righe non valide stavano FUORI da una tabella: numero di riga e testo si incollavano («11abc») e non erano rosse (Nadia, Claudio, Ettore, Rosa, Matteo) */
    ls.rows.forEach(function (r) {
      if (r.bad) { tbBad += '<tr><td class="n">' + (r.i + 1) + '</td><td class="bad">' + esc(r.raw) + ' — ' + lt('invalS') + (r.why ? ': ' + esc(r.why) : '') + '</td><td></td><td><button type="button" class="del" data-lotdel="' + r.i + '">✕</button></td></tr>'; return; }
      /* v5.7: lettura lontana dai limiti più di due volte la tolleranza → probabile errore di battitura («45,7» per 45,007, Giorgio) */
      var far = Math.max(-r.c.toMax, -r.c.toMin) > 2 * Tl;
      tb += '<tr><td class="n">' + (r.i + 1) + '</td><td><b>' + esc(r.txt) + '</b> mm</td><td class="' + zCls(r.z) + '">' + zoneTxt(r.z, true) + ' <small style="font-weight:400;color:var(--text-faint)">' + esc(devPctTxt(r.c).split(' · ')[0]) + (far ? ' · ' + lt('typo') : '') + '</small></td><td><button type="button" class="del" data-lotdel="' + r.i + '">✕</button></td></tr>';
    });
    tb += '</table>';
    /* v5.7: in cima l'ULTIMO pezzo e l'esito del lotto (Samir: dopo il 13° pezzo FUORI si vedevano solo le prime righe verdi) */
    var lastR = ls.rows[ls.rows.length - 1];
    if (tbBad) h += '<table class="bad-rows">' + tbBad + '</table>';
    if (lastR) h += '<div class="last">' + lt('last') + ': ' + lt('no1') + ' ' + (lastR.i + 1) + ' · <b>' + esc(lastR.bad ? lastR.raw : lastR.txt) + '</b> mm · <span class="' + (lastR.bad ? 'ko' : zCls(lastR.z)) + '">' + (lastR.bad ? lt('invalS') : zoneTxt(lastR.z, true)) + '</span></div>';
    h += lotEsitoHtml(ls, false);
    if (lot.dup) h += '<div class="esito unc">' + esc(lt('dup')) + '</div>';
    if (lot.idx) h += '<div class="esito unc">' + esc(lt('idx').replace('{x}', lot.idx)) + '</div>';
    if (lot.cut) h += '<div class="esito ko">' + esc(lt('cut').replace('{x}', lot.cut)) + '</div>';
    h += '<div class="stats"><b>' + ls.n + '</b> ' + lt(ls.n === 1 ? 'nPc' : 'nPcs') + ' · ' + lotCounts(ls, true) + (ls.st ? '<br>' + esc(stTxt(ls.st, o)) + ' · ' + rl('lim') + ' ' + mmQ(o.min, o) + ' / ' + mmQ(o.max, o) + ' mm' : '') + '</div>';
    h += tb;
    h += '<div class="tol-hint" style="margin-top:6px">' + lt('report') + '</div>';
    $('tol-lot-prev').innerHTML = h; box.hidden = false;
  }
  function renderLotFit(box) {
    var cq = lotQuota(), L = lotFitLimits(), h = '';
    $('tol-lot-ttl').innerHTML = lt('title') + (lotF.q || cq ? ' · <span style="text-transform:none">' + esc(lotF.q || cq) + '</span>' : '');
    $('tol-lot-lbl').innerHTML = lt('lblF');
    if (lotF.q && cq && lotF.q !== cq) h += '<div class="esito unc">' + esc(lt('other').replace('{q}', lotF.q).replace('{c}', cq)) + ' <button type="button" class="tol-chip" id="tol-lot-new">' + esc(lt('newFor').replace('{c}', cq)) + '</button></div>';
    if (!lotF.m.length || !L) { $('tol-lot-prev').innerHTML = h + '<div class="tol-hint">' + lt('emptyF') + '</div>'; box.hidden = false; return; }
    var ls = lotStatsF(L, repU()), hh = isHalf(L.H), hs = isHalf(L.S);
    if (lotF.idx) h += '<div class="esito unc">' + esc(lt('idx').replace('{x}', lotF.idx)) + '</div>';
    if (lotF.cut) h += '<div class="esito ko">' + esc(lt('cut').replace('{x}', lotF.cut)) + '</div>';
    h += '<table>';
    ls.rows.forEach(function (r) {
      if (r.bad) { h += '<tr><td class="n">' + (r.i + 1) + '</td><td class="bad">' + esc(r.raw) + ' — ' + lt('invalS') + (r.why ? ': ' + esc(r.why) : '') + '</td><td></td><td><button type="button" class="del" data-lotdel="' + r.i + '">✕</button></td></tr>'; return; }
      h += '<tr><td class="n">' + (r.i + 1) + '</td><td><b>' + esc(r.ht) + '</b> / <b>' + esc(r.st) + '</b> mm</td><td class="' + zCls(r.z) + '">' + zoneTxt(r.z, true) + ' <small style="font-weight:400;color:var(--text-faint)">' + esc(gapTxt(r.g) + pairWhy(r)) + '</small></td><td><button type="button" class="del" data-lotdel="' + r.i + '">✕</button></td></tr>';
    });
    h += '</table>';
    h += '<div class="stats"><b>' + ls.n + '</b> ' + lt(ls.n === 1 ? 'nPair' : 'nPairs') + ' · ' + lotCounts(ls, true) + (ls.sh ? '<br>' + t('hole') + ' ' + esc(stTxt(ls.sh, L.H)) + '<br>' + t('shaft') + ' ' + esc(stTxt(ls.ss, L.S)) + '<br>' + rl('gapRange') + ' <b>' + gapSgn(ls.gmin) + ' … ' + gapSgn(ls.gmax) + ' µm</b>' : '') + '</div>';
    h += lotEsitoHtml(ls, true);
    h += '<div class="tol-hint" style="margin-top:6px">' + lt('report') + '</div>';
    $('tol-lot-prev').innerHTML = h; box.hidden = false;
  }
  function openLot(addCurrent, stay) {
    var wasOpen = lot.open, cq = lotQuota(); if (!cq) { showAlert(rl('needQ')); return false; }
    if (addCurrent && tab === 'fit') {
      /* v5.5: «+ Lotto» in ACCOPPIAMENTO aggiunge la coppia scritta nel Collaudo (foro + albero) e svuota i due campi */
      var D0 = getState().D, qh = measParse(insp.mh, D0), qs = measParse(insp.ms, D0);
      if (qh.bad || qs.bad || (qh.v === undefined) !== (qs.v === undefined)) { showAlert(rl('needF')); return false; }
      if (qh.v !== undefined && !(lotF.q && lotF.q !== cq && lotF.m.length)) { lotAdd(String(insp.mh).replace(/mm/ig, '').replace(/\s+/g, '') + ' ' + String(insp.ms).replace(/mm/ig, '').replace(/\s+/g, ''), cq); insp.mh = ''; insp.ms = ''; }
    } else if (addCurrent) {
      var mq = measState();
      if (mq.v !== undefined && !mq.bad) { if (lot.q && lot.q !== cq && lot.m.length) { /* quota diversa: il riquadro lo spiega */ } else { lotAdd(String($('tol-m').value).trim(), cq); $('tol-m').value = ''; } }
    }
    lot.open = true; renderLot(); render();
    /* v5.7: a lotto già aperto si resta sul campo della misura (prima la pagina saltava al pezzo 1 e il campo usciva dallo schermo) */
    if (stay || (wasOpen && addCurrent && tab !== 'fit')) { try { $('tol-m').focus(); } catch (e) {} }
    else { try { $('tol-lot').scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} }
    return true;
  }

  /* ── Tabella di confronto foro | albero (v3.9): le stesse grandezze dei riquadri, affiancate per leggerle in colonna e per la Scheda PDF ── */
  function cmpTable(H, S) {
    var hh = isHalf(H), hs = isHalf(S);
    function row(lbl, a, b, u) { return '<tr><td>' + lbl + '</td><td><b>' + a + '</b> <small>' + u + '</small></td><td><b>' + b + '</b> <small>' + u + '</small></td></tr>'; }
    var h = '<div class="tol-cmp"><table><tr><th>' + t('param') + '</th><th class="tol-c-blue">' + t('hole') + ' ' + H.letter + H.grade + '</th><th class="tol-c-amber">' + t('shaft') + ' ' + S.letter + S.grade + '</th></tr>';
    h += row(t('nominal'), mm(H.D, false), mm(S.D, false), 'mm');
    h += row(t('upDev') + ' <small>ES / es</small>', um(H.up), um(S.up), 'µm');
    h += row(t('loDev') + ' <small>EI / ei</small>', um(H.lo), um(S.lo), 'µm');
    h += row(t('dmin'), mm(H.min, hh), mm(S.min, hs), 'mm');
    h += row(t('dmax'), mm(H.max, hh), mm(S.max, hs), 'mm');
    h += row(t('itw'), 'IT' + H.grade + ' = ' + umAbs(H.it), 'IT' + S.grade + ' = ' + umAbs(S.it), 'µm');
    return h + '</table></div>';
  }

  /* ── Diagramma zone di tolleranza: asse verticale in µm, altezze calcolate (in scala) ── */
  function niceStep(span) {
    var raw = span / 6, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function diagramGeom(zones) {
    var lo = 0, hi = 0;
    zones.forEach(function (z) { lo = Math.min(lo, z.lo); hi = Math.max(hi, z.up); });
    var step = niceStep(Math.max(hi - lo, 1));
    var amin = Math.floor(lo / step - 1e-9) * step, amax = Math.ceil(hi / step + 1e-9) * step;
    if (amin === lo && lo < 0) amin -= step;
    if (amax === hi && hi > 0) amax += step;
    var Y0 = 28, PH = 250;
    return { step: step, amin: amin, amax: amax, Y0: Y0, PH: PH, pxPerUm: PH / (amax - amin),
             y: function (v) { return Y0 + (amax - v) * PH / (amax - amin); } };
  }
  function diagram(zones) {
    if (!zones.length) return '';
    var g = diagramGeom(zones), W = 660, H = 320, X0 = 78, X1 = 640, s = '';
    s += '<svg class="tol-diagram" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img">';
    for (var v = g.amin; v <= g.amax + 1e-9; v += g.step) {
      var vv = Math.round(v * 1000) / 1000, yy = g.y(vv);
      if (Math.abs(vv) < 1e-9) continue;
      s += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + yy.toFixed(2) + '" y2="' + yy.toFixed(2) + '" stroke="var(--border)" stroke-width="1"/>';
      s += '<text x="' + (X0 - 8) + '" y="' + (yy + 3.5).toFixed(2) + '" text-anchor="end" font-size="10" fill="var(--text-faint)">' + um(vv) + '</text>';
    }
    var slots = zones.length === 2 ? [[170, 320], [400, 550]] : [[285, 435]];
    zones.forEach(function (z, i) {
      var x0 = slots[i][0], x1 = slots[i][1], yt = g.y(z.up), yb = g.y(z.lo), isH = z.kind === 'hole';
      var stroke = isH ? 'var(--blue)' : 'var(--amber-dark)', fill = isH ? 'var(--blue-dim)' : 'var(--amber-dim)', tc = isH ? 'var(--blue-dark)' : 'var(--amber-dark)';
      s += '<rect data-zone="' + z.kind + '" x="' + x0 + '" y="' + yt.toFixed(3) + '" width="' + (x1 - x0) + '" height="' + (yb - yt).toFixed(3) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/>';
      var lx = isH ? x0 - 6 : x1 + 6, anchor = isH ? 'end' : 'start';
      s += '<text x="' + lx + '" y="' + (yt - 3).toFixed(2) + '" text-anchor="' + anchor + '" font-size="11" font-weight="700" fill="' + tc + '">' + um(z.up) + '</text>';
      s += '<text x="' + lx + '" y="' + (yb + 11).toFixed(2) + '" text-anchor="' + anchor + '" font-size="11" font-weight="700" fill="' + tc + '">' + um(z.lo) + '</text>';
      var cy = (yt + yb) / 2, inside = (yb - yt) >= 16;
      s += '<text x="' + ((x0 + x1) / 2) + '" y="' + (inside ? cy + 4.5 : (z.up + z.lo >= 0 ? yt - 16 : yb + 25)).toFixed(2) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + tc + '">' + z.letter + z.grade + '</text>';
    });
    var y0 = g.y(0);
    s += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y0.toFixed(2) + '" y2="' + y0.toFixed(2) + '" stroke="var(--text)" stroke-width="1.6"/>';
    s += '<text x="' + (X0 - 8) + '" y="' + (y0 + 3.5).toFixed(2) + '" text-anchor="end" font-size="11" font-weight="700" fill="var(--text)">0</text>';
    s += '<text x="' + (X0 - 8) + '" y="14" text-anchor="end" font-size="10" fill="var(--text-faint)">µm</text>';
    s += '<text x="' + X0 + '" y="' + (H - 8) + '" font-size="9.5" fill="var(--text-faint)">' + esc(t('scale').replace('{s}', umAbs(g.step))) + '</text>';
    return s + '</svg>';
  }

  /* ── DISEGNO DELL'ACCOPPIAMENTO: sezione assiale di albero e foro, con le zone di tolleranza e il gioco/interferenza.
     Geometria calcolata: Ø nominale = DPX px; ogni scostamento sposta il bordo di dev/2 (è un diametro) × s px/µm,
     con s scelto perché il più grande scostamento valga 28 px. L'ingrandimento rispetto al vero è dichiarato nel disegno. ── */
  function fitDrawGeom(H, S, D) {
    var DPX = 150, CY = 150, X0 = 120, X1 = 480, m = 1;
    [H, S].forEach(function (z) { if (z) m = Math.max(m, Math.abs(z.up), Math.abs(z.lo)); });
    var s = 28 / m, truePx = DPX / (D * 1000), k = s / truePx;
    function yTop(dev) { return CY - (DPX / 2 + dev * s / 2); }
    return { DPX: DPX, CY: CY, X0: X0, X1: X1, s: s, k: k, yTop: yTop,
             hole: H ? { max: yTop(H.up), min: yTop(H.lo) } : null, shaft: S ? { max: yTop(S.up), min: yTop(S.lo) } : null };
  }
  function fitDrawing(H, S, D) {
    if (!H && !S) return '';
    var g = fitDrawGeom(H, S, D), W = 660, HH = 300, o = '', CY = g.CY, X0 = g.X0, X1 = g.X1, f2 = function (v) { return v.toFixed(2); };
    o += '<svg class="tol-fitdraw" viewBox="0 0 ' + W + ' ' + HH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (lang === 'it' ? 'Sezione albero e foro' : 'Shaft and hole section') + '">';
    var HALO = ' paint-order="stroke" stroke="var(--surface)" stroke-width="3" stroke-linejoin="round"';   /* alone chiaro: leggibile anche sul tratteggio */
    function lbl(x, y, anchor, size, color, txt, bold) { return '<text x="' + f2(x) + '" y="' + f2(y) + '" text-anchor="' + anchor + '" font-size="' + size + '"' + (bold ? ' font-weight="700"' : '') + ' fill="' + color + '"' + HALO + '>' + txt + '</text>'; }
    function twoLabels(x, anchor, yA, yB, color, tA, tB) { var ya = yA + 4, yb = Math.max(yB + 4, ya + 13); return lbl(x, ya, anchor, 10.5, color, tA, true) + lbl(x, yb, anchor, 10.5, color, tB, true); }
    o += '<defs><pattern id="tolHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--blue-dark)" stroke-width="1" opacity=".55"/></pattern>' +
         '<pattern id="tolHatchS" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--amber-dark)" stroke-width="1" opacity=".55"/></pattern></defs>';
    var mirror = function (y) { return 2 * CY - y; };
    if (g.hole) {
      /* materiale del pezzo forato: sicuramente presente oltre il foro MASSIMO; forse presente nella zona di tolleranza (tra max e min) */
      o += '<rect x="' + X0 + '" y="22" width="' + (X1 - X0) + '" height="' + f2(g.hole.max - 22) + '" fill="url(#tolHatch)" stroke="var(--blue-dark)" stroke-width="1.2"/>';
      o += '<rect x="' + X0 + '" y="' + f2(mirror(g.hole.max)) + '" width="' + (X1 - X0) + '" height="' + f2(HH - 22 - mirror(g.hole.max)) + '" fill="url(#tolHatch)" stroke="var(--blue-dark)" stroke-width="1.2"/>';
      o += '<rect x="' + X0 + '" y="' + f2(g.hole.max) + '" width="' + (X1 - X0) + '" height="' + f2(g.hole.min - g.hole.max) + '" fill="var(--blue-dim)" stroke="var(--blue)" stroke-width="1" stroke-dasharray="4 3"/>';
      o += '<rect x="' + X0 + '" y="' + f2(mirror(g.hole.min)) + '" width="' + (X1 - X0) + '" height="' + f2(g.hole.min - g.hole.max) + '" fill="var(--blue-dim)" stroke="var(--blue)" stroke-width="1" stroke-dasharray="4 3"/>';
      o += twoLabels(X0 - 8, 'end', g.hole.max, g.hole.min, 'var(--blue-dark)', (H.letter + H.grade) + ' max ' + um(H.up), 'min ' + um(H.lo));
    }
    if (g.shaft) {
      var xs0 = g.hole ? X0 - 70 : X0, xs1 = g.hole ? X1 + 70 : X1;
      /* albero: sicuramente presente fino al MINIMO; forse presente nella zona di tolleranza (tra min e max) */
      o += '<rect x="' + xs0 + '" y="' + f2(g.shaft.min) + '" width="' + (xs1 - xs0) + '" height="' + f2(mirror(g.shaft.min) - g.shaft.min) + '" fill="url(#tolHatchS)" stroke="var(--amber-dark)" stroke-width="1.2"/>';
      o += '<rect x="' + xs0 + '" y="' + f2(g.shaft.max) + '" width="' + (xs1 - xs0) + '" height="' + f2(g.shaft.min - g.shaft.max) + '" fill="var(--amber-dim)" stroke="var(--amber-dark)" stroke-width="1" stroke-dasharray="4 3"/>';
      o += '<rect x="' + xs0 + '" y="' + f2(mirror(g.shaft.min)) + '" width="' + (xs1 - xs0) + '" height="' + f2(g.shaft.min - g.shaft.max) + '" fill="var(--amber-dim)" stroke="var(--amber-dark)" stroke-width="1" stroke-dasharray="4 3"/>';
      o += twoLabels(xs1 + 8, 'start', g.shaft.max, g.shaft.min, 'var(--amber-dark)', (S.letter + S.grade) + ' max ' + um(S.up), 'min ' + um(S.lo));
    }
    /* asse e linea dello zero (Ø nominale) */
    o += '<line x1="30" x2="' + (W - 30) + '" y1="' + CY + '" y2="' + CY + '" stroke="var(--text-faint)" stroke-width="1" stroke-dasharray="12 4 2 4"/>';
    var y0 = g.yTop(0);
    o += '<line x1="' + (X0 - 4) + '" x2="' + (X1 + 4) + '" y1="' + f2(y0) + '" y2="' + f2(y0) + '" stroke="var(--text)" stroke-width="1.4"/>';
    o += lbl(X0 + 6, y0 - 4, 'start', 10, 'var(--text)', 'Ø' + esc(num(D, 3).replace(/[.,]?0+$/, '')) + ' = 0', true);
    /* gioco / interferenza al bordo superiore: fra albero MAX e foro MIN (caso peggiore) e fra albero MIN e foro MAX (caso migliore) */
    if (g.hole && g.shaft) {
      var f = fit(D, H, S), xm = X1 + 22;
      var yA = g.shaft.max, yB = g.hole.min, top = Math.min(yA, yB), h = Math.abs(yA - yB), inter = g.shaft.max < g.hole.min;
      if (h > 0.5) o += '<rect x="' + X0 + '" y="' + f2(top) + '" width="' + (X1 - X0) + '" height="' + f2(h) + '" fill="' + (inter ? 'var(--red)' : 'var(--green)') + '" opacity=".35"/>';
      var lblTxt = inter ? ((lang === 'it' ? 'interferenza max ' : 'max interference ') + umAbs(f.intMax) + ' µm') : ((lang === 'it' ? 'gioco min ' : 'min clearance ') + umAbs(f.clrMin) + ' µm');
      o += lbl((X0 + X1) / 2, h >= 14 ? top + h / 2 + 4 : top + h + 12, 'middle', 10.5, inter ? 'var(--red-dark)' : 'var(--green-dark)', lblTxt, true);
      var t2 = f.type === 'clearance' ? (lang === 'it' ? 'gioco max ' : 'max clearance ') + umAbs(f.clrMax) + ' µm' : (f.type === 'interference' ? (lang === 'it' ? 'interferenza min ' : 'min interference ') + umAbs(f.intMin) + ' µm' : (lang === 'it' ? 'gioco max ' : 'max clearance ') + umAbs(f.clrMax) + ' µm');
      var yb2 = mirror(top) - (h >= 14 ? h / 2 - 4 : -12);
      o += lbl((X0 + X1) / 2, yb2, 'middle', 10.5, 'var(--text-muted)', t2, false);
    }
    o += '<text x="30" y="' + (HH - 8) + '" font-size="9.5" fill="var(--text-faint)">' + (lang === 'it' ? 'sezione assiale · scostamenti ingranditi ×' : 'axial section · deviations magnified ×') + Math.round(g.k) + ' · ' + (lang === 'it' ? 'tratteggio = materiale certo · fascia chiara = zona di tolleranza · linea 0 = Ø nominale' : 'hatch = certain material · light band = tolerance zone · line 0 = nominal Ø') + '</text>';
    return o + '</svg>';
  }
  var FITIMG = { clearance: 'img/fit-gioco.webp', transition: 'img/fit-incerto.webp', interference: 'img/fit-forzato.webp' };
  function fitImg(type, cls) { return '<img class="tol-fitimg ' + (cls || '') + '" src="' + FITIMG[type] + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'; }
  /* ── DISEGNO FOTOGRAFICO dell'accoppiamento (v3.7): la foto generata dall'utente (img/sezione.webp, 1802×873) è tagliata in tre strisce
     orizzontali — blocco superiore (righe 0–164), albero (righe 288–576 dentro il blocco, 235–632 alle estremità), blocco inferiore (697–872) —
     e ogni striscia viene spostata/scalata secondo le stesse quote di fitDrawGeom: il bordo del blocco sta sulla linea del foro MASSIMO,
     l'albero è alto quanto il suo diametro MINIMO. Le fasce colorate in mezzo sono dipinte dall'app, non prese dalla foto: così i colori
     e le distanze sono quelli calcolati. Ø nominale = 288 px (l'albero della foto), scostamento più grande = 72 px, ingrandimento dichiarato. ── */
  var PH = { W: 1802, H: 873, CY: 432, DPX: 288, A: [0, 165], B: [288, 576], Bend: [235, 632], C: [697, 873], X0: 320, X1: 1405, MAXPX: 72 };
  var photoReady = false, photoImg = null;
  function photoLayout(H, S, D) {
    var m = 1; [H, S].forEach(function (z) { if (z) m = Math.max(m, Math.abs(z.up), Math.abs(z.lo)); });
    var s = PH.MAXPX / m, truePx = PH.DPX / (D * 1000), k = s / truePx;
    function yTop(dev) { return PH.CY - (PH.DPX / 2 + dev * s / 2); }
    var yHmax = H ? yTop(H.up) : yTop(0), yHmin = H ? yTop(H.lo) : yTop(0), ySmax = S ? yTop(S.up) : yTop(0), ySmin = S ? yTop(S.lo) : yTop(0);
    return { s: s, k: k, yTop: yTop, yHmax: yHmax, yHmin: yHmin, ySmax: ySmax, ySmin: ySmin,
             dyA: yHmax - PH.A[1], dyC: (2 * PH.CY - yHmax) - PH.C[0], shaftScale: (PH.CY - ySmin) / (PH.DPX / 2) };
  }
  function fitDrawingPhoto(H, S, D) {
    var g = photoLayout(H, S, D), W = PH.W, HH = PH.H, CY = PH.CY, X0 = PH.X0, X1 = PH.X1, o = '', f2 = function (v) { return v.toFixed(2); };
    var mirror = function (y) { return 2 * CY - y; }, href = 'img/sezione.webp';
    var HALO = ' paint-order="stroke" stroke="#fff" stroke-width="9" stroke-linejoin="round"', FS = 34;
    function lbl(x, y, anchor, size, color, txt, bold) { return '<text x="' + f2(x) + '" y="' + f2(y) + '" text-anchor="' + anchor + '" font-size="' + size + '"' + (bold ? ' font-weight="700"' : '') + ' fill="' + color + '"' + HALO + '>' + txt + '</text>'; }
    function twoLabels(x, anchor, yA, yB, color, tA, tB) { var ya = yA + 12, yb = Math.max(yB + 12, ya + 40); return lbl(x, ya, anchor, FS, color, tA, true) + lbl(x, yb, anchor, FS, color, tB, true); }
    o += '<svg class="tol-fitdraw tol-fitdraw-photo" viewBox="0 0 ' + W + ' ' + HH + '" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="img" aria-label="' + (lang === 'it' ? 'Sezione albero e foro' : 'Shaft and hole section') + '">';
    o += '<defs><linearGradient id="phBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9093"/><stop offset="1" stop-color="#b9babd"/></linearGradient>' +
         '<linearGradient id="phBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fd6"/><stop offset=".5" stop-color="#7fb2ff"/><stop offset="1" stop-color="#2f6fd6"/></linearGradient>' +
         '<linearGradient id="phAmber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8790f"/><stop offset=".5" stop-color="#f2c04a"/><stop offset="1" stop-color="#b8790f"/></linearGradient>' +
         '<linearGradient id="phGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e8b3e"/><stop offset=".5" stop-color="#8fe08a"/><stop offset="1" stop-color="#2e8b3e"/></linearGradient>' +
         '<linearGradient id="phRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3261e"/><stop offset=".5" stop-color="#ff7a70"/><stop offset="1" stop-color="#b3261e"/></linearGradient>' +
         '<clipPath id="phA"><rect x="0" y="' + PH.A[0] + '" width="' + W + '" height="' + (PH.A[1] - PH.A[0]) + '"/></clipPath>' +
         '<clipPath id="phC"><rect x="0" y="' + PH.C[0] + '" width="' + W + '" height="' + (PH.C[1] - PH.C[0]) + '"/></clipPath>' +
         '<clipPath id="phB"><rect x="' + X0 + '" y="' + PH.B[0] + '" width="' + (X1 - X0) + '" height="' + (PH.B[1] - PH.B[0]) + '"/><rect x="0" y="' + PH.Bend[0] + '" width="' + X0 + '" height="' + (PH.Bend[1] - PH.Bend[0]) + '"/><rect x="' + X1 + '" y="' + PH.Bend[0] + '" width="' + (W - X1) + '" height="' + (PH.Bend[1] - PH.Bend[0]) + '"/></clipPath></defs>';
    o += '<rect x="0" y="0" width="' + W + '" height="' + HH + '" fill="url(#phBg)"/>';
    var img = '<image href="' + href + '" xlink:href="' + href + '" x="0" y="0" width="' + W + '" height="' + HH + '" preserveAspectRatio="none"/>';
    /* blocco sotto e blocco sopra: traslati perché il bordo del foro stia sulla linea del foro massimo */
    o += '<g transform="translate(0 ' + f2(g.dyC) + ')" clip-path="url(#phC)">' + img + '</g>';
    o += '<g transform="translate(0 ' + f2(g.dyA) + ')" clip-path="url(#phA)">' + img + '</g>';
    /* fasce dipinte: zona foro (blu), gioco (verde) o interferenza (rosso), zona albero (ambra) — sopra e specchiate sotto */
    function band(y1, y2, fill, op) { var a = Math.min(y1, y2), h = Math.abs(y2 - y1); if (h < 0.5) return ''; var ex = op ? ' opacity="' + op + '"' : ''; return '<rect x="' + X0 + '" y="' + f2(a) + '" width="' + (X1 - X0) + '" height="' + f2(h) + '" fill="' + fill + '"' + ex + '/><rect x="' + X0 + '" y="' + f2(mirror(a) - h) + '" width="' + (X1 - X0) + '" height="' + f2(h) + '" fill="' + fill + '"' + ex + '/>'; }
    if (H) o += band(g.yHmax, g.yHmin, 'url(#phBlue)');
    if (S) o += band(g.ySmax, g.ySmin, 'url(#phAmber)');
    var inter = false, f = null;
    /* gioco: verde pieno nello spazio libero · interferenza: rosso trasparente SOPRA le fasce, così zona foro e zona albero restano leggibili */
    if (H && S) { f = fit(D, H, S); inter = g.ySmax < g.yHmin; o += inter ? band(g.yHmin, g.ySmax, 'url(#phRed)', '.6') : band(g.yHmin, g.ySmax, 'url(#phGreen)'); }
    /* albero: scalato verticalmente attorno all'asse perché sia alto quanto il diametro MINIMO */
    o += '<g transform="translate(0 ' + CY + ') scale(1 ' + f2(g.shaftScale) + ') translate(0 ' + (-CY) + ')" clip-path="url(#phB)">' + img + '</g>';
    /* asse e linea dello zero */
    o += '<line x1="20" x2="' + (W - 20) + '" y1="' + CY + '" y2="' + CY + '" stroke="#222" stroke-width="2" stroke-dasharray="26 8 4 8" opacity=".7"/>';
    var y0 = g.yTop(0);
    o += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + f2(y0) + '" y2="' + f2(y0) + '" stroke="#111" stroke-width="2.5"/>';
    o += lbl(X0 + 60, y0 - 10, 'start', FS, '#111', 'Ø' + esc(num(D, 3).replace(/[.,]?0+$/, '')) + ' = 0', true);
    if (H) o += twoLabels(X0 - 14, 'end', g.yHmax, g.yHmin, '#1a4b9c', (H.letter + H.grade) + ' max ' + um(H.up), 'min ' + um(H.lo));
    if (S) o += twoLabels(W - 14, 'end', g.ySmax, g.ySmin, '#8a5a06', (S.letter + S.grade) + ' max ' + um(S.up), 'min ' + um(S.lo));
    if (H && S) {
      var top = Math.min(g.yHmin, g.ySmax), h = Math.abs(g.yHmin - g.ySmax), col = inter ? '#8f1d16' : '#1f6b2b';
      var t1 = inter ? ((lang === 'it' ? 'interferenza max ' : 'max interference ') + umAbs(f.intMax) + ' µm') : ((lang === 'it' ? 'gioco min ' : 'min clearance ') + umAbs(f.clrMin) + ' µm');
      var t2 = f.type === 'clearance' ? (lang === 'it' ? 'gioco max ' : 'max clearance ') + umAbs(f.clrMax) + ' µm' : (f.type === 'interference' ? (lang === 'it' ? 'interferenza min ' : 'min interference ') + umAbs(f.intMin) + ' µm' : (lang === 'it' ? 'gioco max ' : 'max clearance ') + umAbs(f.clrMax) + ' µm');
      o += lbl((X0 + X1) / 2, h >= 44 ? top + h / 2 + 12 : top + h + 38, 'middle', FS, col, t1, true);
      o += lbl((X0 + X1) / 2, mirror(top) - (h >= 44 ? h / 2 - 12 : -38), 'middle', FS, '#222', t2, true);
    }
    o += lbl(20, HH - 16, 'start', 24, '#333', (lang === 'it' ? 'scostamenti ingranditi ×' : 'deviations magnified ×') + Math.round(g.k) + ' · ' + (lang === 'it' ? 'blu foro · ambra albero · verde gioco · rosso interferenza · linea 0 = Ø nominale' : 'blue hole · amber shaft · green clearance · red interference · line 0 = nominal Ø'), false);
    return o + '</svg>';
  }
  function preloadPhoto() {
    if (photoImg) return; photoImg = new Image();
    photoImg.onload = function () { photoReady = true; if (root) render(); };
    photoImg.onerror = function () { photoReady = false; };
    photoImg.src = 'img/sezione.webp';
  }
  /* ── DISEGNO QUOTATO (v6.5): una tavola da stampare, salvare come immagine o allegare al Rapporto.
     Unità del disegno = mm sul foglio: largo 180 mm, cioè un A4 verticale con 15 mm di margine stampato al 100 %.
     Sopra: foro (boccola in sezione) e albero in SCALA NORMALIZZATA (2:1, 1:2 …) scelta perché il Ø stia entro 41 mm; il Ø è in scala,
     spessore e lunghezza della boccola (1,6 × Ø e 1,2 × Ø) sono proporzioni indicative e il disegno lo dice.
     Sotto: le zone di tolleranza con un ingrandimento a sua volta normalizzato (1 µm = k mm), le frecce dei due giochi o interferenze
     estremi (foro min − albero max e foro max − albero min) e il cartiglio con i limiti. Colori fissi (non le variabili del tema) perché
     la stessa stringa SVG diventa anche immagine PNG. ── */
  var DIMC = { ink: '#15110c', faint: '#6c6863', blue: '#006bbd', blueDim: '#d8eeff', blueDark: '#00386e', amberDim: '#fee3c5', amberDark: '#7b4300', green: '#00814a', red: '#c92f33' };
  var DIM_SC = [50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02], DIM_K = [5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];
  function dimScaleTxt(sc) { return sc >= 1 ? sc + ':1' : '1:' + Math.round(1 / sc); }
  function dimGeom(H, S, D) {
    var sc = DIM_SC[DIM_SC.length - 1], k = DIM_K[DIM_K.length - 1], lo = 0, hi = 0, i;
    for (i = 0; i < DIM_SC.length; i++) if (D * DIM_SC[i] <= 41 + 1e-9) { sc = DIM_SC[i]; break; }
    [H, S].forEach(function (z) { if (z) { lo = Math.min(lo, z.lo); hi = Math.max(hi, z.up); } });
    var span = Math.max(hi - lo, 0.1);
    for (i = 0; i < DIM_K.length; i++) if (span * DIM_K[i] <= 42 + 1e-9) { k = DIM_K[i]; break; }
    var r1 = function (v) { return Math.round(v * 10) / 10; };
    /* a = foro min − albero max (≥ 0 gioco minimo, < 0 interferenza massima); b = foro max − albero min (≥ 0 gioco massimo, < 0 interferenza minima) */
    return { sc: sc, k: k, lo: lo, hi: hi, Y0: 110, y: function (v) { return 110 + (hi - v) * k; },
             a: (H && S) ? r1(H.lo - S.up) : null, b: (H && S) ? r1(H.up - S.lo) : null };
  }
  function dimGapTxt(v, first) {
    var it = lang === 'it';
    if (first) return (v >= 0 ? (it ? 'gioco min ' : 'min clearance ') : (it ? 'interferenza max ' : 'max interference ')) + umAbs(Math.abs(v)) + ' µm';
    return (v >= 0 ? (it ? 'gioco max ' : 'max clearance ') : (it ? 'interferenza min ' : 'min interference ')) + umAbs(Math.abs(v)) + ' µm';
  }
  function dimDevMm(v, half) { return v === 0 ? '0' : (v > 0 ? '+' : '−') + num(Math.abs(v) / 1000, half ? 4 : 3); }
  /* v6.8: simbolo del metodo di proiezione E (primo diedro, ISO 5456-2, quello europeo): tronco di cono con la base piccola a sinistra,
     a destra la vista da sinistra (due cerchi). Centro (cx, cy), cerchio grande Ø5, piccolo Ø2,5, lunghezza 5 (proporzioni della norma con h = 2,5). */
  function dimProjE(cx, cy) {
    var d = 5, dd = 2.5, L = 5, g = 2.5, x0 = cx - (L + g + d) / 2, xc = x0 + L + g + d / 2, w = ' fill="none" stroke="' + DIMC.ink + '" stroke-width="0.25"', ax = ' stroke="' + DIMC.ink + '" stroke-width="0.18" stroke-dasharray="2 0.6 0.4 0.6"';
    return '<g data-dimproj="E"><path d="M' + x0 + ' ' + (cy - dd / 2) + 'L' + (x0 + L) + ' ' + (cy - d / 2) + 'L' + (x0 + L) + ' ' + (cy + d / 2) + 'L' + x0 + ' ' + (cy + dd / 2) + 'Z"' + w + '/>' +
           '<circle cx="' + xc + '" cy="' + cy + '" r="' + d / 2 + '"' + w + '/><circle cx="' + xc + '" cy="' + cy + '" r="' + dd / 2 + '"' + w + '/>' +
           '<line x1="' + (x0 - 1) + '" y1="' + cy + '" x2="' + (xc + d / 2 + 1) + '" y2="' + cy + '"' + ax + '/><line x1="' + xc + '" y1="' + (cy - d / 2 - 1) + '" x2="' + xc + '" y2="' + (cy + d / 2 + 1) + '"' + ax + '/></g>';
  }
  /* v6.8: campi del cartiglio scritti dall'utente (N. disegno, Rev., Disegnato da), ricordati sul dispositivo; vuoti = da compilare a mano */
  var dimCI = null;
  function dimInfo() {
    if (!dimCI) { dimCI = { num: '', rev: '', by: '' }; try { var j = JSON.parse(localStorage.getItem('tolIso.dimCI') || '{}'); ['num', 'rev', 'by'].forEach(function (k) { if (typeof j[k] === 'string') dimCI[k] = j[k].slice(0, 40); }); } catch (e) {} }
    return dimCI;
  }
  function dimInfoSet(k, v) { dimInfo()[k] = String(v || '').slice(0, 40); try { localStorage.setItem('tolIso.dimCI', JSON.stringify(dimCI)); } catch (e) {} }
  function dimDrawing(H, S, D) {
    if (!H && !S) return '';
    var it = lang === 'it', g = dimGeom(H, S, D), W = 180, HH = 200, cy = 48, o = '', f2 = function (v) { return (Math.round(v * 100) / 100).toString(); };
    var FONT = ' font-family="Helvetica, Arial, sans-serif"';
    function tx(x, y, txt, size, color, anchor, bold, extra) { return '<text x="' + f2(x) + '" y="' + f2(y) + '" font-size="' + size + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + (bold ? ' font-weight="700"' : '') + ' fill="' + color + '"' + (extra || '') + '>' + txt + '</text>'; }
    function ln(x1, y1, x2, y2, color, w, extra) { return '<line x1="' + f2(x1) + '" y1="' + f2(y1) + '" x2="' + f2(x2) + '" y2="' + f2(y2) + '" stroke="' + color + '" stroke-width="' + w + '"' + (extra || '') + '/>'; }
    function rc(x, y, w, h, fill, stroke, sw, extra) { return '<rect x="' + f2(x) + '" y="' + f2(y) + '" width="' + f2(w) + '" height="' + f2(Math.max(h, 0.25)) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + (extra || '') + '/>'; }
    var HALO = ' paint-order="stroke" stroke="#fff" stroke-width="0.9" stroke-linejoin="round"', AX = ' stroke-dasharray="6 1.2 1 1.2"';
    var MK = {}; MK[DIMC.blue] = 'b'; MK[DIMC.amberDark] = 'a'; MK[DIMC.green] = 'g'; MK[DIMC.red] = 'r';
    function dimV(x, y1, y2, color) { var m = 'url(#tolDimA' + (MK[color] || 'b') + ')'; return Math.abs(y2 - y1) > 0.4 ? ln(x, Math.min(y1, y2) + 0.15, x, Math.max(y1, y2) - 0.15, color, 0.25, ' marker-start="' + m + '" marker-end="' + m + '"') : ''; }
    /* testo lungo la linea di quota, ruotato come nei disegni (si legge da destra); omesso se non ci sta: la quota resta sotto il pezzo */
    function rotLbl(xBase, len, txt) { var w = txt.length * 0.6 * 3.5; return w <= len - 2 ? tx(xBase, cy, txt, 3.5, DIMC.ink, 'middle', true, ' transform="rotate(-90 ' + f2(xBase) + ' ' + cy + ')"' + HALO) : ''; }
    var dTxt = 'Ø' + esc(fmtD(D)), q = dTxt + ' ' + (H ? H.letter + H.grade : '') + (H && S ? '/' : '') + (S ? S.letter + S.grade : '');
    o += '<svg class="tol-dimsvg" xmlns="http://www.w3.org/2000/svg" width="' + W + 'mm" height="' + HH + 'mm" viewBox="0 0 ' + W + ' ' + HH + '" role="img" aria-label="' + (it ? 'Disegno quotato ' : 'Dimensioned drawing ') + q + '"' + FONT + '>';
    o += '<defs>' + [['b', DIMC.blue], ['a', DIMC.amberDark], ['g', DIMC.green], ['r', DIMC.red]].map(function (m) { return '<marker id="tolDimA' + m[0] + '" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="2.4" markerHeight="2.4" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 1.6L10 5L0 8.4Z" fill="' + m[1] + '"/></marker>'; }).join('') +
         '<pattern id="tolDimH" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="1.6" stroke="' + DIMC.blueDark + '" stroke-width="0.25"/></pattern></defs>';
    o += '<rect x="0" y="0" width="' + W + '" height="' + HH + '" fill="#fff"/>';
    o += tx(4, 7, (it ? 'Disegno quotato · scala ' : 'Dimensioned drawing · scale ') + dimScaleTxt(g.sc) + (it ? ' (A4 stampato al 100 %)' : ' (A4 printed at 100 %)'), 3.5, DIMC.ink, 'start', true);
    o += tx(176, 7, q, 3.5, DIMC.ink, 'end', true);
    /* ─ sezione ─ */
    var cols = (H && S) ? [50, 130] : [90], ci = 0, yL = cy + 37.5;  /* v6.6: 1,5 mm in più, la parete del foro a Ø×scala = 41 non tocca la scritta (Davide) */
    if (H) {
      var cx = cols[ci++], w = 1.2 * D * g.sc, hb = D * g.sc / 2, ho = 1.6 * D * g.sc / 2, x0 = cx - w / 2;
      o += rc(x0, cy - ho, w, ho - hb, 'url(#tolDimH)', DIMC.blueDark, 0.5) + rc(x0, cy + hb, w, ho - hb, 'url(#tolDimH)', DIMC.blueDark, 0.5);
      o += ln(x0 - 4, cy, x0 + w + 4, cy, DIMC.faint, 0.25, AX);
      o += dimV(cx, cy - hb, cy + hb, DIMC.blue) + rotLbl(cx - 0.9, 2 * hb, dTxt + ' ' + H.letter + H.grade);
      var hh = isHalf(H);
      o += tx(cx, yL, (it ? 'Foro ' : 'Hole ') + dTxt + ' ' + H.letter + H.grade, 3.5, DIMC.blueDark, 'middle', true);
      o += tx(cx, yL + 5, '(' + dimDevMm(H.up, hh) + ' / ' + dimDevMm(H.lo, hh) + ')', 3.5, DIMC.blueDark, 'middle');
      o += tx(cx, yL + 10, mm(H.min, hh) + ' – ' + mm(H.max, hh), 3.5, DIMC.ink, 'middle');
    }
    if (S) {
      var cx2 = cols[ci++], w2 = 1.2 * D * g.sc, hs = D * g.sc / 2, x2 = cx2 - w2 / 2, xd = x2 + w2 + 5;
      o += rc(x2, cy - hs, w2, 2 * hs, DIMC.amberDim, DIMC.amberDark, 0.5);
      o += ln(x2 - 4, cy, x2 + w2 + 4, cy, DIMC.faint, 0.25, AX);
      o += ln(x2 + w2 + 0.6, cy - hs, xd + 1.5, cy - hs, DIMC.faint, 0.25) + ln(x2 + w2 + 0.6, cy + hs, xd + 1.5, cy + hs, DIMC.faint, 0.25);
      o += dimV(xd, cy - hs, cy + hs, DIMC.amberDark) + rotLbl(xd + 3.3, 2 * hs, dTxt + ' ' + S.letter + S.grade);
      var hs2 = isHalf(S);
      o += tx(cx2, yL, (it ? 'Albero ' : 'Shaft ') + dTxt + ' ' + S.letter + S.grade, 3.5, DIMC.amberDark, 'middle', true);
      o += tx(cx2, yL + 5, '(' + dimDevMm(S.up, hs2) + ' / ' + dimDevMm(S.lo, hs2) + ')', 3.5, DIMC.amberDark, 'middle');
      o += tx(cx2, yL + 10, mm(S.min, hs2) + ' – ' + mm(S.max, hs2), 3.5, DIMC.ink, 'middle');
    }
    o += ln(4, 100, 176, 100, '#c1bdb7', 0.25);
    /* ─ particolare: zone di tolleranza ─ */
    var kTxt = (g.k >= 0.01 ? num(g.k, g.k >= 1 ? 0 : (g.k >= 0.1 ? 1 : 2)) : num(g.k, 3)).replace(/([.,]\d*?)0+$/, '$1').replace(/[.,]$/, '');
    o += tx(4, 106, (it ? 'Zone di tolleranza · 1 µm = ' : 'Tolerance zones · 1 µm = ') + kTxt + ' mm (' + (it ? 'ingrandimento ×' : 'magnified ×') + Math.round(g.k * 1000) + ')', 3.5, DIMC.ink, 'start', true);
    var yz = g.y(0), zx = (H && S) ? { h: [44, 66], s: [78, 100] } : { h: [56, 78], s: [56, 78] }, bottom = g.y(g.lo);
    /* linee di richiamo verso le frecce (sotto i rettangoli) */
    if (H && S) {
      o += ln(zx.h[1], g.y(H.lo), 118, g.y(H.lo), DIMC.faint, 0.25, ' stroke-dasharray="0.8 0.8"') + ln(zx.s[1], g.y(S.up), 118, g.y(S.up), DIMC.faint, 0.25, ' stroke-dasharray="0.8 0.8"');
      o += ln(zx.h[1], g.y(H.up), 128, g.y(H.up), DIMC.faint, 0.25, ' stroke-dasharray="0.8 0.8"') + ln(zx.s[1], g.y(S.lo), 128, g.y(S.lo), DIMC.faint, 0.25, ' stroke-dasharray="0.8 0.8"');
    }
    o += ln(8, yz, (H && S) ? 106 : 100, yz, DIMC.ink, 0.5) + tx(8, yz - 1.2 < 110.5 ? yz + 4.2 : yz - 1.2, '0 = ' + dTxt, 3.5, DIMC.ink, 'start', true);
    if (H) o += rc(zx.h[0], g.y(H.up), zx.h[1] - zx.h[0], g.y(H.lo) - g.y(H.up), DIMC.blueDim, DIMC.blue, 0.25, ' data-dimzone="hole"');
    if (S) o += rc(zx.s[0], g.y(S.up), zx.s[1] - zx.s[0], g.y(S.lo) - g.y(S.up), DIMC.amberDim, DIMC.amberDark, 0.25, ' data-dimzone="shaft"');
    var yLab = Math.max(bottom, yz) + 5;
    if (H) o += tx((zx.h[0] + zx.h[1]) / 2, yLab, (it ? 'foro ' : 'hole ') + H.letter + H.grade, 3.5, DIMC.blueDark, 'middle', true) + tx((zx.h[0] + zx.h[1]) / 2, yLab + 4.6, um(H.up) + ' / ' + um(H.lo) + ' µm', 3.5, DIMC.blueDark, 'middle');
    if (S) { var sx = (zx.s[0] + zx.s[1]) / 2, sy = yLab; o += tx(sx, sy, (it ? 'albero ' : 'shaft ') + S.letter + S.grade, 3.5, DIMC.amberDark, 'middle', true) + tx(sx, sy + 4.6, um(S.up) + ' / ' + um(S.lo) + ' µm', 3.5, DIMC.amberDark, 'middle'); }
    if (H && S) {
      var ca = g.a >= 0 ? DIMC.green : DIMC.red, cb = g.b >= 0 ? DIMC.green : DIMC.red;
      o += dimV(116, g.y(H.lo), g.y(S.up), ca) + dimV(126, g.y(H.up), g.y(S.lo), cb);
      var ya = (g.y(H.lo) + g.y(S.up)) / 2 + 1.1, yb = (g.y(H.up) + g.y(S.lo)) / 2 + 1.1;
      /* scritte vicine: quella della freccia lunga (b) sale verso la sua estremità alta, così resta accanto alla sua freccia */
      if (Math.abs(ya - yb) < 5.2) { var bTop = Math.min(g.y(H.up), g.y(S.lo)) + 3.6; if (ya - bTop >= 5.2) yb = bTop; else if (ya <= yb) yb = ya + 5.2; else ya = yb + 5.2; }
      o += tx(131, ya, dimGapTxt(g.a, true), 3.5, ca, 'start', true) + tx(131, yb, dimGapTxt(g.b, false), 3.5, cb, 'start', true);
    }
    /* ─ cartiglio (v6.8): testo sopra, sotto la riga dei campi come nei cartigli ISO 7200: scala, metodo di proiezione, n. disegno, revisione, disegnato da, data ─ */
    var by = 164, CI = dimInfo();
    o += rc(2, by, 176, 34, 'none', DIMC.ink, 0.5);
    var l1 = q + (H && S ? ' — ' + (it ? 'accoppiamento ' : 'fit: ') + fitTypeTxt(fit(D, H, S)).toLowerCase() : (H ? (it ? ' — foro' : ' — hole') : (it ? ' — albero' : ' — shaft')));
    var parts = [];
    if (H) parts.push((it ? 'Foro ' : 'Hole ') + mm(H.min, isHalf(H)) + ' – ' + mm(H.max, isHalf(H)) + ' (IT' + H.grade + ' = ' + umAbs(H.it) + ' µm)');
    if (S) parts.push((it ? 'Albero ' : 'Shaft ') + mm(S.min, isHalf(S)) + ' – ' + mm(S.max, isHalf(S)) + ' (IT' + S.grade + ' = ' + umAbs(S.it) + ' µm)');
    o += tx(5, by + 5, l1, 3.5, DIMC.ink, 'start', true) + tx(5, by + 10, parts.join(' · '), 3.5, DIMC.ink, 'start');
    if (H && S) o += tx(5, by + 14.6, dimGapTxt(g.a, true) + ' · ' + dimGapTxt(g.b, false) + (it ? ' (tra i limiti estremi, a 20 °C)' : ' (between the extreme limits, at 20 °C)'), 3.5, DIMC.ink, 'start');
    o += tx(5, by + 18.4, (it ? 'Valori ISO 286-1/-2:2010 · spessore e lunghezza della boccola indicativi · UTR Tiberti, Tolleranze ISO 286 v' : 'Values ISO 286-1/-2:2010 · bush wall and length are indicative · UTR Tiberti, ISO 286 Tolerances v') + API.version + ' · utr-tiberti.github.io/tolleranze', 2.5, DIMC.faint, 'start');
    var ry = by + 20.4, rh = 13.6, cells = [[22, it ? 'Scala' : 'Scale', dimScaleTxt(g.sc)], [26, it ? 'Proiezione' : 'Projection', ''], [50, it ? 'N. disegno' : 'Drawing no.', CI.num || rep.disegno || ''], [16, 'Rev.', CI.rev], [38, it ? 'Disegnato da' : 'Drawn by', CI.by], [24, it ? 'Data' : 'Date', todayStr()]], xc = 2;
    o += ln(2, ry, 178, ry, DIMC.ink, 0.5);
    cells.forEach(function (c, ix) {
      if (ix) o += ln(xc, ry, xc, ry + rh, DIMC.ink, 0.25);
      o += tx(xc + 1.5, ry + 3.4, c[1], 2.5, DIMC.faint, 'start');
      /* testo lungo: prima più piccolo (h 1,8), poi tagliato con «…»; larghezza stimata in grassetto: maiuscole 0,74 del corpo, il resto 0,58 */
      if (c[2]) { var v = String(c[2]), room = c[0] - 3, wOf = function (z, f) { var w = 0; for (var q2 = 0; q2 < z.length; q2++) w += (/[A-ZÀ-ÖØ-Þ@MW]/.test(z[q2]) ? 0.74 : 0.58) * f; return w; }, fs = wOf(v, 3.5) <= room ? 3.5 : 2.5;
        while (v.length > 1 && wOf(v, fs) > room) v = v.slice(0, -2) + '…'; o += tx(xc + 1.5, ry + 10.4, esc(v), fs, DIMC.ink, 'start', true, ' data-dimcell="' + ix + '"'); }
      if (ix === 1) o += dimProjE(xc + 13, ry + 8.6);
      xc += c[0];
    });
    return o + '</svg>';
  }
  /* disegno della quota corrente (solo ACCOPPIAMENTO, classi valide); '' se non c'è niente da disegnare */
  function dimNow() {
    var st = getState(); if (tab !== 'fit' || !(st.D > 0 && st.D <= 500)) return '';
    var H = st.hole ? limits('hole', st.hole.letter, st.hole.grade, st.D) : null, S = st.shaft ? limits('shaft', st.shaft.letter, st.shaft.grade, st.D) : null;
    H = H && H.ok ? H : null; S = S && S.ok ? S : null;
    return (H || S) ? dimDrawing(H, S, st.D) : '';
  }
  /* «Salva immagine»: la stessa tavola in PNG 2000 px, condivisa (telefono) o scaricata (computer) */
  /* v6.6 (collaudo, Davide): il foglio Condividi solo su telefono e tablet (dito, o iPad che si presenta come Mac);
     sul computer «Salva immagine» scarica il .png, da allegare a una mail. */
  function dimShareFirst() {
    var coarse = false; try { coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) {}
    return coarse || /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function dimSaveImage(btn) {
    var svg = dimNow(); if (!svg) { showAlert(lang === 'it' ? 'Prima imposta un Ø e almeno una classe.' : 'Set a Ø and at least one class first.'); return; }
    var name = (lang === 'it' ? 'disegno_' : 'drawing_') + (currentQuota() || 'quota').replace(/Ø/g, '').replace(/[^\w]+/g, '_') + '.png';
    var img = new Image(), Wp = 2000, Hp = Math.round(Wp * 200 / 180);
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = Wp; c.height = Hp;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, Wp, Hp); x.drawImage(img, 0, 0, Wp, Hp);
      c.toBlob(function (b) {
        if (!b) { showAlert(lang === 'it' ? 'Immagine non creata da questo browser: usa «PDF quotato».' : 'This browser could not create the image: use «Dimensioned PDF».'); return; }
        var file = null; try { file = new File([b], name, { type: 'image/png' }); } catch (e) {}
        if (file && dimShareFirst() && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(function () {}); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        if (btn) { var t0 = btn.textContent; btn.textContent = lang === 'it' ? 'salvata' : 'saved'; setTimeout(function () { btn.textContent = t0; }, 1500); }
      }, 'image/png');
    };
    img.onerror = function () { showAlert(lang === 'it' ? 'Immagine non creata da questo browser: usa «PDF quotato».' : 'This browser could not create the image: use «Dimensioned PDF».'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  var PICT = { clearance: '<svg class="pict" viewBox="0 0 26 18"><rect x="1" y="1" width="24" height="16" fill="none" stroke="var(--blue-dark)"/><rect x="1" y="6" width="24" height="6" fill="var(--amber-dark)"/></svg>',
               transition: '<svg class="pict" viewBox="0 0 26 18"><rect x="1" y="1" width="24" height="16" fill="none" stroke="var(--blue-dark)"/><rect x="1" y="4.5" width="24" height="9" fill="var(--amber-dark)"/></svg>',
               interference: '<svg class="pict" viewBox="0 0 26 18"><rect x="1" y="1" width="24" height="16" fill="none" stroke="var(--blue-dark)"/><rect x="1" y="2.5" width="24" height="13" fill="var(--amber-dark)"/><rect x="1" y="2.5" width="24" height="1.5" fill="var(--red)"/><rect x="1" y="14" width="24" height="1.5" fill="var(--red)"/></svg>' };

  /* ── Testi della UI v3.0 (schede, filtro, fasce, riepilogo) ── */
  var TU = { it: { titleHole: 'Tolleranze FORO — scostamenti superiore e inferiore in µm (1/1000 mm)', titleShaft: 'Tolleranze ALBERO — scostamenti superiore e inferiore in µm (1/1000 mm)',
                   band: 'fascia', bandNo: 'Ø da 0 a 500 mm', bandOf: 'fascia del Ø', bandOther: 'altra fascia', na: 'non prevista', pick: 'tocca una casella per il riepilogo', printHole: 'FORI', printShaft: 'ALBERI' },
             en: { titleHole: 'HOLE tolerances — upper and lower deviations in µm (1/1000 mm)', titleShaft: 'SHAFT tolerances — upper and lower deviations in µm (1/1000 mm)',
                   band: 'range', bandNo: 'Ø from 0 to 500 mm', bandOf: 'range of Ø', bandOther: 'other range', na: 'not provided', pick: 'tap a cell for the summary', printHole: 'HOLES', printShaft: 'SHAFTS' } };
  TU.it.fixSO = 'si può ancora rettificare: togli da {a} a {b} µm sul diametro (meglio circa {c})'; TU.it.fixHU = 'si può ancora alesare: allarga il diametro da {a} a {b} µm (meglio circa {c})'; TU.it.fixNo = 'non si recupera togliendo materiale'; TU.it.fixHO = 'foro troppo grande: '; TU.it.fixSU = 'albero troppo piccolo: '; TU.it.fixDO = 'se è un albero: togli da {a} a {b} µm sulla quota (meglio circa {c}) · se è un foro: non si recupera togliendo materiale'; TU.it.fixDU = 'se è un foro: allarga da {a} a {b} µm (meglio circa {c}) · se è un albero: non si recupera togliendo materiale';
  TU.it.bandBig = 'oltre 500 mm le tabelle ISO 286 non ci sono: valgono ± e ISO 2768-1 (fino a 4000 mm)'; TU.it.mIn = 'DENTRO'; TU.it.mOut = 'FUORI'; TU.it.mOver = 'oltre il massimo'; TU.it.mUnder = 'sotto il minimo'; TU.it.mFromMax = 'dal max'; TU.it.mFromMin = 'dal min'; TU.it.mAlso = 'rientra anche in'; TU.it.recent = 'Recenti'; TU.it.share = 'Condividi'; TU.it.shared = 'inviato'; TU.it.clr = 'gioco'; TU.it.trn = 'incerto'; TU.it.itf = 'forzato'; TU.it.mNone = 'nessuna classe della tabella'; TU.it.mRem = 'si possono ancora togliere {x} µm'; TU.it.mRemDim = 'ancora da togliere: albero {s} µm, foro {h} µm'; TU.it.defCls = 'Classe {c} di partenza, non scelta da te: scrivi quella del disegno (es. {q}).'; TU.it.subBand = 'per le lettere a, b, c e r\u2060…\u2060zc la fascia è'; TU.it.mLim = 'AL LIMITE'; TU.it.mUnc = 'NON DECIDIBILE'; TU.it.mLimHint = 'letta al {r}: a meno di mezza divisione ({h} µm) dal limite non si decide. Rimisura con uno strumento più fine'; TU.it.mLimInt = 'misura scritta senza decimali, cioè letta al millimetro: non si sa se è dentro. Scrivi tutte le cifre che legge lo strumento (es. 40,000 o 40,02)'; TU.it.mDev = 'dal nominale'; TU.it.mPct = 'della tolleranza usata'; TU.it.delRec = 'Togli dai recenti';
  TU.en.fixSO = 'can still be ground: remove {a} to {b} µm on the diameter (best about {c})'; TU.en.fixHU = 'can still be reamed or bored: enlarge the diameter by {a} to {b} µm (best about {c})'; TU.en.fixNo = 'cannot be recovered by removing material'; TU.en.fixHO = 'hole too large: '; TU.en.fixSU = 'shaft too small: '; TU.en.fixDO = 'if it is a shaft: remove {a} to {b} µm on the dimension (best about {c}) · if it is a hole: cannot be recovered by removing material'; TU.en.fixDU = 'if it is a hole: enlarge by {a} to {b} µm (best about {c}) · if it is a shaft: cannot be recovered by removing material';
  TU.en.bandBig = 'above 500 mm there are no ISO 286 tables: ± and ISO 2768-1 apply (up to 4000 mm)'; TU.en.mIn = 'IN'; TU.en.mOut = 'OUT'; TU.en.mOver = 'above max'; TU.en.mUnder = 'below min'; TU.en.mFromMax = 'from max'; TU.en.mFromMin = 'from min'; TU.en.mAlso = 'also within'; TU.en.recent = 'Recent'; TU.en.share = 'Share'; TU.en.shared = 'sent'; TU.en.clr = 'clearance'; TU.en.trn = 'transition'; TU.en.itf = 'interference'; TU.en.mNone = 'no chart class'; TU.en.mRem = '{x} µm of stock left to remove'; TU.en.mRemDim = 'stock left to remove: shaft {s} µm, hole {h} µm'; TU.en.defCls = 'Class {c} is the starting one, not chosen by you: type the one on the drawing (e.g. {q}).'; TU.en.subBand = 'for letters a, b, c and r\u2060…\u2060zc the range is'; TU.en.mLim = 'BORDERLINE'; TU.en.mUnc = 'INCONCLUSIVE'; TU.en.mLimHint = 'read to {r}: within half a division ({h} µm) of the limit it cannot be decided. Re-measure with a finer instrument'; TU.en.mLimInt = 'reading typed without decimals, i.e. read to the millimetre: it cannot be told whether it is in. Type all the digits your instrument shows (e.g. 40.000 or 40.02)'; TU.en.mDev = 'from nominal'; TU.en.mPct = 'of tolerance used'; TU.en.delRec = 'Remove from recent';
  function tu(k) { return TU[lang][k]; }
  /* Accoppiamenti consigliati: coppie preferite di ISO 286-1:2010 Appendice A (sistema foro base e albero base).
     Il TIPO (gioco/incerto/forzato) lo calcola il modulo per il Ø corrente; l'uso è indicativo, da pratica d'officina. */
  var FITS = [
    ['H7', 'g6', 'Scorrevole di precisione: perni, alberi in bronzine, guide lubrificate', 'Precision sliding: pins, shafts in bushes, lubricated guides'],
    ['H7', 'h6', 'Scorrevole con gioco minimo zero: parti montate a mano che non ruotano', 'Close sliding, zero minimum clearance: hand-assembled parts that do not rotate'],
    ['H7', 'js6', 'Incerto leggero: montaggio a mano, cuscinetti con carico leggero', 'Light transition: hand assembly, bearings with light load'],
    ['H7', 'k6', 'Incerto: sedi cuscinetti su albero (anello interno rotante), pulegge. Il foro del cuscinetto non è H7: ha la tolleranza del costruttore', 'Transition: bearing seats on shafts (rotating inner ring), pulleys. The bearing bore is not H7: it has the maker\'s own tolerance'],
    ['H7', 'm6', 'Incerto stretto: si monta con mazzuolo, si smonta senza danni', 'Tight transition: mallet assembly, removable without damage'],
    ['H7', 'n6', 'Incerto forzato: ingranaggi e boccole che non devono ruotare, smontaggio a pressa', 'Tight transition, press-fit side: gears and bushes that must not turn, press removal'],
    ['H7', 'p6', 'Forzato leggero: boccole, ruote dentate, montaggio a pressa', 'Light press fit: bushes, gears, press assembly'],
    ['H7', 'r6', 'Forzato medio: alberi in mozzi, montaggio a pressa o a caldo', 'Medium press fit: shafts in hubs, press or shrink assembly'],
    ['H7', 's6', 'Forzato pesante: montaggio a caldo, trasmette coppia senza chiavetta', 'Heavy press fit: shrink assembly, transmits torque without key'],
    ['H8', 'f7', 'Scorrevole con gioco: alberi in supporti, cuscinetti a strisciamento', 'Running fit: shafts in supports, plain bearings'],
    ['H8', 'h7', 'Scorrevole facile: parti che scorrono senza grande precisione', 'Easy sliding: parts sliding without high precision'],
    ['H8', 'e8', 'Gioco medio: alberi lunghi su più supporti, temperatura variabile', 'Medium clearance: long shafts on several supports, varying temperature'],
    ['H9', 'd9', 'Gioco ampio: parti che ruotano libere, macchine agricole', 'Large clearance: free-running parts, agricultural machinery'],
    ['H11', 'c11', 'Gioco molto ampio: perni e cerniere grezze, parti smontabili a mano', 'Very large clearance: rough pins and hinges, hand-removable parts'],
    ['H11', 'h11', 'Gioco grezzo: parti non finite, distanziali', 'Rough clearance: unfinished parts, spacers'],
    ['G7', 'h6', 'Albero base: scorrevole di precisione (come H7/g6)', 'Shaft basis: precision sliding (as H7/g6)'],
    ['F8', 'h7', 'Albero base: scorrevole con gioco (come H8/f7)', 'Shaft basis: running fit (as H8/f7)'],
    ['K7', 'h6', 'Albero base: incerto, alloggiamenti cuscinetti (anello esterno rotante). L\'anello esterno non è h6: ha la tolleranza del costruttore', 'Shaft basis: transition, bearing housings (rotating outer ring). The outer ring is not h6: it has the maker\'s own tolerance'],
    ['N7', 'h6', 'Albero base: incerto forzato', 'Shaft basis: tight transition'],
    ['P7', 'h6', 'Albero base: forzato leggero', 'Shaft basis: light press fit']
  ];
  var RECENT_MAX = 8, recent = [];
  function loadRecent() { try { recent = JSON.parse(localStorage.getItem('tolIso.recent') || '[]'); if (!Array.isArray(recent)) recent = []; } catch (e) { recent = []; } }
  function saveRecent() { try { localStorage.setItem('tolIso.recent', JSON.stringify(recent)); } catch (e) {} renderRecent(); }
  function pushRecent(txt) {
    if (!txt) return;
    recent = [txt].concat(recent.filter(function (r) { return r !== txt; })).slice(0, RECENT_MAX);
    saveRecent();
  }
  function delRecent(i) { recent.splice(i, 1); saveRecent(); }
  function renderRecent() {
    var box = $('tol-recent'); if (!box) return;
    if (!recent.length) { box.innerHTML = ''; return; }
    var h = '<span class="tol-lbl">' + tu('recent') + ':</span>';
    recent.forEach(function (r, i) { h += '<span class="fav"><button type="button" data-quick="' + esc(r) + '">' + esc(r) + '</button><button type="button" class="del" data-recdel="' + i + '" aria-label="' + tu('delRec') + '" title="' + tu('delRec') + '">✕</button></span>'; });
    box.innerHTML = h;
  }
  function fmtD(D) { return num(D, 3).replace(/[.,]?0+$/, ''); }
  /* Preferiti con nome: quote ricorrenti dell'officina («Perno pinza» → 12 H7/g6) */
  var FAV_MAX = 24, fav = [];
  function loadFav() { try { fav = JSON.parse(localStorage.getItem('tolIso.fav') || '[]'); if (!Array.isArray(fav)) fav = []; } catch (e) { fav = []; } }
  function saveFav() { try { localStorage.setItem('tolIso.fav', JSON.stringify(fav)); } catch (e) {} renderFav(); }
  function addFav(name, q) { name = String(name || '').trim().slice(0, 40); if (!name || !q) return false; fav = fav.filter(function (f) { return !(f.n === name && f.q === q); }); fav.unshift({ n: name, q: q }); fav = fav.slice(0, FAV_MAX); saveFav(); return true; }
  function delFav(i) { fav.splice(i, 1); saveFav(); }
  function renderFav() {
    var box = $('tol-fav'); if (!box) return;
    if (!fav.length) { box.innerHTML = ''; return; }
    var h = '<span class="tol-lbl">' + (lang === 'it' ? 'Preferiti' : 'Favourites') + ':</span>';
    fav.forEach(function (f, i) { h += '<span class="fav"><button type="button" data-quick="' + esc(f.q) + '"><b>' + esc(f.n) + '</b> · ' + esc(f.q) + '</button><button type="button" class="del" data-favdel="' + i + '" aria-label="' + (lang === 'it' ? 'Elimina' : 'Delete') + '">✕</button></span>'; });
    box.innerHTML = h;
  }
  /* quota corrente come testo («25 H7/g6», «40 g6»), oppure null */
  /* v5.1: l'oggetto limiti della scheda FORO/ALBERO: quota numerica scritta > classe ISO 286 scelta > tolleranza generale del disegno (se nessuna classe) */
  /* v6.0: le quote numeriche («1200 ±0,5») e la ISO 2768-1 valgono oltre 500 mm (la Tab. 1 arriva a 4000): i limiti ISO 286 restano 0–500 (Beatrice: «il 90 % delle mie quote» sta sopra i 500) */
  function dMaxNow() { return (numSel || gen) ? 10000 : 500; }
  function dInRange(D) { return D > 0 && D <= dMaxNow(); }
  function sideObj(st) {
    if (!dInRange(st.D)) return null;
    if (numSel) return limitsOf({ D: st.D, num: numSel });
    var cur = st[side]; if (cur) return limits(side, cur.letter, cur.grade, st.D);
    if (gen) return limitsOf({ D: st.D, num: { src: '2768', cls: gen, name: 'ISO 2768-' + gen } });
    return null;
  }
  function sideName(st) { var o = sideObj(st); if (!o) return ''; if (o.num) return o.name; var cur = st[side]; return cur ? cur.letter + cur.grade : ''; }
  function currentQuota() {
    var st = getState(); if (!dInRange(st.D)) return null;
    if (tab !== 'fit') { var so = sideObj(st); return (so && so.ok) ? fmtD(st.D) + ' ' + sideName(st) : null; }
    var H = st.hole && limits('hole', st.hole.letter, st.hole.grade, st.D), S = st.shaft && limits('shaft', st.shaft.letter, st.shaft.grade, st.D);
    if (tab === 'fit') { if (H && H.ok && S && S.ok) return fmtD(st.D) + ' ' + st.hole.letter + st.hole.grade + '/' + st.shaft.letter + st.shaft.grade; if (H && H.ok) return fmtD(st.D) + ' ' + st.hole.letter + st.hole.grade; if (S && S.ok) return fmtD(st.D) + ' ' + st.shaft.letter + st.shaft.grade; return null; }
    var o = st[side] && (side === 'hole' ? H : S); return (o && o.ok) ? fmtD(st.D) + ' ' + st[side].letter + st[side].grade : null;
  }
  /* v4.8 — una misura scritta a mano: {v} se è un numero pulito e plausibile, {bad, msg} se no, {} se il campo è vuoto.
     Plausibile = entro max(1 mm; 5 % del Ø) dal nominale: «10» o «25010» con Ø25 sono errori di battitura o di unità
     (µm scritti come mm), non pezzi fuori tolleranza; li segnaliamo invece di stampare «NON CONFORME di 15000 µm». */
  function measParse(raw, D) {
    var n = numIn(raw), it = lang !== 'en';
    if (n === null) return {};
    if (n === 0 || (n < 0 && !isNaN(n))) return { bad: 'nonum', msg: it ? 'La misura deve essere maggiore di zero: scrivi il diametro misurato in mm, es. ' + num((D > 0 ? D : 25) + 0.012, 3) + '.' : 'The reading must be greater than zero: type the measured diameter in mm, e.g. ' + num((D > 0 ? D : 25) + 0.012, 3) + '.' };   /* v6.4: «0» non è una scrittura sbagliata */
    if (isNaN(n) || !(n > 0)) return { bad: 'nonum', msg: it ? 'Non capisco questa misura: scrivi solo il numero in mm, es. 25,012 (una sola virgola, niente lettere).' : 'Reading not understood: type only the number in mm, e.g. 25.012 (one decimal point, no letters).' };
    if (D > 0 && Math.abs(n - D) > Math.max(1, 0.05 * D)) {
      var ex = num(D + 0.012, 3);   /* v5.7: per Ø0,5 «0,512», non «0,5,012» */
      return { bad: 'far', msg: it ? 'La misura ' + num(n, 3) + ' mm è troppo lontana da Ø' + fmtD(D) + ': va scritta in mm, es. ' + ex + ' (1 µm = 0,001 mm).' : 'The reading ' + num(n, 3) + ' mm is too far from Ø' + fmtD(D) + ': type it in mm, e.g. ' + ex + ' (1 µm = 0.001 mm).' };
    }
    return { v: n, txt: measTxt(raw), res: measRes(raw) };
  }
  /* v5.2: risoluzione implicita della lettura, in µm, dalle cifre scritte: «40,02» → 10 (calibro centesimale), «40,025» → 1, «40» → 1000 */
  function measRes(raw) { var sR = String(raw).replace(/mm/i, '').replace(/[\s  ]+/g, '').replace(',', '.'), dec = (sR.split('.')[1] || '').length; if (!dec) return 1000; return Math.round(1000 / Math.pow(10, dec) * 1000) / 1000; }   /* v6.6 (collaudo di accettazione, Sergio): «40» senza decimali è letta AL MILLIMETRO (risoluzione 1000 µm), non a 40,000: chi scrive «40» può aver letto 40,06.
     Senza U è quindi AL LIMITE su ogni tolleranza sotto 1 mm, e l'avviso chiede di scrivere i decimali (prima v5.7: risoluzione 1 µm → DENTRO) */
  /* la misura come l'ha scritta l'operatore (con almeno 3 decimali): 25,0214 resta 25,0214, non diventa 25,021 = il limite */
  function measTxt(raw) {
    var s = String(raw).replace(/mm/i, '').replace(/[\s  ]+/g, '').replace(/^\+/, '').replace(',', '.');
    var n = parseFloat(s), dec = (s.split('.')[1] || '').length;
    return num(n, Math.min(dec, 6));   /* v5.7: come è stata scritta, senza cifre aggiunte («25,02» resta 25,02; prima 25,020, Laura/Samir) */
  }
  function measState() { var st = getState(); return measParse($('tol-m').value, dInRange(st.D) ? st.D : 0); }
  function measured() { var r = measState(); return r.v !== undefined ? r.v : null; }
  /* Controllo misura: la misura sta dentro [min, max] della classe? Scarti in µm dai due limiti (arrotondati al decimo). */
  function checkMeasure(o, m) {
    /* v5.6: l'esito si decide sul valore VERO (prima: sugli scarti arrotondati al decimo di µm, e 0,50005 su max 0,5 risultava DENTRO);
       se l'arrotondamento azzererebbe uno sforamento, lo scarto resta col suo segno e i suoi decimali */
    var rMax = (o.max - m) * 1000, rMin = (m - o.min) * 1000, okR = rMax >= -1e-6 && rMin >= -1e-6;
    var toMax = Math.round(rMax * 10) / 10, toMin = Math.round(rMin * 10) / 10;
    if (rMax < -1e-6 && toMax >= 0) toMax = -Math.round(-rMax * 1000) / 1000;
    if (rMin < -1e-6 && toMin >= 0) toMin = -Math.round(-rMin * 1000) / 1000;
    /* dev = scostamento della misura dal nominale (µm, al decimo) · pos = posizione nel campo di tolleranza: 0 = minimo, 100 = massimo
       (fuori dal campo esce <0 o >100) · pct = pos arrotondata all'intero per il testo */
    var dev = Math.round((m - o.D) * 10000) / 10, pos = (toMin + toMax) > 0 ? toMin / (toMin + toMax) * 100 : 0;
    /* v5.6: % della tolleranza usata = materiale tolto: foro dal minimo, ALBERO DAL MASSIMO (prima un albero sul minimo, cioè allo scarto, diceva «0 %») */
    return { ok: okR, toMax: toMax, toMin: toMin, dev: dev, pos: pos, pct: Math.round(o.kind === 'shaft' ? 100 - pos : pos), kind: o.kind, D: o.D };
  }
  /* v5.2: AL LIMITE = la misura dista dal limite più vicino meno di mezza divisione dello strumento (dalle cifre scritte): con un centesimale
     «40,02» su 40 H7 (max 40,025) il valore vero sta fra 40,015 e 40,025 → non si può decidere. Vale solo se non c'è U (con U decide ISO 14253-1). */
  /* v5.6: «meno» di mezza divisione, non «fino a»: «40,02» al centesimo su max 40,025 vuol dire 40,015…40,025, tutto dentro → decidibile */
  function limitNear(c, res) { return res > 0 && Math.min(Math.abs(c.toMax), Math.abs(c.toMin)) < res / 2 - 1e-9;
  }
  /* v5.7: invece della «% della tolleranza usata» (5 collaudatori su 16 la leggevano al contrario sull'albero, e cambiava fra «12 g6» e «12 −0,006/−0,017»)
     si dice quanto materiale si può ancora togliere prima del limite di scarto: foro → fino al massimo, albero → fino al minimo */
  /* v5.8: una quota numerica («38 −0,025/−0,041», ISO 2768) non dice se è foro o albero (kind 'dim'): prima contava sempre verso il massimo, da foro,
     e su un fuso a 1 µm dal minimo diceva «si possono ancora togliere 15 µm» (Ettore, Matteo). Ora si dicono tutti e due i margini */
  function devPctTxt(c) {
    var k = c.kind || side, rem = c.ok ? (k === 'dim' ? tu('mRemDim').replace('{s}', umAbs(c.toMin)).replace('{h}', umAbs(c.toMax)) : tu('mRem').replace('{x}', umAbs(k === 'shaft' ? c.toMin : c.toMax))) : '';
    return (c.dev > 0 ? '+' : (c.dev < 0 ? '−' : '')) + umAbs(Math.abs(c.dev)) + ' µm ' + tu('mDev') + (rem ? ' · ' + rem : ''); }
  /* v6.1: un pezzo FUORI dice cosa si può fare (Nadia, Ettore, Diego): albero grosso → si rettifica (togli da X a X + tolleranza, meglio la metà), foro stretto → si alesa,
     gli altri due casi non si recuperano togliendo materiale; una quota numerica non dice se è foro o albero: si dicono i due casi. Solo per FUORI sicuro (con U: «NON CONFORME») */
  function fixHint(c) {
    if (!c || c.ok) return '';
    var IT = Math.round((c.toMax + c.toMin) * 10) / 10, over = c.toMax < 0, a = over ? -c.toMax : -c.toMin, b = Math.round((a + IT) * 10) / 10, k = c.kind || side;
    function fill(x) { return x.replace('{a}', umAbs(a)).replace('{b}', umAbs(b)).replace('{c}', umAbs(Math.round((a + IT / 2) * 10) / 10)); }
    if (k === 'dim') return fill(tu(over ? 'fixDO' : 'fixDU'));
    if (over) return k === 'shaft' ? fill(tu('fixSO')) : tu('fixHO') + tu('fixNo');
    return k === 'hole' ? fill(tu('fixHU')) : tu('fixSU') + tu('fixNo');
  }
  /* barra MIN ─ MISURA ─ MAX: il segno sta esattamente a pos% della pista (fuori campo si ferma al bordo, in rosso) */
  function measureBar(o, c, half) {
    var left = Math.max(0, Math.min(100, c.pos));
    return '<div class="mbar' + (c.ok ? '' : ' ko') + '"><span class="lo">' + mm(o.min, half) + '</span><div class="trk"><i class="mk" style="left:' + (Math.round(left * 10) / 10) + '%"></i></div><span class="hi">' + mm(o.max, half) + '</span></div>';
  }
  function classesContaining(kind, m, D) {
    return COLS[kind].filter(function (c) { var pc = parseClass(c), o = limits(kind, pc.letter, pc.grade, D); return o.ok && checkMeasure(o, m).ok; });
  }
  function buildFits() {
    var box = $('tol-fits'); if (!box) return;
    var st = getState(), dOk = st.D > 0 && st.D <= 500, cur = (st.hole && st.shaft) ? st.hole.letter + st.hole.grade + '/' + st.shaft.letter + st.shaft.grade : '', h = '';
    FITS.forEach(function (f) {
      var pair = f[0] + '/' + f[1], typ = '', col = '', na = false;
      if (dOk) { var ph = parseClass(f[0]), ps = parseClass(f[1]), r = fit(st.D, ph, ps); if (r && r.type) { typ = r.type === 'clearance' ? tu('clr') : (r.type === 'transition' ? tu('trn') : tu('itf')); col = r.type === 'clearance' ? 'tol-c-green' : (r.type === 'transition' ? 'tol-c-amber' : 'tol-c-red'); } else na = true; }
      var pict = (dOk && !na && r && r.type) ? fitImg(r.type) : '<span class="tol-fitimg"></span>';
      /* v5.7: se a questo Ø il tipo calcolato non è quello della descrizione (2 H7/p6 = INCERTO, non forzato) lo si dice (Paolo) */
      var nomT = { clr: 'clearance', base: 'clearance', trn: 'transition', itf: 'interference' }[(glossLetter(f[1].replace(/\d+/, '')) || [])[1]], dsc = lang === 'it' ? f[2] : f[3];
      if (dOk && !na && r && r.type && nomT && r.type !== nomT) dsc += (lang === 'it' ? ' — a Ø' + fmtD(st.D) + ' però risulta ' : ' — but at Ø' + fmtD(st.D) + ' it is ') + typ.toUpperCase();
      h += '<button type="button" class="tol-fitrow' + (pair === cur ? ' on' : '') + (na ? ' na' : '') + '" data-fit="' + pair + '"' + (na ? ' disabled' : '') + '>' + pict + '<b>' + pair + '</b><i class="' + col + '">' + typ + '</i><span>' + esc(dsc) + '</span></button>';
    });
    box.innerHTML = h;
  }
  function shareText(txt, el) {
    function done() { var old = el.textContent; el.textContent = '✓ ' + tu('shared'); setTimeout(function () { el.textContent = old; }, 1100); }
    if (navigator.share) navigator.share({ text: txt }).then(done, function () {}); else copyText(txt, el);
  }
  var FILTERS = { all: null, fine: [5, 8], medium: [9, 11], coarse: [12, 13] };
  function colsFor(k) {
    var f = FILTERS[filter] || null;
    return COLS[k].filter(function (c) { if (!f) return true; var g = parseClass(c).grade; return g >= f[0] && g <= f[1]; });
  }
  function bandLabel(fi) { var rb = rangeBounds(fi, true); return fi === 0 ? '≤ 3' : '> ' + rb[0] + ' … ' + rb[1]; }
  function curFi() {
    if (viewFi >= 0) return viewFi;
    var D = dIn();
    return (D > 0 && D <= 500) ? fineIdx(D) : 5;
  }

  /* ── Parete (desktop): righe = fasce, colonne = classi ── */
  function buildTable() {
    var cols = colsFor(side), h = '<thead><tr><th class="tol-rng">' + t('nomrange') + '</th>';
    cols.forEach(function (c) { h += '<th data-col="' + c + '">' + c + '</th>'; });
    h += '</tr></thead><tbody>';
    for (var fi = 0; fi < R_FINE.length; fi++) {
      var rb = rangeBounds(fi, true);
      h += '<tr data-fi="' + fi + '"><th class="tol-rng">' + bandLabel(fi) + '</th>';
      cols.forEach(function (c) {
        var pc = parseClass(c), o = limits(side, pc.letter, pc.grade, rb[1]);
        h += o.ok ? '<td data-cls="' + c + '">' + um(o.up) + '<br>' + um(o.lo) + '</td>' : '<td class="tol-na" title="' + esc(t('err')[o.err] || '') + '">—</td>';
      });
      h += '</tr>';
    }
    $('tol-table').innerHTML = h + '</tbody>';
    $('tol-table-title').textContent = side === 'hole' ? tu('titleHole') : tu('titleShaft');
  }
  /* ── Schede (telefono): la sola fascia corrente, raggruppata per lettera ── */
  function buildCards() {
    var fi = curFi(), rb = rangeBounds(fi, true), cols = colsFor(side), h = '', lastL = '';
    cols.forEach(function (c) {
      var pc = parseClass(c), L = pc.letter;
      if (L !== lastL) { h += '<div class="tol-let">' + L + '</div>'; lastL = L; }
      var o = limits(side, pc.letter, pc.grade, rb[1]);
      h += o.ok ? '<button type="button" class="tol-card" data-cls="' + c + '" data-fi="' + fi + '"><span class="k">' + c + '</span><span class="v">' + um(o.up) + ' <i>/</i> ' + um(o.lo) + '</span></button>'
                : '<div class="tol-card tol-na" title="' + esc(t('err')[o.err] || '') + '"><span class="k">' + c + '</span><span class="v">' + tu('na') + '</span></div>';
    });
    $('tol-cards').innerHTML = h;
    var D = dIn(), own = (D > 0 && D <= 500) && fineIdx(D) === fi;
    $('tol-bandlbl').innerHTML = '<span>' + bandLabel(fi) + ' mm</span><small>' + (own ? tu('bandOf') + ' ' + esc(String($('tol-d').value)) : tu('bandOther')) + '</small>';
    var nav = $('tol-panel-table').querySelectorAll('[data-band]');
    nav[0].disabled = fi <= 0; nav[1].disabled = fi >= R_FINE.length - 1;
  }
  function buildItTable() {
    var h = '<thead><tr><th class="tol-rng">' + t('nomrange') + '</th>';
    IT_NAMES.forEach(function (n) { h += '<th>' + n + '</th>'; });
    h += '</tr></thead><tbody>';
    for (var m = 0; m < R_MAIN.length; m++) {
      var rb = rangeBounds(m, false);
      h += '<tr data-m="' + m + '"><th class="tol-rng">' + (m === 0 ? '≤ 3' : '> ' + rb[0] + ' … ' + rb[1]) + '</th>';
      IT[m].forEach(function (v) { h += '<td class="tol-na" style="color:var(--text);text-align:right;">' + umAbs(v) + '</td>'; });
      h += '</tr>';
    }
    $('tol-ittable').innerHTML = h + '</tbody>';
  }
  function markTable(st) {
    var fi = (st.D > 0 && st.D <= 500) ? fineIdx(st.D) : -1, cur = st[side], cls = cur ? cur.letter + cur.grade : '';
    Array.prototype.forEach.call($('tol-table').querySelectorAll('tbody tr'), function (tr) {
      var on = parseInt(tr.getAttribute('data-fi'), 10) === fi;
      tr.classList.toggle('tol-cur', on);
      Array.prototype.forEach.call(tr.querySelectorAll('td'), function (td) { td.classList.toggle('tol-sel', on && td.getAttribute('data-cls') === cls); });
    });
    Array.prototype.forEach.call($('tol-table').querySelectorAll('thead th[data-col]'), function (th) { th.classList.toggle('tol-colsel', th.getAttribute('data-col') === cls); });
    var cfi = curFi();
    Array.prototype.forEach.call($('tol-cards').querySelectorAll('.tol-card'), function (cd) { cd.classList.toggle('tol-sel', cfi === fi && cd.getAttribute('data-cls') === cls); });
    var m = measured(), okSet = {};
    if (m !== null && fi >= 0 && tab !== 'fit') classesContaining(side, m, st.D).forEach(function (c) { okSet[c] = 1; });
    Array.prototype.forEach.call($('tol-table').querySelectorAll('tbody tr'), function (tr) {
      var on = parseInt(tr.getAttribute('data-fi'), 10) === fi;
      Array.prototype.forEach.call(tr.querySelectorAll('td[data-cls]'), function (td) { td.classList.toggle('tol-mok', on && !!okSet[td.getAttribute('data-cls')]); });
    });
    Array.prototype.forEach.call($('tol-cards').querySelectorAll('.tol-card[data-cls]'), function (cd) { cd.classList.toggle('tol-mok', cfi === fi && !!okSet[cd.getAttribute('data-cls')]); });
    Array.prototype.forEach.call($('tol-ittable').querySelectorAll('tbody tr'), function (tr) {
      tr.classList.toggle('tol-cur', fi >= 0 && parseInt(tr.getAttribute('data-m'), 10) === F2M[fi]);
    });
    var mk = fi + '|' + side + '|' + cls + '|' + (document.body.classList.contains('tol-big') ? 'big' : '') + '|' + (document.body.classList.contains('tol-sum-min') ? 'min' : ''); if (mk !== lastMarkKey && fi >= 0) { var had = lastMarkKey !== ''; lastMarkKey = mk; scrollToCurRow(had); } else tableShadow();
  }
  /* ── Riga di riepilogo fissa in fondo (schede FORO/ALBERO) ── */
  function summaryOf(st) {
    if (tab === 'fit') return fitSummaryOf(st);
    var cur = st[side], o = sideObj(st);
    if (!o) return null;
    if (!o.ok) return { html: '<b>' + esc(numSel ? numSel.name : (cur ? cur.letter + cur.grade : 'ISO 2768-' + gen)) + '</b> · ' + esc(t('err')[o.err] || tu('na')), copy: '' };
    var f = formats(o, lang === 'it' ? ',' : '.'), isH = side === 'hole';
    var devLine = o.num ? (o.src === '2768' ? ('\u00B1' + tolMm(o.up) + ' mm · ' + t('range') + ' ' + rangeTxt(o.from, o.to) + ' mm') : (o.name + ' mm')) : ((isH ? 'ES' : 'es') + ' ' + um(o.up) + ' · ' + (isH ? 'EI' : 'ei') + ' ' + um(o.lo) + ' µm');
    var html = '<div class="l1"><span class="cls">' + esc(f.cls) + '</span><span class="dev">' + esc(devLine) + '</span></div>' +
               '<div class="l2"><span class="lim">' + esc(f.lim) + '</span><span class="u">mm (max / min)</span></div>';
    var text = f.cls + ' · ' + (o.num ? devLine : um(o.up) + '/' + um(o.lo)) + ' → ' + f.lim + ' (max / min)', ms0 = measState(), m = ms0.v !== undefined ? ms0.v : null;
    if (ms0.bad) html += '<div class="m"><span class="ko">?</span> ' + esc(ms0.msg) + '</div>';
    if (m !== null) {
      /* v5.6: la barra usa la STESSA regola del rapporto: con U scritta nel rapporto un pezzo entro U dal limite è NON DECIDIBILE anche qui
         (prima la barra diceva DENTRO e il rapporto NON DECIDIBILE) */
      var c = checkMeasure(o, m), ms = ms0.txt, line, U0 = repU(), z = zoneOf(c, U0, ms0.res);
      var dist = c.ok ? umAbs(c.toMax) + ' µm ' + tu('mFromMax') + ' · ' + umAbs(c.toMin) + ' µm ' + tu('mFromMin') : umAbs(c.toMax < 0 ? -c.toMax : -c.toMin) + ' µm ' + (c.toMax < 0 ? tu('mOver') : tu('mUnder'));
      if (z === 'unc') line = '<span class="unc">' + tu('mUnc') + '</span> ' + ms + ' · ' + dist + ' · U ' + umAbs(U0) + ' µm';
      /* v5.7: AL LIMITE da solo, senza il verde DENTRO accanto (Luigi, Laura, Samir: si leggeva solo DENTRO) */
      else if (z === 'lim') line = '<span class="unc lim">' + tu('mLim') + '</span> ' + ms + ' · ' + dist;
      else line = '<span class="' + (c.ok ? 'ok' : 'ko') + '">' + (c.ok ? tu('mIn') : tu('mOut')) + '</span> ' + ms + ' · ' + dist;
      var devTxt = devPctTxt(c), near = z === 'lim';
      if (near) devTxt += ' · ' + limHint(ms0.res);
      var fx = (z === 'ko') ? fixHint(c) : '';
      html += '<div class="m">' + line + '</div><div class="m2">' + devTxt + '</div>' + (fx ? '<div class="m2 fix">' + esc(fx) + '</div>' : '') + measureBar(o, c, isHalf(o));
      /* v5.7: Luigi su app nuova scriveva solo «30» e riceveva un esito su g6 mai scelto: lo diciamo */
      if (!classTouched && !numSel && cur) html += '<div class="m2 defcls">' + esc(tu('defCls').replace('{c}', cur.letter + cur.grade).replace('{q}', fmtD(st.D) + ' ' + (side === 'hole' ? 'H7' : 'h7'))) + '</div>';
      text += ' · ' + (z === 'unc' ? tu('mUnc') : (near ? tu('mLim') : (c.ok ? tu('mIn') : tu('mOut')))) + ' ' + ms + ' (' + devTxt + ')' + (fx ? ' · ' + fx : '');
    }
    return { html: html, copy: f.both, text: text };
  }
  /* v4.8: riepilogo fisso anche in ACCOPPIAMENTO — gioco/interferenza subito visibili dopo Invio, con Copia */
  function fitSummaryOf(st) {
    if (!(st.D > 0 && st.D <= 500) || !st.hole || !st.shaft) return null;
    var H = limits('hole', st.hole.letter, st.hole.grade, st.D), S = limits('shaft', st.shaft.letter, st.shaft.grade, st.D);
    if (!H.ok || !S.ok) return null;
    var f = fit(st.D, H, S), sep = lang === 'it' ? ',' : '.', fh = formats(H, sep), fs = formats(S, sep);
    var pair = 'Ø' + fmtD(st.D) + ' ' + H.letter + H.grade + '/' + S.letter + S.grade, rng = fitTeoTxt(f);
    var col = f.type === 'clearance' ? 'ok' : (f.type === 'interference' ? 'ko' : 'mid');
    var html = '<div class="l1"><span class="cls">' + esc(pair) + '</span><span class="dev"><span class="' + col + '">' + esc(fitTypeTxt(f)) + '</span></span></div>' +
               '<div class="l2"><span class="lim">' + esc(rng) + '</span></div>' +
               '<div class="m2">' + esc(t('hole') + ' ' + fh.lim + ' · ' + t('shaft') + ' ' + fs.lim + ' mm (max / min)') + '</div>';
    var copy = pair + ' (' + rng + ')';
    return { html: html, copy: copy, text: copy + ' · ' + t('hole') + ' ' + fh.lim + ' · ' + t('shaft') + ' ' + fs.lim + ' mm', fit: true };
  }
  function renderSummary(st) {
    var s = summaryOf(st), box = $('tol-summary');
    if (!s) { box.hidden = true; document.body.classList.remove('tol-has-summary'); document.body.style.paddingBottom = ''; return; }
    $('tol-sum-txt').innerHTML = s.html;
    var b = $('tol-sum-copy'); b.setAttribute('data-copy', String(s.copy || '').replace(/\u2212/g, '-'));   /* v5.7: sempre il trattino normale nel testo copiato, che si incolla nei campi numerici del CAD (Elena) */ b.style.display = s.copy ? '' : 'none';
    var sh = $('tol-sum-share'); sh.setAttribute('data-share', s.text || ''); sh.style.display = s.text ? '' : 'none';
    var ib = $('tol-sum-insp'); if (ib) ib.style.display = s.fit ? '' : 'none';   /* v6.1: collaudo foro+albero a un tocco (Nadia, Ettore: stava due schermate più sotto) */
    var gb = $('tol-sum-gloss'); if (gb) gb.textContent = glossBtnLabel();
    var mb = $('tol-sum-min'); if (mb) { var on = document.body.classList.contains('tol-sum-min'), en = lang === 'en'; mb.textContent = on ? '+' : '−'; var lbl = on ? (en ? 'Expand the bar' : 'Allarga la barra') : (en ? 'Shrink the bar' : 'Riduci la barra'); mb.title = lbl; mb.setAttribute('aria-label', lbl); }
    box.classList.toggle('shaft', !s.fit && side === 'shaft'); box.classList.toggle('fit', !!s.fit); box.classList.toggle('num', !s.fit && !!(sideObj(getState()) || {}).num);
    box.hidden = false; document.body.classList.add('tol-has-summary');
    /* v3.9: il riepilogo con la misura è più alto (barra): lo spazio libero in fondo alla pagina segue la sua altezza reale */
    document.body.style.paddingBottom = (box.offsetHeight + 14) + 'px';
    document.documentElement.style.setProperty('--tol-bar', box.offsetHeight + 'px');
    tableShadow();
  }
  /* v6.3: la tabella intera sta in un riquadro che scorre. Ombra a destra se c'è altro da scorrere; quando cambia la riga (Ø) o la classe, la tabella scorre da sola fino alla tua riga e alla tua colonna (iPad: la riga restava sotto la barra) */
  function tableShadow() {
    var t = $('tol-table'), w = t && t.parentNode, o = w && w.parentNode; if (!o || !o.classList) return;
    o.classList.toggle('more', w.scrollWidth - w.clientWidth - w.scrollLeft > 4);
  }
  var lastMarkKey = '';
  function scrollToCurRow(moved) {
    var t = $('tol-table'), w = t.parentNode, tr = t.querySelector('tbody tr.tol-cur'); if (!tr || !w.clientHeight) return;
    var hd = t.querySelector('thead'), hh = hd ? hd.offsetHeight : 0;
    w.scrollTop = Math.max(0, tr.offsetTop - hh - Math.max(0, (w.clientHeight - hh - tr.offsetHeight) / 2));
    var sel = tr.querySelector('td.tol-sel');
    if (sel && (sel.offsetLeft < w.scrollLeft + 160 || sel.offsetLeft + sel.offsetWidth > w.scrollLeft + w.clientWidth)) w.scrollLeft = Math.max(0, sel.offsetLeft - w.clientWidth / 2);
    tableShadow();
    /* dopo un cambio fatto dall'utente (Ø, classe, Officina, barra ridotta) se il riquadro finisce sotto la barra si fa scorrere un po' la pagina, senza far sparire l'inizio del riquadro */
    var bx = $('tol-summary'); if (moved && bx && !bx.hidden) { var wr = w.getBoundingClientRect(), over = wr.bottom - (bx.getBoundingClientRect().top - 8); if (over > 0 && wr.top > 60) window.scrollBy(0, Math.min(over, wr.top - 60)); }
  }
  function renderBand(st) {
    var el = $('tol-band'), ok = st.D > 0 && st.D <= 500;
    /* v4.8: la fascia principale (quella di H7, g6, k6…) prima, la sotto-fascia fine tra parentesi solo se diversa:
       prima si leggeva «> 24 … 30» in alto e «oltre 18 fino a 30» nel risultato di H7, e sembrava una contraddizione */
    var bt = '';
    if (ok) { var fi = fineIdx(st.D), mb = rangeBounds(F2M[fi], false), fb = rangeBounds(fi, true);
      bt = tu('band') + ' ' + (F2M[fi] === 0 ? '≤ 3' : '> ' + mb[0] + ' … ' + mb[1]) + ' mm' + ((fb[0] !== mb[0] || fb[1] !== mb[1]) ? ' · ' + tu('subBand') + ' ' + bandLabel(fi) : ''); }   /* v5.6: detto a parole (Sofia non capiva «a, b, c, r…zc: > 24 … 30») */
    var big = !ok && dInRange(st.D);   /* v6.0: quota numerica / 2768 oltre 500 mm: niente rosso, si dice cosa vale */
    el.textContent = ok ? bt : (big ? tu('bandBig') : tu('bandNo'));
    el.classList.toggle('tol-bad', !ok && !big);
  }

  /* v6.6 (collaudo, James): il registro di provenienza tradotto per l'app in inglese. L'originale italiano (NORME, PROVENIENZA) resta
     il registro ufficiale scritto al controllo di ogni fonte; questa è solo la sua traduzione da mostrare. */
  var PROV_EN = {
    ISO_286_1: { stato: 'current (last confirmed 2021); Technical Corrigendum 1:2013 READ and applied (the only numerical change up to 500 mm: ef 18…30 = −28)',
                 nota: 'used for: IT grades, fundamental deviations, the rule deriving holes from shafts (ES = −ei + Δ) and the definition of fits. Table 4 (fundamental deviations of shafts a…j) read on 24/09/2026: cd, ef, fg are tabulated up to 50 mm and blank above. The other formulas are those of Part 1 applied by the app; the values they give are checked against external sources.' },
    ISO_2768_1: { stato: 'current (confirmed). Table 1 (linear dimensions) TRANSCRIBED from two concordant external sources (amesweb.info and the HLH Rapid chart, 11/10/2026), NOT from the official text; Tables 2 (chamfers and radii) and 3 (angles) and Part 2 (geometrical H/K/L) are NOT in the module',
                  nota: 'used for: the general tolerances f/m/c/v for linear dimensions without individual indication, 8 ranges from 0.5 to 4000 mm (in the module up to 500 mm like the rest). «ISO 2768-mK» in the title block: m is for linear dimensions, K for geometrical ones (not covered).' },
    ISO_286_2: { stato: 'current (last confirmed 2021); Technical Corrigendum 1:2013 exists, NOT compared',
                 nota: 'used for: the tables of limit deviations. In the module hole values are DERIVED from the shaft tables with the Part 1 rule, not transcribed.' },
    GEN2768: { tabella: 'general tolerances for linear dimensions (Table 1): ± deviations for classes f, m, c, v in the 8 ranges 0.5…3, 3…6, 6…30, 30…120, 120…400, 400…1000, 1000…2000, 2000…4000 mm', unita: 'mm (±), in the module in µm',
               algoritmo: 'gen2768(class, D): range with the upper limit included («over X up to Y»), symmetric deviation ±t; v not provided below 3 mm, f not provided above 2000 mm; below 0.5 mm the deviation must be written on the drawing. 2 concordant sources, 30 cells.' },
    IT: { tabella: 'standard tolerance grades IT01…IT18 for the 13 main size ranges up to 500 mm', unita: 'µm (micrometres)',
          algoritmo: 'itVal(range, grade) = IT[range][grade+1]; the width of the tolerance zone is this value, used by every class.' },
    FD_MAIN: { tabella: 'fundamental deviations of shafts for letters d, e, f, g, h, cd, ef, fg (these three up to 50 mm, Table 4 + Cor.1:2013), k, m, n, p (main ranges)',
               algoritmo: 'letters a…h: the deviation is the UPPER one (es), the lower is es − IT. Letters k…zc: it is the LOWER one (ei), the upper is ei + IT. k applies only to IT4…IT7, otherwise 0.' },
    FD_FINE: { tabella: 'fundamental deviations of shafts for a, b, c, r, s, t, u, v, x, y, z, za, zb, zc (25 intermediate ranges)',
               algoritmo: 'as FD_MAIN, but on finer ranges; null = position not provided by the standard for that size → the class is refused instead of interpolated.' },
    J_SHAFT: { tabella: 'tabulated deviations of position j for shafts (j5, j6, j7, and j8 up to 3 mm)',
               algoritmo: 'tabulated value = LOWER deviation (ei); the upper is ei + IT. Position j follows no formula: outside these grades the class is refused.' },
    J_HOLE: { tabella: 'tabulated deviations of position J for holes (J6, J7, J8)', algoritmo: 'tabulated value = UPPER deviation (ES); the lower is ES − IT.' },
    FORI: { tabella: 'none: holes are DERIVED from shafts with the rule of the standard',
            algoritmo: 'A…H: EI = −es. K, M, N up to IT8 and P…ZC up to IT7: ES = −ei + Δ, with Δ = IT(grade) − IT(grade−1). Beyond those grades Δ = 0. Exception in the standard: M6 over 250 up to 315 = −9. js/JS = ±IT/2 exactly (old slide charts round to the micron).' },
    FASCE: { tabella: 'size ranges: 13 main and 25 intermediate, from 0 to 500 mm',
             algoritmo: 'fineIdx(D) finds the range with the upper limit INCLUDED («over X up to Y»): Ø18 is in range 10…18, Ø18.001 in 18…30. Above 500 mm the module refuses.' }
  };
  var PROV_ST_EN = { 'verificato-esterno': 'checked externally', 'derivato': 'derived', 'da-verificare': 'to be checked' };
  function provTestEn(x) { return String(x).replace(/(\d),(\d)/g, '$1.$2').replace('non prevista', 'not provided').replace('IT righe', 'IT rows').replace('IT crescente per grado', 'IT increasing by grade')
      .replace('IT non decrescente per fascia', 'IT non-decreasing by range').replace('monotonia', 'monotonicity').replace('ordine', 'order').replace('simmetria', 'symmetry').replace('errore', 'error'); }
  function renderProv() {
    var box = document.getElementById('tol-prov'); if (!box) return;
    var P = provenienza(), L2 = { it: { norma: 'Norma', ediz: 'Edizione', tab: 'Tabella nella norma', un: 'Unità', st: 'Stato', alg: 'Algoritmo', test: 'Test', fonte: 'Fonte, verificata il' },
                                  en: { norma: 'Standard', ediz: 'Edition', tab: 'Table in the standard', un: 'Unit', st: 'Status', alg: 'Algorithm', test: 'Tests', fonte: 'Source, checked on' } }[lang];
    /* v5.7: il registro resta scritto in italiano; v6.6: in inglese si mostra la sua traduzione PROV_EN, dichiarata (James) */
    var h = (lang === 'en' ? '<p class="tol-hint">English translation of the provenance record, which is written in Italian when each source is checked. Status: <i>derived</i> = calculated with the rule of the standard, <i>checked externally</i> = compared with external tables.</p>' : '') + '<table><tr><th>' + L2.norma + '</th><th>' + L2.ediz + '</th><th>' + L2.fonte + '</th></tr>';
    var en = lang === 'en', tr = function (k, f, v) { return en && PROV_EN[k] && PROV_EN[k][f] ? PROV_EN[k][f] : v; };
    Object.keys(P.norme).forEach(function (k) { var n = P.norme[k]; n = { sigla: n.sigla, edizione: n.edizione, fonte: n.fonte, verificato_il: n.verificato_il, titolo: n.titolo, stato: tr(k, 'stato', n.stato), nota: tr(k, 'nota', n.nota) }; h += '<tr><td class="nm">' + esc(n.sigla) + '</td><td>' + esc(n.edizione) + '</td><td>' + esc(n.fonte) + ' · ' + esc(n.verificato_il) + '<br>' + esc(n.titolo) + '<br><i>' + esc(n.stato) + '</i><br>' + esc(n.nota) + '</td></tr>'; });
    h += '</table><table style="margin-top:10px"><tr><th>' + L2.tab + '</th><th>' + L2.st + '</th><th>' + L2.alg + '</th></tr>';
    Object.keys(P.tabelle).forEach(function (k) {
      var d = P.tabelle[k], cls = d.stato === 'derivato' ? 'der' : (d.stato === 'verificato-esterno' ? 'ver' : '');
      d = { norma: d.norma, stato: d.stato, test: en ? d.test.map(provTestEn) : d.test, tabella: tr(k, 'tabella', d.tabella), unita: tr(k, 'unita', d.unita), algoritmo: tr(k, 'algoritmo', d.algoritmo), stTxt: en ? (PROV_ST_EN[d.stato] || d.stato) : d.stato };
      h += '<tr><td><span class="nm">' + esc(k) + '</span><br>' + esc(P.norme[d.norma].sigla) + ':' + esc(P.norme[d.norma].edizione) + '<br>' + esc(d.tabella) + '<br>' + L2.un + ': ' + esc(d.unita) +
           '</td><td class="st ' + cls + '">' + esc(d.stTxt) + '</td><td>' + esc(d.algoritmo) + '<br><i>' + L2.test + ':</i> ' + d.test.map(function (x) { return '«' + esc(x) + '»'; }).join(' · ') + '</td></tr>';
    });
    box.innerHTML = h + '</table>';
  }

  function saveState() {
    try { localStorage.setItem('tolIso.state', JSON.stringify({ D: $('tol-d').value, hl: $('tol-h-let').value, hg: $('tol-h-gr').value, sl: $('tol-s-let').value, sg: $('tol-s-gr').value, side: side, tab: tab, filter: filter, num: numSel, gen: gen })); } catch (e) {}
  }
  function render() {
    var st = getState(), out = '', msgs = [], zones = [];
    var dOk = st.D > 0 && st.D <= 500, dAny = dOk || dInRange(st.D);   /* v6.0: dAny = anche le quote numeriche oltre 500 mm */
    if (dAny) {
      if (lastD !== null && Math.abs(lastD - st.D) > 1e-9) {
        if (String($('tol-m').value).trim() !== '') $('tol-m').value = '';
        if (insp.mh || insp.ms) { insp.mh = ''; insp.ms = ''; }
      }
      lastD = st.D;
    }
    /* v4.8: scrittura non capita → messaggio che dice cosa correggere, e niente risultato (prima restava quello vecchio) */
    var dv = String($('tol-d').value).trim(), dBad = dv !== '' && isNaN(st.D);
    $('tol-d-wrap').classList.toggle('tol-bad', !dAny && dv !== '');
    $('tol-dmsg').textContent = (dBad && !dMsgHold) ? whyBad(dv) : '';
    if (!dAny && dv !== '' && !dBad) msgs.push(t('err').range);
    var mst = measState(); $('tol-m-wrap').classList.toggle('tol-bad', !!mst.bad); $('tol-mmsg').textContent = mst.bad ? mst.msg : '';
    if (dOk) {
      var H = st.hole ? limits('hole', st.hole.letter, st.hole.grade, st.D) : null;
      var S = st.shaft ? limits('shaft', st.shaft.letter, st.shaft.grade, st.D) : null;
      /* v6.4: nella scheda FORO non si parla dell'albero ricordato (e viceversa): «500 H7» dava «Albero ef7: non prevista…» rimasto da prima */
      if (H && !H.ok && tab !== 'shaft') msgs.push(t('hole') + ' ' + st.hole.letter + st.hole.grade + ': ' + t('err')[H.err]);
      if (S && !S.ok && tab !== 'hole') msgs.push(t('shaft') + ' ' + st.shaft.letter + st.shaft.grade + ': ' + t('err')[S.err]);
      if (H && H.ok) { out += resBlock(H); zones.push(H); }
      if (S && S.ok) { out += resBlock(S); zones.push(S); }
      if (H && H.ok && S && S.ok) { var ff = fit(st.D, st.hole, st.shaft); out += fitBlock(ff) + cmpTable(H, S) + inspectBlock(H, S, st.D) + pressBlock(ff, st.D); }
    }
    if (!out && !msgs.length) out = '<div class="tol-empty">' + t('empty') + '</div>';
    $('tol-out').innerHTML = out;
    $('tol-diagram-box').innerHTML = diagram(zones);
    var zh = zones.filter(function (z) { return z.kind === 'hole'; })[0] || null, zs = zones.filter(function (z) { return z.kind === 'shaft'; })[0] || null;
    $('tol-fitdraw-box').innerHTML = (dOk && zones.length) ? (photoReady ? fitDrawingPhoto(zh, zs, st.D) : fitDrawing(zh, zs, st.D)) : '';
    var ddet = $('tol-dim-det'); if (ddet) { var dShow = dOk && zones.length > 0; ddet.hidden = !dShow; $('tol-dim-box').innerHTML = (dShow && ddet.open) ? dimDrawing(zh, zs, st.D) : ''; }   /* v6.5: disegnato solo se aperto */
    var m = $('tol-msg'); m.innerHTML = msgs.map(esc).join('<br>'); m.classList.toggle('on', msgs.length > 0);
    ['hole', 'shaft'].forEach(function (k) {
      var cur = st[k] ? st[k].letter + st[k].grade : '';
      Array.prototype.forEach.call($('tol-' + (k === 'hole' ? 'h' : 's') + '-chips').children, function (b) { b.classList.toggle('on', b.getAttribute('data-cls') === cur); });
    });
    var gsel = $('tol-gen'); if (gsel) { if (gsel.value !== gen) gsel.value = gen; gsel.classList.toggle('on', !!gen && !numSel && !st[side] && tab !== 'fit'); }
    renderBand(st); markTable(st); renderSummary(st); buildFits(); if (tab === 'fit') buildFinder(); renderLot(); renderRep(); renderGlossAns();
    saveState();
  }

  function applyQuick() {
    var inp = $('tol-quick'), v = inp.value.trim(), wrap = $('tol-quick-wrap');
    if (!v) { wrap.classList.remove('tol-bad'); return; }
    var p = parse(v);
    wrap.classList.toggle('tol-bad', !p);
    if (!p) { var m = $('tol-msg'); m.textContent = t('bad'); m.classList.add('on'); return; }
    $('tol-d').value = p.D; viewFi = -1;
    $('tol-h-let').value = ''; $('tol-s-let').value = '';
    if (p.hole) setClass(p.hole);
    if (p.shaft) setClass(p.shaft);
    rebuildTables(); render(); noteRecent();
  }
  /* Recenti: il testo della quota corrente (classe sola o coppia), solo se il Ø e le classi sono validi */
  function noteRecent() {
    var st = getState(); if (!(st.D > 0 && st.D <= 500)) return;
    var H = st.hole && limits('hole', st.hole.letter, st.hole.grade, st.D), S = st.shaft && limits('shaft', st.shaft.letter, st.shaft.grade, st.D);
    if (tab === 'fit' && H && H.ok && S && S.ok) pushRecent(fmtD(st.D) + ' ' + st.hole.letter + st.hole.grade + '/' + st.shaft.letter + st.shaft.grade);
    else if (tab !== 'fit') { var q = currentQuota(); if (q) pushRecent(q); }
  }
  var dMsgHold = false;
  function liveClass(p) {
    if (p.hole && p.shaft) { setClass(p.hole); setClass(p.shaft); if (tab !== 'fit') setTab('fit'); }
    else if (p.hole) { setClass(p.hole); if (tab !== 'hole') setTab('hole'); }
    else if (p.shaft) { setClass(p.shaft); if (tab !== 'shaft') setTab('shaft'); }
  }
  function applyRecent(txt) {
    var p = parse(txt); if (!p) return;
    var nt = $('tol-note'); if (nt) nt.innerHTML = '';
    $('tol-d').value = p.D; viewFi = -1;
    if (p.num) { numSel = p.num; $('tol-' + (side === 'hole' ? 'h' : 's') + '-let').value = ''; if (tab === 'fit') setTab(side); rebuildTables(); render(); noteRecent(); return; }   /* v5.1 */
    numSel = null;
    if (p.hole && p.shaft) { setClass(p.hole); setClass(p.shaft); setTab('fit'); }
    else if (p.hole) { setClass(p.hole); setTab('hole'); }
    else if (p.shaft) { setClass(p.shaft); setTab('shaft'); }
    rebuildTables(); render(); noteRecent();
  }
  function rebuildTables() { buildTable(); buildCards(); }
  function setTab(tb) {
    if (!/^(hole|shaft|fit)$/.test(tb)) return;
    tab = tb; if (tab !== 'fit') side = tab;
    Array.prototype.forEach.call($('tol-tabs').children, function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    $('tol-panel-table').hidden = tab === 'fit';
    $('tol-panel-fit').hidden = tab !== 'fit';
    $('tol-filter').style.display = tab === 'fit' ? 'none' : '';
    $('tol-mbox').style.display = tab === 'fit' ? 'none' : '';
    var gb0 = $('tol-genbox'); if (gb0) gb0.style.display = tab === 'fit' ? 'none' : '';
    if (tab !== 'fit') rebuildTables();
  }
  function setFilter(f) {
    if (!(f in FILTERS)) return;
    filter = f;
    Array.prototype.forEach.call($('tol-filter').children, function (b) { b.classList.toggle('on', b.getAttribute('data-filter') === filter); });
    rebuildTables();
  }
  function moveBand(d) {
    var fi = Math.max(0, Math.min(R_FINE.length - 1, curFi() + d));
    viewFi = fi; buildCards(); markTable(getState());
  }

  function copyText(txt, el) {
    function done() { if (el.classList.contains('on')) return; var old = el.textContent; el.textContent = '✓ ' + t('copied'); el.classList.add('on'); setTimeout(function () { el.textContent = old; el.classList.remove('on'); }, 1100); }
    function legacy() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(ta); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, legacy); else legacy();
  }

  function mount() {
    root = $('view-tol');
    if (!root || root.getAttribute('data-tol-mounted')) return;
    root.setAttribute('data-tol-mounted', '1');
    fillSelects(); fillChips();
    try {
      var sv = JSON.parse(localStorage.getItem('tolIso.state') || 'null');
      classTouched = !!sv;   /* v5.7: senza stato salvato la classe H7/g6 è quella di partenza, non scelta */
      if (sv) { $('tol-d').value = sv.D; $('tol-h-let').value = sv.hl || ''; $('tol-h-gr').value = sv.hg || '7'; $('tol-s-let').value = sv.sl || ''; $('tol-s-gr').value = sv.sg || '6';
                if (sv.side === 'shaft') side = 'shaft'; if (sv.tab && /^(hole|shaft|fit)$/.test(sv.tab)) tab = sv.tab; else tab = side; if (sv.filter in FILTERS) filter = sv.filter;
                if (sv.num && sv.num.src) numSel = sv.num; if (sv.gen && GEN2768[sv.gen]) gen = sv.gen; }
      else { $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; }
    } catch (e) { $('tol-h-let').value = 'H'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; }
    Array.prototype.forEach.call($('tol-filter').children, function (b) { b.classList.toggle('on', b.getAttribute('data-filter') === filter); });
    loadRecent(); renderRecent(); loadFav(); renderFav(); loadRep(); loadLot(); preloadPhoto();
    try { if (window.matchMedia && window.matchMedia('(min-width: 900px), (min-width: 800px) and (min-height: 600px)').matches) $('tol-fits-det').open = true; } catch (e) {}
    setTab(tab); buildItTable(); renderProv(); buildFinder(); buildGloss();
    $('tol-gloss-q').addEventListener('input', renderGlossAns);
    if (tab === 'fit') rebuildTables();

    ['tol-h-let', 'tol-h-gr', 'tol-s-let', 'tol-s-gr'].forEach(function (id) {
      $(id).addEventListener('input', function () { classTouched = true; render(); }); $(id).addEventListener('change', function () { classTouched = true; render(); });
    });
    /* campo unico (v4.8): la classe scritta vale SUBITO, mentre si scrive — prima la barra in basso mostrava la classe vecchia fino a Invio
       e un errore di battitura («40 F7/h6x») lasciava il giudizio DENTRO/FUORI su H7. Invio / uscita: in più nei recenti e tastiera chiusa. */
    var dHold = null, tabAtType = null;   /* v5.6: la scheda in cui si è cominciato a scrivere il Ø */
    $('tol-d').addEventListener('input', function () {
      viewFi = -1; var v = this.value.trim(), p = /[a-z]/i.test(v) ? parse(v) : null;
      if (p) liveClass(p);
      dMsgHold = true; clearTimeout(dHold); dHold = setTimeout(function () { dMsgHold = false; render(); }, 900);
      rebuildTables(); render();
    });
    function applyD() {
      dMsgHold = false; var t0 = tabAtType || tab, v = $('tol-d').value.trim(); if (!/[a-z\u00B1+\/\-\u2212]/i.test(v) && !/2768/.test(v)) { render(); return; } var p = parse(v); if (!p) { render(); return; }   /* v5.1: anche «40 ±0,05», «40 +0,02/−0,01», «40 2768-m» passano di qui */
      applyRecent(v); $('tol-d').blur();
      /* v4.9: dopo una classe sola, diciamo come l'abbiamo letta e offriamo il contrario: «30K6» → FORO K6, era l'albero k6? */
      var notes = [], it = lang !== 'en';
      if (p.envelope) notes.push(it ? 'Ⓔ letta e ignorata: l\'app controlla la dimensione, non il requisito d\'inviluppo (ISO 8015 / ISO 14405).' : 'Ⓔ read and ignored: the app checks the size, not the envelope requirement (ISO 8015 / ISO 14405).');
      /* v5.6: la nota solo quando la lettera CONTRADDICE la scheda in cui si stava scrivendo (prima usciva a ogni quota e nessuno la leggeva più):
         «400 h7» scritto in FORO → passa ad ALBERO e lo dice; «40 H7» in FORO → niente nota */
      var cOne = !p.num && ((p.hole && !p.shaft) || (p.shaft && !p.hole)) ? (p.hole || p.shaft) : null;
      var cOk = cOne && p.D > 0 && p.D <= 500 && limits(p.hole ? 'hole' : 'shaft', cOne.letter, cOne.grade, p.D).ok;
      tabAtType = null;
      if (cOk && (p.hole ? t0 !== 'hole' : t0 !== 'shaft')) {
        var c = p.hole || p.shaft, isH = !!p.hole, sw = (isH ? c.letter.toLowerCase() : c.letter.toUpperCase()) + c.grade, q = fmtD(p.D) + ' ' + sw;
        notes.push((it ? ('Letto come ' + (isH ? 'FORO ' : 'ALBERO ') + c.letter + c.grade + (isH ? ' (maiuscola). Era l\'albero ' : ' (minuscola). Era il foro ') + sw + '?')
                       : ('Read as ' + (isH ? 'HOLE ' : 'SHAFT ') + c.letter + c.grade + (isH ? ' (capital). Did you mean the shaft ' : ' (lower case). Did you mean the hole ') + sw + '?'))
                   + ' <button type="button" class="tol-chip" data-quick="' + esc(q) + '">' + (isH ? (it ? 'Albero ' : 'Shaft ') : (it ? 'Foro ' : 'Hole ')) + sw + '</button>');
      }
      /* v5.7: note di buon senso (Samir, Luigi, Paolo, Elena): classe insolita, tolleranza numerica enorme, coppia scritta al contrario, K/H/L della 2768 */
      var usual = COLS.hole.concat(COLS.shaft, ['H4', 'D8', 'd7', 'd8', 'g4', 'h4', 'js4', 'k4']);
      [p.hole, p.shaft].forEach(function (c) { if (c && usual.indexOf(c.letter + c.grade) < 0) notes.push(it ? 'Classe insolita: ' + c.letter + c.grade + ' non è fra quelle delle tabelle. Controlla il disegno.' : 'Unusual class: ' + c.letter + c.grade + ' is not one of the chart classes. Check the drawing.'); });
      if (p.num && p.num.src === 'num' && Math.max(Math.abs(p.num.up), Math.abs(p.num.lo)) >= 1000) notes.push(it ? 'Tolleranza di ' + p.num.name + ' mm: è giusta? Se intendevi centesimi scrivi per esempio ±0,05.' : 'Tolerance of ' + p.num.name + ' mm: is it right? If you meant hundredths type e.g. ±0.05.');
      if (p.hole && p.shaft && /[a-z]{1,2}\s?\d{1,2}\s*[\/\- ]?\s*[A-Z]{1,2}\s?\d/.test(v)) notes.push(it ? 'Letto come ' + p.hole.letter + p.hole.grade + '/' + p.shaft.letter + p.shaft.grade + ': il foro (maiuscolo) si scrive per primo.' : 'Read as ' + p.hole.letter + p.hole.grade + '/' + p.shaft.letter + p.shaft.grade + ': the hole (capitals) comes first.');
      if (p.num && p.num.src === '2768' && /[fmcv][KHL]\s*$/.test(v)) notes.push(it ? 'La lettera ' + v.trim().slice(-1) + ' (ISO 2768-2, tolleranze geometriche) è letta ma non applicata: l\'app usa solo la parte 1, quote lineari.' : 'The letter ' + v.trim().slice(-1) + ' (ISO 2768-2, geometrical tolerances) is read but not applied: the app uses part 1 only, linear dimensions.');
      $('tol-note').innerHTML = notes.join('<br>');
    }
    (function () { var w = $('tol-table') && $('tol-table').parentNode; if (w) w.addEventListener('scroll', tableShadow); window.addEventListener('resize', tableShadow); window.addEventListener('orientationchange', function () { setTimeout(function () { lastMarkKey = ''; render(); }, 350); }); })();   /* v6.3: girando l'iPad la tabella torna alla tua riga */
    (function () {   /* v6.1: «Collaudo» nella barra: apre il riquadro delle misure di foro e albero e ci porta lì */
      var b = $('tol-sum-insp'); if (!b) return;
      b.addEventListener('click', function () {
        insp.open = true; render();
        var d = $('tol-insp-det'); if (!d) return; d.open = true;
        try { d.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { d.scrollIntoView(); }
        var i = d.querySelector('[data-insp="mh"]'); if (i && !i.value) setTimeout(function () { try { i.focus(); } catch (e) {} }, 400);
      });
    })();
    (function () {   /* v6.0: barra in basso riducibile, la scelta resta */
      var b = $('tol-sum-min'); if (!b) return;
      try { if (localStorage.getItem('tolIso.sumMin') === '1') document.body.classList.add('tol-sum-min'); } catch (e) {}
      b.addEventListener('click', function () {
        var on = !document.body.classList.contains('tol-sum-min'); document.body.classList.toggle('tol-sum-min', on);
        try { localStorage.setItem('tolIso.sumMin', on ? '1' : '0'); } catch (e) {}
        renderSummary(getState());
      });
    })();
    $('tol-d').addEventListener('input', function () { $('tol-note').innerHTML = ''; });
    $('tol-d').addEventListener('keydown', function (e) { if (e.key === 'Enter') applyD(); });
    $('tol-d').addEventListener('change', applyD);
    ['input', 'change'].forEach(function (ev) { $('tol-m').addEventListener(ev, render); });
    $('tol-m').addEventListener('keydown', function (e) { if (e.key === 'Enter') { if (lot.open && lotQuota()) { openLot(true, true); return; } this.blur(); } });   /* v5.0: con il lotto aperto, Invio = «+ Lotto»; v5.7: la tastiera resta aperta e la pagina non salta (Samir: misura dopo misura) */
    /* v4.8: schermo basso (telefono in orizzontale o tastiera aperta): mentre si scrive nei due campi in alto la barra in basso
       non li copre; torna con Invio o uscendo dal campo */
    $('tol-d').addEventListener('focus', function () { tabAtType = tab; });
    /* v5.6: il campo toccato non deve finire sotto la barra fissa in basso (in modo Officina è alta mezzo schermo): si scorre quanto basta */
    function aboveBar(el) { setTimeout(function () { var bar = $('tol-summary'); if (!bar || bar.hidden || document.body.classList.contains('tol-typing')) return;
      var r = el.getBoundingClientRect(), top = bar.getBoundingClientRect().top; if (r.bottom > top - 12) window.scrollBy(0, r.bottom - top + 24); }, 350); }
    ['tol-d', 'tol-m'].forEach(function (id) { $(id).addEventListener('focus', function () { aboveBar(this); }); });
    ['tol-d', 'tol-m'].forEach(function (id) {
      $(id).addEventListener('focus', function () { if (window.innerHeight < 660) document.body.classList.add('tol-typing'); });
      $(id).addEventListener('blur', function () { document.body.classList.remove('tol-typing'); });
    });
    $('tol-quick').addEventListener('keydown', function (e) { if (e.key === 'Enter') applyQuick(); });
    $('tol-quick').addEventListener('change', applyQuick);
    /* v6.8: campi del cartiglio del disegno quotato: ridisegna subito la tavola aperta */
    root.addEventListener('input', function (e) { var el = e.target; if (el && el.hasAttribute && el.hasAttribute('data-dimci')) { dimInfoSet(el.getAttribute('data-dimci'), String(el.value).trim()); var dd = $('tol-dim-det'); if (dd && dd.open && !dd.hidden) $('tol-dim-box').innerHTML = dimNow(); } });
    [].forEach.call(document.querySelectorAll('[data-dimci]'), function (el) { el.value = dimInfo()[el.getAttribute('data-dimci')] || ''; });
    root.addEventListener('input', function (e) { var el = e.target; if (el && el.hasAttribute && el.hasAttribute('data-rep')) { rep[el.getAttribute('data-rep')] = String(el.value).trim(); saveRep(); if (el.getAttribute('data-rep') === 'U') { renderSummary(getState()); renderLot(); } renderRep(); } });   /* v5.6: U vale subito anche nella barra e nel lotto */
    root.addEventListener('change', function (e) {
      var el = e.target; if (!el || !el.hasAttribute) return;
      if (el.hasAttribute('data-rep')) { rep[el.getAttribute('data-rep')] = String(el.value).trim(); saveRep(); renderRep(); return; }
      if (el.hasAttribute('data-insp')) { insp[el.getAttribute('data-insp')] = String(el.value).trim(); insp.open = true; renderKeepFocus(); return; }
      if (!el.hasAttribute('data-press')) return;
      var k = el.getAttribute('data-press'), v = String(el.value);
      if (k === 'mh' || k === 'ms') { press[k] = v; press[k === 'mh' ? 'Eh' : 'Es'] = null; press[k === 'mh' ? 'nuh' : 'nus'] = null; if (k === 'mh') press.Re = null; }
      else { var n = numIn(v); press[k] = (n !== null && isFinite(n)) ? n : null; press.bad = press.bad || {}; if (n !== null && !isFinite(n)) press.bad[k] = v; else delete press.bad[k]; }   /* v5.7: «12O» non diventa in silenzio il valore predefinito (Franco) */
      press.open = true; renderKeepFocus();
    });
    /* v4.8: «change» arriva quando si esce dal campo (Tab): render() ricostruisce i campi e il cursore finiva nel vuoto.
       Si ricalcola DOPO che il fuoco è passato al campo seguente, e lo si rimette lì (stesso data-press / data-insp) */
    var tabNext = null;
    root.addEventListener('keydown', function (e) { var el = e.target; if (e.key === 'Tab' && el && el.hasAttribute && (el.hasAttribute('data-press') || el.hasAttribute('data-insp'))) tabNext = { el: el, back: e.shiftKey }; else if (e.key !== 'Tab') tabNext = null; }, true);
    function fieldKey(el) { return el.hasAttribute('data-press') ? '[data-press="' + el.getAttribute('data-press') + '"]' : '[data-insp="' + el.getAttribute('data-insp') + '"]'; }
    function renderKeepFocus() {
      var tn = tabNext, k = tn ? fieldKey(tn.el) : null; tabNext = null;
      render();   /* subito (i test e chi legge il risultato lo vogliono aggiornato) */
      if (!k) return;
      setTimeout(function () {   /* poi il cursore va nel campo dopo (o prima, con Maiusc+Tab) nei campi ricostruiti */
        var all = Array.prototype.slice.call(root.querySelectorAll('[data-press],[data-insp]')), at = -1;
        all.forEach(function (x, i) { if (at < 0 && x.matches(k)) at = i; });
        var nx = at >= 0 ? all[at + (tn.back ? -1 : 1)] : null;
        if (nx && (document.activeElement === document.body || !root.contains(document.activeElement))) { nx.focus(); try { if (nx.select) nx.select(); } catch (e) {} }
      }, 0);
    }
    $('tol-gen').value = gen;
    $('tol-gen').addEventListener('change', function () { gen = GEN2768[this.value] ? this.value : ''; if (gen) { numSel = null; $('tol-' + (side === 'hole' ? 'h' : 's') + '-let').value = ''; } rebuildTables(); render(); noteRecent(); });
    ['tol-find-a', 'tol-find-b'].forEach(function (id) { $(id).addEventListener('input', function () { finder[id === 'tol-find-a' ? 'a' : 'b'] = String(this.value).trim(); finder.all = false; buildFinder(); }); });
    $('tol-find-basis').addEventListener('change', function () { finder.basis = this.value; finder.all = false; buildFinder(); });
    $('tol-find-sort').addEventListener('change', function () { finder.sort = this.value; finder.all = false; buildFinder(); });
    root.addEventListener('toggle', function (e) { if (e.target && e.target.id === 'tol-find-det') buildFinder(); if (e.target && e.target.id === 'tol-press-det') press.open = e.target.open; if (e.target && e.target.id === 'tol-insp-det') insp.open = e.target.open; if (e.target && e.target.id === 'tol-dim-det' && e.target.open) render(); }, true);
    root.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-cls],[data-tab],[data-filter],[data-band],[data-copy],[data-share],[data-quick],[data-fit],[data-favdel],[data-recdel],[data-ft],[data-findmore],[data-lotdel],#tol-sum-lot,#tol-lot-add,#tol-lot-clear,#tol-lot-close,#tol-lot-new,#tol-sum-gloss,#tol-fav-btn,#tol-sheet-btn,#tol-rep-btn,#tol-sum-rep,#tol-rep-close,#tol-rep-print,#tol-rep-share,#tol-rep-copy,#tol-dim-pdf,#tol-dim-img,#tol-dim-rep,[data-dimrm]') : null;
      if (!el || !root.contains(el)) return;
      if (el.id === 'tol-fav-btn') { var q = currentQuota(); if (!q) { TolISO.showAlert(lang === 'it' ? 'Prima imposta un Ø e almeno una classe.' : 'Set a Ø and at least one class first.'); return; } var nm = window.prompt(lang === 'it' ? 'Nome del preferito (es. Perno pinza):' : 'Favourite name (e.g. Gripper pin):', q); if (nm !== null) addFav(nm, q); return; }
      if (el.hasAttribute('data-favdel')) { var fi0 = parseInt(el.getAttribute('data-favdel'), 10), f0 = fav[fi0]; if (f0 && window.confirm((lang === 'it' ? 'Eliminare il preferito «' : 'Delete favourite “') + f0.n + (lang === 'it' ? '»?' : '”?'))) delFav(fi0); return; }
      if (el.hasAttribute('data-recdel')) { delRecent(parseInt(el.getAttribute('data-recdel'), 10)); return; }
      if (el.hasAttribute('data-ft')) { finder.type = el.getAttribute('data-ft'); finder.all = false; buildFinder(); return; }
      if (el.hasAttribute('data-findmore')) { finder.all = !finder.all; buildFinder(); return; }
      if (el.id === 'tol-sum-lot') { openLot(true); return; }
      if (el.id === 'tol-lot-add') { var ta = $('tol-lot-in'), n0 = lotAdd(ta.value, null, true); if (n0) ta.value = ''; else if (!lotQuota()) showAlert(rl('needQ')); renderLot(); render(); return; }
      if (el.hasAttribute('data-lotdel')) { lotDel(parseInt(el.getAttribute('data-lotdel'), 10)); renderLot(); render(); return; }
      if (el.id === 'tol-lot-clear') {   /* v5.7: due tocchi entro 3 s (Samir: un tocco cancellava tutto il lotto, attaccato a «Chiudi») */
        if (!el.classList.contains('sure')) { el.classList.add('sure'); el.textContent = lang === 'en' ? 'Sure? Tap again' : 'Sicuro? Tocca ancora'; setTimeout(function () { el.classList.remove('sure'); el.textContent = lang === 'en' ? 'Clear' : 'Svuota'; }, 3000); return; }
        el.classList.remove('sure'); el.textContent = lang === 'en' ? 'Clear' : 'Svuota'; lotClear(); renderLot(); render(); return; }
      if (el.id === 'tol-lot-new') { lotClear(); LS().q = lotQuota() || ''; renderLot(); render(); return; }
      if (el.id === 'tol-lot-close') { lot.open = false; renderLot(); return; }
      if (el.id === 'tol-rep-btn' || el.id === 'tol-sum-rep') { openRep(); return; }
      if (el.id === 'tol-sum-gloss') { var stg = getState(); openGloss(tab !== 'fit' ? sideName(stg) : ((stg.hole || stg.shaft) ? (stg.hole || stg.shaft).letter + (stg.hole || stg.shaft).grade : '')); return; }
      if (el.id === 'tol-rep-close') { rep.open = false; renderRep(); return; }
      if (el.id === 'tol-rep-print') { var d1 = reportData(); if (d1.err) { showAlert(rl(d1.err)); return; } renderRep(); API.repPrint = true; var pb1 = document.getElementById('tol-print-btn'); if (pb1) pb1.click(); return; }
      if (el.id === 'tol-rep-share') { var d2 = reportData(); if (d2.err) { showAlert(rl(d2.err)); return; } shareText(reportText(d2), el); return; }
      if (el.id === 'tol-rep-copy') { var d3 = reportData(); if (d3.err) { showAlert(rl(d3.err)); return; } copyText(reportText(d3), el); return; }
      if (el.id === 'tol-sheet-btn') { var pb = document.getElementById('tol-print-btn'); if (pb) pb.click(); return; }
      /* v6.5: disegno quotato */
      if (el.id === 'tol-dim-pdf') { var dz = dimNow(); if (!dz) { showAlert(lang === 'it' ? 'Prima imposta un Ø e almeno una classe.' : 'Set a Ø and at least one class first.'); return; } $('tol-dim-print-box').innerHTML = dz; API.dimPrint = true; var pb2 = document.getElementById('tol-print-btn'); if (pb2) pb2.click(); return; }
      if (el.id === 'tol-dim-img') { dimSaveImage(el); return; }
      if (el.id === 'tol-dim-rep') { rep.dis = true; if (!openRep()) showAlert(rl(reportData().err) + (lang === 'it' ? ' Il disegno quotato resta allegato: apparirà nel Rapporto.' : ' The dimensioned drawing stays attached: it will appear in the Report.')); return; }
      if (el.hasAttribute('data-dimrm')) { rep.dis = false; renderRep(); return; }
      if (el.hasAttribute('data-copy')) { copyText(el.getAttribute('data-copy'), el); return; }
      if (el.hasAttribute('data-share')) { shareText(el.getAttribute('data-share'), el); return; }
      if (el.hasAttribute('data-quick')) { applyRecent(el.getAttribute('data-quick')); return; }
      if (el.hasAttribute('data-fit')) { var pf = parse('1 ' + el.getAttribute('data-fit')); if (pf) { setClass(pf.hole); setClass(pf.shaft); render(); noteRecent(); } return; }
      if (el.hasAttribute('data-tab')) { setTab(el.getAttribute('data-tab')); render(); return; }
      if (el.hasAttribute('data-filter')) { setFilter(el.getAttribute('data-filter')); render(); return; }
      if (el.hasAttribute('data-band')) { moveBand(parseInt(el.getAttribute('data-band'), 10)); return; }
      var c = parseClass(el.getAttribute('data-cls'));
      if (!c) return;
      if (el.classList.contains('tol-chip') && el.classList.contains('on')) { $('tol-' + (c.kind === 'hole' ? 'h' : 's') + '-let').value = ''; }  /* secondo clic = deseleziona */
      else setClass(c);
      var fi = el.tagName === 'TD' ? parseInt(el.parentNode.getAttribute('data-fi'), 10) : (el.hasAttribute('data-fi') ? parseInt(el.getAttribute('data-fi'), 10) : -1);
      if (fi >= 0) {                                 /* dalla parete o dalle schede: se il nominale è fuori fascia, porta il nominale nella fascia cliccata */
        var rb = rangeBounds(fi, true), D = dIn();
        if (!(D > rb[0] && D <= rb[1])) { $('tol-d').value = rb[1]; viewFi = -1; buildCards(); }
      }
      render(); noteRecent();
    });
    render();
  }

  function setLang(l) {
    if (!T[l]) return;
    lang = l;
    if (!root) return;
    fillSelects(); rebuildTables(); buildItTable(); renderProv(); buildGloss(); render(); renderRecent(); renderFav();
    var mi = $('tol-m'); if (mi) mi.placeholder = mi.getAttribute('data-ph-' + lang) || mi.placeholder;
    Array.prototype.forEach.call(document.querySelectorAll('#tol-rep input[data-ph-it]'), function (i) { i.placeholder = i.getAttribute('data-ph-' + lang); });
    renderLot(); renderRep();
  }
  function printLabel() { return side === 'hole' ? tu('printHole') : tu('printShaft'); }
  function getUI() { return { tab: tab, side: side, filter: filter, viewFi: viewFi, cols: colsFor(side) }; }
  function pressPreset(o) { Object.keys(o).forEach(function (k) { press[k] = o[k]; }); }
  function showAlert(msg) { var a = document.getElementById('tol-alert'); if (!a) return; a.textContent = msg; a.classList.add('on'); }

  /* ════════ AUTOTEST DELLA UI (solo nel browser, dopo mount) — la parete e le schede devono dire esattamente quello che dice limits() ════════ */
  function uiTest() {
    var pass = 0, fail = 0, failures = [];
    function ck(name, cond) { if (cond) pass++; else { fail++; failures.push(name); } }
    if (!root) return { pass: 0, fail: 1, total: 1, failures: ['UI non montata'] };
    var keep = { tab: tab, side: side, filter: filter, viewFi: viewFi, D: $('tol-d').value, hl: $('tol-h-let').value, hg: $('tol-h-gr').value, sl: $('tol-s-let').value, sg: $('tol-s-gr').value };
    function cellTxt(td) { return td.innerHTML.replace(/<br>/g, '|'); }
    /* 1. parete: ogni casella == limits, per tutte le fasce e tutte le colonne, entrambi i lati */
    setFilter('all');
    ['hole', 'shaft'].forEach(function (k) {
      setTab(k);
      var rows = $('tol-table').querySelectorAll('tbody tr'), cols = COLS[k];
      ck('parete ' + k + ': 25 fasce', rows.length === 25);
      ck('parete ' + k + ': ' + cols.length + ' colonne', $('tol-table').querySelectorAll('thead th[data-col]').length === cols.length);
      Array.prototype.forEach.call(rows, function (tr, fi) {
        var rb = rangeBounds(fi, true), tds = tr.querySelectorAll('td');
        cols.forEach(function (c, i) {
          var pc = parseClass(c), o = limits(k, pc.letter, pc.grade, rb[1]), td = tds[i];
          if (o.ok) ck('parete ' + k + ' ' + c + ' @' + rb[1] + ': ' + um(o.up) + '|' + um(o.lo), td.getAttribute('data-cls') === c && cellTxt(td) === um(o.up) + '|' + um(o.lo));
          else ck('parete ' + k + ' ' + c + ' @' + rb[1] + ': non prevista', td.classList.contains('tol-na') && !td.hasAttribute('data-cls'));
        });
      });
      /* 2. schede: per ogni fascia, esattamente le colonne, nell'ordine di COLS, con «na» dove limits rifiuta */
      for (var fi = 0; fi < 25; fi++) {
        viewFi = fi; buildCards();
        var cards = $('tol-cards').querySelectorAll('.tol-card'), rb2 = rangeBounds(fi, true), okAll = cards.length === cols.length;
        cols.forEach(function (c, i) {
          var pc = parseClass(c), o = limits(k, pc.letter, pc.grade, rb2[1]), cd = cards[i];
          if (!cd) { okAll = false; return; }
          if (cd.querySelector('.k').textContent !== c) okAll = false;
          if (o.ok) { if (cd.getAttribute('data-cls') !== c || cd.querySelector('.v').textContent !== um(o.up) + ' / ' + um(o.lo) || cd.classList.contains('tol-na')) okAll = false; }
          else if (!cd.classList.contains('tol-na') || cd.hasAttribute('data-cls')) okAll = false;
        });
        ck('schede ' + k + ' fascia ' + bandLabel(fi), okAll);
      }
      var lets = $('tol-cards').querySelectorAll('.tol-let'), uniq = {}; cols.forEach(function (c) { uniq[parseClass(c).letter] = 1; });
      ck('schede ' + k + ': un titolo per lettera', lets.length === Object.keys(uniq).length);
    });
    viewFi = -1;
    /* 3. filtri: solo i gradi dichiarati, in parete e in schede */
    Object.keys(FILTERS).forEach(function (f) {
      setFilter(f); var r = FILTERS[f];
      ['hole', 'shaft'].forEach(function (k) {
        setTab(k);
        var ths = $('tol-table').querySelectorAll('thead th[data-col]'), ok = true, n = 0;
        Array.prototype.forEach.call(ths, function (th) { var g = parseClass(th.getAttribute('data-col')).grade; n++; if (r && (g < r[0] || g > r[1])) ok = false; });
        var exp = COLS[k].filter(function (c) { var g = parseClass(c).grade; return !r || (g >= r[0] && g <= r[1]); }).length;
        ck('filtro ' + f + ' ' + k + ': ' + exp + ' colonne nei gradi giusti', ok && n === exp && $('tol-cards').querySelectorAll('.tol-card').length === exp);
      });
    });
    setFilter('all');
    /* 4. tocco: stessa fascia · fascia diversa · classe non prevista */
    setTab('hole'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; viewFi = -1; rebuildTables(); render();
    function clickCell(fi, cls) { var tr = $('tol-table').querySelector('tr[data-fi="' + fi + '"]'); var td = cls ? tr.querySelector('td[data-cls="' + cls + '"]') : tr.querySelector('td.tol-na'); td.click(); return td; }
    clickCell(6, 'G7');   /* Ø25 sta nella fascia fine 24…30 (indice 6) */
    ck('tocco stessa fascia: classe G7, Ø resta 25', $('tol-h-let').value === 'G' && $('tol-h-gr').value === '7' && $('tol-d').value === '25');
    ck('tocco: riepilogo Ø25 G7 +28/+7', /Ø25 G7/.test($('tol-sum-txt').textContent) && /\+28/.test($('tol-sum-txt').textContent) && $('tol-sum-copy').getAttribute('data-copy') === 'Ø25 G7 (+0,028/+0,007)');
    clickCell(9, 'H7');
    ck('tocco fascia diversa: Ø portato a 65, classe H7', $('tol-d').value === '65' && $('tol-h-let').value === 'H' && $('tol-h-gr').value === '7');
    ck('tocco fascia diversa: riepilogo 65,030 / 65,000', /65,030 \/ 65,000/.test($('tol-sum-txt').textContent));
    var before = $('tol-h-let').value + $('tol-h-gr').value + '|' + $('tol-d').value;
    clickCell(9, null);
    ck('tocco casella non prevista: niente cambia', before === $('tol-h-let').value + $('tol-h-gr').value + '|' + $('tol-d').value);
    /* schede: tocco su scheda di un'altra fascia */
    viewFi = 12; buildCards(); var cd = $('tol-cards').querySelector('.tol-card[data-cls="H8"]'); cd.click();
    ck('scheda altra fascia: Ø → 120, H8, schede tornano sulla fascia del Ø', $('tol-d').value === '120' && $('tol-h-gr').value === '8' && viewFi === -1 && /120/.test($('tol-bandlbl').textContent));
    ck('scheda selezionata evidenziata', $('tol-cards').querySelector('.tol-card.tol-sel') && $('tol-cards').querySelector('.tol-card.tol-sel').getAttribute('data-cls') === 'H8');
    /* frecce fascia */
    moveBand(1); ck('freccia +1: fascia 120…140, etichetta «altra fascia»', viewFi === 13 && /> 120/.test($('tol-bandlbl').textContent) && !$('tol-cards').querySelector('.tol-card.tol-sel'));
    moveBand(-1); moveBand(-1); ck('frecce -2: fascia 80…100', viewFi === 11);
    for (var i = 0; i < 30; i++) moveBand(1); ck('freccia oltre l\'ultima fascia: si ferma a 450…500', viewFi === 24 && $('tol-panel-table').querySelector('[data-band="1"]').disabled);
    /* 5. scheda ALBERO + riepilogo albero */
    setTab('shaft'); $('tol-d').value = '25'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; viewFi = -1; rebuildTables(); render();
    ck('albero: riepilogo Ø25 g6 es −7 ei −20 → 24,993 / 24,980', /Ø25 g6/.test($('tol-sum-txt').textContent) && /24,993 \/ 24,980/.test($('tol-sum-txt').textContent));
    ck('albero: fascia mostrata 24…30', /> 24 … 30/.test($('tol-band').textContent));
    /* 6. accoppiamento: riepilogo nascosto, pannello visibile */
    setTab('fit'); render();
    ck('accoppiamento: pannello visibile, parete nascosta; v4.8: riepilogo con la coppia e il gioco, e Copia', !$('tol-panel-fit').hidden && $('tol-panel-table').hidden && !$('tol-summary').hidden && /[A-Z]{1,2}\d+\/g6/.test($('tol-sum-txt').textContent) && /µm/.test($('tol-sum-txt').textContent) && /\(.*µm.*\)/.test($('tol-sum-copy').getAttribute('data-copy')));
    /* 7. Ø fuori campo */
    setTab('hole'); $('tol-d').value = '600'; render();
    ck('Ø 600: nessuna riga evidenziata, riepilogo nascosto, avviso', !$('tol-table').querySelector('tr.tol-cur') && $('tol-summary').hidden && $('tol-band').classList.contains('tol-bad'));
    /* 8. stato salvato */
    $('tol-d').value = '40'; setFilter('fine'); render();
    var sv = null; try { sv = JSON.parse(localStorage.getItem('tolIso.state')); } catch (e) {}
    ck('stato salvato: D 40, tab hole, filtro fine', sv && sv.D === '40' && sv.tab === 'hole' && sv.filter === 'fine' && sv.side === 'hole');
    /* 9. lingua: titoli e schede in EN, poi ritorno */
    setLang('en'); ck('EN: titolo parete', /HOLE tolerances/.test($('tol-table-title').textContent)); setLang('it'); ck('IT: titolo parete', /Tolleranze FORO/.test($('tol-table-title').textContent));
    /* 10. accoppiamenti consigliati: 20 righe, tipo calcolato dal modulo, tocco imposta la coppia */
    setTab('fit'); $('tol-d').value = '25'; render();
    var rows = $('tol-fits').querySelectorAll('.tol-fitrow');
    ck('consigliati: ' + FITS.length + ' righe', rows.length === FITS.length);
    ck('consigliati: H7/g6 a Ø25 = gioco, H7/p6 = forzato, H7/k6 = incerto', (function () { var m = {}; Array.prototype.forEach.call(rows, function (r) { m[r.getAttribute('data-fit')] = r.querySelector('i').textContent; }); return m['H7/g6'] === tu('clr') && m['H7/p6'] === tu('itf') && m['H7/k6'] === tu('trn'); })());
    $('tol-fits').querySelector('[data-fit="H7/p6"]').click();
    ck('consigliati: tocco H7/p6 → classi impostate e riga evidenziata', $('tol-h-let').value === 'H' && $('tol-h-gr').value === '7' && $('tol-s-let').value === 'p' && $('tol-s-gr').value === '6' && $('tol-fits').querySelector('.tol-fitrow.on').getAttribute('data-fit') === 'H7/p6');
    ck('consigliati: ogni coppia è calcolabile a Ø25 e a Ø300', FITS.every(function (f) { return [25, 300].every(function (D) { var r = fit(D, parseClass(f[0]), parseClass(f[1])); return r && r.type; }); }));
    /* 11. controllo misura: dentro, fuori sopra, fuori sotto; evidenziazione delle classi che contengono la misura */
    setTab('hole'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; viewFi = -1; rebuildTables();
    $('tol-m').value = '25.010'; render();
    ck('misura 25,010 su H7: DENTRO, 11 dal max, 10 dal min', /DENTRO/.test($('tol-sum-txt').textContent) && /11 µm dal max/.test($('tol-sum-txt').textContent) && /10 µm dal min/.test($('tol-sum-txt').textContent));
    ck('misura: H7 e le classi che la contengono sono evidenziate in parete e schede', $('tol-table').querySelector('tr.tol-cur td[data-cls="H7"]').classList.contains('tol-mok') && $('tol-cards').querySelector('.tol-card[data-cls="H7"]').classList.contains('tol-mok') && !$('tol-table').querySelector('tr.tol-cur td[data-cls="P7"]').classList.contains('tol-mok'));
    ck('misura: classesContaining coerente con limits', (function () { var cs = classesContaining('hole', 25.010, 25); return cs.indexOf('H7') >= 0 && cs.indexOf('H8') >= 0 && cs.indexOf('G7') >= 0 && cs.indexOf('P7') < 0 && cs.every(function (c) { var pc = parseClass(c), o = limits('hole', pc.letter, pc.grade, 25); return o.ok && 25.010 >= o.min - 1e-9 && 25.010 <= o.max + 1e-9; }); })());
    $('tol-m').value = '25.030'; render();
    ck('misura 25,030 su H7: FUORI, 9 µm oltre il massimo', /FUORI/.test($('tol-sum-txt').textContent) && /9 µm oltre il massimo/.test($('tol-sum-txt').textContent));
    $('tol-m').value = '24.995'; render();
    ck('misura 24,995 su H7: FUORI, 5 µm sotto il minimo', /FUORI/.test($('tol-sum-txt').textContent) && /5 µm sotto il minimo/.test($('tol-sum-txt').textContent));
    ck('misura: condividi porta il testo con l\'esito', /FUORI 24,995/.test($('tol-sum-share').getAttribute('data-share')));
    /* 11b. misura completa (v3.9): scostamento dal nominale, % usata, barra con il segno a pos% */
    $('tol-m').value = '25.010'; render();
    ck('misura 25,010 su foro H7: +10 µm dal nominale · si possono ancora togliere 11 µm (v5.7)', /\+10 µm dal nominale · si possono ancora togliere 11 µm/.test($('tol-sum-txt').textContent));
    ck('misura 25,010: barra con segno a 47,6% e limiti 25,000 / 25,021', (function () { var b = $('tol-sum-txt').querySelector('.mbar'); return b && !b.classList.contains('ko') && b.querySelector('.mk').style.left === '47.6%' && b.querySelector('.lo').textContent === '25,000' && b.querySelector('.hi').textContent === '25,021'; })());
    $('tol-m').value = '25.030'; render();
    ck('misura 25,030: barra rossa, segno fermo al bordo destro (100%)', (function () { var b = $('tol-sum-txt').querySelector('.mbar'); return b && b.classList.contains('ko') && b.querySelector('.mk').style.left === '100%'; })());
    ck('misura 25,030: +30 µm dal nominale, niente % fuori tolleranza (v4.8)', /\+30 µm dal nominale/.test($('tol-sum-txt').textContent) && !/143%/.test($('tol-sum-txt').textContent));
    $('tol-m').value = '24.995'; render();
    ck('misura 24,995: −5 µm dal nominale, segno al bordo sinistro (0%)', /−5 µm dal nominale/.test($('tol-sum-txt').textContent) && $('tol-sum-txt').querySelector('.mk').style.left === '0%');
    ck('misura: condividi porta esito e scostamento (v4.8: niente % fuori tolleranza)', /FUORI 24,995/.test($('tol-sum-share').getAttribute('data-share')) && /−5 µm dal nominale\)/.test($('tol-sum-share').getAttribute('data-share')));
    $('tol-m').value = ''; render();
    ck('misura vuota: niente esito, niente evidenziazione', !/DENTRO|FUORI/.test($('tol-sum-txt').textContent) && !$('tol-table').querySelector('.tol-mok'));
    /* 12. recenti: tocco registra, primo = più recente, senza doppioni, massimo 8, richiamo ripristina */
    var keepRecent = recent.slice(); recent = []; try { localStorage.removeItem('tolIso.recent'); } catch (e) {}
    clickCell(6, 'G7'); clickCell(6, 'H8'); clickCell(6, 'G7');
    ck('recenti: G7 in testa, H8 dopo, nessun doppione', recent.length === 2 && recent[0] === '25 G7' && recent[1] === '25 H8');
    for (var q = 0; q < 12; q++) { $('tol-d').value = String(30 + q); rebuildTables(); render(); clickCell(fineIdx(30 + q), 'H7'); }
    ck('recenti: massimo 8', recent.length === 8 && $('tol-recent').querySelectorAll('[data-quick]').length === 8);
    var rec0 = recent[0], rec1 = recent[1]; $('tol-recent').querySelector('[data-recdel="0"]').click();
    ck('recenti: ✕ toglie solo quella voce', recent.length === 7 && recent[0] === rec1 && recent.indexOf(rec0) < 0 && $('tol-recent').querySelectorAll('[data-recdel]').length === 7);
    $('tol-recent').querySelector('[data-quick="25 H8"]') ? 0 : pushRecent('25 H8');
    $('tol-recent').querySelector('[data-quick="25 H8"]').click();
    ck('recenti: richiamo «25 H8» → Ø 25, H8, scheda FORO', $('tol-d').value === '25' && $('tol-h-let').value === 'H' && $('tol-h-gr').value === '8' && tab === 'hole');
    pushRecent('40 H7/g6'); $('tol-recent').querySelector('[data-quick="40 H7/g6"]').click();
    ck('recenti: richiamo coppia → scheda ACCOPPIAMENTO con entrambe le classi', tab === 'fit' && $('tol-d').value === '40' && $('tol-s-let').value === 'g' && $('tol-s-gr').value === '6');
    recent = keepRecent; try { localStorage.setItem('tolIso.recent', JSON.stringify(recent)); } catch (e) {} renderRecent();
    /* 14. disegno dell'accoppiamento: presente con due classi, geometria in scala dichiarata */
    setTab('fit'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
    ck('disegno: SVG presente con H7/g6', !!$('tol-fitdraw-box').querySelector('svg.tol-fitdraw'));
    (function () { var H = limits('hole', 'H', 7, 25), S = limits('shaft', 'g', 6, 25), g = fitDrawGeom(H, S, 25);
      ck('disegno: zona foro alta IT7·s/2 e zona albero IT6·s/2', Math.abs((g.hole.min - g.hole.max) - H.it * g.s / 2) < 1e-9 && Math.abs((g.shaft.min - g.shaft.max) - S.it * g.s / 2) < 1e-9);
      ck('disegno: gioco minimo in px = (EI − es)·s/2', Math.abs((g.shaft.max - g.hole.min) - (H.lo - S.up) * g.s / 2) < 1e-9);
      ck('disegno: lo scostamento più grande vale 28 px', Math.abs(Math.max(Math.abs(H.up), Math.abs(H.lo), Math.abs(S.up), Math.abs(S.lo)) * g.s - 28) < 1e-9);
      ck('disegno: ingrandimento dichiarato = s / scala vera', Math.abs(g.k - g.s / (150 / 25000)) < 1e-9);
      var P = limits('shaft', 'p', 6, 25), gp = fitDrawGeom(H, P, 25);
      ck('disegno: H7/p6 albero max sopra foro min (interferenza)', gp.shaft.max < gp.hole.min && /interferenza max/.test((function () { $('tol-s-let').value = 'p'; render(); return $('tol-fitdraw-box').textContent; })()));
    })();
    $('tol-s-let').value = ''; render(); ck('disegno: solo foro → SVG comunque presente', !!$('tol-fitdraw-box').querySelector('svg'));
    $('tol-h-let').value = ''; render(); ck('disegno: nessuna classe → niente SVG', !$('tol-fitdraw-box').querySelector('svg'));
    /* 15. campo unico: quota completa nel campo Ø */
    setTab('hole'); $('tol-d').value = '40 g6'; $('tol-d').dispatchEvent(new Event('change'));
    ck('campo unico: «40 g6» → scheda ALBERO, Ø 40, g6', tab === 'shaft' && $('tol-d').value === '40' && $('tol-s-let').value === 'g' && $('tol-s-gr').value === '6');
    $('tol-d').value = '25 H7/g6'; $('tol-d').dispatchEvent(new Event('change'));
    ck('campo unico: «25 H7/g6» → ACCOPPIAMENTO', tab === 'fit' && $('tol-d').value === '25' && $('tol-h-gr').value === '7');
    $('tol-d').value = '25 XYZ'; $('tol-d').dispatchEvent(new Event('change'));
    ck('campo unico: testo non valido → campo segnato in rosso, niente cambia', $('tol-d-wrap').classList.contains('tol-bad') && tab === 'fit');
    /* 17. forzato in ACCOPPIAMENTO: compare solo con interferenza, i campi aggiornano i numeri */
    setTab('fit'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
    ck('forzato: assente con H7/g6', !$('tol-press-det'));
    $('tol-s-let').value = 'u'; render();
    ck('forzato: presente con H7/u6', !!$('tol-press-det') && /MPa/.test($('tol-press-det').textContent));
    pressPreset({ De: 50, di: 0, L: 25, mu: 0.10, mh: 'steel', ms: 'steel', Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29, Re: null }); render();
    ck('forzato: con i dati TolerangeLab mostra 83,0 MPa e 16,30 kN', /83,0/.test($('tol-press-det').textContent) && /16,30/.test($('tol-press-det').textContent));
    ck('forzato: senza Rz niente riga «Interferenza efficace»', !/Interferenza efficace/.test($('tol-press-det').textContent) && !!$('tol-press-det').querySelector('[data-press="Rzh"]'));
    ['Rzh', 'Rza'].forEach(function (k, i) { var e = $('tol-press-det').querySelector('[data-press="' + k + '"]'); e.value = i ? '2,5' : '4'; e.dispatchEvent(new Event('change', { bubbles: true })); });
    ck('forzato: Rz 4 + 2,5 → riga «Interferenza efficace» 21,8 µm e pressione più bassa di 83,0', press.Rzh === 4 && press.Rza === 2.5 && /Interferenza efficace[^]*21,8 µm/.test($('tol-press-det').textContent) && !/83,0/.test($('tol-press-det').textContent));
    pressPreset({ Rzh: 0, Rza: 0 }); render();
    ck('forzato: riga forza con tonnellate «≈ 1,66 t»', /16,30 kN\s*≈ 1,66 t/.test($('tol-press-det').textContent));
    ck('forzato: albero pieno → nessuna nota di chiusura del foro', !/si chiude di/.test($('tol-press-det').textContent));
    pressPreset({ di: 15 }); render();
    ck('forzato: boccola Ø interno 15 → nota «il foro interno si chiude di … µm»', /si chiude di [\d,]+…[\d,]+ µm/.test($('tol-press-det').textContent));
    pressPreset({ di: 0 }); render();
    var deIn = $('tol-press-det').querySelector('[data-press="De"]'); deIn.value = '100'; deIn.dispatchEvent(new Event('change', { bubbles: true }));
    ck('forzato: cambio Ø esterno mozzo → pressione più alta e scheda aperta', press.De === 100 && $('tol-press-det').open && !/83,0/.test($('tol-press-det').textContent));
    /* v5.8: attrito μ vuoto o con una lettera → niente errore di pagina, si usa 0,15 e si avvisa (Diego) */
    var muIn = $('tol-press-det').querySelector('[data-press="mu"]'), muOk = true;
    try { muIn.value = ''; muIn.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { muOk = false; }
    ck('v5.8 forzato con μ vuoto: nessun errore, il campo torna a 0,15', muOk && press.mu === null && $('tol-press-det').querySelector('[data-press="mu"]').value === '0,15' && /MPa/.test($('tol-press-det').textContent));
    muIn = $('tol-press-det').querySelector('[data-press="mu"]'); muOk = true;
    try { muIn.value = 'O,12'; muIn.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { muOk = false; }
    ck('v5.8 forzato con μ «O,12»: nessun errore e avviso «Valore non valido in «Attrito μ»»', muOk && /Valore non valido in «Attrito μ»: «O,12»/.test($('tol-press-det').textContent) && /MPa/.test($('tol-press-det').textContent));
    $('tol-d').value = '30'; $('tol-s-let').value = 'p'; render();
    ck('v5.8 forzato: dopo un μ non valido il cambio di classe aggiorna ancora la tabella', !!$('tol-press-det') && /Ø30 H7\/p6/.test($('tol-sum-txt').textContent));
    pressPreset({ De: null, di: 0, L: null, mu: 0.15, mh: 'steel', ms: 'steel', Eh: null, nuh: null, Es: null, nus: null, Re: null, open: false, bad: {} });
    /* 18. preferiti: salva con nome, richiama, elimina, massimo 24 */
    var keepFav = fav.slice(); fav = []; renderFav();
    setTab('fit'); $('tol-d').value = '12'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
    ck('preferiti: quota corrente «12 H7/g6»', currentQuota() === '12 H7/g6');
    addFav('Perno pinza', currentQuota()); addFav('Boccola', '30 H8/f7');
    ck('preferiti: due voci, ultima in testa, riga visibile', fav.length === 2 && fav[0].n === 'Boccola' && $('tol-fav').querySelectorAll('.fav').length === 2);
    $('tol-fav').querySelector('[data-quick="12 H7/g6"]').click();
    ck('preferiti: richiamo «Perno pinza» → Ø 12, H7/g6, scheda ACCOPPIAMENTO', tab === 'fit' && $('tol-d').value === '12' && $('tol-h-gr').value === '7' && $('tol-s-let').value === 'g');
    addFav('Perno pinza', '12 H7/g6'); ck('preferiti: stesso nome+quota non duplica', fav.length === 2);
    for (var q2 = 0; q2 < 30; q2++) addFav('x' + q2, '20 H7'); ck('preferiti: massimo 24', fav.length === 24);
    delFav(0); ck('preferiti: elimina', fav.length === 23);
    ck('preferiti: nome vuoto rifiutato', addFav('   ', '20 H7') === false);
    fav = keepFav; saveFav();
    /* 19. collaudo: dentro/fuori per foro e albero, gioco effettivo, verdetto */
    $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();   /* v4.9: prima il Ø, poi le misure */
    insp.mh = '25,010'; insp.ms = '24,985'; insp.open = true; render();
    ck('collaudo: foro DENTRO, albero DENTRO, gioco effettivo 25 µm, coppia conforme', /foro DENTRO/.test($('tol-insp-det').textContent) && /albero DENTRO/.test($('tol-insp-det').textContent) && /gioco effettivo/.test($('tol-insp-det').textContent) && /gioco effettivo\s*25 µm/.test($('tol-insp-det').textContent) && /Coppia conforme/.test($('tol-insp-det').textContent));
    insp.ms = '24,975'; render();
    ck('collaudo: albero 24,975 FUORI (5 µm sotto il min), coppia non conforme', /albero FUORI/.test($('tol-insp-det').textContent) && /5 µm sotto il min/.test($('tol-insp-det').textContent) && /NON conforme/.test($('tol-insp-det').textContent));
    $('tol-s-let').value = 'p'; insp.mh = '25,000'; insp.ms = '25,030'; render();
    ck('collaudo H7/p6: interferenza effettiva 30 µm', /interferenza effettiva\s*30 µm/.test($('tol-insp-det').textContent));
    ck('collaudo: per ogni pezzo anche scostamento dal nominale e % usata (foro 25,000 = 0 µm · 0%)', /0 µm dal nominale · si possono ancora togliere 21 µm/.test($('tol-insp-det').textContent) && /\+30 µm dal nominale/.test($('tol-insp-det').textContent));
    /* 19b. tabella di confronto foro | albero (v3.9) */
    ck('confronto: tabella con intestazioni Foro H7 / Albero p6 e 6 righe', (function () { var tb = $('tol-out').querySelector('.tol-cmp table'); if (!tb) return false; var th = tb.querySelectorAll('th'); return th.length === 3 && /Foro H7/.test(th[1].textContent) && /Albero p6/.test(th[2].textContent) && tb.querySelectorAll('tr').length === 7; })());
    ck('confronto: valori uguali a limits (H7 +21/0 · p6 +35/+22 a Ø25, 25,021 / 25,035)', (function () { var tx = $('tol-out').querySelector('.tol-cmp').textContent; return /\+21/.test(tx) && /\+35/.test(tx) && /\+22/.test(tx) && /25,021/.test(tx) && /25,035/.test(tx) && /IT7 = 21/.test(tx) && /IT6 = 13/.test(tx); })());
    $('tol-s-let').value = ''; render(); ck('confronto: senza albero niente tabella', !$('tol-out').querySelector('.tol-cmp')); $('tol-s-let').value = 'p';
    insp.mh = ''; insp.ms = ''; insp.open = false; render();
    ck('collaudo: senza misure solo il suggerimento', /Scrivi le due misure/.test($('tol-insp-det').textContent));
    ck('scheda PDF: tasto presente in ACCOPPIAMENTO', !!$('tol-sheet-btn'));
    /* 26. v4.7: aiuto all'installazione iPhone con i disegni dello schermo */
    (function () {
      var box = document.getElementById('tol-install'), was = box ? box.hidden : true;
      if (!window.tolInstallHint) { ck('install: tolInstallHint presente', false); return; }
      window.tolInstallHint.show('ios-safari');
      ck('install iPhone/Safari: due passi, due disegni (barra di Safari + foglio Condividi), voce evidenziata', box.querySelectorAll('.steps li').length === 2 && box.querySelectorAll('svg.fig').length === 2 && /Aggiungi alla schermata Home/.test(box.querySelector('svg.fig[aria-label="Foglio Condividi"]').textContent) && /Condividi/.test(box.textContent));
      window.tolInstallHint.show('ios-other');
      ck('install iPhone/Chrome: barra dell\'indirizzo con Condividi + foglio, tasto Copia il link', box.querySelectorAll('svg.fig').length === 2 && /utr-tiberti\.github\.io/.test(box.querySelector('svg.fig').textContent) && /Copia il link/.test(box.textContent));
      window.tolInstallHint.close(false); box.hidden = was;
    })();
    /* 25. v4.6: l'autoverifica del nucleo deve passare in TUTTE le lingue (sul telefono gira nella lingua dell'utente) */
    (function () { var keepL = lang; ['en', 'it'].forEach(function (L) { setLang(L); var r = selfTest(); ck('autoverifica del nucleo in «' + L + '»: ' + r.pass + '/' + r.total, r.fail === 0); }); setLang(keepL); })();
    /* 24. v4.5: glossario */
    (function () {
      ck('glossario: scheda chiusa all\'avvio, tabelle e termini generati', !$('tol-acc-gloss').open && $('tol-gloss-body').querySelectorAll('table').length === 2 && $('tol-gloss-body').querySelectorAll('dt').length === GLOSS.terms.it.length && $('tol-gloss-body').querySelectorAll('table tr').length === GLOSS.letters.length + GLOSS.grades.length + 2);
      setTab('hole'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; rebuildTables(); render();
      ck('glossario: tasto del riepilogo dice «Cos\'è H7?» (sul telefono «H7 ?»)', /^(Cos'è H7\?|H7 \?)$/.test($('tol-sum-gloss').textContent.trim()));
      $('tol-sum-gloss').click();
      ck('glossario: il tasto apre la scheda con H7 già scritto e spiegato coi numeri di Ø25', $('tol-acc-gloss').open && $('tol-gloss-q').value === 'H7' && /FORO BASE/.test($('tol-gloss-ans').textContent) && /25,021 mm/.test($('tol-gloss-ans').textContent));
      $('tol-gloss-q').value = 'k6'; $('tol-gloss-q').dispatchEvent(new Event('input'));
      ck('glossario: scrivendo k6 la spiegazione cambia (v5.7: a Ø25 tutta SOPRA, +15 / +2)', /tutta SOPRA/.test($('tol-gloss-ans').textContent) && /\+15 \/ \+2 µm/.test($('tol-gloss-ans').textContent));
      $('tol-d').value = '60'; render();
      ck('glossario: cambiando il Ø i numeri seguono (k6 Ø60 = +21 / +2)', /\+21 \/ \+2 µm/.test($('tol-gloss-ans').textContent));
      $('tol-gloss-q').value = 'xyz'; $('tol-gloss-q').dispatchEvent(new Event('input'));
      ck('glossario: classe sbagliata → messaggio', /Scrivi una classe|non riconosciuta|Parola non trovata/.test($('tol-gloss-ans').textContent));
      $('tol-gloss-q').value = ''; $('tol-gloss-q').dispatchEvent(new Event('input')); $('tol-acc-gloss').open = false; $('tol-d').value = '25'; render();
    })();
    /* 31. v5.5: lotto di accoppiamenti (scheda ACCOPPIAMENTO): coppie foro + albero */
    (function () {
      var keepTab = tab, keepF = { q: lotF.q, m: lotF.m.slice() }, keepOpen = lot.open, keepIm = insp.mh, keepIs = insp.ms, keepRep = rep.open;
      setTab('fit'); numSel = null; gen = ''; $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
      lotClear(); insp.mh = ''; insp.ms = '';
      ck('lotto coppie: quota attiva «25 H7/g6»', lotQuota() === '25 H7/g6');
      ck('lotto coppie: una coppia per riga (3 righe → 3 coppie, quota legata)', lotAdd('25,010 24,985\n25,030 24,990\n25,005 24,975') === 3 && lotF.q === '25 H7/g6' && lotF.m.length === 3);
      var L5 = lotFitLimits(), ls5 = lotStatsF(L5, 0);
      ck('lotto coppie: H7 25,000…25,021 · g6 24,980…24,993', Math.abs(L5.H.max - 25.021) < 1e-9 && Math.abs(L5.S.min - 24.980) < 1e-9 && Math.abs(L5.S.max - 24.993) < 1e-9);
      ck('lotto coppie: 1 conforme, 2 non conformi (foro FUORI nella 2ª, albero FUORI nella 3ª)', ls5.nOk === 1 && ls5.nKo === 2 && ls5.rows[1].zh === 'ko' && ls5.rows[1].zs === 'ok' && ls5.rows[2].zh === 'ok' && ls5.rows[2].zs === 'ko' && ls5.zone === 'ko');
      ck('lotto coppie: gioco effettivo 25 / 40 / 30 µm, min 25 max 40', ls5.rows[0].g === 25 && ls5.rows[1].g === 40 && ls5.rows[2].g === 30 && ls5.gmin === 25 && ls5.gmax === 40);
      ck('lotto coppie: statistica foro (min 25,005 max 25,030 campo 25 µm) e albero (24,975…24,990)', ls5.sh.min === 25.005 && ls5.sh.max === 25.03 && ls5.sh.range === 25 && ls5.ss.min === 24.975 && ls5.ss.max === 24.99);
      var keepLotN = lot.m.slice(); lotClear(); lotAdd('25,010 24,985 25,012 24,990'); ck('lotto coppie: una riga sola si accoppia a due a due', lotF.m.length === 2 && lotF.m[1] === '25,012 24,990');
      lotClear(); lotAdd('25,010 24,985 25,012'); ck('lotto coppie: numero dispari → ultima voce non valida, non conteggiata', lotStatsF(L5, 0).nBad === 1 && lotStatsF(L5, 0).nVal === 1);
      lotClear(); lotAdd('25,010 24,985\n25,030 24,990\n25,005 24,975');
      lot.open = true; render();
      ck('lotto coppie: riquadro aperto con titolo, «3 coppie» ed esito NON CONFORME', !$('tol-lot').hidden && /25 H7\/g6/.test($('tol-lot-ttl').textContent) && /3<\/b> coppie/.test($('tol-lot-prev').innerHTML) && /LOTTO NON CONFORME/.test($('tol-lot-prev').textContent));
      var dF = reportData();
      ck('lotto coppie: rapporto con Quantità 3, righe Coppia 1…3, gioco e interferenza, esito del lotto', !dF.err && dF.head.some(function (h) { return h[0] === 'Quantità' && h[1] === '3'; }) && dF.rows.filter(function (r) { return /^Coppia \d$/.test(r[0]); }).length === 3 && /gioco 25 µm/.test(dF.rows.filter(function (r) { return r[0] === 'Coppia 1'; })[0][1]) && /NON CONFORME/.test(dF.verdict) && /n\. 2 \(25,030 \/ 24,990 · Foro NON CONFORME\)/.test(dF.verdict));
      rep.open = true; renderRep();
      ck('lotto coppie: stampa con tabella (intestazione + 3 coppie), senza le righe Coppia duplicate', $('tol-rep-print-box').querySelectorAll('table.lot tr').length === 4 && !/Coppia 1/.test($('tol-rep-print-box').querySelector('table').textContent));
      rep.open = false; renderRep();
      lotClear(); insp.mh = '25,012'; insp.ms = '24,990'; $('tol-sum-lot').click();
      ck('«+ Lotto» in ACCOPPIAMENTO: aggiunge la coppia del Collaudo e svuota i due campi', lotF.m.length === 1 && lotF.m[0] === '25,012 24,990' && insp.mh === '' && insp.ms === '');
      insp.mh = '25,012'; insp.ms = ''; $('tol-sum-lot').click();
      ck('«+ Lotto» con una sola misura: non aggiunge nulla', lotF.m.length === 1);
      setTab('hole'); $('tol-d').value = '25'; render();
      ck('lotto coppie: nelle schede FORO/ALBERO il lotto è quello dei pezzi (non toccato)', lot.m.join() === keepLotN.join() && LS() === lot);
      lotClear(); lotF.q = keepF.q; lotF.m = keepF.m; saveLot(); lot.open = keepOpen; insp.mh = keepIm; insp.ms = keepIs; rep.open = keepRep;
      setTab(keepTab); render();
    })();
    /* 30. v5.2: modo officina e AL LIMITE */
    (function () {
      var wasBig = document.body.classList.contains('tol-big');
      ck('officina: tasto in testa', !!document.getElementById('tol-big-btn'));
      if (window.tolBig) { window.tolBig(true); ck('officina: body.tol-big, tasto acceso, salvato, limiti ≥ 30 px nel riepilogo', document.body.classList.contains('tol-big') && document.getElementById('tol-big-btn').classList.contains('on') && localStorage.getItem('tolIso.big') === '1' && parseFloat(getComputedStyle($('tol-sum-txt').querySelector('.lim') || $('tol-sum-txt')).fontSize) >= 30); window.tolBig(wasBig); }
      setTab('hole'); numSel = null; gen = ''; $('tol-d').value = '40'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; rebuildTables(); render();
      rep.U = ''; $('tol-m').value = '40,02'; render();
      ck('v5.6 AL LIMITE: 40,02 al centesimo su 40 H7 (max 40,025) = 40,015…40,025, tutto dentro → DENTRO senza AL LIMITE', /DENTRO/.test($('tol-sum-txt').textContent) && !$('tol-sum-txt').querySelector('.m .lim'));
      $('tol-d').value = '25'; render(); $('tol-m').value = '25,02'; render();
      ck('AL LIMITE: 25,02 (centesimo) su 25 H7 (max 25,021) → AL LIMITE da solo (v5.7: niente DENTRO verde accanto) con la spiegazione', !/DENTRO/.test($('tol-sum-txt').textContent) && !!$('tol-sum-txt').querySelector('.m .lim') && /letta al 0,01 mm/.test($('tol-sum-txt').textContent) && /mezza divisione \(5 µm\)/.test($('tol-sum-txt').textContent));
      $('tol-m').value = '25,020'; render();
      ck('AL LIMITE: 25,020 (millesimo) → DENTRO senza AL LIMITE', /DENTRO/.test($('tol-sum-txt').textContent) && !$('tol-sum-txt').querySelector('.m .lim'));
      $('tol-d').value = '18'; render(); $('tol-m').value = '18,02'; render();
      ck('AL LIMITE: 18,02 (centesimo) su 18 H7 (max 18,018) → AL LIMITE (2 µm oltre il massimo)', !/FUORI/.test($('tol-sum-txt').textContent) && !!$('tol-sum-txt').querySelector('.m .lim') && /2 µm oltre il massimo/.test($('tol-sum-txt').textContent));
      rep.U = '3'; render(); ck('AL LIMITE: con U scritta non compare (decide ISO 14253-1)', !$('tol-sum-txt').querySelector('.m .lim')); rep.U = '';
      $('tol-d').value = '25'; render(); $('tol-m').value = '25,02'; render(); var dL = reportData();
      ck('rapporto: riga Controllo con AL LIMITE e risoluzione', !dL.err && /AL LIMITE \(letta al 0,01 mm/.test(dL.rows[3][1]));
      ck('v5.6 rapporto: con la misura AL LIMITE l\'esito è AL LIMITE (non decidibile), non CONFORME', /^AL LIMITE — non decidibile/.test(dL.verdict) && dL.cls === 'unc');
      var keepLot3 = { q: lot.q, m: lot.m.slice() }; lotClear(); lotAdd('25,021 25,010 25,000'); var ls3 = lotStats(lotLimits(), 0);
      ck('lotto: righe al limite segnate (1ª e 3ª), conteggio nel rapporto', ls3.rows[0].near === true && ls3.rows[1].near === false && ls3.rows[2].near === true && /2 al limite/.test(reportData().rows.filter(function (r) { return r[0] === 'Pezzi'; })[0][1]));
      lotClear(); lot.q = keepLot3.q; lot.m = keepLot3.m; saveLot(); $('tol-m').value = ''; render();
    })();
    /* 29. v5.1: quote numeriche e tolleranze generali nell'interfaccia */
    (function () {
      var keepGen = gen, keepNum = numSel; gen = ''; numSel = null;
      setTab('hole'); $('tol-d').value = '40 +0,02/-0,01'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.1 UI «40 +0,02/-0,01»: scheda FORO, riepilogo «40 +0,02/−0,01» (senza Ø: non l\'hai scritto, v6.0), limiti 40,020 / 39,990, nessuna classe evidenziata', tab === 'hole' && /40 \+0,02\/−0,01/.test($('tol-sum-txt').textContent) && !/Ø40 \+0,02/.test($('tol-sum-txt').textContent) && /40,020 \/ 39,990/.test($('tol-sum-txt').textContent) && $('tol-h-let').value === '' && !$('tol-table').querySelector('td.tol-sel'));
      $('tol-m').value = '40,015'; render();
      ck('v5.1 UI misura 40,015 su +0,02/−0,01: DENTRO · 5 µm dal max · 25 dal min · 83%', /DENTRO 40,015 · 5 µm dal max · 25 µm dal min/.test($('tol-sum-txt').textContent) && /ancora da togliere: albero 25 µm, foro 5 µm/.test($('tol-sum-txt').textContent));   /* v5.8: quota numerica = non si sa se foro o albero */
      ck('v5.1 UI tasto glossario «Cos\'è +0,02/−0,01?» e recenti con la quota numerica', /\+0,02\/−0,01/.test($('tol-sum-gloss').getAttribute('aria-label')) && recent[0] === '40 +0,02/−0,01');
      var dR = reportData(); ck('v5.1 UI rapporto su quota numerica: Quota «40 +0,02/−0,01 (quota con scostamenti numerici)», limiti in mm, CONFORME', !dR.err && /^40 \+0,02\/−0,01 \(quota con scostamenti numerici\)/.test(dR.rows[0][1]) && /\+0,02 \/ −0,01 mm/.test(dR.rows[1][1]) && dR.verdict === 'CONFORME');
      $('tol-m').value = '';
      /* lotto su quota numerica */
      var keepLot2 = { q: lot.q, m: lot.m.slice() }; lotClear(); lotAdd('40,015 40,025 39,995');
      var lsN = lotStats(lotLimits(), 0); ck('v5.1 UI lotto su «40 +0,02/−0,01»: 2 conformi, 1 non conforme (40,025)', lot.q === '40 +0,02/−0,01' && lsN.nOk === 2 && lsN.nKo === 1 && lsN.rows[1].z === 'ko');
      lotClear(); lot.q = keepLot2.q; lot.m = keepLot2.m; saveLot();
      /* tolleranze generali del disegno */
      $('tol-d').value = '45'; $('tol-d').dispatchEvent(new Event('input')); render();
      ck('v5.1 UI la quota numerica resta cambiando il Ø (come una classe): 45 +0,02/−0,01', /45 \+0,02\/−0,01/.test($('tol-sum-txt').textContent) && !/Ø45/.test($('tol-sum-txt').textContent));
      numSel = null; $('tol-d').value = '40'; $('tol-d').dispatchEvent(new Event('input')); render();
      ck('v5.1 UI «40» con classe spenta e nessuna generale: niente riepilogo', $('tol-summary').hidden);
      $('tol-gen').value = 'm'; $('tol-gen').dispatchEvent(new Event('change'));
      ck('v5.1 UI menu «Tolleranze generali» = m: riepilogo «40 ISO 2768-m» (senza Ø: vale per tutte le lunghezze), ±0,3 mm, fascia > 30 … 120, 40,300 / 39,700, menu evidenziato', gen === 'm' && /40 ISO 2768-m/.test($('tol-sum-txt').textContent) && !/Ø40 ISO/.test($('tol-sum-txt').textContent) && /±0,3 mm · fascia oltre 30 fino a 120 mm/.test($('tol-sum-txt').textContent) && /40,300 \/ 39,700/.test($('tol-sum-txt').textContent) && $('tol-gen').classList.contains('on'));
      $('tol-d').value = '12'; $('tol-d').dispatchEvent(new Event('input')); render();
      ck('v5.1 UI Ø12 con generale m: ±0,2 → 12,200 / 11,800', /±0,2 mm/.test($('tol-sum-txt').textContent) && /12,200 \/ 11,800/.test($('tol-sum-txt').textContent));
      $('tol-d').value = '12 H7'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.1 UI «12 H7» con generale m: la classe vince (12,018 / 12,000) e il menu non è evidenziato', /Ø12 H7/.test($('tol-sum-txt').textContent) && /12,018 \/ 12,000/.test($('tol-sum-txt').textContent) && !$('tol-gen').classList.contains('on'));
      $('tol-d').value = '2 2768-v'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.1 UI «2 2768-v»: errore leggibile (v non prevista sotto 3 mm)', /non prevista/.test($('tol-sum-txt').textContent));
      ck('v5.1 UI «Cosa NON fa» aggiornata (ISO 2768 solo lineari)', /ISO 2768 solo per le quote lineari/.test(document.getElementById('tol-help').textContent));
      gen = keepGen; numSel = keepNum; $('tol-gen').value = gen; $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; render();
    })();
    /* 28. v5.0: lotto + campi del rapporto per il dossier */
    (function () {
      var keepLot = { q: lot.q, m: lot.m.slice() }, keepR = {}; REP_KEEP.forEach(function (k) { keepR[k] = rep[k]; });
      lotClear(); setTab('hole'); $('tol-d').value = '20'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-m').value = ''; rebuildTables(); render();
      ck('lotto: tasto «+ Lotto» nella barra', !!$('tol-sum-lot') && /Lotto/.test($('tol-sum-lot').textContent));
      ck('lotto: aggiunta in blocco delle 10 misure di Andrei (spazi e a capo)', lotAdd('20,006 20,012 20,009\n20,021 20,019 20,003 20,015 20,010 20,008 20,022') === 10 && lot.q === '20 H7' && lot.m.length === 10);
      var ls = lotStats(lotLimits(), 0);
      ck('lotto: 8 conformi, 1 al limite (n. 4 = 20,021, sul massimo al millesimo), 1 non conforme (n. 10 = 20,022), min 20,003, max 20,022, media 20,0125, campo 19 µm', ls.nOk === 8 && ls.nLim === 1 && ls.rows[3].z === 'lim' && ls.nKo === 1 && ls.rows[9].z === 'ko' && ls.st.min === 20.003 && ls.st.max === 20.022 && Math.abs(ls.st.mean - 20.0125) < 1e-9 && ls.st.range === 19 && ls.zone === 'ko');
      lot.open = true; renderLot();
      ck('lotto: riquadro con 10 righe, statistica e «LOTTO NON CONFORME — n. 10 (20,022)»', !$('tol-lot').hidden && $('tol-lot-prev').querySelectorAll('table tr').length === 10 && /20,0125/.test($('tol-lot-prev').textContent) && /LOTTO NON CONFORME — non conformi: n\. 10 \(20,022\) · da rimisurare: n\. 4 \(20,021\)/.test($('tol-lot-prev').textContent));
      ck('lotto: salvato in localStorage', /"q":"20 H7"/.test(localStorage.getItem('tolIso.lot') || '') && /20,022/.test(localStorage.getItem('tolIso.lot') || ''));
      /* «+ Lotto» dalla barra con una misura nel campo */
      $('tol-m').value = '20,011'; render(); $('tol-sum-lot').click();
      ck('lotto: «+ Lotto» aggiunge la misura del campo e lo svuota (11 pezzi)', lot.m.length === 11 && $('tol-m').value === '' && lot.m[10] === '20,011');
      /* rapporto di lotto */
      rep.cliente = 'Rossi Srl'; rep.ordine = 'PO 4471'; rep.lotto = 'L-2026-10'; rep.rev = 'B'; rep.taratura = '31/12/2026'; rep.qta = ''; rep.disegno = 'DIS-9';
      var d = reportData();
      ck('rapporto lotto: intestazione con cliente, ordine, lotto, quantità automatica 11, rev. nel disegno, taratura', !d.err && (function () { var m = {}; d.head.forEach(function (h) { m[h[0]] = h[1]; }); return m['Cliente'] === 'Rossi Srl' && m['Ordine'] === 'PO 4471' && m['Lotto / matricola'] === 'L-2026-10' && m['Quantità'] === '11' && m['Disegno'] === 'DIS-9 rev. B' && m['Taratura valida fino al'] === '31/12/2026'; })());
      ck('rapporto lotto: righe Pezzo 1…11, statistica, esito LOTTO NON CONFORME', !d.err && d.rows.filter(function (r) { return /^Pezzo \d+$/.test(r[0]); }).length === 11 && d.rows.some(function (r) { return r[0] === 'Statistica' && /media 20,0124 mm · campo 19 µm/.test(r[1]); }) && /^LOTTO NON CONFORME — non conformi: n\. 10/.test(d.verdict) && d.lot && d.lot.ls.n === 11);
      rep.open = true; renderRep();
      ck('rapporto lotto: stampa con tabella del lotto (11 righe + intestazione) e senza le righe «Pezzo n» doppie', $('tol-rep-print-box').querySelectorAll('table.lot tr').length === 12 && !/Pezzo 3/.test($('tol-rep-print-box').textContent));
      var txt = reportText(d);
      ck('rapporto lotto: testo da condividere con i pezzi e l\'esito', /Pezzo 10: 20,022 mm/.test(txt) && /ESITO: LOTTO NON CONFORME/.test(txt) && /Quantità: 11/.test(txt));
      /* U: con U = 3 µm il pezzo 20,019 (2 µm dal max) diventa non decidibile */
      rep.U = '3'; var d2 = reportData();
      ck('rapporto lotto con U = 3 (ISO 14253-1): pezzo 5 (20,019, 2 µm dal max) e pezzo 10 (1 µm oltre) NON DECIDIBILI → LOTTO NON DECIDIBILE', !d2.err && /NON DECIDIBILE/.test(d2.rows.filter(function (r) { return r[0] === 'Pezzo 5'; })[0][1]) && /NON DECIDIBILE/.test(d2.rows.filter(function (r) { return r[0] === 'Pezzo 10'; })[0][1]) && /^LOTTO NON DECIDIBILE — da rimisurare: n\. 4 \(20,021\), n\. 5 \(20,019\), n\. 10 \(20,022\)/.test(d2.verdict)); rep.U = '';
      /* togliere il pezzo 10 → lotto conforme */
      lotDel(9); var d3 = reportData();
      ck('lotto: tolto il n. 10 → resta solo il n. 4 da rimisurare (AL LIMITE): LOTTO NON DECIDIBILE, 10 pezzi', !d3.err && d3.verdict === 'LOTTO NON DECIDIBILE — da rimisurare: n. 4 (20,021)' && d3.lot.ls.n === 10);
      /* misura non valida nel lotto → il rapporto si ferma */
      lotAdd('20,0,1'); renderLot(); ck('lotto: misura non valida → riga in rosso «non valida» e rapporto bloccato (badLot)', reportData().err === 'badLot' && /non valida/.test($('tol-lot-prev').textContent)); lotDel(lot.m.length - 1);
      /* quota diversa: niente aggiunta, avviso con «Nuovo lotto» */
      $('tol-d').value = '25'; render(); $('tol-m').value = '25,010'; render(); var nBefore = lot.m.length; $('tol-sum-lot').click();
      ck('lotto: su un\'altra quota «+ Lotto» non aggiunge e il riquadro propone «Nuovo lotto per 25 H7»', lot.m.length === nBefore && lot.q === '20 H7' && /Lotto aperto per 20 H7; la quota attuale è 25 H7/.test($('tol-lot-prev').textContent) && !!$('tol-lot-new'));
      ck('lotto: su un\'altra quota il Rapporto torna al pezzo singolo', (function () { var d4 = reportData(); return !d4.err && !d4.lot && d4.rows.some(function (r) { return r[0] === 'Misura' && /25,010/.test(r[1]); }); })());
      $('tol-lot-new').click(); ck('lotto: «Nuovo lotto» svuota e passa alla quota attuale', lot.m.length === 0 && lot.q === '25 H7');
      lotClear(); lot.open = false; renderLot(); rep.open = false; renderRep(); $('tol-m').value = '';
      REP_KEEP.forEach(function (k) { rep[k] = keepR[k]; }); saveRep(); lot.q = keepLot.q; lot.m = keepLot.m; saveLot();
    })();
    /* 27. v4.9: correzioni del collaudo con 4 operatori */
    (function () {
      /* misura e collaudo si azzerano quando cambia il Ø */
      setTab('hole'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; rebuildTables(); render();
      $('tol-m').value = '25,013'; render();
      ck('v4.9 misura: con Ø25 H7 e 25,013 → DENTRO', /DENTRO/.test($('tol-sum-txt').textContent));
      $('tol-d').value = '26'; render();
      ck('v4.9 misura: cambiando il Ø a 26 la misura si azzera (prima: FUORI 987 µm del pezzo vecchio)', $('tol-m').value === '' && !/FUORI|DENTRO/.test($('tol-sum-txt').textContent));
      $('tol-m').value = '26,010'; render(); $('tol-h-gr').value = '8'; render();
      ck('v4.9 misura: cambiando solo la classe (H7→H8) la misura resta (stesso pezzo, confronto fra classi)', $('tol-m').value === '26,010' && /DENTRO/.test($('tol-sum-txt').textContent));
      $('tol-m').value = ''; $('tol-h-gr').value = '7';
      setTab('fit'); $('tol-d').value = '25'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
      insp.mh = '25,010'; insp.ms = '24,985'; insp.open = true; render();
      ck('v4.9 collaudo: coppia conforme a Ø25', /Coppia conforme/.test($('tol-insp-det').textContent));
      $('tol-d').value = '26'; render();
      ck('v4.9 collaudo: cambiando il Ø le misure si azzerano, niente «NON conforme» finto', insp.mh === '' && insp.ms === '' && !/NON conforme|FUORI/.test($('tol-insp-det').textContent));
      insp.mh = '26,010'; insp.ms = '25,985'; render(); $('tol-s-let').value = 'p'; render();
      ck('v4.9 collaudo: cambiando solo la classe le misure restano', insp.mh === '26,010' && insp.ms === '25,985');
      insp.mh = ''; insp.ms = ''; insp.open = false; $('tol-s-let').value = 'g'; render();
      /* nota maiuscola/minuscola con tasto di scambio (il percorso del campo unico passa da applyD: lo simuliamo con change) */
      $('tol-d').value = '30K6'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v4.9 «30K6»: va in FORO e la nota dice «Letto come FORO K6 (maiuscola). Era l\'albero k6?»', tab === 'hole' && /Letto come FORO K6 \(maiuscola\)\. Era l\'albero k6\?/.test($('tol-note').textContent) && !!$('tol-note').querySelector('[data-quick="30 k6"]'));
      $('tol-note').querySelector('[data-quick="30 k6"]').click();
      ck('v4.9 «30K6»: il tasto porta all\'albero k6 e la nota sparisce', tab === 'shaft' && $('tol-s-let').value === 'k' && $('tol-s-gr').value === '6' && $('tol-note').textContent === '');
      setTab('hole'); $('tol-d').value = '40 h7'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v4.9 «40 h7» scritto in FORO: va in ALBERO e la nota dice «Letto come ALBERO h7 (minuscola). Era il foro H7?»', tab === 'shaft' && /Letto come ALBERO h7 \(minuscola\)\. Era il foro H7\?/.test($('tol-note').textContent));
      $('tol-d').value = '40 g6'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.6 «40 g6» scritto in ALBERO: nessuna nota (la lettera è coerente con la scheda)', tab === 'shaft' && $('tol-note').textContent === '');
      $('tol-d').value = '25 H7/g6'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v4.9 coppia completa: nessuna nota', $('tol-note').textContent === '');
      $('tol-d').value = '40 H7 Ⓔ'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v4.9 «40 H7 Ⓔ»: accettata come 40 H7, nota «Ⓔ letta e ignorata»', tab === 'hole' && $('tol-h-gr').value === '7' && /Ⓔ letta e ignorata/.test($('tol-note').textContent) && !$('tol-d-wrap').classList.contains('tol-bad'));
      $('tol-d').value = '40 ±0,05'; $('tol-d').dispatchEvent(new Event('input')); $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.1 «40 ±0,05» nel campo unico: riepilogo «40 ±0,05», 40,050 / 39,950, nessun errore', /40 ±0,05/.test($('tol-sum-txt').textContent) && !/Ø40 ±/.test($('tol-sum-txt').textContent) && /40,050 \/ 39,950/.test($('tol-sum-txt').textContent) && $('tol-dmsg').textContent === '' && numSel && numSel.up === 50);
      $('tol-d').value = '25'; $('tol-d').dispatchEvent(new Event('input')); render();
      numSel = null; $('tol-h-let').value = 'H'; render();
      /* Trova accoppiamento: a zero risultati, le più vicine */
      setTab('fit'); $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
      $('tol-find-det').open = true; finder.type = 'clearance'; finder.basis = 'hole'; finder.a = '12.7'; finder.b = '38.1'; finder.all = false; buildFinder();
      ck('v4.9 Trova 12,7…38,1 foro base Ø25: nessuna coppia ma 3 «più vicine» cliccabili, la prima H5/f6 (20…42, sfora il max di 3,9 µm), poi H5/g5 e H5/g6 (5,7)', (function () { var rows = $('tol-find-out').querySelectorAll('.tol-findrow'); return !!$('tol-find-out').querySelector('.none') && /Le più vicine/.test($('tol-find-out').textContent) && rows.length === 3 && rows[0].getAttribute('data-fit') === 'H5/f6' && /fuori di 3,9 µm/.test(rows[0].textContent) && rows[1].getAttribute('data-fit') === 'H5/g5' && /fuori di 5,7 µm/.test(rows[1].textContent) && rows[2].getAttribute('data-fit') === 'H5/g6'; })());
      finder.a = ''; finder.b = ''; $('tol-find-det').open = false; buildFinder();
      /* etichette e piè */
      ck('v4.9 rapporto: etichetta «Incertezza U estesa (k = 2)» e temperatura (v6.4: non più «solo annotata», dalla v5.9 può cambiare l\'esito)', /Incertezza U estesa \(k = 2\)/.test($('tol-rep').textContent) && /i limiti valgono a 20 °C; oltre ±2 °C il rapporto controlla/.test($('tol-rep').textContent));
      ck('v4.9 aiuto: riga «Cosa NON fa» con ISO 2768 e Ⓔ', /Cosa NON fa/.test(document.getElementById('tol-help').textContent) && /ISO 2768/.test(document.getElementById('tol-help').textContent));
      ck('v4.9 piè di pagina EN: link tradotti (data-tx)', (function () { var a = document.querySelectorAll('.ft a[data-tx-en]'); return a.length === 2 && a[1].getAttribute('data-tx-en') === 'external check'; })());
      ck('v4.9/5.1 piè del rapporto dichiara la fonte della ISO 2768 e cosa non copre', /ISO 2768-1 Tab\. 1 trascritta da fonti esterne/.test(RL.it.foot) && /Non copre il requisito d'inviluppo/.test(RL.it.foot) && /ISO 2768-1 Table 1 transcribed/.test(RL.en.foot));
      setTab(keep.tab);
    })();
    /* 23. v4.4: niente zoom da doppio tocco, niente scorrimento orizzontale, avviso zoom spento a scala 1, riga diagnostica */
    ck('v4.4: touch-action manipulation su body e tasti', getComputedStyle(document.body).touchAction === 'manipulation' && getComputedStyle($('tol-sum-copy')).touchAction === 'manipulation');
    ck('v4.4: la pagina non è più larga dello schermo', document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    ck('v4.4: avviso zoom presente e spento a scala 1', !!document.getElementById('tol-zoom') && !document.getElementById('tol-zoom').classList.contains('on'));
    ck('v4.4: riga diagnostica schermo/pagina/scala', /schermo \d+×\d+ · pagina \d+ · scala \d+%/.test(document.getElementById('tol-vp').textContent));
    /* 22. v4.2: le righe «consigliati» e «trova» sono tasti riconoscibili; il tasto guida ha un testo, non solo «?» */
    (function () {
      var sm = $('tol-find-det').querySelector('summary'), cs = getComputedStyle(sm);
      ck('v4.2: «Trova accoppiamento» ha bordo, sfondo e grassetto (sembra un tasto)', cs.borderTopWidth === '1px' && cs.borderTopStyle === 'solid' && parseInt(cs.fontWeight, 10) >= 700 && parseFloat(cs.paddingTop) >= 8);
      ck('v4.2: sottotitolo su riga propria', getComputedStyle($('tol-fits-det').querySelector('summary > span > span')).display === 'block');
      var hb = document.getElementById('tol-help-btn');
      ck('v4.2: tasto guida «? Come si usa» con testo visibile', !!hb && /Come si usa/.test(hb.textContent) && hb.offsetWidth > 60);
    })();
    /* 21. trova accoppiamento (v4.1) */
    (function () {
      var keepF = { type: finder.type, basis: finder.basis, a: finder.a, b: finder.b, all: finder.all, open: $('tol-find-det').open };
      setTab('fit'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-s-let').value = 'g'; $('tol-s-gr').value = '6'; render();
      $('tol-find-det').open = true; finder.type = 'clearance'; finder.basis = 'hole'; finder.a = '5'; finder.b = '45'; finder.all = false; buildFinder();
      var rows = $('tol-find-out').querySelectorAll('.tol-findrow'), exp = findFits(25, { type: 'clearance', min: 5, max: 45, basis: 'hole' });
      ck('trova UI: etichette gioco minimo/massimo, sistema «foro base H»', $('tol-find-l1').textContent === 'gioco minimo' && $('tol-find-l2').textContent === 'gioco massimo' && $('tol-find-basis').options[0].textContent === 'foro base H');
      ck('trova UI: righe = risultati di findFits (' + exp.length + '), stesso ordine, H7/g6 evidenziata e con App. A', rows.length === Math.min(exp.length, FIND_SHOW) && Array.prototype.every.call(rows, function (r, i) { return r.getAttribute('data-fit') === exp[i].hole + '/' + exp[i].shaft; }) && (function () { var r = $('tol-find-out').querySelector('[data-fit="H7/g6"]'); return r && r.classList.contains('on') && /App\. A/.test(r.textContent) && /gioco 7…41 µm/.test(r.textContent); })());
      ck('trova UI: contatore «' + exp.length + ' coppie trovate · Ø25»', $('tol-find-n').textContent === exp.length + ' coppie trovate · Ø25');
      $('tol-find-type').querySelector('[data-ft="interference"]').click(); $('tol-find-a').value = ''; $('tol-find-a').dispatchEvent(new Event('input')); $('tol-find-b').value = '40'; $('tol-find-b').dispatchEvent(new Event('input'));
      ck('trova UI: forzato Imax ≤ 40 → etichette interferenza, c\'è H7/p6 «interferenza 1…35 µm»', $('tol-find-l1').textContent === 'interferenza minima' && (function () { var r = $('tol-find-out').querySelector('[data-fit="H7/p6"]'); return r && /forzato 1…35 µm/.test(r.textContent); })());
      $('tol-find-out').querySelector('[data-fit="H7/p6"]').click();
      ck('trova UI: tocco su H7/p6 → classi impostate e riga evidenziata', $('tol-s-let').value === 'p' && $('tol-s-gr').value === '6' && $('tol-find-out').querySelector('[data-fit="H7/p6"]').classList.contains('on'));
      $('tol-find-type').querySelector('[data-ft="clearance"]').click(); $('tol-find-a').value = '10'; $('tol-find-a').dispatchEvent(new Event('input')); $('tol-find-b').value = '12'; $('tol-find-b').dispatchEvent(new Event('input'));
      ck('trova UI: nessun risultato → messaggio, contatore vuoto', !!$('tol-find-out').querySelector('.none') && $('tol-find-n').textContent === '');
      ck('trova UI: campo 10…12 (2 µm) più stretto della coppia più fine → dice quanto allargare (18 µm, H5/g5 o H5/h5)', /Tra i due limiti ci sono 2 µm, ma a questo Ø la coppia più fine \(H5\/(g5|h5)\) varia già di 18 µm: allarga il campo ad almeno 18 µm\./.test($('tol-find-out').querySelector('.none').textContent));
      $('tol-find-a').value = '5'; $('tol-find-a').dispatchEvent(new Event('input')); $('tol-find-b').value = '15'; $('tol-find-b').dispatchEvent(new Event('input'));
      ck('trova UI: 5…15 a Ø25 foro base (lo screenshot dell\'utente) → stesso avviso con 10 µm', /ci sono 10 µm/.test($('tol-find-out').querySelector('.none').textContent) && /almeno 18 µm/.test($('tol-find-out').querySelector('.none').textContent));
      $('tol-find-a').value = ''; $('tol-find-a').dispatchEvent(new Event('input')); $('tol-find-b').value = ''; $('tol-find-b').dispatchEvent(new Event('input')); $('tol-find-basis').value = 'all'; $('tol-find-basis').dispatchEvent(new Event('change'));
      var all = findFits(25, { type: 'clearance', basis: 'all' });
      ck('trova UI: «tutte le coppie» senza vincoli → prime ' + FIND_SHOW + ' e tasto «Mostra tutte le ' + all.length + '»', all.length > FIND_SHOW && $('tol-find-out').querySelectorAll('.tol-findrow').length === FIND_SHOW && new RegExp('Mostra tutte le ' + all.length).test($('tol-find-out').querySelector('[data-findmore]').textContent));
      $('tol-find-out').querySelector('[data-findmore]').click();
      ck('trova UI: Mostra tutte → tutte le righe', $('tol-find-out').querySelectorAll('.tol-findrow').length === all.length);
      finder.type = keepF.type; finder.basis = keepF.basis; finder.a = keepF.a; finder.b = keepF.b; finder.all = keepF.all; $('tol-find-det').open = keepF.open; $('tol-s-let').value = 'g'; buildFinder(); render();
    })();
    /* 20. rapporto di controllo (v4.0) */
    (function () {
      var keepRep = { pezzo: rep.pezzo, disegno: rep.disegno, operatore: rep.operatore, data: rep.data, note: rep.note };
      $('tol-alert').textContent = ''; $('tol-alert').classList.remove('on');
      /* accoppiamento senza misure di collaudo → avviso, riquadro chiuso */
      ck('rapporto: tasti presenti (ACCOPPIAMENTO e riepilogo)', !!$('tol-rep-btn') && !!$('tol-sum-rep'));
      ck('rapporto: in ACCOPPIAMENTO senza collaudo → avviso e riquadro chiuso', openRep() === false && /misure di foro e albero/.test($('tol-alert').textContent) && $('tol-rep').hidden);
      $('tol-s-let').value = 'g'; insp.mh = '25,010'; insp.ms = '24,985'; insp.open = true; render();
      rep.pezzo = 'Flangia'; rep.disegno = 'DIS-123'; rep.operatore = 'M.G.'; rep.data = '27/09/2026'; rep.note = 'prova'; rep.cliente = ''; rep.ordine = ''; rep.lotto = ''; rep.qta = ''; rep.rev = ''; rep.taratura = '';   /* v5.0: senza i campi del dossier l'intestazione resta quella di sempre */
      ck('rapporto accoppiamento: si apre, foro e albero CONFORMI, gioco effettivo 25 µm', openRep() === true && !$('tol-rep').hidden && (function () { var tx = $('tol-rep-prev').textContent; return /Ø25 H7\/g6 — CON GIOCO/.test(tx) && /Gioco effettivo\s*25 µm/.test(tx) && /ESITO: CONFORME/.test(tx) && (tx.match(/CONFORME/g) || []).length === 3; })());
      ck('rapporto: campi del riquadro riempiti dai dati salvati', $('tol-rep').querySelector('[data-rep="pezzo"]').value === 'Flangia' && $('tol-rep').querySelector('[data-rep="data"]').value === '27/09/2026');
      var txt = reportText(reportData());
      ck('rapporto: testo da condividere con intestazione, dati pezzo, righe ed esito', /^RAPPORTO DI CONTROLLO\n/.test(txt) && /\(Tolleranze ISO 286 v[\d.]+ · UTR Tiberti\)$/.test(txt) && /Pezzo: Flangia · Disegno: DIS-123 · Data: 27\/09\/2026 · Operatore: M\.G\./.test(txt) && /Misura: 25,010 mm/.test(txt) && /Misura: 24,985 mm/.test(txt) && /ESITO: CONFORME/.test(txt) && /Note: prova/.test(txt));
      ck('rapporto: pagina di stampa con titolo, tabelle, esito, firme, nota a piè', (function () { var pb = $('tol-rep-print-box'); return /RAPPORTO DI CONTROLLO/.test(pb.querySelector('h2').textContent) && pb.querySelectorAll('table').length === 2 && pb.querySelector('.esito.ok') && /Firma operatore/.test(pb.textContent) && /ISO 286-1:2010/.test(pb.textContent); })());
      insp.ms = '24,975'; render();
      ck('rapporto accoppiamento: albero fuori → NON CONFORME — Albero, anteprima aggiornata da render()', /ESITO: NON CONFORME — Albero/.test($('tol-rep-prev').textContent) && !!$('tol-rep-prev').querySelector('.esito.ko'));
      /* modifica di un campo dal riquadro → salvata e nel testo */
      var ip = $('tol-rep').querySelector('[data-rep="pezzo"]'); ip.value = 'Boccola'; ip.dispatchEvent(new Event('input', { bubbles: true }));
      ck('rapporto: campo Pezzo modificato → salvato e nel testo', rep.pezzo === 'Boccola' && /Pezzo: Boccola/.test(reportText(reportData())) && /"pezzo":"Boccola"/.test(localStorage.getItem('tolIso.rep') || ''));
      $('tol-rep-close').click(); ck('rapporto: Chiudi nasconde il riquadro', $('tol-rep').hidden && !rep.open);
      /* quota singola: senza misura → avviso; con misura → CONFORME / NON CONFORME */
      insp.mh = ''; insp.ms = ''; insp.open = false;
      setTab('hole'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; $('tol-m').value = ''; rebuildTables(); render();
      $('tol-alert').textContent = '';
      ck('rapporto FORO senza misura → avviso «Scrivi prima la misura»', openRep() === false && /Scrivi prima la misura/.test($('tol-alert').textContent));
      $('tol-m').value = '25.013'; render();
      ck('rapporto FORO 25,013: CONFORME, +13 µm dal nominale, 62%', openRep() === true && (function () { var tx = $('tol-rep-prev').textContent; return /Ø25 H7 \(Foro\)/.test(tx) && /max 25,021 · min 25,000 mm/.test(tx) && /Regola decisionale/.test(tx) && /Misura25,013mm/.test(tx.replace(/\s+/g, '')) && /\+13 µm dal nominale · si possono ancora togliere 8 µm · 8 µm dal max · 13 µm dal min/.test(tx) && /ESITO: CONFORME/.test(tx); })());
      $('tol-m').value = '25.030'; render();
      ck('rapporto FORO 25,030: NON CONFORME, 9 µm oltre il massimo', /ESITO: NON CONFORME/.test($('tol-rep-prev').textContent) && /9 µm oltre il massimo/.test($('tol-rep-prev').textContent));
      $('tol-alert').classList.remove('on'); $('tol-alert').textContent = '';
      rep.open = false; rep.pezzo = keepRep.pezzo; rep.disegno = keepRep.disegno; rep.operatore = keepRep.operatore; rep.data = keepRep.data; rep.note = keepRep.note; saveRep(); renderRep();
      $('tol-m').value = ''; setTab('fit'); $('tol-s-let').value = 'p'; render();
    })();
    /* 16. schede a scomparsa: chiuse all'avvio, contenuto presente */
    ck('schede: provenienza e IT chiuse all\'avvio', !$('tol-acc-prov').open && !$('tol-acc-it').open);
    ck('schede: contenuti generati', !!$('tol-prov').querySelector('table') && !!$('tol-ittable').querySelector('tbody'));
    $('tol-acc-prov').open = true; ck('schede: si apre', $('tol-acc-prov').open); $('tol-acc-prov').open = false;
    /* 13. virgola dal tastierino del telefono: «25,5» e «25.5» valgono uguale, nel Ø e nel misurato */
    setTab('hole'); $('tol-d').value = '25,5'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; rebuildTables(); render(); $('tol-m').value = '25,51'; render();   /* v4.9: prima il Ø, poi la misura */
    ck('virgola: Ø 25,5 accettato (fascia 24…30) e misura 25,51 DENTRO', /> 24 … 30/.test($('tol-band').textContent) && /DENTRO/.test($('tol-sum-txt').textContent) && /Ø25,5 H7/.test($('tol-sum-txt').textContent));
    $('tol-d').value = '25.5'; $('tol-m').value = '25.51'; render();
    ck('punto: stesso risultato', /DENTRO/.test($('tol-sum-txt').textContent) && /Ø25,5 H7/.test($('tol-sum-txt').textContent));
    /* 14. v4.8 — i casi del collaudo dei 4 disegnatori (06/10/2026) */
    function typeD(v) { $('tol-d').value = v; $('tol-d').dispatchEvent(new Event('input', { bubbles: true })); }
    setTab('hole'); typeD('25 H7'); $('tol-m').value = '25,,035'; render();
    ck('v4.8: misura «25,,035» → niente DENTRO, campo rosso e messaggio', !/DENTRO/.test($('tol-sum-txt').textContent) && $('tol-m-wrap').classList.contains('tol-bad') && /Non capisco/.test($('tol-mmsg').textContent));
    $('tol-m').value = '10'; render();
    ck('v4.8: misura «10» con Ø25 → «va scritta in mm», niente FUORI', !/FUORI/.test($('tol-sum-txt').textContent) && /in mm/.test($('tol-mmsg').textContent));
    $('tol-m').value = '25,0214'; render();
    ck('v4.8: misura 25,0214 mostrata con le sue cifre e FUORI di 0,4 µm', /FUORI 25,0214/.test($('tol-sum-txt').textContent) && /0,4 µm oltre/.test($('tol-sum-txt').textContent));
    $('tol-m').value = '';
    typeD('40 F7');
    ck('v4.8: la classe scritta vale subito, senza Invio', /Ø40 F7/.test($('tol-sum-txt').textContent));
    typeD('40 F7/h6x');
    ck('v4.8: scrittura sbagliata → la barra in basso sparisce (niente risultato vecchio)', $('tol-summary').hidden);
    dMsgHold = false; render();
    ck('v4.8: e dice cosa non va', /non riconosciuta/.test($('tol-dmsg').textContent));
    typeD('25 H7/G6'); dMsgHold = false; render();
    ck('v4.8: «25 H7/G6» → «Due fori: l\'albero si scrive in minuscolo»', /Due fori/.test($('tol-dmsg').textContent));
    typeD('40 H7 g6');
    ck('v4.8: «40 H7 g6» → ACCOPPIAMENTO, barra con gioco e Copia', tab === 'fit' && !$('tol-summary').hidden && /Ø40 H7\/g6/.test($('tol-sum-copy').getAttribute('data-copy')) && /9…50 µm/.test($('tol-sum-copy').getAttribute('data-copy')));
    ck('v4.8: campo Ø senza maiuscolo automatico', $('tol-d').getAttribute('autocapitalize') === 'off');
    ck('v4.8: fascia in alto = fascia principale (> 30 … 50) con la sotto-fascia', /> 30 … 50 mm/.test($('tol-band').textContent) && /> 30 … 40/.test($('tol-band').textContent));
    dMsgHold = false; setTab('hole');
    /* 32. v5.6: correzioni dal collaudo con 8 tecnici (18/10/2026) */
    (function () {
      var keepR = {}; REP_KEEP.forEach(function (k) { keepR[k] = rep[k]; }); var keepLot = { q: lot.q, m: lot.m.slice() }, keepOpen = lot.open, keepData = rep.data;
      numSel = null; gen = ''; setTab('hole'); $('tol-d').value = '60'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; rebuildTables(); render();
      $('tol-m').value = '60,029'; rep.U = '4'; render();
      ck('v5.6 barra con U = 4: 60,029 su 60 H7 (1 µm dal max) → NON DECIDIBILE anche nella barra (Katrin)', /NON DECIDIBILE/.test($('tol-sum-txt').textContent) && !/DENTRO/.test($('tol-sum-txt').textContent));
      rep.U = '2 µm'; ck('v5.6 U «2 µm» letta come 2', repU() === 2);
      rep.U = '0,002 mm'; ck('v5.6 U «0,002 mm» → 2 µm', repU() === 2);
      rep.U = '0,002'; var dU = reportData();
      ck('v5.6 U «0,002» senza unità: rifiutata, avviso rosso, esito NON VALUTABILE (prima «U = 0,0 µm» e CONFORME)', repU() === 0 && dU.warns.length === 1 && /NON VALUTABILE/.test(dU.verdict) && dU.cls === 'unc');
      rep.U = ''; rep.data = '18/10/2026'; rep.taratura = '03/2026'; var dT = reportData();
      ck('v5.6 taratura «03/2026» con controllo del 18/10/2026 → SCADUTA nel rapporto', dT.warns.some(function (w) { return /SCADUTA/.test(w); }));
      rep.taratura = '31/12/2026'; ck('v5.6 taratura ancora valida → nessun avviso', reportData().warns.length === 0);
      rep.taratura = '2026-10'; ck('v5.6 taratura «2026-10» vale fino al 31/10 → nessun avviso il 18/10', reportData().warns.length === 0);
      $('tol-m').value = ''; render();
      /* lotto: separatori misti, righe non valide, doppio conteggio */
      $('tol-d').value = '20'; render(); lotClear();
      ck('v5.6 lotto «20.006,20.012,20.009» → 3 pezzi (punto decimale, virgola fra le misure)', lotAdd('20.006,20.012,20.009') === 3);
      lotClear(); ck('v5.6 lotto «20,006, 20,012, 20,009» → 3 pezzi', lotAdd('20,006, 20,012, 20,009') === 3);
      lotClear(); ck('v5.6 lotto «20 ,011 20,015» → 2 pezzi (niente pezzo inventato da 20,000)', lotAdd('20 ,011 20,015') === 2 && lot.m[0] === '20,011');
      lotClear(); ck('v5.6 lotto incollato da Excel con intestazione «Diametro» → intestazione tolta', lotAdd('Diametro\n20,006\n20,012') === 2);
      lotClear(); lotAdd('20,0,1'); lot.open = true; renderLot();
      ck('v5.6 lotto con sola riga non valida → NON VALUTABILE, mai LOTTO CONFORME (Andrei)', /NON VALUTABILE/.test($('tol-lot-prev').textContent) && !/LOTTO CONFORME/.test($('tol-lot-prev').textContent) && /non è un numero/.test($('tol-lot-prev').textContent));
      lotClear(); lotAdd('20,006'); lot.auto = true; lotAdd('20,006 20,012', null, true);
      ck('v5.7 «+ Lotto» poi incollata la serie con lo stesso primo valore → NIENTE tolto in silenzio (3 pezzi) ma avviso «Il pezzo 2 è uguale al pezzo 1»', lot.m.length === 3 && lot.dup === true && (lot.open = true, renderLot(), /Il pezzo 2 è uguale al pezzo 1/.test($('tol-lot-prev').textContent)));
      ck('v5.7 lotto: in cima «Ultimo: n. 3 · 20,012 mm · CONFORME»', /Ultimo: n\. 3 · 20,012 mm · CONFORME/.test($('tol-lot-prev').textContent));
      lotClear(); lotAdd('20,006 20,0004 21,5'); var lsX = lotStats(lotLimits(), 0);
      ck('v5.6 lotto: statistica con i decimali delle letture (min 20,0004, non 20,000)', /min 20,0004/.test(stTxt(lsX.st, lotLimits())) && lsX.rows[2].why === lt('far'));
      /* v5.8: colonna del numero pezzo davanti alle misure (Rosa) */
      lotClear(); lotAdd('1\t25,008\n2\t25,011\n3\t25,006\n4\t25,014\n5\t25,009', '25 H7', true); lot.open = true; renderLot();
      ck('v5.8 lotto «1<tab>25,008» … «5<tab>25,009»: numeri del pezzo tolti, 5 misure valide, avviso della colonna', lot.m.length === 5 && lot.idx === '1…5' && lotStats(lotLimits(), 0).nBad === 0 && lot.m[0] === '25,008' && /Colonna del numero pezzo \(1…5\) tolta/.test($('tol-lot-prev').textContent));
      lotClear(); lotAdd('Pezzo\tDiametro (mm)\n24\t25,008\n25\t25,011\n26\t25,006', '25 H7', true);
      ck('v5.8 lotto con intestazione e pezzi 24, 25, 26 su Ø25: 3 misure, nessuna presa per il numero del pezzo', lot.m.length === 3 && lot.idx === '24…26' && lotStats(lotLimits(), 0).nBad === 0);
      lotClear(); lotAdd('1;25,008\n2;25,011\n3;25,006 mm\n4;', '25 H7', true);
      ck('v5.8 lotto con «;» e cella vuota «4;»: colonna tolta, 3 misure', lot.m.length === 3 && lot.idx === '1…4');
      lotClear(); lotAdd('25,008\n25,011\n25,006', '25 H7', true);
      ck('v5.8 lotto di sole misure: niente colonna tolta', lot.m.length === 3 && lot.idx === '');
      lotClear(); lotAdd('25\n25\n25', '25 H7', true);
      ck('v5.8 lotto «25», «25», «25» (interi uguali): niente colonna tolta', lot.m.length === 3 && lot.idx === '');
      var spl = lotSplit('20 ,011\n21 ,012\n22 ,013');
      ck('v5.8 lotto «20 ,011»: lo spazio prima della virgola resta un numero solo, niente colonna tolta', spl.length === 3 && spl[0] === '20,011' && lotIdxLast === '');
      var prs = lotPairs('1\t25,012\t24,990\n2\t25,010\t24,985\n3\t25,015\t24,992');
      ck('v5.8 lotto di coppie con colonna del pezzo: 3 coppie «foro albero»', prs.length === 3 && prs[0] === '25,012 24,990' && lotIdxLast === '1…3');
      lotClear(); lot.q = keepLot.q; lot.m = keepLot.m; lot.open = keepOpen; saveLot();
      /* v5.8: quota numerica = foro o albero? non si sa → si dicono tutti e due i margini (Ettore, Matteo) */
      setTab('shaft'); $('tol-d').value = '38 −0,025/−0,041'; $('tol-d').dispatchEvent(new Event('change')); $('tol-m').value = '37,960'; render();
      ck('v5.8 «38 −0,025/−0,041» misura 37,960 (scheda ALBERO): 15 dal max · 1 dal min · «albero 1 µm, foro 15 µm», non «togliere 15»', /15 µm dal max · 1 µm dal min/.test($('tol-sum-txt').textContent) && /ancora da togliere: albero 1 µm, foro 15 µm/.test($('tol-sum-txt').textContent) && !/si possono ancora togliere/.test($('tol-sum-txt').textContent));
      $('tol-d').value = '38 g6'; $('tol-d').dispatchEvent(new Event('change')); $('tol-m').value = '37,980'; render();
      ck('v5.8 «38 g6» (classe ISO, albero): resta «si possono ancora togliere X µm» verso il minimo', /si possono ancora togliere \d/.test($('tol-sum-txt').textContent) && !/albero \d/.test($('tol-sum-txt').textContent));
      $('tol-m').value = ''; render();
      /* nota maiuscola e campo Ø */
      setTab('hole'); $('tol-d').value = '40 H7'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.6 «40 H7» scritto in FORO: nessuna nota arancione', tab === 'hole' && $('tol-note').textContent === '');
      setTab('hole'); $('tol-d').value = '25 +0,1'; $('tol-d').dispatchEvent(new Event('change'));
      ck('v5.6 «25 +0,1» nel campo: 25 +0,1/0, limiti 25,100 / 25,000 (Sofia: prima Ø2)', /25 \+0,1\/0/.test($('tol-sum-txt').textContent) && /25,100 \/ 25,000/.test($('tol-sum-txt').textContent));
      numSel = null; $('tol-d').value = '40'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; render();
      /* glossario per parole */
      $('tol-gloss-q').value = 'gioco'; renderGlossAns(); ck('v5.6 glossario: «gioco» trova la definizione (prima «Scrivi una classe»)', /Gioco minimo/.test($('tol-gloss-ans').textContent));
      $('tol-gloss-q').value = 'boccola'; renderGlossAns(); ck('v5.6 glossario: «boccola» porta a Interferenza', /Interferenza/.test($('tol-gloss-ans').textContent));
      $('tol-gloss-q').value = 'H7'; renderGlossAns(); ck('v5.6 glossario: una classe resta spiegata come prima', !/Scrivi una classe/.test($('tol-gloss-ans').textContent) && $('tol-gloss-ans').textContent.length > 20);
      $('tol-gloss-q').value = ''; renderGlossAns();
      /* v5.7: secondo giro di collaudo */
      setTab('hole'); numSel = null; $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; rebuildTables(); render();
      $('tol-m').value = '25'; render(); ck('v5.7 misura «25» su 25 H7 (sul minimo, senza decimali) → AL LIMITE, non DENTRO (Laura)', !!$('tol-sum-txt').querySelector('.m .lim') && !/DENTRO/.test($('tol-sum-txt').textContent));
      $('tol-m').value = '25,01'; render(); ck('v5.7 misura mostrata come scritta: «25,01», non «25,010»', /25,01 ·/.test($('tol-sum-txt').textContent) && !/25,010/.test($('tol-sum-txt').textContent));
      $('tol-m').value = ''; rep.temp = '28'; rep.data = '18/10/2026'; rep.taratura = ''; $('tol-m').value = '25,010'; render(); var dW = reportData();
      ck('v5.7 rapporto a 28 °C: avviso di dilatazione (Ø25 acciaio ≈ 2,3 µm)', dW.warns.some(function (w) { return /28 °C/.test(w) && /2,3 µm/.test(w); }));
      rep.temp = 'abc'; ck('v5.7 temperatura «abc» → avviso', reportData().warns.some(function (w) { return /Temperatura non valida/.test(w); }));
      rep.temp = ''; rep.U = '12'; ck('v5.7 U = 12 µm su H7 Ø25 (21 µm): 2U ≥ T → avviso', reportData().warns.some(function (w) { return /2U ≥ tolleranza/.test(w); }));
      rep.U = ''; rep.taratura = '01/2026'; var dX = reportData(); ck('v5.7 taratura scaduta → esito NON VALUTABILE, non CONFORME (Laura)', /taratura dello strumento scaduta/.test(dX.verdict) && dX.cls === 'unc');
      rep.taratura = ''; $('tol-m').value = ''; render();
      /* v5.9 — terzo giro (3/11/2026) */
      function dEq(d, y, m, g) { return !!d && d.getFullYear() === y && d.getMonth() === m - 1 && d.getDate() === g; }
      ck('v5.9 date di taratura: «1/3/26», «marzo 2026», «March 2026», «14 marzo 2027», «03/26», «2026» riconosciute (Rosa, Diego)', dEq(dateOf('1/3/26', true), 2026, 3, 1) && dEq(dateOf('marzo 2026', true), 2026, 3, 31) && dEq(dateOf('March 2026', true), 2026, 3, 31) && dEq(dateOf('14 marzo 2027', true), 2027, 3, 14) && dEq(dateOf('03/26', true), 2026, 3, 31) && dEq(dateOf('2026', true), 2026, 12, 31));
      ck('v5.9 date: «boh», «31/12» (senza anno), «2026» come data del controllo non sono date', dateOf('boh', true) === null && dateOf('31/12', true) === null && dateOf('2026', false) === null && dateOf('01/03/2026', true) !== null);
      setTab('hole'); $('tol-d').value = '80 h6'; $('tol-d').dispatchEvent(new Event('change')); $('tol-m').value = '79,984'; rep.data = '18/10/2026'; rep.U = ''; rep.temp = ''; rep.taratura = 'marzo 2025'; render();
      var dC = reportData(); ck('v5.9 taratura «marzo 2025» (scaduta) → esito NON VALUTABILE, non più ignorata e CONFORME', /taratura dello strumento scaduta/.test(dC.verdict) && dC.cls === 'unc');
      rep.taratura = 'boh'; dC = reportData(); ck('v5.9 taratura «boh» → avviso «Data non capita in «Taratura valida fino al»»', dC.warns.some(function (w) { return /Data non capita in «Taratura valida fino al»: «boh»/.test(w); }));
      rep.taratura = ''; rep.data = 'ieri'; dC = reportData(); ck('v5.9 data del controllo «ieri» → avviso «Data non capita in «Data»»', dC.warns.some(function (w) { return /Data non capita in «Data»: «ieri»/.test(w); }));
      rep.data = '31/02/2026'; dC = reportData(); ck('v6.6 data del controllo impossibile «31/02/2026»: avviso «non esiste … correggila prima di firmare» ed esito NON VALUTABILE, non CONFORME (Elisa)', dC.warns.some(function (w) { return /31\/02\/2026.*non esiste o non si legge: correggila prima di firmare/.test(w); }) && /NON VALUTABILE: correggi la data del controllo/.test(dC.verdict) && !dC.ok);
      rep.data = '18/10/2026';
      rep.temp = '28'; dC = reportData();
      ck('v5.9 Ø80 h6, 79,984 a 28 °C: riportata a 20 °C sarebbe 79,9766 (sotto il minimo) → NON DECIDIBILE (temperatura), non CONFORME (Nadia, Diego)', /^NON DECIDIBILE \(temperatura\) — a 28 °C, riportata a 20 °C \(acciaio, ≈ 7,4 µm\)/.test(dC.verdict) && dC.cls === 'unc' && !dC.ok);
      $('tol-m').value = '79,990'; render(); dC = reportData();
      ck('v5.9 79,990 a 28 °C resta dentro anche a 20 °C (79,9826) → CONFORME con il solo avviso', dC.verdict === 'CONFORME' && dC.ok);
      rep.temp = '20'; $('tol-m').value = '79,984'; render(); dC = reportData(); ck('v5.9 a 20 °C nessuna correzione: 79,984 CONFORME', dC.verdict === 'CONFORME');
      rep.temp = '28'; var keepLot9 = { q: lot.q, m: lot.m.slice(), open: lot.open }; lotClear(); lotAdd('79,984 79,990', '80 h6', true); dC = reportData();
      ck('v5.9 lotto di 2 pezzi a 28 °C: il primo cambia esito → LOTTO NON DECIDIBILE col pezzo da rimisurare e il motivo', /^LOTTO NON DECIDIBILE — da rimisurare: n\. 1/.test(dC.verdict) && /riportata a 20 °C/.test(dC.verdict));
      lotClear(); lot.q = keepLot9.q; lot.m = keepLot9.m; lot.open = keepLot9.open; saveLot();
      rep.temp = '-3,5'; ck('v5.9 temperatura «-3,5» letta (meno davanti)', repTemp().v === -3.5); rep.temp = '28 °C'; ck('v5.9 temperatura «28 °C» letta', repTemp().v === 28);
      rep.temp = ''; $('tol-m').value = '';
      setTab('fit'); $('tol-d').value = '25 H7/g6'; $('tol-d').dispatchEvent(new Event('change')); insp.mh = '25,021'; insp.ms = '24,980'; insp.open = true; render();
      ck('v5.9 collaudo coppia con foro 25,021 e albero 24,980 sui limiti: «foro AL LIMITE» e «albero AL LIMITE», niente «DENTRO» verde (5 tecnici su 8)', /foro AL LIMITE/.test($('tol-insp-det').textContent) && /albero AL LIMITE/.test($('tol-insp-det').textContent) && !/foro DENTRO|albero DENTRO/.test($('tol-insp-det').textContent) && !$('tol-insp-det').querySelector('.v.ok'));
      insp.mh = '25,012'; insp.ms = '24,990'; render();
      ck('v5.9 collaudo coppia a metà campo: restano «foro DENTRO» e «albero DENTRO»', /foro DENTRO/.test($('tol-insp-det').textContent) && /albero DENTRO/.test($('tol-insp-det').textContent));
      insp.mh = ''; insp.ms = ''; insp.open = false; render();
      /* v6.0 — secondo seguito del terzo giro */
      gen = ''; numSel = null; setTab('hole');
      function typeD(v) { $('tol-d').value = v; $('tol-d').dispatchEvent(new Event('change')); }
      typeD('1200 2768-m'); var sT = $('tol-sum-txt').textContent;
      ck('v6.0 «1200 2768-m»: oltre 500 mm la ISO 2768-1 funziona (±1,2 mm, fascia oltre 1000 fino a 2000), senza Ø, nessun rosso (Beatrice, Priya, Rosa)', /1200 ISO 2768-m/.test(sT) && !/Ø1200/.test(sT) && /1201,200 \/ 1198,800/.test(sT) && /±1,2 mm · fascia oltre 1000 fino a 2000 mm/.test(sT) && !$('tol-d-wrap').classList.contains('tol-bad') && !$('tol-band').classList.contains('tol-bad'));
      $('tol-m').value = '1201,0'; render(); ck('v6.0 misura 1201,0 su 1200 2768-m: DENTRO', /DENTRO 1201,0/.test($('tol-sum-txt').textContent));
      $('tol-m').value = '1202,0'; render(); ck('v6.0 misura 1202,0 su 1200 2768-m (max 1201,2): FUORI di 800 µm', /FUORI 1202,0/.test($('tol-sum-txt').textContent) && /800 µm/.test($('tol-sum-txt').textContent));
      var dBig = reportData(); ck('v6.0 rapporto su «1200 2768-m»: quota «1200 ISO 2768-m …» senza Ø, NON CONFORME', !dBig.err && /^1200 ISO 2768-m/.test(dBig.rows[0][1]) && dBig.verdict === 'NON CONFORME');
      $('tol-m').value = ''; typeD('2500 2768-c');
      ck('v6.0 «2500 2768-c»: ±4 mm (fascia oltre 2000 fino a 4000)', /±4 mm · fascia oltre 2000 fino a 4000 mm/.test($('tol-sum-txt').textContent));
      typeD('1200 ±0,5'); ck('v6.0 «1200 ±0,5»: limiti 1200,500 / 1199,500 senza Ø', /1200 ±0,5/.test($('tol-sum-txt').textContent) && /1200,500 \/ 1199,500/.test($('tol-sum-txt').textContent) && !/Ø/.test($('tol-sum-txt').querySelector('.cls').textContent));
      typeD('5000 2768-m'); ck('v6.0 «5000 2768-m»: oltre 4000 mm la 2768 non c\'è → nessun riepilogo, il campo non esplode', $('tol-summary').hidden === true || !/5000 ISO 2768-m/.test($('tol-sum-txt').textContent));
      gen = ''; numSel = null; typeD('600 H7'); ck('v6.0 «600 H7»: i fori ISO 286 restano a 500 mm, campo rosso', $('tol-d-wrap').classList.contains('tol-bad') || /500/.test($('tol-msg').textContent));
      typeD('Ø40 ±0,05'); ck('v6.0 «Ø40 ±0,05» scritto col Ø: il Ø resta nel riepilogo e nella copia', /Ø40 ±0,05/.test($('tol-sum-txt').textContent) && /Ø40 ±0,05/.test($('tol-sum-copy').getAttribute('data-copy')));
      typeD('120 2768-m'); var dL = reportData(); $('tol-m').value = '120,2'; render(); dL = reportData(); ck('v6.0 «120 2768-m» in Copia quota e rapporto: «120 ISO 2768-m (±0,300)», non «Ø120» (Priya, Beatrice)', /^120 ISO 2768-m/.test($('tol-sum-copy').getAttribute('data-copy')) && !/Ø/.test($('tol-sum-copy').getAttribute('data-copy')) && /^120 ISO 2768-m/.test(dL.rows[0][1]));
      $('tol-m').value = ''; gen = ''; numSel = null; typeD('25 H7');
      /* v6.0: glossario */
      function gq(v) { $('tol-gloss-q').value = v; renderGlossAns(); return $('tol-gloss-ans').textContent; }
      ck('v6.0 glossario «cos\'è la tolleranza» → Tolleranza (non «scrivi una classe»)', /^Tolleranza/.test(gq('cos\'è la tolleranza')));
      ck('v6.0 glossario «ISO» non trova «Risoluzione» (iso dentro riSOluzione) ma le Tolleranze generali', /Tolleranze generali \(ISO 2768\)/.test(gq('ISO')) && !/Risoluzione/.test($('tol-gloss-ans').textContent));
      ck('v6.0 glossario «rz», «rugosità», «ovalizzazione», «azoto», «2768»: rispondono con la voce giusta', /Rugosità Rz/.test(gq('rz')) && /Rugosità Rz/.test(gq('rugosità')) && /Ovalità e conicità/.test(gq('ovalizzazione')) && /Interferenza/.test(gq('azoto')) && /Tolleranze generali/.test(gq('2768')));
      ck('v6.0 glossario «IT5» a Ø25: «tolleranza totale 9 µm»; «js» → la sua riga', /IT5 · Precisione molto alta/.test(gq('IT5')) && /tolleranza totale 9 µm/.test($('tol-gloss-ans').textContent) && /^js · Simmetrica/.test(gq('js')));
      ck('v6.0 glossario parola sconosciuta («alesatura») → «Parola non trovata», non «Scrivi una classe»', /Parola non trovata/.test(gq('alesatura')) && !/Scrivi una classe/.test($('tol-gloss-ans').textContent));
      /* v6.2: «Grado inverso» — dai µm al grado IT (come Xometry) */
      ck('v6.2 glossario «30 µm» a Ø25: ci sta dentro IT7 (21 µm), IT8 (33 µm) sarebbe largo di 3 µm', /30 µm a Ø25/.test(gq('30 µm')) && /Ci sta dentro IT7 \(21 µm\)/.test($('tol-gloss-ans').textContent) && /IT8 \(33 µm\) sarebbe già largo di 3 µm/.test($('tol-gloss-ans').textContent));
      ck('v6.2 glossario «21 µm» = esattamente IT7; «0,021 mm» e «21» (senza unità, ≥ 1) uguali', /È esattamente IT7/.test(gq('21 µm')) && /21 µm a Ø25[^]*È esattamente IT7/.test(gq('0,021 mm')) && /È esattamente IT7/.test(gq('21')));
      ck('v6.2 glossario «1 µm» (più stretta di IT1) e «0,02» (senza unità: chiede l\'unità)', /Più stretta di IT1/.test(gq('1 µm')) && /Scrivi l'unità/.test(gq('0,02')));
      ck('v6.2 glossario «2000 µm» a Ø25: IT16 (1300 µm)', /Ci sta dentro IT16 \(1300 µm\)/.test(gq('2000 µm')));
      $('tol-d').value = 'abc'; $('tol-d').dispatchEvent(new Event('change')); ck('v6.2 glossario «30 µm» senza un Ø valido: dice di scrivere prima il Ø', /dipende dal diametro/.test(gq('30 µm'))); typeD('25 H7');
      gq('');
      var bmin = $('tol-sum-min'); bmin.click();
      ck('v6.0 barra in basso: il tasto «−» nasconde Copia/Condividi/Rapporto/Lotto e diventa «+»', document.body.classList.contains('tol-sum-min') && getComputedStyle($('tol-sum-copy')).display === 'none' && bmin.textContent === '+');
      bmin.click(); ck('v6.0 secondo tocco: la barra torna intera', !document.body.classList.contains('tol-sum-min') && getComputedStyle($('tol-sum-copy')).display !== 'none' && bmin.textContent === '−');
      /* v6.3 — iPad */
      ck('v6.3 tabella intera in un riquadro con l\'ombra del bordo destro (.tol-twx > .tol-tablewrap > #tol-table)', !!$('tol-table').parentNode.classList.contains('tol-tablewrap') && $('tol-table').parentNode.parentNode.classList.contains('tol-twx'));
      ck('v6.3 l\'altezza della barra in basso è nella variabile --tol-bar (serve a non far finire la tabella sotto la barra)', /^\d+px$/.test(document.documentElement.style.getPropertyValue('--tol-bar')));
      ck('v6.3 tasto Officina nell\'elenco dei tasti da 40 px al tocco (era 24 px)', /#tol-big-btn, \.tol-tabs button \{ min-height: 40px/.test(document.getElementsByTagName('style')[0].textContent));
      /* v6.4 — dal controllo con 4 agenti del 5/12/2026 */
      ck('v6.4 glossario «IT01» a Ø25 = 0,6 µm e «IT0» = 1 µm (prima «IT01» dava IT1 = 1,5)', /IT01/.test(gq('IT01')) && /tolleranza totale 0,6 µm/.test($('tol-gloss-ans').textContent) && /tolleranza totale 1 µm/.test(gq('IT0')) && /tolleranza totale 1,5 µm/.test(gq('IT1')));
      ck('v6.4 grado inverso «1 µm»: dice che più stretti ci sono IT0 e IT01 (non «nessun grado ISO»)', /IT0 e IT01/.test(gq('1 µm')) && !/nessun grado ISO/.test($('tol-gloss-ans').textContent)); gq('');
      ck('v6.4 misura «0»: «deve essere maggiore di zero», non «niente lettere»', /maggiore di zero/.test(measParse('0', 25).msg));
      ck('v6.4 date impossibili non capite («32/13/2026», «31/02/2027»), quelle vere sì', dateOf('32/13/2026') === null && dateOf('31/02/2027') === null && dateOf('29/02/2028') !== null && dateOf('31/12/2026') !== null);
      setTab('fit'); typeD('40 H7/k6'); insp.mh = '40,010'; insp.ms = '40,0'; insp.open = true; render();
      ck('v6.4 collaudo H7/k6 albero «40,0» (2 µm sotto il min, letto al decimo): «albero AL LIMITE» e coppia da rimisurare, non «albero FUORI» né «non si recupera»', /albero AL LIMITE/.test($('tol-insp-det').textContent) && !/albero FUORI/.test($('tol-insp-det').textContent) && /Coppia da rimisurare/.test($('tol-insp-det').textContent) && !/non si recupera/.test($('tol-insp-det').textContent));
      insp.ms = '39,990'; render(); ck('v6.4 collaudo albero 39,990 (12 µm sotto il min, al centesimo): resta FUORI e coppia NON conforme', /albero FUORI/.test($('tol-insp-det').textContent) && /Coppia NON conforme/.test($('tol-insp-det').textContent));
      insp.mh = ''; insp.ms = ''; insp.open = false; render();
      lotClear(); ck('v6.4 lotto di coppie incollato con intestazione «N Foro Albero»: intestazione saltata, 2 coppie', lotPairs('N Foro Albero\n40,010 40,008\n40,012 40,009').length === 2);
      var big = []; for (var bi = 0; bi < 520; bi++) big.push('40,01'); lotAdd(big.join('\n'), '40 H7/k6', true);
      ck('v6.4 lotto oltre 500 misure: ne tiene 500 e dice che 20 sono rimaste fuori', lotF.m.length === 500 && lotF.cut === 20);
      lotClear(); setTab('hole'); typeD('40 ef7'); setTab('hole'); typeD('500 H7');
      ck('v6.4 scheda FORO «500 H7» dopo «40 ef7»: nessun messaggio sull\'albero ef7 rimasto in memoria', !/ef7/.test($('tol-msg').textContent));
      /* v6.6 — dal collaudo di accettazione del 6/12/2026 */
      setLang('en'); var provEn = $('tol-prov').textContent; setLang('it');
      ck('v6.6 «Where the data comes from» in inglese: niente italiano (da qui, TRASCRITTA, non prevista, verificato-esterno, fascia), stati tradotti, tutte le norme e le 8 tabelle (James)', !/da qui|TRASCRITTA|non prevista|verificato-esterno|derivato|fascia|scostament/.test(provEn) && /checked externally/.test(provEn) && /derived/.test(provEn) && /TRANSCRIBED/.test(provEn) && (provEn.match(/ISO 286-1:2010/g) || []).length >= 5);
      ck('v6.6 registro di provenienza in italiano invariato', /da qui: gradi IT/.test($('tol-prov').textContent) && /verificato-esterno/.test($('tol-prov').textContent));
      ck('v6.6 misura scritta senza decimali = letta al mm (1000 µm), «40,0» al decimo, «40,000» al µm', measRes('40') === 1000 && measRes('40,0') === 100 && measRes('40,000') === 1);
      typeD('40 js6'); $('tol-m').value = '40'; render();
      ck('v6.6 «40 js6» misurato «40»: AL LIMITE con «scrivi tutte le cifre», non DENTRO (Sergio)', /AL LIMITE/.test($('tol-sum-txt').textContent) && !/DENTRO/.test($('tol-sum-txt').textContent) && /senza decimali/.test($('tol-sum-txt').textContent));
      $('tol-m').value = '40,000'; render(); ck('v6.6 «40,000» su 40 js6: DENTRO', /DENTRO/.test($('tol-sum-txt').textContent));
      typeD('40 ±0,05'); $('tol-m').value = '40'; render(); ck('v6.6 «40 ±0,05» misurato «40»: AL LIMITE, non DENTRO', /AL LIMITE/.test($('tol-sum-txt').textContent) && !/DENTRO/.test($('tol-sum-txt').textContent));
      $('tol-m').value = ''; typeD('25 H7');
      ck('v6.6 «Salva immagine»: sul computer (mouse, niente tocco) scarica il file invece di aprire Condividi (Davide)', (function () { var c = false; try { c = window.matchMedia('(pointer: coarse)').matches; } catch (e) {} var t = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); return TolISO._dimShareFirst() === (c || t); })());
      /* v6.8 — disegno quotato più vicino alla norma */
      (function () {
        var H = limits('hole', 'H', 7, 25), S = limits('shaft', 'g', 6, 25), t = dimDrawing(H, S, 25);
        var fs = (t.match(/font-size="([\d.]+)"/g) || []).map(function (x) { return +x.replace(/\D*([\d.]+)\D*/, '$1'); });
        ck('v6.8 testi del disegno solo nelle altezze ISO 3098 (h 2,5 = corpo 3,5; h 1,8 = corpo 2,5)', fs.length > 20 && fs.every(function (v) { return v === 3.5 || v === 2.5; }));
        var sw = (t.match(/stroke-width="([\d.]+)"/g) || []).map(function (x) { return +x.replace(/\D*([\d.]+)\D*/, '$1'); });
        ck('v6.8 linee del disegno: grosse 0,5 e fini 0,25 (ISO 128), assi del simbolo 0,18; aloni bianchi dei testi a parte', sw.every(function (v) { return v === 0.5 || v === 0.25 || v === 0.18 || v === 0.9; }) && /stroke="#[0-9a-fA-F]{3,6}" stroke-width="0.5"/.test(t));
        ck('v6.8 cartiglio: simbolo del metodo E e campi Scala, Proiezione, N. disegno, Rev., Disegnato da, Data', /data-dimproj="E"/.test(t) && ['Scala', 'Proiezione', 'N. disegno', 'Rev.', 'Disegnato da', 'Data'].every(function (w) { return t.indexOf('>' + w + '<') >= 0; }));
        var keep = JSON.stringify(dimInfo()), rd = rep.disegno; dimInfoSet('num', ''); rep.disegno = 'R-77';
        ck('v6.8 N. disegno vuoto: prende quello del Rapporto', /data-dimcell="2">R-77</.test(dimDrawing(H, S, 25)));
        dimInfoSet('num', 'TAV <12> & B'); dimInfoSet('rev', 'C'); dimInfoSet('by', 'M. Rossi');
        var t2 = dimDrawing(H, S, 25);
        ck('v6.8 campi scritti nel cartiglio, con i caratteri speciali protetti', /data-dimcell="2">TAV &lt;12(&gt;|>) &amp; B</.test(t2) && /data-dimcell="3">C</.test(t2) && /data-dimcell="4">M\. Rossi</.test(t2));
        dimInfoSet('num', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789'); var t3 = dimDrawing(H, S, 25);
        ck('v6.8 numero di disegno lungo: più piccolo e tagliato con «…», non esce dalla casella', /font-size="2.5"[^>]*data-dimcell="2">[A-Z0-9-]+…</.test(t3) && /font-size="3.5"[^>]*data-dimcell="5">/.test(t3));
        var j = JSON.parse(keep); dimInfoSet('num', j.num); dimInfoSet('rev', j.rev); dimInfoSet('by', j.by); rep.disegno = rd;
        var host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:700px'; document.body.appendChild(host); var bad = [];
        [[25, 'H7', 'g6'], [25, 'H7', 'p6'], [41, 'H7', 'g6'], [3, 'JS6', 'h5'], [480, 'H11', 'c11'], [1, 'H7', 'zc6'], [25, null, 'g6'], [25, 'K7', null]].forEach(function (c) {
          var h = c[1] ? limits('hole', c[1].replace(/\d+/, ''), +c[1].replace(/\D+/, ''), c[0]) : null, sh = c[2] ? limits('shaft', c[2].replace(/\d+/, ''), +c[2].replace(/\D+/, ''), c[0]) : null;
          host.innerHTML = dimDrawing(h, sh, c[0]); var bx = [].map.call(host.querySelectorAll('text'), function (x) { return x.getBBox(); });
          bx.forEach(function (a, i) { if (a.x < 1 || a.x + a.width > 179) bad.push(c.join(' ') + ' fuori'); if (a.y > 101 && a.y < 164 && a.y + a.height > 164) bad.push(c.join(' ') + ' cartiglio');
            bx.forEach(function (b, k) { if (k > i && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height - 0.3 && b.y < a.y + a.height - 0.3) bad.push(c.join(' ') + ' sovrapposti'); }); });
        });
        host.remove(); ck('v6.8 nessuna scritta sovrapposta, fuori dal foglio o dentro il cartiglio (8 casi, anche Ø1 zc6 e Ø480)', bad.length === 0);
      })();
      /* v6.5 — disegno quotato */
      (function () {
        var H = limits('hole', 'H', 7, 25), S = limits('shaft', 'g', 6, 25), g = dimGeom(H, S, 25);
        ck('v6.5 disegno quotato 25 H7/g6: scala 1:1 (Ø25 entro 41 mm), 1 µm = 1 mm, gioco min 7 e max 41 µm', g.sc === 1 && g.k === 1 && g.a === 7 && g.b === 41);
        var gp = dimGeom(H, limits('shaft', 'p', 6, 25), 25), gk = dimGeom(H, limits('shaft', 'k', 6, 25), 25);
        ck('v6.5 H7/p6: interferenza max 35 e min 1 µm (a = −35, b = −1); H7/k6: interferenza max 15, gioco max 19', gp.a === -35 && gp.b === -1 && gk.a === -15 && gk.b === 19);
        ck('v6.5 scale normalizzate: Ø3 → 10:1, Ø10 → 2:1, Ø40 → 1:1, Ø200 → 1:5, Ø500 → 1:20', dimGeom(H, null, 3).sc === 10 && dimGeom(H, null, 10).sc === 2 && dimGeom(H, null, 40).sc === 1 && dimGeom(H, null, 200).sc === 0.2 && dimGeom(H, null, 500).sc === 0.05);
        var t1 = dimDrawing(H, S, 25), t2 = dimDrawing(H, limits('shaft', 'p', 6, 25), 25);
        ck('v6.5 testo del disegno: limiti, giochi, scala, cartiglio UTR', /25,000 – 25,021/.test(t1) && /24,980 – 24,993/.test(t1) && /gioco min 7 µm/.test(t1) && /gioco max 41 µm/.test(t1) && /scala 1:1/.test(t1) && /UTR Tiberti/.test(t1) && /width="180mm"/.test(t1));
        ck('v6.5 H7/p6 nel disegno: «interferenza max 35 µm» e «interferenza min 1 µm», niente «gioco»', /interferenza max 35 µm/.test(t2) && /interferenza min 1 µm/.test(t2) && !/gioco m/.test(t2));
        var zr = function (svg, k) { var m = new RegExp('<rect[^>]*height="([\\d.]+)"[^>]*data-dimzone="' + k + '"').exec(svg); return m ? +m[1] : -1; };
        ck('v6.5 zona foro alta IT7 × k = 21 mm e zona albero IT6 × k = 13 mm', Math.abs(zr(t1, 'hole') - 21) < 0.01 && Math.abs(zr(t1, 'shaft') - 13) < 0.01);
        typeD('25 H7/g6'); var dd = $('tol-dim-det'); dd.open = true; render();
        ck('v6.5 scheda ACCOPPIAMENTO: riquadro «Disegno quotato» visibile e disegnato quando è aperto', !dd.hidden && !!$('tol-dim-box').querySelector('svg.tol-dimsvg'));
        dd.open = false; render(); ck('v6.5 riquadro chiuso: non disegna (pagina leggera)', !$('tol-dim-box').querySelector('svg'));
      })();
      typeD('25 H7');
      /* v6.1 — il pezzo FUORI dice cosa si può fare; Collaudo nella barra; la frase «buono da … a …» in cima */
      function sumT() { return $('tol-sum-txt').textContent; }
      typeD('25 g6'); $('tol-m').value = '24,998'; render();
      ck('v6.1 albero 25 g6 misurato 24,998 (5 µm sopra il max): «si può ancora rettificare: togli da 5 a 18 µm sul diametro (meglio circa 11,5)»', /FUORI/.test(sumT()) && /si può ancora rettificare: togli da 5 a 18 µm sul diametro \(meglio circa 11,5\)/.test(sumT()));
      $('tol-m').value = '24,970'; render(); ck('v6.1 albero 24,970 (10 µm sotto il min): «albero troppo piccolo: non si recupera togliendo materiale»', /albero troppo piccolo: non si recupera togliendo materiale/.test(sumT()) && !/rettificare/.test(sumT()));
      typeD('25 H7'); $('tol-m').value = '24,996'; render(); ck('v6.1 foro 25 H7 misurato 24,996 (4 µm sotto il min): «si può ancora alesare: allarga il diametro da 4 a 25 µm (meglio circa 14,5)»', /si può ancora alesare: allarga il diametro da 4 a 25 µm \(meglio circa 14,5\)/.test(sumT()));
      $('tol-m').value = '25,030'; render(); ck('v6.1 foro 25,030 (9 µm sopra il max): «foro troppo grande: non si recupera togliendo materiale»', /foro troppo grande: non si recupera togliendo materiale/.test(sumT()));
      $('tol-m').value = '25,012'; render(); ck('v6.1 foro DENTRO: nessuna riga «cosa fare»', !$('tol-sum-txt').querySelector('.fix'));
      $('tol-m').value = '25,021'; render(); ck('v6.1 foro AL LIMITE: nessuna riga «cosa fare» (non è FUORI)', !$('tol-sum-txt').querySelector('.fix'));
      typeD('38 −0,025/−0,041'); $('tol-m').value = '37,950'; render(); ck('v6.1 quota numerica 37,950 (9 µm sotto il min): si dicono i due casi, foro (allarga da 9 a 25 µm) e albero (non si recupera)', /se è un foro: allarga da 9 a 25 µm \(meglio circa 17\)/.test(sumT()) && /se è un albero: non si recupera togliendo materiale/.test(sumT()));
      $('tol-m').value = '37,990'; render(); ck('v6.1 quota numerica 37,990 (15 µm sopra il max): «se è un albero: togli da 15 a 31 µm sulla quota»', /se è un albero: togli da 15 a 31 µm sulla quota \(meglio circa 23\)/.test(sumT()));
      $('tol-m').value = ''; typeD('25 H7');
      ck('v6.1 Collaudo nella barra: nascosto fuori da ACCOPPIAMENTO', $('tol-sum-insp').style.display === 'none');
      setTab('fit'); $('tol-d').value = '25 H7/g6'; $('tol-d').dispatchEvent(new Event('change')); render();
      ck('v6.1 Collaudo nella barra: visibile in ACCOPPIAMENTO con foro e albero', $('tol-sum-insp').style.display !== 'none');
      insp.open = false; render(); $('tol-sum-insp').click();
      ck('v6.1 tocco su «Collaudo»: il riquadro delle misure di foro e albero si apre', insp.open === true && $('tol-insp-det') && $('tol-insp-det').open);
      insp.mh = '25,030'; insp.ms = '24,998'; render();
      ck('v6.1 collaudo coppia con foro 25,030 e albero 24,998: per ogni pezzo fuori la riga «cosa fare»', /foro troppo grande: non si recupera/.test($('tol-insp-det').textContent) && /si può ancora rettificare: togli da 5 a 18 µm/.test($('tol-insp-det').textContent));
      insp.mh = ''; insp.ms = ''; insp.open = false; render(); setTab('hole'); typeD('25 H7');
      ck('v6.1 spiegazione di H7 a Ø25: in cima «il pezzo è buono da 25,000 a 25,021 mm»', /^A Ø25: il pezzo è buono da 25,000 a 25,021 mm/.test(explain('H7', 25, 'it').text) && /^At Ø25: the part is good from 25\.000 to 25\.021 mm/.test(explain('H7', 25, 'en').text));
      /* v6.0: righe non valide del lotto in tabella, trattino lungo, gradi IT0/IT01, mezza divisione */
      lotClear(); lotAdd('25,008 abc 25,011', '25 H7', true); lot.open = true; renderLot();
      ck('v6.0 lotto: riga non valida dentro una tabella, numero di riga separato dal testo («2» · «abc — non valida»)', !!$('tol-lot-prev').querySelector('table.bad-rows td.n') && $('tol-lot-prev').querySelector('table.bad-rows td.bad').textContent.indexOf('abc') === 0);
      lotClear(); lot.q = keepLot9.q; lot.m = keepLot9.m; lot.open = keepLot9.open; saveLot();
      ck('v6.0 trattino lungo: «40 +0,02/–0,01» (da PDF o Word) letto come meno', (function () { var q = parse('40 +0,02/–0,01'); return !!q && q.num && q.num.up === 20 && q.num.lo === -10; })() && parse('40 2768–m') !== null);
      ck('v6.0 «3 h01» e «3 h0»: non diventano h1, messaggio sui gradi IT0 e IT01', parse('3 h01') === null && parse('3 h0') === null && /IT0 e IT01/.test(whyBad('3 h01')));
      $('tol-m').value = ''; typeD('25 H7'); $('tol-m').value = '25,0210'; render();
      ck('v6.0 «mezza divisione (0,05 µm)» a 4 decimali, non «0,1»', /mezza divisione \(0,05 µm\)/.test($('tol-sum-txt').textContent) && !/mezza divisione \(0,1 µm\)/.test($('tol-sum-txt').textContent));
      $('tol-m').value = ''; render();
      rep.U = '±0,4'; ck('v6.0 incertezza «±0,4» come sul certificato: letta (0,4 µm)', repU() === 0.4); rep.U = '2'; ck('v6.0 incertezza «2» letta', repU() === 2); rep.U = '';
      /* v6.0: Trova accoppiamento */
      var ffA = findFits(80, { type: 'clearance', min: 100, max: 200, basis: 'hole' }).map(function (r) { return r.hole + '/' + r.shaft; });
      ck('v6.0 Trova Ø80 gioco 100…200: oltre H5/d9 e H6/d9 compaiono H7/d8 e H8/d8, mai gli H4 (Diego)', ffA.indexOf('H5/d9') === 0 && ffA.indexOf('H7/d8') > 0 && ffA.indexOf('H8/d8') > 0 && !ffA.some(function (x) { return /^H4/.test(x); }));
      ck('v6.0 Trova Ø25 gioco 5…50: ancora niente gradi aggiunti se la parete dà ≥ 3 coppie (Elena)', findFits(25, { type: 'clearance', min: 5, max: 50, basis: 'hole' }).every(function (r) { return !r.fx; }));
      setTab('hole'); $('tol-d').value = '20'; $('tol-d').dispatchEvent(new Event('change')); setTab('fit'); finder.type = 'clearance'; finder.basis = 'hole'; finder.a = '10'; finder.b = '40'; $('tol-find-det').open = true; buildFinder();
      ck('v6.0 Trova Ø20 gioco 10…40: una sola coppia (H4/f6) + «Le più vicine» con H5/f6 fuori di 2 µm (Nadia, Priya)', /H4\/f6/.test($('tol-find-out').textContent) && /Le più vicine/.test($('tol-find-out').textContent) && /H5\/f6[^]*fuori di 2 µm/.test($('tol-find-out').textContent));
      finder.type = 'clearance'; finder.a = ''; finder.b = ''; buildFinder(); setTab('hole');
      setTab('hole'); $('tol-d').value = '12 g16'; $('tol-d').dispatchEvent(new Event('change')); ck('v5.7 «12 g16»: nota «Classe insolita» (Samir)', /Classe insolita: g16/.test($('tol-note').textContent));
      $('tol-d').value = '40 ±5'; $('tol-d').dispatchEvent(new Event('change')); ck('v5.7 «40 ±5»: nota «è giusta? … ±0,05» (Luigi)', /±5 mm: è giusta\?/.test($('tol-note').textContent));
      $('tol-d').value = '25 h7/G6'; $('tol-d').dispatchEvent(new Event('change')); ck('v5.7 «25 h7/G6»: letto come G6/h7, il foro si scrive per primo (Paolo)', /Letto come G6\/h7/.test($('tol-note').textContent));
      $('tol-d').value = '40 2768-mK'; $('tol-d').dispatchEvent(new Event('change')); ck('v5.7 «40 2768-mK»: K letta ma non applicata (Paolo, Elena)', /La lettera K/.test($('tol-note').textContent));
      numSel = null; setTab('hole'); $('tol-d').value = '25'; $('tol-h-let').value = 'H'; $('tol-h-gr').value = '7'; render();
      var ff = findFits(25, { type: 'clearance', min: 5, max: 50, basis: 'hole' }); ck('v5.7 Trova 5…50 a Ø25: niente gradi 4 se le coppie della parete bastano (Elena)', ff.length > 0 && !ff.some(function (r) { return /4$/.test(r.hole) || /4$/.test(r.shaft); }));
      ck('v5.7 Trova 0…12 a Ø20: i gradi 4 tornano quando servono (H4/h4)', findFits(20, { type: 'clearance', min: 0, max: 12, basis: 'hole' }).some(function (r) { return r.hole === 'H4' && r.shaft === 'h4'; }));
      $('tol-gloss-q').value = 'tampone'; renderGlossAns(); ck('v5.7 glossario «tampone» → passa / non passa', /PASSA/.test($('tol-gloss-ans').textContent));
      $('tol-gloss-q').value = ''; renderGlossAns();
      ck('v5.6 fascia: sotto-fascia detta a parole', $('tol-d').value = '25', render(), /per le lettere a, b, c e r\u2060?…\u2060?zc la fascia è/.test($('tol-band').textContent));
      REP_KEEP.forEach(function (k) { rep[k] = keepR[k]; }); rep.data = keepData; render();
    })();
    /* ripristino */
    $('tol-m').value = '';
    $('tol-d').value = keep.D; $('tol-h-let').value = keep.hl; $('tol-h-gr').value = keep.hg; $('tol-s-let').value = keep.sl; $('tol-s-gr').value = keep.sg;
    side = keep.side; viewFi = keep.viewFi; setFilter(keep.filter); setTab(keep.tab); render();
    return { pass: pass, fail: fail, total: pass + fail, failures: failures };
  }

  /* ════════ AUTOTEST — valori di riferimento da tabelle ISO 286-2 e dal regolo Talide (fascia 160…180) ════════ */
  var REF = [
    /* alberi */
    [25, 'h7', 0, -21], [25, 'g6', -7, -20], [10, 'h6', 0, -9], [3, 'h6', 0, -6], [6, 'h6', 0, -8], [12, 'h6', 0, -11], [20, 'h6', 0, -13], [32, 'h6', 0, -16],
    [50, 'p6', 42, 26], [40, 's6', 59, 43], [40, 'u6', 76, 60], [60, 'r6', 60, 41], [20, 'k6', 15, 2], [30, 'm6', 21, 8], [30, 'n6', 28, 15],
    [30, 'f7', -20, -41], [50, 'e8', -50, -89], [100, 'd9', -120, -207], [40, 'a11', -310, -470], [45, 'a11', -320, -480], [100, 'b11', -220, -440],
    [100, 'c11', -170, -390], [110, 'c11', -180, -400], [40, 'x6', 96, 80], [10, 'z6', 51, 42], [28, 't6', 54, 41], [2, 'j8', 8, -6], [25, 'j5', 5, -4], [25, 'j6', 9, -4], [25, 'j7', 13, -8],
    [20, 'js7', 10.5, -10.5], [20, 'k8', 33, 0], [20, 'k3', 4, 0],
    [170, 'e9', -85, -185], [170, 'f6', -43, -68], [170, 'f7', -43, -83], [170, 'f8', -43, -106], [170, 'g5', -14, -32], [170, 'g6', -14, -39], [170, 'g7', -14, -54],
    [170, 'h5', 0, -18], [170, 'h13', 0, -630], [170, 'j5', 7, -11], [170, 'j6', 14, -11], [170, 'j7', 22, -18], [170, 'k5', 21, 3], [170, 'k6', 28, 3], [170, 'k7', 43, 3], [170, 'k8', 63, 0],
    [170, 'm5', 33, 15], [170, 'm6', 40, 15], [170, 'm7', 55, 15], [170, 'n5', 45, 27], [170, 'n6', 52, 27], [170, 'n7', 67, 27],
    [170, 'p5', 61, 43], [170, 'p6', 68, 43], [170, 'p7', 83, 43], [170, 'p8', 106, 43], [170, 'r6', 93, 68], [170, 'r7', 108, 68], [170, 's6', 133, 108], [170, 's7', 148, 108],
    [130, 'r6', 88, 63], [130, 's6', 117, 92], [150, 'r6', 90, 65], [150, 's6', 125, 100],
    /* fori */
    [25, 'H7', 21, 0], [20, 'F7', 41, 20], [20, 'G7', 28, 7], [20, 'E8', 73, 40], [20, 'D10', 149, 65], [20, 'C11', 240, 110], [20, 'H11', 130, 0],
    [20, 'K7', 6, -15], [20, 'M7', 0, -21], [20, 'N7', -7, -28], [20, 'P7', -14, -35], [20, 'R7', -20, -41], [20, 'S7', -27, -48], [20, 'JS7', 10.5, -10.5],
    [20, 'P6', -18, -31], [20, 'P5', -19, -28], [20, 'N5', -12, -21], [20, 'K5', 1, -8], [20, 'M5', -5, -14], [20, 'P8', -22, -55],
    [40, 'U7', -51, -76], [20, 'X7', -46, -67], [280, 'M6', -9, -41], [280, 'M7', 0, -52], [8, 'EF8', 40, 18], [480, 'H7', 63, 0],
    [2, 'K7', 0, -10], [2, 'N7', -4, -14], [2, 'P7', -6, -16], [2, 'N9', -4, -29], [5, 'K7', 3, -9], [5, 'M7', 0, -12], [5, 'N7', -4, -16], [5, 'P7', -8, -20],
    [5, 'N9', 0, -30], [5, 'N8', -2, -20], [5, 'M8', 2, -16], [5, 'K8', 5, -13], [5, 'P6', -9, -17],
    [170, 'H7', 40, 0], [170, 'G7', 54, 14], [170, 'G6', 39, 14], [170, 'E7', 125, 85], [170, 'E8', 148, 85], [170, 'E9', 185, 85], [170, 'D11', 395, 145], [170, 'C9', 330, 230],
    [170, 'JS5', 9, -9], [170, 'JS6', 12.5, -12.5], [170, 'JS7', 20, -20], [170, 'JS9', 50, -50], [170, 'J6', 18, -7], [170, 'J7', 26, -14], [170, 'J8', 41, -22],
    [170, 'K6', 4, -21], [170, 'K7', 12, -28], [170, 'K8', 20, -43], [170, 'M6', -8, -33], [170, 'M7', 0, -40], [170, 'N6', -20, -45], [170, 'N7', -12, -52], [170, 'N8', -4, -67], [170, 'N9', 0, -100],
    [170, 'P6', -36, -61], [170, 'P7', -28, -68], [170, 'P8', -43, -106], [170, 'P9', -43, -143], [170, 'R7', -53, -93], [170, 'S7', -93, -133], [170, 'S8', -108, -171]
  ];
  function selfTest() {
    var pass = 0, fail = 0, failures = [];
    function ck(name, cond) { if (cond) pass++; else { fail++; failures.push(name); } }
    /* 1. valori di riferimento */
    REF.forEach(function (r) {
      var c = parseClass(r[1]), o = limits(c.kind, c.letter, c.grade, r[0]);
      ck(r[0] + ' ' + r[1] + ' atteso ' + r[2] + '/' + r[3] + ' ottenuto ' + (o.ok ? o.up + '/' + o.lo : o.err), o.ok && o.up === r[2] && o.lo === r[3]);
    });
    /* 1a. SCOSTAMENTO FONDAMENTALE: quello determinato dalla lettera, cioè il più vicino alla linea dello zero.
       a…h → es · j…zc → ei · A…H → EI · J…ZC → ES · js/JS simmetriche (±IT/2, nessun fondamentale unico). */
    [['shaft', 'h6', 30, 0, 'es'], ['shaft', 'g6', 30, -7, 'es'], ['shaft', 'k6', 30, 2, 'ei'], ['shaft', 'p6', 30, 22, 'ei'],
     ['shaft', 'j6', 30, -4, 'ei'], ['hole', 'H7', 30, 0, 'EI'], ['hole', 'F8', 30, 20, 'EI'], ['hole', 'K7', 30, 6, 'ES'],
     ['hole', 'P7', 30, -14, 'ES'], ['hole', 'J7', 30, 12, 'ES']].forEach(function (r) {
      var c = parseClass(r[1]), o = limits(r[0], c.letter, c.grade, r[2]);
      ck('fd ' + r[1] + ' Ø' + r[2] + ': atteso ' + r[3] + ' (' + r[4] + ')', o.ok && o.fd === r[3] && o.fdTipo === r[4] && o.fdSimmetrico === false);
      ck('fd ' + r[1] + ': il fondamentale è uno dei due scostamenti', o.fd === o.up || o.fd === o.lo);
    });
    [['shaft', 'js6', 'js'], ['hole', 'JS7', 'JS']].forEach(function (r) {
      var c = parseClass(r[1]), o = limits(r[0], c.letter, c.grade, 30);
      ck('fd ' + r[1] + ': simmetrica, dichiarata come tale', o.ok && o.fdSimmetrico === true && o.fdTipo === r[2] && o.fd === o.up && o.up === -o.lo);
    });
    /* «Il fondamentale è il più vicino alla linea dello zero» è la descrizione corrente, ma NON è un teorema:
       j e J sono tabulate e stanno a cavallo dello zero, e lì il fondamentale può essere il più lontano
       (es. J7 Ø50: ES = +14, EI = −11, fondamentale ES). Il controllo vale su tutte le altre lettere, e su j/J
       si controlla invece che il fondamentale sia quello giusto per il verso della lettera. */
    ck('fd: fuori da j/J il fondamentale è il più vicino allo zero', (function () {
      var ls = 'a b c cd d e ef f fg g h k m n p r s t u v x y z za zb zc'.split(' '), ok = true;
      ls.forEach(function (L) {
        [['shaft', L], ['hole', L.toUpperCase()]].forEach(function (q) {
          var o = limits(q[0], q[1], 7, 50);
          if (!o.ok || o.fdSimmetrico) return;
          var vicino = Math.abs(o.up) <= Math.abs(o.lo) ? o.up : o.lo;
          if (o.fd !== vicino) ok = false;
        });
      });
      return ok;
    })());
    ck('fd: j e J stanno a cavallo dello zero e il fondamentale resta quello della lettera (j → ei, J → ES)', (function () {
      var a = limits('shaft', 'j', 7, 50), b = limits('hole', 'J', 7, 50);
      return a.ok && b.ok && a.up > 0 && a.lo < 0 && a.fd === a.lo && a.fdTipo === 'ei' &&
             b.up > 0 && b.lo < 0 && b.fd === b.up && b.fdTipo === 'ES';
    })());
    /* 1b. PROVENIENZA: ogni tabella dichiara norma, edizione, tabella, unità, algoritmo e test; i test dichiarati devono esistere */
    var PV = provenienza();
    ck('provenienza: ISO 286-1 e ISO 286-2 con edizione 2010 e fonte', PV.norme.ISO_286_1.edizione === '2010' && PV.norme.ISO_286_2.edizione === '2010' && /iso.org/.test(PV.norme.ISO_286_1.fonte) && /iso.org/.test(PV.norme.ISO_286_2.fonte));
    ck('provenienza: il Corrigendum 1:2013 è dichiarato come non confrontato', /Corrigendum 1:2013, NON confrontato/.test(PV.norme.ISO_286_2.stato));
    Object.keys(PV.tabelle).forEach(function (k) {
      var d = PV.tabelle[k];
      ck('provenienza ' + k + ': norma, tabella, unità, stato, algoritmo, test', !!PV.norme[d.norma] && d.tabella.length > 20 && d.unita.length > 1 && ['verificato-esterno', 'derivato', 'da-verificare'].indexOf(d.stato) >= 0 && d.algoritmo.length > 40 && d.test.length > 0);
    });
    ck('provenienza: i fori sono dichiarati DERIVATI, non trascritti', PV.tabelle.FORI.stato === 'derivato' && /\u0394/.test(PV.tabelle.FORI.algoritmo));
    ck('provenienza: nessuna tabella resta «da verificare» in questo modulo', Object.keys(PV.tabelle).every(function (k) { return PV.tabelle[k].stato !== 'da-verificare'; }));
    ck('provenienza: una tabella inesistente → null', provenienza('PIPPO') === null);

    /* 2. integrità tabelle */
    ck('IT righe', IT.length === 13 && IT.every(function (r) { return r.length === 20; }));
    Object.keys(FD_MAIN).forEach(function (k) { ck('FD_MAIN.' + k + ' len', FD_MAIN[k].length === 13); });
    Object.keys(FD_FINE).forEach(function (k) { ck('FD_FINE.' + k + ' len', FD_FINE[k].length === 25); });
    ck('F2M len', F2M.length === 25 && R_FINE.length === 25);
    for (var m = 0; m < 13; m++) for (var g = 1; g < 20; g++) ck('IT crescente per grado m' + m + ' g' + g, IT[m][g] > IT[m][g - 1]);
    for (var g2 = 0; g2 < 20; g2++) for (var m2 = 1; m2 < 13; m2++) ck('IT non decrescente per fascia', IT[m2][g2] >= IT[m2 - 1][g2]);
    /* 3. monotonia degli scostamenti lungo le fasce e ordine delle lettere a parità di fascia */
    LETTERS.forEach(function (L) {
      if (L === 'js' || L === 'j' || L === 'h') return;
      var prev = null;
      for (var fi = 0; fi < 25; fi++) { var v = shaftFD(L, fi); if (v === null) continue; if (prev !== null) ck('monotonia ' + L + ' @' + R_FINE[fi], Math.abs(v) >= Math.abs(prev)); prev = v; }
    });
    var ORD = ['a', 'b', 'c', 'cd', 'd', 'e', 'ef', 'f', 'fg', 'g', 'h', 'k', 'm', 'n', 'p', 'r', 's', 't', 'u', 'v', 'x', 'y', 'z', 'za', 'zb', 'zc'];
    for (var fi2 = 0; fi2 < 25; fi2++) { var pv = null, pl = ''; ORD.forEach(function (L) { var v = shaftFD(L, fi2); if (v === null) return; if (pv !== null) ck('ordine ' + pl + '<' + L + ' @' + R_FINE[fi2], v >= pv); pv = v; pl = L; }); }
    /* 4. confini di fascia (limite superiore incluso) */
    ck('D=18 → IT7 18', limits('hole', 'H', 7, 18).up === 18);
    ck('D=18.001 → IT7 21', limits('hole', 'H', 7, 18.001).up === 21);
    ck('D=3 → IT7 10', limits('hole', 'H', 7, 3).up === 10);
    ck('D=500 ok', limits('hole', 'H', 7, 500).up === 63);
    ck('D=500.1 errore', limits('hole', 'H', 7, 500.1).ok === false);
    ck('D=0 errore', limits('hole', 'H', 7, 0).ok === false);
    /* 5. classi non previste */
    ck('t6 Ø20 non prevista', limits('shaft', 't', 6, 20).err === 'size');
    ck('v6 Ø12 non prevista', limits('shaft', 'v', 6, 12).err === 'size');
    ck('y6 Ø16 non prevista', limits('shaft', 'y', 6, 16).err === 'size');
    /* cd, ef, fg: ISO 286-1:2010 Tab. 4 le tabula fino a 50 mm (era ≤ 10 nell'edizione 1988); ef 18…30 = −28 per Cor.1:2013 */
    ck('ef7 Ø25 = −28/−49 (Cor.1:2013)', (function () { var o = limits('shaft', 'ef', 7, 25); return o.ok && o.up === -28 && o.lo === -49; })());
    ck('EF8 Ø20 = +61/+28 (foro derivato)', (function () { var o = limits('hole', 'EF', 8, 20); return o.ok && o.up === 61 && o.lo === 28; })());
    ck('cd9 Ø40 = −100/−162', (function () { var o = limits('shaft', 'cd', 9, 40); return o.ok && o.up === -100 && o.lo === -162; })());
    ck('fg6 Ø15 = −10/−21', (function () { var o = limits('shaft', 'fg', 6, 15); return o.ok && o.up === -10 && o.lo === -21; })());
    ck('cd10 Ø5 = −46/−94', (function () { var o = limits('shaft', 'cd', 10, 5); return o.ok && o.up === -46 && o.lo === -94; })());
    ck('ef7 Ø60 non prevista (Tab. 4 vuota oltre 50 mm)', limits('shaft', 'ef', 7, 60).err === 'size');
    ck('cd9 Ø80 non prevista', limits('shaft', 'cd', 9, 80).err === 'size');
    ck('FG7 Ø100 non prevista', limits('hole', 'FG', 7, 100).err === 'size');
    ck('cd/ef/fg: media geometrica dei vicini (c·d, e·f, f·g) arrotondata, in tutte le fasce fino a 50 mm', (function () {
      var ok = true; [[ 'c', 'cd', 'd' ], [ 'e', 'ef', 'f' ], [ 'f', 'fg', 'g' ]].forEach(function (tr) {
        for (var m = 0; m < 6; m++) { var a = FD_MAIN[tr[0]] ? FD_MAIN[tr[0]][m] : null, b = FD_MAIN[tr[2]][m], v = FD_MAIN[tr[1]][m];
          if (a === null) { var sum = 0, n = 0; for (var fi = 0; fi < 25; fi++) if (F2M[fi] === m) { sum += shaftFD(tr[0], fi); n++; } a = sum / n; }   /* c è a fasce fini: media della fascia principale */
          if (Math.abs(Math.round(-Math.sqrt(a * b)) - v) > 1) ok = false; }
      }); return ok; })());
    ['cd', 'ef', 'fg'].forEach(function (L) { [2, 8, 15, 25, 45].forEach(function (D) { var S = limits('shaft', L, 8, D), H = limits('hole', L, 8, D); ck('simmetria ' + L + ' Ø' + D, S.ok && H.ok && H.lo === -S.up && H.up === -S.lo); }); });
    ck('provenienza: ISO 286-1 dichiara il Cor.1:2013 letto e applicato', /Cor.*1:2013 LETTO/.test(PV.norme.ISO_286_1.stato));
    ck('j9 errore', limits('shaft', 'j', 9, 20).err === 'jgrade');
    ck('j8 Ø20 errore', limits('shaft', 'j', 8, 20).err === 'jgrade');
    ck('K9 Ø20 errore', limits('hole', 'K', 9, 20).err === 'kgrade');
    ck('g2 errore', limits('shaft', 'g', 2, 20).err === 'gradelow');
    ck('h1 ok', limits('shaft', 'h', 1, 20).lo === -1.5);
    ck('H14 Ø0.8 errore', limits('hole', 'H', 14, 0.8).err === 'it14');
    /* 6. simmetria: per A…H vale EI = −es a parità di grado */
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].forEach(function (L) {
      [2, 8, 25, 70, 170, 300, 450].forEach(function (D) { var S = limits('shaft', L, 8, D), H = limits('hole', L, 8, D); ck('simmetria ' + L + ' Ø' + D, S.ok && H.ok && H.lo === -S.up && H.up === -S.lo); });
    });
    /* 7. accoppiamenti */
    var f1 = fit(25, 'H7', 'g6'); ck('H7/g6 Ø25 gioco 7…41', f1.type === 'clearance' && f1.clrMin === 7 && f1.clrMax === 41);
    var f2 = fit(50, 'H7', 'p6'); ck('H7/p6 Ø50 interferenza 1…42', f2.type === 'interference' && f2.intMin === 1 && f2.intMax === 42);
    var f3 = fit(20, 'H7', 'k6'); ck('H7/k6 Ø20 incerto G19 I15', f3.type === 'transition' && f3.clrMax === 19 && f3.intMax === 15);
    var f4 = fit(25, 'H7', 'h6'); ck('H7/h6 Ø25 gioco 0…34', f4.type === 'clearance' && f4.clrMin === 0 && f4.clrMax === 34);
    /* 8. parser */
    var p1 = parse('25 H7/g6'); ck('parse 25 H7/g6', p1 && p1.D === 25 && p1.hole.letter === 'H' && p1.shaft.grade === 6);
    var p2 = parse('Ø12,5 js6'); ck('parse Ø12,5 js6', p2 && p2.D === 12.5 && !p2.hole && p2.shaft.letter === 'js');
    var p3 = parse('40g6/H7'); ck('parse 40g6/H7 (ordine inverso)', p3 && p3.hole.grade === 7 && p3.shaft.letter === 'g');
    ck('parse H7/H7 rifiutato', parse('25 H7/H6') === null);
    ck('parse Hs7 rifiutato', parse('25 Hs7') === null);
    ck('parse vuoto', parse('') === null);
    var d1 = dim('25 k6'); ck('dim 25 k6', d1.ok && d1.text === '\u00D825 k6' && d1.upMm === '+0.015' && d1.loMm === '+0.002' && Math.abs(d1.mean - 25.0085) < 1e-9);
    var d2 = dim(30, 'h6'); ck('dim 30 h6', d2.ok && d2.upMm === '0' && d2.loMm === '-0.013' && Math.abs(d2.min - 29.987) < 1e-9);
    var d3 = dim(20, 'js7'); ck('dim 20 js7 (mezzo micron)', d3.ok && d3.upMm === '+0.0105' && d3.loMm === '-0.0105');
    /* nucleo di formattazione (usato anche dagli altri progetti: cambiarlo cambia le quote dei loro disegni) */
    var pD = parts(limits('shaft', 'h', 11, 80), { sep: ',', trim: true, minus: '\u2212' });
    ck('parts: stile disegno (virgola, zeri tagliati, meno tipografico) 80 h11', pD.up === '0' && pD.lo === '\u22120,19' && pD.max === '80,0' && pD.min === '79,81', JSON.stringify(pD));
    var pK = parts(limits('shaft', 'k', 6, 25), { sep: ',', trim: true, minus: '\u2212' });
    ck('parts: 25 k6 stile disegno', pK.up === '+0,015' && pK.lo === '+0,002' && pK.cls === '\u00D825 k6' && pK.max === '25,015' && pK.min === '25,002', JSON.stringify(pK));
    var pJ = parts(limits('hole', 'JS', 7, 20), { sep: ',', trim: true, minus: '\u2212' });
    ck('parts: JS7 simmetrica e mezzo micron', pJ.dec === 4 && pJ.dev === '\u00B10,0105' && pJ.up === '+0,0105', JSON.stringify(pJ));
    ck('parts: senza opzioni = punto, zeri non tagliati, meno normale', (function () { var q = parts(limits('shaft', 'h', 11, 80), {}); return q.lo === '-0.190' && q.max === '80.000'; })());
    ck('parts: dec forzato', parts(limits('shaft', 'k', 6, 25), { sep: ',', dec: 4 }).up === '+0,0150');
    ck('devStr: +0,042 · \u22120,19 · 0 · mezzo micron', devStr(42, { sep: ',', trim: true, minus: '\u2212' }) === '+0,042' && devStr(-190, { sep: ',', trim: true, minus: '\u2212' }) === '\u22120,19' && devStr(0, {}) === '0' && devStr(10.5, { sep: ',' }) === '+0,0105');
    ck('devStr: senza taglio', devStr(-190, { sep: ',' }) === '-0,190');
    var fm = formats(limits('shaft', 'k', 6, 25), ','); ck('formati k6', fm.cls === 'Ø25 k6' && fm.dev === 'Ø25 +0,015/+0,002' && fm.both === 'Ø25 k6 (+0,015/+0,002)' && fm.lim === '25,015 / 25,002');
    var fm2 = formats(limits('hole', 'JS', 7, 20), '.'); ck('formati JS7 simmetrica', fm2.dev === 'Ø20 ±0.0105' && fm2.lim === '20.0105 / 19.9895');
    var fm3 = formats(limits('hole', 'H', 7, 12.5), ','); ck('formati H7 Ø12,5', fm3.dev === 'Ø12,5 +0,018/0' && fm3.lim === '12,518 / 12,500');
    ck('dim accoppiamento rifiutato', dim('25 H7/g6').ok === false);
    /* 9. geometria del diagramma: altezza zona = IT × px/µm, zero sulla linea dello zero */
    [[25, 'H', 7, 'g', 6], [170, 'P', 7, 's', 6], [3, 'H', 5, 'h', 4]].forEach(function (q) {
      var H = limits('hole', q[1], q[2], q[0]), S = limits('shaft', q[3], q[4], q[0]), g = diagramGeom([H, S]);
      ck('diagramma scala H Ø' + q[0], Math.abs((g.y(H.lo) - g.y(H.up)) - H.it * g.pxPerUm) < 1e-9);
      ck('diagramma scala S Ø' + q[0], Math.abs((g.y(S.lo) - g.y(S.up)) - S.it * g.pxPerUm) < 1e-9);
      ck('diagramma zone dentro gli assi Ø' + q[0], g.amin <= Math.min(H.lo, S.lo, 0) && g.amax >= Math.max(H.up, S.up, 0));
      ck('diagramma tacche intere Ø' + q[0], Math.abs((g.amax - g.amin) / g.step - Math.round((g.amax - g.amin) / g.step)) < 1e-9 && Math.abs(g.amin / g.step - Math.round(g.amin / g.step)) < 1e-9);
    });
    /* 9b. FORZATO: riferimenti esterni (TolerangeLab, screenshot App Store 26/09/2026) — Ø25 H7/u6, mozzo De 50 pieno, L 25, acciaio E 205000 ν 0,29 */
    (function () {
      var q = { De: 50, di: 0, L: 25, mu: 0.10, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }, fu = fit(25, 'H7', 'u6');
      ck('forzato: H7/u6 Ø25 interferenza 27…61 µm', fu.type === 'interference' && fu.intMin === 27 && fu.intMax === 61);
      var a = pressCalc(25, 27, q), b = pressCalc(25, 61, { De: 50, di: 0, L: 25, mu: 0.20, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 });
      ck('forzato: pressione 83,02 / 187,57 MPa', Math.abs(a.p - 83.02) < 0.05 && Math.abs(b.p - 187.57) < 0.05);
      ck('forzato: forza assiale 16,3 / 73,66 kN', Math.abs(a.F / 1000 - 16.3) < 0.05 && Math.abs(b.F / 1000 - 73.66) < 0.05);
      ck('forzato: sollecitazione mozzo 138,37 / 312,62 MPa', Math.abs(a.sig - 138.37) < 0.05 && Math.abs(b.sig - 312.62) < 0.05);
      ck('forzato: albero cavo riduce la pressione, mozzo più grosso la aumenta', pressCalc(25, 27, { De: 50, di: 15, L: 25, mu: 0.1, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }).p < a.p && pressCalc(25, 27, { De: 100, di: 0, L: 25, mu: 0.1, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }).p > a.p);
      ck('forzato: dati impossibili → null', pressCalc(25, 27, { De: 20, di: 0, L: 25, mu: 0.1, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }) === null && pressCalc(25, 27, { De: 50, di: 30, L: 25, mu: 0.1, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }) === null);
    })();
    /* 9c. disegno fotografico: le strisce della foto seguono le quote calcolate */
    (function () {
      var H = limits('hole', 'H', 7, 25), S = limits('shaft', 'g', 6, 25), g = photoLayout(H, S, 25);
      ck('foto: bordo del blocco sulla linea del foro massimo', Math.abs((PH.A[1] + g.dyA) - g.yHmax) < 1e-9 && Math.abs((PH.C[0] + g.dyC) - (2 * PH.CY - g.yHmax)) < 1e-9);
      ck('foto: albero alto quanto il diametro minimo', Math.abs(g.shaftScale * PH.DPX - 2 * (PH.CY - g.ySmin)) < 1e-9);
      ck('foto: zona foro alta IT7·s/2', Math.abs((g.yHmin - g.yHmax) - H.it * g.s / 2) < 1e-9);
      ck('foto: scostamento più grande = 72 px', Math.abs(Math.max(Math.abs(H.up), Math.abs(H.lo), Math.abs(S.up), Math.abs(S.lo)) * g.s - PH.MAXPX) < 1e-9);
      var P = limits('shaft', 'p', 6, 25), gp = photoLayout(H, P, 25);
      ck('foto: H7/p6 albero max sopra foro min → interferenza', gp.ySmax < gp.yHmin && g.ySmax > g.yHmin);
      ck('foto: senza albero, albero a scala 1', Math.abs(photoLayout(H, null, 25).shaftScale - 1) < 1e-9);
    })();
    /* 9k. v5.4: forza in tonnellate-forza e chiusura del foro della boccola */
    (function () {
      var q = { De: 50, di: 0, L: 25, mu: 0.10, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }, a = pressCalc(25, 27, q);
      ck('t: 16,30 kN = 1,662 t (1 t = 9806,65 N)', Math.abs(a.tf - a.F / 9806.65) < 1e-12 && Math.abs(a.tf - 1.662) < 0.001);
      ck('boccola: albero pieno → chiusura 0', a.closeUm === 0);
      var c = pressCalc(40, 50, { De: 100, di: 30, L: 40, mu: 0.1, Eh: 210000, nuh: 0.3, Es: 210000, nus: 0.3 });
      /* controllo indipendente con gli spostamenti di Lamé: u(a) = 2·a·A/E, A = −p·b²/(b²−a²) */
      var aa = 15, bb = 20, A = -c.p * bb * bb / (bb * bb - aa * aa), clos = Math.abs(2 * (2 * aa * A / 210000)) * 1000;
      ck('boccola: chiusura del foro = Lamé indipendente (' + clos.toFixed(2) + ' µm)', Math.abs(c.closeUm - clos) < 1e-9 && c.closeUm > 0);
      ck('boccola: più parete → chiusura minore, a parità di p il foro grande si chiude di più', pressCalc(40, 50, { De: 100, di: 20, L: 40, mu: 0.1, Eh: 210000, nuh: 0.3, Es: 210000, nus: 0.3 }).closeUm / pressCalc(40, 50, { De: 100, di: 20, L: 40, mu: 0.1, Eh: 210000, nuh: 0.3, Es: 210000, nus: 0.3 }).p < c.closeUm / c.p);
    })();
    /* 9j. v5.3: rugosità Rz nel forzato — interferenza efficace = nominale − 0,8·(Rzh+Rza) */
    (function () {
      var q = { De: 50, di: 0, L: 25, mu: 0.10, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29 }, a0 = pressCalc(25, 27, q);
      var a1 = pressCalc(25, 27, { De: 50, di: 0, L: 25, mu: 0.10, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29, Rzh: 4, Rza: 2.5 });
      ck('Rz: a Rz = 0 nulla cambia (83,02 MPa) e interferenza efficace = nominale', Math.abs(a0.p - 83.02) < 0.05 && a0.dEff === 27);
      ck('Rz: 4 + 2,5 µm → efficace 27 − 5,2 = 21,8 µm', Math.abs(a1.dEff - 21.8) < 1e-9);
      ck('Rz: pressione proporzionale all\'interferenza efficace', Math.abs(a1.p / a0.p - 21.8 / 27) < 1e-9);
      ck('Rz: rugosità maggiore dell\'interferenza → p = 0, F = 0', pressCalc(25, 5, { De: 50, di: 0, L: 25, mu: 0.1, Eh: 205000, nuh: 0.29, Es: 205000, nus: 0.29, Rzh: 8, Rza: 8 }).p === 0);
    })();
    /* 9i. v5.2: risoluzione implicita della misura e AL LIMITE */
    (function () {
      ck('measRes: «40,02» → 10 µm · «40,025» → 1 · «40» → 1000 (v6.6: letta al mm; v5.7 la leggeva 40,000) · «40.0250» → 0,1', measRes('40,02') === 10 && measRes('40,025') === 1 && measRes('40') === 1000 && measRes('40.0250') === 0.1);
      var H = limits('hole', 'H', 7, 40);
      ck('AL LIMITE (v5.6, meno di mezza divisione): 40,02 al centesimo su 40 H7 (5 µm dal max = mezza divisione) → no; 40,015 → no; 40,03 (5 oltre) → no; 40,028 → sì; 40,025 al millesimo → sì (0 µm); 40,024 al millesimo → no',
         limitNear(checkMeasure(H, 40.02), 10) === false && limitNear(checkMeasure(H, 40.015), 10) === false && limitNear(checkMeasure(H, 40.03), 10) === false && limitNear(checkMeasure(H, 40.028), 10) === true && limitNear(checkMeasure(H, 40.025), 1) === true && limitNear(checkMeasure(H, 40.024), 1) === false);
      ck('AL LIMITE: senza risoluzione (0) mai', limitNear(checkMeasure(H, 40.025), 0) === false);
      ck('consigliati: H7/k6 e K7/h6 dicono che gli anelli del cuscinetto hanno tolleranze proprie', /tolleranza del costruttore/.test(FITS.filter(function (f) { return f[0] === 'H7' && f[1] === 'k6'; })[0][2]) && /tolleranza del costruttore/.test(FITS.filter(function (f) { return f[0] === 'K7'; })[0][2]));
    })();
    /* 9h. v5.1: quote numeriche e ISO 2768 */
    (function () {
      var p1 = parse('40 ±0,05'); ck('parse «40 ±0,05» → +50/−50 µm, nome ±0,05', p1 && p1.num && p1.D === 40 && p1.num.up === 50 && p1.num.lo === -50 && /^±0[.,]05$/.test(p1.num.name));
      var p2 = parse('40 +0,02/-0,01'); ck('parse «40 +0,02/-0,01» → +20/−10', p2 && p2.num && p2.num.up === 20 && p2.num.lo === -10 && /^\+0[.,]02\/−0[.,]01$/.test(p2.num.name));
      var p3 = parse('40 -0,02/+0,05'); ck('parse ordine invertito «−0,02/+0,05» → +50/−20', p3 && p3.num && p3.num.up === 50 && p3.num.lo === -20);
      var p4 = parse('40 0/-0,1'); ck('parse «40 0/-0,1» → 0/−100', p4 && p4.num && p4.num.up === 0 && p4.num.lo === -100 && /^0\/−0[.,]1$/.test(p4.num.name));
      ck('parse «Ø40 +0,05 -0,02 mm» (spazio, Ø e mm) → +50/−20', (function () { var q = parse('Ø40 +0,05 -0,02 mm'); return q && q.num && q.num.up === 50 && q.num.lo === -20; })());
      ck('parse «40 5/3» senza segni → rifiutata; «40 ±0» → rifiutata', parse('40 5/3') === null && parse('40 ±0') === null);
      var g1 = parse('40 2768-m'), g2 = parse('40 ISO 2768 f'), g3 = parse('40 mK');
      ck('parse «40 2768-m», «40 ISO 2768 f», «40 mK» → generali m, f, m', g1 && g1.num && g1.num.src === '2768' && g1.num.cls === 'm' && g2 && g2.num.cls === 'f' && g3 && g3.num.src === '2768' && g3.num.cls === 'm');
      ck('gen2768: 40 m = ±300 · 25 f = ±100 · 3 c = ±200 · 3,001 c = ±300 · 120 m = ±300 · 121 m = ±500 · 500 v = ±4000', gen2768('m', 40).t === 300 && gen2768('f', 25).t === 100 && gen2768('c', 3).t === 200 && gen2768('c', 3.001).t === 300 && gen2768('m', 120).t === 300 && gen2768('m', 121).t === 500 && gen2768('v', 500).t === 4000);
      ck('gen2768: v a 2 mm e f a 3000 mm non previste; 0,4 troppo piccolo; 5000 troppo grande; classe x rifiutata', gen2768('v', 2).err === 'genNa' && gen2768('f', 3000).err === 'genNa' && gen2768('m', 0.4).err === 'genSmall' && gen2768('m', 5000).err === 'genBig' && gen2768('x', 40).err === 'genCls');
      ck('gen2768: tabella coerente (f ≤ m ≤ c ≤ v dove previste, non decrescente per fascia)', (function () { var ok = true; ['f', 'm', 'c', 'v'].forEach(function (k) { var prev = 0; GEN2768[k].forEach(function (v) { if (v !== null) { if (v < prev) ok = false; prev = v; } }); }); for (var i = 0; i < 8; i++) { var f = GEN2768.f[i], m = GEN2768.m[i], c = GEN2768.c[i], v = GEN2768.v[i]; if (f !== null && f > m) ok = false; if (m > c) ok = false; if (v !== null && c > v) ok = false; } return ok; })());
      var o1 = limitsOf(p1); ck('limitsOf «40 ±0,05»: max 40,05 · min 39,95 · it 100 · simmetrica', o1.ok && o1.num && o1.max === 40.05 && o1.min === 39.95 && o1.it === 100 && o1.fdSimmetrico === true);
      var o2 = limitsOf(g1); ck('limitsOf «40 2768-m»: ±300 → 40,3 / 39,7, fascia 30…120', o2.ok && o2.src === '2768' && o2.max === 40.3 && o2.min === 39.7 && o2.from === 30 && o2.to === 120);
      ck('limitsOf «2 2768-v» → errore genNa', limitsOf(parse('2 2768-v')).err === 'genNa');
      var c1 = checkMeasure(o1, 40.03); ck('misura 40,03 su ±0,05: dentro, 20 dal max, 80 dal min, 80%', c1.ok && c1.toMax === 20 && c1.toMin === 80 && c1.pct === 80);
      var fm = formats(o1, ','); ck('copia quota numerica: «40 ±0,05» (senza Ø), «Ø40 ±0,05» se scritto col Ø, e «40,050 / 39,950»', fm.cls === '40 ±0,05' && fm.lim === '40,050 / 39,950' && fm.both === '40 ±0,05' && formats(limitsOf(parse('Ø40 ±0,05')), ',').cls === 'Ø40 ±0,05');   /* v6.0: il Ø compare solo se scritto */
      var ex = explain('±0,05', 40, 'it'); ck('explain «±0,05» a Ø40: scostamenti numerici, da 39,950 a 40,050', ex.ok && /scostamenti numerici/.test(ex.text) && /39,950/.test(ex.text) && /40,050/.test(ex.text));
      var ex2 = explain('ISO 2768-m', 40, 'it'); ck('explain «ISO 2768-m» a Ø40: classe media, cartiglio, ±0,3, 39,700…40,300', ex2.ok && /media/.test(ex2.text) && /cartiglio/.test(ex2.text) && /±0,3 mm/.test(ex2.text) && /39,700/.test(ex2.text));
      ck('provenienza: GEN2768 presente, norma ISO 2768-1 1989 trascritta da fonti esterne', !!PROVENIENZA.GEN2768 && NORME.ISO_2768_1.edizione === '1989' && /TRASCRITTA/.test(NORME.ISO_2768_1.stato));
    })();
    /* 9g. v4.9: «.5 H7», Ⓔ ignorata e segnalata, limiti senza rumore di virgola mobile, data */
    ck('parse «.5 H7» = Ø0,5 foro H7', (function () { var p = parse('.5 H7'); return p && p.D === 0.5 && p.hole && p.hole.letter === 'H'; })());
    ck('parse «40 H7 Ⓔ» → H7 con envelope=true; «40 H7» senza', (function () { var p = parse('40 H7 Ⓔ'), q = parse('40 H7'); return p && p.D === 40 && p.hole && p.envelope === true && q && !q.envelope; })());
    ck('parse «40 ±0,05» accettata (v5.1); una scrittura incompleta «40 ±» spiega come scriverla', !!(parse('40 ±0,05') && parse('40 ±0,05').num) && /Scostamenti numerici|Numeric deviations/.test(whyBad('40 ±')) && /2768/.test(whyBad('40 2768')));
    ck('limits: min/max esatti al µm/1000 (6,35 h6 → 6,341 / 6,35)', (function () { var o = limits('shaft', 'h', 6, 6.35); return o.min === 6.341 && o.max === 6.35 && limits('hole', 'H', 7, 25).max === 25.021; })());
    ck('data del rapporto: gg/mm/aaaa in IT, ISO in EN', (function () { var k = lang, a, b; lang = 'it'; a = todayStr(); lang = 'en'; b = todayStr(); lang = k; return /^\d\d\/\d\d\/\d{4}$/.test(a) && /^\d{4}-\d\d-\d\d$/.test(b); })());
    /* 9d. controllo misura (v3.9): scarti dai limiti, scostamento dal nominale, posizione nel campo di tolleranza */
    (function () {
      var H = limits('hole', 'H', 7, 25), S = limits('shaft', 'g', 6, 25), c;
      c = checkMeasure(H, 25.010); ck('misura 25,010 su H7: dentro, 11 dal max, 10 dal min, +10 dal nominale, 48%', c.ok && c.toMax === 11 && c.toMin === 10 && c.dev === 10 && c.pct === 48 && Math.abs(c.pos - 1000 / 21) < 1e-9);
      c = checkMeasure(H, 25.000); ck('misura 25,000 su H7: dentro al minimo, 0%', c.ok && c.pct === 0 && c.dev === 0);
      c = checkMeasure(H, 25.021); ck('misura 25,021 su H7: dentro al massimo, 100%', c.ok && c.pct === 100 && c.dev === 21);
      c = checkMeasure(H, 25.030); ck('misura 25,030 su H7: fuori, 9 oltre, 143%', !c.ok && c.toMax === -9 && c.pct === 143);
      c = checkMeasure(S, 24.985); ck('misura 24,985 su g6: dentro, −15 dal nominale, 62% usata (v5.6: albero contato dal massimo; posizione 38%)', c.ok && c.dev === -15 && c.pct === 62 && Math.round(c.pos) === 38);
      c = checkMeasure(S, 24.975); ck('misura 24,975 su g6: fuori sotto, 138% usata', !c.ok && c.toMin === -5 && c.pct === 138);
      /* v5.6: esito sul valore vero, non sugli scarti arrotondati al decimo di µm (Marta: 0,50005 su 0,5 h4 risultava DENTRO) */
      var h4 = limits('shaft', 'h', 4, 0.5); c = checkMeasure(h4, 0.50005); ck('0,50005 su 0,5 h4 (max 0,5): FUORI di 0,05 µm, non DENTRO', !c.ok && c.toMax < 0);
      c = checkMeasure(h4, 0.49695); ck('0,49695 su 0,5 h4 (min 0,497): FUORI', !c.ok && c.toMin < 0);
      c = checkMeasure(h4, 0.5); ck('0,5 su 0,5 h4: sul massimo = DENTRO', c.ok && c.toMax === 0);
      var fo = limitsOf(parse('1,5 +0,003/-0,003')); ck('1,503 su 1,5 ±0,003: DENTRO (sul limite, niente errore di virgola mobile)', checkMeasure(fo, 1.503).ok && !checkMeasure(fo, 1.50305).ok);
      /* v5.6: quote con un solo scostamento, «+-», ISO 2768-mK */
      var p1 = parse('25 +0,1'); ck('«25 +0,1» → Ø25, +0,1/0 (prima Ø2 +5/+0,1)', !!p1 && p1.D === 25 && p1.num.up === 100 && p1.num.lo === 0);
      p1 = parse('40 -0,05'); ck('«40 -0,05» → Ø40, 0/−0,05', !!p1 && p1.D === 40 && p1.num.up === 0 && p1.num.lo === -50);
      p1 = parse('40 +0,05'); ck('«40 +0,05» → Ø40 (prima Ø4)', !!p1 && p1.D === 40 && p1.num.up === 50);
      p1 = parse('12 +-0.02'); ck('«12 +-0.02» = ±0,02', !!p1 && p1.D === 12 && p1.num.up === 20 && p1.num.lo === -20);
      p1 = parse('40 +0,02/-0,01'); ck('«40 +0,02/-0,01» resta giusta', !!p1 && p1.D === 40 && p1.num.up === 20 && p1.num.lo === -10);
      p1 = parse('40 ISO 2768-mK'); ck('«40 ISO 2768-mK» come nel cartiglio → ISO 2768-m', !!p1 && p1.D === 40 && p1.num.cls === 'm');
      ck('«12 h44» non è una classe (grado oltre 18)', parse('12 h44') === null);
      var mq = limitsOf(parse('1,5 +0,002/-0,0015')); ck('limiti con i decimali della quota: min 1,4985 (non 1,499)', mmQ(mq.min, mq) === (lang === 'en' ? '1.4985' : '1,4985'));
    })();
    /* 9f. glossario (v4.5): ogni lettera della norma ha una voce; explain() dà testo e numeri giusti */
    (function () {
      ck('glossario: tutte le ' + LETTERS.length + ' lettere di posizione hanno una voce', LETTERS.every(function (L) { return !!glossLetter(L); }) && GLOSS.letters.length === LETTERS.length);
      ck('glossario: i gradi IT1…IT18 sono tutti coperti, senza buchi', (function () { for (var g = 1; g <= 18; g++) if (!glossGrade(g)) return false; return true; })());
      ck('glossario: stesso numero di termini IT/EN', GLOSS.terms.it.length === GLOSS.terms.en.length && GLOSS.terms.it.length >= 12);
      var e1 = explain('H7', 25, 'it');
      ck('explain H7: «scostamento inferiore zero», mai la frase dell\'albero', /Scostamento inferiore zero/.test(e1.text) && !/ALBERO BASE/.test(e1.text) && /il sistema più usato/.test(e1.text));
      ck('explain h6: «scostamento superiore zero», albero base', /Scostamento superiore zero/.test(explain('h6', 25, 'it').text) && /ALBERO BASE/.test(explain('h6', 25, 'it').text));
      ck('explain H7 Ø25: foro base, grado IT7, +21 / 0 µm, 25,000 a 25,021', e1.ok && /FORO BASE/.test(e1.text) && /grado IT7/.test(e1.text) && /\+21 \/ 0 µm/.test(e1.text) && /25,000/.test(e1.text) && /25,021 mm/.test(e1.text) && /tolleranza 21 µm/.test(e1.text));
      var e2 = explain('g6', 25, 'it');
      ck('explain g6 Ø25: albero, gioco piccolo, sotto il nominale, −7 / −20', e2.ok && /albero/.test(e2.text) && /Gioco piccolo/.test(e2.text) && /SOTTO il nominale/.test(e2.text) && /−7 \/ −20 µm/.test(e2.text) && /24,980/.test(e2.text));
      var e3 = explain('P7', 25, 'en');
      ck('explain P7 Ø25 (en): hole, interference, below nominal', e3.ok && /hole/.test(e3.text) && /BELOW the nominal/.test(e3.text) && /interference/.test(e3.text) && /grade IT7/.test(e3.text));
      ck('explain k6 a Ø30 (v5.7, dai numeri): tutta SOPRA il nominale (+15 / +2), incerto', /tutta SOPRA il nominale \(\+15 \/ \+2 µm\)/.test(explain('k6', 30, 'it').text) && /incerto/.test(explain('k6', 30, 'it').text));
      ck('explain M6 a Ø25: tutta SOTTO (−4 / −17), non «a cavallo» (Giorgio, Paolo)', /tutta SOTTO il nominale \(−4 \/ −17 µm\)/.test(explain('M6', 25, 'it').text) && !/a cavallo/.test(explain('M6', 25, 'it').text));
      ck('explain js6 a Ø25: a cavallo del nominale', /a cavallo del nominale/.test(explain('js6', 25, 'it').text));
      ck('explain N9 (foro): uso del foro, cava per linguetta sull\'albero, non «H7/n6»', /cava per linguetta sull'albero N9/.test(explain('N9', 25, 'it').text) && !/H7\/n6/.test(explain('N9', 25, 'it').text));
      ck('explain D9 (foro): esempio speculare in albero base (D9/h9)', /\(D9\/h9\)/.test(explain('D9', 25, 'it').text));
      ck('explain js7: simmetrica', /Simmetrica/.test(explain('js7', 30, 'it').text));
      ck('explain senza Ø: solo lettera e grado, nessun numero', (function () { var r = explain('H7', null, 'it'); return r.ok && !/A Ø/.test(r.text) && /FORO BASE/.test(r.text); })());
      ck('explain classe sbagliata → errore leggibile', !explain('Q7', 25, 'it').ok && /Scrivi una classe/.test(explain('', 25, 'it').err));
      ck('explain classe non prevista a quel Ø → avviso della norma', /non è prevista|solo per|non si applica/.test(explain('a9', 0.5, 'it').text));
    })();
    /* 9e. ricerca inversa (v4.1): ogni risultato rispetta tipo, vincoli e sistema; ordine per somma IT; App. A segnalata */
    (function () {
      function has(res, h, s2) { return res.some(function (r) { return r.hole === h && r.shaft === s2; }); }
      function sorted(res) { for (var i = 1; i < res.length; i++) if (res[i].itSum < res[i - 1].itSum) return false; return true; }
      var a = findFits(25, { type: 'clearance', min: 5, max: 45, basis: 'hole' });
      ck('trova gioco 5…45 Ø25 foro base: tutti H, con gioco, Gmin ≥ 5, Gmax ≤ 45', a.length > 0 && a.every(function (r) { return /^H\d/.test(r.hole) && r.type === 'clearance' && r.clrMin >= 5 && r.clrMax <= 45; }));
      ck('trova gioco 5…45: c\'è H7/g6 (7…41, App. A), non c\'è H8/f7 (20…74)', has(a, 'H7', 'g6') && a.filter(function (r) { return r.hole === 'H7' && r.shaft === 'g6'; })[0].pref === true && !has(a, 'H8', 'f7'));
      ck('trova: ordine per somma IT crescente', sorted(a) && sorted(findFits(60, { type: 'interference', basis: 'all' })));
      var b = findFits(25, { type: 'interference', max: 40, basis: 'hole' }), p6 = b.filter(function (r) { return r.hole === 'H7' && r.shaft === 'p6'; })[0];
      ck('trova forzato Imax ≤ 40 Ø25: c\'è H7/p6 con 1…35 µm, tutti con Imax ≤ 40', !!p6 && p6.intMin === 1 && p6.intMax === 35 && b.every(function (r) { return r.type === 'interference' && r.intMax <= 40; }));
      var c = findFits(25, { type: 'transition', basis: 'shaft' });
      ck('trova incerto albero base: tutti alberi h, c\'è K7/h6', c.length > 0 && c.every(function (r) { return /^h\d/.test(r.shaft) && r.type === 'transition'; }) && has(c, 'K7', 'h6'));
      var d = findFits(25, { type: 'transition', min: 10, max: 20, basis: 'shaft' });
      ck('trova incerto Imax ≤ 10, Gmax ≤ 20: vincoli rispettati', d.every(function (r) { return r.intMax <= 10 && r.clrMax <= 20; }));
      ck('trova: «tutte le coppie» ⊇ «foro base»', findFits(25, { type: 'clearance', basis: 'all' }).length >= findFits(25, { type: 'clearance', basis: 'hole' }).length);
      ck('trova: vincolo non numerico = nessun vincolo, virgola accettata', findFits(25, { type: 'clearance', min: 'abc' }).length === findFits(25, { type: 'clearance' }).length && findFits(25, { type: 'clearance', min: '7,0', max: '41,0' }).length === findFits(25, { type: 'clearance', min: 7, max: 41 }).length);
      ck('trova: coppie coerenti con fit()', a.every(function (r) { var f = fit(25, r.hole, r.shaft); return f.ok && f.type === r.type && f.clrMin === r.clrMin && f.clrMax === r.clrMax; }));
      ck('trova: vincoli impossibili → lista vuota', findFits(25, { type: 'clearance', min: 10, max: 12, basis: 'hole' }).length === 0);
    })();
    /* 10. tutte le colonne del regolo calcolabili in almeno una fascia */
    ['hole', 'shaft'].forEach(function (k) { COLS[k].forEach(function (c) { var pc = parseClass(c); ck('colonna ' + c, pc && pc.kind === k && limits(k, pc.letter, pc.grade, 5).ok); }); });
    /* v4.8 — collaudo dei 4 disegnatori: lettura rigorosa delle misure, campo unico tollerante, regola decisionale, von Mises */
    (function () {
      ck('v4.8 numIn: «25,,035» «25 035» «25.O1» «25,0l» «25٫035» non sono numeri', [ '25,,035', '25 035', '25.O1', '25,0l', '25\u066B035', '25,0,35', 'abc' ].every(function (x) { return isNaN(numIn(x)); }));
      ck('v4.8 numIn: 25,0214 · « 25,012 mm » · 1.025 · vuoto', numIn('25,0214') === 25.0214 && numIn(' 25,012 mm ') === 25.012 && numIn('1.025') === 1.025 && numIn('') === null && numIn('  ') === null);
      var mp = measParse('25,,035', 25), mf = measParse('10', 25), mg = measParse('25,0214', 25), mz = measParse('25010', 25);
      ck('v4.8 misura sporca → non capita (mai DENTRO)', mp.bad === 'nonum' && mp.v === undefined);
      ck('v4.8 misura lontana dal Ø (10 o 25010 con Ø25) → «scrivila in mm»', mf.bad === 'far' && mz.bad === 'far');
      ck('v4.8 misura scritta con 4 decimali resta 25,0214 (non 25,021 = il limite)', mg.v === 25.0214 && mg.txt.replace(',', '.') === '25.0214');
      var H = limits('hole', 'H', 7, 25), cIn = checkMeasure(H, 25.0214);
      ck('v4.8 Ø25 H7 misura 25,0214 → FUORI di 0,4 µm', !cIn.ok && cIn.toMax === -0.4);
      function pv(x) { var q = parse(x); return q ? q.D + ' ' + (q.hole ? q.hole.letter + q.hole.grade : '-') + '/' + (q.shaft ? q.shaft.letter + q.shaft.grade : '-') : 'null'; }
      ck('v4.8 parse: «40 H7 g6» «40H7g6» «40 H7-g6» «40 g6/H7» = 40 H7/g6', ['40 H7 g6', '40H7g6', '40 H7-g6', '40 g6/H7', 'Ø40H7/g6'].every(function (x) { return pv(x) === '40 H7/g6'; }));
      ck('v4.8 parse: «40 mm H7» «Ø 25,0 H7» «H7 25»', pv('40 mm H7') === '40 H7/-' && pv('Ø 25,0 H7') === '25 H7/-' && pv('H7 25') === '25 H7/-');
      ck('v4.8 parse: due fori, lettere miste, solo numero → null', pv('25 H7/G6') === 'null' && pv('40 Js6') === 'null' && pv('25') === 'null');
      ck('v4.8 decide: senza U confronto diretto, con U ISO 14253-1 (dentro di 1 µm con U 2 = non decidibile)',
         decide({ ok: true, toMax: 1, toMin: 20 }, 0) === 'ok' && decide({ ok: true, toMax: 1, toMin: 20 }, 2) === 'unc' && decide({ ok: false, toMax: -3, toMin: 24 }, 2) === 'ko' && decide({ ok: false, toMax: -1, toMin: 22 }, 2) === 'unc' && decide({ ok: true, toMax: 5, toMin: 16 }, 2) === 'ok');
      var pq = pressCalc(25, 61, { De: 50, di: 0, L: 25, mu: 0.15, Eh: 210000, nuh: 0.3, Es: 210000, nus: 0.3 });
      ck('v4.8 forzato: von Mises al bordo del foro = p·√(3De⁴+d⁴)/(De²−d²) (De = 2d → 7/3·p)', Math.abs(pq.sigVM / pq.p - 7 / 3) < 1e-9 && Math.abs(pq.sig / pq.p - 5 / 3) < 1e-9);
      ck('v4.8 forzato: α del mozzo per materiale (alluminio ≈ 2× acciaio)', MAT.alu.a / MAT.steel.a > 1.9 && MAT.cast.brittle === true);
    })();
    return { pass: pass, fail: fail, total: pass + fail, failures: failures };
  }

  var API = { limits: limits, fit: fit, dim: dim, formats: formats, parts: parts, devStr: devStr, provenienza: provenienza, NORME: NORME, parse: parse, parseClass: parseClass, mount: mount, setLang: setLang, selfTest: selfTest, uiTest: uiTest, getUI: getUI, printLabel: printLabel, showAlert: showAlert, _fitDrawGeom: fitDrawGeom, _photoLayout: photoLayout, _fav: function () { return { list: fav, add: addFav, del: delFav }; }, _insp: insp, _pressCalc: pressCalc, _pressPreset: pressPreset,
           _diagramGeom: diagramGeom, measure: checkMeasure, openReport: openRep, reportData: reportData, findFits: findFits, explain: explain, GLOSS: GLOSS, repPrint: false, dimPrint: false, _dimGeom: dimGeom, _dimDrawing: dimDrawing, _dimShareFirst: dimShareFirst, version: '6.8', refreshSummary: function () { if (root) render(); }, limitNear: limitNear, measRes: measRes, gen2768: gen2768, limitsOf: limitsOf, lotAdd: lotAdd, lotStats: lotStats, reportDate: function () { return rep.data || todayStr(); } };
  return API;
})();
/* TOL-ISO:JS END */
if (typeof module !== 'undefined' && module.exports) module.exports = TolISO;
