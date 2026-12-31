{
const $=i=>document.getElementById(i), T=self.THREE, fail=m=>{$('wait').textContent=m};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R; try{R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch(e){fail('This browser could not start 3D graphics. Try another browser or device.')}
if(R){
/* Units are feet. x = east of grid A, y = up from the gym floor, z = south of grid 1. */
T.ColorManagement.legacyMode=false;
R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const stage=$('stage'),scene=new T.Scene();scene.background=new T.Color('#dfeaf3');scene.fog=new T.Fog('#dfeaf3',420,900);
stage.prepend(R.domElement);R.domElement.setAttribute('aria-label','3D massing model');

/* ---------- materials: one per mode ---------- */
const lam=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
function block(){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
 g.fillStyle='#a8977f';g.fillRect(0,0,512,512);
 for(let y=0;y<16;y++)for(let x=-1;x<8;x++){g.fillStyle=r()<.3?`hsl(26 20% ${47+r()*5}%)`:`hsl(37 33% ${66+r()*6}%)`;g.fillRect(x*64+(y%2?32:0)+1,y*32+1,62,30)}
 return c}
function lap(){const c=document.createElement('canvas');c.width=8;c.height=64;const g=c.getContext('2d');g.fillStyle='#7a6455';g.fillRect(0,0,8,64);g.fillStyle='#57463b';g.fillRect(0,0,8,7);return c}
const tx=(cv,w,h)=>{const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/w,1/h);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
const real={cmu:lam('#fff',{map:tx(block(),10.667,10.667)}),lap:lam('#fff',{map:tx(lap(),4,.5)}),conc:lam('#b9b8b2'),glass:new T.MeshPhongMaterial({color:'#33464f',specular:'#9fb4bd',shininess:60}),
 bar:lam('#c9cccc'),trim:lam('#c2b4a7'),mem:lam('#dcdcd8'),wood:lam('#a5713f'),door:lam('#c2b4a7'),scr:lam('#7a6455'),unit:lam('#c4c7c7'),pv:lam('#c3c6c8')};
const paper=lam('#f7f7f4'),white=Object.fromEntries(Object.keys(real).map(k=>[k,paper]));white.glass=lam('#a9afb0');white.pv=lam('#e6e6e2');
const VC={gym:'#a9aaa5',wing:'#c96f4a',screen:'#3b3d3e',canopy:'#6f8792',roof:'#6f8792'};
const vm=Object.fromEntries(Object.entries(VC).map(([k,c])=>[k,lam(c)])),vg=lam('#dfe3e3');
const line=new T.LineBasicMaterial({color:'#1b1b1a'}),faint=new T.LineBasicMaterial({color:'#1b1b1a',transparent:true,opacity:.38});
const det=new T.Group(),sol=new T.Group(),ctx=new T.Group(),dims=new T.Group(),lim=new T.Group();scene.add(det,sol,ctx,dims,lim);

function put(g,geo,mat,vol,edge=1){const m=new T.Mesh(geo,real[mat]||mat);m.userData={mat,vol};m.castShadow=m.receiveShadow=true;g.add(m);
 if(edge){const e=new T.LineSegments(new T.EdgesGeometry(geo,20),edge===2?line:faint);m.add(e)}return m}
function box(g,x0,x1,y0,y1,z0,z1,mat,vol,edge=1){const b=new T.BoxGeometry(x1-x0,y1-y0,z1-z0);b.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return put(g,b,mat,vol,edge)}
/* profile in (z,y) extruded along x */
function prof(g,pts,x0,x1,mat,vol,edge=1){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const b=new T.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false});
 b.applyMatrix4(new T.Matrix4().set(0,0,-1,x1, 0,1,0,0, 1,0,0,0, 0,0,0,1));return put(g,b,mat,vol,edge)}

/* ---------- wing roof ---------- */
const slope=(24.833-23.08)/(119.9-73.4),top=z=>24.833-(119.9-z)*slope,under=z=>top(z)-1.35,G=-4.5,TH=.6;

/* ---------- facades: a = position along the wall, h = height ----------
   Each wall is a strip [a0,a1,material,holes]; a hole is [a0,a1,sill,head,columns,[row heights]] */
function wall(face,at,vol,topf,strips){
 const M=new T.Matrix4(),out={W:-1,E:1,N:-1,S:1}[face],ns=face==='N'||face==='S';
 const place=(b,o)=>{ // local (a,h,depth 0..t) -> world, outer face at `at`+o outward
  if(ns)M.set(1,0,0,0, 0,1,0,0, 0,0,out,at+o*out, 0,0,0,1);else M.set(0,0,out,at+o*out, 0,1,0,0, 1,0,0,0, 0,0,0,1);
  b.applyMatrix4(M);if(M.determinant()<0){const i=b.index;if(i){for(let k=0;k<i.count;k+=3){const t=i.getX(k);i.setX(k,i.getX(k+2));i.setX(k+2,t)}}
   else for(const n of Object.keys(b.attributes)){const t=b.attributes[n],s=t.itemSize,A=t.array;for(let k=0;k<A.length;k+=3*s)for(let j=0;j<s;j++){const q=A[k+j];A[k+j]=A[k+2*s+j];A[k+2*s+j]=q}}}
  return b};
 const bar=(a0,a1,h0,h1,mat='bar',d=.18,o=-TH+.02)=>{const b=new T.BoxGeometry(a1-a0,h1-h0,d);b.translate((a0+a1)/2,(h0+h1)/2,d/2);put(det,place(b,o),mat,mat==='bar'?'glass':vol,mat==='bar'?0:1)};
 const slab=(a0,a1,b0,mat,holes,t0,t1)=>{const s=new T.Shape([[a0,b0],[a1,b0],[a1,t1],[a0,t0]].map(p=>new T.Vector2(...p)));
  for(const h of holes)s.holes.push(new T.Path([[h[0],h[2]],[h[0],h[3]],[h[1],h[3]],[h[1],h[2]]].map(p=>new T.Vector2(...p))));
  put(det,place(new T.ExtrudeGeometry(s,{depth:TH,bevelEnabled:false}),-TH),mat,vol)};
 for(const [a0,a1,mat,holes=[],base=1] of strips){
  const b0=mat==='lap'&&base?2.5:G;
  if(b0>0){const low=holes.filter(h=>h[2]<2.4);if(!low.length)slab(a0,a1,G,'conc',[],2.5,2.5);
   else{let p=a0;for(const h of low){if(h[0]>p+.05)slab(p,h[0],G,'conc',[],2.5,2.5);p=h[1]}if(p<a1-.05)slab(p,a1,G,'conc',[],2.5,2.5)}}
  slab(a0,a1,b0,mat,holes.map(h=>[h[0]+.02,h[1]-.02,Math.max(h[2],b0+.01),h[3]]),topf(a0),topf(a1));
  for(const [p,q,s,e,n=1,rows=[]] of holes){const f=.22;
   for(let i=0;i<=n;i++){const x=p+f/2+(q-p-f)*i/n;bar(x-f/2,x+f/2,s,e)}
   for(const y of [s+f/2,...rows,e-f/2])bar(p,q,y-f/2,y+f/2)}
 }
 return {bar}
}
const gt=()=>30,wt=z=>under(z)+.2;
/* clerestory windows, sheet A3.1: 7'-9", five at 7'-6", 7'-9", with 6" posts */
const cl=[];{let a=10.67;for(const w of [7.75,7.5,7.5,7.5,7.5,7.5,7.75]){cl.push([a,a+w,14.17,23,2,[18.9]]);a+=w+.5}}
const gw=wall('W',2,'gym',gt,[[0,10.67,'cmu'],[10.67,66.67,'lap',[...cl,[10.67,18.42,2.5,9.3,2,[7]],[18.92,26.42,7,9.3,2],[50.92,58.42,7,9.3,2],[58.92,66.67,2.5,9.3,2,[7]]]],[66.67,77.33,'cmu']]);
const ge=wall('E',103.33,'gym',gt,[[0,10.67,'cmu'],[10.67,66.67,'lap',cl],[66.67,77.33,'cmu']]);
ge.bar(2.3,9,G,7.3,'door',.12,0);
const bay=[[6.6,14.3],[27,35],[47.6,55.6],[68.3,76.3],[89,97]],ns=[];{let p=2;for(const [a,b] of bay){ns.push([p,a,'cmu'],[a,b,'lap',[[a,b,18.83,23,2]]]);p=b}ns.push([p,103.33,'cmu'])}
wall('N',0,'gym',gt,ns);
wall('S',77.33,'gym',gt,[[2,103.33,'lap',[],0]]);
const ww=wall('W',0,'wing',wt,[[76.33,86,'cmu'],[86,94,'lap',[[86,94,2.5,19,2,[7,9.25,14.2]]]],[94,98,'cmu'],[98,114,'lap',[[98,101.4,-1.5,19,1,[5.5,7,9.25,14.2]],[101.4,114,2.5,19,3,[7,9.25,14.2]]]],[114,116,'cmu']]);
ww.bar(78.6,82,G,5.4,'door',.12,0);
wall('N',76.33,'wing',()=>22,[[0,2.6,'cmu']]);
const r4=[7,9.25,14.2];
const ws=wall('S',116,'wing',()=>wt(116),[[0,2.1,'cmu'],[2.1,18,'lap',[[2.1,18,2.5,19,4,r4]]],[18,23.4,'cmu'],[23.4,27.3,'lap',[[23.4,27.3,2.5,19,1,r4]]],[27.3,31.5,'cmu'],[31.5,43.33,'lap',[[31.5,43.2,2.5,19,3,r4]]],[60,85.4,'cmu'],[85.4,93.3,'lap',[[85.4,93.3,2.5,19,2,r4]]],[93.3,103.33,'cmu']]);
ws.bar(73.9,80.5,G,7.2,'door',.12,0);
const en=wall('S',111.5,'wing',()=>wt(111.5),[[43.33,60,'lap',[[43.4,59.9,0,19,4,[7.9,9.25,14.2]]]]]);
for(const x of [44.2,47.2,50.2,53.2,56,58.8])en.bar(x-.12,x+.12,0,7.9);
wall('E',43.33,'wing',wt,[[111.5,115.98,'lap',[[112,115.4,2.5,19,1,r4]]]]);
wall('W',60,'wing',wt,[[111.5,115.98,'cmu']]);
const we=wall('E',103.33,'wing',wt,[[77.33,88,'cmu'],[88,95.9,'lap',[[88,95.9,14.83,19,2]]],[95.9,98.6,'cmu'],[98.6,114.7,'lap',[[98.6,114.7,14.83,19,4]]],[114.7,116,'cmu']]);
we.bar(106,109.3,G,8.1,'door',.12,0);
/* glazing cores just behind the walls */
box(det,2.55,102.78,G,28.2,.55,76.8,'glass','core',0);
const wp=(z1)=>[[76.9,G],[z1,G],[z1,under(z1)],[76.9,under(76.9)]];
prof(det,wp(115.45),.55,42.78,'glass','core',0);prof(det,wp(110.95),42.78,60.55,'glass','core',0);prof(det,wp(115.45),60.55,102.78,'glass','core',0);
box(det,2.6,102.73,28.2,28.45,.6,76.73,'mem','gym',0);
/* copings */
for(const b of [[1.85,103.48,-.15,.75],[1.85,103.48,76.58,77.48],[1.85,2.75,.75,76.58],[102.58,103.48,.75,76.58]])box(det,b[0],b[1],30,30.12,b[2],b[3],'trim','gym',0);
/* solar zone from A2.5 */
box(det,8.9,99.7,28.5,28.7,11.6,65.7,'pv','gym');

/* ---------- roof, beams, screen, canopy: shared by both groups ---------- */
for(const g of [det,sol]){const e=g===sol?2:1;
 const slabp=(a,b)=>[[a,under(a)],[b,under(b)],[b,top(b)],[a,top(a)]];
 prof(g,slabp(77.34,119.9),-2,105.33,'trim','roof',e);prof(g,slabp(73.4,77.34),-2,1.95,'trim','roof',e);prof(g,slabp(73.4,77.34),103.38,105.33,'trim','roof',e);
 if(g===det)prof(g,[[77.4,top(77.4)],[119.6,top(119.6)],[119.6,top(119.6)+.06],[77.4,top(77.4)+.06]],-1.7,105,'mem','roof',0);
 for(const x of [1,20.67,41.33,62,82.67,102.4])box(g,x-.4,x+.4,under(119)-1.35,under(117),115.5,118.9,'wood','roof',0);
 const t=.35;
 if(g===sol)box(g,41.33,62,22,29.5,77.34,96.67,'scr','screen',2);
 else{box(g,41.33,41.33+t,22,29.5,77.34,96.67,'scr','screen');box(g,62-t,62,22,29.5,77.34,96.67,'scr','screen');box(g,41.33,62,22,29.5,96.67-t,96.67,'scr','screen');
  for(const u of [[43,45.6,84,92.4],[57.9,60.6,84.4,93],[49.8,54.5,93.2,95.6]])box(g,u[0],u[1],23.8,28,u[2],u[3],'unit','screen')}
 box(g,79,81,top(92),top(92)+3,91.6,93.6,'unit','screen');box(g,22.7,25.5,top(84),top(84)+1.6,82.2,86.8,'unit','roof');
 box(g,-8,2,10.55,10.8,10.67,66.67,'trim','canopy',e);
 box(g,-8,-7.75,10.17,11.17,10.67,66.67,'trim','canopy',e);
 for(let i=0;i<8;i++){const z=10.8+i*7.96;box(g,-7.8,2,10.17,10.6,z-.12,z+.12,'trim','canopy',0);
  const a=new T.Vector3(-7.5,11,z),b=new T.Vector3(1.95,18,z),c=new T.CylinderGeometry(.08,.08,a.distanceTo(b),6),m=put(g,c,'trim','canopy',0);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())}
}
/* plain solids */
box(sol,2,103.33,G,30,0,77.33,'x','gym',2);
{const p=(z0,z1)=>[[z0,G],[z1,G],[z1,under(z1)],[z0,under(z0)]];
 const s=new T.Shape([[0,76.33],[0,116],[43.33,116],[43.33,111.5],[60,111.5],[60,116],[103.33,116],[103.33,77.34],[2,77.34],[2,76.33]].map(q=>new T.Vector2(q[0],-q[1])));
 const b=new T.ExtrudeGeometry(s,{depth:40,bevelEnabled:false});b.rotateX(-Math.PI/2);const P=b.attributes.position;
 for(let i=0;i<P.count;i++)P.setY(i,P.getY(i)>20?under(P.getZ(i)):G);b.computeVertexNormals();put(sol,b,'x','wing',2)}

/* ---------- ground ---------- */
const earth=[];const cl01=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
const grade=(x,z)=>{const u=cl01(x,-14,118),v=cl01(z,-14,130);return (-2.95*(1-u)+.1*u)*(1-v)+(-1.35*(1-u)+1.35*u)*v};
const X0=-66,X1=626,Z0=-180,Z1=420,gg=new T.PlaneGeometry(X1-X0,Z1-Z0,173,150);gg.rotateX(-Math.PI/2);gg.translate((X0+X1)/2,0,(Z0+Z1)/2);
{const P=gg.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,grade(P.getX(i),P.getZ(i)))}gg.computeVertexNormals();
const gm=lam('#fbfbf9'),ground=new T.Mesh(gg,gm);ground.receiveShadow=true;scene.add(ground);
const far=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.MeshBasicMaterial({color:'#b9c79a'}));far.rotation.x=-Math.PI/2;far.position.y=-4;scene.add(far);

/* earth below grade, seen only in the straight-on elevations */
for(const [ax,at] of [['z',-1.3],['z',117.2],['x',-1.3],['x',104.6]]){const p=[],f=(a,h)=>ax==='z'?[a,h??grade(a,at)-.03,at]:[at,h??grade(at,a)-.03,a];
 for(let a=-220;a<340;a+=4)p.push(...f(a),...f(a,-90),...f(a+4),...f(a+4),...f(a,-90),...f(a+4,-90));
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#d8d8d4',side:T.DoubleSide,fog:false}));scene.add(m);earth.push(m)}

/* ---------- context ---------- */
const cm=lam('#ddd6c8');
const cb=(x0,x1,z0,z1,h)=>{const b=box(ctx,x0,x1,-2,grade(x0,z0)+h,z0,z1,cm,'ctx');return b};
box(ctx,16.5,69,14.0-1.5,14,209,231,cm,'ctx');for(const x of [18,42,67])for(const z of [211,229])box(ctx,x-.5,x+.5,-2,12.6,z-.5,z+.5,cm,'ctx',0);
box(ctx,73.5,114,-2,13,211,231,cm,'ctx');
const tm=lam('#7f9a55'),tk=lam('#7a6552');
for(const [x,z,h,r] of [[149.5,133,30,12.5],[207,120,30,12.5],[64,-6.5,20,6.5],[217,-6.5,20,6.5],[-3,-40,18,6]]){const y=grade(x,z);
 const a=new T.Mesh(new T.CylinderGeometry(.35,.5,h*.5,8),tk);a.position.set(x,y+h*.25,z);const c=new T.Mesh(new T.IcosahedronGeometry(1,3),tm);c.scale.set(r,h*.36,r);c.position.set(x,y+h*.64,z);a.castShadow=c.castShadow=true;ctx.add(a,c)}
const pm=lam('#3d4a5c');
for(const [x,z,h=5.6] of [[49,121],[51.6,122.4,4.2],[30,122],[-10,50],[-11.5,52.4,4],[-12,104],[80,-7],[24,-8],[26.5,-7.6,4.4],[66,140],[125,60],[-11,-22]]){const y=grade(x,z);
 const b=new T.Mesh(new T.CylinderGeometry(.5*h/5.6,.36*h/5.6,h*.82,8),pm);b.position.set(x,y+h*.41,z);const c=new T.Mesh(new T.SphereGeometry(.4*Math.sqrt(h/5.6),10,8),pm);c.position.set(x,y+h*.92,z);b.castShadow=c.castShadow=true;ctx.add(b,c)}

/* ---------- height limit: 31'-0" above floor, 30 ft above average grade ---------- */
{const g=new T.PlaneGeometry(103.33+16,132);g.rotateX(-Math.PI/2);g.translate(51.66,31,58);
 lim.add(new T.Mesh(g,new T.MeshBasicMaterial({color:'#ffe600',transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false})),...[[-8,111.33,-8.4,-7.6],[-8,111.33,123.6,124.4],[-8.4,-7.6,-8,124],[110.93,111.73,-8,124]].map(q=>{const b=new T.BoxGeometry(q[1]-q[0],.7,q[3]-q[2]);b.translate((q[0]+q[1])/2,31.35,(q[2]+q[3])/2);const m=new T.Mesh(b,new T.MeshBasicMaterial({color:'#ffe600'}));m.add(new T.LineSegments(new T.EdgesGeometry(b),new T.LineBasicMaterial({color:'#6b6000'})));return m}))}

/* ---------- dimensions ---------- */
const labels=[];
function label(t,x,y,z){const c=document.createElement('canvas');c.width=256;c.height=72;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,72);g.strokeRect(1,1,254,70);g.fillStyle='#111';g.font='600 44px "Hanken Grotesk",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,38);
 const x2=new T.CanvasTexture(c);x2.encoding=T.sRGBEncoding;const s=new T.Sprite(new T.SpriteMaterial({map:x2,fog:false,sizeAttenuation:true}));s.position.set(x,y,z);s.renderOrder=9;dims.add(s);labels.push(s)}
const lm=new T.LineBasicMaterial({color:'#111',depthWrite:false}),ln=(...p)=>{const l=new T.LineSegments(new T.BufferGeometry().setFromPoints(p.map(q=>new T.Vector3(...q))),lm);l.renderOrder=8;dims.add(l)};
const dz=134,dx=-15;
ln([0,1,dz],[103.33,1,dz],[0,1,dz-3],[0,1,dz+3],[103.33,1,dz-3],[103.33,1,dz+3]);label(`103'-4"`,51.7,1,dz);
ln([dx,0,0],[dx,0,116],[dx-3,0,0],[dx+3,0,0],[dx-3,0,116],[dx+3,0,116],[dx-2,0,77.33],[dx+2,0,77.33]);label(`116'-0"`,dx,0,58);
ln([-6,0,-6],[-6,30,-6],[-8,0,-6],[-4,0,-6],[-8,30,-6],[1.9,30,-.1]);label(`30'-0"`,-6,15,-6);
ln([111,0,121],[111,24.83,121],[109,0,121],[113,0,121],[105.4,24.83,119.9],[113,24.83,121]);label(`24'-10"`,111,12.4,121);

/* ---------- light and sun ---------- */
scene.add(new T.HemisphereLight('#ffffff','#d9d6cf',.78));
const sun=new T.DirectionalLight('#fffaf0',.8);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.25;
Object.assign(sun.shadow.camera,{left:-190,right:190,top:190,bottom:-190,near:10,far:900});sun.target.position.set(60,0,60);scene.add(sun,sun.target);
/* day of year, declination, equation of time (min), UTC offset */
const DAYS=[['Spring',.2,-7.3,-7],['Summer',23.44,-1.8,-7],['Winter',-23.44,2,-8]];
let day=0,hour=15;
function setSun(){const [,dec,eot,off]=DAYS[day],r=Math.PI/180,la=47.813*r,d=dec*r;
 const solar=hour+(eot+4*(-122.376-off*15))/60,H=(solar-12)*15*r;
 const alt=Math.asin(Math.sin(la)*Math.sin(d)+Math.cos(la)*Math.cos(d)*Math.cos(H));
 const e=-Math.cos(d)*Math.sin(H),n=Math.cos(la)*Math.sin(d)-Math.sin(la)*Math.cos(d)*Math.cos(H),u=Math.sin(alt);
 const t=1.21*r,E=e*Math.cos(t)-n*Math.sin(t),N=n*Math.cos(t)+e*Math.sin(t); /* sheet north to building north */
 const up=u>.02;sun.intensity=up?.8*Math.min(1,.35+u*2.2):0;sun.position.set(60+E*420,Math.max(u,.02)*420,60-N*420);
 const m=Math.round(hour*60),h=Math.floor(m/60);$('hourv').textContent=`${(h+11)%12+1}:${String(m%60).padStart(2,'0')} ${h<12?'am':'pm'}${up?'':', sun is down'}`}

/* ---------- viewpoints ---------- */
const V=[
 ['Corner of 6th Avenue',[-62,4.5,176],[38,11,72],50],
 ['Front entry',[60,6.5,190],[52,11,108],56],
 ['Under the canopy',[-12.5,3.2,-14],[0,8.5,80],62],
 ['Gym side',[-60,3.2,-52],[30,12,44],52],
 ['From the park',[172,6,-54],[72,12,40],50],
 ['From the plaza',[134,7,206],[62,11,76],50],
 ['Above, from the southwest',[-118,122,232],[50,6,58],38],
 ['Above, from the park',[222,112,214],[52,6,60],36]].map(v=>[v[0],'',...v.slice(1)]);
const pc=new T.PerspectiveCamera(45,1,1,2500),oc=new T.OrthographicCamera(-1,1,1,-1,1,1500);let cam=pc,cur=0,half=60;
const lens=(c,v,a)=>{if(c===pc){c.fov=a<1.3?Math.min(80,2*Math.atan(Math.tan(v[4]*Math.PI/360)*1.45/a)*180/Math.PI):v[4];c.aspect=a}else{const h=Math.max(v[5],v[6]/a);half=h;c.left=-h*a;c.right=h*a;c.top=h;c.bottom=-h;c.zoom=1}c.updateProjectionMatrix()};
const aim=(c,v,a)=>{lens(c,v,a);c.up.set(0,1,0);c.position.set(...v[2]);c.lookAt(...v[3])};
const ctl=new T.OrbitControls(pc,R.domElement);Object.assign(ctl,{enableDamping:!still,dampingFactor:.12,maxPolarAngle:Math.PI/2,minDistance:20,maxDistance:620,zoomSpeed:.7});
const scale=(c,v)=>{for(const s of labels){const k=c===oc?half*.085/c.zoom:c.position.distanceTo(s.position)*Math.tan(c.fov*Math.PI/360)*.075;s.scale.set(k*3.55,k,1)}};
const flat=v=>{for(const m of earth)m.visible=!v[4]&&v[5]<60},ctxOn=()=>true&&(!!V[cur][4]||V[cur][5]>60);let dirty=1,tw=null;const asp=()=>stage.clientWidth/Math.max(1,stage.clientHeight);
function go(i,fast){const v=V[i];cur=i;$('cap').innerHTML='';const b=document.createElement('b');b.textContent=v[0];$('cap').append(b);ctx.visible=true&&(!!v[4]||v[5]>60);
 [...$('sheet').children].forEach((e,k)=>e.setAttribute('aria-current',k===i));
 const n=v[4]?pc:oc;tw=null;
 if(n===pc&&cam===pc&&!fast&&!still){const p=pc.position.clone(),q=ctl.target.clone(),f=pc.fov;lens(pc,v,asp());const f1=pc.fov;pc.fov=f;pc.updateProjectionMatrix();
  tw={t:performance.now(),p,q,f,f1,P:new T.Vector3(...v[2]),Q:new T.Vector3(...v[3])}}
 else{cam=n;ctl.object=n;ctl.target.set(...v[3]);aim(n,v,asp());ctl.update()}
 dirty=1}
function size(){R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(stage.clientWidth,stage.clientHeight,false);const v=V[cur];if(cam===pc){pc.aspect=asp()}lens(cam,v,asp());dirty=1}

/* ---------- contact sheet ---------- */
$('sheet').innerHTML=V.map((v,i)=>`<button id="v${i}"><canvas width="400" height="250"></canvas>${v[0]}</button>`).join('');
V.forEach((v,i)=>$('v'+i).onclick=()=>{go(i)});
let job=0;
function shots(){clearTimeout(job);let i=0;const c1=new T.PerspectiveCamera(45,1.6,1,2500),c2=new T.OrthographicCamera(-1,1,1,-1,1,1500);
 const next=()=>{const v=V[i],c=v[4]?c1:c2,h0=half;
  if(v[4]){c.fov=v[4];c.aspect=1.6;c.updateProjectionMatrix()}else{const h=Math.max(v[5],v[6]/1.6);half=h;Object.assign(c,{left:-h*1.6,right:h*1.6,top:h,bottom:-h});c.updateProjectionMatrix()}
  c.position.set(...v[2]);c.lookAt(...v[3]);flat(v);R.setPixelRatio(1);R.setSize(800,500,false);scale(c,v);ctx.visible=true&&(!!v[4]||v[5]>60);R.render(scene,c);half=h0;
  $('v'+i).firstChild.getContext('2d').drawImage(R.domElement,0,0,400,250);
  R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(stage.clientWidth,stage.clientHeight,false);scale(cam);ctx.visible=ctxOn();flat(V[cur]);R.render(scene,cam);
  if(++i<V.length)job=setTimeout(next,16)};
 job=setTimeout(next,120)}

/* ---------- state ---------- */
const MODES=[['real','Materials'],['mass','Massing'],['white','White'],['block','Blocks']];let mode='real';
function look(){sol.visible=mode==='block';det.visible=!sol.visible;
 for(const m of sol.children)m.material=vm[m.userData.vol]||vg;
 for(const m of det.children){const {mat,vol}=m.userData;m.material=mode==='real'?real[mat]:mode==='white'?white[mat]:mat==='glass'?real.glass:mat==='bar'||mat==='door'?vg:vm[vol]||vg}
 lim.visible=false;dims.visible=false;ctx.visible=ctxOn();
 [...$('days').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===day));
 setSun();dirty=1;shots()}
$('days').innerHTML=DAYS.map(d=>`<button>${d[0]}</button>`).join('');
[...$('days').children].forEach((b,i)=>b.onclick=()=>{day=i;look()});
$('hour').oninput=e=>{hour=+e.target.value;setSun();dirty=1};$('hour').onchange=look;
ctl.addEventListener('change',()=>dirty=1);ctl.addEventListener('start',()=>tw=null);
function tick(now){requestAnimationFrame(tick);
 if(tw){const k=Math.min(1,(now-tw.t)/900),e=k<.5?4*k*k*k:1-((-2*k+2)**3)/2;
  const c=new T.Vector3(51.66,0,58),A=tw.p.clone().sub(c),B=tw.P.clone().sub(c),ra=Math.hypot(A.x,A.z),rb=Math.hypot(B.x,B.z);let a=Math.atan2(A.z,A.x),d=Math.atan2(B.z,B.x)-a;d=Math.atan2(Math.sin(d),Math.cos(d));a+=d*e;const r=ra+(rb-ra)*e;
  pc.position.set(c.x+Math.cos(a)*r,A.y+(B.y-A.y)*e,c.z+Math.sin(a)*r);ctl.target.lerpVectors(tw.q,tw.Q,e);pc.fov=tw.f+(tw.f1-tw.f)*e;pc.updateProjectionMatrix();if(k===1)tw=null;dirty=1}
 ctl.update();if(dirty){dirty=0;scale(cam);flat(V[cur]);R.render(scene,cam)}}
const start=()=>{$('wait').remove();size();go(0,1);look();const ro=new ResizeObserver(size);ro.observe(stage);requestAnimationFrame(tick);self.ready=1};
new T.TextureLoader().load('media/ground.png',t=>{t.encoding=T.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();gm.map=t;gm.color.set('#fff');gm.needsUpdate=true;start()},undefined,start);
self.massing={shot:(i,w,h)=>{const v=V[i],c=v[4]?new T.PerspectiveCamera(v[4],w/h,1,2500):new T.OrthographicCamera(-1,1,1,-1,1,1500);if(!v[4]){const k=Math.max(v[5],v[6]*h/w);Object.assign(c,{left:-k*w/h,right:k*w/h,top:k,bottom:-k});c.updateProjectionMatrix()}c.position.set(...v[2]);c.lookAt(...v[3]);flat(v);ctx.visible=true&&(!!v[4]||v[5]>60);R.setPixelRatio(1);R.setSize(w,h,false);R.render(scene,c);const d=R.domElement.toDataURL('image/png');size();return [v[0],d]},go,set:(m)=>{mode=m;look()}};
}}
