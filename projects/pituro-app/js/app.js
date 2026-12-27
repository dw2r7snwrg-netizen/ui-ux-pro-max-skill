import {h, ik, logo, poruka, smjestiPoruke} from './dom.js';
import {smije} from './pravila.js';
import postavke from './postavke.js';
import {kalendar} from './kalendar.js';
import {poslovi, posaoPanel, posaoObrazac} from './poslovi.js';
import {upiti, upitObrazac} from './upiti.js';
import {ljudi, osobaObrazac} from './ljudi.js';

const POGLEDI = {kalendar: ['Kalendar', kalendar], poslovi: ['Poslovi', poslovi], upiti: ['Upiti', upiti], ljudi: ['Ljudi', ljudi]};
const PANELI = {posao: posaoPanel, uredi: posaoObrazac, pretvori: (c, id) => posaoObrazac(c, 'novi', id), 'novi-upit': upitObrazac, osoba: osobaObrazac, racun: c => racun(c)};
const app = document.getElementById('app');
const stanje = {sesija: {stanje: 'ucitavanje'}, ljudi: [], poslovi: [], upiti: [], ucitano: new Set()};
let spremiste, stani = [], dijalog = null, prijava, iznutra = false, instaliraj = null;
let osigurac; // ako okvir ne dopušta „natrag”, prozor se zatvori i bez njega

const ruta = () => { const [pogled, panel, id] = location.hash.slice(1).split('--'); return {pogled: POGLEDI[pogled] ? pogled : 'kalendar', panel: PANELI[panel] ? panel : null, id: id && decodeURIComponent(id)} };
const osoba = id => stanje.ljudi.find(o => o.id === id);
const ctx = {
  stanje, osoba, get spremiste() { return spremiste }, get ja() { return stanje.sesija.ja }, get put() { return ruta().pogled },
  ime: id => osoba(id)?.ime || String(id).split('@')[0],
  moze: r => smije(stanje.sesija.ja?.uloga, r),
  crtaj: () => crtaj(),
  zatvori() { const {pogled} = ruta(), van = () => ruta().panel && location.replace('#' + pogled);
    if (iznutra) { iznutra = false; history.back(); osigurac = setTimeout(van, 400) } else van();
  },
  zaglavlje: (naslov, ...akcije) => h('header.vrh', h('h1', naslov), akcije)
};

const okvir = () => {
  const {pogled} = ruta(), novih = stanje.upiti.filter(u => u.status === 'novi').length;
  return [
    spremiste.ogled && h('div.ogled', h('p', h('b', 'Ogledna verzija.'), ' Podaci su izmišljeni i ne spremaju se.'), h('label', 'Gledaj kao', h('select', {'data-f': 'uloga', onchange: e => spremiste.gledajKao(e.target.value)}, [['vlasnik', 'Vlasnik'], ['voditelj', 'Voditelj'], ['radnik', 'Radnik']].map(([v, n]) => h('option', {value: v, selected: ctx.ja.uloga === v}, n))))),
    h('div.bok', h('a.dom', {href: '#kalendar', 'aria-label': 'Pituro, kalendar'}, logo()),
      h('nav', {'aria-label': 'Glavni izbornik'}, Object.entries(POGLEDI).map(([k, [n]]) => h('a', {href: '#' + k, 'data-f': 'n-' + k, 'aria-current': k === pogled ? 'page' : null}, ik(k), h('span', n), k === 'upiti' && novih > 0 && h('span.broj', {'aria-label': `, novih: ${novih}`}, novih)))),
      h('a.ja', {href: `#${pogled}--racun`, 'aria-label': 'Moj račun'}, ik('racun'), h('span', ctx.ja.ime))),
    h('main', {class: 'p-' + pogled}, stanje.ucitano.size < 3 ? h('p.ceka', 'Učitavanje…') : POGLEDI[pogled][1](ctx))
  ];
};

/** Ponovno crtanje čuva fokus, otvorene odlomke i položaj. */
let zadnjiPogled;
const crtaj = () => {
  const {pogled} = ruta();
  if (stanje.sesija.stanje !== 'prijavljen') {
    zadnjiPogled = null;
    if (dijalog) { dijalog.close(); smjestiPoruke(); dijalog.remove(); dijalog = null } app.className = '';
    const e = prijava?.(stanje.sesija); if (e && app.firstChild !== e) app.replaceChildren(e);
    return;
  }
  const a = document.activeElement, f = app.contains(a) && a.dataset?.f, kraj = f && a.selectionStart, otvoreni = [...app.querySelectorAll('details[open]')].map(d => d.dataset.o), isti = zadnjiPogled === pogled, y = scrollY;
  app.className = 'unutra' + (spremiste.ogled ? ' s-ogledom' : '');
  app.replaceChildren(...okvir().filter(Boolean));
  app.querySelectorAll('details').forEach(d => { d.open = isti && otvoreni.includes(d.dataset.o) });
  if (f) { const e = app.querySelector(`[data-f="${CSS.escape(f)}"]`); e?.focus({preventScroll: true}); if (kraj != null && e?.setSelectionRange && e.type !== 'date') try { e.setSelectionRange(kraj, kraj) } catch { /* polje bez označavanja */ } }
  scrollTo({top: isti ? y : 0, behavior: 'instant'});
  if (!isti) document.title = POGLEDI[pogled][0] + ' | Pituro';
  zadnjiPogled = pogled;
};

const crtajPanel = (promjenaRute = false) => {
  const r = ruta();
  if (!r.panel || stanje.sesija.stanje !== 'prijavljen') { if (dijalog) { const d = dijalog; dijalog = null; d.close(); smjestiPoruke(); d.remove() } return }
  if (stanje.ucitano.size < 3) return;
  const kljuc = r.panel + '/' + r.id, stari = dijalog?.dataset.kljuc === kljuc;
  if (stari && 'obrazac' in dijalog.dataset) return; // ne diraj ono što netko upravo piše
  const {naslov, sadrzaj, dno, obrazac} = PANELI[r.panel](ctx, r.id), gumbi = [dno].flat().filter(Boolean);
  const f = stari && document.activeElement?.dataset?.f;
  const unutra = [h('header', h('h2', {id: 'dn', tabindex: '-1'}, naslov), h('button.kv', {type: 'button', 'aria-label': 'Zatvori', onclick: ctx.zatvori}, ik('x'))), h('div.tijelo', sadrzaj), gumbi.length > 0 && h('footer', gumbi)].filter(Boolean);
  if (stari) { dijalog.replaceChildren(...unutra); smjestiPoruke(); if (f || !dijalog.contains(document.activeElement)) (f && dijalog.querySelector(`[data-f="${f}"]`) || dijalog.querySelector('h2')).focus({preventScroll: true}); return }
  if (dijalog) { dijalog.close(); smjestiPoruke(); dijalog.remove() }
  const d = dijalog = h('dialog', {'aria-labelledby': 'dn', 'data-kljuc': kljuc, 'data-obrazac': obrazac, oncancel: e => { e.preventDefault(); ctx.zatvori() }, onclick: e => { if (e.target === d && !obrazac) ctx.zatvori() }}, unutra);
  document.body.append(d); d.showModal(); smjestiPoruke(); d.querySelector('h2').focus({preventScroll: true});
};

addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
  if ('zamijeni' in a.dataset) { e.preventDefault(); location.replace(a.getAttribute('href')) } else iznutra = a.getAttribute('href').includes('--');
});
addEventListener('hashchange', () => { clearTimeout(osigurac); if (!ruta().panel) iznutra = false; if (zadnjiPogled !== ruta().pogled) crtaj(); crtajPanel(true) });
matchMedia('(min-width:1000px)').addEventListener('change', () => crtaj());
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instaliraj = e });

const racun = c => {
  const samostalno = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return {naslov: 'Moj račun', sadrzaj: h('div.detalj', h('p.mail', h('span', 'Prijavljeni ste kao'), h('b', c.ja.ime), h('span', c.ja.id)),
    !samostalno && h('section.instalacija', h('h3', ik('mobitel'), 'Dodajte aplikaciju na početni zaslon'), spremiste.ogled && h('p.prazno', 'Vrijedi za pravu aplikaciju, kad dobije svoju adresu.'),
      instaliraj ? h('button.gumb.zuti', {type: 'button', onclick: () => { instaliraj.prompt(); instaliraj = null }}, 'Instaliraj aplikaciju') :
        h('ul', h('li', h('b', 'iPhone: '), 'otvorite u Safariju, dodirnite Dijeli pa „Dodaj na početni zaslon”.'), h('li', h('b', 'Android: '), 'otvorite u Chromeu, dodirnite izbornik ⋮ pa „Dodaj na početni zaslon”.'), h('li', h('b', 'Računalo: '), 'u Chromeu ili Edgeu kliknite ikonu za instalaciju u adresnoj traci.')))),
  dno: !spremiste.ogled && h('button.gumb', {type: 'button', onclick: () => { ctx.zatvori(); spremiste.odjava() }}, ik('odjava'), 'Odjava')};
};

const pokreni = async () => {
  if (postavke) { const m = await import('./spremiste-baza.js'); spremiste = m.baza(postavke); prijava = (await import('./prijava.js')).prijava(spremiste) }
  else spremiste = (await import('./spremiste-ogled.js')).ogledno();
  let tko;
  spremiste.naSesiju(s => {
    stanje.sesija = s;
    const novi = s.stanje === 'prijavljen' ? 'da' : null;
    if (novi !== tko) {
      tko = novi; stani.forEach(f => f()); stani = [];
      Object.assign(stanje, {ljudi: [], poslovi: [], upiti: []}); stanje.ucitano.clear();
      if (novi) stani = ['ljudi', 'poslovi', 'upiti'].map(k => spremiste.slusaj(k, popis => { stanje[k] = popis; stanje.ucitano.add(k); crtaj(); crtajPanel() }, e => { console.warn(k, e); setTimeout(() => stanje.sesija.stanje === 'prijavljen' && poruka('Podaci se trenutačno ne mogu učitati. Otvorite aplikaciju ponovno.', {greska: true}), 1500) }));
    }
    crtaj(); crtajPanel();
  });
};
if (postavke && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Rad bez interneta nije uključen', e));
pokreni().catch(e => { console.error(e); app.replaceChildren(h('p.ceka', 'Aplikacija se nije učitala. Provjerite internet pa otvorite ponovno.')) });
