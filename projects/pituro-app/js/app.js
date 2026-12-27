import {h, ik, logo, poruka, smjestiPoruke} from './dom.js';
import {smije} from './pravila.js';
import postavke from './postavke.js';
import {raspored} from './raspored.js';
import {svi, posaoPanel, posaoObrazac} from './poslovi.js';
import {moj} from './moj.js';
import {upiti, upitObrazac} from './upiti.js';
import {ljudi, osobaObrazac} from './ljudi.js';

// Pogledi i prozori: što se crta i koje dopuštenje traži. Isto čuvaju i pravila baze.
const POGLEDI = {raspored: ['Raspored', raspored, 'uredi'], upiti: ['Upiti', upiti, 'uredi'], ljudi: ['Ljudi', ljudi, 'ljudi'], svi: ['Svi poslovi', svi, 'uredi'], kao: ['Pregled', moj, 'prikaz'], moj: ['Moji poslovi', c => moj(c)]};
const PANELI = {posao: [posaoPanel, 'uredi'], uredi: [posaoObrazac, 'uredi'], pretvori: [(c, id) => posaoObrazac(c, 'novi', id), 'uredi'], 'novi-upit': [upitObrazac, 'uredi'], osoba: [osobaObrazac, 'ljudi'], racun: [c => racun(c)]};
const app = document.getElementById('app');
const stanje = {sesija: {stanje: 'ucitavanje'}, ljudi: [], poslovi: [], upiti: [], ucitano: new Set()};
let spremiste, stani = [], dijalog = null, prijava, iznutra = false, instaliraj = null;
let osvjezi, osigurac; // ako okvir ne dopušta „natrag”, prozor se zatvori i bez njega

const smijem = r => !r || smije(stanje.sesija.ja?.uloga, r);
const ruta = () => {
  const [pogled, panel, id] = location.hash.slice(1).split('--'), P = POGLEDI[pogled], W = PANELI[panel], uredi = smijem('uredi');
  return {pogled: !uredi ? 'moj' : P && pogled !== 'moj' && smijem(P[2]) ? pogled : 'raspored', panel: W && smijem(W[1]) ? panel : null, id: id && decodeURIComponent(id)};
};
const ucitano = () => stanje.ucitano.size >= (smijem('uredi') ? 3 : 2);
const osoba = id => stanje.ljudi.find(o => o.id === id);
const ctx = {
  stanje, osoba, get spremiste() { return spremiste }, get ja() { return stanje.sesija.ja }, get put() { return ruta().pogled },
  ime: id => osoba(id)?.ime || String(id).split('@')[0],
  moze: smijem,
  crtaj: () => crtaj(),
  zatvori() { const {pogled} = ruta(), van = () => ruta().panel && location.replace('#' + pogled);
    if (iznutra) { iznutra = false; history.back(); osigurac = setTimeout(van, 400) } else van();
  },
  zaglavlje: (naslov, {pod, desno, ispod} = {}) => h('header.vrh', h('div.naslovi', h('div', h('h1', naslov), pod && h('p', pod)), desno), ispod)
};

const okvir = () => {
  const {pogled, id} = ruta(), novih = stanje.upiti.filter(u => u.status === 'novi').length, kao = pogled === 'kao';
  const [vrh, ...ostalo] = ucitano() ? POGLEDI[pogled][1](ctx, id) : [null, h('p.ceka', 'Učitavanje…')];
  const izbornik = kao || pogled === 'moj' ? [] : ['raspored', 'upiti', 'ljudi'].filter(k => smijem(POGLEDI[k][2]));
  return [
    kao ? h('div.ogled', h('p', h('b', 'Pregled. '), `Ovo na svom mobitelu vidi ${ctx.ime(id)}.`), h('a.gumb.mali', {href: '#ljudi'}, 'Natrag')) :
      spremiste.ogled && h('div.ogled', h('p', h('b', 'Ogledna verzija. '), 'Podaci su izmišljeni i ne spremaju se.'), h('a.gumb.mali', {href: '#kao--tko--' + encodeURIComponent(spremiste.primjer)}, 'Što vidi radnik?')),
    h('div.vrpca', h('a.dom', {href: '#raspored', 'aria-label': 'Pituro, raspored'}, logo()),
      izbornik.length > 0 && h('nav', {'aria-label': 'Glavni izbornik', style: `--n:${izbornik.length}`}, izbornik.map(k => h('a', {href: '#' + k, 'data-f': 'n-' + k, 'aria-current': k === pogled || pogled === 'svi' && k === 'raspored' ? 'page' : null}, ik(k === 'raspored' ? 'kalendar' : k), h('span', POGLEDI[k][0]), k === 'upiti' && novih > 0 && h('span.broj', {'aria-label': `, novih: ${novih}`}, novih)))),
      !kao && h('div.alati', izbornik.length > 0 && h('a.kv', {href: '#svi', 'aria-label': 'Traži po svim poslovima'}, ik('trazi')), h('a.kv', {href: `#${pogled}--racun`, 'aria-label': 'Moj račun'}, ik('racun')))),
    h('main', vrh, h('div.sadrzaj', ostalo))
  ];
};

/** Ponovno crtanje čuva fokus, otvorene odlomke i položaj. */
let zadnjiPogled;
const crtaj = () => {
  const {pogled, id} = ruta(), ovaj = pogled === 'kao' ? 'kao' + id : pogled;
  if (stanje.sesija.stanje !== 'prijavljen') {
    zadnjiPogled = null;
    if (dijalog) { dijalog.close(); smjestiPoruke(); dijalog.remove(); dijalog = null } app.className = '';
    const e = prijava?.(stanje.sesija); if (e && app.firstChild !== e) app.replaceChildren(e);
    return;
  }
  const a = document.activeElement, f = app.contains(a) && a.dataset?.f, kraj = f && a.selectionStart, otvoreni = [...app.querySelectorAll('details[open]')].map(d => d.dataset.o), isti = zadnjiPogled === ovaj, y = scrollY;
  app.className = 'unutra p-' + (pogled === 'kao' ? 'moj' : pogled);
  app.replaceChildren(...okvir().filter(Boolean));
  app.querySelectorAll('details').forEach(d => { d.open = isti && otvoreni.includes(d.dataset.o) });
  if (f) { const e = app.querySelector(`[data-f="${CSS.escape(f)}"]`); e?.focus({preventScroll: true}); if (kraj != null && e?.setSelectionRange && e.type !== 'date') try { e.setSelectionRange(kraj, kraj) } catch { /* polje bez označavanja */ } }
  scrollTo({top: isti ? y : 0, behavior: 'instant'});
  if (!isti) document.title = POGLEDI[pogled][0] + ' | Pituro';
  zadnjiPogled = ovaj;
};

const crtajPanel = (promjenaRute = false) => {
  const r = ruta();
  if (!r.panel || stanje.sesija.stanje !== 'prijavljen') { if (dijalog) { const d = dijalog; dijalog = null; d.close(); smjestiPoruke(); d.remove() } return }
  if (!ucitano()) return;
  const kljuc = r.panel + '/' + r.id, stari = dijalog?.dataset.kljuc === kljuc;
  if (stari && 'obrazac' in dijalog.dataset) return void osvjezi?.(); // ne diraj ono što netko upravo piše, samo ponovno provjeri tko je slobodan
  const {naslov, sadrzaj, dno, obrazac} = PANELI[r.panel][0](ctx, r.id), gumbi = [dno].flat().filter(Boolean);
  const f = stari && document.activeElement?.dataset?.f;
  const unutra = [h('header', h('h2', {id: 'dn', tabindex: '-1'}, naslov), h('button.kv', {type: 'button', 'aria-label': 'Zatvori', onclick: ctx.zatvori}, ik('x'))), h('div.tijelo', sadrzaj), gumbi.length > 0 && h('footer', gumbi)].filter(Boolean);
  if (stari) { dijalog.replaceChildren(...unutra); smjestiPoruke(); if (f || !dijalog.contains(document.activeElement)) (f && dijalog.querySelector(`[data-f="${f}"]`) || dijalog.querySelector('h2')).focus({preventScroll: true}); return }
  if (dijalog) { dijalog.close(); smjestiPoruke(); dijalog.remove() }
  osvjezi = typeof obrazac === 'function' ? obrazac : null;
  const d = dijalog = h('dialog', {'aria-labelledby': 'dn', 'data-kljuc': kljuc, 'data-obrazac': !!obrazac, oncancel: e => { e.preventDefault(); ctx.zatvori() }, onclick: e => { if (e.target === d && !obrazac) ctx.zatvori() }}, unutra);
  document.body.append(d); d.showModal(); smjestiPoruke(); d.querySelector('h2').focus({preventScroll: true});
};

addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
  if ('zamijeni' in a.dataset) { e.preventDefault(); location.replace(a.getAttribute('href')) } else iznutra = a.getAttribute('href').includes('--');
});
addEventListener('hashchange', () => { clearTimeout(osigurac); if (!ruta().panel) iznutra = false; const {pogled, id} = ruta(); if (zadnjiPogled !== (pogled === 'kao' ? 'kao' + id : pogled)) crtaj(); crtajPanel(true) });
matchMedia('(min-width:1000px)').addEventListener('change', () => crtaj());
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instaliraj = e });

const racun = c => {
  const samostalno = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return {naslov: 'Moj račun', sadrzaj: h('div.detalj', h('p.mail', h('span', 'Prijavljeni ste kao'), h('b', c.ja.ime), h('span', c.ja.id)),
    !samostalno && h('section.instalacija', h('h3', ik('mobitel'), 'Dodajte aplikaciju na početni zaslon'), spremiste.ogled && h('p.prazno', 'Vrijedi za pravu aplikaciju, kad dobije svoju adresu.'),
      instaliraj ? h('button.gumb.glavni', {type: 'button', onclick: () => { instaliraj.prompt(); instaliraj = null }}, 'Instaliraj aplikaciju') :
        h('ul', h('li', h('b', 'iPhone: '), 'otvorite u Safariju, dodirnite Dijeli pa „Dodaj na početni zaslon”.'), h('li', h('b', 'Android: '), 'otvorite u Chromeu, dodirnite izbornik ⋮ pa „Dodaj na početni zaslon”.'), h('li', h('b', 'Računalo: '), 'u Chromeu ili Edgeu kliknite ikonu za instalaciju u adresnoj traci.')))),
  dno: !spremiste.ogled && h('button.gumb', {type: 'button', onclick: () => { ctx.zatvori(); spremiste.odjava() }}, ik('odjava'), 'Odjava')};
};

const pokreni = async () => {
  if (postavke) { const m = await import('./spremiste-baza.js'); spremiste = m.baza(postavke); prijava = (await import('./prijava.js')).prijava(spremiste) }
  else spremiste = (await import('./spremiste-ogled.js')).ogledno();
  let tko;
  spremiste.naSesiju(s => {
    stanje.sesija = s;
    const novi = s.stanje === 'prijavljen' ? smijem('uredi') ? 'uredi' : 'radnik' : null; // promjena dopuštenja mijenja i podatke koje osoba smije čitati
    if (novi !== tko) {
      tko = novi; stani.forEach(f => f()); stani = [];
      Object.assign(stanje, {ljudi: [], poslovi: [], upiti: []}); stanje.ucitano.clear();
      if (novi) stani = (novi === 'uredi' ? ['ljudi', 'poslovi', 'upiti'] : ['ljudi', 'poslovi']).map(k => spremiste.slusaj(k, popis => { stanje[k] = popis; stanje.ucitano.add(k); crtaj(); crtajPanel() }, e => { console.warn(k, e); setTimeout(() => stanje.sesija.stanje === 'prijavljen' && poruka('Podaci se trenutačno ne mogu učitati. Otvorite aplikaciju ponovno.', {greska: true}), 1500) }, novi === 'radnik' && k === 'poslovi' ? s.ja.id : undefined));
    }
    crtaj(); crtajPanel();
  });
};
if (postavke && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Rad bez interneta nije uključen', e));
pokreni().catch(e => { console.error(e); app.replaceChildren(h('p.ceka', 'Aplikacija se nije učitala. Provjerite internet pa otvorite ponovno.')) });
