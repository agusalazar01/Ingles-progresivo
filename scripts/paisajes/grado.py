# Ajuste final de las noches y exportación a WebP. Uso: python grado.py <carpeta con los PNG> <carpeta de salida>
import sys,os,numpy as np
from PIL import Image
src,out=sys.argv[1:3]
G={'mar':((.36,.43,.62),((398,1108,95,1.5),(68,266,70,1.5),(132,266,70,1.5),(398,1185,80,.7))),'desierto':((.74,.76,.92),())}
for n in ('campo','sierras','mar','desierto','ciudad'):
    for t in ('dia','noche'):
        f=f'{src}/{n}-{t}.png'
        if not os.path.exists(f): continue
        im=Image.open(f).convert('RGB')
        if t=='noche' and n in G:
            a=np.asarray(im,np.float32)/255; m,sp=G[n]; h,w=a.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); g=np.zeros((h,w),np.float32)
            for x,y,r,k in sp: g=np.maximum(g,k*np.exp(-((X-2*x)**2+(Y-2*y)**2)/(2*r)**2))
            warm=np.array([1.0,.82,.55],np.float32); g=g[...,None]; a=a*np.array(m,np.float32)*(1-np.clip(g,0,1))+a*warm*np.clip(g,0,1)+warm*.10*g
            im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
        o=f'{out}/{n}-{t}.webp'; im.save(o,quality=74,method=6); print(o,os.path.getsize(o)//1024,'KB')
