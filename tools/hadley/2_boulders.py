# Finds boulders near the climb from their shadows in the orbiter photo. Run in order, see SOURCES.md.
# find boulders in the 0.5 m orbiter photo: a bright, sunward (east) face with a dark shadow to the west
import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
a=np.load('h5.npy'); X0=460+4000-160; Y0=(1950-1500)*4+330-160; W=520+320+20; H=460+320+10   # window plus an 80 m margin
c=a[Y0:Y0+H,X0:X0+W].astype('f8'); c=np.nan_to_num(c,nan=np.nanmedian(c)); bg=nd.gaussian_filter(c,25); sd=np.sqrt(nd.gaussian_filter((c-bg)**2,25)); g=(c-bg)/60
# shadow azimuth: shadows fall to the west and slightly south-west/north-west
cand=[]
for r in (1.2,1.7,2.4,3.4,4.8,6.8,9.6,13):          # radius in px (0.5 m)
  k=int(r*2.6)+2; yy,xx=np.mgrid[-k:k+1,-k:k+1].astype(float)
  b=np.exp(-((xx-.45*r)**2+yy**2)/(2*(.55*r)**2)); d=np.exp(-((xx+.75*r)**2+yy**2)/(2*(.5*r)**2)); b/=b.sum(); d/=d.sum()
  s=nd.convolve(g,(b-d)[::-1,::-1],mode='nearest') if k<9 else __import__('scipy.signal',fromlist=['x']).fftconvolve(g,(b-d)[::-1,::-1],mode='same')
  m=(s==nd.maximum_filter(s,size=int(2*r)|1))&(s>(1.15 if r<2 else .95 if r<4 else .8))
  for y,x in zip(*np.nonzero(m)): cand.append((s[y,x]*r**.35,x,y,r))
cand.sort(reverse=True); keep=[]
for s,x,y,r in cand:
  if all((x-p[1])**2+(y-p[2])**2>(.8*max(r,p[3])+.35*min(r,p[3]))**2 for p in keep): keep.append((s,x,y,r))
print(len(cand),len(keep)); np.save('rocks.npy',np.array([( (x-160)*.5,(y-160)*.5,r*.5*1.15,s) for s,x,y,r in keep]))
i=Image.open('win.png').convert('RGB'); d=ImageDraw.Draw(i)
for s,x,y,r in keep:
  X=(x-160)*3; Y=(y-160)*3; R=r*3
  if 0<X<1620 and 0<Y<1410: d.ellipse((X-R,Y-R,X+R,Y+R),outline=(255,120,0) if r>2.4 else (0,220,160))
i.save('det.png'); import collections; print(collections.Counter(k[3] for k in keep))
