// Poslovna pravila bez sučelja i bez baze. Ista ograničenja čuva i firestore.rules.
import {danas, dodajDane, ispravan, raspon} from './datumi.js';

const STANJA = {dogovoreno: 'Dogovoreno', 'u-tijeku': 'U tijeku', rok: 'Rok je prošao', gotovo: 'Gotovo'};
/** U bazi piše samo je li posao gotov. Ostalo slijedi iz datuma, pa to nitko ne mora mijenjati ručno. */
export const stanjePosla = (p, d = danas()) => { const id = p.status === 'gotovo' ? 'gotovo' : d < p.od ? 'dogovoreno' : d > p.do ? 'rok' : 'u-tijeku'; return {id, naziv: STANJA[id]} };

/** Vlasnik upravlja ljudima i bira prikaz, voditelj uređuje poslove i upite, a radnik ima samo svoj popis. */
const DOPUSTENO = {vlasnik: ['uredi', 'ljudi', 'prikaz'], voditelj: ['uredi'], radnik: []};
export const smije = (uloga, radnja) => !!DOPUSTENO[uloga]?.includes(radnja);

export const NAJVISE = {klijent: 120, telefon: 40, adresa: 200, opis: 4000};

/** Boje osoba. Sve su dovoljno tamne za bijela slova. */
export const BOJE = [['plava', '#1f5fc4'], ['zelena', '#14794c'], ['narancasta', '#b9470b'], ['ljubicasta', '#6d3fbf'], ['ruzicasta', '#b8256a'], ['tirkizna', '#0b7285'], ['smeda', '#7a4a1f'], ['crna', '#2b2b27']].map(([id, hex]) => ({id, hex, naziv: {narancasta: 'narančasta', ljubicasta: 'ljubičasta', ruzicasta: 'ružičasta', smeda: 'smeđa'}[id] || id}));
export const bojaZa = o => BOJE.find(b => b.id === o?.boja) || BOJE.at(-1);
export const slobodnaBoja = ljudi => { const koliko = b => ljudi.filter(o => o.aktivan && bojaZa(o).id === b.id).length; return BOJE.reduce((a, b) => koliko(b) < koliko(a) ? b : a).id };

/** Radnikov popis: što kasni, danas, sutra, kasnije i nedavno gotovo. */
export const mojiPoslovi = (poslovi, tko, d = danas()) => {
  const moji = poslovi.filter(p => p.ljudi.includes(tko)).sort((a, b) => a.od.localeCompare(b.od)), rade = moji.filter(p => p.status !== 'gotovo'), sutra = dodajDane(d, 1);
  return {rok: rade.filter(p => p.do < d), danas: rade.filter(p => p.od <= d && d <= p.do), sutra: rade.filter(p => p.od === sutra), kasnije: rade.filter(p => p.od > sutra),
    gotovi: moji.filter(p => p.status === 'gotovo').sort((a, b) => b.do.localeCompare(a.do)).slice(0, 10)};
};

/** Tko je na dva posla isti dan. Gotovi poslovi nikoga ne zauzimaju, a posao nije u sukobu sam sa sobom. */
export const sukobi = (poslovi, {id, od, do: doo, ljudi = [], status}) => !od || !doo || status === 'gotovo' ? [] : ljudi.flatMap(osoba => poslovi
  .filter(p => p.id !== id && p.status !== 'gotovo' && p.ljudi?.includes(osoba) && p.od <= doo && od <= p.do)
  .map(posao => ({osoba, posao})));

export const zauzetTekst = (ime, posao) => `${ime}: već je na poslu „${posao.klijent}” (${raspon(posao.od, posao.do)}).`;

export const provjeriPosao = (p, poslovi = []) => {
  const t = k => String(p[k] ?? '').trim(), greske = {};
  const posao = {klijent: t('klijent'), telefon: t('telefon'), adresa: t('adresa'), opis: t('opis'), od: t('od'), do: t('do') || t('od'),
    ljudi: [...new Set(p.ljudi || [])], status: p.status === 'gotovo' ? 'gotovo' : 'dogovoreno', upit: p.upit || ''};
  if (!posao.klijent) greske.klijent = 'Upišite ime klijenta.';
  if (!posao.od) greske.od = 'Odaberite početak radova.';
  else if (!ispravan(posao.od)) greske.od = 'Taj datum ne postoji.';
  if (!greske.od && !ispravan(posao.do)) greske.do = 'Taj datum ne postoji.';
  else if (!greske.od && posao.do < posao.od) greske.do = 'Kraj ne može biti prije početka.';
  for (const [k, max] of Object.entries(NAJVISE)) if (posao[k].length > max) greske[k] = `Najviše ${max} znakova.`;
  if (!greske.od && !greske.do && sukobi(poslovi, {...posao, id: p.id}).length) greske.ljudi = 'Netko od odabranih tih je dana već na drugom poslu.';
  return {greske, posao};
};

export const jeEmail = s => /^[^\s@/]+@[^\s@/]+\.[^\s@/]{2,}$/.test(String(s || '').trim());

export const upitUPosao = u => {
  const mail = jeEmail(u.kontakt), opis = u.opis || '';
  return {klijent: u.ime || '', telefon: mail ? '' : (u.kontakt || '').slice(0, NAJVISE.telefon), adresa: '',
    opis: mail ? [opis, `E-mail: ${u.kontakt.trim()}`].filter(Boolean).join('\n') : opis,
    od: '', do: '', ljudi: [], status: 'dogovoreno', upit: u.id};
};

export const telLink = s => { const b = String(s || '').replace(/\(0\)/g, '').replace(/[^\d+]/g, '').replace(/(?!^)\+/g, ''); return b.replace('+', '').length > 2 ? 'tel:' + b : '' };
export const kartaLink = s => String(s || '').trim() ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.trim()) : '';
