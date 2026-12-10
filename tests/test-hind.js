/** Ühikuhind ja masinate kulud (Code.gs 1.9.0). Käivita: node tests/test-hind.js */
const assert = require('assert');
const crypto = require('crypto');
const { looKeskkond } = require('./gas-mock');

let ok = 0;
function test(nimi, fn) {
  try { fn(); ok++; console.log('  ✓ ' + nimi); }
  catch (e) { console.log('  ✗ ' + nimi + '\n    ' + e.message); process.exitCode = 1; }
}

const K = looKeskkond();
const { post, g } = K;
g.seadista();
const admin = post({ action: 'esimeneAdmin', data: { seadistuskood: K.props.get('SEADISTUSKOOD'), kasutajanimi: 'mari', nimi: 'Mari', pin: '1234' } }).data.token;
post({ action: 'kasutajad.lisa', token: admin, data: { kasutajanimi: 'mati', nimi: 'Mati', roll: 'LAOTÖÖTAJA', pin: '5555' } });
const mati = post({ action: 'login', data: { kasutajanimi: 'mati', pin: '5555' } }).data.token;
const A = (action, data, token) => post({ action, token: token || admin, data });
const toode = id => A('andmed', {}).data.tooted.find(t => t.id === id);
const liigu = (l, token) => {
  const r = A('liikumised.lisa', { liikumised: [Object.assign({ id: crypto.randomUUID() }, l)] }, token);
  assert.ok(r.ok, r.error);
  return r.data;
};

// Vana tabel: hinnaveerge pole (Code.gs uuendati, „seadista” uuesti ei käivitatud)
function eemaldaVeerg(leht, veerg) {
  const sh = K.ss.getSheetByName(leht);
  const p = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const nr = p.indexOf(veerg) + 1;
  assert(nr > 0, veerg);
  sh.getRange(1, nr).setValue('');
}
eemaldaVeerg('Tooted', 'ühikuhind');
eemaldaVeerg('Liikumised', 'ühikuhind');
eemaldaVeerg('Liikumised', 'summa');

const filter = A('tooted.lisa', { kood: 'HIND1', nimetus: 'Õlifilter', tyyp: 'VARUOSA' }).data[0].id;
const rihm = A('tooted.lisa', { kood: 'HIND2', nimetus: 'Rihm', tyyp: 'VARUOSA' }).data[0].id;

console.log('Hind SISSE');
test('ilma hinnata SISSE vanas tabelis töötab, hind = null', () => {
  liigu({ toote_id: rihm, tyyp: 'SISSE', kogus: 2 });
  assert.strictEqual(toode(rihm).hind, null);
  assert.strictEqual(toode(rihm).saldo, 2);
});
test('hinnaga SISSE (laotöötaja, koma) → veerud tekivad, toote hind 12.5', () => {
  const d = liigu({ toote_id: filter, tyyp: 'SISSE', kogus: 4, uhikuhind: '12,50' }, mati);
  assert.strictEqual(d.tooted[0].hind, 12.5);
  assert.strictEqual(toode(filter).hind, 12.5);
});
test('teine SISSE muudab kaalutud keskmist: (4×12,5 + 4×15)/8 = 13,75', () => {
  liigu({ toote_id: filter, tyyp: 'SISSE', kogus: 4, uhikuhind: 15 });
  assert.strictEqual(toode(filter).hind, 13.75);
});
test('hinnata SISSE keskmist ei muuda', () => {
  liigu({ toote_id: filter, tyyp: 'SISSE', kogus: 2 });
  assert.strictEqual(toode(filter).hind, 13.75);
});
test('vigane hind → viga, liikumist ei salvestata', () => {
  const r = A('liikumised.lisa', { liikumised: [{ id: crypto.randomUUID(), toote_id: filter, tyyp: 'SISSE', kogus: 1, uhikuhind: '-3' }] });
  assert.strictEqual(r.data.tulemused[0].ok, false);
  assert.strictEqual(toode(filter).saldo, 10);
});

console.log('VÄLJA masinale');
const v1 = crypto.randomUUID();
test('VÄLJA salvestab keskmise hinna ja summa', () => {
  A('liikumised.lisa', { liikumised: [{ id: v1, toote_id: filter, tyyp: 'VÄLJA', kogus: 2, kellele_kuhu: 'Ekskavaator 1' }] });
  const r = A('liikumised.nimekiri', { tyyp: 'VÄLJA' }).data.read.find(x => x.id === v1);
  assert.strictEqual(r.uhikuhind, 13.75);
  assert.strictEqual(r.summa, 27.5);
});
test('hinnata toote VÄLJA → summa null', () => {
  liigu({ toote_id: rihm, tyyp: 'VÄLJA', kogus: 1, kellele_kuhu: 'Ekskavaator 1' });
});
test('masinata VÄLJA ja teine masin', () => {
  liigu({ toote_id: filter, tyyp: 'VÄLJA', kogus: 1 });
  liigu({ toote_id: filter, tyyp: 'VÄLJA', kogus: 3, kellele_kuhu: 'Traktor' });
});
const tyhistatav = crypto.randomUUID();
test('tühistatud VÄLJA ei lähe kuluks', () => {
  A('liikumised.lisa', { liikumised: [{ id: tyhistatav, toote_id: filter, tyyp: 'VÄLJA', kogus: 1, kellele_kuhu: 'Traktor' }] });
  liigu({ tyyp: 'TÜHISTUS', viide: tyhistatav });
});

console.log('Masinate kulud');
test('kulud.masinad: summad masinate kaupa, hinnata read loetud', () => {
  const d = A('kulud.masinad', {}).data;
  const m = Object.fromEntries(d.masinad.map(x => [x.masin, x]));
  assert.strictEqual(m['Traktor'].summa, 41.25);
  assert.strictEqual(m['Traktor'].ridu, 1);
  assert.strictEqual(m['Ekskavaator 1'].summa, 27.5);
  assert.strictEqual(m['Ekskavaator 1'].ridu, 2);
  assert.strictEqual(m['Ekskavaator 1'].hinnata, 1);
  assert.strictEqual(m[''].summa, 13.75);
  assert.strictEqual(d.summa, 82.5);
  assert.strictEqual(d.hinnata, 1);
  assert.strictEqual(d.masinad[0].masin, 'Traktor'); // suurim kulu eespool
});
test('perioodi filter: homsest alates tühi', () => {
  const homme = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
  const d = A('kulud.masinad', { alates: homme }).data;
  assert.strictEqual(d.read.length, 0);
  assert.strictEqual(d.summa, 0);
});
test('laotöötaja ei näe kulusid', () => assert.strictEqual(A('kulud.masinad', {}, mati).ok, false));
test('admin parandab toote hinna käsitsi (tooted.muuda)', () => {
  assert.ok(A('tooted.muuda', { id: rihm, uhikuhind: '7.2' }).ok);
  assert.strictEqual(toode(rihm).hind, 7.2);
  assert.ok(A('tooted.muuda', { id: rihm, uhikuhind: '' }).ok);
  assert.strictEqual(toode(rihm).hind, null);
});
test('saldo ≤ 0 → uus hind asendab keskmise', () => {
  const t = A('tooted.lisa', { kood: 'HIND3', nimetus: 'Kaitse', tyyp: 'VARUOSA' }).data[0].id;
  liigu({ toote_id: t, tyyp: 'SISSE', kogus: 1, uhikuhind: 10 });
  liigu({ toote_id: t, tyyp: 'VÄLJA', kogus: 1 });
  liigu({ toote_id: t, tyyp: 'SISSE', kogus: 1, uhikuhind: 20 });
  assert.strictEqual(toode(t).hind, 20);
});
test('toote lisamisel hind (koma) salvestub; vigane hind → viga', () => {
  const t = A('tooted.lisa', { kood: 'HIND4', nimetus: 'Määre', tyyp: 'VARUOSA', uhikuhind: '8,90' }, mati).data[0].id;
  assert.strictEqual(toode(t).hind, 8.9);
  assert.strictEqual(A('tooted.lisa', { kood: 'HIND5', nimetus: 'X', tyyp: 'VARUOSA', uhikuhind: 'abc' }).ok, false);
  const tr = A('tooted.lisa', { nimetus: 'Trell', tyyp: 'TÖÖRIIST', uhikuhind: '99' }).data[0].id;
  assert.strictEqual(toode(tr).hind, null); // tööriistale hinda ei panda
});
console.log(ok + ' testi läbis');
