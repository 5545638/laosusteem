/**
 * ÜLEVAATED (peamiselt arvutis):
 *   LADU           – kõik tooted saldo/olekuga, otsing ja filtrid, miinimumist allpool esile tõstetud
 *   VÄLJAS OLEVAD  – välja antud (ja remondis/kadunud) tööriistad: kellel, mis kuupäevast, mitu päeva
 *   AJALUGU        – kõik liikumised filtritega (kuupäev, toode, tüüp, kasutaja)
 *   MASINATE KULUD – VÄLJA-liikumised (kogus × ühikuhind) masinate kaupa perioodi jooksul (admin)
 * Igast vaatest saab CSV-faili Exceli jaoks (semikoolon eraldajaks, UTF-8 BOM).
 */
(function () {
  'use strict';

  var esc = LAO.esc, $ = LAO.$, teade = LAO.teade;
  var sisu = document.getElementById('sisu');

  // -------------------------------------------------------------------------
  // CSV EKSPORT
  // -------------------------------------------------------------------------

  /** Üks lahter: arv koma-ga, tekst vajadusel jutumärkides. */
  function csvLahter(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(v).replace('.', ',');
    var s = String(v);
    // Kaitse Exceli valemite eest (=, +, -, @ alguses)
    if (/^[=+\-@]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = "'" + s;
    return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  /** read = [[päis…], [väärtused…], …] → fail allalaadimiseks. */
  function ekspordi(failinimi, read) {
    var tekst = '﻿' + read.map(function (r) { return r.map(csvLahter).join(';'); }).join('\r\n') + '\r\n';
    LAO.laadiAlla(failinimi + '-' + new Date().toISOString().slice(0, 10) + '.csv', tekst);
  }

  /** Kuupäev Exceli jaoks: 22.10.2026 14:05 */
  function aegCsv(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleString('et-EE', { timeZone: 'Europe/Tallinn', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  }

  function paevi(iso) {
    if (!iso) return '';
    return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
  }

  /** Laeb andmed serverist (kui internet on); vaade joonistatakse kohe seadmes olevaga. */
  function varskenda(joonista) {
    if (LAO.andmed.laetud) joonista();
    if (navigator.onLine) LAO.laeAndmed().then(joonista).catch(function (err) {
      if (!LAO.andmed.laetud) sisu.innerHTML = '<section class="kaart"><p class="vormi-viga">' + esc(err.message) + '</p></section>';
    });
  }

  // -------------------------------------------------------------------------
  // LADU
  // -------------------------------------------------------------------------

  var laoFilter = { otsing: '', tyyp: '', kategooria: '', riiul: '', madal: false };

  function vaadeLadu() {
    sisu.innerHTML =
      '<section class="kaart">' +
      '  <div class="pealkirjarida"><h1>Laoseis</h1><button id="laoCsv" class="nupp" type="button">⬇ CSV (Excel)</button></div>' +
      '  <div class="tooriba">' +
      '    <input id="lOtsing" type="search" placeholder="Otsi nimetuse, koodi või kategooria järgi" value="' + esc(laoFilter.otsing) + '">' +
      LAO.filtriKast(
        '    <select id="lTyyp"><option value="">Kõik tüübid</option><option value="VARUOSA">Varuosad</option><option value="TÖÖRIIST">Tööriistad</option></select>' +
        '    <select id="lKategooria"></select><select id="lRiiul"></select>' +
        '    <label class="linnuke"><input id="lMadal" type="checkbox"> Alla miinimumi</label>') +
      '  </div>' +
      '  <p id="laoArv" class="vaike"></p>' +
      '  <div id="laoTabel"><p>Laadin…</p></div>' +
      '</section>';
    $('#lTyyp').value = laoFilter.tyyp;
    $('#lMadal').checked = laoFilter.madal;
    $('#lOtsing').addEventListener('input', function (e) { laoFilter.otsing = e.target.value; joonistaLadu(); });
    [['#lTyyp', 'tyyp'], ['#lKategooria', 'kategooria'], ['#lRiiul', 'riiul']].forEach(function (p) {
      $(p[0]).addEventListener('change', function (e) { laoFilter[p[1]] = e.target.value; joonistaLadu(); });
    });
    $('#lMadal').addEventListener('change', function (e) { laoFilter.madal = e.target.checked; joonistaLadu(); });
    $('#laoCsv').addEventListener('click', function () {
      ekspordi('saldod', [['Koodid', 'Nimetus', 'Tüüp', 'Kategooria', 'Riiul', 'Saldo', 'Olek', 'Kellel / kus', 'Ühik', 'Miinimumkogus', 'Alla miinimumi']]
        .concat(laoList().map(function (t) {
          var r = LAO.riiul(t.riiul_id);
          return [t.koodid.map(function (k) { return k.kood; }).join(', '), t.nimetus, LAO.tyypNimi(t.tyyp), t.kategooria,
            r ? r.kood : '', t.tyyp === 'VARUOSA' ? t.saldo : '', t.olek || '', t.kellele || '', t.yhik,
            t.miinimumkogus === null ? '' : t.miinimumkogus, LAO.allMiinimumi(t) ? 'jah' : ''];
        })));
    });
    varskenda(joonistaLadu);
    if (!LAO.onPuude()) $('#lOtsing').focus();
  }

  function laoList() {
    var otsing = laoFilter.otsing.trim().toLowerCase();
    return LAO.andmed.tooted.filter(function (t) {
      if (t.arhiveeritud) return false;
      if (laoFilter.tyyp && t.tyyp !== laoFilter.tyyp) return false;
      if (laoFilter.kategooria && t.kategooria !== laoFilter.kategooria) return false;
      if (laoFilter.riiul && t.riiul_id !== laoFilter.riiul) return false;
      if (laoFilter.madal && !LAO.allMiinimumi(t)) return false;
      if (!otsing) return true;
      return (t.nimetus + ' ' + t.kategooria + ' ' + t.koodid.map(function (k) { return k.kood; }).join(' ')).toLowerCase().indexOf(otsing) >= 0;
    }).sort(function (a, b) { return a.nimetus.localeCompare(b.nimetus, 'et'); });
  }

  function joonistaLadu() {
    if (!$('#laoTabel')) return;
    $('#lKategooria').innerHTML = '<option value="">Kõik kategooriad</option>' + LAO.unikaalsed(LAO.andmed.tooted, 'kategooria').map(function (k) {
      return '<option' + (k === laoFilter.kategooria ? ' selected' : '') + '>' + esc(k) + '</option>';
    }).join('');
    $('#lRiiul').innerHTML = LAO.riiuliValikud(laoFilter.riiul).replace('– pole määratud –', 'Kõik riiulid');
    var list = laoList();
    var admin = LAO.onAdmin();
    var madal = list.filter(LAO.allMiinimumi).length;
    $('#laoArv').textContent = list.length + ' toodet' + (madal ? ' · ' + madal + ' alla miinimumi' : '');
    LAO.uuendaFiltriKast();
    $('#laoTabel').innerHTML = list.length ? '<table class="tabel tabel-kompakt"><thead><tr><th>Kood(id)</th><th>Nimetus</th><th>Tüüp</th><th>Kategooria</th>' +
      '<th>Riiul</th><th>Saldo / olek</th><th>Miinimum</th></tr></thead><tbody>' + list.map(function (t) {
        var r = LAO.riiul(t.riiul_id);
        // Adminil avab rida tootekaardi (andmete, koodide ja saldo muutmine),
        // laotöötajal sama kaardi nagu skannimine (VÄLJA/SISSE või tööriista andmine/tagastus)
        var klass = (LAO.allMiinimumi(t) ? 'rida-madal' : '') + (!t.ootel && (admin || t.koodid.length) ? ' rida-klikitav' : '');
        return '<tr class="' + klass + '" data-id="' + esc(t.id) + '">' +
          '<td data-silt="Kood" class="k-alam"><code>' + esc(t.koodid.map(function (k) { return k.kood; }).join(', ') || (t.ootel ? '(saatmata)' : '')) + '</code></td>' +
          '<td data-silt="Nimetus" class="k-nimi"><b>' + esc(t.nimetus) + '</b></td>' +
          '<td data-silt="Tüüp" class="k-peida">' + esc(LAO.tyypNimi(t.tyyp)) + '</td>' +
          '<td data-silt="Kategooria" class="k-alam">' + esc(t.kategooria) + '</td>' +
          '<td data-silt="Riiul" class="k-alam">' + esc(r ? r.kood : '') + '</td>' +
          '<td data-silt="Saldo" class="k-seis">' + LAO.seisHtml(t) + '</td>' +
          '<td data-silt="Miinimum" class="k-alam" data-eesliide="min ">' + esc(t.miinimumkogus === null ? '' : LAO.arvTekst(t.miinimumkogus) + ' ' + t.yhik) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="vaike">Midagi ei leitud.</p>';
    Array.prototype.forEach.call(document.querySelectorAll('#laoTabel tr.rida-klikitav'), function (tr) {
      tr.addEventListener('click', function () {
        if (admin) { location.hash = '#/toode/' + encodeURIComponent(tr.dataset.id); return; }
        var t = LAO.toode(tr.dataset.id);
        if (t && t.koodid.length) location.hash = '#/skanni/' + encodeURIComponent(t.koodid[0].kood);
      });
    });
  }

  // -------------------------------------------------------------------------
  // VÄLJAS OLEVAD TÖÖRIISTAD
  // -------------------------------------------------------------------------

  var valjasKoik = false; // ka REMONDIS / KADUNUD

  function vaadeValjas() {
    sisu.innerHTML =
      '<section class="kaart">' +
      '  <div class="pealkirjarida"><h1>Väljas olevad tööriistad</h1><button id="valjasCsv" class="nupp" type="button">⬇ CSV (Excel)</button></div>' +
      '  <div class="tooriba"><input id="vOtsing" type="search" placeholder="Otsi tööriista või inimese/objekti järgi">' +
      '  <label class="linnuke"><input id="vKoik" type="checkbox"' + (valjasKoik ? ' checked' : '') + '> Näita ka remondis ja kadunud</label></div>' +
      '  <p id="valjasArv" class="vaike"></p>' +
      '  <div id="valjasTabel"><p>Laadin…</p></div>' +
      '</section>';
    $('#vOtsing').addEventListener('input', joonistaValjas);
    $('#vKoik').addEventListener('change', function (e) { valjasKoik = e.target.checked; joonistaValjas(); });
    $('#valjasCsv').addEventListener('click', function () {
      ekspordi('valjas-olevad-tooriistad', [['Tööriist', 'Kood', 'Olek', 'Kellel / kus', 'Alates', 'Päevi väljas']]
        .concat(valjasList().map(function (t) {
          return [t.nimetus, t.koodid.map(function (k) { return k.kood; }).join(', '), t.olek, t.kellele, aegCsv(t.alates), paevi(t.alates)];
        })));
    });
    varskenda(joonistaValjas);
  }

  function valjasList() {
    var otsing = ($('#vOtsing') ? $('#vOtsing').value : '').trim().toLowerCase();
    return LAO.andmed.tooted.filter(function (t) {
      if (t.tyyp !== 'TÖÖRIIST' || t.arhiveeritud) return false;
      if (t.olek !== 'VÄLJA ANTUD' && !(valjasKoik && (t.olek === 'REMONDIS' || t.olek === 'KADUNUD'))) return false;
      return !otsing || (t.nimetus + ' ' + (t.kellele || '') + ' ' + t.koodid.map(function (k) { return k.kood; }).join(' ')).toLowerCase().indexOf(otsing) >= 0;
    }).sort(function (a, b) { return String(a.alates).localeCompare(String(b.alates)); }); // kõige kauem väljas eespool
  }

  function joonistaValjas() {
    if (!$('#valjasTabel')) return;
    var list = valjasList();
    $('#valjasArv').textContent = list.length + ' tööriista';
    $('#valjasTabel').innerHTML = list.length ? '<table class="tabel tabel-kompakt"><thead><tr><th>Tööriist</th><th>Kood</th><th>Olek</th>' +
      '<th>Kellel / kus</th><th>Alates</th><th>Päevi</th><th></th></tr></thead><tbody>' + list.map(function (t) {
        var p = paevi(t.alates);
        return '<tr' + (p >= 30 ? ' class="rida-madal"' : '') + '>' +
          '<td data-silt="Tööriist" class="k-nimi"><b>' + esc(t.nimetus) + '</b></td>' +
          '<td data-silt="Kood" class="k-alam"><code>' + esc(t.koodid.map(function (k) { return k.kood; }).join(', ')) + '</code></td>' +
          '<td data-silt="Olek" class="' + (t.olek === 'VÄLJA ANTUD' ? 'k-peida' : 'k-alam') + '">' + LAO.seisHtml({ tyyp: 'TÖÖRIIST', olek: t.olek }) + '</td>' +
          '<td data-silt="Kellel / kus" class="k-seis"><b>' + esc(t.kellele) + '</b></td>' +
          '<td data-silt="Alates" class="k-alam" data-eesliide="alates ">' + esc(LAO.aeg(t.alates)) + '</td>' +
          '<td data-silt="Päevi" class="k-alam"><b>' + esc(p) + '</b><span class="k-ainult-telefon"> päeva</span></td>' +
          '<td class="tegevused k-tegevus">' + (t.olek === 'VÄLJA ANTUD'
            ? '<button type="button" class="nupp tagasta-nupp" data-id="' + esc(t.id) + '">Tagasta</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="kaart-teade info">Kõik tööriistad on laos.</p>';
    Array.prototype.forEach.call(document.querySelectorAll('#valjasTabel .tagasta-nupp'), function (b) {
      b.addEventListener('click', function () { tagasta(b); });
    });
  }

  /**
   * Tagastus ilma skannimata: 1. vajutus → „Kinnita tagastus”, 2. vajutus salvestab.
   * Komplekti osad, mis on sama inimese käes, tagastatakse koos põhitööriistaga.
   */
  function tagasta(b) {
    var t = LAO.toode(b.dataset.id);
    if (!t) return;
    if (!b.classList.contains('kinnita')) {
      b.classList.add('kinnita', 'nupp-sisse');
      b.textContent = 'Kinnita tagastus';
      setTimeout(function () {
        if (!b.isConnected || b.disabled) return;
        b.classList.remove('kinnita', 'nupp-sisse');
        b.textContent = 'Tagasta';
      }, 5000);
      return;
    }
    b.disabled = true;
    var aeg = new Date().toISOString();
    var osad = LAO.komplektiOsad(t).filter(function (o) { return o.olek === 'VÄLJA ANTUD' && o.kellele === t.kellele; });
    LAO.salvestaLiikumised([t].concat(osad).map(function (x) {
      return { id: LAO.uusId(), toote_id: x.id, tyyp: 'TAGASTATUD', markus: '', skannimise_aeg: aeg };
    })).then(function (tul) {
      if (!tul[0].ok) throw new Error(tul[0].viga || 'Salvestamine ebaõnnestus.');
      LAO.piiks('ok');
      teade('TAGASTATUD: ' + t.nimetus + (osad.length ? ' + ' + osad.length + ' osa' : '') + ' on laos.');
      joonistaValjas();
    }).catch(function (err) { b.disabled = false; teade(err.message, 'viga'); });
  }

  // -------------------------------------------------------------------------
  // AJALUGU
  // -------------------------------------------------------------------------

  var TYYBID = ['SISSE', 'VÄLJA', 'KORRIGEERIMINE', 'VÄLJA_ANTUD', 'TAGASTATUD', 'OLEKU_MUUTUS', 'ÜMBERPAIGUTUS', 'TÜHISTUS'];
  var TYYP_NIMI = { 'VÄLJA_ANTUD': 'VÄLJA ANTUD', 'OLEKU_MUUTUS': 'OLEKU MUUTUS', 'KORRIGEERIMINE': 'INVENTUUR' };
  var ajaluguFilter = { alates: '', kuni: '', toote_id: '', tyyp: '', kasutaja_id: '' };
  var kasutajad = [];

  function vaadeAjalugu(param) {
    if (param) ajaluguFilter.toote_id = param; // #/ajalugu/<toote_id> (nt tootekaardilt)
    var tooted = LAO.andmed.tooted.slice().sort(function (a, b) { return a.nimetus.localeCompare(b.nimetus, 'et'); });
    sisu.innerHTML =
      '<section class="kaart">' +
      '  <div class="pealkirjarida"><h1>Ajalugu</h1><button id="ajCsv" class="nupp" type="button">⬇ CSV (Excel)</button></div>' +
      '  <form id="ajVorm" class="tooriba">' + LAO.filtriKast(
      '    <label class="vaike">Alates<input type="date" name="alates" value="' + esc(ajaluguFilter.alates) + '"></label>' +
      '    <label class="vaike">Kuni<input type="date" name="kuni" value="' + esc(ajaluguFilter.kuni) + '"></label>' +
      '    <select name="toote_id"><option value="">Kõik tooted</option>' + tooted.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (t.id === ajaluguFilter.toote_id ? ' selected' : '') + '>' + esc(t.nimetus) + '</option>';
      }).join('') + '</select>' +
      '    <select name="tyyp"><option value="">Kõik tüübid</option>' + TYYBID.map(function (t) {
        return '<option value="' + t + '"' + (t === ajaluguFilter.tyyp ? ' selected' : '') + '>' + esc(TYYP_NIMI[t] || t) + '</option>';
      }).join('') + '</select>' +
      '    <select name="kasutaja_id"><option value="">Kõik kasutajad</option></select>') +
      '  </form>' +
      '  <p id="ajArv" class="vaike"></p>' +
      '  <div id="ajTabel"><p>Laadin…</p></div>' +
      '</section>';
    var vorm = $('#ajVorm');
    joonistaKasutajad();
    LAO.uuendaFiltriKast();
    vorm.addEventListener('change', function () {
      ['alates', 'kuni', 'toote_id', 'tyyp', 'kasutaja_id'].forEach(function (n) { ajaluguFilter[n] = vorm[n].value; });
      laeAjalugu();
    });
    vorm.addEventListener('submit', function (e) { e.preventDefault(); });
    $('#ajCsv').addEventListener('click', function () {
      var b = $('#ajCsv');
      b.disabled = true;
      API.kutsu('liikumised.nimekiri', Object.assign({ max: 5000 }, ajaluguFilter)).then(function (d) {
        ekspordi('ajalugu', [['Aeg', 'Tüüp', 'Toode', 'Kogus', 'Ühik', 'Ühikuhind €', 'Summa €', 'Kellele / kuhu', 'Märkus', 'Kasutaja', 'Tühistatud', 'Konflikt', 'Konflikti põhjus', 'Serverisse jõudis']]
          .concat(d.read.map(function (r) {
            return [aegCsv(r.aeg), TYYP_NIMI[r.tyyp] || r.tyyp, r.nimetus, r.kogus === '' ? '' : Number(r.kogus), r.yhik,
              r.uhikuhind === null || r.uhikuhind === undefined ? '' : r.uhikuhind, r.summa === null || r.summa === undefined ? '' : r.summa, r.kellele_kuhu, r.markus,
              r.kasutaja, r.tyhistatud ? 'jah' : '', r.konflikt ? (r.lahendatud ? 'lahendatud' : 'jah') : '', r.pohjus, aegCsv(r.serveriAeg)];
          })));
        if (d.kokku > d.read.length) teade('Eksporditi ' + d.read.length + ' uusimat ' + d.kokku + '-st. Kitsenda kuupäevi.', 'viga');
      }).catch(function (err) { teade(err.message, 'viga'); }).then(function () { b.disabled = false; });
    });
    laeAjalugu();
  }

  function joonistaKasutajad() {
    var sel = document.querySelector('#ajVorm [name=kasutaja_id]');
    if (!sel || !kasutajad.length) return;
    sel.innerHTML = '<option value="">Kõik kasutajad</option>' + kasutajad.map(function (k) {
      return '<option value="' + esc(k.id) + '"' + (k.id === ajaluguFilter.kasutaja_id ? ' selected' : '') + '>' + esc(k.nimi) + '</option>';
    }).join('');
  }

  function laeAjalugu() {
    $('#ajTabel').innerHTML = '<p>Laadin…</p>';
    API.kutsu('liikumised.nimekiri', Object.assign({ max: 500 }, ajaluguFilter)).then(function (d) {
      if (!$('#ajTabel')) return;
      kasutajad = d.kasutajad;
      joonistaKasutajad();
      $('#ajArv').textContent = d.kokku + ' liikumist' + (d.kokku > d.read.length ? ' (näidatakse ' + d.read.length + ' uusimat, CSV-s kuni 5000)' : '');
      $('#ajTabel').innerHTML = d.read.length ? '<table class="tabel tabel-kompakt ajalugu"><thead><tr><th>Aeg</th><th>Tüüp</th><th>Toode</th><th>Kogus</th>' +
        '<th>Kellele / kuhu</th><th>Märkus</th><th>Kasutaja</th></tr></thead><tbody>' + d.read.map(function (r) {
          var klass = r.tyhistatud ? 'rida-tyhistatud' : (r.konflikt && !r.lahendatud) ? 'rida-madal' : '';
          var silt = r.tyhistatud ? ' <span class="silt">tühistatud</span>' : '';
          if (r.konflikt) silt += ' <span class="silt ' + (r.lahendatud ? '' : 'silt-hoiatus') + '" title="' + esc(r.pohjus) + '">' + (r.lahendatud ? 'konflikt lahendatud' : 'konflikt') + '</span>';
          if (!r.arvesse) silt += ' <span class="silt silt-viga">ei lähe arvesse</span>';
          var kogus = ['SISSE', 'VÄLJA', 'KORRIGEERIMINE'].indexOf(r.tyyp) >= 0 ? LAO.arvTekst(r.kogus) + ' ' + r.yhik : '';
          if (kogus && r.summa !== null && r.summa !== undefined) kogus += ' · ' + LAO.rahaTekst(r.summa);
          return '<tr class="' + klass + '">' +
            '<td data-silt="Aeg" class="k-alam">' + esc(LAO.aeg(r.aeg)) + '</td>' +
            '<td data-silt="Tüüp" class="k-ees"><b class="aj-tyyp aj-' + esc(String(r.tyyp).toLowerCase()) + '">' + esc(TYYP_NIMI[r.tyyp] || r.tyyp) + '</b>' + silt + '</td>' +
            '<td data-silt="Toode" class="k-nimi">' + esc(r.nimetus) + '</td>' +
            '<td data-silt="Kogus" class="k-seis">' + esc(kogus) + '</td>' +
            '<td data-silt="Kellele / kuhu" class="k-alam" data-eesliide="→ ">' + esc(r.kellele_kuhu) + '</td>' +
            '<td data-silt="Märkus" class="k-alam k-lai">' + esc(r.markus) + (r.konflikt ? '<div class="vaike tekst-hoiatus">' + esc(r.pohjus) + '</div>' : '') + '</td>' +
            '<td data-silt="Kasutaja" class="k-alam">' + esc(r.kasutaja) + '</td></tr>';
        }).join('') + '</tbody></table>' : '<p class="vaike">Liikumisi ei leitud.</p>';
    }).catch(function (err) {
      if ($('#ajTabel')) $('#ajTabel').innerHTML = '<p class="vormi-viga">' + esc(err.message) + '</p>';
    });
  }

  // -------------------------------------------------------------------------
  // MASINATE KULUD (admin)
  // -------------------------------------------------------------------------

  function kpv(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** Kiirvalikud: see kuu, eelmine kuu, see aasta, kõik. */
  function periood(nimi) {
    var n = new Date();
    if (nimi === 'kuu') return { alates: kpv(new Date(n.getFullYear(), n.getMonth(), 1)), kuni: kpv(n) };
    if (nimi === 'eelmine') return { alates: kpv(new Date(n.getFullYear(), n.getMonth() - 1, 1)), kuni: kpv(new Date(n.getFullYear(), n.getMonth(), 0)) };
    if (nimi === 'aasta') return { alates: kpv(new Date(n.getFullYear(), 0, 1)), kuni: kpv(n) };
    return { alates: '', kuni: '' };
  }

  var kuluFilter = periood('kuu');
  var kuluAvatud = null; // masin, mille read on lahti
  var kuluAndmed = null;

  function masinaNimi(m) { return m || 'Masinata (üldkulu)'; }

  function vaadeKulud() {
    sisu.innerHTML =
      '<section class="kaart">' +
      '  <div class="pealkirjarida"><h1>Masinate kulud</h1><button id="kuluCsv" class="nupp" type="button">⬇ CSV (Excel)</button></div>' +
      '  <p class="vaike">Laost VÄLJA antud varuosad masinate kaupa: kogus × toote keskmine ühikuhind väljastamise hetkel (€ km-ta). ' +
      'Hind tuleb SISSE skannimisel sisestatud hinnast.</p>' +
      '  <form id="kuluVorm" class="tooriba">' +
      '    <label class="vaike">Alates<input type="date" name="alates" value="' + esc(kuluFilter.alates) + '"></label>' +
      '    <label class="vaike">Kuni<input type="date" name="kuni" value="' + esc(kuluFilter.kuni) + '"></label>' +
      '    <div class="nupurida nupurida-vasak">' +
      '      <button type="button" class="nupp nupp-vaike" data-periood="kuu">See kuu</button>' +
      '      <button type="button" class="nupp nupp-vaike" data-periood="eelmine">Eelmine kuu</button>' +
      '      <button type="button" class="nupp nupp-vaike" data-periood="aasta">See aasta</button>' +
      '      <button type="button" class="nupp nupp-vaike" data-periood="koik">Kõik</button></div>' +
      '  </form>' +
      '  <p id="kuluKokku" class="suur-seis"></p>' +
      '  <div id="kuluTabel"><p>Laadin…</p></div>' +
      '</section>';
    var vorm = $('#kuluVorm');
    vorm.addEventListener('change', function () { kuluFilter = { alates: vorm.alates.value, kuni: vorm.kuni.value }; laeKulud(); });
    vorm.addEventListener('submit', function (e) { e.preventDefault(); });
    Array.prototype.forEach.call(vorm.querySelectorAll('[data-periood]'), function (b) {
      b.addEventListener('click', function () {
        kuluFilter = periood(b.dataset.periood);
        vorm.alates.value = kuluFilter.alates;
        vorm.kuni.value = kuluFilter.kuni;
        laeKulud();
      });
    });
    $('#kuluCsv').addEventListener('click', function () {
      if (!kuluAndmed) return;
      ekspordi('masinate-kulud', [['Aeg', 'Masin', 'Toode', 'Kogus', 'Ühik', 'Ühikuhind €', 'Summa €', 'Märkus']]
        .concat(kuluAndmed.read.map(function (r) {
          return [aegCsv(r.aeg), masinaNimi(r.masin), r.nimetus, r.kogus === '' ? '' : Number(r.kogus), r.yhik,
            r.uhikuhind === null ? '' : r.uhikuhind, r.summa === null ? '' : r.summa, r.markus];
        })));
    });
    laeKulud();
  }

  function laeKulud() {
    $('#kuluTabel').innerHTML = '<p>Laadin…</p>';
    API.kutsu('kulud.masinad', kuluFilter).then(function (d) {
      if (!$('#kuluTabel')) return;
      kuluAndmed = d;
      joonistaKulud();
    }).catch(function (err) {
      if ($('#kuluTabel')) $('#kuluTabel').innerHTML = '<p class="vormi-viga">' + esc(err.message) + '</p>';
    });
  }

  function joonistaKulud() {
    var d = kuluAndmed;
    $('#kuluKokku').innerHTML = 'Kokku: <b>' + esc(LAO.rahaTekst(d.summa) || '0,00 €') + '</b>' +
      (d.hinnata ? ' <span class="vaike tekst-hoiatus">· ' + d.hinnata + ' väljastust ilma hinnata (pole summas)</span>' : '');
    if (!d.masinad.length) { $('#kuluTabel').innerHTML = '<p class="vaike">Sel perioodil pole VÄLJA-liikumisi.</p>'; return; }
    $('#kuluTabel').innerHTML = '<table class="tabel"><thead><tr><th>Masin</th><th>Väljastusi</th><th>Summa</th></tr></thead><tbody>' +
      d.masinad.map(function (m) {
        var lahti = kuluAvatud === m.masin;
        var read = lahti ? d.read.filter(function (r) { return r.masin === m.masin; }) : [];
        return '<tr class="rida-klikitav" data-masin="' + esc(m.masin) + '">' +
          '<td data-silt="Masin"><b>' + (lahti ? '▾ ' : '▸ ') + esc(masinaNimi(m.masin)) + '</b></td>' +
          '<td data-silt="Väljastusi">' + m.ridu + (m.hinnata ? ' <span class="silt silt-hoiatus" title="Neil väljastustel polnud tootel hinda">' + m.hinnata + ' hinnata</span>' : '') + '</td>' +
          '<td data-silt="Summa"><b>' + esc(LAO.rahaTekst(m.summa) || '0,00 €') + '</b></td></tr>' +
          (lahti ? '<tr class="kulu-read"><td colspan="3"><table class="tabel"><tbody>' + read.map(function (r) {
            return '<tr><td data-silt="Aeg">' + esc(LAO.aeg(r.aeg)) + '</td>' +
              '<td data-silt="Toode">' + esc(r.nimetus) + (r.markus ? '<div class="vaike">' + esc(r.markus) + '</div>' : '') + '</td>' +
              '<td data-silt="Kogus">' + esc(LAO.arvTekst(r.kogus) + ' ' + r.yhik) + '</td>' +
              '<td data-silt="Hind">' + (r.uhikuhind === null ? '<span class="vaike">hind puudub</span>' : esc(LAO.rahaTekst(r.uhikuhind))) + '</td>' +
              '<td data-silt="Summa">' + esc(LAO.rahaTekst(r.summa)) + '</td></tr>';
          }).join('') + '</tbody></table></td></tr>' : '');
      }).join('') + '</tbody></table>';
    Array.prototype.forEach.call(document.querySelectorAll('#kuluTabel tr[data-masin]'), function (tr) {
      tr.addEventListener('click', function () {
        kuluAvatud = kuluAvatud === tr.dataset.masin ? null : tr.dataset.masin;
        joonistaKulud();
      });
    });
  }

  LAO.ekspordiCsv = ekspordi;
  LAO.vaated['kulud'] = { fn: vaadeKulud, admin: true };
  LAO.vaated['ladu'] = { fn: vaadeLadu };
  LAO.vaated['valjas'] = { fn: vaadeValjas };
  LAO.vaated['ajalugu'] = { fn: vaadeAjalugu };
})();
