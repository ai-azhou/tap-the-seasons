// 底座：船、圆岛、方院子。每种都要说清：轮廓有多宽、地面多高、哪里算里面、撒东西撒在哪。
const BC=CFG.base;
// 软一点的固定噪声，地形和石头用，和 r() 的顺序无关
const hash=(x,y)=>{const t=sin(x*127.1+y*311.7)*43758.5453;return t-floor(t)},
 bump=(x,y)=>{const X=floor(x),Y=floor(y),f=x-X,g=y-Y,a=f*f*(3-2*f),b=g*g*(3-2*g);return lerp(lerp(hash(X,Y),hash(X+1,Y),a),lerp(hash(X,Y+1),hash(X+1,Y+1),a),b)-.5};
// 树、楼、池子这些要平地的，底下的地形先压平
const padSize={house:2.5,tree:1.1,pond:2.1,tea:1.15,bridge:1.5,swing:.8,glb:.75,figure:.6,rabbit:.5,lamps:0};
const pads=Object.values(CFG.parts).filter(p=>p.at&&padSize[p.type]).map(p=>({x:p.at[0],z:p.at[1],r:(p.foot||padSize[p.type])*(['glb','figure'].includes(p.type)?1:(p.size??1))}));
const softSpots=Object.values(CFG.parts).filter(p=>p.at&&['tree','pond'].includes(p.type)).map(p=>({x:p.at[0],z:p.at[1],r:(p.type==='tree'?1.25:1.85)*(p.size??1)}));

const base=({
 boat(){
  const L=BC.length/16.2,W=BC.width/6.2,xmin=-8.05*L,xmax=8.12*L;
  const wide=x=>W*3.10*pow(max(.00005,sin(PI*clamp((x-xmin)/(xmax-xmin)*.917))),.64);
  const lift=x=>.20*pow(clamp((-x/L-6)/2.05),2)+.12*pow(clamp((x/L-6)/2.12),2);
  return {kind:0,xmin,xmax,L,W,wide,lift,half:(x,s)=>x<xmin||x>xmax?0:wide(x),ground:()=>0,hook:[xmin+8.05-8.57,.73,0],
   inside:(x,z,m=0)=>x>xmin+m&&x<xmax-m&&abs(z)<wide(x)-m,
   spots:{blade(){const x=r(-4.312,4.06)*L;return [x,(wide(x)-.14)*r(-1,1)]},fallen(){const x=r(-7.41,4.159)*L;return [x,(wide(x)-.12)*r(-1,1)]},drift(){const x=r(-4.129,3.827)*L;return [x,r(-1,1)*(wide(x)-.27)]}},
   rim(n){const a=[];for(let i=0;i<n;i++)for(const s of signs){const x=lerp(xmin,xmax,(i+.5)/n);a.push([x,s*wide(x)])}return a}}
 },
 island(){
  const a=BC.length/2,b=BC.width/2,R=t=>1+.045*sin(3*t+.9)+.035*sin(5*t+2.2)+.02*sin(9*t);
  const shape=(t,k=1)=>V(a*R(t)*cos(t)*k,0,b*R(t)*sin(t)*k);
  // 某点离中心占轮廓的几成
  const part=(x,z)=>{const t=atan2(z/b,x/a);return hypot(x/a,z/b)/R(t)};
  const raw=(x,z)=>{const d=part(x,z);return BC.hill*(.62*exp(-sq(d*1.75))+.16*bump(x*.6+3,z*.6)+.07*bump(x*1.7,z*1.7+5))*(1-smooth(.62,.98,d))};
  return {...outline(shape),kind:1,shape,part,raw,ground:level(raw),hook:null,
   inside:(x,z,m=0)=>part(x,z)<1-m/min(a,b),
   spots:evenly((x,z)=>part(x,z)<.93,a,b)}
 },
 yard(){
  const a=BC.length/2,b=BC.width/2;
  const shape=(t,k=1)=>{const c=cos(t),s=sin(t),q=pow(pow(abs(c)/a,14)+pow(abs(s)/b,14),-1/14);return V(c*q*k,0,s*q*k)};
  const part=(x,z)=>pow(pow(abs(x)/a,14)+pow(abs(z)/b,14),1/14);
  return {...outline(shape),kind:2,a,b,shape,part,ground:()=>0,hook:null,inside:(x,z,m=0)=>abs(x)<a-m&&abs(z)<b-m,
   spots:evenly((x,z)=>part(x,z)<.95,a,b)}
 }
})[BC.shape]();
function outline(shape){
 const n=720,pts=Array.from({length:n},(_,i)=>shape(i/n*tau)),xmin=min(...pts.map(p=>p.x)),xmax=max(...pts.map(p=>p.x)),N=256,top=new Float32Array(N),low=new Float32Array(N);
 const at=(x,s)=>{let best=0;for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];if((p.x-x)*(q.x-x)<=0&&p.x!==q.x){const z=lerp(p.z,q.z,(x-p.x)/(q.x-p.x));if(z*s>best)best=z*s}}return best};
 for(let i=0;i<N;i++){const x=lerp(xmin,xmax,(i+.5)/N);top[i]=at(x,1);low[i]=at(x,-1)}
 const half=(x,s)=>{const f=clamp((x-xmin)/(xmax-xmin)*N-.5,0,N-1),i=floor(f),A=s>0?top:low;return x<xmin||x>xmax?0:lerp(A[i],A[min(N-1,i+1)],f-i)};
 return {xmin,xmax,top,low,half,wide:x=>min(half(x,1),half(x,-1)),lift:()=>0,rim:n=>Array.from({length:n},(_,i)=>{const p=shape(i/n*tau);return [p.x,p.z]})}
}
function level(raw){return (x,z)=>{let h=raw(x,z);for(const p of pads){const w=1-smooth(p.r,p.r+1.15,hypot(x-p.x,z-p.z));if(w>0)h=lerp(h,raw(p.x,p.z),w)}return h}}
function evenly(ok,a,b){const one=()=>{let x,z;do{x=r(-a,a);z=r(-b,b)}while(!ok(x,z));return [x,z]};return {blade:one,fallen:one,drift:one}}
function edge(x,s,y=0,b=0){return V(x,base.lift(x)+y,s*(base.wide(x)+b))}

// 换季从哪儿开始：树根；没有树就从第一个能换季的零件，再没有就从正中
const rootPart=Object.values(CFG.parts).find(p=>p.type==='tree')||Object.values(CFG.parts).find(p=>p.click==='season'&&p.at);
const RO=V(rootPart?.at?.[0]??0,0,rootPart?.at?.[1]??0);
RO.y=base.ground(RO.x,RO.z);
const farthest=max(...base.rim(96).map(([x,z])=>hypot(x-RO.x,z-RO.z)),1);
uni('seed0',new T.Vector4(RO.x,RO.y,RO.z,base.kind===0&&abs(farthest-10.75)<.3?.137:min(.42,1.473/farthest)));

// 池子占的地方，撒草撒叶要避开
const ponds=Object.entries(CFG.parts).filter(([,p])=>p.type==='pond').map(([id,p])=>{
 const c=cos((p.yaw||0)*PI/180),s=sin((p.yaw||0)*PI/180),k=p.size??1;
 return {id,x:p.at[0],z:p.at[1],local:(x,z)=>{const X=(x-p.at[0])/k,Z=(z-p.at[1])/k;return [X*c-Z*s+.86,X*s+Z*c+.02]}}
});
const inPond=(x,z,cx,rx,rz,t)=>ponds.some(p=>{const [X,Z]=p.local(x,z);return sq((X-cx)/rx)+sq(Z/rz)<t});
const nearPond=(x,z)=>ponds.some(p=>{const [X,Z]=p.local(x,z);return abs(X-.88)<1.35&&abs(Z)<1.97});
const bankOf=(x,z)=>ponds.reduce((m,p)=>{const [X,Z]=p.local(x,z);return min(m,sq((X-.89)/1.16)+sq(Z/2.254))},99);
// 大件底下不长草。默认船上这些地方本来就看不见，所以只影响换过摆放的场景
const solid=Object.values(CFG.parts).filter(p=>p.at&&['house','glb','tea','figure'].includes(p.type)).map(p=>({x:p.at[0],z:p.at[1],r:({house:1.55,tea:.5,glb:.42,figure:.25})[p.type]*(p.foot?p.foot/.9:p.size??1)}));
const covered=(x,z,m=0)=>solid.some(p=>hypot(x-p.x,z-p.z)<p.r+m);

function stone(p,W,H,D,col=0x968274){
 let v0=r(0,6),idx=8+floor(r(0,8));
 mapping(cell(8,idx,4,4,(u,w)=>[.5+.316*cos(u*tau)*sin(w*PI),.5+.288*sin(u*tau)*sin(w*PI)]),
 ()=>ball(p,W,H,D,shade(0xdfd6d2,r(.711,1.18)),5,10,7,E(r(-.2,.2),v0,r(-.115,.115))))
}
function sprig(p,R,col,k=9){
 p=v(p);
 let N=round(9+R*6);
 for(let i=0;i<N;i++){
  let a=r(0,tau),h=R*r(.44,1.3),rad=r(.19,.92)*R,b=shade(col,r(.68,1.24)),K=k===9&&ponds.length&&nearPond(p.x+cos(a)*rad*.6,p.z+sin(a)*rad*.6)?9.25:k;
  grid(2,3,(u,w)=>add(p,ring(a+.49*(u-.5)*sin(PI*w),rad*(.07+w),h*(w-.32*w*w)+.12*h*sin(PI*w)*(u-.5))),b,K)
 }
}
// 山石：棱角是噪声推出来的，顶上长苔（材质 54）
function rock(p,W,H,D,col=0xdfd6d2,moss=true){
 const a=r(0,tau),o=r(0,90),idx=8+floor(r(0,8)),c=shade(col,r(.62,1.02));
 mapping(cell(8,idx,4,4,(u,w)=>[.5+.3*cos(u*tau)*sin(w*PI),.5+.28*sin(u*tau)*sin(w*PI)]),()=>grid(18,12,(u,w)=>{
  const t=(w-.5)*PI*.998,q=V(cos(u*tau)*cos(t),sin(t),sin(u*tau)*cos(t));
  // 切掉几刀，出平面
  let k=1;for(let i=0;i<9;i++){const n=V(hash(i,o)-.5,(hash(i+3,o+1)-.5)*1.1,hash(i+7,o+2)-.5).normalize(),d=.66+.24*hash(i,o+4),e=q.dot(n);if(e>d)k=min(k,d/e)}
  const s=k*(1+.10*bump(q.x*3+o,q.z*3+q.y*2)+.05*bump(q.x*8+o,q.z*8+q.y*7));
  return V(q.x*W*s,q.y*H*s,q.z*D*s).applyAxisAngle(up,a).add(v(p))
 },c,moss?54:5))
}
const tints=[0x86705c,0x685240,0x967457];

// —— 船 ——
function buildBoat(){
 const {xmin,xmax,wide,lift,L}=base,dx=xmin+8.05,q=p=>add(p,[dx,0,0]);
 start('hull');
 let shell=[[1,0,1],[1.02,-.075,1],[1.01,-.115,.99],[1.02,-.147,.98],[.98,-.185,.963],[.938,-.365,.96],[.926,-.394,.956],[.886,-.545,.932],[.863,-.565,.927],[.762,-.765,.896],[.67,-.81,.84]];
 const rows=KIT.meta.hull?.rows||6;
 for(let s of signs){
  for(let j=1;j<shell.length;j++){
   let color=[0,ebony,0xce8744,dark,0xc38d51,0x8c4e2a,dark,0x945331,dark,0xa55d38,0x563423][j];
   mapping((u,w)=>[w,(j%rows+.055+u*.891)/rows,-5],()=>grid(5,84,(u,w)=>{let x=lerp(xmin,xmax,w),[f,h,t]=shell[j-1],[F,H,S]=shell[j];return [x*lerp(t,S,u),lerp(h,H,u)+lift(x),s*wide(x)*lerp(f,F,u)]},j===2?color:shade(0xffefe2,j%2?.977:.783),j===2?16:32))
  }
  const step=.881;
  if(BC.rail!=='none')for(let x=-5.99*L;x<xmax-.01;x+=step)if(BC.rail==='all'||s<0)rails(edge(x,s,.012,-.03),edge(min(x+step,xmax),s,.012,-.03),.34,0xbe884f);
  tube(Array.from({length:50},(_,i)=>edge(lerp(xmin,xmax,i/49),s)),.034,0xb98252,1,84);
 }
 for(let i=1;i<shell.length;i++){
  let line=([f,h,t],s)=>[xmax*t,h+lift(xmax),s*f*wide(xmax)];
  quad(line(shell[i-1],1),line(shell[i-1],-1),line(shell[i],-1),line(shell[i],1),0x824328,1)
 }
 if(BC.rail!=='none')for(let j=0;j<3;j++)rails(edge(xmax,j*2/3-1),edge(xmax,(j+1)*2/3-1));
 seed=1759245594;
 const boards=KIT.meta.deck?.rows||12;
 for(let i=0;i<76;i++){
  let lo=lerp(xmin,xmax,i/76),hi=lerp(xmin,xmax,(i+1)/76);r();
  let dy=i%boards;
  mapping((u,w)=>[w,(dy+.009+.982*u)/boards,-2],()=>grid(6,14,(u,w)=>edge(lerp(lo,hi,u),w*2-1,-.014+min(.013,min(u,1-u)*.1)),shade(0xede2d8,r(.875,1.064)),31))
 }
 const scroll=[[-7.18,.04,0],[-7.56,.092,0],[-7.97,.24,0],[-8.21,.5,0],[-8.4,.86,0],[-8.57,.868,0],[-8.64,.745,0],[-8.56,.65,0],[-8.49,.713,0]].map(q);
 tube(scroll,t=>.128-.081*t,dark,1,42,10);
 for(let side of signs){
  let a=side*.078;
  quad(q([-7.36,.01,a]),q([-8.14,.185,a]),q([-8.26,.54,a]),q([-7.5,.18,a]),dark,1);
  tube([[-7.44,.091,a*1.16],[-7.91,.216,a*1.35],[-8.17,.322,a*1.38],[-8.35,.724,a*1.28],[-8.52,.915,a]].map(q),.014,gold,16,24,5);
  for(let j=0;j<4;j++){
   let path=[];for(let i=0;i<14;i++){let t=1-i/14;path.push(add(q([-7.53-j*.164,.134+j*.058,a*1.7]),[.116*cos(8*t)*t,.067*sin(8*t)*t,0]))}
   tube(path,.011,gold,16,15,5)
  }
 }
 end();
 start('garden');seed=182371;
 grid(176,83,(u,w)=>{let x=lerp(-4.36,7.58,u)*L,z=wide(x)*(2*w-1);
  let h=(.023+.009*sin(x*8+z*7)+.003*cos(x*32+z*14)+r(-.008,.012))*clamp((bankOf(x,z)-.852)*5.);
  return edge(x,w*2-1,h+.004,-.089)},0x717438,3);
 scatter();
 // 船头甲板的积雪，堆在高起来的地方
 grid(78,74,(u,w)=>{
  let x=lerp(-7.954,-4.225,u)*L,s=2*w-1,z=s*(wide(x)-.028),X=x/L;
  let sheltered=.13*sin(7*X+z*2)+.063*sin(13*z-5*X);
  let front=clamp((-.6-X-6.12)*.88);
  let drift=clamp((abs(s)-.61+sheltered+.37*front)*3.2);
  let h=drift*(.066+.031*sin(4.2*X-4*z)+.021*sin(12*X+1.3*z))-.021+.005*cos(33*z-17*X);
  return V(x,lift(x)+h,z)
 },0xe6edf5,47);
 end()
}
// 满地的小东西：草尖、落花落叶、积雪。三种底座同一套
function scatter(){
 const H=(x,z)=>base.ground(x,z),boatKind=base.kind===0,many=boatKind?1:clamp((base.xmax-base.xmin)*(BC.width)/74,.5,1.6),rich=CFG.finish.quality==='low'?.4:1;
 seed=3150643797;
 for(let j=0;j<48;j++){
  if(boatKind){
   let x=r(-4.21,6.787)*base.L,z=pick(signs)*(base.wide(x)-r(.174,.438));
   sprig([x,.017,z],r(.059,.316),0x648235)
  }else{
   const t=r(0,tau),k=1-r(.05,.12),p=base.shape(t,k),R=r(.059,.316);if(base.kind===1||!paved(p.x,p.z))sprig([p.x,H(p.x,p.z)+.017,p.z],R,0x648235)
  }
 }
 seed=2334988213;
 for(let i=0;i<3500*many*rich;i++){
  let [x,z]=base.spots.blade(),y=H(x,z);
  if(inPond(x,z,.82,1.39,2.26,1.16))continue;
  let h=r(.018,.058),c=shade(0x83883e,r(.72,1.23));
  if(base.kind===2&&paved(x,z)||covered(x,z))continue;
  quad([x-.009,y+.021,z],[x+.012,y+.021,z],[x+.017,y+h,z+.01],[x+.016,y+h,z+.014],c,20)
 }
 seed=435863459;
 for(let j=0;j<270;j++){
  let [x,z]=base.spots.fallen(),a=r(0,tau),R=r(.187,.312),h=boatKind?base.lift(x)+(x<-4.36*base.L?.007:.051):H(x,z)+(paved(x,z)?.075:.051),p=V(x,h,z);
  if(inPond(x,z,.85,1.32,2.36,1.)||avoidFallen(x,z))continue;
  mapping(cell(5,j<40?j%8:8+j%8,4),()=>grid(3,3,(u,w)=>add(p,ring(a,(u-.5)*R,.064*R*sq(u*2-1))).add(ring(a+PI/2,(w-.5)*R)),0xfff7e9,38,0,p))
 }
 seed=2716550363;
 for(let i=0;i<176*many;i++){
  let [x,z]=base.spots.drift(),p=V(x,H(x,z)+.031,z);
  if(inPond(x,z,.86,1.232,2.29,1.03))continue;
  let rad=r(.105,.372),H2=r(.019,.067),c=r(0,tau);if(covered(x,z,.1))continue;
  ball(p,rad,H2,.72*rad,0xdfe6f2,39,10,6,E(0,c,0))
 }
}
const bunnies=Object.values(CFG.parts).filter(p=>['rabbit','figure','glb','tea'].includes(p.type)&&p.at);
const avoidFallen=(x,z)=>bunnies.some(p=>p.type==='rabbit'&&hypot(x-p.at[0],z-p.at[1])<.419)||(base.kind!==0&&covered(x,z));
// 石板铺在哪：离树和池子远的地方。噪声让边缘参差
let paveMask=()=>false;
const paved=(x,z)=>paveMask(x,z);

// —— 圆岛 ——
function buildIsland(){
 const {shape,ground}=base,a=BC.length/2;
 start('ground');seed=182371;
 // 苔地往边上垂下去，压在石头上
 grid(220,64,(u,w)=>{
  const k=pow(w,.72)*1.005,p=shape(u*tau,k*.985),b=clamp((bankOf(p.x,p.z)-.852)*5.),over=smooth(.955,1.005,k);
  const h=(.023+.009*sin(p.x*8+p.z*7)+.003*cos(p.x*32+p.z*14)+r(-.008,.012)+.05*bump(p.x*2.1,p.z*2.1)*(1-over))*b;
  p.y=ground(p.x,p.z)+h+.004-over*(.17+.1*bump(p.x*1.5,p.z*1.5+9));return p
 },0x717438,3);
 scatter();
 end();
 start('rocks');seed=90211;
 const per=base.rim(400).reduce((s,p,i,A)=>{const q=A[(i+1)%A.length];return s+hypot(p[0]-q[0],p[1]-q[1])},0);
 // 苔地底下的土坡：石头缝里看进去是土，不是水
 mapping(cell(8,11,4,4,(u,w)=>[.3+.4*abs(2*(u*9%1)-1),.3+.4*w]),()=>grid(200,8,(u,w)=>{const p=shape(u*tau,lerp(.975,1.0,w)+.018*bump(u*60,w*4));p.y=lerp(ground(p.x,p.z)-.1,-.82,w);return p},0x7a6654,54));
 // 几圈石头：大块隔一段冒一个，中间用小的填，不排成一串珠子
 for(const [k,y,W,H,gap] of [[.955,-.46,.46,.42,.6],[1.0,-.68,.36,.26,.46],[.98,-.2,.25,.19,.42],[1.02,-.76,.2,.14,.34]]){
  const n=round(per/gap);
  for(let i=0;i<n;i++){
   const t=(i+r(-.4,.4))/n*tau,big=.62+1.5*pow(max(0,bump(cos(t)*2.6+k*9,sin(t)*2.6)+.5),2.4),p=shape(t,k*r(.975,1.02)),s=big*r(.72,1.2);
   rock([p.x,y+r(-.09,.09)+(big-1)*.1,p.z],W*s*r(.8,1.3),H*s*r(.8,1.3),W*s*r(.75,1.1))
  }
 }
 // 水里散着几块，岸边长一点草
 for(let i=0;i<22;i++){const t=r(0,tau),p=shape(t,r(1.02,1.075));rock([p.x,-.74+r(-.03,.03),p.z],r(.08,.2),r(.06,.12),r(.08,.18))}
 for(let i=0;i<90;i++){const t=r(0,tau),p=shape(t,r(.955,1.0));sprig([p.x,ground(p.x,p.z)-.05,p.z],r(.1,.34),0x56793a)}
 for(let i=0;i<9;i++){
  const t=i*.7+r(0,.35)+(i>4?1.4:0),c=shape(t,1.035);
  for(let j=0;j<9;j++){const b=[c.x+r(-.19,.19),-.74,c.z+r(-.19,.19)],h=r(.38,.95),q=add(b,[r(-.12,.12),h,r(-.12,.12)]);rod(b,q,.013,shade(0x7d8c46,r(.75,1.25)),9,5,.005);if(j%4===0)cyl(add(b,mul(sub(q,b),.86)),.026,.13,0x7a5232,5,7)}
 }
 end()
}
// —— 方院子 ——
function buildYard(){
 const {a,b}=base,coping=.42;
 paveMask=(x,z)=>BC.ground!=='moss'&&!softSpots.some(p=>hypot(x-p.x,z-p.z)<p.r+.28*bump(x*1.3,z*1.3))&&abs(x)<a-coping&&abs(z)<b-coping;
 start('ground');seed=182371;
 grid(150,150,(u,w)=>{const x=(2*u-1)*(a-.05),z=(2*w-1)*(b-.05),c=clamp((bankOf(x,z)-.852)*5.);return V(x,(.021+.009*sin(x*8+z*7)+r(-.008,.012)+.035*(bump(x*1.8,z*1.8)+.2)*(paved(x,z)?0:1))*c+.004,z)},0x717438,3);
 scatter();
 end();
 start('paving');seed=51877;
 const tilePatch=(idx,px,pz,w,d)=>{const ox=.26+r(0,.5-w*.14),oy=.26+r(0,.5-d*.14);return cell(8,idx,4,4,(u,t)=>[ox+u*w*.14,oy+t*d*.14])};
 // 一块石板：四边微微塌、面上有起伏
 const slab=(x,z,w,d,y,h,ang=0,c=0xd6cabd)=>{
  const tilt=[r(-.012,.012),r(-.012,.012)],col=shade(c,r(.74,1.03)),idx=floor(r(0,8)),o=r(0,50),X=ring(ang),Z=ring(ang+PI/2);
  const at=(u,t,dy)=>add([x,y+dy+tilt[0]*(u-.5)*2+tilt[1]*(t-.5)*2,z],mul(X,(u-.5)*w)).add(mul(Z,(t-.5)*d));
  mapping(tilePatch(idx,x,z,w,d),()=>{
   grid(8,8,(u,t)=>{const e=min(u,1-u)*w,f=min(t,1-t)*d,m=min(e,f),q=at(u,t,h-.024*exp(-m*38)+.008*bump(u*3+o,t*3));return q},col,53);
   for(const [p,q] of [[[0,0],[1,0]],[[1,0],[1,1]],[[1,1],[0,1]],[[0,1],[0,0]]])grid(4,1,(u,t)=>at(lerp(p[0],q[0],u),lerp(p[1],q[1],u),lerp(h-.024,-.04,t)),shade(col,.82),53)
  })
 };
 const rowsN=round((2*b-2*coping)/.74),dz=(2*b-2*coping)/rowsN;
 for(let j=0;j<rowsN;j++){
  const z=-b+coping+(j+.5)*dz;let x=-a+coping;
  while(x<a-coping-.05){
   let w=min(r(.62,1.22),a-coping-x);if(a-coping-(x+w)<.4)w=a-coping-x;
   const cx=x+w/2;r();
   if(paved(cx,z)&&[[-.4,0],[.4,0]].every(([u])=>paved(cx+u*w,z)))slab(cx,z,w-.035,dz-.035,.012,.05+r(-.006,.008),r(-.008,.008));
   x+=w
  }
 }
 // 压边石和墙身
 for(const [len,f] of [[2*a,(t,o,y)=>V(t,y,b-o)],[2*a,(t,o,y)=>V(t,y,-b+o)],[2*b,(t,o,y)=>V(a-o,y,t)],[2*b,(t,o,y)=>V(-a+o,y,t)]]){
  const n=round(len/1.06),L=len/n,long=abs(f(1,0,0).x-f(0,0,0).x)>.5;
  for(let i=0;i<n;i++){const p=f(-len/2+(i+.5)*L,coping/2-.05,0);slab(p.x,p.z,long?L-.02:coping,long?coping:L-.02,-.03,.115,0,0xcfc3b4)}
  for(let k=0;k<3;k++){
   const m=round(len/.82)+k%2,S=len/m;
   for(let i=0;i<m;i++){
    const p=f(-len/2+(i+.5)*S,.1,-.16-k*.25),col=shade(0xbcb0a4,r(.6,.95)),idx=floor(r(0,8)),o=r(0,40),ox=r(.28,.42),oy=r(.3,.5);
    mapping(cell(8,idx,4,4,(u,t)=>[ox+u*.26,oy+t*.1]),()=>grid(8,4,(u,t)=>{const e=min(min(u,1-u)*S,min(t,1-t)*.25),q=f(-len/2+(i+.012+u*.976)*S,.1-.045-.018*bump(u*4+o,t*3)+.05*exp(-e*34),-.045-(k+t)*.25);return q},col,54))
   }
  }
 }
 // 朝前下水的台阶
 if(BC.steps!==false)for(let i=0;i<4;i++)slab(BC.stepsAt||0,b+.16+i*.3,2.3,.36,-.12-i*.16,.1,0,0xcabeb0);
 for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const p=V(sx*(a-.2),.08,sz*(b-.2));box(add(p,[0,.27,0]),.2,.56,.2,0xb0a596,55);box(add(p,[0,.57,0]),.27,.06,.27,0xb8ad9f,55);ball(add(p,[0,.67,0]),.085,.085,.085,0xb8ad9f,55,14,9)}
 end();
 if(BC.rail!=='none'){
  start('yard-rail');
  const run=(A,B)=>{const n=round(v(A).distanceTo(v(B))/.881);for(let i=0;i<n;i++)rails(mix(A,B,i/n),mix(A,B,(i+1)/n),.4,0xbe884f)};
  const y=.085,e=.2,X=a-e-.12,Z=b-e-.12;
  run([-X,y,-b+e],[X,y,-b+e]);
  if(BC.rail==='all'){run([-a+e,y,-Z],[-a+e,y,Z]);run([a-e,y,-Z],[a-e,y,Z]);const s=BC.stepsAt||0;run([-X,y,b-e],[s-1.3,y,b-e]);run([s+1.3,y,b-e],[X,y,b-e])}
  end()
 }
}
[buildBoat,buildIsland,buildYard][base.kind]();
