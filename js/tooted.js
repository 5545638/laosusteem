/**
 * TOOTED – toodete nimekiri, lisamine ja tootekaart (ainult admin).
 *
 * Vaated:
 *   #/tooted        – nimekiri otsingu ja filtritega
 *   #/toode/<id>    – tootekaart: andmete muutmine, koodid, arhiveerimine
 * Toote lisamise aken (LAO.avaLisaToode) on kasutusel ka etapis 3 tundmatu
 * koodi kiirlisamisel.
 */
(function () {
  'use strict';

  var esc = LAO.esc, $ = LAO.$, teade = LAO.teade;
  var sisu = document.getElementById('sisu');

  // Filtrid jäävad meelde, kui vahepeal tootekaarti vaatad
  var filter = { otsing: '', tyyp: '', kategooria: '', riiul: '', arhiiv: false, madal: false, nimeta: false };

  // -------------------------------------------------------------------------
  // TOODETE NIMEKIRI
  // -------------------------------------------------------------------------

  function vaadeTooted(param) {
    if (param === 'nimeta') filter.nimeta = true; // avalehe teatest „N toodet ilma nimeta”
    sisu.innerHTML =
      '<section class="kaart">' +
      '  <div class="pealkirjarida"><h1>Tooted</h1>' +
      '    <div class="nupurida">' +
      '      <a class="nupp" href="#/import">Impordi CSV</a>' +
      '      <button id="lisaToode" class="nupp nupp-pohi" type="button">+ Lisa toode</button></div></div>' +
      '  <div class="tooriba">' +
      '    <input id="fOtsing" type="search" placeholder="Otsi nimetuse, koodi või kategooria järgi" value="' + esc(filter.otsing) + '">' +
      LAO.filtriKast(
        '    <select id="fTyyp"><option value="">Kõik tüübid</option><option value="VARUOSA">Varuosad</option><option value="TÖÖRIIST">Tööriistad</option></select>' +
        '    <select id="fKategooria"></select>' +
        '    <select id="fRiiul"></select>' +
        '    <label class="linnuke"><input id="fMadal" type="checkbox"> Alla miinimumi</label>' +
        '    <label class="linnuke"><input id="fNimeta" type="checkbox"> Nimi lisamata</label>' +
        '    <label class="linnuke"><input id="fArhiiv" type="checkbox"> Näita arhiveerituid</label>') +
      '  </div>' +
      '  <p id="tooteArv" class="vaike"></p>' +
      '  <div id="tooteTabel"><p>Laadin…</p></div>' +
      '</section>';

    $('#lisaToode').addEventListener('click', function () { avaLisaToode({}, function () { joonistaTabel(); }); });
    $('#fTyyp').value = filter.tyyp;
    $('#fMadal').checked = filter.madal;
    $('#fNimeta').checked = filter.nimeta;
    $('#fArhiiv').checked = filter.arhiiv;

    var taimer;
    $('#fOtsing').addEventListener('input', function (e) {
      clearTimeout(taimer);
      taimer = setTimeout(function () { filter.otsing = e.target.value; joonistaTabel(); }, 150);
    });
    [['#fTyyp', 'tyyp'], ['#fKategooria', 'kategooria'], ['#fRiiul', 'riiul']].forEach(function (p) {
      $(p[0]).addEventListener('change', function (e) { filter[p[1]] = e.target.value; joonistaTabel(); });
    });
    $('#fMadal').addEventListener('change', function (e) { filter.madal = e.target.checked; joonistaTabel(); });
    $('#fNimeta').addEventListener('change', function (e) { filter.nimeta = e.target.checked; joonistaTabel(); });
    $('#fArhiiv').addEventListener('change', function (e) { filter.arhiiv = e.target.checked; joonistaTabel(); });

    // Näita kohe seadmes olevaid andmeid, siis uuenda serverist
    if (LAO.andmed.laetud) joonistaTabel();
    LAO.laeAndmed().then(joonistaTabel).catch(function (err) {
      if (!LAO.andmed.laetud) $('#tooteTabel').innerHTML = '<p class="vormi-viga">' + esc(err.message) + '</p>';
      else teade(err.message, 'viga');
    });
    $('#fOtsing').focus();
  }

  /** Täidab filtrite valikud ja joonistab tabeli vastavalt filtritele. */
  function joonistaTabel() {
    if (!$('#tooteTabel')) return; // kasutaja liikus vahepeal mujale
    var d = LAO.andmed;

    $('#fKategooria').innerHTML = '<option value="">Kõik kategooriad</option>' +
      LAO.unikaalsed(d.tooted, 'kategooria').map(function (k) {
        return '<option' + (k === filter.kategooria ? ' selected' : '') + '>' + esc(k) + '</option>';
      }).join('');
    $('#fRiiul').innerHTML = LAO.riiuliValikud(filter.riiul).replace('– pole määratud –', 'Kõik riiulid');
    LAO.uuendaFiltriKast();

    var otsing = filter.otsing.trim().toLowerCase();
    var list = d.tooted.filter(function (t) {
      if (t.arhiveeritud && !filter.arhiiv) return false;
      if (filter.tyyp && t.tyyp !== filter.tyyp) return false;
      if (filter.kategooria && t.kategooria !== filter.kategooria) return false;
      if (filter.riiul && t.riiul_id !== filter.riiul) return false;
      if (filter.madal && !LAO.allMiinimumi(t)) return false;
      if (filter.nimeta && !LAO.onNimeta(t)) return false;
      if (otsing) {
        var pohi = LAO.komplektiPohi(t); // osa leiab ka põhitööriista nime järgi („akutrell” → trell ja tema akud)
        var tekst = (t.nimetus + ' ' + t.kategooria + ' ' + t.koodid.map(function (k) { return k.kood; }).join(' ') +
          (pohi ? ' ' + pohi.nimetus : '')).toLowerCase();
        if (tekst.indexOf(otsing) < 0) return false;
      }
      return true;
    }).sort(function (a, b) { return a.nimetus.localeCompare(b.nimetus, 'et', { numeric: true }); });

    $('#tooteArv').textContent = list.length + ' toodet' + (list.length !== d.tooted.length ? ' (kokku ' + d.tooted.length + ')' : '');
    if (!list.length) {
      $('#tooteTabel').innerHTML = '<p class="vaike">' + (d.tooted.length ? 'Filtritele vastavaid tooteid pole.' : 'Tooteid pole veel lisatud.') + '</p>';
      return;
    }
    // Suure nimekirja korral näitame esimesed 500 (otsing kitsendab)
    var naita = list.slice(0, 500);
    $('#tooteTabel').innerHTML =
      '<table class="tabel tabel-kompakt"><thead><tr><th>Kood</th><th>Nimetus</th><th>Tüüp</th><th>Kategooria</th>' +
      '<th>Riiul</th><th>Saldo / olek</th><th>Min</th></tr></thead><tbody>' +
      naita.map(function (t) {
        var r = LAO.riiul(t.riiul_id);
        var klass = 'rida-klikitav' + (LAO.allMiinimumi(t) ? ' rida-madal' : '') + (t.arhiveeritud ? ' rida-arhiiv' : '');
        return '<tr class="' + klass + '" data-id="' + esc(t.id) + '">' +
          '<td data-silt="Kood" class="k-alam"><code>' + esc(t.koodid[0] ? t.koodid[0].kood : '') + '</code>' +
          (t.koodid.length > 1 ? ' <span class="vaike">+' + (t.koodid.length - 1) + '</span>' : '') + '</td>' +
          '<td data-silt="Nimetus" class="k-nimi"><b>' + esc(t.nimetus) + '</b>' + (t.arhiveeritud ? ' <span class="silt">arhiveeritud</span>' : '') + komplektiMarge(t) + '</td>' +
          '<td data-silt="Tüüp" class="k-peida">' + esc(LAO.tyypNimi(t.tyyp)) + '</td>' +
          '<td data-silt="Kategooria" class="k-alam">' + esc(t.kategooria) + '</td>' +
          '<td data-silt="Riiul" class="k-alam">' + esc(r ? r.kood : '') + '</td>' +
          '<td data-silt="Saldo / olek" class="k-seis">' + LAO.seisHtml(t) + '</td>' +
          '<td data-silt="Min" class="k-alam" data-eesliide="min ">' + esc(LAO.arvTekst(t.miinimumkogus)) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      (list.length > naita.length ? '<p class="vaike">Näidatakse esimesed 500. Kitsenda otsingut.</p>' : '');

    Array.prototype.forEach.call(document.querySelectorAll('#tooteTabel tr[data-id]'), function (tr) {
      tr.addEventListener('click', function () { location.hash = '#/toode/' + encodeURIComponent(tr.dataset.id); });
    });
  }

  /** Nimekirjas nime all: „kuulub: Akutrell” (osa) või „komplekt: 2 osa” (põhitööriist). */
  function komplektiMarge(t) {
    var pohi = LAO.komplektiPohi(t);
    if (pohi) return '<div class="vaike">↳ kuulub: ' + esc(pohi.nimetus) + '</div>';
    var osi = LAO.komplektiOsad(t).length;
    return osi ? '<div class="vaike">komplekt: ' + osi + ' osa' + '</div>' : '';
  }

  // -------------------------------------------------------------------------
  // TOOTE LISAMINE (kasutatakse ka kiirlisamisel)
  // -------------------------------------------------------------------------

  /**
   * Avab toote lisamise akna.
   * eel: eeltäidetud väärtused, nt { kood: '4006381333931' }
   * kuiValmis(loodudTooted): kutsutakse pärast salvestamist (andmed on juba värskendatud).
   */
  /**
   * Toote lisamise aken. valikud.kohe (skannimisel): kui kood on olemas, salvestatakse toode
   * kohe seadmesse ja saadetakse serverisse taustal – serveri vastust ei oodata.
   * Tagastab akna (dialog), et kutsuja saaks selle vajadusel sulgeda.
   */
  function avaLisaToode(eel, kuiValmis, valikud) {
    eel = eel || {};
    var kohe = !!(valikud && valikud.kohe);
    var admin = LAO.onAdmin();
    var d = modaalHtml(eel, admin, kohe && !!eel.kood);
    var dialog = LAO.modaal(eel.komplekt_id ? 'Lisa komplekti uus osa' : 'Lisa toode', d, function (v) {
      var tyyp = v.tyyp.value;
      var data = {
        kood: LAO.puhastaKood(v.kood.value),
        lisaSisekood: v.lisaSisekood.checked,
        nimetus: v.nimetus.value.trim(),
        tyyp: tyyp,
        yhik: v.yhik.value,
        kategooria: v.kategooria.value,
        kirjeldus: v.kirjeldus.value.trim(),
        riiul_id: v.riiul_id.value,
        komplekt_id: tyyp === 'TÖÖRIIST' && eel.komplekt_id ? eel.komplekt_id : '', // uus osa otse komplekti
        miinimumkogus: tyyp === 'VARUOSA' ? v.miinimumkogus.value : '',
        algsaldo: admin && tyyp === 'VARUOSA' ? v.algsaldo.value : '',
        uhikuhind: tyyp === 'VARUOSA' ? LAO.loeHind(v.hind.value) : '',
        eksemplare: tyyp === 'TÖÖRIIST' && !v.kood.value.trim() ? v.eksemplare.value : 1
      };
      // Skannimisel võib nime jätta tühjaks – toode saab ajutise nime, päris nime lisab admin hiljem
      if (!data.nimetus && kohe && data.kood) data.nimetus = LAO.nimetaNimi(data.kood);
      if (!data.nimetus) { v.nimetus.focus(); return Promise.reject(new Error('Nimetus on kohustuslik.')); }
      if (data.uhikuhind !== data.uhikuhind) { v.hind.focus(); return Promise.reject(new Error('Hind peab olema arv, nt 12,50 (või jäta tühjaks).')); }
      // Skannimisel (kood olemas, üks eksemplar) ei oodata serverit – toode läheb järjekorda
      var seadmesse = !navigator.onLine || (kohe && data.kood && Number(data.eksemplare) <= 1);
      var paring = !seadmesse ? API.kutsu('tooted.lisa', data).catch(function (err) {
        if (err.kood !== 'VORK') throw err;
        return lisaVorguta(data); // ühendus katkes – salvesta seadmesse
      }) : lisaVorguta(data);
      return paring.then(function (loodud) {
        if (loodud[0].ootel) {
          teade(navigator.onLine ? 'Toode lisatud: ' + data.nimetus + ' (saadan serverisse…)'
            : 'Toode salvestati seadmesse. Sisekood tuleb serverist, kui internetiühendus taastub.');
          if (kuiValmis) kuiValmis(loodud);
          return;
        }
        var koodid = loodud.map(function (t) { return t.koodid.map(function (k) { return k.kood; }).join(', '); });
        teade(loodud.length > 1 ? 'Lisatud ' + loodud.length + ' eksemplari: ' + koodid.join('; ') : 'Lisatud: ' + koodid[0]);
        return LAO.laeAndmed().catch(function () {}).then(function () {
          if (kuiValmis) kuiValmis(loodud);
          // Arvutis (admin): paku kohe sildi printimist
          if (admin && !LAO.onPuude() && loodud.length === 1 && confirm('Prindi silt kohe?')) LAO.kiirprint({ toode: loodud[0].id });
        });
      });
    });

    var vorm = dialog.querySelector('form');
    // Tüübi järgi näita/peida välju
    function uuendaValju() {
      var tooriist = vorm.tyyp.value === 'TÖÖRIIST';
      var koodOlemas = !!vorm.kood.value.trim();
      dialog.querySelectorAll('.ainult-varuosa').forEach(function (el) { el.hidden = tooriist; });
      dialog.querySelector('.ainult-eksemplarid').hidden = !tooriist || koodOlemas;
      dialog.querySelector('.ainult-kood').hidden = !koodOlemas;
    }
    Array.prototype.forEach.call(vorm.querySelectorAll('[name=tyyp]'), function (r) { r.addEventListener('change', uuendaValju); });
    vorm.kood.addEventListener('input', uuendaValju);
    // USB-skanner saadab koodi järel Enteri – liigu siis nimetuse väljale, mitte ära salvesta
    vorm.kood.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); vorm.nimetus.focus(); }
    });
    uuendaValju();
    // Riiuli valimine sildi skannimisega (kaamera või USB-skanner)
    dialog.querySelector('.skanni-riiul').addEventListener('click', function () {
      LAO.skanniUksKood('Skanni riiuli silt').then(function (kood) {
        if (!kood) return;
        var leitud = LAO.leiaKoodiga(kood);
        if (leitud && leitud.riiul) { vorm.riiul_id.value = leitud.riiul.id; teade('Riiul ' + leitud.riiul.kood); }
        else teade('See pole riiuli kood: ' + kood, 'viga');
      });
    });
    // Tehase QR-koodist leitud mudel (nt M12-18FC) → nimetuse eeltäide; kursor algusesse („Laadija M12-18FC”)
    if (eel.mudel && !vorm.nimetus.value) vorm.nimetus.value = eel.mudel;
    (eel.kood ? vorm.nimetus : vorm.kood).focus();
    if (eel.mudel && eel.kood) try { vorm.nimetus.setSelectionRange(0, 0); } catch (e) { /* vana brauser */ }
    return dialog;
  }

  /** Ilma internetita lisamine: toode läheb järjekorda (js/jarjekord.js) ja saadetakse hiljem. */
  function lisaVorguta(data) {
    if (!data.nimetus) return Promise.reject(new Error('Nimetus on kohustuslik.'));
    if (Number(data.eksemplare) > 1) return Promise.reject(new Error('Ilma internetita saab lisada ühe eksemplari korraga.'));
    if (data.kood && LAO.leiaKoodiga(data.kood)) return Promise.reject(new Error('Kood ' + data.kood + ' on juba kasutusel.'));
    delete data.eksemplare;
    return LAO.jarjekord.lisaToode(data);
  }

  function modaalHtml(eel, admin, nimiValikuline) {
    var tyyp = eel.tyyp || 'VARUOSA';
    var kood =
      '<label>Kood <span class="vaike">(skanni või sisesta; tühjaks jättes luuakse sisekood)</span>' +
      '  <input name="kood" value="' + esc(eel.kood || '') + '" autocapitalize="characters"></label>' +
      '<label class="linnuke ainult-kood"><input type="checkbox" name="lisaSisekood"> Lisa ka meie sisekood (nt kui tootja kood on halvasti loetav)</label>';
    var nimi = nimiValikuline
      ? '<label>Nimetus <span class="vaike">(võid jätta tühjaks ja lisada hiljem)</span><input name="nimetus" value="' + esc(eel.nimetus || '') + '"></label>'
      : '<label>Nimetus *<input name="nimetus" required value="' + esc(eel.nimetus || '') + '"></label>';
    var tyybid =
      '<div class="valjarida"><span class="sildike">Tüüp</span><div class="segment">' +
      '  <label><input type="radio" name="tyyp" value="VARUOSA"' + (tyyp === 'VARUOSA' ? ' checked' : '') + '><span>Varuosa</span></label>' +
      '  <label><input type="radio" name="tyyp" value="TÖÖRIIST"' + (tyyp === 'TÖÖRIIST' ? ' checked' : '') + '><span>Tööriist</span></label>' +
      '</div></div>';
    var kirjeldus = '<label>Kirjeldus <span class="vaike">(valikuline – nt mõõdud, sobivus, kust tellida)</span>' +
      '<textarea name="kirjeldus" rows="2">' + esc(eel.kirjeldus || '') + '</textarea></label>';
    var riiul =
      '<label>Riiul<select name="riiul_id">' + LAO.riiuliValikud(eel.riiul_id || '') + '</select></label>' +
      '<button type="button" class="nupp nupp-vaike skanni-riiul">📷 Skanni riiuli silt</button>';
    var muud =
      '<label class="ainult-varuosa">Ühik<select name="yhik">' + LAO.YHIKUD.map(function (y) {
        return '<option' + (y === (eel.yhik || 'tk') ? ' selected' : '') + '>' + y + '</option>';
      }).join('') + '</select></label>' +
      '<label>Kategooria<input name="kategooria" list="kategooriad" value="' + esc(eel.kategooria || '') + '"></label>' +
      '<datalist id="kategooriad">' + LAO.unikaalsed(LAO.andmed.tooted, 'kategooria').map(function (k) {
        return '<option value="' + esc(k) + '">';
      }).join('') + '</datalist>' +
      '<label class="ainult-varuosa">Miinimumkogus <span class="vaike">(alla selle tõstetakse esile)</span>' +
      '  <input name="miinimumkogus" inputmode="decimal" value="' + esc(eel.miinimumkogus || '') + '"></label>' +
      (admin ? '<label class="ainult-varuosa">Algsaldo <span class="vaike">(praegu laos olev kogus)</span><input name="algsaldo" inputmode="decimal"></label>' : '') +
      '<label class="ainult-varuosa">Ühikuhind € km-ta <span class="vaike">(valikuline – väljastus läheb masina kuluks selle hinnaga)</span>' +
      '<input name="hind" inputmode="decimal" placeholder="nt 12,50"></label>' +
      '<label class="ainult-eksemplarid">Eksemplaride arv <span class="vaike">(iga eksemplar saab oma T-koodi)</span>' +
      '  <input name="eksemplare" type="number" min="1" max="100" value="1"></label>';
    // Skannimisel (kood olemas): lühivorm – nimi, tüüp ja Salvesta kohe näha, ülejäänu „Rohkem” all
    if (nimiValikuline) {
      // Riiul küsitakse pärast salvestamist eraldi sammuna (skanni riiuli silt) – vt js/skannimine.js
      return '<form autocomplete="off">' + nimi + tyybid + kirjeldus + LAO.MODAALI_NUPUD +
        '<details class="rohkem"><summary>Rohkem välju (kood ' + esc(eel.kood || '') + ', riiul, kategooria, ühik…)</summary>' +
        kood + riiul + muud + '</details></form>';
    }
    return '<form autocomplete="off">' + kood + nimi + tyybid + kirjeldus + riiul + muud + LAO.MODAALI_NUPUD + '</form>';
  }

  // -------------------------------------------------------------------------
  // TOOTEKAART
  // -------------------------------------------------------------------------

  function vaadeToode(id) {
    var t = LAO.toode(id);
    if (!t) {
      sisu.innerHTML = '<section class="kaart"><p>Laadin…</p></section>';
      LAO.laeAndmed().then(function () {
        if (LAO.toode(id)) vaadeToode(id);
        else sisu.innerHTML = '<section class="kaart"><p>Toodet ei leitud.</p><a href="#/tooted">← Tooted</a></section>';
      }).catch(function (err) { sisu.innerHTML = '<section class="kaart"><p class="vormi-viga">' + esc(err.message) + '</p></section>'; });
      return;
    }
    var varuosa = t.tyyp === 'VARUOSA';
    sisu.innerHTML =
      '<p><a href="#/tooted" id="tagasiNupp">← Tagasi</a></p>' +
      '<section class="kaart">' +
      '  <div class="pealkirjarida"><h1>' + esc(t.nimetus) + '</h1>' +
      '    <div>' + (t.arhiveeritud ? '<span class="silt silt-viga">Arhiveeritud</span> ' : '') +
      '      <span class="silt">' + esc(LAO.tyypNimi(t.tyyp)) + '</span></div></div>' +
      '  <p class="suur-seis">' + (varuosa ? 'Saldo: ' : 'Olek: ') + LAO.seisHtml(t) +
      (t.alates ? ' <span class="vaike">alates ' + esc(LAO.aeg(t.alates)) + '</span>' : '') + '</p>' +
      (varuosa ? '  <p class="vaike">Keskmine ühikuhind: <b>' + (t.hind === null || t.hind === undefined ? 'puudub' : esc(LAO.rahaTekst(t.hind)) + '/' + esc(t.yhik)) + '</b>' +
        (t.hind !== null && t.hind !== undefined && t.saldo > 0 ? ' · laos kokku ' + esc(LAO.rahaTekst(Math.round(t.hind * t.saldo * 100) / 100)) : '') + '</p>' : '') +
      // Kokkuvõte: kood ja riiul kohe näha, sagedased tegevused (silt, ajalugu) üleval
      '  <p class="toote-info">' + (t.koodid[0] ? '<code>' + esc(t.koodid[0].kood) + '</code>' + (t.koodid.length > 1 ? ' <span class="vaike">+' + (t.koodid.length - 1) + '</span>' : '') : '') +
      ' · Riiul <b>' + esc((LAO.riiul(t.riiul_id) || {}).kood || '–') + '</b></p>' +
      '  <div class="nupurida nupurida-vasak">' +
      '    <button class="nupp" id="prindiSilt"' + (t.ootel ? ' disabled title="Toode on veel serverisse saatmata"' : '') + '>🖨 Prindi silt</button>' +
      '    <a class="nupp" href="#/ajalugu/' + encodeURIComponent(t.id) + '">Ajalugu</a>' +
      '  </div>' +
      '</section>' +

      '<div class="kaksveergu">' +
      '<section class="kaart">' +
      '  <h2>Andmed</h2>' +
      '  <form id="tooteVorm">' +
      (LAO.onNimeta(t) // skannimisel ilma nimeta lisatud – väli tühjaks, et saaks kohe kirjutada
        ? '    <label>Nimetus * <span class="vaike">(praegu lisamata)</span><input name="nimetus" required placeholder="' + esc(t.nimetus) + '"></label>'
        : '    <label>Nimetus *<input name="nimetus" required value="' + esc(t.nimetus) + '"></label>') +
      (varuosa ? '<label>Ühik<select name="yhik">' + LAO.YHIKUD.map(function (y) {
        return '<option' + (y === t.yhik ? ' selected' : '') + '>' + y + '</option>';
      }).join('') + '</select></label>' : '') +
      '    <label>Kategooria<input name="kategooria" list="kategooriad2" value="' + esc(t.kategooria) + '"></label>' +
      '    <datalist id="kategooriad2">' + LAO.unikaalsed(LAO.andmed.tooted, 'kategooria').map(function (k) {
        return '<option value="' + esc(k) + '">';
      }).join('') + '</datalist>' +
      '    <label>Riiul<select name="riiul_id">' + LAO.riiuliValikud(t.riiul_id) + '</select></label>' +
      (varuosa ? '<label>Miinimumkogus<input name="miinimumkogus" inputmode="decimal" value="' + esc(LAO.arvTekst(t.miinimumkogus)) + '"></label>' : '') +
      (varuosa ? '<label>Keskmine ühikuhind € km-ta <span class="vaike">(uueneb hinnaga SISSE järel; väljastus läheb masina kuluks selle hinnaga)</span>' +
        '<input name="hind" inputmode="decimal" placeholder="hind puudub" value="' + esc(t.hind === null || t.hind === undefined ? '' : LAO.arvTekst(t.hind)) + '"></label>' : '') +
      '    <label>Kirjeldus<textarea name="kirjeldus" rows="3">' + esc(t.kirjeldus || '') + '</textarea></label>' +
      '    <div class="nupurida"><button type="submit" class="nupp nupp-pohi">Salvesta</button></div>' +
      '    <p class="vormi-viga" id="tooteViga"></p>' +
      '  </form>' +
      '</section>' +

      '<section class="kaart">' +
      '  <h2>Koodid</h2>' +
      '  <p class="vaike">Kõik koodid töötavad skannimisel. Tootja kood (EAN jm) ja meie sisekood võivad olla korraga.</p>' +
      '  <table class="tabel"><tbody>' + t.koodid.map(function (k) {
        return '<tr><td data-silt="Kood"><code>' + esc(k.kood) + '</code></td><td data-silt="Tüüp">' + esc(k.tyyp) + '</td>' +
          '<td class="tegevused">' + (t.koodid.length > 1
            ? '<button class="nupp nupp-vaike nupp-oht" data-eemalda="' + esc(k.kood) + '">Eemalda</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '  <form id="koodiVorm" class="koodivorm">' +
      '    <button type="button" id="koodSkanni" class="nupp nupp-pohi nupp-suur" style="margin-bottom:12px">📷 Skanni uus kood</button>' +
      '    <label>…või sisesta käsitsi<input name="kood" placeholder="Kood" autocapitalize="characters"></label>' +
      '    <label>Tüüp<select name="koodiTyyp"><option value="">Automaatne</option>' +
      LAO.KOODI_TYYBID.filter(function (x) { return x !== 'SISEKOOD'; }).map(function (x) { return '<option>' + x + '</option>'; }).join('') +
      '    </select></label>' +
      '    <div class="nupurida"><button type="button" id="genereeri" class="nupp">Genereeri sisekood</button>' +
      '      <button type="submit" class="nupp nupp-pohi">Lisa kood</button></div>' +
      '    <p class="vormi-viga" id="koodiViga"></p>' +
      '  </form>' +
      '</section>' +
      '</div>' +

      (varuosa ? '' : komplektiHtml(t)) +

      (varuosa
        ? '<details class="kaart kokkuvolditud">' +
          '  <summary><h2>Inventuur</h2></summary>' +
          '  <p class="vaike">Sisesta laos tegelikult olev kogus. Süsteem salvestab vahe KORRIGEERIMISENA.</p>' +
          '  <form id="inventuurVorm" class="koodivorm" autocomplete="off">' +
          '    <label>Tegelik kogus (' + esc(t.yhik) + ')<input name="tegelik" inputmode="decimal" required></label>' +
          '    <label>Märkus<input name="markus" placeholder="valikuline"></label>' +
          '    <div class="nupurida"><button type="submit" class="nupp nupp-pohi">Salvesta inventuur</button></div>' +
          '  </form>' +
          '</details>'
        : '') +
      '<section class="kaart">' +
      '  <div class="nupurida nupurida-vasak">' +
      (t.arhiveeritud
        ? '<button id="arhiiviNupp" class="nupp">Taasta arhiivist</button>'
        : '<button id="arhiiviNupp" class="nupp nupp-oht">Arhiveeri</button>') +
      '  </div>' +
      '  <p class="vaike">Arhiveeritud toode kaob nimekirjadest ja skannimisel antakse hoiatus. Ajalugu jääb alles.</p>' +
      '</section>';

    // Tagasi sinna, kust tuldi (LADU või TOOTED, koos filtritega)
    var eel = String(LAO.eelmineAadress || '').split('#')[1] || '';
    if (/^\/(ladu|tooted)/.test(eel)) $('#tagasiNupp').href = '#' + eel;

    // Andmete salvestamine
    var vorm = $('#tooteVorm');
    vorm.addEventListener('submit', function (e) {
      e.preventDefault();
      $('#tooteViga').textContent = '';
      LAO.hoivatud(vorm, true);
      var andmed = { id: t.id, nimetus: vorm.nimetus.value, kategooria: vorm.kategooria.value, riiul_id: vorm.riiul_id.value,
        kirjeldus: vorm.kirjeldus.value };
      if (varuosa) { andmed.yhik = vorm.yhik.value; andmed.miinimumkogus = vorm.miinimumkogus.value; }
      if (varuosa) {
        var hind = LAO.loeHind(vorm.hind.value);
        if (hind !== hind) { LAO.hoivatud(vorm, false); $('#tooteViga').textContent = 'Hind peab olema arv, nt 12,50 (või jäta tühjaks).'; return; }
        var vana = t.hind === null || t.hind === undefined ? '' : t.hind;
        if (hind !== vana) andmed.uhikuhind = hind; // ainult muutmisel (vanas tabelis veergu asjata ei looda)
      }
      API.kutsu('tooted.muuda', andmed).then(function () {
        teade('Salvestatud.');
        return varskenda(t.id);
      }).catch(function (err) {
        LAO.hoivatud(vorm, false);
        $('#tooteViga').textContent = err.message;
      });
    });

    // Koodid
    var kv = $('#koodiVorm');
    kv.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!LAO.puhastaKood(kv.kood.value)) { $('#koodiViga').textContent = 'Sisesta kood või vajuta „Genereeri sisekood”.'; return; }
      lisaKood(t.id, LAO.puhastaKood(kv.kood.value), kv.koodiTyyp.value);
    });
    $('#genereeri').addEventListener('click', function () { lisaKood(t.id, '', ''); });
    // Skannitud kood lisatakse kohe (tüüp tuvastatakse ise, kui pole käsitsi valitud)
    $('#koodSkanni').addEventListener('click', function () {
      LAO.skanniUksKood('Skanni toote kood').then(function (kood) {
        kood = LAO.puhastaKood(kood || '');
        if (kood) lisaKood(t.id, kood, kv.koodiTyyp.value);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-eemalda]'), function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Eemaldada kood ' + b.dataset.eemalda + '?\nSelle koodiga silte enam ei tunta ära.')) return;
        API.kutsu('koodid.eemalda', { kood: b.dataset.eemalda })
          .then(function () { teade('Kood eemaldatud.'); return varskenda(t.id); })
          .catch(function (err) { teade(err.message, 'viga'); });
      });
    });

    // Inventuur (KORRIGEERIMINE): server arvutab vahe praeguse saldoga
    var iv = $('#inventuurVorm');
    if (iv) iv.addEventListener('submit', function (e) {
      e.preventDefault();
      var tegelik = Number(iv.tegelik.value.replace(',', '.'));
      if (!isFinite(tegelik) || tegelik < 0) { teade('Sisesta kogus (0 või rohkem).', 'viga'); return; }
      LAO.hoivatud(iv, true);
      LAO.salvestaLiikumised([{
        id: LAO.uusId(), toote_id: t.id, tyyp: 'KORRIGEERIMINE', tegelikKogus: tegelik,
        markus: iv.markus.value, skannimise_aeg: new Date().toISOString()
      }]).then(function (tul) {
        if (!tul[0].ok) throw new Error(tul[0].viga);
        teade('Inventuur salvestatud. Saldo: ' + LAO.arvTekst(tegelik) + ' ' + t.yhik);
        vaadeToode(t.id); // saldo on seadmes kohe uuendatud; server saab liikumise taustal
      }).catch(function (err) { LAO.hoivatud(iv, false); teade(err.message, 'viga'); });
    });

    $('#prindiSilt').addEventListener('click', function () { LAO.kiirprint({ toode: t.id }); });
    if (!varuosa) seoKomplekt(t);

    // Arhiveerimine
    $('#arhiiviNupp').addEventListener('click', function () {
      if (!t.arhiveeritud && !confirm('Arhiveerida „' + t.nimetus + '”?')) return;
      API.kutsu('tooted.arhiveeri', { id: t.id, arhiveeritud: !t.arhiveeritud })
        .then(function () { teade(t.arhiveeritud ? 'Taastatud.' : 'Arhiveeritud.'); return varskenda(t.id); })
        .catch(function (err) { teade(err.message, 'viga'); });
    });
  }

  // -------------------------------------------------------------------------
  // TÖÖRIISTAKOMPLEKT (nt akutrell + akud): osa juures on põhitööriista id (komplekt_id)
  // -------------------------------------------------------------------------

  function komplektiHtml(t) {
    var pohi = LAO.komplektiPohi(t);
    if (t.komplekt_id) {
      return '<section class="kaart">' +
        '  <h2>Komplekt</h2>' +
        '  <p>Kuulub komplekti: ' + (pohi
          ? '<a href="#/toode/' + encodeURIComponent(pohi.id) + '"><b>' + esc(pohi.nimetus) + '</b></a> <code>' + esc(LAO.esimeneKood(pohi)) + '</code> ' + LAO.seisHtml(pohi)
          : '<span class="vaike">(põhitööriista ei leitud)</span>') + '</p>' +
        '  <div class="nupurida nupurida-vasak"><button class="nupp nupp-oht" id="komplektistValja">Eemalda komplektist</button></div>' +
        '</section>';
    }
    var osad = LAO.komplektiOsad(t);
    return '<section class="kaart">' +
      '  <h2>Komplekt</h2>' +
      '  <p class="vaike">Selle tööriista juurde kuuluvad osad (nt akud, laadija). Igal osal on oma kood ja silt – ' +
      'osa skannimisel näed, millise tööriista juurde see kuulub.</p>' +
      (osad.length
        ? '<table class="tabel"><tbody>' + osad.map(function (o) {
          return '<tr><td data-silt="Kood"><code>' + esc(LAO.esimeneKood(o)) + '</code></td>' +
            '<td data-silt="Osa"><a href="#/toode/' + encodeURIComponent(o.id) + '"><b>' + esc(o.nimetus) + '</b></a></td>' +
            '<td data-silt="Olek">' + LAO.seisHtml(o) + '</td>' +
            '<td class="tegevused"><button class="nupp nupp-vaike nupp-oht" data-osa-valja="' + esc(o.id) + '">Eemalda</button></td></tr>';
        }).join('') + '</tbody></table>'
        : '<p class="vaike">Osi pole veel lisatud.</p>') +
      '  <form id="osaVorm" class="koodivorm" autocomplete="off">' +
      '    <label>Lisa olemasolev tööriist osaks<input name="kood" placeholder="Skanni või sisesta osa kood" autocapitalize="characters"></label>' +
      '    <div class="nupurida"><button type="button" id="osaSkanni" class="nupp">📷 Skanni osa</button>' +
      '      <button type="submit" class="nupp nupp-pohi">Lisa osaks</button></div>' +
      '    <div class="nupurida nupurida-vasak"><button type="button" id="osaUus" class="nupp"' +
      (t.ootel ? ' disabled title="Tööriist on veel serverisse saatmata"' : '') + '>+ Lisa uus osa</button>' +
      (osad.length ? '<button type="button" id="osadPrindi" class="nupp">🖨 Prindi komplekti sildid</button>' : '') + '</div>' +
      '    <p class="vormi-viga" id="osaViga"></p>' +
      '  </form>' +
      '</section>';
  }

  function seoKomplekt(t) {
    function maara(osaId, pohiId, tekst) {
      return API.kutsu('tooted.muuda', { id: osaId, komplekt_id: pohiId })
        .then(function () { teade(tekst); return varskenda(t.id); });
    }
    var valja = $('#komplektistValja');
    if (valja) {
      valja.addEventListener('click', function () {
        if (!confirm('Eemaldada „' + t.nimetus + '” komplektist?')) return;
        maara(t.id, '', 'Komplektist eemaldatud.').catch(function (err) { teade(err.message, 'viga'); });
      });
      return;
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-osa-valja]'), function (b) {
      b.addEventListener('click', function () {
        var o = LAO.toode(b.dataset.osaValja);
        if (!confirm('Eemaldada „' + (o ? o.nimetus : '') + '” sellest komplektist?\nTööriist ise jääb alles.')) return;
        maara(b.dataset.osaValja, '', 'Osa komplektist eemaldatud.').catch(function (err) { teade(err.message, 'viga'); });
      });
    });
    var ov = $('#osaVorm');
    function lisaOsaKoodiga(kood) {
      $('#osaViga').textContent = '';
      var leitud = LAO.leiaKoodiga(kood);
      var o = leitud && leitud.toode;
      var viga = !kood ? 'Skanni või sisesta osa kood.'
        : !o ? 'Koodiga ' + kood + ' tööriista ei leitud. Uue osa jaoks vajuta „+ Lisa uus osa”.'
        : o.id === t.id ? 'See on sama tööriist.'
        : o.tyyp !== 'TÖÖRIIST' ? '„' + o.nimetus + '” on varuosa – komplekti saab teha ainult tööriistadest.'
        : o.ootel ? '„' + o.nimetus + '” on veel serverisse saatmata – proovi hetke pärast uuesti.'
        : o.komplekt_id === t.id ? '„' + o.nimetus + '” on juba selles komplektis.' : '';
      if (viga) { $('#osaViga').textContent = viga; return; }
      var vana = LAO.komplektiPohi(o);
      if (vana && !confirm('„' + o.nimetus + '” kuulub praegu komplekti „' + vana.nimetus + '”. Tõsta siia ümber?')) return;
      LAO.hoivatud(ov, true);
      maara(o.id, t.id, 'Lisatud komplekti: ' + o.nimetus).catch(function (err) {
        LAO.hoivatud(ov, false);
        $('#osaViga').textContent = err.message;
      });
    }
    ov.addEventListener('submit', function (e) { e.preventDefault(); lisaOsaKoodiga(LAO.puhastaKood(ov.kood.value)); });
    $('#osaSkanni').addEventListener('click', function () {
      LAO.skanniUksKood('Skanni komplekti osa silt').then(function (kood) { if (kood) lisaOsaKoodiga(kood); });
    });
    // Kõik komplekti sildid järjest: põhitööriist + osad (saatmata osal pole veel koodi)
    var prindi = $('#osadPrindi');
    if (prindi) prindi.addEventListener('click', function () {
      LAO.kiirprint({
        tooted: [t.id].concat(LAO.komplektiOsad(t).map(function (o) { return o.id; })),
        pealkiri: 'Komplekti sildid: ' + t.nimetus
      });
    });
    $('#osaUus').addEventListener('click', function () {
      avaLisaToode({ tyyp: 'TÖÖRIIST', komplekt_id: t.id, kategooria: t.kategooria, riiul_id: t.riiul_id },
        function () { varskenda(t.id); });
    });
  }

  function lisaKood(tooteId, kood, tyyp) {
    var kv = $('#koodiVorm');
    $('#koodiViga').textContent = '';
    LAO.hoivatud(kv, true);
    API.kutsu('koodid.lisa', { toote_id: tooteId, kood: kood, koodiTyyp: tyyp })
      .then(function (k) { teade('Lisatud kood ' + k.kood + ' (' + k.tyyp + ').'); return varskenda(tooteId); })
      .catch(function (err) { LAO.hoivatud(kv, false); $('#koodiViga').textContent = err.message; });
  }

  /** Laeb andmed uuesti ja joonistab tootekaardi. */
  function varskenda(id) {
    return LAO.laeAndmed().then(function () { if (location.hash.indexOf('#/toode/') === 0) vaadeToode(id); });
  }

  LAO.avaLisaToode = avaLisaToode;
  LAO.vaated['tooted'] = { fn: vaadeTooted, admin: true };
  LAO.vaated['toode'] = { fn: vaadeToode, admin: true };
})();
