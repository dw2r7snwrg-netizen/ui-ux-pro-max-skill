# Cijeli tekst u jednom dahu (prirodna intonacija), zatim rez na recenice po najduzim stankama i provjera prepoznavanjem govora.
# python glas_google.py <glas,glas,...> ; kljuc dodaje mrezni posrednik, ovdje ga nema
import os,sys,io,json,urllib.error,base64,re,difflib,urllib.request,numpy as np,soundfile as sf,sherpa_onnx as so
from scipy.signal import resample_poly
R=["Pukotine na zidu? Ovako ga obnavljamo, od početka do kraja.","Prvo sklonimo namještaj i zaštitimo pod.","Zatim očistimo i zapunimo pukotine.","Cijeli zid gletamo i brusimo, dok ne bude potpuno ravan.","Temeljni premaz veže podlogu, pa se boja jednako upije.","Slijede dva sloja boje.","Nijansu birate vi.","Na kraju očistimo prostor i s vama pregledamo svaki detalj.","Pituro. Ljepota prostora je preciznost izvedbe.","Pošaljite nam poruku i dogovorite procjenu."]
MODEL='gemini-3.8-flash-tts'; STIL='Iskusan hrvatski majstor koji mirno i prijateljski objašnjava kupcu što radi. Prirodan razgovorni ton, topao glas, bez reklamnog pretjerivanja. Između rečenica kratka stanka.'
def zovi(tekst,glas,stil=None):
    b={'contents':[{'role':'user','parts':[{'text':tekst,'speech_metadata':{'style':stil or STIL}} if '3.8' in MODEL else {'text':(stil or STIL)+'\n\nPročitaj samo ovaj tekst:\n'+tekst}]}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':{'languageCode':'hr-HR','voiceConfig':{'prebuiltVoiceConfig':{'voiceName':glas}}}}}
    q=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',json.dumps(b).encode(),{'Content-Type':'application/json','x-goog-api-key':os.environ['GK']})
    try: o=json.load(urllib.request.urlopen(q,timeout=100))
    except urllib.error.HTTPError as e: sys.exit(f"{glas} {e.code} {json.loads(e.read())['error'].get('message','')[:600]}")
    p=[x['inlineData'] for x in o['candidates'][0]['content']['parts'] if 'inlineData' in x]; d=b''.join(base64.b64decode(x['data']) for x in p); print(p[0]['mimeType'],o['candidates'][0].get('finishReason'),o.get('usageMetadata',{}).get('totalTokenCount'))
    if d[:4]==b'RIFF': y,sr=sf.read(io.BytesIO(d),dtype='float32'); return (y if y.ndim==1 else y.mean(1)),sr
    sr=int((re.search(r'rate=(\d+)',p[0]['mimeType']) or [0,24000])[1]); return np.frombuffer(d,'<i2').astype('f')/32768,sr
def rezi(y,sr,n):
    # izbor stanki: trajanje svakog dijela mora odgovarati duljini recenice, a prednost imaju dulje stanke
    h=int(.01*sr); e=np.sqrt(np.convolve(y**2,np.ones(h*2)/(h*2),'same'))[::h]; t=e<max(.003,np.percentile(e,95)*.04); S=[];a=None
    for i,v in enumerate(np.r_[t,False]):
        if v and a is None: a=i
        if not v and a is not None:
            if i-a>=12: S.append((a,i))
            a=None
    a0=S[0][1] if S and S[0][0]<=2 else 0; b0=S[-1][0] if S and S[-1][1]>=len(e)-2 else len(e); S=[s for s in S if s[0]>a0 and s[1]<b0]
    c=np.array([len(r)+4 for r in R],float); gov=(b0-a0)-sum(s[1]-s[0] for s in S)*.75; v=gov/c.sum(); K=[(a0,a0)]+S+[(b0,b0)]; D={(0,0):(0,None)}
    for k in range(n):
        for q in range(1,len(K)):
            if (k==n-1)!=(q==len(K)-1): continue
            for p in range(q):
                if (k,p) in D:
                    d=K[q][0]-K[p][1]; z=D[k,p][0]+(d/(v*c[k])-1)**2*6-(min(K[q][1]-K[q][0],90)/90*1.2 if q<len(K)-1 else 0)
                    if z<D.get((k+1,q),(9e9,))[0]: D[k+1,q]=(z,p)
    q=len(K)-1; I=[q]
    for k in range(n,0,-1): q=D[k,q][1]; I.append(q)
    g=[(K[x][0]+K[x][1])//2*h for x in I[::-1]]; g[0]=0; g[-1]=len(y); return [y[p:q] for p,q in zip(g,g[1:])]
M='m3/sherpa-onnx-whisper-small/small-'; W=so.OfflineRecognizer.from_whisper(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',tokens=M+'tokens.txt',language='hr',task='transcribe',num_threads=4)
def cuj(y,sr): z=np.r_[np.zeros(4800,'f'),resample_poly(y,16000,sr).astype('f'),np.zeros(4800,'f')]; s=W.create_stream(); s.accept_waveform(16000,z); W.decode_stream(s); return s.result.text
sl=lambda a,b:difflib.SequenceMatcher(None,re.sub(r'\W','',a.lower()),re.sub(r'\W','',b.lower())).ratio()
STILOVI={'a':STIL,'b':'Opušten razgovor uživo. Hrvat iz Zagreba, iskusan majstor od četrdesetak godina, stoji s kupcem u njegovom dnevnom boravku i priča mu kako će urediti zid. Ne čita i nije spiker: govori napamet, s blagim osmijehom, prirodnim ritmom i tihim udahom između rečenica. Zadnje dvije rečenice kaže s mirnim ponosom.','c':'Topao, prisan i iskren glas, tiho i blizu mikrofona, kao u dokumentarcu o obrtniku. Prirodne promjene tempa i visine, lagani udasi, bez reklamnog tona.','d':'Iskusan hrvatski majstor mirno i prijateljski objašnjava kupcu što radi. Govori polako i smireno, istim ravnomjernim tempom od prve do zadnje rečenice. Nijednu riječ ne požuruje, svaki slog izgovara do kraja, i kratke rečenice govori jednako polako kao duge. Topao, prirodan razgovorni ton. Između rečenica jasna stanka.','e':'Smiren, topao glas zrelog čovjeka koji ima vremena. Spor, jednolik tempo, oko pet slogova u sekundi, bez ikakvog ubrzavanja na kraju ili u kratkim rečenicama. Prirodan i prisan, kao da priča prijatelju za stolom.'}
if __name__=='__main__':
    for x in sys.argv[1].split(','):
        g,_,v=x.partition(':'); ime=g+(v and '_'+v); v=v[:1]; f=f't/{ime}.wav'
        if os.path.exists(f): y,sr=sf.read(f,dtype='float32')
        else: y,sr=zovi('\n\n'.join(R),g,STILOVI[v or 'a']); sf.write(f,y,sr)
        K=rezi(y,sr,len(R)); q=[sl(r,cuj(k,sr)) for r,k in zip(R,K)]; print(ime,round(len(y)/sr,1),'s; slicnost',[round(x,2) for x in q],flush=True)
        for i,k in enumerate(K): sf.write(f't/{ime}-{i}.wav',k,sr)
