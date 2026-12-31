# Builds the 0.4 m ground: NASA heights, plus jointed lava blocks, the crack and the stones. Run in order, see SOURCES.md.
import numpy as np,json,struct,gzip,pickle
from scipy import ndimage as nd
from PIL import Image,ImageDraw
rg=np.random.default_rng(15)
C=.4; WU,WV=272,236; NU,NV=int(WU/C)+1,int(WV/C)+1        # window: u east, v south, metres
sub=np.load('sub.npy').astype('f8'); U0=1000*2+230; V0=1950*2+165   # window corner in 2 m grid metres
# --- real heights, smoothed so the boulders in the data don't count twice
crop=sub[1950+82-60:1950+82+118+61,1000+115-60:1000+115+136+61]; sm=nd.gaussian_filter(crop,3.2)
def samp(g,u,v,r0,c0): return nd.map_coordinates(g,[(V0+v)/2-r0,(U0+u)/2-c0],order=3,mode='nearest')
uu,vv=np.meshgrid(np.arange(NU)*C,np.arange(NV)*C)
base=samp(sm,uu,vv,1950+82-60,1000+115-60); 
SHIP=(224.,82.); zero=base[int(SHIP[1]/C),int(SHIP[0]/C)]; base-=zero
def noise(s,seed,shape=(NV,NU),c=C):
  r=np.random.default_rng(seed); n=r.standard_normal((int(shape[0]*c/s)+5,int(shape[1]*c/s)+5)); yy,xx=np.mgrid[0:shape[0],0:shape[1]]; return nd.map_coordinates(n,[yy*c/s+1.3,xx*c/s+1.7],order=3)
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def pline(P,u=uu,v=vv):                                      # distance to a line of points, side (+ = east) and how far along
  best=np.full(u.shape,1e9); side=np.zeros(u.shape); al=np.zeros(u.shape); L=0
  for a,b in zip(P[:-1],P[1:]):
    a=np.array(a,float); b=np.array(b,float); d=b-a; l=np.hypot(*d); t=np.clip(((u-a[0])*d[0]+(v-a[1])*d[1])/l/l,0,1); du=u-a[0]-d[0]*t; dv=v-a[1]-d[1]*t; q=np.hypot(du,dv); m=q<best; best=np.where(m,q,best); side=np.where(m,np.sign(du*d[1]-dv*d[0]),side); al=np.where(m,L+t*l,al); L+=l
  return best,side,al,L
n1=noise(9,1); n2=noise(3.2,2); n3=noise(1.3,3); n4=noise(26,4)
H=base+.10*n2*0+.35*n1*S(-40,-5,-np.abs(base))*0
# --- the ledge of bedrock at the rim, where the photo shows it. Steps are cut in the slope below it
RIM=[(138,-20),(147,28),(158,45),(172,60),(184,75),(190,90),(199,105),(213,120),(219,132),(226,150),(231,170),(238,188),(250,205),(262,240)]
wu=uu+1.5*n2+2.2*n1; wv=vv+1.5*np.roll(n2,37,0)+2.2*np.roll(n1,23,1)
d,s,al,L=pline(RIM,wu,wv); sd=d*s                              # + east of the edge (the plain), - down slope
band=S(-52,-30,sd+7*n4)*S(3,-1,sd)                               # where bedrock shows
from scipy.spatial import cKDTree
def blocks(cell,seed,amp,tilt,stretch=1.45):                     # lava breaks along joints into blocks. Each gets its own height and a slight lean
  r=np.random.default_rng(seed); an=np.radians(-62); ca,sa=np.cos(an),np.sin(an); X=(uu*ca-vv*sa)/stretch+.35*n3+.5*n2; Y=uu*sa+vv*ca+.35*np.roll(n3,31,0)+.5*np.roll(n2,17,1)
  gx=np.arange(X.min()-9,X.max()+9,cell); gy=np.arange(Y.min()-9,Y.max()+9,cell); GX,GY=np.meshgrid(gx,gy); GX=GX+r.uniform(-.38,.38,GX.shape)*cell; GY=GY+r.uniform(-.38,.38,GY.shape)*cell; p=np.c_[GX.ravel(),GY.ravel()]; t=cKDTree(p); dd,ii=t.query(np.c_[X.ravel(),Y.ravel()],k=2); i=ii[:,0].reshape(X.shape); gap=(dd[:,1]-dd[:,0]).reshape(X.shape)
  px=p[:,0]*stretch; cu=px*ca+p[:,1]*sa; cv=-px*sa+p[:,1]*ca; hc=nd.map_coordinates(base,[cv/C,cu/C],order=1,mode='nearest')+r.normal(0,amp,len(p)); tu,tv=r.normal(0,tilt,len(p)),r.normal(0,tilt,len(p))
  return hc[i]+tu[i]*(uu-cu[i])+tv[i]*(vv-cv[i])-.5*S(.5,.0,gap)*np.clip(gap*0+1,0,1),gap
b1,g1=blocks(7.5,5,.9,.07); b2,g2=blocks(3.6,6,.75,.10)
mix=S(-.4,.5,noise(17,8)); blk=b1*mix+b2*(1-mix); soil=base+.35*n1+.9*noise(11,9)-1.0
blk=np.maximum(blk,soil); H=H*(1-band)+band*blk
edge=(2.4+.8*n1)*S(.9,-.9,sd)*S(-16,-3,sd); H-=np.clip(edge,0,4)                          # the first big step off the plain
# --- the crack behind the ledge: a real one shows as the black band in the photo
CR=[(163,57),(168,66),(172,76),(178,87),(186,97),(195,108),(203,117)]
dc,sc,ac,Lc=pline(CR,uu+.9*n2,vv+.9*np.roll(n2,51,1)); hw=3.0*S(0,9,ac)*S(Lc,Lc-9,ac)+.2; prof=S(hw+.35,hw-.45,dc); depth=9.5*S(0,16,ac)*S(Lc,Lc-14,ac)
floor=nd.gaussian_filter(H,18)-depth+.12*n3+.3*n1; H=np.where(prof>0,H*(1-prof)+np.minimum(H,floor)*prof,H)
rock=np.clip(np.maximum(band*S(.55,1.25,np.hypot(*np.gradient(H,C))),prof*S(hw-1.4,hw,dc)),0,1)
# --- small craters, soft roll
def crater(u,v,r,dp):
  global H
  q=np.hypot(uu-u,vv-v)/r; H=H+np.where(q<1,dp*(q*q-1),0)*1.0+dp*.28*np.exp(-((q-1.05)/.28)**2)
for i in range(150):
  r=.9*(1-rg.random())**-.55; r=min(r,7); u,v=rg.random()*WU,rg.random()*WV
  if np.hypot(u-SHIP[0],v-SHIP[1])<9+r: continue
  bd=band[int(v/C),int(u/C)]
  if bd>.2 or dc[int(v/C),int(u/C)]<9: continue
  crater(u,v,r,r*.2*rg.uniform(.35,1))
crater(236,104,8.5,1.7); crater(249,70,4.5,1.1)
H+=(.05*n3+.07*n2+.24*n1)*(1-.5*rock)
pad=S(12,6,np.hypot(uu-SHIP[0],vv-SHIP[1])); H=H*(1-pad)+H[int(SHIP[1]/C),int(SHIP[0]/C)]*pad
# --- boulders from the photo
meta,low=pickle.load(open('rocks.pkl','rb')); R=[tuple(r) for r in np.load('rocks.npy')]
BIG=[(17,20,5.8),(6,27,5),(17,38,5),(111,210,6.6),(92,224,5.2),(43,148,5.4),(69,171,5.2),(176,107,4.6),(187,84,3.6),(211,136,4.4),(64,136,4.2),(229,172,4),(143,172,3.6),(100,14,4.4),(103,24,4),(134,157,3),(192,214,4.2)]
R=[r for r in R if all(np.hypot(r[0]-b[0],r[1]-b[1])>b[2]*1.15 for b in BIG)]; R=[(b[0],b[1],b[2],9.) for b in BIG]+R
P=H.copy(); inst=[]; ground=nd.gaussian_filter(H,2)
CLEAR=[(SHIP[0],SHIP[1],9),(209,88,5),(150,98,5.5),(75,150,3.2),(152,101,4)]
def h_at(G,u,v): return float(nd.map_coordinates(G,[[v/C],[u/C]],order=1,mode='nearest')[0])
def quat(yaw,ax,az):
  cy,sy=np.cos(yaw/2),np.sin(yaw/2); q1=np.array([0,sy,0,cy]); a=np.hypot(ax,az); q2=np.array([ax/a*np.sin(a/2),0,az/a*np.sin(a/2),np.cos(a/2)]) if a>1e-6 else np.array([0,0,0,1.])
  x1,y1,z1,w1=q2; x2,y2,z2,w2=q1; return np.array([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2])
def rot(q):
  x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def raster(P,V,F):                                             # highest point of a mesh in every cell it covers
  for t in F:
    p=V[t]; u0,u1=p[:,0].min(),p[:,0].max(); v0,v1=p[:,2].min(),p[:,2].max(); i0,i1=max(0,int(np.ceil(u0/C))),min(NU-1,int(u1/C)); j0,j1=max(0,int(np.ceil(v0/C))),min(NV-1,int(v1/C))
    if i1<i0 or j1<j0: continue
    a=p[1]-p[0]; b=p[2]-p[0]; D=a[0]*b[2]-a[2]*b[0]
    if D>-1e-9: continue                                   # only faces that look up
    jj,ii=np.mgrid[j0:j1+1,i0:i1+1]; X=ii*C-p[0,0]; Y=jj*C-p[0,2]; w1=(X*b[2]-Y*b[0])/D; w2=(Y*a[0]-X*a[2])/D; m=(w1>=-.02)&(w2>=-.02)&(w1+w2<=1.02)
    h=p[0,1]+w1*a[1]+w2*b[1]; sl=P[j0:j1+1,i0:i1+1]; sl[m]=np.maximum(sl[m],h[m])
def place(u,v,r,k=None,sink=None,yaw=None,tilt=.25,solid=True,sc=None,y=None):
  k=k or int(rg.choice([2,5,6,7,3,4,1],p=[.24,.2,.2,.16,.12,.05,.03])); m=meta[k-1]; hh=m['h']; s=np.array([r*rg.uniform(.9,1.1),r*rg.uniform(.85,1.15),r*rg.uniform(.9,1.1)]) if sc is None else np.array(sc,float); q=quat(rg.random()*6.283 if yaw is None else yaw,rg.normal()*tilt,rg.normal()*tilt); sink=rg.uniform(.22,.5) if sink is None else sink
  yy=(min(h_at(ground,u,v),h_at(H,u,v))+hh*s[1]*(1-2*sink)) if y is None else y; V,_,F=low[k][0 if r>1.2 else 1]; M=rot(q); W=(V*s)@M.T+np.array([u,yy,v])
  if solid: raster(P,W,F)
  inst.append((k-1,u,yy,v,s,q,1 if solid else 0)); return W
for u,v,r,sc_ in R:
  if not(-60<u<WU+60 and -60<v<WV+60): continue
  inside=1<u<WU-1 and 1<v<WV-1
  if not inside: 
    continue
  r*=1 if r>1.5 else rg.uniform(.42,.95)
  if any(np.hypot(u-c[0],v-c[1])<c[2]+r for c in CLEAR) or dc[int(v/C),int(u/C)]<hw[int(v/C),int(u/C)]+.6+r*.6: continue
  if r<.45 and rg.random()<.3: continue
  place(u+.3*r,v,r,tilt=.12 if r>3 else .3)
print('boulders',len(inst))
# rock faces set into the steps so the ledges end in real broken stone
g=np.array(np.gradient(nd.gaussian_filter(H,1),C)); sl=np.hypot(*g); cand=np.argwhere((sl>1.3)&(rock>.5)); rg.shuffle(cand); used=[]
for j,i in cand:
  if len(used)>520: break
  if any((i-a)**2+(j-b)**2<(1.75/C)**2 for a,b in used): continue
  used.append((i,j)); 
  gu,gv=g[1][j,i]/sl[j,i],g[0][j,i]/sl[j,i]; r=rg.uniform(1.0,1.9); place(i*C+gu*r*.42,j*C+gv*r*.42,r,k=int(rg.choice([2,5,6,7,3])),tilt=.18,yaw=np.arctan2(gu,gv)+rg.normal()*.5,y=H[j,i]+rg.uniform(-.75,-.15)*r*.55)
print('with ledge stone',len(inst))
P=np.maximum(P,H)
# soil banked up against the stones
fil=nd.gaussian_filter(np.clip(P-H,0,1.2),2.4)*.42; H2=np.where(P>H+.02,H,H+fil*(1-rock)); H=H2; P=np.maximum(P,H)
np.savez('near.npz',H=H,P=P,rock=rock,band=band); pickle.dump(inst,open('inst.pkl','wb'))
print('range',H.min(),H.max()); json.dump(dict(zero=float(zero)),open('zero.json','w'))
gy,gx=np.gradient(P,C); L_=np.array([.57,.59,.57]); L_/=np.linalg.norm(L_); sh=np.clip((-gx*L_[0]+L_[1]-gy*L_[2])/np.sqrt(1+gx**2+gy**2),0,1); Image.fromarray((sh*255).astype('uint8')).resize((WU*5,WV*5)).save('near.png')
# --- meet the coarse ground outside at the window's edge
e=np.minimum(np.minimum(uu,WU-uu),np.minimum(vv,WV-vv)); k=S(0,9,e)
MX0,MZ0,MN,MD=-1550,-1024,257,8.
sm2=nd.gaussian_filter(np.where(np.isnan(sub),np.nanmean(sub),sub),3.2)
def mid_h(x,z): return nd.map_coordinates(sm2,[(V0+SHIP[1]+z)/2,(U0+SHIP[0]+x)/2],order=1,mode='nearest')-zero-(x*x+z*z)/2/1737400
xs=MX0+np.arange(MN)*MD; zs=MZ0+np.arange(MN)*MD; XX,ZZ=np.meshgrid(xs,zs); M_=mid_h(XX,ZZ); mb=nd.map_coordinates(M_,[(vv-SHIP[1]-MZ0)/MD,(uu-SHIP[0]-MX0)/MD],order=1)
P=P*k+np.maximum(mb,P-H+mb)*(1-k); H=H*k+mb*(1-k); np.savez('near.npz',H=H,P=P,rock=rock,band=band,mid=M_)
