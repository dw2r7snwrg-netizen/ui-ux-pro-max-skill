// Sučelje s oglednim podacima. Pokretanje: node test/ui.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pokreni} from './posluzitelj.mjs';
import {danas, dodajDane} from '../js/datumi.js';
const {chromium} = createRequire(import.meta.url)('playwright');
const posl = await pokreni(), b = await chromium.launch(), greske = [];
let ok = 0, lose = 0;
const nova = async (w = 390, h = 844) => {
  const p = await b.newPage({viewport: {width: w, height: h}, hasTouch: w < 700, reducedMotion: 'reduce'});
  p.setDefaultTimeout(4000);
  p.on('pageerror', e => greske.push(e.message)); p.on('console', m => m.type() === 'error' && greske.push(m.text()));
  await p.goto(posl.url); await p.getByRole('heading', {name: 'Kalendar', level: 1}).waitFor();
  return p;
};
const test = async (ime, f) => { try { await f(); ok++; console.log('ok   ' + ime) } catch (e) { lose++; console.log('PAD  ' + ime + '\n     ' + String(e.message).split('\n').slice(0, 6).join('\n     ')) } };
const nav = (p, ime) => p.getByRole('navigation').getByRole('link', {name: ime}).click();
const D = danas();

await Promise.all([
  test('ogledni podaci su jasno označeni', async () => { const p = await nova(); await p.getByText('Ogledna verzija').waitFor(); await p.close() }),
  test('novi posao dvostrukim dodirom: jedan posao, vidi se u kalendaru', async () => {
    const p = await nova();
    await p.getByRole('link', {name: 'Novi posao'}).click();
    await p.getByLabel('Klijent').fill('Proba Probić'); await p.getByLabel('Početak').fill(D);
    await p.getByRole('button', {name: 'Spremi'}).dblclick();
    await p.locator('dialog').waitFor({state: 'detached'});
    assert.equal(await p.getByRole('link', {name: /Proba Probić/}).count(), 1);
    await nav(p, 'Poslovi'); await p.getByRole('heading', {name: 'Poslovi', level: 1}).waitFor();
    assert.equal(await p.getByRole('link', {name: /Proba Probić/}).count(), 1);
    await p.close();
  }),
  test('greške stoje uz polje, a kraj prije početka se ne sprema', async () => {
    const p = await nova();
    await p.getByRole('link', {name: 'Novi posao'}).click();
    await p.getByRole('button', {name: 'Spremi'}).click();
    await p.getByText('Upišite ime klijenta.').waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.name), 'klijent');
    await p.getByLabel('Klijent').fill('X'); await p.getByLabel('Početak').fill(D); await p.getByLabel('Kraj').fill(dodajDane(D, -1));
    await p.getByRole('button', {name: 'Spremi'}).click();
    await p.getByText('Kraj ne može biti prije početka.').waitFor();
    assert.equal(await p.getByLabel('Kraj').getAttribute('aria-invalid'), 'true');
    await p.close();
  }),
  test('sukob termina se ispiše čim se odabere osoba', async () => {
    const p = await nova();
    for (const k of ['Prvi klijent', 'Drugi klijent']) {
      await p.getByRole('link', {name: 'Novi posao'}).click();
      await p.getByLabel('Klijent').fill(k); await p.getByLabel('Početak').fill('2031-05-06');
      await p.locator('dialog .osobe label').filter({hasText: 'Marko'}).click();
      if (k[0] === 'D') await p.getByText(/Marko.*Prvi klijent/).waitFor(); else assert.equal(await p.getByText(/već je na poslu/).count(), 0);
      await p.getByRole('button', {name: 'Spremi'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    }
    await p.close();
  }),
  test('upit s HTML-om ostaje tekst, a dvostruki dodir daje jedan posao', async () => {
    const p = await nova(), zlo = '<img src=x onerror="window.XSS=1">';
    await nav(p, 'Upiti'); await p.getByRole('link', {name: 'Novi upit'}).click();
    await p.getByLabel('Ime i prezime').fill(zlo); await p.getByLabel('Telefon ili e-mail').fill('000 000 009'); await p.getByLabel('Opis radova').fill(zlo);
    await p.getByRole('button', {name: 'Spremi'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    const k = p.locator('article').filter({hasText: 'onerror'}); await k.waitFor();
    await k.getByRole('link', {name: 'Pretvori u posao'}).click();
    assert.equal(await p.getByLabel('Klijent').inputValue(), zlo);
    await p.getByLabel('Početak').fill(D); await p.getByRole('button', {name: 'Spremi'}).dblclick(); await p.locator('dialog').waitFor({state: 'detached'});
    assert.equal(await p.locator('main > .popis article').filter({hasText: 'onerror'}).count(), 0);
    await nav(p, 'Poslovi'); await p.getByRole('heading', {name: 'Poslovi', level: 1}).waitFor();
    assert.equal(await p.getByRole('link', {name: /onerror/}).count(), 1);
    assert.equal(await p.evaluate(() => window.XSS), undefined); assert.equal(await p.locator('main img').count(), 0);
    await p.close();
  }),
  test('radnik ne uređuje, ali označi gotovo i poništi', async () => {
    const p = await nova();
    await p.getByLabel('Gledaj kao').selectOption('radnik');
    await p.getByRole('link', {name: 'Novi posao'}).waitFor({state: 'detached'});
    await nav(p, 'Upiti'); assert.equal(await p.getByRole('link', {name: /Pretvori|Novi upit/}).count(), 0);
    await nav(p, 'Ljudi'); assert.equal(await p.getByRole('link', {name: /Dodaj osobu|Uredi/}).count(), 0);
    await nav(p, 'Poslovi'); await p.locator('a.posao').first().click();
    assert.equal(await p.locator('dialog').getByRole('link', {name: 'Uredi'}).count(), 0);
    await p.getByRole('button', {name: 'Označi gotovim'}).click();
    await p.locator('dialog').getByText('Gotovo', {exact: true}).first().waitFor();
    assert.ok(await p.locator('dialog #poruke').getByText('označen kao gotov').isVisible(), 'poruka se vidi iznad prozora');
    await p.getByRole('button', {name: 'Poništi'}).first().click();
    await p.getByRole('button', {name: 'Označi gotovim'}).waitFor();
    await p.close();
  }),
  test('ljudi: dodavanje, isti e-mail, uklanjanje i vraćanje', async () => {
    const p = await nova(); await nav(p, 'Ljudi');
    const dodaj = async (ime, mail) => { await p.getByRole('link', {name: 'Dodaj osobu'}).click(); await p.getByLabel('Ime i prezime').fill(ime); await p.getByLabel('E-mail').fill(mail); await p.getByRole('button', {name: 'Spremi'}).click() };
    await dodaj('Petar Novi', 'Petar@Pituro.example'); await p.getByText('petar@pituro.example').first().waitFor();
    await p.getByRole('button', {name: 'Zatvori'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    await dodaj('Opet Petar', 'petar@pituro.example'); await p.getByText('Ta osoba je već dodana.').waitFor();
    await p.getByRole('button', {name: 'Zatvori'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    await p.getByRole('link', {name: /Petar Novi/}).click(); await p.getByRole('button', {name: 'Ukloni iz firme'}).click(); await p.getByRole('button', {name: 'Da, ukloni'}).click();
    await p.locator('dialog').waitFor({state: 'detached'}); await p.getByText('Uklonjeni').click();
    await p.locator('details').getByRole('button', {name: 'Vrati'}).click();
    await p.getByRole('link', {name: /Petar Novi/}).waitFor();
    await p.close();
  }),
  test('natrag zatvara otvoreni posao, a ne aplikaciju', async () => {
    const p = await nova(); await nav(p, 'Poslovi'); await p.locator('a.posao').first().click(); await p.locator('dialog').waitFor();
    await p.goBack(); await p.locator('dialog').waitFor({state: 'detached'}); await p.getByRole('heading', {name: 'Poslovi', level: 1}).waitFor();
    await p.locator('a.posao').first().click(); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({state: 'detached'});
    await p.close();
  }),
  test('brisanje traži potvrdu s imenom klijenta', async () => {
    const p = await nova(); await nav(p, 'Poslovi'); const ime = await p.locator('a.posao b').first().textContent();
    await p.locator('a.posao').first().click(); await p.locator('dialog').getByRole('link', {name: 'Uredi'}).click();
    await p.getByRole('button', {name: 'Obriši posao'}).click(); await p.getByText(`Obrisati posao „${ime}”?`).waitFor();
    await p.getByRole('button', {name: 'Da, obriši'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    assert.equal(await p.locator('a.posao').filter({hasText: ime}).count(), 0);
    await p.close();
  }),
  ...[360, 390, 768, 1360].map(w => test('nema vodoravnog pomicanja, dodir 44 px: ' + w, async () => {
    const p = await nova(w, w > 700 ? 800 : 780);
    const mjeri = async gdje => {
      const r = await p.evaluate(() => ({x: document.documentElement.scrollWidth - innerWidth,
        mali: [...document.querySelectorAll('a,button,select,input:not([type=checkbox]):not([type=radio]),textarea,summary')].filter(e => e.offsetParent && !e.closest('.mreza')).map(e => [e.getBoundingClientRect(), e]).filter(([r]) => r.height < 43.5).map(([r, e]) => (e.textContent || e.name).trim().slice(0, 20) + ' ' + Math.round(r.height))}));
      assert.ok(r.x <= 0, gdje + ' širi za ' + r.x); assert.deepEqual(r.mali, [], gdje);
    };
    await mjeri('tjedan'); await p.getByRole('button', {name: 'Mjesec'}).click(); await mjeri('mjesec');
    for (const v of ['Poslovi', 'Upiti', 'Ljudi']) { await nav(p, v); await p.getByRole('heading', {name: v, level: 1}).waitFor(); await mjeri(v) }
    await nav(p, 'Poslovi'); await p.locator('a.posao').first().click(); await mjeri('posao'); await p.locator('dialog').getByRole('link', {name: 'Uredi'}).click(); await p.getByLabel('Klijent').waitFor(); await mjeri('obrazac');
    await p.close();
  }))
]);
if (greske.length) { lose++; console.log('PAD  greške u konzoli', [...new Set(greske)]) }
console.log(`${ok} prošlo, ${lose} palo`);
await b.close(); posl.stani(); process.exit(lose ? 1 : 0);
