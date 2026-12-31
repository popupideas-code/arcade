// Takes the pictures for the story's scenes from the game itself. node pictures.js <name>[,<name>] <out folder> [all]
// pre runs once after the start, each runs every frame, at lists the frames to keep ("all" keeps more than the first), cam moves the camera.
const {open}=require('./rig'), fs=require('fs');
const low=(dx,alt,vx,vy,th)=>`{const r=run,P=r.pads[0],L=r.L; L.x=wrapX(P.x+(${dx}),r.T.W); L.y=Math.max(P.y,groundAt(r.T,L.x))+6+${alt}; L.vx=${vx};L.vy=${vy};L.th=${th};L.om=0;}`;
const keep=vy=>`{const L=run.L; inp.thrust=true; L.thr=1; L.vy+=(${vy}-L.vy)*.5; run.fuel=run.fuelMax*.5;}`;
const drive=A=>`CL.s.intro=9;CL.s.wantHelp=0;{const s=CL.s,r=s.rov,A=${A};s.mode='drive';s.mt=0;r.yaw=A;r.x=146+Math.sin(A)*7+Math.cos(A)*3;r.z=-391+Math.cos(A)*7-Math.sin(A)*3;r.y=__c('rockTop('+r.x+','+r.z+')')+.45;r.vx=Math.sin(A)*4.6;r.vz=Math.cos(A)*4.6;r.vy=r.p=r.q=r.pv=r.qv=0;r.good=[r.x,r.z,A];s.x=r.x;s.z=r.z;s.y=r.y-.5;s.snap=1;s.said.go=s.said.near=s.said.n1=s.said.bump=1;}`;
const P={
 rover:{id:'hrover',at:[90],pre:drive(.3).replace('*7+Math.cos(A)*3;r.z','*-55;r.z').replace('+Math.cos(A)*7-Math.sin(A)*3;','-Math.cos(A)*55;'),each:`{const s=CL.s,r=s.rov;s.help=null;s.wantHelp=0;s.card=null;s.keys.KeyW=1;s.look=9;s.cy=r.yaw+.35;s.cp=.06;}`},
 rille:{id:'hclimb',at:[60],each:`{const s=CL.s;s.intro=9;s.help=null;s.wantHelp=0;s.card=null;}`},
 station:{id:'station',at:[200],pre:'startTour()',wait:6000},
 crew:{id:'r_moon',at:[40],pre:low(-30,34,3,-2,.1),each:keep(-1.5)},
 bennu:{id:'bennu',at:[200],each:'if(bn)bn.help=null'},
 mars:{id:'mars',at:[60],pre:low(-8,60,3,-4,.1),each:keep(-4)},
 storm:{id:'r_mars',at:[60],pre:low(-8,60,3,-4,.1),each:keep(-4)},
 europa:{id:'europa',at:[60],pre:low(-8,60,3,-4,.1),each:keep(-4)},
 titan:{id:'titan',at:[60],pre:low(-8,60,3,-4,.1),each:keep(-4)},
 earth:{intro:1,at:[30],cam:`{const g=GL.grp.children,E=g[2],S=g[3]; g[1].visible=false; E.visible=true; E.scale.setScalar(.62); E.position.set(60,-250,-1450); S.visible=true; S.position.set(-3,-9,-62); S.rotation.set(.2,.6,-.35); GL.dl.intensity=1.05; c.position.set(0,3,0); c.lookAt(0,-6,-60);}`},
 tower:{id:'earth',at:[150],pre:`{const r=run,i=r.pads.findIndex(p=>p.kind==='catch'),P=r.pads[i],L=r.L; L.x=P.x-5; L.y=P.cy+50; L.vx=.8;L.vy=-6;L.th=.05;}`,each:keep(-5)},
 ridge:{id:'mbase',only:1,at:[60],each:`{const s=CL.s;s.intro=9;s.help=null;s.wantHelp=0;s.card=null;}`,cams:[[-60,5,40,-46,6,-60]]}
};
(async()=>{
  const [names,out,all]=process.argv.slice(2);
  for(const n of names==='all'?Object.keys(P):names.split(',')){
    const q=P[n], p=await open({w:800,h:800,s:1.25,ins:{t:0,b:0,l:0,r:0},gl:1.25,only:q.only&&[q.id]}); if(q.intro){ await p.e('STY.intro(true);__tick(1);0'); await p.waitForTimeout(3000); await p.e("while(STY.key.i<1){STY.key.t=1;STY.act('talenext');}__tick(1);0"); } else await p.start(q.id); await p.waitForTimeout(q.wait||6000); if(q.pre) await p.e(q.pre+';0');
    await p.addStyleTag({content:'body *:not(#gl){visibility:hidden!important}'});
    let f=0; for(const [i,a] of q.at.entries()){ await p.evaluate(([n,e])=>{ __fast(n-1,1/60*1000,()=>{ __e(e+';0'); }); __e(e+';0'); __tick(1); },[a-f,q.each||'0']); f=a; const cam=q.cams?(([x,h,z,a,b,d])=>`{const y=__c('rockTop(${x},${z})'); c.position.set(${x},y+${h},${z}); c.lookAt(${a},y+${b},${d});}`)(q.cams[i]):q.cam; if(cam) await p.evaluate(c=>__e(`{const c=GL.camera; ${c}; c.updateMatrixWorld(true); updateSky(); draw3();}0`),cam);
      await p.waitForTimeout(150); await p.screenshot({timeout:90000,path:`${out}/${n}${i?'-'+i:''}.png`}); if(!all) break; } console.log(n); await p.done(); }
})();
