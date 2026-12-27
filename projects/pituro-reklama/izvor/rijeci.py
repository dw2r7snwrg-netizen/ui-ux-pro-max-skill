import re,sys,glob,difflib,numpy as np,soundfile as sf,sherpa_onnx as so
from scipy.signal import resample_poly
import tempo
M=glob.glob('m4/*/')[0]; P=so.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',num_threads=4,model_type='nemo_transducer')
cis=lambda s:re.sub(r'[^a-zčćžšđ]','',s.lower())
def znakovi(y,sr):
    # vrijeme svakog slova iz prepoznatih dijelova rijeci
    z=np.r_[np.zeros(8000,'f'),resample_poly(y,16000,sr).astype('f'),np.zeros(8000,'f')]; s=P.create_stream(); s.accept_waveform(16000,z); P.decode_stream(s); r=s.result; o=[]
    T=[t-.5 for t in r.timestamps]+[len(y)/sr]
    for k,(w,t) in enumerate(zip(r.tokens,T)):
        c=cis(w); 
        for j,x in enumerate(c): o.append((x,t+min(T[k+1]-t,.09*len(c))*j/len(c)))
    return r.text,o
def poravnaj(tekst,y,sr):
    t,o=znakovi(y,sr); W=tekst.split(); a=''.join(cis(w) for w in W); b=''.join(x for x,_ in o); X=[];Y=[]
    for m in difflib.SequenceMatcher(None,a,b,autojunk=False).get_matching_blocks():
        for q in range(m.size): X.append(m.a+q); Y.append(o[m.b+q][1])
    p=0;Z=[]
    for w in W: Z.append(float(np.interp(p,X,Y))); p+=len(cis(w))
    return t,W,Z
if __name__=='__main__':
    for n in sys.argv[1:]:
        for i,x in enumerate(tempo.R):
            y,sr=sf.read(f't/{n}-{i}.wav',dtype='float32'); t,W,Z=poravnaj(x,y,sr); e=np.abs(y); v=np.where(e>.03*e.max())[0]; Z=Z+[v[-1]/sr]; print(n,i,' '.join(f'{w}({tempo.slog(w)/max(.05,b-a):.1f})' if tempo.slog(w) else w for w,a,b in zip(W,Z,Z[1:])),'|',t)
