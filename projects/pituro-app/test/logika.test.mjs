import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dodajDane, tjedan, mjesec, raspon, uRasponu} from '../js/datumi.js';
import {smije, sukobi, provjeriPosao, upitUPosao, telLink, kartaLink, stanjePosla, BOJE, bojaZa, slobodnaBoja, mojiPoslovi} from '../js/pravila.js';

test('tjedan počinje ponedjeljkom i prelazi Novu godinu', () => {
  assert.deepEqual(tjedan('2027-01-01'), ['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  assert.equal(tjedan('2027-01-03')[0], '2026-12-28');
  assert.equal(tjedan('2027-01-04')[0], '2027-01-04');
});
test('pomicanje sata ne preskače i ne ponavlja dan', () => {
  for (const m of ['2027-03-15', '2027-10-15', '2026-12-01', '2027-02-10']) {
    const d = mjesec(m);
    assert.equal(d.length % 7, 0);
    assert.equal(new Set(d).size, d.length);
    for (let i = 1; i < d.length; i++) assert.equal(d[i], dodajDane(d[i - 1], 1));
    assert.ok(d.includes(m.slice(0, 8) + '01'));
  }
  assert.equal(mjesec('2027-03-15').filter(x => x.startsWith('2027-03')).length, 31);
  assert.equal(dodajDane('2027-03-28', 1), '2027-03-29');
  assert.equal(dodajDane('2027-10-31', 1), '2027-11-01');
  assert.equal(dodajDane('2028-02-28', 1), '2028-02-29');
});
test('raspon datuma', () => {
  assert.equal(raspon('2027-01-12', '2027-01-12'), '12. 1. 2027.');
  assert.equal(raspon('2027-01-12', '2027-01-14'), '12. – 14. 1. 2027.');
  assert.equal(raspon('2027-01-30', '2027-02-02'), '30. 1. – 2. 2. 2027.');
  assert.equal(raspon('2026-12-30', '2027-01-02'), '30. 12. 2026. – 2. 1. 2027.');
  assert.ok(uRasponu('2027-01-14', '2027-01-12', '2027-01-14'));
  assert.ok(!uRasponu('2027-01-15', '2027-01-12', '2027-01-14'));
});
const P = (id, od, doo, ljudi, status = 'dogovoreno') => ({id, od, do: doo, ljudi, status, klijent: id});
test('sukob: ista osoba, preklapanje i na rubnom danu', () => {
  const svi = [P('a', '2027-01-10', '2027-01-12', ['ana', 'ivo']), P('b', '2027-01-20', '2027-01-20', ['ana']), P('g', '2027-01-12', '2027-01-12', ['ivo'], 'gotovo')];
  assert.deepEqual(sukobi(svi, P('n', '2027-01-12', '2027-01-15', ['ana', 'ivo'])).map(s => [s.osoba, s.posao.id]), [['ana', 'a'], ['ivo', 'a']]);
  assert.deepEqual(sukobi(svi, P('n', '2027-01-13', '2027-01-19', ['ana'])), []);
  assert.deepEqual(sukobi(svi, P('a', '2027-01-10', '2027-01-12', ['ana'])), [], 'posao nije u sukobu sam sa sobom');
  assert.deepEqual(sukobi(svi, P('n', '2027-01-10', '2027-01-12', [])), []);
  assert.deepEqual(sukobi(svi, P('n', '', '', ['ana'])), []);
  assert.deepEqual(sukobi(svi, P('n', '2027-01-10', '2027-01-12', ['ana'], 'gotovo')), [], 'gotov posao nikoga ne zauzima');
});
test('provjera posla', () => {
  assert.deepEqual(Object.keys(provjeriPosao({klijent: '  ', od: '', do: ''}).greske), ['klijent', 'od']);
  assert.ok(provjeriPosao({klijent: 'Ana', od: '2027-01-12', do: '2027-01-10'}).greske.do);
  const r = provjeriPosao({klijent: ' Ana ', od: '2027-01-12', do: '', ljudi: ['x', 'x']});
  assert.deepEqual(r.greske, {});
  assert.equal(r.posao.do, '2027-01-12');
  assert.equal(r.posao.klijent, 'Ana');
  assert.deepEqual(r.posao.ljudi, ['x']);
  assert.equal(r.posao.status, 'dogovoreno');
  assert.ok(provjeriPosao({klijent: 'Ana', od: '2027-02-31', do: ''}).greske.od, 'nepostojeći dan');
});
test('uloge', () => {
  assert.ok(smije('vlasnik', 'ljudi') && smije('vlasnik', 'uredi') && smije('vlasnik', 'prikaz') && smije('voditelj', 'uredi'));
  assert.ok(!smije('voditelj', 'ljudi') && !smije('voditelj', 'prikaz') && !smije('radnik', 'uredi') && !smije('radnik', 'prikaz') && !smije(undefined, 'uredi'));
});
test('upit postaje posao; e-mail ne završi u polju za telefon', () => {
  const p = upitUPosao({id: 'u1', ime: 'Ana', kontakt: '091 234 567', opis: 'Soba'});
  assert.equal(p.klijent, 'Ana'); assert.equal(p.telefon, '091 234 567'); assert.equal(p.opis, 'Soba'); assert.equal(p.upit, 'u1');
  const e = upitUPosao({id: 'u2', ime: 'Ivo', kontakt: 'ivo@primjer.hr', opis: 'Hodnik'});
  assert.equal(e.telefon, ''); assert.match(e.opis, /ivo@primjer\.hr/);
});
test('poveznice', () => {
  assert.equal(telLink('+385 (0)91/234-567'), 'tel:+38591234567');
  assert.equal(telLink('091 234 567'), 'tel:091234567');
  assert.equal(telLink('nema'), '');
  assert.equal(kartaLink('Ilica 1, Zagreb & <b>'), 'https://www.google.com/maps/search/?api=1&query=Ilica%201%2C%20Zagreb%20%26%20%3Cb%3E');
  assert.equal(kartaLink('  '), '');
});
test('zauzeta osoba se ne može spremiti na drugi posao', () => {
  const svi = [P('a', '2027-01-10', '2027-01-12', ['ana'])], n = {klijent: 'N', od: '2027-01-12', do: '', ljudi: ['ana']};
  assert.ok(provjeriPosao(n, svi).greske.ljudi);
  assert.deepEqual(provjeriPosao({...n, ljudi: ['ivo']}, svi).greske, {});
  assert.deepEqual(provjeriPosao({...n, od: '2027-01-13'}, svi).greske, {});
  assert.deepEqual(provjeriPosao({...n, id: 'a'}, svi).greske, {}, 'isti posao se smije mijenjati');
  assert.deepEqual(provjeriPosao(n, [P('a', '2027-01-10', '2027-01-12', ['ana'], 'gotovo')]).greske, {}, 'gotov posao oslobađa ljude');
});
test('stanje posla slijedi iz datuma', () => {
  const p = P('a', '2027-01-10', '2027-01-12', []), s = d => stanjePosla(p, d).id;
  assert.deepEqual(['2027-01-09', '2027-01-10', '2027-01-12', '2027-01-13'].map(s), ['dogovoreno', 'u-tijeku', 'u-tijeku', 'rok']);
  assert.equal(stanjePosla({...p, status: 'gotovo'}, '2027-01-13').id, 'gotovo');
});
test('svaka osoba dobije svoju boju', () => {
  const ljudi = []; for (let i = 0; i < BOJE.length; i++) ljudi.push({id: 'o' + i, aktivan: true, boja: slobodnaBoja(ljudi)});
  assert.equal(new Set(ljudi.map(o => o.boja)).size, BOJE.length);
  assert.ok(BOJE.some(b => b.id === slobodnaBoja(ljudi)), 'kad ih nestane, boje se ponavljaju');
  assert.equal(slobodnaBoja([{id: 'x', aktivan: false, boja: BOJE[0].id}]), BOJE[0].id, 'uklonjena osoba oslobađa boju');
  assert.equal(bojaZa({id: 'x', boja: 'zelena'}).id, 'zelena');
  assert.match(bojaZa({id: 'x'}).hex, /^#/); assert.match(bojaZa(undefined).hex, /^#/); assert.match(bojaZa({id: 'x', boja: '"><b>'}).hex, /^#/);
});
test('radnikov popis: samo njegovo, po redu', () => {
  const D = '2027-01-12', svi = [P('sutra', '2027-01-13', '2027-01-14', ['ana']), P('danas', '2027-01-10', '2027-01-12', ['ana', 'ivo']), P('tude', '2027-01-12', '2027-01-12', ['ivo']), P('rok', '2027-01-08', '2027-01-09', ['ana']), P('poslije', '2027-01-20', '2027-01-20', ['ana']), P('gotov', '2027-01-12', '2027-01-12', ['ana'], 'gotovo')];
  const m = mojiPoslovi(svi, 'ana', D);
  assert.deepEqual(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.map(p => p.id)])), {rok: ['rok'], danas: ['danas'], sutra: ['sutra'], kasnije: ['poslije'], gotovi: ['gotov']});
});
