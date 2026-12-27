import {h, logo, polje, podaci, pokaziGreske, poruka} from './dom.js';
import {jeEmail} from './pravila.js';

const GRESKE = {
  'auth/invalid-credential': 'E-mail ili lozinka nisu točni.', 'auth/wrong-password': 'E-mail ili lozinka nisu točni.', 'auth/user-not-found': 'E-mail ili lozinka nisu točni.',
  'auth/email-already-in-use': 'Taj e-mail već ima lozinku. Odaberite „Prijava” ili „Zaboravljena lozinka”.',
  'auth/weak-password': 'Lozinka je preslaba. Upišite najmanje 8 znakova.', 'auth/too-many-requests': 'Previše pokušaja. Pričekajte nekoliko minuta pa pokušajte ponovno.',
  'auth/network-request-failed': 'Nema interneta. Provjerite vezu pa pokušajte ponovno.'
};
const opis = e => GRESKE[e?.code] || 'Nešto nije uspjelo. Pokušajte ponovno.';

export const prijava = sp => {
  let kljuc, element, nov = false, zapamcenMail = '';
  const radi = (gumb, f) => async () => { gumb.disabled = true; try { await f() } catch (e) { console.warn(e); poruka(opis(e), {greska: true}) } finally { gumb.disabled = false } };
  const gumb = (tekst, f, klasa = '') => { const g = h('button.gumb' + klasa, {type: 'button'}, tekst); g.addEventListener('click', radi(g, f)); return g };
  const odjava = () => gumb('Odjava', () => sp.odjava(), '.tekst');

  const ulaz = () => {
    const g = h('button.gumb.glavni', nov ? 'Izradi lozinku' : 'Prijavi se');
    const loz = polje('Lozinka', 'lozinka', {vrsta: 'password', autocomplete: nov ? 'new-password' : 'current-password', savjet: nov ? 'Najmanje 8 znakova.' : null});
    const vidi = h('label.vidi', h('input', {type: 'checkbox', onchange: e => { loz.querySelector('input').type = e.target.checked ? 'text' : 'password' }}), 'Prikaži lozinku');
    const f = h('form', {novalidate: true, onsubmit: async e => {
      e.preventDefault(); if (g.disabled) return;
      const d = podaci(f), mail = d.email.trim().toLowerCase(), greske = {}; zapamcenMail = mail;
      if (!jeEmail(mail)) greske.email = 'Upišite ispravan e-mail.';
      if (!d.lozinka) greske.lozinka = 'Upišite lozinku.'; else if (nov && d.lozinka.length < 8) greske.lozinka = 'Upišite najmanje 8 znakova.';
      pokaziGreske(f, greske); if (Object.keys(greske).length) return;
      await radi(g, () => nov ? sp.registracija(mail, d.lozinka) : sp.prijava(mail, d.lozinka))();
    }}, polje('E-mail', 'email', {vrsta: 'email', autocomplete: 'username', autocapitalize: 'none', value: zapamcenMail}), loz, vidi, g);
    const kartica = (v, t) => h('button', {type: 'button', 'aria-pressed': String(nov === v), onclick: () => { zapamcenMail = f.elements.email.value; nov = v; kljuc = null; const s = element, n = stvori({stanje: 'odjavljen'}); s.replaceWith(n) }}, t);
    return [h('h1', nov ? 'Prvi put ovdje' : 'Prijava'), h('div.izbor', {role: 'group', 'aria-label': 'Prijava ili prvi ulazak'}, kartica(false, 'Prijava'), kartica(true, 'Prvi put ovdje')),
      nov && h('p', 'Upišite e-mail s kojim vas je firma dodala i odaberite lozinku.'), f,
      !nov && gumb('Zaboravljena lozinka', async () => { const m = f.elements.email.value.trim().toLowerCase(); if (!jeEmail(m)) return pokaziGreske(f, {email: 'Prvo upišite svoj e-mail.'}); await sp.zaboravljena(m); poruka('Ako taj e-mail ima račun, poslali smo poveznicu za novu lozinku.') }, '.tekst')];
  };
  const prvi = () => {
    const g = h('button.gumb.glavni', 'Postavi firmu');
    const f = h('form', {novalidate: true, onsubmit: async e => { e.preventDefault(); const ime = podaci(f).ime.trim(); if (!ime) return pokaziGreske(f, {ime: 'Upišite ime.'}); await radi(g, () => sp.postaniVlasnik(ime))() }}, polje('Vaše ime i prezime', 'ime', {autocomplete: 'name', maxlength: 120}), g);
    return [h('h1', 'Postavite firmu'), h('p', 'Aplikacija je prazna, a vi ste prva osoba u njoj. Postajete vlasnik i jedini dodajete i uklanjate ljude.'), f, odjava()];
  };
  const EKRANI = {
    odjavljen: ulaz, prvi,
    potvrda: s => [h('h1', 'Potvrdite e-mail'), h('p', 'Poslali smo poruku na ', h('b', s.email), '. Otvorite poveznicu iz nje, pa se vratite ovamo. Ako je nema, pogledajte neželjenu poštu.'),
      gumb('Potvrdio sam, nastavi', async () => { if (!await sp.potvrdi()) poruka('E-mail još nije potvrđen.', {greska: true}) }, '.glavni'), gumb('Pošalji ponovno', async () => { await sp.ponovnoPosalji(); poruka('Poruka je ponovno poslana.') }), odjava()],
    'nema-pristupa': s => [h('h1', 'Nemate pristup'), h('p', 'E-mail ', h('b', s.email), ' nije na popisu ljudi u firmi. Zamolite vlasnika da vas doda.'), gumb('Provjeri ponovno', async () => location.reload(), '.glavni'), odjava()],
    greska: () => [h('h1', 'Veza nije uspjela'), h('p', 'Provjerite internet pa pokušajte ponovno.'), gumb('Pokušaj ponovno', async () => location.reload(), '.glavni'), odjava()],
    ucitavanje: s => [h('p.ceka', {role: 'status'}, s.bezSignala ? 'Nema interneta. Čekam vezu…' : 'Učitavanje…')]
  };
  const stvori = s => {
    const k = s.stanje + (s.email || '') + (s.bezSignala || ''); if (k === kljuc) return element;
    kljuc = k;
    return element = h('div.ulaz', h('div.zid', logo(), h('p', 'Tko radi, gdje i kada.')), h('main', EKRANI[s.stanje](s)));
  };
  return stvori;
};
