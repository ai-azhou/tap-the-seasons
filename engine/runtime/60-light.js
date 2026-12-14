// 灯太多时留最要紧的 32 盏。月光一张、最多五处近灯各一张投影，拼在同一张深度图里。
const lampDropped=max(0,lights.length-32);
if(lampDropped){
 const weight=i=>({lamp:3,lantern:2.5,indoor:2,fill:1}[lampInfo[i].role]||1)+lampInfo[i].power*.1+(lampInfo[i].shadow?4:0);
 const keep=new Set(lights.map((_,i)=>i).sort((a,b)=>weight(b)-weight(a)).slice(0,32));
 const map=[];const L=[],I=[];lights.forEach((l,i)=>{if(keep.has(i)){map[i]=L.length;L.push(l);I.push(lampInfo[i])}});
 lights.length=0;lights.push(...L);lampInfo.length=0;lampInfo.push(...I)
}
const lampCount=lights.length;while(lights.length<32)lights.push(new T.Vector4(0,0,0,0));
uni('bulbs',lights);uni('lampCount',lampCount);
const slots=new Int32Array(32);let teaBulb=-1;
{
 // 同一个投影格子有两家要：后来的让到空格子里去，没空格子就不投影
 const taken={};lampInfo.forEach((l,i)=>{if(l.tea)teaBulb=teaBulb<0?i:teaBulb;if(!l.shadow)return;let s=l.shadow;if(taken[s]!==undefined)s=[1,2,3,4,5].find(k=>taken[k]===undefined&&!lampInfo.some(q=>q.shadow===k));if(s){taken[s]=i;slots[i]=s}})
}
uni('bulbSlot',slots);uni('teaBulb',teaBulb);
// 大件脚下压一层暗，免得像浮在地上
const blobs=[];
function blob(x,z,a,b,dark,turn=0){if(blobs.length<48)blobs.push(new T.Vector4(x,z,1/a,1/b),new T.Vector4(dark,turn,0,0))}
for(const o of order){
 const W=p=>toWorld(p,o),k=o.size;
 if(o.type==='tree'){const p=W([-2.63,0,o.form==='leaning'?-.78:-.3]);blob(p.x,p.z,.62994*k,.62994*k,.64)}
 if(o.type==='tea'){const p=W([-5.22,0,.09]);blob(p.x,p.z,.61199*k,.61199*k,.53)}
 if(o.type==='rabbit'){const p=W([-6.49,0,.08]);blob(p.x,p.z,.28868*k,.28868*k,.58)}
 if(o.type==='pond'){const p=W([.72,0,0]);blob(p.x,p.z,1.15075*k,.48948*k,.46,o.yaw)}
 if(o.type==='house'&&base.kind){const p=W([5.46,0,-.05]);blob(p.x,p.z,1.75*k,2.35*k,.36,o.yaw+.374)}
}
// 自己的东西：脚底每一块压一团贴地的深影，外面再罩一圈很淡的大影
const standing=order.filter(o=>o.soles);
{
 const room=24-blobs.length/2-standing.length;let each=4;while(each>1&&standing.reduce((n,o)=>n+min(each,o.soles.length),0)>room)each--;
 for(const o of standing){
  const k=o.size,h=(o.tall||1)*k;o.shades=[];
  const push=(q,a,b,dark,reach)=>{if(blobs.length>=48)return;const p=new T.Vector4(0,0,a,b),c=new T.Vector4(dark,0,reach,0);blobs.push(p,c);o.shades.push({p,c,q,dark,reach})};
  for(const q of o.soles.slice(0,each))push(q,q.hx*k*.92,q.hz*k*.92,o.lifted?.14:.7,clamp(h*(o.paws?.06:.085),.045,.26));
  push({x:0,z:0,turn:0},1/(o.spread[0]*1.05+.12),1/(o.spread[1]*1.05+.12),o.lifted?.14:.24,0);
  if(!o.paws)settle(o,0,0) // 脚分开站的要等镜头定了再摆
 }
}
// 影子跟着动作走：蹦起来脚下那团散开变淡，转圈时跟着转
function settle(o,up1,turn){
 o.up=up1;if(o.paws)return under(o);
 const a=o.yaw+turn,cs=cos(a),sn=sin(a),k=o.size,off=clamp(up1/.5);
 for(const s of o.shades){const x=s.q.x*k,z=s.q.z*k;s.p.x=o.at.x+x*cs+z*sn;s.p.y=o.at.z-x*sn+z*cs;s.c.y=a+s.q.turn;s.c.x=s.dark*(s.reach?1-.86*off:1-.25*off);if(s.reach)s.c.z=s.reach*(1+1.6*off)}
}
// 脚分开站的转身图：图的最低处是离镜头最近的那只脚，其余的按图里的高低往后排，影子才落在画出来的脚底下
function under(o){
 const k=o.size,w=o.paws,f=o.seen*PI/4*w.way,cs=cos(f),sn=sin(f),i=floor(o.seen)%8,shift=lerp(w.shift[i],w.shift[(i+1)%8],o.seen%1)*w.W*k,off=clamp(o.up/.5),lay=w.tilt*pow(cos(pitch),.2)/max(.12,sin(pitch)),at=q=>[(q.x*cs-q.z*sn)*k,(q.x*sn+q.z*cs)*k];
 const near=max(...o.soles.map(q=>at(q)[1])),far=min(...o.soles.map(q=>at(q)[1])),a=sin(yaw),b=cos(yaw);
 for(const s of o.shades){
  const [x0,z0]=s.reach?at(s.q):[0,(near+far)/2],x=x0+shift,z=(z0-near)*lay+o.skinInfo.y*k-(s.reach?s.q.hz*k*.8:0);
  s.p.x=o.at.x+x*b+z*a;s.p.y=o.at.z-x*a+z*b;s.c.y=yaw-f+s.q.turn;s.c.x=s.dark*(s.reach?1-.86*off:1-.25*off);if(s.reach)s.c.z=s.reach*(1+1.6*off)
 }
}
const blobCount=blobs.length/2;while(blobs.length<48)blobs.push(new T.Vector4(0,0,0,0));
uni('blobs',blobs);uni('blobCount',blobCount);
const crowns=order.filter(o=>o.crown).slice(0,3).map(o=>{const p=toWorld(o.crown[0],o);return new T.Vector4(p.x,p.y,p.z,1/sq(o.size))});
while(crowns.length<3)crowns.push(new T.Vector4(0,-99,0,0));uni('crowns',crowns);
const teaPart=order.find(o=>o.type==='tea');
uni('tray',teaPart?new T.Vector4(teaPart.at.x,teaPart.at.z,teaPart.yaw,teaPart.size):new T.Vector4(1e5,1e5,0,100));
uni('part',new T.Vector4(0,0,0,0));uni('partTint',V(1,1,1));uni('partInv',new T.Matrix4());uni('amp',1);uni('casting',0);uni('bare',0);uni('castYaw',0);uni('skinMap',null);uni('skinInfo',new T.Vector4(0,0,0,0));
uni('matTint',Array.from({length:8},(_,i)=>{const c=CFG.colors[['wood','roof','deck','hull','bark','stone','rail','window'][i]];return c?new T.Vector4(...hex(c).toArray(),1):new T.Vector4(0,0,0,0)}));
uni('matAvg',[[.45,.265,.175],[.26,.27,.275],[.47,.32,.195],[.28,.145,.085],[.27,.205,.155],[.46,.42,.375],[.53,.36,.19],[.9,.7,.4]].map((a,i)=>{const m=KIT.meta[['','roof','deck','hull','bark','','railing',''][i]];return V(...(m?.avg||a))}));
uni('leafAvg',['blossom','twig_summer','twig_autumn','twig_winter'].map((s,i)=>V(...(KIT.meta[s]?.avg||[[.86,.70,.68],[.25,.34,.14],[.66,.31,.12],[.45,.41,.38]][i]))));
uni('groundAvg',V(...(KIT.meta.ground?.avg||[.30,.31,.14])));
uni('wallLum',(a=>a?a[0]*.3+a[1]*.59+a[2]*.11:.3)(KIT.meta.wall_front?.avg));
uni('plateOn',new T.Vector2(KIT.plates?.house?1:0,KIT.plates?.tea?1:0));
uni('axes',Array.from({length:6},(_,i)=>{const a=KIT.plates?.axes?.[i]||[0,0,0,0,0,0,0,0,0,0,0,0];return new T.Matrix4().fromArray([...a.slice(0,12),i%3,floor(i/3),3,2])}));
for(const k of ['woodMap','normalMap','silkMap','wakeMap','repaintMap','confidenceMap','moonMap'])U[k]??={value:null};

// 这份配置用不到的功能直接不编进去，省下的都是帧率
const defs={LAMPS:max(1,lampCount),BLOBS:blobCount};
['wood','roof','deck','hull','bark','stone','rail'].forEach((k,i)=>{if(CFG.colors[k])defs['TINT'+i]=defs.ANY_TINT=1});
if(CFG.seasons.some(s=>s.leafV))defs.LEAF_TINT=1;if(CFG.seasons.some(s=>s.groundV))defs.GROUND_TINT=1;if(CFG.light.shadowSoft>1.3)defs.SOFT_SHADOW=1;
if(order.some(o=>o.type==='glb'))defs.HAS_GLB=1;if(order.some(o=>o.type==='figure'))defs.HAS_FIGURE=1;if(order.some(o=>o.cfg.walls==='picture'))defs.HAS_PICTURE=1;if(base.kind||order.some(o=>o.type==='rocks'))defs.HAS_ROCK=1;
material=new T.ShaderMaterial({vertexShader:plantVert,fragmentShader:plantFrag,uniforms:U,defines:defs,side:T.DoubleSide});
world.traverse(m=>{if(m.isMesh)m.material=material});

const shadowSize=QUALITY.shadow,SW=shadowSize*3,SH=shadowSize*2;
const depths=new T.DepthTexture(SW,SH,T.UnsignedIntType);
depths.compareFunction=T.LessEqualCompare;
depths.minFilter=depths.magFilter=T.LinearFilter;
const shadowRT=new T.WebGLRenderTarget(SW,SH,{depthTexture:depths});
const cast=new T.ShaderMaterial({vertexShader:plantVert,fragmentShader:common+`
 varying vec3 tex;
 varying vec4 data;
 varying float chill;
 uniform sampler2D skinMap;
 void main(){
  if(data.x==10.||data.x==11.||chill<.01)discard;
  if(data.x==51.||data.x==50.){if(texture2D(skinMap,tex.xy).a<.5)discard;gl_FragColor=vec4(1.);return;}
  if(tex.z>.5&&data.x!=53.&&data.x!=54.&&silk(floor(tex.z-.5),tex.xy).a<.46)discard;
  gl_FragColor=vec4(1.);
 }`,uniforms:U,side:T.DoubleSide,colorWrite:false});
// 月亮（或太阳）从哪边照
const KD=V(-.46,.79,-.664).normalize();U.keyDir.value.copy(KD);
const moonCam=new T.OrthographicCamera(-9,9,7,-7,.1,34);
moonCam.position.set(-6.9,12.85,-9.96);moonCam.lookAt(V(0,1,0));moonCam.updateMatrixWorld();
if(base.kind){
 // 别的底座：按占地和最高的东西重新框一次
 const M=moonCam.matrixWorldInverse;let w=4,h=4;for(const [x,z] of base.rim(40))for(const y of [-.7,1,5.5]){const p=V(x*.92,y,z*.92).applyMatrix4(M);w=max(w,abs(p.x));h=max(h,abs(p.y))}
 moonCam.left=-w;moonCam.right=w;moonCam.top=h;moonCam.bottom=-h;moonCam.updateProjectionMatrix()
}
const shadowCams=[moonCam];
for(let s=1;s<6;s++){
 const i=slots.indexOf(s),c=new T.PerspectiveCamera(137,1,.196,6.2);
 if(i>=0){c.position.copy(lights[i]);c.lookAt(v(lampInfo[i].target));c.updateMatrixWorld();c.userData.on=true}
 shadowCams.push(c)
}
uni('lightMap',depths);
uni('lightVP',shadowCams.map(c=>new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)));
let shadowSeason=-1,lastPose=-1;
function shadeScene(){
 const step=U.phase.value;
 const s=season+(step>0?floor(step*2)*.08:0);
 const pose=movingUntil>time?time:-1;
 if(shadowSeason===s&&pose===lastPose)return;
 const sprites=[lightsGlow,...steams,river,falling],shown=sprites.map(o=>o.visible);sprites.forEach(o=>o.visible=false);
 const bob=boat.position.y;boat.position.y=0;world.overrideMaterial=cast;
 U.mirror.value=1;U.casting.value=1;const keepBoat=U.boatY.value;U.boatY.value=0;
 gl.setRenderTarget(shadowRT);gl.setScissorTest(true);
 for(let i=0;i<6;i++){
   if(shadowSeason===s&&i!==1&&!(i===0&&poseMoon))continue;
   if(i&&!shadowCams[i].userData.on)continue;
   let x=i%3*shadowSize,y=floor(i/3)*shadowSize;
   const d=shadowCams[i].position;U.castYaw.value=i?yaw:atan2(d.x,d.z);lastBound=null;
   gl.setScissor(x,y,shadowSize,shadowSize);gl.setViewport(x,y,shadowSize,shadowSize);
   gl.clear();gl.render(world,shadowCams[i]);
 }
 gl.setScissorTest(false);gl.setViewport(0,0,widthPx,heightPx);
 world.overrideMaterial=null;boat.position.y=bob;U.boatY.value=keepBoat;U.casting.value=0;sprites.forEach((o,i)=>o.visible=shown[i]);lastBound=null;
 shadowSeason=s;lastPose=pose;
}
