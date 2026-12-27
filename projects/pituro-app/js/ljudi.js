import {h, ik, krug, polje, pokaziGreske, podaci, prati, poruka} from './dom.js';
import {danas, raspon, uRasponu} from './datumi.js';
import {BOJE, bojaZa, slobodnaBoja, jeEmail, telLink} from './pravila.js';

const RED = ['vlasnik', 'voditelj', 'radnik'];
const buduci = (ctx, id) => ctx.stanje.poslovi.filter(p => p.status !== 'gotovo' && p.do >= danas() && p.ljudi.includes(id)).sort((a, b) => a.od.localeCompare(b.od));

const redak = (ctx, o) => {
  const [p] = buduci(ctx, o.id).filter(p => uRasponu(danas(), p.od, p.do)), tel = telLink(o.telefon);
  return h('div.osoba', h('a.glavno', {href: '#ljudi--osoba--' + encodeURIComponent(o.id)}, krug(o), h('span.podaci', h('b', o.ime), h('span', o.uloga === 'vlasnik' ? 'Vlasnik' : `${o.uloga === 'voditelj' ? 'Uređuje poslove. ' : ''}${p ? 'Danas: ' + p.klijent : 'Danas slobodno'}`))),
    tel && h('a.gumb.kv', {href: tel, 'aria-label': 'Nazovi: ' + o.ime}, ik('telefon')));
};
export const ljudi = ctx => {
  const po = [...ctx.stanje.ljudi].sort((a, b) => RED.indexOf(a.uloga) - RED.indexOf(b.uloga) || a.ime.localeCompare(b.ime, 'hr')), bivsi = po.filter(o => !o.aktivan), rade = po.filter(o => o.aktivan);
  return [
    ctx.zaglavlje('Ljudi', {pod: `U firmi: ${rade.length}`}),
    h('div.traka', h('a.gumb.glavni', {href: '#ljudi--osoba--nova'}, ik('plus'), 'Dodaj osobu')),
    h('div.osobe-p', rade.map(o => redak(ctx, o))),
    bivsi.length > 0 && h('details', {'data-o': 'bivsi'}, h('summary', `Uklonjeni (${bivsi.length})`), h('div.osobe-p', bivsi.map(o => h('div.osoba', h('div.glavno', h('span.podaci', h('b', o.ime), h('span', o.id))), h('button.gumb', {type: 'button', onclick: () => prati(ctx.spremiste.izmijeni('ljudi', o.id, {aktivan: true}), `${o.ime} opet ima pristup.`)}, ik('vrati'), 'Vrati')))))
  ];
};

const pozivnica = (ctx, o) => {
  const adresa = location.origin + location.pathname, tekst = `Pituro aplikacija: ${adresa}\nOtvorite poveznicu, odaberite „Prvi put ovdje” i upišite e-mail ${o.id}. Lozinku postavljate sami.`;
  const podijeli = async () => { try { if (navigator.share) await navigator.share({title: 'Pituro aplikacija', text: tekst}); else { await navigator.clipboard.writeText(tekst); poruka('Pozivnica je kopirana.') } } catch (e) { if (e.name !== 'AbortError') poruka('Dijeljenje nije uspjelo. Kopirajte poveznicu iz adresne trake.', {greska: true}) } };
  return h('div.pozivnica', h('p', h('b', o.ime), ' sada ima pristup s e-mailom ', h('b', o.id), '. Pošaljite osobi poveznicu, a lozinku postavlja sama.'), ctx.spremiste.ogled ? h('p.prazno', 'U pravoj aplikaciji ovdje šaljete pozivnicu porukom.') : h('button.gumb.glavni', {type: 'button', onclick: podijeli}, ik('dijeli'), 'Pošalji pozivnicu'));
};

export const osobaObrazac = (ctx, id) => {
  const nova = id === 'nova', o = nova ? {ime: '', telefon: '', uloga: 'radnik', boja: slobodnaBoja(ctx.stanje.ljudi)} : ctx.osoba(id);
  if (!o) return {naslov: 'Osoba', sadrzaj: h('p', 'Ova osoba nije na popisu.')};
  const vlasnik = o.uloga === 'vlasnik', ostaje = nova ? [] : buduci(ctx, o.id);
  let poslano = false;
  const okvir = h('div');
  const f = h('form', {id: 'obrazac', novalidate: true, onsubmit: e => {
    e.preventDefault(); if (poslano) return;
    const d = podaci(f), greske = {}, mail = (d.email || '').trim().toLowerCase(), ime = d.ime.trim();
    if (!ime) greske.ime = 'Upišite ime.';
    if (nova && !jeEmail(mail)) greske.email = 'Upišite ispravan e-mail.';
    else if (nova && ctx.osoba(mail)) greske.email = ctx.osoba(mail).aktivan ? 'Ta osoba je već dodana.' : 'Ta osoba je među uklonjenima. Vratite je s popisa.';
    pokaziGreske(f, greske); if (Object.keys(greske).length) return;
    poslano = true;
    const dio = {ime, telefon: d.telefon.trim(), uloga: vlasnik ? 'vlasnik' : d.uredi ? 'voditelj' : 'radnik', boja: d.boja};
    if (!nova) { prati(ctx.spremiste.izmijeni('ljudi', o.id, dio), 'Promjene su spremljene.'); return ctx.zatvori() }
    prati(ctx.spremiste.novi('ljudi', {...dio, aktivan: true}, mail), `${ime} je na popisu.`);
    f.closest('dialog')?.querySelector('footer')?.remove(); okvir.replaceChildren(pozivnica(ctx, {id: mail, ime}));
  }},
  polje('Ime i prezime', 'ime', {value: o.ime, autocomplete: 'off', maxlength: 120}),
  nova ? polje('E-mail', 'email', {vrsta: 'email', autocomplete: 'off', autocapitalize: 'none', savjet: 'S njim se osoba prijavljuje.'}) : h('p.mail', h('span', 'E-mail za prijavu'), h('b', o.id)),
  polje('Telefon', 'telefon', {vrsta: 'tel', value: o.telefon, autocomplete: 'off', maxlength: 40}),
  h('fieldset.boje', h('legend', 'Boja u kalendaru'), BOJE.map(b => h('label', {style: `--c:${b.hex}`}, h('input', {type: 'radio', name: 'boja', value: b.id, checked: bojaZa(o).id === b.id, 'aria-label': b.naziv}), h('span', ik('kvacica'))))),
  !vlasnik && h('label.prekidac', h('input', {type: 'checkbox', name: 'uredi', checked: o.uloga === 'voditelj'}), h('span', h('b', 'Smije uređivati poslove i upite'), 'Bez ovoga vidi samo svoje poslove.')),
  !nova && o.uloga === 'radnik' && h('a.gumb', {href: '#kao--tko--' + encodeURIComponent(o.id), 'data-zamijeni': true}, ik('mobitel'), `Pogledaj što vidi ${o.ime.split(' ')[0]}`),
  !nova && !vlasnik && uklanjanje(ctx, o, ostaje));
  okvir.append(f);
  return {naslov: nova ? 'Dodaj osobu' : o.ime, sadrzaj: okvir, obrazac: true, dno: [h('button.gumb.glavni', {type: 'submit', form: 'obrazac'}, 'Spremi'), h('button.gumb', {type: 'button', onclick: ctx.zatvori}, 'Odustani')]};
};

const uklanjanje = (ctx, o, ostaje) => {
  const okvir = h('div.brisanje');
  const pitaj = () => { okvir.replaceChildren(h('p', `${o.ime} odmah gubi pristup aplikaciji. Stari poslovi ostaju zapisani.`),
    ostaje.length > 0 && h('p.sukob', ik('paznja'), `Na ovim poslovima treba zamjena: ${ostaje.map(p => `${p.klijent} (${raspon(p.od, p.do)})`).join(', ')}.`) || '',
    h('div.akcije', h('button.gumb.crveni', {type: 'button', onclick: () => { prati(ctx.spremiste.izmijeni('ljudi', o.id, {aktivan: false}), `${o.ime} više nema pristup.`); ctx.zatvori() }}, 'Da, ukloni'), h('button.gumb', {type: 'button', onclick: mirno}, 'Ne, zadrži'))); okvir.querySelector('button').focus() };
  const mirno = () => okvir.replaceChildren(h('button.gumb.tekst', {type: 'button', onclick: pitaj}, ik('brisi'), 'Ukloni iz firme'));
  mirno(); return okvir;
};
