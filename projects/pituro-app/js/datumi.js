// Datumi su tekst "YYYY-MM-DD". Računa se u UTC-u da pomicanje sata nikad ne preskoči dan.
const u = iso => new Date(iso + 'T00:00:00Z');
const n = x => String(x).padStart(2, '0');
export const DANI = ['pon', 'uto', 'sri', 'čet', 'pet', 'sub', 'ned'];
export const DANI_PUNO = ['Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota', 'Nedjelja'];
export const MJESECI = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];

const MJESECA = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
export const dugiDan = iso => `${+iso.slice(8)}. ${MJESECA[+iso.slice(5, 7) - 1]}`;

export const danas = () => { const d = new Date(); return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}` };
export const ispravan = iso => /^\d{4}-\d\d-\d\d$/.test(iso || '') && !isNaN(u(iso)) && u(iso).toISOString().slice(0, 10) === iso;
export const dodajDane = (iso, k) => { const d = u(iso); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10) };
export const danUTjednu = iso => (u(iso).getUTCDay() + 6) % 7;
const niz = (od, k) => Array.from({length: k}, (_, i) => dodajDane(od, i));
export const tjedan = iso => niz(dodajDane(iso, -danUTjednu(iso)), 7);
export const mjesec = iso => {
  const prvi = iso.slice(0, 8) + '01', pocetak = tjedan(prvi)[0];
  const [g, m] = iso.split('-').map(Number), dana = new Date(Date.UTC(g, m, 0)).getUTCDate();
  return niz(pocetak, Math.ceil((danUTjednu(prvi) + dana) / 7) * 7);
};
export const dodajMjesece = (iso, k) => {
  const [g, m] = iso.split('-').map(Number), d = new Date(Date.UTC(g, m - 1 + k, 1));
  return d.toISOString().slice(0, 10);
};
export const uRasponu = (dan, od, doo) => od <= dan && dan <= doo;
export const dm = iso => { const [, m, d] = iso.split('-').map(Number); return `${d}. ${m}.` };
export const raspon = (od, doo) => {
  const g = iso => iso.slice(0, 4) + '.';
  if (od === doo) return `${dm(od)} ${g(od)}`;
  if (od.slice(0, 4) !== doo.slice(0, 4)) return `${dm(od)} ${g(od)} – ${dm(doo)} ${g(doo)}`;
  if (od.slice(0, 7) === doo.slice(0, 7)) return `${+od.slice(8)}. – ${dm(doo)} ${g(doo)}`;
  return `${dm(od)} – ${dm(doo)} ${g(doo)}`;
};
