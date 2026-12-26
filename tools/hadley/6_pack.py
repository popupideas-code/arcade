# Adds the distant ground and packs everything into hadley.bin. Run in order, see SOURCES.md.
import numpy as np,json,struct,gzip,pickle
from scipy import ndimage as nd
from PIL import Image
C=.4; d=np.load('near.npz'); H,P,M_=d['H'],d['P'],d['mid']; zero=json.load(open('zero.json'))['zero']; inst=pickle.load(open('inst.pkl','rb')); R=1737400.
# mid photo
h5=np.load('h5.npy'); X=(2454-1550)*2; Y=(4147-1024-3000)*2; ph=h5[Y:Y+4096,X:X+4100].astype('f8'); med=np.nanmedian(ph); bad=np.isnan(ph); ph=np.where(bad,med,ph); print('photo',ph.shape,med,np.percentile(ph,[.5,5,50,95,99.5]))
sz=2048; ph=np.asarray(Image.fromarray(ph.astype('f4')).resize((sz,sz),Image.LANCZOS)); g=np.clip((ph/med)*.42,0,1)**(1/1.5); al=np.clip(nd.distance_transform_edt(~np.asarray(Image.fromarray(bad).resize((sz,sz))))/60,0,1)
Image.fromarray((np.clip(g,0,1)*255).astype('uint8')).convert('RGB').save('../../soft-landing/img/hadley-photo.webp',quality=72,method=6)
# far heights from the wider NASA map
rows=132065280//92160; s0=(300-274)*512//10; print('row0',s0)
sl=np.fromfile('sl.raw',dtype='<f4').reshape(-1,23040); lat0=30-122664960/92160/512; print(lat0,sl.shape)
latS=((804664-(4723+4147/2)*2)/R)*180/np.pi; lonS=3.5+0; lonS=180+(-4810338.0+2454)/(R*np.cos(np.radians(26)))*180/np.pi; print('ship at',latS,lonS)
FN,FD=241,140.; f=(np.arange(FN)-(FN-1)/2)*FD; FX,FZ=np.meshgrid(f,f); la=latS-FZ/R*180/np.pi; lo=lonS+FX/(R*np.cos(np.radians(latS)))*180/np.pi
F=nd.map_coordinates(sl,[(lat0-la)*512-.5,lo*512-.5],order=1,mode='nearest')*1000-zero; 
m=(abs(FX+500)<700)&(abs(FZ)<800); near=nd.map_coordinates(M_,[(FZ[m]+1024)/8,(FX[m]+1550)/8],order=1); off=np.median(F[m]-near); print('offset',off,'range',F.min(),F.max()); F-=off; F-=(FX**2+FZ**2)/2/R
sun=np.array([.548,.743,.384]); gz,gx=np.gradient(F,FD); nn=1/np.sqrt(1+gx**2+gz**2); mu0=np.clip((-gx*sun[0]+sun[1]-gz*sun[2])*nn,0,1); vis=np.ones(F.shape); jj,ii=np.mgrid[0:FN,0:FN].astype(float); a=np.arctan2(sun[2],sun[0]); t=sun[1]/np.hypot(sun[0],sun[2])
for s in range(1,40): vis*=nd.map_coordinates(F,[jj+np.sin(a)*s,ii+np.cos(a)*s],order=1,mode='nearest')<F+30+s*FD*t
dist=np.sqrt(FX**2+FZ**2+1e4); vy=(-F+0)/dist; mu=np.clip((-gx*(-FX/dist)+vy-gz*(-FZ/dist))*nn,.08,1); shade=2*mu0/(mu0+mu)*vis; tone=np.clip(shade*.42*(1+.1*np.random.default_rng(3).standard_normal(F.shape)),.015,1)**(1/1.5)
fmin=F.min(); fs=(F.max()-fmin)/65535
rk=[]
for k,x,y,z,s,q,sol in inst: rk.append((k,x-224,y,z-82,*s,*q))
# more boulders outside the window, from the same photo
a=h5[:,:]; import runpy
wide=np.load('wide.npy') if __import__('os').path.exists('wide.npy') else np.zeros((0,4)); rg=np.random.default_rng(5); meta,_=pickle.load(open('rocks.pkl','rb'))
for u,v,r,_s in wide:
  if -2<u<274 and -2<v<238: continue
  k=int(rg.choice([1,4,5,6,2])); x,z=u-224+.3*r,v-82; q=rg.random()*6.283; y=float(nd.map_coordinates(M_,[[(z+1024)/8],[(x+1550)/8]],order=1)[0]); rk.append((k,x,y+meta[k]['h']*r*.35,z,r,r,r,0,np.sin(q/2),0,np.cos(q/2)))
rk=np.array(rk,'f8'); print('rocks',len(rk))
def dl(a): a=a.astype('i8'); o=a.copy(); o[:,1:]=a[:,1:]-a[:,:-1]; o[1:,0]=a[1:,0]-a[:-1,0]; o=(o&65535).astype('<u2'); b=o.tobytes(); return b[0::2]+b[1::2]     # row differences, low bytes then high bytes: packs far smaller
hmin=float(H.min())-1; hq=np.round((H-hmin)/.005); pq=np.round(np.clip(P-H,0,60)/.01); pq[pq<4]=0
mq=np.round((M_-M_.min())/.01); fq=np.round((F-fmin)/fs)
rb=np.round(rk[:,1:4]*[50,200,50]).astype('<i4').tobytes()+np.clip(rk[:,4:7]*2000,0,65535).astype('<u2').tobytes()+np.round(rk[:,7:11]*32767).astype('<i2').tobytes()+rk[:,0].astype('u1').tobytes(); rb+=b'\0'*(-len(rb)%4)
RB=open('rocks.bin','rb').read(); hl=struct.unpack('<I',RB[:4])[0]; rh=json.loads(RB[4:4+hl]); mesh=RB[4+hl:]
parts=[dl(hq),dl(pq),dl(mq),dl(fq),np.round(tone*255).astype('u1').tobytes(),rb,mesh]; o=0; off_=[]; body=b''
for p in parts: p+=b'\0'*(-len(p)%4); off_.append([len(body),len(p)]); body+=p
hd=dict(c=C,nu=H.shape[1],nv=H.shape[0],x0=-224.,z0=-82.,hmin=hmin,hq=.005,pq=.01,mid=dict(n=257,d=8,x0=-1550,z0=-1024,min=float(M_.min()),q=.01),far=dict(n=FN,d=FD,min=float(fmin),q=float(fs)),rocks=len(rk),r=[dict(h=r['h'],w=r['w'],d=r['d'],l=r['l']) for r in rh['r']],o=off_)
j=json.dumps(hd,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); out=gzip.compress(struct.pack('<I',len(j))+j+body,9); open('../../soft-landing/img/hadley.bin','wb').write(out); print([len(gzip.compress(p)) for p in parts],len(out))
