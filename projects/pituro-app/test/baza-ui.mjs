// Cijeli put s pravom prijavom i bazom u emulatoru. Pokretanje: npm run test:prijava
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pokreni} from './posluzitelj.mjs';
import {danas} from '../js/datumi.js';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright');
const E = 'http://127.0.0.1:9099/emulator/v1/projects/demo-pituro', V = 'sef@pituro.test', R = 'radnik@pituro.test', LOZ = 'dugacka-lozinka';
await fetch(E + '/accounts', {method: 'DELETE'}); await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-pituro/databases/(default)/documents', {method: 'DELETE'});
const s = await pokreni(0, {'/js/postavke.js': 'export default {apiKey:"proba",projectId:"demo-pituro",authDomain:"x",emulator:true};'});
const b = await chromium.launch(), greske = [];
const korak = t => console.log('ok   ' + t);
const osoba = async () => { const c = await b.newContext({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'}), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => greske.push(e.message)); if (process.env.GLASNO) p.on('console', m => console.log('   konzola:', m.text().slice(0, 300))); await p.goto(s.url); return p };
const registracija = async (p, mail) => {
  await p.getByRole('button', {name: 'Prvi put ovdje'}).click(); await p.getByLabel('E-mail').fill(mail); await p.getByLabel('Lozinka', {exact: true}).fill(LOZ); await p.getByRole('button', {name: 'Izradi lozinku'}).click();
  await p.getByRole('heading', {name: 'Potvrdite e-mail'}).waitFor();
};
const potvrdi = async (p, mail) => {
  const {oobCodes} = await (await fetch(E + '/oobCodes')).json(); await fetch(oobCodes.filter(o => o.email === mail).at(-1).oobLink);
  await p.getByRole('button', {name: 'Potvrdio sam, nastavi'}).click();
};
const nav = (p, n) => p.getByRole('navigation').getByRole('link', {name: n}).click();
let kod = 0;
try {
  const v = await osoba(); await registracija(v, V);
  await v.getByRole('button', {name: 'Potvrdio sam, nastavi'}).click(); await v.getByText('E-mail još nije potvrđen.').waitFor(); korak('bez potvrde e-maila nema ulaska');
  await potvrdi(v, V); await v.getByLabel('Vaše ime i prezime').fill('Šef'); await v.getByRole('button', {name: 'Postavi firmu'}).click();
  await v.getByRole('heading', {name: 'Kalendar'}).waitFor(); assert.equal(await v.getByText('Ogledna verzija').count(), 0); korak('prva osoba postaje vlasnik');

  const r = await osoba(); await registracija(r, R); await potvrdi(r, R); await r.getByRole('heading', {name: 'Nemate pristup'}).waitFor(); korak('nepoznata osoba nema pristup');

  await nav(v, 'Ljudi'); await v.getByRole('link', {name: 'Dodaj osobu'}).click(); await v.getByLabel('Ime i prezime').fill('Marko Čović'); await v.getByLabel('E-mail').fill(R); await v.getByRole('button', {name: 'Spremi'}).click();
  await v.getByRole('button', {name: 'Pošalji pozivnicu'}).waitFor(); await v.getByRole('button', {name: 'Zatvori'}).click();
  await nav(v, 'Poslovi'); await v.getByRole('link', {name: 'Novi posao'}).click(); await v.getByLabel('Klijent').fill('Kuća Šimić'); await v.getByLabel('Početak').fill(danas());
  await v.locator('dialog .osobe label').filter({hasText: 'Marko'}).click(); await v.getByRole('button', {name: 'Spremi'}).dblclick(); await v.getByRole('link', {name: /Kuća Šimić/}).waitFor();
  assert.equal(await v.locator('a.posao').count(), 1);
  await r.getByRole('heading', {name: 'Kalendar'}).waitFor(); await r.getByRole('link', {name: /Kuća Šimić/}).waitFor(); korak('dodani radnik bez osvježavanja vidi posao');
  assert.equal(await r.getByRole('link', {name: 'Novi posao'}).count(), 0);

  // vlasnik piše dok radnik nešto mijenja: upisano ostaje
  await v.getByRole('link', {name: 'Novi posao'}).click(); await v.getByLabel('Klijent').fill('Nedovršeno');
  await r.getByRole('link', {name: /Kuća Šimić/}).click(); await r.getByRole('button', {name: 'Označi gotovim'}).click(); await r.getByText('Posao je označen kao gotov.').waitFor();
  await v.waitForTimeout(500); assert.equal(await v.getByLabel('Klijent').inputValue(), 'Nedovršeno'); await v.getByRole('button', {name: 'Odustani'}).click();
  await v.getByRole('button', {name: 'Gotovo'}).click(); await v.getByRole('link', {name: /Kuća Šimić/}).waitFor(); korak('oznaka gotovo stiže vlasniku, a njegov obrazac ostaje netaknut');

  // pravi obrazac s Pituro stranice, preusmjeren na emulator
  const adresa = new URL('../../pituro/index.html', import.meta.url), w = await (await b.newContext({reducedMotion: 'reduce'})).newPage(); w.setDefaultTimeout(9000); let ruseno = true;
  await w.route('**/pituro/index.html', o => o.fulfill({contentType: 'text/html', body: readFileSync(fileURLToPath(adresa), 'utf8').replace('const BAZA=null', 'const BAZA={projectId:"demo-pituro",apiKey:"proba"}')}));
  await w.route('https://firestore.googleapis.com/**', async o => { if (ruseno) return o.abort(); const x = await fetch(o.request().url().replace('https://firestore.googleapis.com', 'http://127.0.0.1:8080'), {method: 'POST', body: o.request().postData()}); await o.fulfill({status: x.status, body: await x.text(), headers: {'access-control-allow-origin': '*'}}) });
  await w.goto(adresa.href); await w.getByLabel('Ime i prezime').fill('Sa stranice'); await w.getByLabel('Telefon ili e-mail').fill('000 111'); await w.getByLabel('Opis radova').fill('Dvije sobe <b>hitno</b>');
  await w.getByRole('button', {name: 'Pošaljite upit'}).click(); await w.getByText('Upit nije poslan').waitFor(); assert.equal(await w.getByLabel('Opis radova').inputValue(), 'Dvije sobe <b>hitno</b>');
  ruseno = false; await w.getByRole('button', {name: 'Pošaljite upit'}).dblclick(); await w.getByText('Hvala, upit je poslan.').waitFor(); assert.equal(await w.getByLabel('Opis radova').inputValue(), ''); korak('obrazac na stranici: greška čuva tekst, zatim se upit pošalje');
  await nav(v, 'Upiti'); await v.getByRole('heading', {name: 'Sa stranice'}).waitFor(); assert.equal(await v.locator('article').count(), 1);
  await v.getByRole('link', {name: 'Pretvori u posao'}).click(); await v.getByLabel('Početak').fill(danas()); await v.getByRole('button', {name: 'Spremi'}).dblclick(); await v.getByText('Nema novih upita').waitFor(); korak('upit sa stranice postaje posao');

  // bez signala
  await r.keyboard.press('Escape'); await nav(r, 'Poslovi'); await r.getByRole('link', {name: /Sa stranice/}).waitFor(); await r.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await r.context().setOffline(true); await r.reload(); await r.getByRole('link', {name: /Sa stranice/}).waitFor(); korak('bez interneta se aplikacija otvori i pokaže poslove');
  await r.getByRole('link', {name: /Sa stranice/}).click(); await r.getByRole('button', {name: 'Označi gotovim'}).click(); await r.getByText('Nema signala. Spremit će se').waitFor();
  await v.keyboard.press('Escape'); await nav(v, 'Poslovi'); await r.context().setOffline(false); await v.locator('a.posao').filter({hasText: 'Sa stranice'}).waitFor({state: 'detached', timeout: 25000}); await r.keyboard.press('Escape'); korak('oznaka bez signala stigne kad se signal vrati');

  await nav(v, 'Ljudi'); await v.getByRole('link', {name: /Marko/}).click(); await v.getByRole('button', {name: 'Ukloni iz firme'}).click(); await v.getByRole('button', {name: 'Da, ukloni'}).click();
  await r.getByRole('heading', {name: 'Nemate pristup'}).waitFor(); assert.equal(await r.getByText('Šimić').count(), 0);
  await r.waitForTimeout(800); const ostalo = await r.evaluate(async () => (await indexedDB.databases()).map(d => d.name).filter(n => n.startsWith('firestore'))); assert.deepEqual(ostalo, [], 'podaci na uređaju su obrisani');
  await r.reload(); await r.getByRole('heading', {name: 'Nemate pristup'}).waitFor(); korak('uklonjena osoba odmah gubi pristup i podatke');

  await v.getByRole('link', {name: 'Moj račun'}).click(); await v.getByRole('button', {name: 'Odjava'}).click(); await v.getByRole('heading', {name: 'Prijava'}).waitFor();
  await v.getByLabel('E-mail').fill(V); await v.getByLabel('Lozinka', {exact: true}).fill('kriva-lozinka'); await v.getByRole('button', {name: 'Prijavi se'}).click(); await v.getByText('E-mail ili lozinka nisu točni.').waitFor();
  await v.getByLabel('Lozinka', {exact: true}).fill(LOZ); await v.getByRole('button', {name: 'Prijavi se'}).click(); await v.getByRole('heading', {name: 'Kalendar'}).waitFor(); korak('odjava, kriva lozinka i ponovna prijava');
  assert.deepEqual(greske, []);
} catch (e) { kod = 1; console.log('PAD', String(e.message).split('\n').slice(0, 7).join('\n')); console.log(greske) ; let i = 0; for (const c of b.contexts()) for (const p of c.pages()) await p.screenshot({path: `${process.env.SNIMKE || '/tmp'}/pad-${i++}.png`}) }
await b.close(); s.stani(); process.exit(kod);
