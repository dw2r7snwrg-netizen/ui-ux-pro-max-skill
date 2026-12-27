import numpy as np,soundfile as sf,shutil,sys
from pedalboard import time_stretch
def uspori(a,b,f):
    y,sr=sf.read(a,dtype='float32'); y=np.r_[np.zeros(int(.3*sr),'f'),y,np.zeros(int(.2*sr),'f')]; sf.write(b,time_stretch(y[None],sr,stretch_factor=f,high_quality=True)[0],sr)
if __name__=='__main__':
    for i in range(1,8): shutil.copy(f't/Umbriel-{i}.wav',f't/P-{i}.wav')
    uspori('t/Umbriel-0.wav','t/P-0.wav',.9); uspori('t/Umbriel-8.wav','t/P-8.wav',.9)
