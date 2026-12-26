/* The real night sky for the Moon missions on foot. Star places, brightness and colours are from the Hipparcos catalogue, the Milky Way is NASA's 2020 star map.
   Both are made by tools/hadley/8_sky.py. Directions in the files are ecliptic; the Moon's axis is nearly square to that plane, so one turn puts them over the ground. */
window.SLSky=function({THREE,K,GL}){
const LAT=26.0878*Math.PI/180, V=(x,y,z)=>new THREE.Vector3(x,y,z);
/* z: ecliptic longitude straight up. Returns the matrix from ecliptic to x east, y up, z south */
function turn(z){ const a=z*Math.PI/180, c=Math.cos(a), s=Math.sin(a), p=Math.sin(LAT), q=Math.cos(LAT); return new THREE.Matrix3().set(-s,c,0, q*c,q*s,p, p*c,p*s,-q); }
const E2G=new THREE.Matrix3().set(-.05487,-.99382,-.09648, .49411,-.11099,.86229, -.86767,-.00035,.49715);
let stars=null, asked=0;
async function load(){ if(asked||location.protocol==='file:') return; asked=1; try{ const r=await fetch('img/hadley-stars.bin'); if(!r.ok) throw 0; stars=await r.arrayBuffer(); }catch(e){ asked=0; } K.loadImg('hadley-galaxy.webp',()=>{}); }
function build(g,z,low){
  const M=turn(z), U={m:{value:null},on:{value:0},r:{value:new THREE.Matrix3().multiplyMatrices(E2G,M.clone().transpose())},n:{value:0}};
  K.loadImg('hadley-galaxy.webp',t=>{ t.wrapS=THREE.RepeatWrapping; t.wrapT=THREE.ClampToEdgeWrapping; t.generateMipmaps=false; t.minFilter=THREE.LinearFilter; t.needsUpdate=true; U.m.value=t; U.on.value=1; });
  const dome=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
    vertexShader:'varying vec3 v; void main(){ v=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); gl_Position=vec4(position.xy,0.,1.); }'.replace('transpose(mat3(viewMatrix))','mat3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0],viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1],viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])'),
    fragmentShader:`uniform sampler2D m; uniform float n,on; uniform mat3 r; varying vec3 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
     void main(){ vec3 d=normalize(r*normalize(v)); float a=atan(d.y,d.x)/6.2831853+.5, b=asin(clamp(d.z,-1.,1.))/.942478, f=smoothstep(1.,.82,abs(b));
      vec3 c=texture2D(m,vec2(a,.5+.5*clamp(b,-1.,1.))).rgb; c=c*c; c=max(c-vec3(.017),0.)*f*on; float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l)*vec3(.93,.97,1.1),c,.85);
      c=pow(1.-exp(-c*2.7*n),vec3(.78)); gl_FragColor=vec4(c+vec3(.0016,.002,.004)*n+(h(gl_FragCoord.xy)-.5)/255.,1.); }`}));
  dome.material.toneMapped=false; dome.frustumCulled=false; dome.renderOrder=-99; g.add(dome);
  const P={n:{value:0},px:{value:2}}, pm=new THREE.ShaderMaterial({uniforms:P,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec2 s; uniform float n,px; varying vec3 c; varying float k; void main(){ float m=s.x*255./28.-1.5, lim=mix(-2.,8.2,n), w=smoothstep(lim,lim-1.8,m), b=s.y*2.55-.4;
      c=mix(vec3(.62,.75,1.),vec3(1.,.98,.95),smoothstep(-.2,.55,b)); c=mix(c,vec3(1.,.72,.45),smoothstep(.6,1.7,b)); float e=pow(10.,-.4*(m-3.3)), z=2.+7.5*pow(smoothstep(4.8,-1.,m),1.7); k=z; c*=w*clamp(.16+1.15*pow(e,.36),0.,2.6);
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*4000.,1.); gl_Position.z=gl_Position.w*.99999; gl_PointSize=w>0.?z*px:0.; }`,
    fragmentShader:'varying vec3 c; varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float q=d*k; gl_FragColor=vec4(c*(exp(-q*q*.9)+.20*exp(-q*.9)*smoothstep(2.,5.,k))*(1.-d*d),1.); }'}); pm.toneMapped=false;
  const O={U,P,turn:M,pts:null,need:1}, put=()=>{ if(!stars||O.pts) return; const N=stars.byteLength/8, A=new Int16Array(stars), B=new Uint8Array(stars), n=low?Math.min(N,9000):N, X=new Float32Array(n*3), S=new Uint8Array(n*2), q=V(); for(let i=0;i<n;i++){ q.set(A[i*4],A[i*4+1],A[i*4+2]).applyMatrix3(M).normalize(); X[i*3]=q.x; X[i*3+1]=q.y; X[i*3+2]=q.z; S[i*2]=B[i*8+6]; S[i*2+1]=B[i*8+7]; }
    const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(X,3)); ge.setAttribute('s',new THREE.BufferAttribute(S,2,true)); O.pts=new THREE.Points(ge,pm); O.pts.frustumCulled=false; O.pts.renderOrder=-98; g.add(O.pts); };
  put(); load();
  O.set=n=>{ put(); const y=n*n*(3-2*n); U.n.value=Math.max(0,(y-.35)/.65); P.n.value=n; P.px.value=GL.renderer.getPixelRatio(); dome.visible=U.n.value>.002; if(O.pts) O.pts.visible=n>.01; }; O.set(0); return O;
}
/* Turns the globe so that the given place on Earth faces the Moon, with north the right way up */
function globe(M,z,lat,lon){ const r=Math.PI/180, e=23.4393*r, up=V(0,Math.sin(e),Math.cos(e)).applyMatrix3(M).normalize(), to=V(Math.cos((z-3.63)*r),Math.sin((z-3.63)*r),0).applyMatrix3(M).normalize().negate(), f=V(Math.cos(lat*r)*Math.cos(lon*r),Math.sin(lat*r),-Math.cos(lat*r)*Math.sin(lon*r)), n=V(0,1,0);
  const fr=(a,b)=>{ const x=a.clone(), w=b.clone().cross(a).normalize(), y=a.clone().cross(w); return new THREE.Matrix4().makeBasis(x,y,w); }; return new THREE.Quaternion().setFromRotationMatrix(fr(to,up).multiply(fr(f,n).transpose())); }
return {load,build,globe,turn};
};
