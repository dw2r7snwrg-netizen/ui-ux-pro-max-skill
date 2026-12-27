import {h, ik, krug, osobe} from './dom.js';
import {danas, dodajDane, dodajMjesece, tjedan, mjesec, raspon, uRasponu, dm, dugiDan, DANI, DANI_PUNO, MJESECI, danUTjednu} from './datumi.js';
import {stanjePosla, bojaZa} from './pravila.js';

const vid = {dan: danas(), nacin: 'tjedan'};
export const odabraniDan = () => vid.dan;

const redoslijed = (a, b) => a.od.localeCompare(b.od) || a.klijent.localeCompare(b.klijent, 'hr');
const naDan = (poslovi, d) => poslovi.filter(p => uRasponu(d, p.od, p.do)).sort(redoslijed);
const dana = p => (Date.parse(p.do) - Date.parse(p.od)) / 864e5 + 1;
export const kojiDan = (p, d) => dana(p) > 1 && `${(Date.parse(d) - Date.parse(p.od)) / 864e5 + 1}. od ${dana(p)} dana`;
const velikim = s => s[0].toLocaleUpperCase('hr') + s.slice(1);

export const kartica = (ctx, p, {dan, put = 'raspored'} = {}) => {
  const s = stanjePosla(p);
  return h('a.posao.' + s.id, {href: `#${put}--posao--${encodeURIComponent(p.id)}`},
    h('b', p.klijent), h('span.st', s.id === 'gotovo' && ik('kvacica'), s.naziv),
    p.adresa && h('span.adr', p.adresa),
    h('span.dolje', osobe(ctx, p.ljudi), h('span.kad', dan ? kojiDan(p, dan) : raspon(p.od, p.do))));
};

/** Upozorenje za rijedak slučaj da dvoje ljudi u istom trenutku spremi istu osobu. */
const dvostruki = (ctx, poslovi, dan) => {
  const br = {};
  naDan(poslovi, dan).filter(p => p.status !== 'gotovo').forEach(p => p.ljudi.forEach(o => (br[o] ??= []).push(p.klijent)));
  return Object.entries(br).filter(([, k]) => k.length > 1).map(([o, k]) => h('p.sukob', ik('paznja'), `${ctx.ime(o)} je ${dm(dan)} na više poslova: ${k.join(', ')}. Promijenite ljude na jednom od njih.`));
};

const slobodni = (ctx, poslovi, dan) => {
  const rade = new Set(naDan(poslovi, dan).filter(p => p.status !== 'gotovo').flatMap(p => p.ljudi)), tko = ctx.stanje.ljudi.filter(o => o.aktivan && o.uloga !== 'vlasnik');
  const s = tko.filter(o => !rade.has(o.id));
  return tko.length > 0 && h('p.slobodni', h('b', s.length ? 'Slobodni:' : 'Nitko nije slobodan.'), s.length > 0 && osobe(ctx, s.map(o => o.id)));
};

const popisDana = (ctx, poslovi, dan) => {
  const ovaj = naDan(poslovi, dan), d = danas();
  return h('section.dan', h('h2', dan === d ? 'Danas' : dan === dodajDane(d, 1) ? 'Sutra' : `${DANI_PUNO[danUTjednu(dan)]}, ${dm(dan)}`),
    h('div.popis', ovaj.length ? ovaj.map(p => kartica(ctx, p, {dan})) : h('p.prazno', 'Nema poslova.')), dvostruki(ctx, poslovi, dan), slobodni(ctx, poslovi, dan));
};

const odaberi = (ctx, d) => () => { vid.dan = d; ctx.crtaj() };
const naziv = (d, poslovi) => `${DANI_PUNO[danUTjednu(d)]} ${dm(d)}, ${poslovi.length ? 'poslova: ' + poslovi.length : 'slobodno'}`;

/** Traka tjedna na mobitelu: točke su ljudi koji taj dan rade. */
const traka7 = (ctx, poslovi, dani) => h('div.tjedan', {role: 'group', 'aria-label': 'Dan'}, dani.map(d => {
  const ovaj = naDan(poslovi, d), tko = [...new Set(ovaj.filter(p => p.status !== 'gotovo').flatMap(p => p.ljudi))];
  return h('button', {type: 'button', 'aria-pressed': String(d === vid.dan), 'aria-current': d === danas() ? 'date' : null, 'data-f': 'd' + d, 'aria-label': naziv(d, ovaj), onclick: odaberi(ctx, d)},
    DANI[danUTjednu(d)], h('b', +d.slice(8)), h('span.tocke', tko.slice(0, 4).map(o => h('i', {style: `--c:${bojaZa(ctx.osoba(o)).hex}`}))));
}));

/** Tjedan na velikom ekranu: redovi su ljudi, stupci dani, posao je potez u boji osobe. */
const ploca = (ctx, poslovi, dani) => {
  const [od, doo] = [dani[0], dani[6]], uTjednu = poslovi.filter(p => p.od <= doo && od <= p.do).sort(redoslijed);
  const ljudi = ctx.stanje.ljudi.filter(o => uTjednu.some(p => p.ljudi.includes(o.id)) || o.aktivan && o.uloga !== 'vlasnik');
  const redovi = [...ljudi.map(o => ({o, sud: p => p.ljudi.includes(o.id)})), {sud: p => !p.ljudi.length}];
  return h('div.ploca', h('div.red.glava', h('div.ime'), dani.map((d, i) => h('div.dan-g' + (d === danas() ? '.danas' : ''), h('span', DANI[i]), ' ', h('b', dm(d))))),
    redovi.map(({o, sud}) => {
      const moji = uTjednu.filter(sud), staze = [];
      if (!o && !moji.length) return null;
      const potezi = moji.map(p => {
        const a = Math.max(0, dani.indexOf(p.od < od ? od : p.od)), b = dani.indexOf(p.do > doo ? doo : p.do), st = stanjePosla(p);
        let s = staze.findIndex(kraj => kraj < a); if (s < 0) s = staze.length; staze[s] = b;
        return h('a.potez.' + st.id + (o ? '' : '.bez') + (p.od < od ? '.prije' : '') + (p.do > doo ? '.poslije' : ''), {href: '#raspored--posao--' + encodeURIComponent(p.id), style: `--c:${bojaZa(o).hex};grid-column:${a + 2}/${b + 3};grid-row:${s + 1}`,
          'aria-label': `${p.klijent}, ${raspon(p.od, p.do)}, ${st.naziv}`}, st.id === 'gotovo' && ik('kvacica'), st.id === 'rok' && ik('paznja'), h('span', p.klijent));
      });
      const visina = `1/${Math.max(1, staze.length) + 1}`;
      return h('div.red', h('div.ime', {style: `grid-row:${visina}`}, o ? [krug(o), o.ime] : 'Bez ljudi'), dani.map((d, i) => h('div.polje-dana' + (d === danas() ? '.danas' : ''), {style: `grid-column:${i + 2};grid-row:${visina}`})), potezi);
    }));
};

const mreza = (ctx, poslovi, dani) => h('div.mreza', DANI.map(d => h('div.zag', d)), dani.map(d => {
  const ovaj = naDan(poslovi, d), oznake = ovaj.flatMap(p => (p.ljudi.length ? p.ljudi : [null]).map(o => ({o, p}))), izvan = d.slice(0, 7) !== vid.dan.slice(0, 7), stane = oznake.length > 3 ? 2 : 3;
  return h('button.celija' + (izvan ? '.izvan' : '') + (d === danas() ? '.danas' : ''), {type: 'button', 'aria-pressed': String(d === vid.dan), 'data-f': 'd' + d, 'aria-label': naziv(d, ovaj), onclick: odaberi(ctx, d)},
    h('span.broj-dana', +d.slice(8)), oznake.slice(0, stane).map(({o, p}) => h('i' + (o ? '' : '.bez') + (p.status === 'gotovo' ? '.gotovo' : ''), {style: o && `--c:${bojaZa(ctx.osoba(o)).hex}`}, o ? ctx.ime(o).split(' ')[0] : 'Nitko', h('span', ' ' + p.klijent))), oznake.length > stane && h('small', '+' + (oznake.length - stane)));
}));

export const raspored = ctx => {
  const {poslovi, ljudi} = ctx.stanje, siroko = matchMedia('(min-width:1000px)').matches, bira = ctx.moze('prikaz'), poMjesecu = bira && vid.nacin === 'mjesec';
  const dani = poMjesecu ? mjesec(vid.dan) : tjedan(vid.dan), sto = poMjesecu ? 'mjesec' : 'tjedan';
  const pomakni = k => () => { vid.dan = poMjesecu ? dodajMjesece(vid.dan, k) : dodajDane(vid.dan, 7 * k); ctx.crtaj() };
  const daleko = siroko || poMjesecu ? !dani.includes(danas()) || poMjesecu && vid.dan.slice(0, 7) !== danas().slice(0, 7) : vid.dan !== danas();
  const [naslov, pod] = poMjesecu ? [velikim(MJESECI[+vid.dan.slice(5, 7) - 1]), vid.dan.slice(0, 4) + '.'] : siroko ? ['Raspored', raspon(dani[0], dani[6])] : [DANI_PUNO[danUTjednu(vid.dan)], dugiDan(vid.dan)];
  return [
    ctx.zaglavlje(naslov, {pod,
      desno: [daleko && h('button.gumb.mali', {type: 'button', 'data-f': 'danas', onclick: odaberi(ctx, danas())}, 'Danas'),
        h('button.kv', {type: 'button', 'aria-label': 'Prethodni ' + sto, 'data-f': 'prije', onclick: pomakni(-1)}, ik('lijevo')), h('button.kv', {type: 'button', 'aria-label': 'Sljedeći ' + sto, 'data-f': 'poslije', onclick: pomakni(1)}, ik('desno'))],
      ispod: !siroko && !poMjesecu && traka7(ctx, poslovi, dani)}),
    h('div.traka', bira && h('div.izbor', {role: 'group', 'aria-label': 'Prikaz'}, [['tjedan', 'Tjedan'], ['mjesec', 'Mjesec']].map(([id, n]) => h('button', {type: 'button', 'aria-pressed': String(vid.nacin === id), 'data-f': id, onclick: () => { vid.nacin = id; ctx.crtaj() }}, n))),
      h('a.gumb.glavni', {href: '#raspored--uredi--novi'}, ik('plus'), 'Novi posao')),
    poMjesecu ? h('div.mj', h('div', mreza(ctx, poslovi, dani), h('p.legenda', osobe(ctx, ljudi.filter(o => o.aktivan && (o.uloga !== 'vlasnik' || poslovi.some(p => p.ljudi.includes(o.id)))).map(o => o.id)))), popisDana(ctx, poslovi, vid.dan)) :
      siroko ? h('div', ploca(ctx, poslovi, dani), dani.flatMap(d => dvostruki(ctx, poslovi, d))) :
        h('div', popisDana(ctx, poslovi, vid.dan), popisDana(ctx, poslovi, dodajDane(vid.dan, 1)))
  ];
};
