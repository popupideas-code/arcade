# Works out sunlight and open sky for each spot, into hadley-light.webp. Run in order, see SOURCES.md.
# light worked out once: where the Sun reaches, how open the sky is, and where bare rock shows
import numpy as np
from scipy import ndimage as nd
from PIL import Image
d=np.load('near.npz'); P,H,rock=d['P'],d['H'],d['rock']; C=.4; Q=.2
G=nd.zoom(P,2,order=1,grid_mode=False)[:2*P.shape[0]-1,:2*P.shape[1]-1]; Hh=nd.zoom(H,2,order=1)[:G.shape[0],:G.shape[1]]; n,m=G.shape; print(G.shape)
sun=np.array([.548,.743,.384]); vis=np.zeros(G.shape,'f4'); yy,xx=np.mgrid[0:n,0:m].astype('f4')
for da,de in ((0,0),(.008,.004),(-.008,.004),(.005,-.006),(-.005,-.006)):
  a=np.arctan2(sun[2],sun[0])+da; t=np.tan(np.arcsin(sun[1])+de); dx,dz=np.cos(a),np.sin(a); ok=np.ones(G.shape,bool)
  s=.25
  while s<38:
    h=nd.map_coordinates(G,[yy+dz*s/Q,xx+dx*s/Q],order=1,mode='nearest'); ok&=h<Hh+.06+s*t; s+=.16+s*.03
  vis+=ok/5
ao=np.zeros(G.shape,'f4')
for i in range(14):
  a=i/14*2*np.pi; mx=np.zeros(G.shape,'f4')
  for s in (.3,.6,1.,1.6,2.5,4,6.5,10,16): mx=np.maximum(mx,(nd.map_coordinates(G,[yy+np.sin(a)*s/Q,xx+np.cos(a)*s/Q],order=1,mode='nearest')-Hh)/s)
  ao+=(1-mx/np.sqrt(1+mx*mx))/14
rk=nd.zoom(rock,2,order=1)[:n,:m]
im=np.dstack([vis,ao,rk]); W2,H2=1360,1180; Image.fromarray((np.clip(im,0,1)*255).astype('uint8')).resize((W2,H2),Image.LANCZOS).save('../../soft-landing/img/hadley-light.webp',quality=82,method=6)
Image.fromarray((np.clip(vis*ao,0,1)*255).astype('uint8')).save('light.png'); print(vis.mean(),ao.mean())
