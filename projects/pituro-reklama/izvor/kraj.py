import sys; M,ime=sys.argv[1],sys.argv[2]; sys.argv=['x','']
import glas_google as g,soundfile as sf
g.MODEL=M; y,sr=g.zovi('\n\n'.join(g.R[7:]),'Umbriel',g.STILOVI['d']); sf.write(f't/{ime}.wav',y,sr); R=g.R; g.R=R[7:]; K=g.rezi(y,sr,3)
for i,k in enumerate(K): sf.write(f't/{ime}-{7+i}.wav',k,sr); print(ime,7+i,round(len(k)/sr,2),round(g.sl(R[7+i],g.cuj(k,sr)),2),g.cuj(k,sr))
