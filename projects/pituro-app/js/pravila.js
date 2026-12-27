// Poslovna pravila bez sučelja i bez baze. Ista ograničenja čuva i firestore.rules.
import {ispravan} from './datumi.js';

export const STATUSI = [{id: 'dogovoreno', naziv: 'Dogovoreno'}, {id: 'u-tijeku', naziv: 'U tijeku'}, {id: 'gotovo', naziv: 'Gotovo'}];
export const statusZa = id => STATUSI.find(s => s.id === id) || STATUSI[0];
export const ULOGE = {
  vlasnik: 'Vlasnik',
  voditelj: 'Voditelj',
  radnik: 'Radnik'
};
const DOPUSTENO = {vlasnik: ['uredi', 'gotovo', 'ljudi'], voditelj: ['uredi', 'gotovo'], radnik: ['gotovo']};
export const smije = (uloga, radnja) => !!DOPUSTENO[uloga]?.includes(radnja);

export const NAJVISE = {klijent: 120, telefon: 40, adresa: 200, opis: 4000};

/** Tko je na dva posla isti dan. Gotovi poslovi i posao sam ne broje se. */
export const sukobi = (poslovi, {id, od, do: doo, ljudi = []}) => !od || !doo ? [] : ljudi.flatMap(osoba => poslovi
  .filter(p => p.id !== id && p.status !== 'gotovo' && p.ljudi?.includes(osoba) && p.od <= doo && od <= p.do)
  .map(posao => ({osoba, posao})));

export const provjeriPosao = p => {
  const t = k => String(p[k] ?? '').trim(), greske = {};
  const posao = {klijent: t('klijent'), telefon: t('telefon'), adresa: t('adresa'), opis: t('opis'), od: t('od'), do: t('do') || t('od'),
    ljudi: [...new Set(p.ljudi || [])], status: statusZa(p.status).id, upit: p.upit || ''};
  if (!posao.klijent) greske.klijent = 'Upišite ime klijenta.';
  if (!posao.od) greske.od = 'Odaberite početak radova.';
  else if (!ispravan(posao.od)) greske.od = 'Taj datum ne postoji.';
  if (!greske.od && !ispravan(posao.do)) greske.do = 'Taj datum ne postoji.';
  else if (!greske.od && posao.do < posao.od) greske.do = 'Kraj ne može biti prije početka.';
  for (const [k, max] of Object.entries(NAJVISE)) if (posao[k].length > max) greske[k] = `Najviše ${max} znakova.`;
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
