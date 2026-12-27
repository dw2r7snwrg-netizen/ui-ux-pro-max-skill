const {chromium}=require('playwright'),fs=require('fs');const F='/home/user/ui-ux-pro-max-skill/projects/pituro-app/fonts/';const b=f=>'data:font/woff2;base64,'+fs.readFileSync(F+f).toString('base64');
const R=JSON.parse(fs.readFileSync('titl.json'));
const face=[500,600,700].map(w=>`@font-face{font-family:B;font-weight:${w};src:url(${b(`barlow-latin-ext-${w}-normal.woff2`)});unicode-range:U+0100-02AF}@font-face{font-family:B;font-weight:${w};src:url(${b(`barlow-latin-${w}-normal.woff2`)});unicode-range:U+0000-00FF,U+2000-206F}`).join('')+`@font-face{font-family:L;font-weight:400 900;font-stretch:62% 125%;src:url(${b('logo.woff2')})}`;
const mark=(s,a,c)=>`<svg width="${s}" height="${s}" viewBox="0 0 34 34"><path d="M0 0h34v34H0z" fill="${a}"/><path d="M25 10h4v8H17v3" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M6 7h19v8H6zM15 20h4v9h-4z" fill="${c}"/></svg>`;
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});let h=`<style>${face}*{box-sizing:border-box;margin:0}body{background:transparent;font:700 64px/1.12 B;color:#141412}div[id]{display:inline-block;margin:14px 0}
.t{padding:16px 26px 20px;background:#141412;color:#fff;border-radius:16px;font-size:62px;line-height:1.14;font-weight:700;text-align:center;white-space:nowrap}.t .on{color:#fbc80c}
.k{display:inline-flex!important;align-items:stretch;border-radius:16px;overflow:hidden;font-size:66px;line-height:96px;height:96px}.k b{background:#fbc80c;color:#141412;width:96px;text-align:center;font-weight:700}.k span{background:#fff;color:#141412;padding:0 30px 0 26px;font-weight:700;letter-spacing:-.005em;white-space:nowrap}
.lg{display:inline-flex!important;align-items:center;gap:14px;background:#fbc80c;border-radius:14px;padding:12px 20px 12px 12px;font:800 38px/1 L;font-stretch:125%;letter-spacing:-.02em}
.hk{font-size:128px;line-height:.98;font-weight:700;letter-spacing:-.015em;color:#fff;text-align:left;white-space:nowrap}.hk i{font-style:normal;display:table;background:#141412;padding:8px 26px 18px;border-radius:14px;margin-bottom:10px}.hk i+i{background:#fbc80c;color:#141412}
</style>`;const ids=[];const add=(id,cls,html)=>{h+=`<div id="${id}" class="${cls}">${html}</div><br>`;ids.push(id)};
R.titl.forEach((w,i)=>{w.redovi.flat().forEach((_,k)=>{let n=0;add(`t${i}-${k}`,'t',w.redovi.map(r=>r.map(x=>`<span class="${n++===k?'on':''}">${x}</span>`).join(' ')).join('<br>'))})});
R.koraci.forEach((k,i)=>add('k'+(i+1),'k',`<b>${i+1}</b><span>${k}</span>`));
add('logo','lg',mark(50,'#fff','#141412')+'Pituro');add('hook','hk','<i>Pukotine na zidu?</i><i>Od početka do kraja</i>');
add('zlogo','',`<span style="display:flex;align-items:center;gap:30px;font:800 150px/1 L;font-stretch:125%;letter-spacing:-.03em">${mark(170,'#fff','#141412')}Pituro</span>`);
add('zmoto','',`<span style="display:block;text-align:center;font-weight:600;font-size:78px;line-height:1.1">Ljepota prostora<br>je preciznost izvedbe</span>`);
add('zcta','',`<span style="display:block;background:#141412;color:#fff;border-radius:22px;padding:30px 54px 36px;font-size:70px;font-weight:700;line-height:1">Pošaljite nam poruku</span>`);
add('zpod','',`<span style="display:block;font-size:46px;font-weight:600">Soboslikarski radovi i obnova zidova</span>`);
await p.setContent(h);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);const sz={};for(const i of ids){const e=p.locator('[id="'+i+'"]');await e.screenshot({path:`ov/${i}.png`,omitBackground:true});const q=await e.boundingBox();sz[i]=[Math.round(q.width),Math.round(q.height)]}
console.log(Object.entries(sz).filter(([k])=>!/-[1-9]/.test(k)).map(([k,v])=>k+':'+v.join('x')).join('  '));await br.close()})()
