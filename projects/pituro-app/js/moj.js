// Radnikov zaslon: samo njegovi poslovi, bez izbornika i bez biranja prikaza. Vlasnik ga može otvoriti kao pregled.
import {h, ik, osobe} from './dom.js';
import {danas, dugiDan, raspon, DANI_PUNO, danUTjednu} from './datumi.js';
import {mojiPoslovi, telLink, kartaLink} from './pravila.js';
import {kojiDan} from './raspored.js';
import {oznaciGotovo, ponisti} from './poslovi.js';

const tijelo = (ctx, p, tko, gotovo) => {
  const tel = telLink(p.telefon), karta = kartaLink(p.adresa), drugi = p.ljudi.filter(o => o !== tko);
  return [p.opis && h('p.opis', p.opis), drugi.length > 0 && h('p.s-kim', h('b', 'Radite s:'), osobe(ctx, drugi)),
    (tel || karta) && h('div.akcije.pola', tel && h('a.gumb', {href: tel, 'aria-label': `Nazovi: ${p.klijent}`}, ik('telefon'), 'Nazovi'), karta && h('a.gumb', {href: karta, target: '_blank', rel: 'noopener', 'aria-label': `Karta: ${p.adresa}`}, ik('karta'), 'Karta')),
    gotovo && h('button.gumb.glavni.siroki', {type: 'button', 'data-f': 'g-' + p.id, 'aria-label': `Gotovo: ${p.klijent}`, onclick: () => oznaciGotovo(ctx, p)}, ik('kvacica'), 'Gotovo')];
};
const velika = (ctx, p, tko) => h('article.moj', h('div.naslov', h('h3', p.klijent), h('span.kad', p.do < danas() ? raspon(p.od, p.do) : kojiDan(p, danas()))), p.adresa && h('p', p.adresa), tijelo(ctx, p, tko, true));
const mala = (ctx, p, tko, sutra) => h('details.moj', {'data-o': 'm-' + p.id}, h('summary', h('span', h('b', p.klijent), !sutra && h('span.kad', raspon(p.od, p.do)), p.adresa && h('span', p.adresa))), tijelo(ctx, p, tko, false));

export const moj = (ctx, tko = ctx.ja.id) => {
  const m = mojiPoslovi(ctx.stanje.poslovi, tko), d = danas();
  const dio = (naslov, popis, crt) => popis.length > 0 && h('section.dan', h('h2', naslov), h('div.popis', popis.map(crt)));
  return [
    ctx.zaglavlje('Bok, ' + ctx.ime(tko).split(' ')[0], {pod: `${DANI_PUNO[danUTjednu(d)]}, ${dugiDan(d)}`}),
    dio('Rok je prošao', m.rok, p => velika(ctx, p, tko)),
    dio('Danas', m.danas, p => velika(ctx, p, tko)) || h('section.dan', h('h2', 'Danas'), h('p.prazno.veliko', 'Danas nemate poslova.')),
    dio('Sutra', m.sutra, p => mala(ctx, p, tko, true)),
    dio('Kasnije', m.kasnije, p => mala(ctx, p, tko)),
    m.gotovi.length > 0 && h('details.gotovi', {'data-o': 'gotovi'}, h('summary', 'Gotovi poslovi'), h('div.popis', m.gotovi.map(p => h('div.gotov', h('span', h('b', p.klijent), h('span', raspon(p.od, p.do))), (ctx.moze('uredi') || p.gotovoTko === ctx.ja.id) && h('button.gumb', {type: 'button', 'data-f': 'p-' + p.id, 'aria-label': `Poništi: ${p.klijent}`, onclick: () => ponisti(ctx, p)}, 'Poništi')))))
  ];
};
