import soundfile as sf,numpy as np,json
S='/tmp/claude-0/s/011613919403/scratchpad/'
#      natpis (redovi)                                             vizual od pocetka recenice do pocetka sljedece (najmanje, s)
L=[([['Pukotine','na','zidu?']],None),([['Ovako','ga','obnavljamo,'],['od','početka','do','kraja.']],None),([['Prvo','sklonimo','namještaj'],['i','zaštitimo','pod.']],3.0),([['Zatim','očistimo'],['i','zapunimo','pukotine.']],3.1),([['Cijeli','zid','gletamo','i','brusimo,'],['dok','ne','bude','potpuno','ravan.']],5.7),([['Temeljni','premaz','veže','podlogu,'],['pa','se','boja','jednako','upije.']],3.8),([['Slijede','dva','sloja','boje.']],4.6),([['Nijansu','birate','vi.']],2.3),([['Na','kraju','očistimo','prostor'],['i','s','vama','pregledamo','svaki','detalj.']],4.4),([['Pituro.']],None),([['Pošaljite','nam','poruku'],['i','dogovorite','pregled.']],3.6)]
x=[]; 
for i in range(10):
    a,sr=sf.read(S+f'tts/t/g7-{i}.wav',dtype='float32'); e=np.array([np.abs(a[k:k+441]).max() for k in range(0,len(a)-441,441)]); v=np.where(e>.015)[0]; b=a[max(0,v[0]*441-1300):v[-1]*441+3500].copy(); n=600; b[:n]*=np.linspace(0,1,n); b[-2500:]*=np.linspace(1,0,2500)**1.5; x.append((b,e,v))
def pauza(i):
    e,v=x[i][1],x[i][2]; g=max(zip(v[1:]-v[:-1],v[:-1],v[1:])); return (g[1]-v[0]+3)/100,(g[2]-v[0]+3)/100     # najdulja pauza u recenici
mix=np.zeros(44100*60,'f'); T=[]; t=.30; vid=0
def stavi(i,t): b=x[i][0]; k=int(t*sr); mix[k:k+len(b)]+=b; return len(b)/sr-.07
def rijeci(red,a,b):
    w=[q for r in red for q in r]; c=np.cumsum([0]+[len(q)+1.5 for q in w]); return [round(a+(b-a)*k/c[-1],3) for k in c[:-1]]
d=stavi(0,t); p=pauza(0); T.append((0,t,t+p[0])); T.append((1,t+p[1],t+d)); t+=d+.35
for i in range(1,8):
    d=stavi(i,t); T.append((i+1,t,t+d)); t+=max(L[i+1][1],d+.25)
kraj=t; t+=.55; d=stavi(8,t); T.append((9,t,t+d)); t+=d+.30; d=stavi(9,t); T.append((10,t,t+d)); tr=round(t+d+1.3,2)
sf.write(S+'rek/glas.wav',mix[:int(tr*sr)],sr)
json.dump(dict(titl=[dict(redovi=L[k][0]) for k,_,_ in T],koraci=['Zaštita','Pukotine','Glet i brušenje','Temelj','Boja','Predaja']),open(S+'rek/titl.json','w'))
json.dump(dict(trajanje=tr,rec=[dict(a=round(a,3),b=round(b,3),w=rijeci(L[k][0],a,b)) for k,a,b in T],kraj=round(kraj,3)),open(S+'rek/plan.json','w'))
print('trajanje',tr,[(k,round(a,2),round(b,2)) for k,a,b in T],'kraj',kraj)
