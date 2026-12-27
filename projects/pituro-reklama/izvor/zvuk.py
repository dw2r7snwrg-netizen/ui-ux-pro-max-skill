import numpy as np,soundfile as sf,json,sys
from scipy.signal import butter,sosfilt,fftconvolve
import film as F
SR=44100; N=int(F.TR*SR); t=np.arange(N)/SR; rng=np.random.default_rng(1)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a,'low',fs=SR,output='sos'),x)
def hp(x,a,o=2): return sosfilt(butter(o,a,'high',fs=SR,output='sos'),x)
sfx=np.zeros((N,2)); mus=np.zeros((N,2))
def dod(b,x,ta,g=1.,pan=0.):
    k=int(ta*SR); 
    if k<0: x=x[-k:]; k=0
    x=x[:max(0,N-k)]; b[k:k+len(x),0]+=x*g*np.cos((pan+1)*np.pi/4)*1.2; b[k:k+len(x),1]+=x*g*np.sin((pan+1)*np.pi/4)*1.2
def env(n,a,r): e=np.ones(n); A=min(n//2,int(a*SR)); Q=min(n//2,int(r*SR)); e[:A]=np.sin(np.linspace(0,np.pi/2,A))**2; e[-Q:]*=np.cos(np.linspace(0,np.pi/2,Q))**2; return e
def sum_(d): return rng.normal(size=int(d*SR))
def fijuk(d,f0,f1):     # zrak: sum kojem se pomice boja tona
    n=int(d*SR); x=rng.normal(size=n); o=np.zeros(n); m=10
    for i in range(m): f=f0*(f1/f0)**((i+.5)/m); c=np.linspace(0,m,n); w=np.clip(1-np.abs(c-i-.5),0,1); o+=bp(x,f*.7,f*1.4)*w
    return o/np.abs(o).max()*np.sin(np.linspace(0,np.pi,n))**1.3
def udar(f=70,d=.22): n=int(d*SR); q=np.arange(n)/SR; return np.sin(2*np.pi*(f*q+f*.9*.03*(1-np.exp(-q/.03))))*np.exp(-q/.055)+lp(rng.normal(size=n),900)*np.exp(-q/.012)*.7
def struganje(d,a,b,zr): n=int(d*SR); x=bp(rng.normal(size=n),a,b); m=lp(np.abs(rng.normal(size=n)),zr); m/=m.mean(); return x*np.clip(m,0,2.2)*env(n,.05,.08)/np.abs(x).max()
def zvono(f,d=.9): n=int(d*SR); q=np.arange(n)/SR; return (np.sin(2*np.pi*f*q)+.35*np.sin(2*np.pi*2*f*q)*np.exp(-q/.12)+.12*np.sin(2*np.pi*3.01*f*q)*np.exp(-q/.06))*np.exp(-q/(d*.28))*np.minimum(1,q/.003)
# uvod, namjestaj, folija, traka
dod(sfx,fijuk(1.7,300,1500),1.55,.10)
for k,(n,a) in enumerate(F.IZ.items()): dod(sfx,fijuk(.7,500,2200),a+.05,.13,-.2-.1*k)
n=int(1.35*SR); c=np.zeros(n); q=rng.integers(0,n-400,900); c[q]=rng.normal(size=900)*rng.pareto(2.5,900).clip(0,4); c=bp(c,2200,9500); c=c/np.abs(c).max()*env(n,.1,.2); dod(sfx,c,F.T1+1.0,.30); dod(sfx,struganje(1.3,900,3500,30),F.T1+1.0,.05)
def ljep(d): n=int(d*SR); q=np.arange(n)/SR; x=bp(rng.normal(size=n),1200,6500)*(.55+.45*np.sign(np.sin(2*np.pi*np.cumsum(95+25*np.sin(q*9))/SR))); return x/np.abs(x).max()*env(n,.02,.03)
dod(sfx,ljep(.85),F.T1+1.72,.11,.1)
# spahtla, gleterica, brusilica
for p,q,a,b in F.SPT: dod(sfx,struganje(b-a+.05,1500,6000,55),a,.20,np.clip(p[0],-.6,.6))
for x,_,_,a,b in F.GL: dod(sfx,struganje(b-a+.04,500,2200,26),a,.12,np.clip(x,-.7,.7)*.6)
d=F.t3b1-F.t3b0+.25; n=int(d*SR); q=np.arange(n)/SR; u=np.clip(q/(F.t3b1-F.t3b0),0,1)*2*np.pi*5.5; f=118*(1+.05*np.sin(u)); ph=np.cumsum(f)/SR
mot=sum(np.sin(2*np.pi*k*ph+k)*w for k,w in((1,.5),(2,.4),(3,.22),(5,.12),(8,.08)))*.35+bp(rng.normal(size=n),900,5200)*(.55+.25*np.sin(u)); dod(sfx,mot/np.abs(mot).max()*env(n,.18,.25),F.t3b0-.05,.115)
# valjak
def valj(d,sj): n=int(d*SR); q=np.arange(n)/SR/d; v=np.sin(np.pi*q)**.7; ph=np.cumsum(9+20*v)/SR; x=bp(rng.normal(size=n),420,2600); st=bp(rng.normal(size=n),2500,7000)*.35; return (x/np.abs(x).max()+st/np.abs(st).max()*.35)*(.62+.38*np.sin(2*np.pi*ph))*v
for tr,g in((F.TE,.15),(F.B1,.17),(F.B2,.17)):
    for x,_,_,a,b in tr: dod(sfx,valj(b-a+.05,0),a,g,np.clip(x,-.8,.8)*.6)
for k,tb in enumerate(F.TB): dod(sfx,zvono([523.25,659.25,783.99,1046.5][k],.7),tb+.05,.10,-.3+.2*k); dod(sfx,fijuk(.34,700,2400),tb,.06)
# ciscenje i povratak namjestaja
dod(sfx,ljep(.5),F.T7+.15,.09); c2=c[:int(.85*SR)]*env(int(.85*SR),.05,.2); dod(sfx,c2,F.T7+.55,.26); dod(sfx,fijuk(.8,500,1800),F.T7+.55,.08)
for k,(n_,a) in enumerate(F.UL.items()): dod(sfx,fijuk(.5,400,1500),a,.09,-.2); dod(sfx,udar(62 if n_ in('kauc','biljka') else 95),a+(.42 if n_ not in('slike','lampa') else .20),.20 if n_=='kauc' else .12)
# zavrsna kartica
dod(sfx,valj(.45,0),F.END,.26,-.3); dod(sfx,valj(.45,0),F.END+.46,.26,.3); dod(sfx,fijuk(1.0,300,1600),F.END-.05,.12)
lg=F.rec[9]['a']-.10; dod(sfx,udar(58,.35),lg,.30); dod(sfx,zvono(523.25,1.6),lg,.09); dod(sfx,zvono(783.99,1.6),lg+.04,.07); dod(sfx,zvono(1046.5,.8),F.rec[10]['a']-.05,.08)
# glazba: topli akordi, mekani puls; 100 udaraca u minuti
B=.6; bar=4*B; st=0.0; AK=[(48,(60,64,67,71)),(43,(59,62,67,71)),(45,(60,64,67,72)),(41,(57,60,65,69))]; mf=lambda m:440*2**((m-69)/12)
def tipka(f,d=1.1): n=int(d*SR); q=np.arange(n)/SR; return (np.sin(2*np.pi*f*q+.9*np.exp(-q/.10)*np.sin(2*np.pi*2*f*q))+.25*np.sin(2*np.pi*f*1.003*q))*np.exp(-q/.38)*np.minimum(1,q/.004)
i=0
while st+i*bar<F.TR:
    b,ch=AK[i%4]; s=st+i*bar; jak=0 if s<F.T1-.6 else 1
    n=int((bar+.5)*SR); q=np.arange(n)/SR
    for m in ch: x=sum(np.sin(2*np.pi*mf(m)*(1+dt)*q+m)*.5 for dt in(-.0018,.0018)); dod(mus,lp(x,1400)*env(n,.35,.55),s,.030,.35*(-1)**m)
    for k,j in enumerate((0,2,1,3,2,1,3,2)): dod(mus,tipka(mf(ch[j]+12)),s+k*B/2+(.012 if k%2 else 0),(.060 if k%4==0 else .042)*(.6+.4*jak),-.35 if k%2 else .35)
    if jak:
        for k,(o,d) in enumerate(((0,.55),(1.5,.28),(2,.5),(3.5,.25))): n=int(d*SR); q=np.arange(n)/SR; x=np.sin(2*np.pi*mf(b)*q)+.35*np.sin(4*np.pi*mf(b)*q); dod(mus,x*env(n,.01,.12),s+o*B,.115)
        for k in(0,2): dod(mus,udar(52,.25),s+k*B,.22)
        for k in range(8): n=int(.05*SR); dod(mus,hp(rng.normal(size=n),7000)*np.exp(-np.arange(n)/SR/.012),s+k*B/2,.030 if k%2 else .014,.25)
        for k in(1,3): n=int(.16*SR); dod(mus,bp(rng.normal(size=n),900,4200)*np.exp(-np.arange(n)/SR/.035),s+k*B,.060,-.1)
    i+=1
ir=rng.normal(size=(int(1.1*SR),2))*np.exp(-np.arange(int(1.1*SR))/SR/.26)[:,None]; ir=np.c_[lp(ir[:,0],5000),lp(ir[:,1],5000)]; ir/=np.sqrt((ir**2).sum(0))
jeka=lambda x,m: x+m*np.c_[fftconvolve(x[:,0],ir[:,0])[:N],fftconvolve(x[:,1],ir[:,1])[:N]]
sfx=np.c_[lp(sfx[:,0],4200,1),lp(sfx[:,1],4200,1)]; mus=jeka(mus,.22); sfx=jeka(sfx,.10); mus*=np.minimum(1,t/.4)[:,None]*np.clip((F.TR-t)/1.4,0,1)[:,None]
v,_=sf.read('glas.wav'); v=np.r_[v,np.zeros(max(0,N-len(v)))][:N]; v=hp(v,70); v=v+.10*bp(v,2500,5500); 
e=np.sqrt(lp(v**2,12,1).clip(1e-9)); thr=.07; v=v*np.minimum(1,(np.maximum(e,1e-4)/thr)**(-.28)); v/=np.sqrt((v[np.abs(v)>.02]**2).mean())
g=lp((np.abs(v)>.12).astype(float),3,1).clip(0,1); duck=1-.62*np.clip(g*2.4,0,1)
rm=lambda x:np.sqrt((x**2).mean()); mus*=.030/rm(mus); 
ir2=rng.normal(size=(int(.28*SR),2))*np.exp(-np.arange(int(.28*SR))/SR/.055)[:,None]; ir2=np.c_[bp(ir2[:,0],250,4500),bp(ir2[:,1],250,4500)]; ir2/=np.sqrt((ir2**2).sum(0)); vs=np.c_[v,v]+.085*np.c_[fftconvolve(v,ir2[:,0])[:N],fftconvolve(v,ir2[:,1])[:N]]
mix=vs*.148+mus*duck[:,None]+sfx*.62*(1-.68*np.clip(g*2.4,0,1))[:,None]
print('glas',.135,'glazba',round(rm(mus),4),'efekti',round(rm(sfx*.62),4),'vrh',np.abs(mix).max()); sf.write('mix.wav',np.tanh(mix*1.1)/1.1,SR,subtype='PCM_24'); 
