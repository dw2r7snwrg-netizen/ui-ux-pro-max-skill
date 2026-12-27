import sys,re,numpy as np,soundfile as sf
src=open('glas_google.py').read(); exec(re.search(r'^R=\[.*?\]$',src,re.M)[0])
def slog(s): s=s.lower(); return len(re.findall(r'[aeiou]',s))+len(re.findall(r'(?<![aeiou])r(?![aeiou])',s))
def mjeri(p):
    y,sr=sf.read(p,dtype='float32'); h=int(.01*sr); e=np.array([np.abs(y[k:k+h]).max() for k in range(0,len(y)-h,h)]); v=np.where(e>.03*e.max()+.004)[0]; g=e[v[0]:v[-1]+1]>.03*e.max()+.004; st=0;i=0
    while i<len(g):
        if not g[i]:
            j=i
            while j<len(g) and not g[j]: j+=1
            if j-i>=12: st+=j-i
            i=j
        else: i+=1
    return (len(g)-st)/100,st/100
if __name__=='__main__':
    for n in sys.argv[1:]:
        r=[]
        for i,x in enumerate(R): g,st=mjeri(f't/{n}-{i}.wav'); r.append(slog(x)/g)
        r=np.array(r); print(f'{n:18}',' '.join(f'{x:4.1f}' for x in r),f'| prosjek {r.mean():.2f} raspon {r.min():.1f}-{r.max():.1f} rasip {r.std()/r.mean():.2f}')
