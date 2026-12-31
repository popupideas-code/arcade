# Turns the seven Poly Haven moon rocks into two sizes of mesh each, with a normal picture that needs no tangents. Run in order, see SOURCES.md.
import json,numpy as np,struct,io,gzip,os
import fast_simplification as fs
from PIL import Image,ImageDraw
OUT='../../soft-landing/img/'; meta=[]; blob=b''; low={}
def load(k):
  g=json.load(open(f'ph/{k}/{k}.gltf')); b=open(f'ph/{k}/{k}.bin','rb').read()
  def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(b,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
  p=g['meshes'][0]['primitives'][0]; return acc(p['attributes']['POSITION']).astype('f8'),acc(p['attributes']['TEXCOORD_0']),acc(p['indices']).reshape(-1,3)
def tangentfree(P,F):
  n=np.zeros_like(P); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
from scipy.spatial import cKDTree
for i in range(1,8):
  k=f'moon_rock_0{i}'; P,U,F=load(k); lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; s=max(hi[0]-lo[0],hi[2]-lo[2])/2; P=(P-c)/s; print(k,len(P),len(F),'half dims',np.round((hi-lo)/2/s,2))
  # weld by position, bake an object-space normal picture so each lower version keeps the scanned detail without needing tangents
  q,inv=np.unique(np.round(P,5),axis=0,return_inverse=True); inv=inv.ravel(); W=inv[F]; W=W[(W[:,0]!=W[:,1])&(W[:,1]!=W[:,2])&(W[:,0]!=W[:,2])]
  Nq=tangentfree(q,W); N=Nq[inv]
  S=512; nm=np.array(Image.open(f'ph/{k}/textures/{k}_nor_gl_1k.jpg').convert('RGB'),dtype='f4')/255*2-1; df=np.array(Image.open(f'ph/{k}/textures/{k}_diff_1k.jpg').convert('L'),dtype='f4'); ao=np.array(Image.open(f'ph/{k}/textures/{k}_arm_1k.jpg').convert('RGB'),dtype='f4')[...,0]
  meta.append(dict(k=k,h=float((hi[1]-lo[1])/2/s),d=float((hi[2]-lo[2])/2/s),w=float((hi[0]-lo[0])/2/s)))
  img=np.zeros((1024,1024,3),'f4'); cov=np.zeros((1024,1024),bool)
  for f in F:                                  # paint object-space normals over each texture triangle
    uv=U[f]*1024; p=P[f]; du=U[f][1]-U[f][0]; dv=U[f][2]-U[f][0]; det=du[0]*dv[1]-du[1]*dv[0]
    if abs(det)<1e-12: continue
    e1=p[1]-p[0]; e2=p[2]-p[0]; T=(e1*dv[1]-e2*du[1])/det; B=-(e2*du[0]-e1*dv[0])/det   # gltf v runs down, so flip
    x0,y0=np.floor(uv.min(0)-1).astype(int); x1,y1=np.ceil(uv.max(0)+1).astype(int); x0=max(x0,0); y0=max(y0,0); x1=min(x1,1023); y1=min(y1,1023)
    if x1<x0 or y1<y0: continue
    yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; X=xx+.5-uv[0,0]; Y=yy+.5-uv[0,1]; a=uv[1]-uv[0]; b=uv[2]-uv[0]; D=a[0]*b[1]-a[1]*b[0]; w1=(X*b[1]-Y*b[0])/D; w2=(Y*a[0]-X*a[1])/D; m=(w1>-.12)&(w2>-.12)&(w1+w2<1.12)
    if not m.any(): continue
    n=N[f[0]]*(1-w1-w2)[m][:,None]+N[f[1]]*w1[m][:,None]+N[f[2]]*w2[m][:,None]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    t=T-n*(n@T)[:,None]; t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; bb=np.cross(n,t); bb*=np.sign(bb@B)[:,None]
    v=nm[yy[m],xx[m]]; r=t*v[:,:1]+bb*v[:,1:2]+n*np.maximum(v[:,2:],.05); img[yy[m],xx[m]]=r/(np.linalg.norm(r,axis=1,keepdims=True)+1e-9); cov[yy[m],xx[m]]=True
  from scipy import ndimage as nd
  if (~cov).any(): ii=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); img=img[ii[0],ii[1]]
  sm=np.array([np.asarray(Image.fromarray(img[...,j]).resize((S,S),Image.BOX)) for j in range(3)]).transpose(1,2,0); sm/=np.linalg.norm(sm,axis=2,keepdims=True)
  Image.fromarray(np.clip((sm*.5+.5)*255+.5,0,255).astype('uint8')).save(OUT+f'moonrock{i}.webp',quality=88,method=6)
  tone=(df/np.median(df))*np.clip(ao/255,.0,1)**.8
  lods=[]
  for tgt in (1500,260):
    v,f=fs.simplify(q.astype('f4'),W.astype('i4'),target_count=tgt)[:2]
    # texture seams: rebuild corner uvs from the nearest original triangle corner on the same chart
    fc=P[F].mean(1); tr=cKDTree(fc); vc=v[f].mean(1); near=tr.query(vc)[1]; verts={}; VP=[];VU=[];FF=[]
    for fi,(tri,o) in enumerate(zip(f,near)):
      A,B_,C=P[F[o]]; ua,ub,uc=U[F[o]]; M=np.array([B_-A,C-A]).T; idx=[]
      for vi in tri:
        w=np.linalg.lstsq(M,v[vi]-A,rcond=None)[0]; u=ua+(ub-ua)*w[0]+(uc-ua)*w[1]
        key=(int(vi),round(float(u[0])*24),round(float(u[1])*24))
        if key not in verts: verts[key]=len(VP); VP.append(v[vi]); VU.append(np.clip(u,0,1))
        idx.append(verts[key])
      FF.append(idx)
    VP=np.array(VP);VU=np.array(VU);FF=np.array(FF); px=np.clip((VU*1023).astype(int),0,1023); tn=nd.uniform_filter(tone,9)[px[:,1],px[:,0]]
    lods.append((VP,VU,FF)); a=np.clip((VP/1.6*.5+.5)*65535,0,65535).astype('<u2').tobytes()+np.clip(VU*65535,0,65535).astype('<u2').tobytes()+np.clip(tn*128,0,255).astype('u1').tobytes(); 
    if len(a)%2: a+=b'\0'
    a+=FF.astype('<u2').tobytes(); meta[-1].setdefault('l',[]).append([len(VP),len(FF),len(blob)]); blob+=a+b'\0'*(-len(a)%4); print('  lod',len(VP),len(FF))
  low[i]=lods
h=json.dumps(dict(r=meta)).encode(); h+=b' '*(-len(h)%4); open('rocks.bin','wb').write(struct.pack('<I',len(h))+h+blob); import pickle; pickle.dump((meta,low),open('rocks.pkl','wb')); print(len(gzip.compress(blob))); os.system('ls -la '+OUT+'moonrock*')
