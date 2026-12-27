import sys,json,soundfile as sf,numpy as np,tempo,rijeci
G=sys.argv[1]; o=[]
for i,x in enumerate(tempo.R):
    y,sr=sf.read(f't/{G}-{i}.wav',dtype='float32'); t,W,Z=rijeci.poravnaj(x,y,sr); e=np.abs(y); a=np.where(e>.03*e.max())[0][0]/sr; o.append([round(max(0,z-a),3) for z in Z]); print(i,round(a,2),o[-1],t)
json.dump(o,open(f't/{G}.json','w'))
