import {h, ik, polje, pokaziGreske, podaci, prati, poruka} from './dom.js';
import {danas, dodajDane, raspon, ispravan} from './datumi.js';
import {STATUSI, statusZa, sukobi, provjeriPosao, upitUPosao, telLink, kartaLink, NAJVISE} from './pravila.js';
import {kartica} from './kalendar.js';

const vid = {trazi: '', status: 'aktivni'};
const FILTRI = [['aktivni', 'Aktivni'], ...STATUSI.map(s => [s.id, s.naziv]), ['svi', 'Svi']];

export const poslovi = ctx => {
  const popis = h('div.popis');
  const puni = () => {
    const q = vid.trazi.trim().toLocaleLowerCase('hr');
    const nadeni = ctx.stanje.poslovi.filter(p => vid.status === 'svi' || (vid.status === 'aktivni' ? p.status !== 'gotovo' : p.status === vid.status))
      .filter(p => !q || [p.klijent, p.adresa, p.opis, p.telefon, ...p.ljudi.map(ctx.ime)].join(' ').toLocaleLowerCase('hr').includes(q))
      .sort((a, b) => vid.status === 'gotovo' ? b.do.localeCompare(a.do) : a.od.localeCompare(b.od));
    popis.replaceChildren(...nadeni.length ? nadeni.map(p => kartica(ctx, p, {put: 'poslovi'})) : [h('p.prazno.veliko', !ctx.stanje.poslovi.length ? (ctx.moze('uredi') ? 'Još nema poslova. Dodajte prvi ili pretvorite upit u posao.' : 'Još nema poslova.') : 'Nijedan posao ne odgovara odabiru.')]);
  };
  puni();
  return [
    ctx.zaglavlje('Poslovi', ctx.moze('uredi') && h('a.gumb.zuti', {href: '#poslovi--uredi--novi'}, ik('plus'), 'Novi posao')),
    h('div.traka', h('label.trazi', h('span.sr', 'Traži posao'), ik('trazi'), h('input', {type: 'search', placeholder: 'Klijent, adresa ili osoba', value: vid.trazi, 'data-f': 'trazi', oninput: e => { vid.trazi = e.target.value; puni() }})),
      h('div.cipovi', {role: 'group', 'aria-label': 'Status'}, FILTRI.map(([id, n]) => h('button', {type: 'button', 'aria-pressed': String(vid.status === id), 'data-f': 'f-' + id, onclick: () => { vid.status = id; ctx.crtaj() }}, n)))),
    popis
  ];
};

const prije = new Map(); // stanje prije oznake, da „Poništi” vrati baš njega
const oznaciGotovo = (ctx, p) => {
  prije.set(p.id, p.status);
  prati(ctx.spremiste.izmijeni('poslovi', p.id, {status: 'gotovo', gotovoTko: ctx.ja.id}), 'Posao je označen kao gotov.');
};

export const posaoPanel = (ctx, id) => {
  const p = ctx.stanje.poslovi.find(x => x.id === id);
  if (!p) return {naslov: 'Posao', sadrzaj: h('p', ctx.stanje.ucitano.has('poslovi') ? 'Ovaj posao više ne postoji.' : 'Učitavanje…')};
  const tel = telLink(p.telefon), karta = kartaLink(p.adresa), uredi = ctx.moze('uredi');
  const mojaOznaka = p.status === 'gotovo' && (uredi || p.gotovoTko === ctx.ja.id);
  const s = sukobi(ctx.stanje.poslovi, p);
  return {naslov: p.klijent, sadrzaj: h('div.detalj',
    h('p.redak', h('span.znak.' + p.status, p.status === 'gotovo' && ik('kvacica'), statusZa(p.status).naziv), h('b', raspon(p.od, p.do))),
    (tel || karta) && h('div.akcije', tel && h('a.gumb.crni', {href: tel}, ik('telefon'), p.telefon), karta && h('a.gumb', {href: karta, target: '_blank', rel: 'noopener'}, ik('karta'), 'Otvori kartu')),
    h('dl', p.adresa && [h('dt', 'Adresa'), h('dd', p.adresa)], h('dt', 'Ljudi'), h('dd', p.ljudi.length ? h('ul.ljudi', p.ljudi.map(o => h('li', ctx.ime(o), ctx.osoba(o)?.aktivan === false && h('em', ' više nije u firmi')))) : 'Nitko nije dodijeljen'),
      p.opis && [h('dt', 'Opis'), h('dd.opis', p.opis)], p.status === 'gotovo' && p.gotovoTko && [h('dt', 'Gotovim označio/la'), h('dd', ctx.ime(p.gotovoTko))]),
    s.map(x => h('p.sukob', ik('paznja'), `${ctx.ime(x.osoba)} je istih dana i na poslu „${x.posao.klijent}” (${raspon(x.posao.od, x.posao.do)}).`))),
  dno: [p.status !== 'gotovo' ? h('button.gumb.zuti', {type: 'button', 'data-f': 'gotovo', onclick: () => oznaciGotovo(ctx, p)}, ik('kvacica'), 'Označi gotovim')
    : mojaOznaka && h('button.gumb', {type: 'button', 'data-f': 'ponisti', onclick: () => prati(ctx.spremiste.izmijeni('poslovi', p.id, {status: prije.get(p.id) || 'u-tijeku', gotovoTko: ''}), 'Oznaka je poništena.')}, ik('vrati'), 'Poništi'),
  uredi && h('a.gumb', {href: `#${ctx.put}--uredi--${encodeURIComponent(p.id)}`, 'data-zamijeni': true}, ik('uredi'), 'Uredi')]};
};

export const posaoObrazac = (ctx, id, upitId) => {
  const upit = upitId && ctx.stanje.upiti.find(u => u.id === upitId), stari = !upitId && ctx.stanje.poslovi.find(p => p.id === id);
  if (upitId && !upit || !upitId && id !== 'novi' && !stari) return {naslov: 'Posao', sadrzaj: h('p', 'Ovaj zapis više ne postoji.')};
  const p = upit ? upitUPosao(upit) : stari || {klijent: '', telefon: '', adresa: '', opis: '', od: '', do: '', ljudi: [], status: 'dogovoreno'};
  const odabrani = new Set(p.ljudi), izbor = ctx.stanje.ljudi.filter(o => o.aktivan || odabrani.has(o.id));
  const upozorenje = h('div', {role: 'status'});
  const provjeri = () => {
    const d = podaci(f), do_ = d.do || d.od;
    const s = ispravan(d.od) && ispravan(do_) ? sukobi(ctx.stanje.poslovi, {id: stari?.id, od: d.od, do: do_, ljudi: new FormData(f).getAll('ljudi')}) : [];
    upozorenje.replaceChildren(...s.map(x => h('p.sukob', ik('paznja'), `${ctx.ime(x.osoba)}: već je na poslu „${x.posao.klijent}” (${raspon(x.posao.od, x.posao.do)}).`)));
  };
  let poslano = false;
  const f = h('form', {id: 'obrazac', novalidate: true, onchange: provjeri, onsubmit: e => {
    e.preventDefault(); if (poslano) return;
    const {greske, posao} = provjeriPosao({...podaci(f), ljudi: new FormData(f).getAll('ljudi'), upit: p.upit});
    pokaziGreske(f, greske); if (Object.keys(greske).length) return;
    poslano = true;
    posao.gotovoTko = posao.status === 'gotovo' ? stari?.gotovoTko || ctx.ja.id : '';
    const novo = upit ? ctx.spremiste.pretvori(upit.id, posao) : stari ? ctx.spremiste.izmijeni('poslovi', stari.id, posao) : ctx.spremiste.novi('poslovi', posao);
    prati(novo, upit ? 'Upit je sada posao.' : stari ? 'Promjene su spremljene.' : 'Posao je dodan.');
    ctx.zatvori();
  }},
  polje('Klijent', 'klijent', {value: p.klijent, autocomplete: 'off', maxlength: NAJVISE.klijent}),
  h('div.dva', polje('Početak', 'od', {vrsta: 'date', value: p.od}), polje('Kraj', 'do', {vrsta: 'date', value: p.do, savjet: 'Prazno znači jedan dan.'})),
  h('fieldset.osobe', h('legend', 'Ljudi'), izbor.map(o => h('label', h('input', {type: 'checkbox', name: 'ljudi', value: o.id, checked: odabrani.has(o.id)}), h('span', o.ime, !o.aktivan && ' (više nije u firmi)')))),
  upozorenje,
  h('div.dva', polje('Telefon', 'telefon', {vrsta: 'tel', value: p.telefon, autocomplete: 'off', maxlength: NAJVISE.telefon}), polje('Adresa', 'adresa', {value: p.adresa, autocomplete: 'off', maxlength: NAJVISE.adresa})),
  polje('Opis radova', 'opis', {redova: 4, value: p.opis, maxlength: NAJVISE.opis}),
  stari && h('fieldset.stat', h('legend', 'Status'), STATUSI.map(s => h('label', h('input', {type: 'radio', name: 'status', value: s.id, checked: p.status === s.id}), h('span', s.naziv)))),
  stari && brisanje(ctx, stari));
  queueMicrotask(provjeri);
  return {naslov: upit ? 'Novi posao iz upita' : stari ? 'Uredi posao' : 'Novi posao', sadrzaj: f, obrazac: true, dno: [h('button.gumb.zuti', {type: 'submit', form: 'obrazac'}, 'Spremi'), h('button.gumb', {type: 'button', onclick: ctx.zatvori}, 'Odustani')]};
};

const brisanje = (ctx, p) => {
  const okvir = h('div.brisanje');
  const pitaj = () => { okvir.replaceChildren(h('p', `Obrisati posao „${p.klijent}”? Ovo se ne može vratiti.`), h('div.akcije', h('button.gumb.crveni', {type: 'button', onclick: () => { prati(ctx.spremiste.obrisi('poslovi', p.id), 'Posao je obrisan.'); ctx.zatvori() }}, 'Da, obriši'), h('button.gumb', {type: 'button', onclick: mirno}, 'Ne, zadrži'))); okvir.querySelector('button').focus() };
  const mirno = () => okvir.replaceChildren(h('button.gumb.tekst', {type: 'button', onclick: pitaj}, ik('brisi'), 'Obriši posao'));
  mirno(); return okvir;
};
