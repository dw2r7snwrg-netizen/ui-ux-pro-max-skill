# stari crveni zid -> zagasita, prljava bijela; maska ostecenja za zapunjavanje
import cv2,numpy as np
i=cv2.imread('tex/peel_diff.jpg').astype('f')/255; lab=cv2.cvtColor(i,cv2.COLOR_BGR2LAB)
a=cv2.GaussianBlur(lab[...,1],(0,0),1.2); p=np.clip((a-7)/9,0,1)            # 1 = boja, 0 = otpalo ili pukotina
L=lab[...,0]; Lm=np.median(L[p>.9]); print('L',Lm,'osteceno',1-p.mean())
h,w=L.shape; rng=np.random.default_rng(3)
def mrlje(s,k): 
    n=cv2.resize(rng.normal(size=(k,k)).astype('f'),(w,h),interpolation=cv2.INTER_CUBIC); return cv2.GaussianBlur(n,(0,0),s)
d=np.clip(mrlje(40,7)*.8+mrlje(20,17)*.35,-1.5,1.5)
o=lab.copy(); o[...,0]=np.where(True,p*(78+(L-Lm)*1.5-6*np.clip(d,0,2))+(1-p)*(L*.92+4),0); o[...,1]=p*(1.2+1.3*np.clip(d,0,2))+(1-p)*lab[...,1]*.4; o[...,2]=p*(11+5*np.clip(d,0,2))+(1-p)*(lab[...,2]*.7+3)
cv2.imwrite('tex/star.png',np.clip(cv2.cvtColor(o.astype('f'),cv2.COLOR_LAB2BGR),0,1)*255)
cv2.imwrite('tex/ost.png',(1-p)*255)
cv2.imwrite('k.png',np.hstack([cv2.resize(cv2.imread('tex/star.png'),(900,900)),cv2.resize(cv2.imread('tex/ost.png'),(900,900))]))
