import {h, ik, krug, osobe, polje, pokaziGreske, podaci, prati, poruka} from './dom.js';
import {danas, raspon, ispravan} from './datumi.js';
import {stanjePosla, sukobi, zauzetTekst, provjeriPosao, upitUPosao, telLink, kartaLink, NAJVISE} from './pravila.js';
import {kartica, odabraniDan} from './raspored.js';

const vid = {trazi: '', gotovi: false};

/** Svi poslovi s tražilicom, i oni od prije. */
export const svi = ctx => {
  const popis = h('div.popis');
  const puni = () => {
    const q = vid.trazi.trim().toLocaleLowerCase('hr');
    const nadeni = ctx.stanje.poslovi.filter(p => (p.status === 'gotovo') === vid.gotovi)
      .filter(p => !q || [p.klijent, p.adresa, p.opis, p.telefon, ...p.ljudi.map(ctx.ime)].join(' ').toLocaleLowerCase('hr').includes(q))
      .sort((a, b) => vid.gotovi ? b.do.localeCompare(a.do) : a.od.localeCompare(b.od));
    popis.replaceChildren(...nadeni.length ? nadeni.map(p => kartica(ctx, p, {put: 'svi'})) : [h('p.prazno.veliko', q ? 'Nema posla koji odgovara traženom.' : vid.gotovi ? 'Još nema gotovih poslova.' : 'Nema otvorenih poslova.')]);
  };
  puni();
  return [
    ctx.zaglavlje('Svi poslovi', {ispod: h('label.trazi', h('span.sr', 'Traži posao'), ik('trazi'), h('input', {type: 'search', placeholder: 'Klijent, adresa ili osoba', value: vid.trazi, 'data-f': 'trazi', oninput: e => { vid.trazi = e.target.value; puni() }}))}),
    h('div.traka', h('div.izbor', {role: 'group', 'aria-label': 'Status'}, [[false, 'Otvoreni'], [true, 'Gotovi']].map(([v, n]) => h('button', {type: 'button', 'aria-pressed': String(vid.gotovi === v), 'data-f': 'f-' + v, onclick: () => { vid.gotovi = v; ctx.crtaj() }}, n)))),
    popis
  ];
};

export const oznaciGotovo = (ctx, p) => prati(ctx.spremiste.izmijeni('poslovi', p.id, {status: 'gotovo', gotovoTko: ctx.ja.id}), 'Posao je označen kao gotov.', {akcija: 'Poništi', radi: () => ponisti(ctx, p)});
export const ponisti = (ctx, p) => {
  const [s] = sukobi(ctx.stanje.poslovi, {...p, status: ''});
  if (s) return poruka(`${zauzetTekst(ctx.ime(s.osoba), s.posao)} Oznaka se zato ne može poništiti.`, {greska: true});
  return prati(ctx.spremiste.izmijeni('poslovi', p.id, {status: 'dogovoreno', gotovoTko: ''}), 'Oznaka je poništena.');
};

export const posaoPanel = (ctx, id) => {
  const p = ctx.stanje.poslovi.find(x => x.id === id);
  if (!p) return {naslov: 'Posao', sadrzaj: h('p', ctx.stanje.ucitano.has('poslovi') ? 'Ovaj posao više ne postoji.' : 'Učitavanje…')};
  const tel = telLink(p.telefon), karta = kartaLink(p.adresa), s = stanjePosla(p), bivsi = p.ljudi.filter(o => ctx.osoba(o)?.aktivan === false);
  return {naslov: p.klijent, sadrzaj: h('div.detalj',
    h('p.redak', h('span.st.' + s.id, s.id === 'gotovo' && ik('kvacica'), s.naziv), h('b', raspon(p.od, p.do))),
    (tel || karta) && h('div.akcije.pola', tel && h('a.gumb', {href: tel}, ik('telefon'), p.telefon), karta && h('a.gumb', {href: karta, target: '_blank', rel: 'noopener'}, ik('karta'), 'Otvori kartu')),
    h('dl', p.adresa && [h('dt', 'Adresa'), h('dd', p.adresa)], h('dt', 'Ljudi'), h('dd', osobe(ctx, p.ljudi), bivsi.map(o => h('em', `${ctx.ime(o)} više nije u firmi.`))),
      p.opis && [h('dt', 'Opis'), h('dd.opis', p.opis)], p.status === 'gotovo' && p.gotovoTko && [h('dt', 'Gotovim označio/la'), h('dd', ctx.ime(p.gotovoTko))]),
    sukobi(ctx.stanje.poslovi, p).map(x => h('p.sukob', ik('paznja'), zauzetTekst(ctx.ime(x.osoba), x.posao)))),
  dno: [p.status !== 'gotovo' ? h('button.gumb.glavni', {type: 'button', 'data-f': 'gotovo', onclick: () => oznaciGotovo(ctx, p)}, ik('kvacica'), 'Gotovo')
    : h('button.gumb', {type: 'button', 'data-f': 'ponisti', onclick: () => ponisti(ctx, p)}, ik('vrati'), 'Poništi'),
  h('a.gumb', {href: `#${ctx.put}--uredi--${encodeURIComponent(p.id)}`, 'data-zamijeni': true}, ik('uredi'), 'Uredi')]};
};

export const posaoObrazac = (ctx, id, upitId) => {
  const upit = upitId && ctx.stanje.upiti.find(u => u.id === upitId), stari = !upitId && ctx.stanje.poslovi.find(p => p.id === id);
  if (upitId && !upit || !upitId && id !== 'novi' && !stari) return {naslov: 'Posao', sadrzaj: h('p', 'Ovaj zapis više ne postoji.')};
  const p = upit ? upitUPosao(upit) : stari || {klijent: '', telefon: '', adresa: '', opis: '', od: odabraniDan() < danas() ? danas() : odabraniDan(), do: '', ljudi: [], status: 'dogovoreno'};
  const izbor = ctx.stanje.ljudi.filter(o => o.aktivan || p.ljudi.includes(o.id)), odabrani = () => new FormData(f).getAll('ljudi');
  const redovi = new Map(izbor.map(o => { const kvadrat = h('input', {type: 'checkbox', name: 'ljudi', value: o.id, checked: p.ljudi.includes(o.id)}), stanje = h('small');
    return [o.id, {kvadrat, stanje, red: h('label', kvadrat, krug(o), h('span', o.ime), stanje)}] }));
  const poruke = h('div', {role: 'status'});
  /** Tko je tih dana na drugom poslu, ne može se odabrati. Ako je već odabran pa se dani promijene, traži se ispravak. */
  const provjeri = () => {
    const d = podaci(f), doo = d.do || d.od, dani = ispravan(d.od) && ispravan(doo) && d.od <= doo;
    const zauzeti = new Map((dani ? sukobi(ctx.stanje.poslovi, {id: stari?.id, od: d.od, do: doo, ljudi: izbor.map(o => o.id), status: p.status}) : []).map(x => [x.osoba, x.posao]));
    redovi.forEach(({kvadrat, stanje, red}, o) => { const x = zauzeti.get(o);
      kvadrat.disabled = !!x && !kvadrat.checked; red.className = x ? 'zauzeto' : '';
      stanje.textContent = x ? `Radi: ${x.klijent}, ${raspon(x.od, x.do)}` : ctx.osoba(o)?.aktivan === false ? 'Više nije u firmi' : dani ? 'Slobodno' : '' });
    const krivi = odabrani().filter(o => zauzeti.has(o));
    poruke.replaceChildren(...krivi.map(o => h('p.sukob', ik('paznja'), `${zauzetTekst(ctx.ime(o), zauzeti.get(o))} Maknite osobu ili promijenite dane.`)));
    return krivi;
  };
  let poslano = false;
  const f = h('form', {id: 'obrazac', novalidate: true, onchange: provjeri, onsubmit: e => {
    e.preventDefault(); if (poslano) return;
    const {greske: {ljudi: zauzeto, ...greske}, posao} = provjeriPosao({...podaci(f), id: stari?.id, ljudi: odabrani(), status: p.status, upit: p.upit}, ctx.stanje.poslovi);
    pokaziGreske(f, greske); const [prvi] = provjeri();
    if (Object.keys(greske).length) return;
    if (zauzeto) return prvi && redovi.get(prvi).kvadrat.focus();
    poslano = true;
    posao.gotovoTko = posao.status === 'gotovo' ? stari.gotovoTko : '';
    const novo = upit ? ctx.spremiste.pretvori(upit.id, posao) : stari ? ctx.spremiste.izmijeni('poslovi', stari.id, posao) : ctx.spremiste.novi('poslovi', posao);
    prati(novo, upit ? 'Upit je sada posao.' : stari ? 'Promjene su spremljene.' : 'Posao je dodan.');
    ctx.zatvori();
  }},
  polje('Klijent', 'klijent', {value: p.klijent, autocomplete: 'off', maxlength: NAJVISE.klijent}),
  h('div.dva', polje('Početak', 'od', {vrsta: 'date', value: p.od}), polje('Kraj', 'do', {vrsta: 'date', value: p.do, savjet: 'Prazno znači jedan dan.'})),
  h('fieldset.ekipa', h('legend', 'Ljudi'), [...redovi.values()].map(r => r.red)), poruke,
  h('div.dva', polje('Telefon', 'telefon', {vrsta: 'tel', value: p.telefon, autocomplete: 'off', maxlength: NAJVISE.telefon}), polje('Adresa', 'adresa', {value: p.adresa, autocomplete: 'off', maxlength: NAJVISE.adresa})),
  polje('Opis radova', 'opis', {redova: 4, value: p.opis, maxlength: NAJVISE.opis}),
  stari && brisanje(ctx, stari));
  provjeri();
  return {naslov: upit ? 'Novi posao iz upita' : stari ? 'Uredi posao' : 'Novi posao', sadrzaj: f, obrazac: provjeri, dno: [h('button.gumb.glavni', {type: 'submit', form: 'obrazac'}, 'Spremi'), h('button.gumb', {type: 'button', onclick: ctx.zatvori}, 'Odustani')]};
};

const brisanje = (ctx, p) => {
  const okvir = h('div.brisanje');
  const pitaj = () => { okvir.replaceChildren(h('p', `Obrisati posao „${p.klijent}”? Ovo se ne može vratiti.`), h('div.akcije', h('button.gumb.crveni', {type: 'button', onclick: () => { prati(ctx.spremiste.obrisi('poslovi', p.id), 'Posao je obrisan.'); ctx.zatvori() }}, 'Da, obriši'), h('button.gumb', {type: 'button', onclick: mirno}, 'Ne, zadrži'))); okvir.querySelector('button').focus() };
  const mirno = () => okvir.replaceChildren(h('button.gumb.tekst', {type: 'button', onclick: pitaj}, ik('brisi'), 'Obriši posao'));
  mirno(); return okvir;
};
