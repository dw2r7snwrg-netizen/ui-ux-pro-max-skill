// Gradnja sučelja. Tekst uvijek ide kao tekstualni čvor, pa podaci iz baze ne mogu postati HTML.
import {ikona} from './ikone.js';
import {bojaZa} from './pravila.js';
const SVOJSTVA = new Set(['value', 'checked', 'disabled', 'selected', 'open']);
const jeDijete = x => x == null || typeof x !== 'object' || x instanceof Node || Array.isArray(x);

export const h = (sel, ...a) => {
  const [oznaka, ...klase] = sel.split('.'), e = document.createElement(oznaka || 'div');
  if (klase.length) e.className = klase.join(' ');
  if (a.length && !jeDijete(a[0])) for (const [k, v] of Object.entries(a.shift())) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (SVOJSTVA.has(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...a.flat(9).filter(x => x != null && x !== false && x !== ''));
  return e;
};
export const ik = ikona;
/** Osoba je svugdje ista boja i isto slovo. */
export const krug = o => h('span.krug', {style: `--c:${bojaZa(o).hex}`, 'aria-hidden': 'true'}, [...(o?.ime || '?').trim()][0]?.toLocaleUpperCase('hr'));
export const osobe = (ctx, popis) => h('span.tko', popis.length ? popis.map(id => h('span.oso', krug(ctx.osoba(id)), ctx.ime(id).split(' ')[0])) : 'Nitko nije dodijeljen');

/** Otvoreni prozor prekriva i isključuje sve iza sebe, pa poruke tada moraju biti u njemu. */
const mjesto = document.getElementById('poruke');
export const smjestiPoruke = () => (document.querySelector('dialog[open]') || document.body).append(mjesto);

let brisac;
export const poruka = (tekst, {akcija, radi, greska} = {}) => {
  clearTimeout(brisac); smjestiPoruke();
  const makni = () => mjesto.replaceChildren();
  mjesto.replaceChildren(h('div.poruka' + (greska ? '.lose' : ''), greska && ik('paznja'), h('span', tekst),
    akcija && h('button', {type: 'button', onclick: () => { makni(); radi() }}, akcija)));
  brisac = setTimeout(makni, akcija || greska ? 7000 : 3000);
};

/** Prati spremanje: javi uspjeh, čekanje na signal ili grešku. */
export const prati = (obecanje, uspjeh, dodatno) => {
  let gotovo = false;
  const sat = setTimeout(() => gotovo || poruka('Nema signala. Spremit će se kad se vratite na internet.'), 2500);
  return obecanje.then(r => { if (uspjeh) poruka(uspjeh, dodatno); return r },
    e => { console.warn(e); poruka(e?.code === 'permission-denied' ? 'Nemate dopuštenje za tu promjenu.' : 'Nije spremljeno. Pokušajte ponovno.', {greska: true}) })
    .finally(() => { gotovo = true; clearTimeout(sat) });
};

export const polje = (natpis, ime, {greska, savjet, vrsta = 'text', redova, ...o} = {}) => {
  const id = 'p-' + ime, opis = [greska && id + '-g', savjet && id + '-s'].filter(Boolean).join(' ') || null;
  const atributi = {id, name: ime, 'aria-invalid': greska ? 'true' : null, 'aria-describedby': opis, ...o};
  return h('div.polje', h('label', {for: id}, natpis),
    redova ? h('textarea', {rows: redova, ...atributi}) : h('input', {type: vrsta, ...atributi}),
    savjet && h('small', {id: id + '-s'}, savjet), greska && h('p.greska', {id: id + '-g'}, greska));
};
/** Upiše greške uz polja bez ponovnog crtanja obrasca i pomakne pogled na prvu. */
export const pokaziGreske = (obrazac, greske) => {
  obrazac.querySelectorAll('p.greska').forEach(e => e.remove());
  obrazac.querySelectorAll('[aria-invalid]').forEach(e => { e.removeAttribute('aria-invalid'); if (!document.getElementById(e.id + '-s')) e.removeAttribute('aria-describedby') });
  for (const [ime, tekst] of Object.entries(greske)) {
    const e = obrazac.elements[ime]; if (!e) continue;
    e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', e.id + '-g');
    e.closest('.polje').append(h('p.greska', {id: e.id + '-g'}, tekst));
  }
  obrazac.querySelector('[aria-invalid]')?.focus();
};
export const podaci = f => Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string'));

export const logo = () => {
  const t = document.createElement('template');
  t.innerHTML = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M0 0h34v34H0z" fill="#fbc80c"/><path d="M25 10h4v8H17v3" fill="none" stroke="#141412" stroke-width="2.4"/><path d="M6 7h19v8H6zM15 20h4v9h-4z" fill="#141412"/></svg>';
  return h('span.logo', t.content.firstChild, 'Pituro');
};
