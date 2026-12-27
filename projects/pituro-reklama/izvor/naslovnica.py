import cv2,numpy as np,film as F
F.init('pl'); n0=F.nalijepi; C=((.10,-4.95,1.38),(.0,0,1.36)); F.kamera=lambda t:(F.kam(*C),np.array([*C[0],*C[1]])); F.nalijepi=lambda *a,**k:None
a=F.kadar(4.45).astype('f')/255; b=F.kadar(31.3).astype('f')/255; F.nalijepi=n0
e=F.W*.5+(F.H*.52-F.yy)*.16+5*np.sin(F.yy/31)+4*np.sin(F.yy/11+1); m=np.clip(F.xx-e,0,1)[...,None]; s=np.clip((e-F.xx)/34,0,1); sj=np.where(F.xx<e,1-.0*s,1-.0)[...,None]
o=(a*(1-m)*sj+b*m).astype('f').copy(); F.nalijepi(o,'logo',64,322,1.,1,0); F.nalijepi(o,'hook',64,520,1.,.84,0)
cv2.imwrite('naslovnica.jpg',np.clip(o*255+.5,0,255).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,92])
