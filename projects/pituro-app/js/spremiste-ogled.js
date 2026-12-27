// Ogledno spremište: izmišljeni podaci u memoriji. Isti oblik kao spremiste-baza.js.
import {danas, dodajDane} from './datumi.js';

export const ogledno = () => {
  const d = k => dodajDane(danas(), k - 2), t = Date.now(), sat = 36e5;
  const M = 'marko@pituro.example', I = 'ivan@pituro.example', A = 'ana@pituro.example', L = 'luka@pituro.example', V = 'vlasnik@pituro.example';
  const o = (ime, uloga, telefon, boja) => ({ime, uloga, telefon, boja, aktivan: true});
  const p = (klijent, adresa, opis, od, doo, ljudi, status = 'dogovoreno') => ({klijent, telefon: '000 000 000', adresa, opis, od: d(od), do: d(doo), ljudi, status, gotovoTko: status === 'gotovo' ? V : '', upit: '', nastao: t});
  const z = {
    ljudi: new Map([[V, o('Vi (vlasnik)', 'vlasnik', '000 000 001', 'crna')], [A, o('Ana', 'voditelj', '000 000 002', 'zelena')], [M, o('Marko', 'radnik', '000 000 003', 'plava')], [I, o('Ivan', 'radnik', '000 000 004', 'narancasta')], [L, o('Luka', 'radnik', '000 000 005', 'ljubicasta')]]),
    poslovi: new Map([
      ['o1', p('Stan Horvat', 'Primjer ulica 12, Zagreb', 'Bojanje dnevnog boravka i hodnika, bijela.\nKljuč je kod susjede.', -1, 1, [M, I], 'gotovo')],
      ['o2', p('Ured Kvarta', 'Primjer trg 3, Zagreb', 'Gletanje i brušenje tri ureda, zatim dva sloja boje.', 1, 4, [A, L])],
      ['o3', p('Kuća Babić', 'Primjer put 8, Samobor', 'Sanacija vlage u podrumu.', 2, 3, [M])],
      ['o4', p('Stan Jurić', 'Primjer cesta 41, Zagreb', 'Dekorativna žbuka na jednom zidu.', 4, 4, [M, I])],
      ['o5', p('Salon Lana', 'Primjer ulica 5, Velika Gorica', 'Bojanje salona, rad vikendom.', 5, 6, [])],
      ['o6', p('Stan Matić', 'Primjer ulica 77, Zagreb', 'Cijeli stan, 62 m².', 7, 11, [I, L])],
      ['o7', p('Vrtić Leptirić', 'Primjer park 1, Zagreb', 'Hodnik i dvije učionice, periva boja.', 14, 18, [A, M, I])]
    ]),
    upiti: new Map([
      ['u1', {ime: 'Primjer: Petra', kontakt: '000 000 006', opis: 'Trebam obojiti dječju sobu, oko 14 m². Najbolje u veljači.', status: 'novi', izvor: 'stranica', nastao: t - 2 * sat}],
      ['u2', {ime: 'Primjer: Josip', kontakt: 'josip@primjer.example', opis: 'Pukotine na stropu u hodniku. Možete li pogledati?', status: 'novi', izvor: 'stranica', nastao: t - 26 * sat}],
      ['u3', {ime: 'Primjer: Mira', kontakt: '000 000 007', opis: 'Zvala za cijeli stan, 62 m².', status: 'posao', izvor: 'rucno', nastao: t - 200 * sat}]
    ])
  };
  const slusaci = {ljudi: new Set, poslovi: new Set, upiti: new Set};
  const popis = k => [...z[k]].map(([id, x]) => ({id, ...x}));
  const javi = k => slusaci[k].forEach(f => f(popis(k)));
  let sesija, br = 0;
  const javiSesiju = () => sesija?.({stanje: 'prijavljen', email: V, ja: {id: V, ...z.ljudi.get(V)}});
  return {
    ogled: true,
    naSesiju(f) { sesija = f; javiSesiju() },
    primjer: M,
    slusaj(k, f) { slusaci[k].add(f); f(popis(k)); return () => slusaci[k].delete(f) },
    async novi(k, x, id = 'n' + ++br) { z[k].set(id, {...x, ...(k === 'ljudi' ? {} : {nastao: Date.now()})}); javi(k); return id },
    async izmijeni(k, id, dio) { z[k].set(id, {...z[k].get(id), ...dio}); javi(k); if (k === 'ljudi') javiSesiju() },
    async obrisi(k, id) { z[k].delete(id); javi(k) },
    async pretvori(upit, posao) { z.poslovi.set('upit-' + upit, {...posao, nastao: Date.now()}); z.upiti.get(upit).status = 'posao'; javi('poslovi'); javi('upiti'); return 'upit-' + upit }
  };
};
