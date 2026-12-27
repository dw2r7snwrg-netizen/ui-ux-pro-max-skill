import {h, ik, polje, pokaziGreske, podaci, prati} from './dom.js';
import {telLink, jeEmail} from './pravila.js';

const vrijeme = t => { const d = new Date(t), m = Math.round((Date.now() - d) / 6e4);
  return m < 1 ? 'upravo sada' : m < 60 ? `prije ${m} min` : m < 1440 ? `prije ${Math.round(m / 60)} h` : d.toLocaleDateString('hr-HR', {day: 'numeric', month: 'numeric', year: 'numeric'}) };

const upit = (ctx, u) => {
  const mail = jeEmail(u.kontakt), tel = !mail && telLink(u.kontakt), novi = u.status === 'novi', stav = status => ctx.spremiste.izmijeni('upiti', u.id, {status});
  return h('article.upit' + (novi ? '' : '.rijesen'), h('header', h('h3', u.ime), h('small', `${u.izvor === 'stranica' ? 'Sa stranice' : 'Upisano ručno'}, ${vrijeme(u.nastao)}`)),
    u.opis && h('p.opis', u.opis),
    h('div.akcije', mail ? h('a.gumb', {href: 'mailto:' + encodeURIComponent(u.kontakt.trim()).replace('%40', '@')}, ik('mail'), u.kontakt) : tel ? h('a.gumb', {href: tel}, ik('telefon'), u.kontakt) : h('span', u.kontakt),
      novi && [h('a.gumb.glavni', {href: '#upiti--pretvori--' + encodeURIComponent(u.id)}, 'Pretvori u posao'),
        h('button.gumb.tekst', {type: 'button', onclick: () => prati(stav('odbijen'), 'Upit je odbijen.', {akcija: 'Poništi', radi: () => prati(stav('novi'), 'Upit je vraćen.')})}, 'Odbij')],
      !novi && h('span.ishod', u.status === 'posao' ? 'Postao je posao' : 'Odbijen'),
      u.status === 'odbijen' && h('button.gumb.tekst', {type: 'button', onclick: () => prati(stav('novi'), 'Upit je vraćen.')}, ik('vrati'), 'Vrati')));
};

export const upiti = ctx => {
  const svi = [...ctx.stanje.upiti].sort((a, b) => b.nastao - a.nastao), novi = svi.filter(u => u.status === 'novi'), stari = svi.filter(u => u.status !== 'novi');
  return [
    ctx.zaglavlje('Upiti', {pod: novi.length ? `Novih: ${novi.length}` : 'Sve je riješeno'}),
    h('div.traka', h('a.gumb.glavni', {href: '#upiti--novi-upit'}, ik('plus'), 'Novi upit')),
    h('div.popis', novi.length ? novi.map(u => upit(ctx, u)) : h('p.prazno.veliko', 'Nema novih upita. Upiti sa stranice pojavit će se ovdje sami.')),
    stari.length > 0 && h('details', {'data-o': 'stari'}, h('summary', `Riješeni (${stari.length})`), h('div.popis', stari.map(u => upit(ctx, u))))
  ];
};

export const upitObrazac = ctx => {
  let poslano = false;
  const f = h('form', {id: 'obrazac', novalidate: true, onsubmit: e => {
    e.preventDefault(); if (poslano) return;
    const d = podaci(f), greske = {}; for (const k in d) d[k] = d[k].trim();
    if (!d.ime) greske.ime = 'Upišite ime.'; if (d.kontakt.length < 3) greske.kontakt = 'Upišite telefon ili e-mail.';
    pokaziGreske(f, greske); if (Object.keys(greske).length) return;
    poslano = true;
    prati(ctx.spremiste.novi('upiti', {ime: d.ime, kontakt: d.kontakt, opis: d.opis, status: 'novi', izvor: 'rucno'}), 'Upit je dodan.'); ctx.zatvori();
  }}, polje('Ime i prezime', 'ime', {autocomplete: 'off', maxlength: 120}), polje('Telefon ili e-mail', 'kontakt', {autocomplete: 'off', maxlength: 120}), polje('Opis radova', 'opis', {redova: 5, maxlength: 4000}));
  return {naslov: 'Novi upit', sadrzaj: f, obrazac: true, dno: [h('button.gumb.glavni', {type: 'submit', form: 'obrazac'}, 'Spremi'), h('button.gumb', {type: 'button', onclick: ctx.zatvori}, 'Odustani')]};
};
