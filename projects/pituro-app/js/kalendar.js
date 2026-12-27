import {h, ik} from './dom.js';
import {danas, dodajDane, dodajMjesece, tjedan, mjesec, raspon, uRasponu, dm, DANI, DANI_PUNO, MJESECI, danUTjednu} from './datumi.js';
import {statusZa, sukobi} from './pravila.js';

const vid = {dan: danas(), nacin: 'tjedan', osoba: ''};
export const odabraniDan = () => vid.dan;

const poslaIli = n => n + (n < 5 ? ' posla' : ' poslova');
const redoslijed = (a, b) => a.od.localeCompare(b.od) || a.klijent.localeCompare(b.klijent, 'hr');

export const kartica = (ctx, p, {dan, put = 'kalendar'} = {}) => {
  const ljudi = p.ljudi.map(ctx.ime), k = p.od === p.do ? null : dan && `${(Date.parse(dan) - Date.parse(p.od)) / 864e5 + 1}. od ${(Date.parse(p.do) - Date.parse(p.od)) / 864e5 + 1} dana`;
  return h('a.posao.' + p.status, {href: `#${put}--posao--${encodeURIComponent(p.id)}`},
    h('b', p.klijent), h('span.st', p.status === 'gotovo' && ik('kvacica'), statusZa(p.status).naziv),
    p.adresa && h('span.adr', p.adresa),
    h('span.tko', ljudi.length ? ljudi.join(', ') : 'Nitko nije dodijeljen', (k || !dan) && h('span.kad', dan ? k : raspon(p.od, p.do))));
};

const zauzeti = (ctx, poslovi, dan) => {
  const br = {};
  poslovi.filter(p => p.status !== 'gotovo' && uRasponu(dan, p.od, p.do)).forEach(p => p.ljudi.forEach(o => (br[o] ??= []).push(p.klijent)));
  return Object.entries(br).filter(([, k]) => k.length > 1).map(([o, k]) => h('p.sukob', ik('paznja'), `${ctx.ime(o)} je na ${poslaIli(k.length)}: ${k.join(', ')}`));
};

const popisDana = (ctx, poslovi, svi, dan, naslov = 'h2') => {
  const ovaj = poslovi.filter(p => uRasponu(dan, p.od, p.do)).sort(redoslijed);
  return h('section.dan' + (dan === danas() ? '.danas' : ''), h(naslov, h('span', DANI_PUNO[danUTjednu(dan)]), ' ', h('span.br', dm(dan)), dan === danas() && h('em', 'danas')),
    h('div.poslovi', ovaj.length ? ovaj.map(p => kartica(ctx, p, {dan})) : h('p.prazno', 'Slobodno'), zauzeti(ctx, svi, dan)));
};

/** Tjedan na velikom ekranu: redovi su ljudi, stupci dani, posao je potez preko dana. */
const ploca = (ctx, poslovi, dani) => {
  const [od, doo] = [dani[0], dani[6]], uTjednu = poslovi.filter(p => p.od <= doo && od <= p.do).sort(redoslijed);
  const ljudi = ctx.stanje.ljudi.filter(o => (o.aktivan || uTjednu.some(p => p.ljudi.includes(o.id))) && (!vid.osoba || o.id === vid.osoba));
  const redovi = [...ljudi.map(o => ({ime: o.ime, sud: p => p.ljudi.includes(o.id)})), {ime: 'Bez ljudi', prazan: true, sud: p => !p.ljudi.length}];
  return h('div.ploca', h('div.red.glava', h('div.ime'), dani.map((d, i) => h('div.dan' + (d === danas() ? '.danas' : ''), h('span', DANI[i]), ' ', h('b', dm(d))))),
    redovi.map(r => {
      const moji = uTjednu.filter(r.sud), staze = [];
      if (r.prazan && !moji.length) return null;
      const potezi = moji.map(p => {
        const a = Math.max(0, dani.indexOf(p.od < od ? od : p.od)), b = dani.indexOf(p.do > doo ? doo : p.do);
        let s = staze.findIndex(kraj => kraj < a); if (s < 0) s = staze.length; staze[s] = b;
        const dvostruko = !r.prazan && p.status !== 'gotovo' && moji.some(q => q !== p && q.status !== 'gotovo' && q.od <= p.do && p.od <= q.do);
        return h('a.potez.' + p.status + (p.od < od ? '.prije' : '') + (p.do > doo ? '.poslije' : ''), {href: '#kalendar--posao--' + encodeURIComponent(p.id), style: `grid-column:${a + 2}/${b + 3};grid-row:${s + 1}`,
          'aria-label': `${p.klijent}, ${raspon(p.od, p.do)}, ${statusZa(p.status).naziv}${dvostruko ? ', preklapa se s drugim poslom' : ''}`}, dvostruko ? ik('paznja') : p.status === 'gotovo' && ik('kvacica'), h('span', p.klijent));
      });
      return h('div.red' + (r.prazan ? '.bez' : ''), h('div.ime', {style: `grid-row:1/${Math.max(1, staze.length) + 1}`}, r.ime), dani.map((d, i) => h('div.polje-dana' + (d === danas() ? '.danas' : ''), {style: `grid-column:${i + 2};grid-row:1/${Math.max(1, staze.length) + 1}`})), potezi);
    }));
};

const mreza = (ctx, poslovi, dani) => h('div.mreza', DANI.map(d => h('div.zag', d)), dani.map(d => {
  const ovaj = poslovi.filter(p => uRasponu(d, p.od, p.do)).sort(redoslijed), izvan = d.slice(0, 7) !== vid.dan.slice(0, 7);
  return h('button.celija' + (izvan ? '.izvan' : '') + (d === danas() ? '.danas' : ''), {type: 'button', 'aria-pressed': String(d === vid.dan), 'data-f': d, 'aria-label': `${dm(d)} ${ovaj.length ? 'Poslova: ' + ovaj.length : 'Slobodno'}`,
    onclick: () => { vid.dan = d; ctx.crtaj() }}, h('span.broj', +d.slice(8)), h('span.oznake', ovaj.slice(0, 3).map(p => h('i.' + p.status, h('span', p.klijent))), ovaj.length > 3 && h('small', '+' + (ovaj.length - 3))));
}));

/** Na mobitelu današnji dan stoji prvi, a raniji dani ovog tjedna su složeni ispod. */
const tjedanPopis = (ctx, poslovi, svi, dani) => {
  const i = Math.max(0, dani.indexOf(danas())), crt = d => popisDana(ctx, poslovi, svi, d);
  return h('div.dani', dani.slice(i).map(crt), i > 0 && h('details', {'data-o': 'raniji'}, h('summary', 'Raniji dani ovog tjedna'), dani.slice(0, i).map(crt)));
};

export const kalendar = ctx => {
  const {stanje} = ctx, svi = stanje.poslovi, poslovi = vid.osoba ? svi.filter(p => p.ljudi.includes(vid.osoba)) : svi;
  const dani = vid.nacin === 'tjedan' ? tjedan(vid.dan) : mjesec(vid.dan);
  const pomakni = k => { vid.dan = vid.nacin === 'tjedan' ? dodajDane(vid.dan, 7 * k) : dodajMjesece(vid.dan, k); ctx.crtaj() };
  const naslov = vid.nacin === 'tjedan' ? raspon(dani[0], dani[6]) : `${MJESECI[+vid.dan.slice(5, 7) - 1]} ${vid.dan.slice(0, 4)}.`;
  const siroko = matchMedia('(min-width:1000px)').matches;
  return [
    ctx.zaglavlje('Kalendar', ctx.moze('uredi') && h('a.gumb.zuti', {href: '#kalendar--uredi--novi'}, ik('plus'), 'Novi posao')),
    h('div.traka',
      h('div.pomak', h('button.kv', {type: 'button', 'aria-label': vid.nacin === 'tjedan' ? 'Prethodni tjedan' : 'Prethodni mjesec', 'data-f': 'prije', onclick: () => pomakni(-1)}, ik('lijevo')),
        h('p.kada', {'aria-live': 'polite'}, naslov),
        h('button.kv', {type: 'button', 'aria-label': vid.nacin === 'tjedan' ? 'Sljedeći tjedan' : 'Sljedeći mjesec', 'data-f': 'poslije', onclick: () => pomakni(1)}, ik('desno'))),
      h('div.izbor', {role: 'group', 'aria-label': 'Prikaz'}, [['tjedan', 'Tjedan'], ['mjesec', 'Mjesec']].map(([id, n]) => h('button', {type: 'button', 'aria-pressed': String(vid.nacin === id), 'data-f': id, onclick: () => { vid.nacin = id; ctx.crtaj() }}, n))),
      h('button.gumb.danas-g', {type: 'button', 'data-f': 'danas', disabled: dani.includes(danas()) && (vid.nacin === 'tjedan' || vid.dan === danas()), onclick: () => { vid.dan = danas(); ctx.crtaj() }}, 'Danas'),
      h('label.filtar', h('span.sr', 'Prikaži poslove za'), h('select', {'data-f': 'osoba', onchange: e => { vid.osoba = e.target.value; ctx.crtaj() }},
        h('option', {value: ''}, 'Svi ljudi'), stanje.ljudi.filter(o => o.aktivan).map(o => h('option', {value: o.id, selected: o.id === vid.osoba}, o.id === ctx.ja.id ? 'Moji poslovi' : o.ime))))),
    vid.nacin === 'mjesec' ? h('div.mj', mreza(ctx, poslovi, dani), popisDana(ctx, poslovi, svi, vid.dan)) :
      siroko ? h('div', ploca(ctx, poslovi, dani), h('div.upoz', dani.flatMap(d => zauzeti(ctx, svi, d).map(e => (e.append(` (${DANI[danUTjednu(d)]} ${dm(d)})`), e))))) :
        tjedanPopis(ctx, poslovi, svi, dani),
    h('p.legenda', h('span.dogovoreno', 'Dogovoreno'), h('span.u-tijeku', 'U tijeku'), h('span.gotovo', 'Gotovo'))
  ];
};
