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
  await p.goto(posl.url); await p.getByRole('navigation').waitFor();
  return p;
};
const test = async (ime, f) => { try { await f(); ok++; console.log('ok   ' + ime) } catch (e) { lose++; console.log('PAD  ' + ime + '\n     ' + String(e.message).split('\n').slice(0, 6).join('\n     ')) } };
const nav = (p, ime) => p.getByRole('navigation').getByRole('link', {name: ime}).click();
const sviPoslovi = async p => { await p.getByRole('link', {name: 'Traži po svim poslovima'}).click(); await p.getByRole('heading', {name: 'Svi poslovi', level: 1}).waitFor() };
const clan = (p, ime) => p.locator('dialog .ekipa label').filter({hasText: ime});
const D = danas();

await Promise.all([
  test('ogledni podaci su jasno označeni', async () => { const p = await nova(); await p.getByText('Ogledna verzija').waitFor(); await p.close() }),
  test('novi posao dvostrukim dodirom: jedan posao, vidi se u rasporedu', async () => {
    const p = await nova();
    await p.getByRole('link', {name: 'Novi posao'}).click();
    await p.getByLabel('Klijent').fill('Proba Probić'); await p.getByLabel('Početak').fill(D);
    await p.getByRole('button', {name: 'Spremi'}).dblclick();
    await p.locator('dialog').waitFor({state: 'detached'});
    assert.equal(await p.getByRole('link', {name: /Proba Probić/}).count(), 1);
    await sviPoslovi(p);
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
  test('zauzeta osoba se ne može odabrati, ni promjenom dana', async () => {
    const p = await nova();
    await p.getByRole('link', {name: 'Novi posao'}).click(); await p.getByLabel('Klijent').fill('Drugi posao');
    assert.equal(await p.getByLabel('Početak').inputValue(), D, 'ponuđen je odabrani dan');
    const marko = clan(p, 'Marko'), ivan = clan(p, 'Ivan');
    assert.ok(await marko.locator('input').isDisabled()); assert.match(await marko.innerText(), /Radi: Kuća Babić/);
    await marko.click({force: true}); assert.ok(!await marko.locator('input').isChecked());
    await ivan.click(); assert.ok(await ivan.locator('input').isChecked());
    await p.getByLabel('Početak').fill(dodajDane(D, 2));
    await p.getByText(/Ivan: već je na poslu „Stan Jurić”/).waitFor();
    await p.getByRole('button', {name: 'Spremi'}).click(); assert.equal(await p.locator('dialog').count(), 1, 'ne sprema se');
    assert.equal(await p.evaluate(() => document.activeElement.value), 'ivan@pituro.example');
    await ivan.click(); assert.ok(await ivan.locator('input').isDisabled(), 'kad se makne, više se ne može vratiti');
    await p.getByRole('button', {name: 'Spremi'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    // na svom poslu osoba nije u sukobu sama sa sobom
    await p.goto(posl.url + '#svi--uredi--o3'); await p.getByLabel('Klijent').waitFor(); assert.ok(await clan(p, 'Marko').locator('input').isEnabled());
    await p.close();
  }),
  test('poništena oznaka ne smije nekoga staviti na dva posla', async () => {
    const p = await nova(); await p.goto(posl.url + '#raspored--posao--o3'); await p.locator('dialog').getByRole('button', {name: 'Gotovo'}).click(); await p.locator('dialog').getByRole('button', {name: 'Zatvori'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    await p.getByRole('link', {name: 'Novi posao'}).click(); await p.getByLabel('Klijent').fill('Hitno'); await clan(p, 'Marko').click(); await p.getByRole('button', {name: 'Spremi'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
    await p.locator('a.posao').filter({hasText: 'Kuća Babić'}).first().click(); await p.locator('dialog footer').getByRole('button', {name: 'Poništi'}).click();
    await p.getByText(/Marko: već je na poslu „Hitno”/).waitFor(); await p.locator('dialog footer').getByRole('button', {name: 'Poništi'}).waitFor();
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
    await sviPoslovi(p);
    assert.equal(await p.getByRole('link', {name: /onerror/}).count(), 1);
    assert.equal(await p.evaluate(() => window.XSS), undefined); assert.equal(await p.locator('main img').count(), 0);
    await p.close();
  }),
  test('radnikov zaslon: samo njegovi poslovi, bez izbornika i biranja', async () => {
    const p = await nova(); await p.getByRole('link', {name: 'Što vidi radnik?'}).click(); await p.getByRole('heading', {name: 'Bok, Marko'}).waitFor();
    assert.equal(await p.getByRole('navigation').count(), 0); assert.equal(await p.getByRole('button', {name: /Tjedan|Mjesec/}).count(), 0); assert.equal(await p.getByRole('link', {name: /Novi posao|Uredi|Upiti|Moj račun/}).count(), 0);
    const t = await p.locator('main').innerText(); assert.match(t, /Kuća Babić/); assert.match(t, /Stan Jurić/); assert.doesNotMatch(t, /Ured Kvarta|Stan Matić|Salon Lana|Petra/);
    await p.getByRole('button', {name: 'Gotovo: Kuća Babić'}).click(); await p.getByText('Danas nemate poslova.').waitFor();
    await p.locator('#poruke').getByRole('button', {name: 'Poništi'}).click(); await p.getByRole('button', {name: 'Gotovo: Kuća Babić'}).waitFor();
    await p.getByRole('link', {name: 'Natrag'}).click(); await p.getByRole('heading', {name: 'Ljudi', level: 1}).waitFor();
    await p.close();
  }),
  test('ljudi: dodavanje, isti e-mail, uklanjanje i vraćanje', async () => {
    const p = await nova(); await nav(p, 'Ljudi');
    const dodaj = async (ime, mail) => { await p.getByRole('link', {name: 'Dodaj osobu'}).click(); await p.getByLabel('Ime i prezime').fill(ime); await p.getByLabel('E-mail').fill(mail); await p.getByRole('button', {name: 'Spremi'}).click() };
    await p.getByRole('link', {name: 'Dodaj osobu'}).click(); assert.equal(await p.locator('.boje :checked').getAttribute('value'), 'ruzicasta', 'prva slobodna boja'); await p.getByRole('button', {name: 'Zatvori'}).click(); await p.locator('dialog').waitFor({state: 'detached'});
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
    const p = await nova(); await sviPoslovi(p); await p.locator('a.posao').first().click(); await p.locator('dialog').waitFor();
    await p.goBack(); await p.locator('dialog').waitFor({state: 'detached'}); await p.getByRole('heading', {name: 'Svi poslovi', level: 1}).waitFor();
    await p.locator('a.posao').first().click(); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({state: 'detached'});
    await p.close();
  }),
  test('brisanje traži potvrdu s imenom klijenta', async () => {
    const p = await nova(); await sviPoslovi(p); const ime = await p.locator('a.posao b').first().textContent();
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
        mali: [...document.querySelectorAll('a,button,select,input:not([type=checkbox]),textarea,summary')].filter(e => e.offsetParent && !e.closest('.mreza')).map(e => [e.getBoundingClientRect(), e]).filter(([r]) => r.height < 43.5).map(([r, e]) => (e.textContent || e.name).trim().slice(0, 20) + ' ' + Math.round(r.height))}));
      assert.ok(r.x <= 0, gdje + ' širi za ' + r.x); assert.deepEqual(r.mali, [], gdje);
    };
    await mjeri('tjedan'); await p.getByRole('button', {name: 'Mjesec', exact: true}).click(); await mjeri('mjesec');
    for (const v of ['Upiti', 'Ljudi']) { await nav(p, v); await p.getByRole('heading', {name: v, level: 1}).waitFor(); await mjeri(v) }
    await sviPoslovi(p); await p.locator('a.posao').first().click(); await mjeri('posao'); await p.locator('dialog').getByRole('link', {name: 'Uredi'}).click(); await p.getByLabel('Klijent').waitFor(); await mjeri('obrazac');
    for (const [a, n] of [['#ljudi--osoba--marko%40pituro.example', 'osoba'], ['#kao--tko--marko%40pituro.example', 'radnik']]) { await p.goto(posl.url + a); await p.getByRole('heading', {name: /Marko/}).waitFor(); await mjeri(n) }
    await p.close();
  }))
]);
if (greske.length) { lose++; console.log('PAD  greške u konzoli', [...new Set(greske)]) }
console.log(`${ok} prošlo, ${lose} palo`);
await b.close(); posl.stani(); process.exit(lose ? 1 : 0);
