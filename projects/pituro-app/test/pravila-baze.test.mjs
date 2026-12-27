import {test, before, beforeEach, after} from 'node:test';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, addDoc, query, where, writeBatch, serverTimestamp, setLogLevel} from 'firebase/firestore';
setLogLevel('silent');
let env;
const V = 'vlasnik@pituro.test', M = 'voditelj@pituro.test', R = 'radnik@pituro.test';
const kao = (email, potvrden = true) => env.authenticatedContext(email.split('@')[0], {email, email_verified: potvrden}).firestore();
const osoba = (uloga, o = {}) => ({ime: uloga, telefon: '', uloga, aktivan: true, ...o});
const posao = (o = {}) => ({klijent: 'Ana', telefon: '', adresa: '', opis: '', od: '2027-01-12', do: '2027-01-14', ljudi: [R], status: 'dogovoreno', gotovoTko: '', upit: '', nastao: serverTimestamp(), ...o});
const upit = (o = {}) => ({ime: 'Ana', kontakt: '091 234 567', opis: 'Soba', status: 'novi', izvor: 'stranica', nastao: serverTimestamp(), ...o});
before(async () => { env = await initializeTestEnvironment({projectId: 'demo-pituro', firestore: {rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080}}) });
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const b = c.firestore();
    await setDoc(doc(b, 'firma/vlasnik'), {uid: 'vlasnik'});
    await setDoc(doc(b, 'ljudi', V), osoba('vlasnik'));
    await setDoc(doc(b, 'ljudi', M), osoba('voditelj'));
    await setDoc(doc(b, 'ljudi', R), osoba('radnik'));
    await setDoc(doc(b, 'poslovi/p1'), posao());
    await setDoc(doc(b, 'upiti/u1'), upit());
  });
});
test('izvan firme se ne vidi ništa', async () => {
  for (const b of [env.unauthenticatedContext().firestore(), kao('stranac@pituro.test'), kao(R, false)])
    for (const z of ['ljudi', 'poslovi', 'upiti']) await assertFails(getDocs(collection(b, z)));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'firma/vlasnik')));
});
test('radnik vidi samo svoje poslove i mijenja samo oznaku gotovo', async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'poslovi/tudi'), posao({ljudi: [M]})));
  const b = kao(R), p = doc(b, 'poslovi/p1'), z = collection(b, 'poslovi');
  await assertSucceeds(getDocs(collection(b, 'ljudi')));
  await assertSucceeds(getDocs(query(z, where('ljudi', 'array-contains', R))));
  for (const q of [z, query(z, where('ljudi', 'array-contains', M)), collection(b, 'upiti')]) await assertFails(getDocs(q));
  await assertFails(getDoc(doc(b, 'poslovi/tudi'))); await assertFails(getDoc(doc(b, 'upiti/u1')));
  await assertFails(updateDoc(doc(b, 'poslovi/tudi'), {status: 'gotovo', gotovoTko: R}));
  await assertFails(addDoc(z, posao()));
  await assertFails(updateDoc(p, {od: '2027-01-13'}));
  await assertFails(updateDoc(p, {status: 'gotovo', gotovoTko: V}));
  await assertFails(updateDoc(p, {status: 'gotovo', gotovoTko: R, klijent: 'X'}));
  await assertFails(updateDoc(p, {ljudi: [R, M]}));
  await assertFails(deleteDoc(p));
  await assertSucceeds(updateDoc(p, {status: 'gotovo', gotovoTko: R}));
  await assertSucceeds(updateDoc(p, {status: 'dogovoreno', gotovoTko: ''}));
  await assertSucceeds(updateDoc(doc(kao(V), 'poslovi/p1'), {status: 'gotovo', gotovoTko: V}));
  await assertFails(updateDoc(p, {status: 'dogovoreno', gotovoTko: ''}));
  await assertFails(updateDoc(doc(b, 'upiti/u1'), {status: 'odbijen'}));
});
test('voditelj uređuje poslove i upite, ali ne ljude', async () => {
  const b = kao(M);
  for (const z of ['ljudi', 'poslovi', 'upiti']) await assertSucceeds(getDocs(collection(b, z)));
  await assertSucceeds(addDoc(collection(b, 'poslovi'), posao()));
  await assertSucceeds(updateDoc(doc(b, 'poslovi/p1'), {od: '2027-01-13'}));
  await assertSucceeds(addDoc(collection(b, 'upiti'), upit({izvor: 'rucno'})));
  await assertSucceeds(updateDoc(doc(b, 'upiti/u1'), {status: 'odbijen'}));
  await assertSucceeds(deleteDoc(doc(b, 'poslovi/p1')));
  await assertFails(setDoc(doc(b, 'ljudi/novi@pituro.test'), osoba('radnik')));
  await assertFails(updateDoc(doc(b, 'ljudi', M), {uloga: 'vlasnik'}));
  await assertFails(updateDoc(doc(b, 'ljudi', V), {aktivan: false}));
});
test('neispravan posao se ne sprema', async () => {
  const z = collection(kao(V), 'poslovi');
  for (const o of [{klijent: ''}, {klijent: 5}, {od: '12.1.2027.'}, {do: '2027-01-01'}, {status: 'x'}, {status: 'u-tijeku'}, {ljudi: 'ana'}, {opis: 'x'.repeat(4001)}, {cijena: 5}]) await assertFails(addDoc(z, posao(o)));
});
test('vlasnik upravlja ljudima, sebe ne može izbaciti ni dodati drugog vlasnika', async () => {
  const b = kao(V);
  await assertSucceeds(setDoc(doc(b, 'ljudi/novi@pituro.test'), osoba('radnik')));
  await assertSucceeds(updateDoc(doc(b, 'ljudi', R), {uloga: 'voditelj'}));
  await assertSucceeds(updateDoc(doc(b, 'ljudi', V), {ime: 'Šef', telefon: '091', boja: 'crna'}));
  await assertFails(updateDoc(doc(b, 'ljudi', R), {boja: 5}));
  await assertFails(updateDoc(doc(b, 'ljudi', R), {boja: 'x'.repeat(21)}));
  await assertFails(updateDoc(doc(b, 'ljudi', V), {aktivan: false}));
  await assertFails(updateDoc(doc(b, 'ljudi', V), {uloga: 'radnik'}));
  await assertFails(setDoc(doc(b, 'ljudi/novi2@pituro.test'), osoba('vlasnik')));
  await assertFails(setDoc(doc(b, 'ljudi/Veliko@pituro.test'), osoba('radnik')));
  await assertFails(deleteDoc(doc(b, 'ljudi', R)));
});
test('uklonjena osoba gubi pristup', async () => {
  await assertSucceeds(updateDoc(doc(kao(V), 'ljudi', R), {aktivan: false}));
  const b = kao(R);
  for (const z of ['ljudi', 'poslovi', 'upiti']) await assertFails(getDocs(collection(b, z)));
  await assertFails(updateDoc(doc(b, 'poslovi/p1'), {status: 'gotovo', gotovoTko: R}));
  await assertFails(updateDoc(doc(b, 'ljudi', R), {aktivan: true}));
  await assertSucceeds(getDoc(doc(b, 'ljudi', R)));
});
const preuzmi = (email, potvrden = true, uid = email.split('@')[0]) => {
  const b = kao(email, potvrden), w = writeBatch(b);
  w.set(doc(b, 'firma/vlasnik'), {uid}); w.set(doc(b, 'ljudi', email), osoba('vlasnik'));
  return w.commit();
};
test('firmu preuzme samo prva potvrđena osoba', async () => {
  await assertFails(preuzmi('stranac@pituro.test'));
  await env.clearFirestore();
  await assertFails(preuzmi('prvi@pituro.test', false));
  await assertFails(preuzmi('prvi@pituro.test', true, 'netko-drugi'));
  await assertFails(setDoc(doc(kao('prvi@pituro.test'), 'ljudi/prvi@pituro.test'), osoba('vlasnik')));
  await assertFails(setDoc(doc(kao('prvi@pituro.test'), 'firma/vlasnik'), {uid: 'prvi'}));
  await assertSucceeds(preuzmi('prvi@pituro.test'));
  await assertFails(preuzmi('drugi@pituro.test'));
});
test('javni upit prolazi samo u točnom obliku', async () => {
  const z = collection(env.unauthenticatedContext().firestore(), 'upiti');
  await assertSucceeds(addDoc(z, upit()));
  for (const o of [{ime: ''}, {ime: 'x'.repeat(121)}, {kontakt: ''}, {opis: 'x'.repeat(4001)}, {status: 'posao'}, {izvor: 'rucno'}, {nastao: new Date(0)}, {visak: 1}, {ime: {a: 1}}]) await assertFails(addDoc(z, upit(o)));
  await assertFails(getDoc(doc(z, 'u1')));
  await assertFails(updateDoc(doc(z, 'u1'), {ime: 'X'}));
});
