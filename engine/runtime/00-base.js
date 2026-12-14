// 图片先开始解码，造型同时算，两头不互相等
const decoding=Object.entries(KIT.images).map(async([k,src])=>{const i=new Image();i.src=src;await i.decode();return [k,i]});
// 公用底座：画布、随机数、几何小工具、零件的落位。KIT 由构建时塞进页面（配置、图片、已有的重画投影）。
const CFG=KIT.config,canvas=document.querySelector('canvas'),opts=new URLSearchParams(location.search),manual=opts.has('capture'),auto=opts.has('auto')?opts.get('auto')==='1':false;
const QUALITY={high:{dpr:2,side:2560,mirror:.754,shadow:896,atlas:1,samples:4},medium:{dpr:1.5,side:1920,mirror:.5,shadow:768,atlas:1,samples:4},low:{dpr:1,side:1280,mirror:.34,shadow:512,atlas:.5,samples:2}}[opts.get('quality')||CFG.finish.quality]||{};
const gl=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:manual});
gl.autoClear=false;gl.setClearColor(0,0);
const world=new T.Scene(),boat=new T.Group(),camera=new T.OrthographicCamera(-10,10,6,-6,.1,110);
world.add(boat);
const {PI,cos,sin,sqrt,atan2,pow,exp,abs,max,min,round,floor,ceil,hypot}=Math,tau=2*PI;
let seed=783642;
function r(a=0,b=1){seed=(1664525*seed+1013904223)>>>0;return a+(b-a)*(seed/4294967296)}
const pick=a=>a[floor(r(0,a.length))],sq=t=>t*t,clamp=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},
 V=(x,y,z)=>new T.Vector3(x,y,z),v=p=>p.isVector3?p:V(...p),add=(p,q)=>v(p).clone().add(v(q)),sub=(p,q)=>v(p).clone().sub(v(q)),mul=(p,t)=>v(p).clone().multiplyScalar(t),mix=(p,q,t)=>v(p).clone().lerp(v(q),t),up=V(0,1,0),
 C=n=>n.isVector3?n:V((n>>16&255)/255,(n>>8&255)/255,(n&255)/255),shade=(n,d)=>mul(C(n),d),hex=s=>C(parseInt(s.slice(1),16));
function ring(a,w=1,y=0){return V(w*cos(a),y,w*sin(a))}
function frame(axis){
 let e=v(axis).clone().normalize(),u=V().crossVectors(e,abs(e.y)>.95?V(0,0,1):up).normalize(),w=V().crossVectors(e,u);return [u,w,e]
}
const signs=[-1,1],waterY=-.71;
const U={};
function uni(name,value){return U[name]={value}}
for(let k of ['time','phase','source','nextS','boatY','bellHit','height','aspect','pitch','yaw','extent','mirror'])uni(k,0);
let noise=new Uint8Array(512*512*4);
for(let i=0;i<noise.length;i++)noise[i]=floor(r(0,256));
const grain=new T.DataTexture(noise,512,512,T.RGBAFormat);grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;grain.needsUpdate=true;uni('noiseMap',grain);

// —— 零件落位 ——
// 每个零件的造型都按自己的原始坐标写，origin 是它在原始坐标里的落脚点。落位 = 先挪回原点，再缩放、转向、放到 at。
const parts={},order=[];
let cur=null;
const blank={id:'',type:'',kind:0,hit:-90,yaw:0,aux:0,holder:boat,tint:V(1,1,1)};
function open(id,type,cfg,origin,extra={}){
 const o={id,type,cfg,origin:v(origin),holder:new T.Group(),kind:0,hit:-90,times:{},aux:0,targets:[],lights:[],feet:[],bounds:[],movers:[],spouts:[],yaw:(cfg.yaw||0)*PI/180,size:cfg.size??1,index:order.length+1,tint:V(1,1,1),...extra};
 const at=cfg.at||[o.origin.x,o.origin.z];
 o.at=V(at[0],extra.fixed?o.origin.y:base.ground(at[0],at[1])+(cfg.lift||0)+(extra.fixed?0:o.origin.y),at[1]);
 const M=new T.Matrix4().makeTranslation(o.at.x,o.at.y,o.at.z).multiply(new T.Matrix4().makeRotationY(o.yaw)).multiply(new T.Matrix4().makeScale(o.size*(cfg.flip?-1:1),o.size,o.size)).multiply(new T.Matrix4().makeTranslation(-o.origin.x,-o.origin.y,-o.origin.z));
 o.M=M;o.inv=M.clone().invert();
 // 会动的零件（整件蹦、晃、转）挂在 pivot 上：pivot 在落脚点，holder 负责落位
 o.holder.matrixAutoUpdate=false;o.holder.matrix.copy(M);o.pivot=new T.Group();o.pivot.position.copy(o.origin);o.body=new T.Group();o.body.position.copy(o.origin).negate();
 boat.add(o.holder);o.holder.add(o.pivot);o.pivot.add(o.body);
 parts[id]=o;order.push(o);cur=o;baseGroup=o.body;return o
}
const toWorld=(p,o=cur)=>o?v(p).clone().applyMatrix4(o.M):v(p).clone();
const toLocal=(p,o=cur)=>o?v(p).clone().applyMatrix4(o.inv):v(p).clone();
// 灯：位置按零件坐标写。role 决定谁来开关它；shadow 是投影朝哪照、有多要紧
const lights=[],lampInfo=[];
function lampLight(p,power,info={}){
 const w=toWorld(p);lights.push(new T.Vector4(w.x,w.y,w.z,power));lampInfo.push({power,gain:1,role:'still',inst:cur,ord:0,...info,target:info.target&&toWorld(info.target)});cur?.lights.push(lights.length-1);return lights.length-1
}
function aim(p,size,node=null){cur.targets.push([v(p).clone(),size,node])}
function foot(shape){cur.feet.push(shape)}

// 同一段动画里的几何并成一块，一百根栏杆也只画一次。
let batch,material,baseGroup=boat;
const batches={};
function start(key,parent=baseGroup,pos=[0,0,0]){
 const obj=new T.Group();obj.position.copy(v(pos));parent.add(obj);batches[key]=obj;
 batch={obj,P:[],N:[],UV:[],I:[],D:[],C:[],A:[],inst:cur};return obj
}
let lastBound=null;
function end(){
 const g=new T.BufferGeometry();
 for(const [key,data,dim] of [['position',batch.P,3],['pattern',batch.UV,3],['tint',batch.C,3],['meta',batch.D,4],['root',batch.A,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,dim));
 if(batch.I.length){
  g.setIndex(batch.I);g.computeVertexNormals();
  for(let [i,n] of batch.N)for(let j=0;j<3;j++)g.attributes.normal.setXYZ(i+j,n.x,n.y,n.z);
  own(new T.Mesh(g,material),batch.inst,batch.obj);g.userData.count=batch.I.length/3;
 }
 batch=null
}
function own(m,o,parent){m.frustumCulled=false;m.userData.inst=o;parent.add(m);return m}
function piece(name,pos,fun,parent=baseGroup){
 let last=batch,o=start(name,parent,pos);fun(o);end();batch=last;return o
}
function point(p,c,k=0,u=0,w=0,delay=0,anchor=[0,0,0],s=.5){
 p=v(p);c=C(c);anchor=v(anchor);batch.P.push(p.x,p.y,p.z);batch.UV.push(...(pattern?pattern(u,w,p):[u,w,0]));batch.C.push(c.x,c.y,c.z);batch.D.push(k,u,w,delay);batch.A.push(anchor.x,anchor.y,anchor.z,s)
}
// 贴图坐标从左上角量起，和造型的朝向无关。
let pattern=null;
function mapping(fn,draw){let prior=pattern;pattern=fn;draw();pattern=prior}
function cell(tile,idx=0,n=1,m=n,uv=(u,w)=>[u,1-w]){
 return (u,w,p)=>{let [a,b]=uv(u,w,p);return [(idx%n+a)/n,(floor(idx/n)+b)/m,tile+1]}
}
function grid(n,m,f,c,k=0,d=0,anchor=up,seed=.5){
 let base=batch.P.length/3;
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,w=j/m,p=v(f(u,w)),col=typeof c==='function'?c(u,w,p):c;
  point(p,col,k,u,w,typeof d==='function'?d(u,w,p):d,anchor,seed);
  if(i&&j){let x=base+j*(n+1)+i;batch.I.push(x-n-2,x-n-1,x, x,x-1,x-n-2)}
 }
}
function quad(a,b,c,d,col,k=0,delay=0){grid(1,1,(x,y)=>y?(x?c:d):(x?b:a),col,k,delay)}
function box(p,width,h,depth,col,k=1,yaw=0,d=0){
 p=v(p);let u=ring(yaw,width/2),w=ring(yaw+PI/2,depth/2);
 let a=add(add(p,u),w),b=add(sub(p,u),w),c=sub(sub(p,u),w),e=sub(add(p,u),w),ps=[a,b,c,e];
 for(let j=0;j<4;j++){
  let l=ps[j],q=ps[(j+1)%4];quad(add(l,[0,-h/2,0]),add(q,[0,-h/2,0]),add(q,[0,h/2,0]),add(l,[0,h/2,0]),col,k,d)
 }
 for(let t of [-h/2,h/2])quad(...ps.map(q=>add(q,[0,t,0])),col,k,d);
}
function ball(p,x,y,z,c,k=0,n=10,m=7,rot=null,d=0,anchor=up,s=.5){
 p=v(p);grid(n,m,(u,w)=>{let t=(w-.5)*3.136,q=V(x*cos(u*tau)*cos(t),y*sin(t),z*sin(u*tau)*cos(t));if(rot)q.applyEuler(rot);return q.add(p)},c,k,d,anchor,s)
}
const E=(x=0,y=0,z=0)=>new T.Euler(x,y,z,'YXZ')
function lathe(p,profile,col,k=0,n=18,ratio=1,d=0){
 grid(n,profile.length-1,(u,w)=>{let [a,h]=profile[round(w*(profile.length-1))];return add(p,[a*cos(u*tau),h,a*sin(u*tau)*ratio])},col,k,d)
}
function cyl(p,rad,h,c,k=1,n=12,ratio=1,d=0){
 lathe(p,[[.001,-h/2],[rad*.96,-h/2],[rad,.017*h-h/2],[rad,h*.48],[rad*.94,h/2],[.001,h/2]],c,k,n,ratio,d)
}
function rod(a,b,R,c,k=1,n=7,t=R,d=0){
 let [u,w]=frame(sub(b,a));
 grid(n,1,(i,j)=>{let rad=j?t:R;return mix(a,b,j).addScaledVector(u,cos(i*tau)*rad).addScaledVector(w,sin(i*tau)*rad)},c,k,d)
}
function arc(coords){return new T.CatmullRomCurve3(coords.map(v))}
function tube(coords,R,c,k=1,m=16,n=7,D=0,ruffle=0){
 let path=Array.isArray(coords)?arc(coords):coords,pt=path.getPoints(m),sides=[],z;
 for(let j=0;j<=m;j++){
  let e=sub(pt[min(m,j+1)],pt[max(0,j-1)]).normalize(),u=z?V().crossVectors(z,e).normalize():frame(e)[0];z=V().crossVectors(e,u);sides.push([u,z])
 }
 grid(n,m,(u,w)=>{let j=round(w*m),[x,y]=sides[j],t=tau*u,a=typeof R==='function'?R(w):R,a1=a*(1+ruffle*(sin(t*4+w*7)+.65*sin(t*7-w*12)+.36*sin(t*13+w*8)));
  return pt[j].clone().addScaledVector(x,a1*cos(t)).addScaledVector(y,a1*sin(t))},c,k,D);return path
}
const dark=0x482b20,oak=0xa56137,ebony=0x382624,wood=0x80472b,gold=0xcd9554,brass=0x95642f,ivory=0xffefd4;
// 一格雕花栏板，两头各一根柱子
function rails(a,b,h=.36,c=gold,posts=true){
 a=v(a);b=v(b);let at=(u,y)=>mix(a,b,u).addScaledVector(up,h*y);
 function bar(u,y,w,z,b=.012){rod(at(u,y),at(w,z),b,c,1,5)}
 if(posts){
  for(let t of [0,1]){
   box(at(t,.5),.047,h*1.13,.047,c);ball(at(t,1.12),.036,.036,.036,brass,16,7,5)
  }
 }
 for(let y of [.04,.94])bar(0,y,1,y,.024);
 mapping((u,w)=>[.056+.427*u,.658-.209*w,10],()=>grid(3,1,(u,w)=>at(u,.067+.836*w),c===dark?0x785f4f:0xfff7ef,29));
}
