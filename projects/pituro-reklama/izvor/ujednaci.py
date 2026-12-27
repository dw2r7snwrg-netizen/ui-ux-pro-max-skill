# Ujednacava tempo: svaku recenicu i svaki brzi dio unutar nje dovodi na CILJ slogova u sekundi (visina glasa ostaje ista)
import sys,json,numpy as np,soundfile as sf,tempo,rijeci
from pedalboard import time_stretch
G,CILJ,OUT=sys.argv[1],float(sys.argv[2]),sys.argv[3]; W0={}
for i,x in enumerate(tempo.R):
    y,sr=sf.read(f't/{G}-{i}.wav',dtype='float32'); y=np.r_[np.zeros(int(.3*sr),'f'),y,np.zeros(int(.2*sr),'f')]; g,_=tempo.mjeri(f't/{G}-{i}.wav'); v=tempo.slog(x)/g; e=np.abs(y); q=np.where(e>.03*e.max())[0]; a,b=q[0],q[-1]
    t,W,Z=rijeci.poravnaj(x,y,sr); S=np.array([tempo.slog(w) for w in W],float); Z=np.array(Z+[b/sr]); f=np.full(len(y),float(np.clip(CILJ/v,.80,1.0)))
    for k in range(len(W)-2):          # prozor od tri rijeci: dodatno uspori samo ono sto odskace od recenice
        r=S[k:k+3].sum()/max(.2,Z[k+3]-Z[k])
        if r>v*1.06: s=slice(int(Z[k]*sr),int(Z[k+3]*sr)); f[s]=np.minimum(f[s],np.clip(CILJ/r,.78,1.0))
    f[:max(0,a-int(.04*sr))]=1; f[b+int(.04*sr):]=1; n=int(.12*sr); f=np.convolve(np.pad(f,n,mode='edge'),np.ones(n)/n,'same')[n:-n]
    o=time_stretch(y[None],sr,stretch_factor=f.astype('float64'),pitch_shift_in_semitones=0.0,high_quality=True)[0]; sf.write(f't/{OUT}-{i}.wav',o,sr); print(i,'tempo',round(v,1),'->',end=' ')
    g2,_=tempo.mjeri(f't/{OUT}-{i}.wav'); print(round(tempo.slog(x)/g2,1),'usporeno',round(f[a:b].min(),2),'-',round(f[a:b].max(),2),'trajanje',round(len(y)/sr,2),round(len(o)/sr,2))
