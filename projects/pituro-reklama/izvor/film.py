import cv2,numpy as np,json,sys,math,os
cv2.setNumThreads(1)
R='/tmp/claude-0/s/011613919403/scratchpad/rek/'; W,H,FPS=1080,1920,30
PL=json.load(open(R+'plan.json')); rec=PL['rec']; END=PL['kraj']; TR=PL['trajanje']
D,CZ,PW,XR,XL,ZH=5.0,1.38,3.0,1.02,-2.7,2.75
F0=W*D/2.52                                                                 # na 5 m udaljenosti kadar je sirok 2.30 m
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def lerp(a,b,t): return a+(b-a)*t
# ---------- vremena ----------
s=[r['a'] for r in rec]; T1,T2,T3,T4,T5,T6,T7=s[2],s[3],s[4],s[5],s[6],s[7],s[8]
# ---------- slike ----------
def ucitaj(d):
    P={}
    for n in('star','glet','boja'): i=cv2.imread(R+f'{d}/{n}.png',-1); P[n]=(i[...,:3].astype('f')/(65535 if i.dtype==np.uint16 else 255))
    P['glet']*=np.array([.955,1.,1.02],'f')
    return P
def meko(x): return np.where(x>.86,.86+.14*np.tanh((x-.86)/.14),x).astype('f')
def cisti(q,b):
    z=np.clip(q/np.maximum(b,.02),.12,1.0); f=1-z; g=cv2.GaussianBlur(f,(0,0),3.0); f=np.where(g>.10,cv2.GaussianBlur(f,(0,0),.8),g); return 1-np.maximum(0,f-.03)*1.03
class Svijet:
    def __init__(o,d):
        P=ucitaj(d); o.w=max(p.shape[1] for p in P.values()); o.h=round(o.w*5.2/3)
        for k in P: P[k]=cv2.resize(P[k],(o.w,o.h),interpolation=cv2.INTER_CUBIC) if P[k].shape[1]!=o.w else P[k]
        o.P=P; o.G=meko(P['glet']*np.array([1.155,1.12,1.105],'f')); o.B=meko(P['boja']*np.array([1.128,1.125,1.118],'f')); o.s=o.w/PW; o.spr={}
        for n in('kauc','stol','biljka','slike','lampa'):
            i=cv2.imread(R+f'{d}/sf-{n}.png',-1).astype('f')/65535; a=i[...,3]; y,x=np.where(a>.01); m=4; y0,y1,x0,x1=max(0,y.min()-m),y.max()+m,max(0,x.min()-m),x.max()+m; c=i[y0:y1,x0:x1].copy()
            c[...,:3]*=c[...,3:]; o.spr[n]=(c,x0,y0,i.shape[1])
        b=cv2.resize(P['boja'],(600,1040),interpolation=cv2.INTER_AREA); o.sj={}
        for n in o.spr:
            q=cv2.imread(R+f'pl/ss-{n}.png',-1); 
            if q is None: continue
            q=q[...,:3].astype('f')/65535; o.sj[n]=cisti(q,b)
        o.sj['sve']=np.prod([o.sj[n] for n in o.sj],axis=0)
W_=None
def ravnina(n,dx=0): return {'zid':np.array([[1,0,dx],[0,0,0],[0,1,0]],float),'pod':np.array([[1,0,dx],[0,1,0],[0,0,0]],float),'strop':np.array([[1,0,0],[0,1,0],[0,0,ZH]],float),'desni':np.array([[0,0,XR],[1,0,0],[0,1,0]],float)}[n]
def kam(C,cilj,F=F0,c=(W/2,H/2)):
    C=np.array(C,float); f=np.array(cilj,float)-C; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f)
    M=np.array([F*r+c[0]*f,-F*u+c[1]*f,f]); return np.c_[M,-M@C]
def M4(A): return np.vstack([A,[0,0,1]])
def projektor(w): s_=w/PW; return kam((0,-D,CZ),(0,0,CZ),s_*D,(w/2,w*5.2/3/2))
def hom(V,n,w,dx=0): return V@M4(ravnina(n,0))@np.linalg.inv(projektor(w)@M4(ravnina(n,-dx)))
def warp(i,Hm,sz=(W,H),inter=cv2.INTER_LINEAR,bv=0,bm=cv2.BORDER_REPLICATE): return cv2.warpPerspective(i,Hm,sz,flags=inter,borderMode=bm,borderValue=bv)
def poli(V,T):
    p=[V@np.array([*q,1.]) for q in T]; q=np.array([[a[0]/a[2],a[1]/a[2]] for a in p]); m=np.zeros((H,W),'u1'); cv2.fillConvexPoly(m,np.round(np.clip(q,-9e3,9e3)*16).astype('i'),255,cv2.LINE_AA,4); return m.astype('f')/255
# ---------- karte dolaska alata (ravnina zida) ----------
GP=360; GX0,GX1=-1.75,1.06; gw,gh=int((GX1-GX0)*GP),int(ZH*GP); GX=np.linspace(GX0,GX1,gw)[None].repeat(gh,0).astype('f'); GZ=np.linspace(ZH,0,gh)[:,None].repeat(gw,1).astype('f'); INF=99.
def n2(seed,kx,ky,w=gw,h=gh):
    r=np.random.default_rng(seed); return cv2.resize(r.uniform(-1,1,(ky,kx)).astype('f'),(w,h),interpolation=cv2.INTER_CUBIC)
def trake(tr,sir,rub,seed):
    # tr: [(x,z0,z1,ta,tb)], alat ide od z0 do z1; prva koja prode odreduje vrijeme
    T=np.full((gh,gw),INF,'f'); L=np.zeros((gh,gw),'f')
    for k,(x,z0,z1,ta,tb) in enumerate(tr):
        e=n2(seed+k,3,46)*rub+n2(seed+90+k,5,190)*rub*.5; d=np.abs(GX-x)+e; u=np.clip((GZ-z0)/(z1-z0),0,1); lo,hi=min(z0,z1),max(z0,z1); t=ta+(tb-ta)*inv(u); q=np.where((d<sir/2)&(GZ>=lo-.03)&(GZ<=hi+.03),t,INF); T=np.minimum(T,q)
        L=np.maximum(L,np.exp(-((np.abs(GX-x)-sir/2+.006+e*.4)/.0045)**2)*((GZ>=lo)&(GZ<=hi)))
    return T,L
def ez(u): return .5-.5*math.cos(math.pi*u)*(1) if 0<u<1 else float(u>=1)
def inv(u): return np.arccos(1-2*np.clip(u,0,1))/np.pi
def staze(xs,t0,t1,skok,z0=.10,z1=ZH-.02,gore=True):
    n=len(xs); d=(t1-t0-skok*(n-1))/n; o=[]
    for k,x in enumerate(xs):
        a=t0+k*(d+skok); g=gore==(k%2==0); o.append((x,z0 if g else z1,z1 if g else z0,a,a+d))
    return o
def na_stazi(tr,t):
    if t<=tr[0][3]: x,a,b,_,_=tr[0]; return x,a,a<b
    for i,(x,a,b,ta,tb) in enumerate(tr):
        if t<=tb: return x,lerp(a,b,ez((t-ta)/(tb-ta))) if t>=ta else a,a<b
        if i+1<len(tr) and t<tr[i+1][3]: u=ss(tb,tr[i+1][3],t); x2,a2,b2,_,_=tr[i+1]; return lerp(x,x2,u),lerp(b,a2,u),(a<b) if u<.5 else (a2<b2)
    x,a,b,_,_=tr[-1]; return x,b,a<b
# pukotine: spahtla prelazi najveca ostecenja, ostalo se popuni za njom
SP=[((-.60,2.60),(-.52,2.02)),((-.56,2.02),(-.34,1.60)),((-.12,1.98),(-.24,1.62)),((.02,2.32),(-.10,1.98)),((.72,2.60),(.80,2.25)),((.66,1.70),(.74,1.20))]
t2a,t2b=T2+.35,T3-.35; dsp=(t2b-t2a)/len(SP); SPT=[(p,q,t2a+k*dsp,t2a+(k+.72)*dsp) for k,(p,q) in enumerate(SP)]
SK=1.75; SS=.105*SK
def spat(t):
    for k,(p,q,a,b) in enumerate(SPT):
        if t<=b: 
            u=ez((t-a)/(b-a)) if t>a else 0
            if t<a and k: pp,pq,_,pb=SPT[k-1]; v=ss(pb,a,t); return lerp(np.array(pq),np.array(p),v),lerp(kut(pp,pq),kut(p,q),v),.02+.10*math.sin(math.pi*v)
            return lerp(np.array(p),np.array(q),u),kut(p,q),.02
    p,q,_,b=SPT[-1]; return np.array(q)+np.array([.0,-.0])*(t-b),kut(p,q),.02+.5*max(0,t-b)
def kut(p,q): return math.atan2(-(q[0]-p[0]),q[1]-p[1])%(2*math.pi)            # drska pokazuje u smjeru kretanja
def karta_sp():
    T=np.full((gh,gw),INF,'f'); e=n2(5,34,34)*.016+n2(6,150,150)*.008
    for p,q,a,b in SPT:
        p,q=np.array(p),np.array(q); v=q-p; Ln=np.hypot(*v); v/=Ln; u=((GX-p[0])*v[0]+(GZ-p[1])*v[1])/Ln; d=np.abs((GX-p[0])*v[1]-(GZ-p[1])*v[0]); T=np.minimum(T,np.where((d+e<SS/2-.004)&(u+e*2.2>-.02)&(u+e*2.6<1.0),a+(b-a)*inv(u),INF))
    return T
def karta_ost():
    o=cv2.imread(R+'tex/ost.png',0); n=o.shape[0]; u=((GX+1.6)/2.8*n).astype('f'); v=((1-(GZ+.02)/2.8)*n).astype('f'); m=cv2.remap(o,u,v,cv2.INTER_AREA,borderMode=cv2.BORDER_WRAP).astype('f')/255
    m=cv2.dilate(m,np.ones((3,3))); m=cv2.GaussianBlur(m,(0,0),1.5); return np.clip((m-.10)/.34,0,1)
# glet, brusenje, temelj, boja
def raspon(a,b,n): return list(np.linspace(a,b,n))
GL=staze(raspon(.72,-1.40,5),T3+.10,T3+3.55,.10); GLS=.60
t3b0,t3b1=T3+3.70,T4-.08
def brus(t):
    u=(t-t3b0)/(t3b1-t3b0); a=u*2*math.pi*5.5; return .85-2.05*u+.26*math.sin(a),1.50+.95*math.cos(a)*(.75+.25*math.cos(a*.5)),a
def karta_br():
    T=np.full((gh,gw),INF,'f'); 
    for t in np.linspace(t3b1,t3b0,520):
        x,z,_=brus(t); cv2.circle(T,(int((x-GX0)*GP),int((ZH-z)*GP)),int(.20*GP),float(t),-1)
    T=np.minimum(T,t3b0+.25+(t3b1-t3b0)*(.80-GX)/2.05+.35); return cv2.GaussianBlur(np.minimum(T,40),(0,0),9)
VS=.50
TE=staze(raspon(-1.30,.80,5),T4+.15,T5-.50,.09); B1=staze(raspon(.80,-1.30,5),T5+.10,T5+2.25,.08); B2=staze(raspon(-1.30,.80,5),T5+2.38,T6-.10,.08,gore=False)
def karte():
    o={}; o['sp']=karta_sp(); o['ost']=karta_ost(); o['gl'],o['rb']=trake(GL,GLS,.004,11); o['br']=karta_br(); o['te'],_=trake(TE,VS*1.06,.009,31); o['b1'],_=trake(B1,VS*1.06,.010,51); o['b2'],_=trake(B2,VS*1.07,.008,71)
    for k in('gl','te','b1','b2'): # pokrij rupe izmedu traka
        T=o[k]; m=T>90; 
        if m.any(): o[k]=np.where(m,cv2.erode(T,np.ones((41,41))),T); o[k][o[k]>90]={'gl':t3b0,'te':T5-.4,'b1':T5+2.3,'b2':T6}[k]
    r=n2(7,220,215)*.5+n2(8,420,410)*.5; o['zrno']=r; o['ost2']=n2(9,9,9); return o
# ---------- sprajtovi alata ----------
def premul(p,mjer=None,prag=.045):
    i=cv2.imread(p,-1).astype('f'); i/=65535 if i.max()>300 else 255; i[...,3]=np.clip((i[...,3]-prag)/(1-prag),0,1); i[...,:3]*=i[...,3:]
    return i if not mjer else cv2.resize(i,None,fx=mjer,fy=mjer,interpolation=cv2.INTER_AREA)
def valjci():
    b=premul('/tmp/claude-0/s/011613919403/scratchpad/w/roller3.png',prag=.44); O=[]
    b=np.vstack([b[:2180],b[1250:2180][::-1]])
    for f in range(12):
        c=b.copy(); q=premul(f'/tmp/claude-0/s/011613919403/scratchpad/w/okret/{f:02d}.png',prag=.44); c[:q.shape[0]]=q; O.append(c)
    B=[]
    for c in O:
        d=c.copy(); z=d[:250]; mx=z[...,:3].max(2); sat=np.clip((mx-z[...,0])/np.maximum(mx,.02)*1.6,0,1)[...,None]; z[...,:3]=lerp(z[...,:3],np.minimum(mx[...,None]*np.array([1.0,1.0,.985],'f')*.97,1),sat); B.append(d)
    return O,B
def sprite(i,V,pm,sid,poz,y,k=1.,fi=0.):
    # i: premultiplicirana slika, pm px/m, sid: px tocka koja sjeda u poz=(X,Z)
    c,s_=math.cos(fi),math.sin(fi); A=np.array([[c*k/pm,s_*k/pm,0],[0,0,0],[s_*k/pm,-c*k/pm,0]],float); O=np.array([poz[0],y,poz[1]])-A@np.array([*sid,0.]); A[:,2]=O; return V@M4(A)
TEZ=None
def stavi(sl,i,Hm,a=1.):
    h,w=i.shape[:2]; q=Hm@np.array([[0,w,w,0],[0,0,h,h],[1,1,1,1.]]); 
    if (q[2]<=.05).any(): return
    q=q[:2]/q[2]; x0,y0=np.floor(q.min(1)).astype(int)-1; x1,y1=np.ceil(q.max(1)).astype(int)+2; x0,y0,x1,y1=max(0,x0),max(0,y0),min(sl.shape[1],x1),min(sl.shape[0],y1)
    if x1-x0<2 or y1-y0<2: return
    r=warp(i,np.array([[1,0,-x0],[0,1,-y0],[0,0,1.]])@Hm,(x1-x0,y1-y0),cv2.INTER_LINEAR,bm=cv2.BORDER_CONSTANT)*a; z=sl[y0:y1,x0:x1]
    if TEZ: z+=r*TEZ; return
    z*=1-r[...,3:]; z+=r[...,:sl.shape[2]] if sl.shape[2]==4 else r[...,:3]
def alat(sl,crtaj,t,n=5,sj=.42,pom=(20,26)):
    # zamucenje pokreta + meka sjena na zidu
    global TEZ
    S_=np.zeros((H,W,4),'f'); n=n*3; TEZ=1/n
    for j in range(n): crtaj(S_,t+((j+.5)/n-.5)*.42/FPS)
    TEZ=None
    a=cv2.resize(S_[...,3],(W//4,H//4),interpolation=cv2.INTER_AREA); a=cv2.GaussianBlur(a,(0,0),4.2); a=cv2.warpAffine(a,np.float32([[1,0,pom[0]/4],[0,1,pom[1]/4]]),(W//4,H//4)); a=cv2.resize(a,(W,H))[...,None]
    sl*=1-sj*a; sl*=1-S_[...,3:]; sl+=S_[...,:3]
# ---------- kamera ----------
KK=[(0,(-.34,-2.15,1.74),(-.36,0,1.92)),(1.45,(-.14,-2.55,1.68),(-.22,0,1.82)),(3.3,(.42,-4.85,1.40),(.02,0,1.37)),(T1,(.36,-4.92,1.40),(.02,0,1.36)),(T1+2.4,(-.24,-4.85,1.42),(.04,0,1.37)),(T2+.45,(-.30,-2.55,1.86),(-.30,0,1.92)),(T2+1.5,(-.12,-2.75,1.84),(-.14,0,1.90)),(T3-.05,(.16,-4.3,1.50),(.06,0,1.48)),(T3+.9,(.36,-4.75,1.42),(.02,0,1.42)),(T3+3.4,(-.24,-4.75,1.42),(.02,0,1.42)),(T4-.35,(-.44,-3.8,1.52),(-.06,0,1.52)),(T4+.8,(-.36,-4.75,1.40),(.02,0,1.41)),(T5-.2,(.38,-4.8,1.42),(.02,0,1.41)),(T5+1.6,(.40,-4.88,1.40),(.02,0,1.40)),(T6,(-.05,-4.7,1.44),(.02,0,1.43)),(T7,(-.34,-4.85,1.42),(.03,0,1.40)),(T7+1.9,(-.36,-4.92,1.40),(.02,0,1.36)),(END+.9,(.36,-4.5,1.36),(-.04,0,1.30)),(TR,(.45,-4.4,1.36),(-.04,0,1.30))]
kt=np.array([k[0] for k in KK]); kv=np.array([[*k[1],*k[2]] for k in KK])
from scipy.interpolate import PchipInterpolator
KI=PchipInterpolator(kt,kv)
def kamera(t): v=np.mean([KI(np.clip(t+d,0,TR)) for d in(-.12,-.06,0,.06,.12)],0); return kam(v[:3],v[3:]),v
# ---------- namjestaj ----------
g22=lambda a:tuple((v/.64)**(1/2.2) for v in a[::-1])
BOJE=[g22((.86,.52,.02)),g22((.36,.46,.35)),g22((.13,.25,.38)),g22((.62,.25,.15)),g22((.86,.52,.02))]; TB=[T6+.15+.48*k for k in range(4)]
IZ={'stol':T1+.10,'biljka':T1+.22,'kauc':T1+.38,'lampa':T1+.30}; UL={'biljka':T7+1.50,'kauc':T7+1.70,'stol':T7+2.05,'slike':T7+2.35,'lampa':T7+2.55}; DUB={'kauc':.62,'stol':1.62,'biljka':.44,'slike':.03,'lampa':.80}
def odskok(u): u=np.clip(u,0,1); return 1-math.exp(-6.5*u)*math.cos(9*u)*(1-u)
def mjesto(n,t):
    # (dx,dz,vidljivost sjene) ili None kad ga nema u kadru
    if n!='slike' and t<IZ[n]+.75:
        u=np.clip((t-IZ[n])/.75,0,1)**2.2
        return (0,1.7*u,1-u) if n=='lampa' else (-3.4*u,0,1-u*.5)
    if t<UL[n]: return None
    u=(t-UL[n])/.85
    if n in('lampa','slike'): e=odskok(u); return (0,1.6*(1-e),float(np.clip(e,0,1))) if n=='lampa' else (0,.10*(1-e),float(np.clip(u*4,0,1)))
    e=1-(1-min(1,u))**4; return (-3.4*(1-e),0,1.)
# ---------- natpisi ----------
OV={}
def ov(n):
    if n not in OV: i=cv2.imread(R+f'ov/{n}.png',-1).astype('f')/255; i[...,:3]*=i[...,3:]; OV[n]=i
    return OV[n]
def nalijepi(sl,n,cx,cy,a=1.,k=1.,sidro=.5):
    i=ov(n)
    if k!=1: i=cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_LINEAR)
    h,w=i.shape[:2]; M=np.float32([[1,0,cx-w*sidro],[0,1,cy-h/2]]); x0,y0=int(math.floor(cx-w*sidro)),int(math.floor(cy-h/2)); fx,fy=cx-w*sidro-x0,cy-h/2-y0
    i=cv2.warpAffine(i,np.float32([[1,0,fx],[0,1,fy]]),(w+1,h+1)); X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+w+1),min(H,y0+h+1)
    if X1<=X0 or Y1<=Y0: return
    i=i[Y0-y0:Y1-y0,X0-x0:X1-x0]*a; z=sl[Y0:Y1,X0:X1]; z*=1-i[...,3:]; z+=i[...,:3]
def skoci(t,a,b,ul=.22,iz=.14):
    if t<a or t>b: return None
    u=min(1,(t-a)/ul); k=.86+.14*(1-(1-u)**3)+.035*math.sin(math.pi*u); return min(1,u*2.2)*min(1,(b-t)/iz),k

# ---------- sve zajedno ----------
yy,xx=np.mgrid[0:H,0:W].astype('f')
def svijet_xy(V,n):
    I=np.linalg.inv(V@M4(ravnina(n))); q=[I[k,0]*xx+I[k,1]*yy+I[k,2] for k in range(3)]; return (q[0]/q[2]).astype('f'),(q[1]/q[2]).astype('f')
def init(d):
    global SV,KA,AL,VZ,VB,KART
    SV=Svijet(d); KA=karte(); AL={k:premul(R+f'pl/a-{k}.png') for k in('spahtla','gleterica','brusilica')}; VZ,VB=valjci()
    z=cv2.imread('/home/user/ui-ux-pro-max-skill/projects/pituro/img/zuta.webp').astype('f')/255; k=1920/z.shape[0]; z=cv2.resize(z,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)[:H,:W]; z=z/z.mean((0,1))*np.array([12,196,248],'f')/255; KART=np.clip(z*(1.05-.12*yy[...,None]/H),0,1)
RNG=np.random.default_rng(12); CE=RNG.uniform(size=(400,6)).astype('f')
def cestice(sl,V,t,t0,t1,n,pol,boja,zivot,r0,a0,sir=.05,raz=.25):
    m=np.zeros((H,W),'f'); any_=False
    for i in range(n):
        te=t0+(t1-t0)*(i+CE[i,0])/n; g=t-te
        if not 0<g<zivot*(.6+.4*CE[i,1]): continue
        p=pol(te); c=CE[i]; X=p[0]+(c[2]-.5)*sir*2+(c[3]-.5)*raz*g; Z=p[1]+.05-(.10*g+1.1*g*g)*(.5+c[4]); Y=-.06-.35*c[5]*g; q=V@np.array([X,Y,Z,1.])
        if Z<.01 or q[2]<=0: continue
        u=1-g/zivot; cv2.circle(m,(int(q[0]/q[2]*8),int(q[1]/q[2]*8)),int(8*r0*(.5+c[1])),float(a0*u),-1,cv2.LINE_AA,3); any_=True
    if any_: m=cv2.GaussianBlur(m,(0,0),.8)[...,None]; sl*=1-m; sl+=m*np.array(boja[::-1],'f')
def maglica(sl,V,t):
    if not t3b0<t<t3b1+1.0: return
    m=np.zeros((H//8,W//8),'f')
    for i in range(26):
        te=t3b0+(t3b1-t3b0)*i/26; g=t-te
        if 0<g<1.3: p=brus(te); q=V@np.array([p[0]+.1*(CE[i,0]-.5),-.15,p[1]-.25*g,1]); cv2.circle(m,(int(q[0]/q[2]/8),int(q[1]/q[2]/8)),int(7+16*g),float(.16*(1-g/1.3)*min(1,g*6)),-1)
    m=cv2.resize(cv2.GaussianBlur(m,(0,0),6),(W,H))[...,None]; sl*=1-m; sl+=m*.93
def kadar(t):
    V,C=kamera(t); w=SV.w; yn=min(-.6,C[1]+.45); G=np.linalg.inv(np.array([[GP,0,-GX0*GP],[0,-GP,ZH*GP],[0,0,1.]])); hg=V@M4(ravnina('zid'))@G; hz=hom(V,'zid',w)
    K=lambda n,inter=cv2.INTER_LINEAR: warp(KA[n],hg,inter=inter)
    Z=lambda n: warp(SV.P[n],hz,inter=cv2.INTER_CUBIC)
    zr=None
    # --- zid
    if t<T5: gl=warp(SV.G,hz,inter=cv2.INTER_CUBIC) if t>T2 else None
    if t<T3+3.65:
        z=Z('star')
        if t>T2:
            o=K('ost'); zr=K('zrno'); a=ss(0,.05,t-K('sp'))*(.90+.10*zr); b=ss(0,.30,t-(T2+1.0+ (1.05-K('ost2')*.55)*1.15))*np.clip(o*(1+.25*zr),0,1); m=np.maximum(a,b)[...,None]; z=z*(1-m)+gl*.97*m
        if t>T3:
            T=K('gl'); a=ss(0,.05,t-T); mk=np.exp(-np.maximum(t-T,0)/.9)*.07; rb=K('rb'); rb=(rb-np.roll(np.roll(rb,3,1),2,0)*.95)*.075; g=gl*(1-mk+rb)[...,None]; z=z*(1-a[...,None])+g*a[...,None]
    elif t<T5+2.4:
        rb=K('rb'); rb=(rb-np.roll(np.roll(rb,3,1),2,0)*.95)*.075; z=gl*(1+rb)[...,None] if t<T4+.2 else None
        bo=Z('boja') if t>T5 else None; cist=warp(SV.B,hz,inter=cv2.INTER_CUBIC)
        if t<T4+3.6: a=ss(0,.22,t-K('br'))[...,None] if t<T4+.6 else 1.; z=cist if z is None else z*(1-a)+cist*a
        else: z=cist
        if t>T4: T=K('te'); a=ss(0,.05,t-T); v=np.exp(-np.maximum(t-T,0)/1.5); zr=K('zrno'); z=z*(1-(a*(.045+.15*v*(1+.25*zr)))[...,None]*np.array([.75,.9,1.],'f'))+(a*v*.02)[...,None]
    if t>T5:
        if t>=T5+2.4: bo=Z('boja'); z=bo
        c=np.array(BOJE[0],'f'); zr=K('zrno'); T=K('b1') if t<T6+.1 else None
        if t<T6+.1:
            a=ss(0,.05,t-T)*np.clip(.86+.13*zr,0,.95); v=np.exp(-np.maximum(t-T,0)/1.1); z=z*(1-a[...,None])+(bo*c*(1-.07*v)[...,None])*a[...,None]
        if t>T5+2.35:
            if t<T6+.1: T=K('b2'); a=ss(0,.05,t-T); v=np.exp(-np.maximum(t-T,0)/1.0); z=z*(1-a[...,None])+(bo*c*(1-.07*v)[...,None])*a[...,None]
            else: z=bo*c
        for k,tb in enumerate(TB):
            if t>tb:
                u=(t-tb)/.34; X,Zz=svijet_xy(V,'zid'); m=ss(0,.05,-1.7+3.3*u+.35*(Zz-1.2)-X)[...,None] if u<1.4 else 1.; z=z*(1-m)+bo*np.array(BOJE[k+1],'f')*m
    tint=np.array(BOJE[0],'f') if t>T5 else np.ones(3,'f'); jt=float(ss(T5,T6,t))
    # --- pod, strop, desni zid
    if t<T4: k=float(ss(T3,T4,t)); A,B=('star','glet')
    else: k=float(ss(T5,T6,t)); A,B=('glet','boja')
    mij=lambda Hm: warp(SV.P[A],Hm)*(1-k)+warp(SV.P[B],Hm)*k if 0<k<1 else warp(SV.P[B if k>=1 else A],Hm)
    sl=z; f_in=(T1+1.0,T1+2.25); f_out=(T7+.55,T7+1.35); tr_in=(T1+1.7,T1+2.6); tr_out=(T7+.15,T7+.65)
    if tr_in[0]<t<tr_out[1]:
        X,Zz=svijet_xy(V,'zid'); e=lerp(1.3,-2.2,ss(*tr_in,t)); m=((Zz<.15)&(X>e)).astype('f') if t<T7 else ((Zz<.15)&(X<lerp(1.3,-2.2,ss(*tr_out,t)))).astype('f'); sl=sl*(1-m[...,None])+Z('glet')*m[...,None]
    m=poli(V,[(XL,0,ZH),(XR,0,ZH),(XR,yn,ZH),(XL,yn,ZH)])
    if m.any(): sl=sl*(1-m[...,None])+mij(hom(V,'strop',w))*(1+(tint**.06-1)*jt)*m[...,None]
    m=poli(V,[(XR,0,0),(XR,0,ZH),(XR,yn,ZH),(XR,yn,0)])
    if m.any():
        hd=hom(V,'desni',w); q=mij(hd)*(1+(tint**.05-1)*jt)
        if tr_in[0]<t<tr_out[1]: Y,Zz=svijet_xy(V,'desni'); ee=(Zz<.15)&((Y>-4*ss(*tr_in,t)) if t<T7 else (Y<-4*ss(*tr_out,t))); q=q*(1-ee[...,None])+warp(SV.P['glet'],hd)*ee[...,None]
        elif T3<t<T6: pass
        sl=sl*(1-m[...,None])+q*m[...,None]
    m=poli(V,[(XL,0,0),(XR,0,0),(XR,yn,0),(XL,yn,0)])
    if m.any():
        hp=hom(V,'pod',w); q=warp(SV.P['star' if t<T6 else 'boja'],hp,inter=cv2.INTER_CUBIC) if not f_in[1]+.3<t<f_out[0] else None
        if f_in[0]<t<f_out[1]:
            fo=warp(SV.P['glet'],hp,inter=cv2.INTER_CUBIC)
            if q is None: q=fo
            else:
                X,Y=svijet_xy(V,'pod')
                if t<T7: e=.15-4.2*ss(*f_in,t)+.03*np.sin(X*5)+.02*np.sin(X*13+1); rol=.16
                else: e=X*0+lerp(1.3,-3.2,ss(*f_out,t))+.05*np.sin(Y*4); Y=-X; e=-e; rol=.20
                a=(Y>e).astype('f')[...,None]; u=np.clip((e-Y)/rol,0,1); q=q*(1-a)+fo*a; ru=((Y<=e)&(Y>e-rol)).astype('f')[...,None]; cyl=(.52+.40*np.sin(np.pi*u)**.8+.05*np.sin(X*60+u*9))[...,None]; q=q*(1-.88*ru)+cyl*.88*ru; q=q*(1-.45*np.exp(-np.maximum(e-rol-Y,0)/.07)*(Y<=e-rol))[...,None]
        sl=sl*(1-m[...,None])+q*m[...,None]
    # --- sjene i namjestaj
    M={n:mjesto(n,t) for n in DUB}; M={n:v for n,v in M.items() if v}
    if M:
        gr=[(p,poli(V,q)) for p,q in(('zid',[(XL-3,0,0),(XR,0,0),(XR,0,ZH),(XL-3,0,ZH)]),('pod',[(XL,0,0),(XR,0,0),(XR,yn,0),(XL,yn,0)]),('desni',[(XR,0,0),(XR,0,ZH),(XR,yn,ZH),(XR,yn,0)]))]
        mir=all(abs(v[0])+abs(v[1])<1e-3 and v[2]==1 for v in M.values()) and len(M)==5
        for n,(dx,dz,a) in ({'sve':(0,0,1)} if mir else M).items():
            if a<=0: continue
            f=np.ones((H,W,3),'f')
            for p,mm in gr:
                if p=='desni' and abs(dx)>.02: continue
                f=f*(1-mm[...,None])+warp(SV.sj[n],hom(V,p,600,dx),bv=(1,1,1),bm=cv2.BORDER_CONSTANT)*mm[...,None]
            sl=sl*(1+(f-1)*a)
    sl=sl.astype('f').copy()
    def nam(n):
        dx,dz,_=M[n]; i,x0,y0,iw=SV.spr[n]; h,ww=i.shape[:2]; d=DUB[n]; pm=iw/PW*D/(D-d); X=(x0-iw/2)/pm; Zg=CZ-(y0-iw*5.2/3/2)/pm; stavi(sl,i,sprite(i,V,pm,(0,0),(X+dx,Zg+dz),-d))
    if 'slike' in M: nam('slike')
    # --- alati
    if T2+.05<t<T3+.5:
        cestice(sl,V,t,SPT[0][2],SPT[-1][3],110,lambda u:spat(u)[0],(.62,.58,.50),.75,3.2,.95,.07)
        def f(q,u):
            p,a,y=spat(u); ul=ss(SPT[0][2]-.35,SPT[0][2]-.02,u); iz=ss(SPT[-1][3]+.03,SPT[-1][3]+.4,u); stavi(q,AL['spahtla'],sprite(None,V,1500,(135,487.5),(p[0]+1.1*(1-ul)+1.2*iz,p[1]-.9*(1-ul)-.7*iz),-y-.4*iz,SK,a))
        alat(sl,f,t,4,.50,(26,30))
    if GL[0][3]-.4<t<GL[-1][4]+.45:
        def f(q,u):
            x,zz,g=na_stazi(GL,u); ul=ss(GL[0][3]-.38,GL[0][3],u); iz=ss(GL[-1][4],GL[-1][4]+.4,u); fi=0 if g else math.pi
            for a,b in zip(GL[:-1],GL[1:]):
                if a[4]<u<b[3]: fi=math.pi*(ss(a[4],b[3],u) if a[1]<a[2] else 1-ss(a[4],b[3],u))
            stavi(q,AL['gleterica'],sprite(None,V,1500,(540,337.5),(x-1.6*iz,zz-1.6*(1-ul)),-.03,1.,fi))
        alat(sl,f,t,5,.45,(18,26))
    if t3b0-.35<t<t3b1+.9:
        def f(q,u):
            uu=np.clip(u,t3b0,t3b1); x,zz,_=brus(uu); ul=ss(t3b0-.35,t3b0,u); iz=ss(t3b1,t3b1+.4,u); stavi(q,AL['brusilica'],sprite(None,V,1500,(255,232.5),(x-1.4*iz,zz-2.6*(1-ul)-.6*iz),-.05,1.5))
        if t<t3b1+.4: alat(sl,f,t,4,.45,(22,28))
        cestice(sl,V,t,t3b0,t3b1,300,brus,(.97,.96,.93),.95,2.6,.75,.16,.5); maglica(sl,V,t)
    for tr,vv,cb in((TE,VB,(.93,.94,.95)),(B1+B2,VZ,(.96,.70,.04))):
        a,b=tr[0][3],tr[-1][4]
        if a-.42<t<b+.45:
            def f(q,u):
                x,zz,g=na_stazi(tr,u); ul=ss(a-.4,a,u); iz=ss(b,b+.4,u); r_=VS/1.3*.185; k=int(zz/r_/(2*math.pi/5)*12)%12; stavi(q,vv[k],sprite(None,V,780,(255,120),(x,zz-3.0*(1-ul)-3.2*iz),-.075))
            cestice(sl,V,t,a,b,70 if tr is TE else 130,lambda u:na_stazi(tr,u)[:2],cb,.55,2.4,.95,.24,.7); alat(sl,f,t,5,.50,(30,34))
    for n in('biljka','kauc','lampa','stol'):
        if n in M: nam(n)
    # --- ton slike
    g=float(ss(T6+1.6,T7+2.4,t)); l=sl@np.array([.114,.587,.299],'f'); sl=l[...,None]+(sl-l[...,None])*lerp(.92,1.0,g); sl=sl*lerp(np.array([.985,.99,.985],'f'),np.array([.99,1.03,1.045],'f'),g); 
    vi=1-.16*(((xx/W-.5)/.75)**2+((yy/H-.5)/.75)**2); sl=np.clip(sl*vi[...,None],0,1).astype('f')
    if t<END+1: nalijepi(sl,'logo',64,322,1.,1,0)
    # --- zavrsna kartica: valjak oboji ekran
    if t>END-.02:
        a=END; tr=[(.27*W,H+60,-160,a,a+.42),(.76*W,-160,H+60,a+.46,a+.88)]; m=np.zeros((H,W),'f'); e=9*np.sin(yy/37)+6*np.sin(yy/13+1)
        for x,y0,y1,ta,tb in tr:
            u=ez((t-ta)/(tb-ta)) if t>ta else 0; y=lerp(y0,y1,u); m=np.maximum(m,((np.abs(xx-x)+e<W*.292)&((yy>y) if y1<y0 else (yy<y))&(u>0)).astype('f'))
        m=(cv2.GaussianBlur(m,(0,0),1.0) if t<a+1 else np.ones((H,W),'f'))[...,None]; sl=(sl*(1-m)+KART*m).astype('f').copy()
        if t<a+1.0:
            def f(q,u):
                x,y,_=na_stazi(tr,u); ii=int(y/60)%12; k=W*.60/390; stavi(q,VZ[ii],np.array([[k,0,x-255*k],[0,k,y-120*k],[0,0,1.]]))
            alat(sl,f,t,6,.35,(30,36))
        lg,mo,ct=rec[9]['a']-.10,rec[9]['a']+.95,rec[10]['a']-.05
        for n,ta,y in(('zlogo',lg,600),('zpod',lg+.18,745),('zmoto',mo,985),('zcta',ct,1270)):
            q=skoci(t,ta,99,.30)
            if q: nalijepi(sl,n,W/2,y+(1-q[0])*30,q[0],q[1]*(1+.018*math.sin((t-ta)*4.2) if n=='zcta' and t>ta+.5 else 1))
    else:
        q=skoci(t,-.2,rec[1]['a']-.08); q and nalijepi(sl,'hook',64,560,q[0],q[1]*.84,0)
        for k,(a,b) in enumerate(((T1,T2),(T2,T3),(T3,T4),(T4,T5),(T5,T7),(T7,END-.1))):
            q=skoci(t,a-.05,b-.12); q and nalijepi(sl,f'k{k+1}',64,430,q[0],q[1],0)
        for i,r_ in enumerate(rec[1:9],1):
            nx=rec[i+1]['a']-.12; q=skoci(t,r_['a']-.06,min(nx,r_['b']+.55) if i<8 else r_['b']+.4,.16,.10)
            if q: j=max(0,sum(t>=x for x in r_['w'])-1); nalijepi(sl,f't{i}-{j}',W/2,1490,q[0],q[1])
    r=np.random.default_rng(int(t*FPS)); zrno=cv2.resize(r.normal(0,1.5/255,(H//2,W//2)).astype('f'),(W,H)); return (np.clip(sl+zrno[...,None],0,1)*255+.5).astype('u1')
if __name__=='__main__':
    d=sys.argv[1]; init(R+d if d[0]=='/' else d)
    if sys.argv[2]=='list':
        import time
        for i,x in enumerate(sys.argv[4].split(',')): t0=time.time(); f=kadar(float(x)); cv2.imwrite(R+f'{sys.argv[3]}/{float(x):06.2f}.png',f); print(x,round(time.time()-t0,2),flush=True)
    else:
        import subprocess
        a,b=int(sys.argv[2]),int(sys.argv[3]); p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-qp','12','-pix_fmt','yuv444p',sys.argv[4]],stdin=subprocess.PIPE)
        for n in range(a,b): p.stdin.write(kadar(n/FPS).tobytes())
        p.stdin.close(); p.wait()
