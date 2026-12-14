// 镜头、点按、动作、出画。
const ALL=S.length,SPEED=4/CFG.time.change,CAM=CFG.camera;
let season=clamp(opts.has('season')?parseInt(opts.get('season'))||0:CFG.time.startIndex,0,ALL-1),time=0,started=-99,queued=false,movingUntil=-1,poseMoon=false,lanternHit=-90,bellHitAt=-90;
const nextSeason=()=>(season+1)%ALL;
let focus=null,hidden=null;
let widthPx,heightPx,aspect,dragX=0,dragY=0,zoom=1,baseYaw,pitch,yaw=0,extent;
const spinning=()=>CAM.autoTurn&&!manualTurn;let manualTurn=false;
const cues=[]; // 记下每次响了什么，导出视频时照着配音

function activate(id,at=time){
 const o=parts[id];if(!o)return;const cfg=o.cfg.type?o.cfg:o.own||o.cfg,verb=verbOf(o),snd=soundOf(o);
 if(verb==='season'){
  if(ALL<2)return;
  if((at-started)*SPEED<4){queued=true;return}
  started=at
 }
 o.hit=at;
 if(o.type==='bell'||verb==='ring')bellHitAt=at;
 if(snd!=='none'){cues.push([at,snd,season]);sound(ac,snd,ac?.currentTime,season)}
}
const CV=KIT.verbs; // 每种零件默认的动作和声音，和配置校验用的是同一张表
const rawCfg=o=>CFG.parts[o.id]||{};
const verbOf=o=>rawCfg(o).click||CV[o.type]?.click||'none',soundOf=o=>rawCfg(o).sound||CV[o.type]?.sound||'none';
const ampOf=o=>rawCfg(o).amount??1,tempoOf=o=>rawCfg(o).tempo??1;

function sizing(){
 aspect=innerWidth/innerHeight;
 let dpr=min(devicePixelRatio*(window.KIT_SCALE||1),QUALITY.dpr*(window.KIT_SCALE||1),(window.KIT_SCALE?9999:QUALITY.side)/max(innerWidth,innerHeight));
 widthPx=round(innerWidth*dpr);heightPx=round(innerHeight*dpr);
 gl.setSize(widthPx,heightPx,false);U.height.value=heightPx;U.aspect.value=aspect;
 mainRT.setSize(widthPx,heightPx);mirrorRT.setSize(round(widthPx*QUALITY.mirror),round(heightPx*QUALITY.mirror));
}
// 取景框要装下的点：底座的边、最高的枝头、屋角
const boundaries=[];
for(const o of order)for(const p of o.bounds)boundaries.push(toWorld(p,o));
if(base.kind===0){
 for(let i=0;i<=48;i++)for(let s of signs)boundaries.push(edge(lerp(base.xmin,base.xmax,i/48),s,-.674));
 const dx=base.xmin+8.05;boundaries.push(V(-8.7+dx,-.25,0),V(-8.65+dx,1.11,0));
}else for(const [x,z] of base.rim(64))boundaries.push(V(x,-.75,z),V(x,.2,z));
const box3=new T.Box3().setFromPoints(boundaries),mid3=box3.getCenter(V());
const fitBoat=base.kind===0&&abs(base.L-1)<.02;
const VIEW=KIT.view; // 默认机位：竖屏和横屏各一组角度
function place(t){
 let wide=clamp((aspect-.65)/.9),b=wide*wide*(3-2*wide);
 baseYaw=lerp(VIEW.yaw[0],VIEW.yaw[1],b)+CAM.yaw*PI/180;
 const free=CAM.turnRange>=359?1e9:CAM.turnRange*PI/360;
 dragX=clamp(dragX,-free,free);
 const self=CAM.autoTurn*PI/180*t*(manualTurn?0:1);
 yaw=baseYaw+dragX+tourTurn(t)+self+.021*sin(t*tau/24);
 pitch=clamp(lerp(VIEW.pitch[0],VIEW.pitch[1],b)+CAM.tilt*PI/180+dragY+tourLift(t)+.009*sin(.317*t),.116,1.428);
 let w=abs(cos(yaw)),s=abs(sin(yaw));
 let aim=fitBoat?V(.29*(1-b)-.188*b,1.813*(1-b)+2.36*b,.07*(1-b)):V(mid3.x,mid3.y*.86,mid3.z);
 extent=fitBoat?max(lerp(12.28,11.29,b),max(w*18.3+s*1.86,s*7.17+6.32*w)/aspect):4;
 let left=1e3,right=-1e3,top=-1e3,bottom=1e3;
 const ca=cos(yaw),sa=sin(yaw),cp=cos(pitch),sp=sin(pitch);
 for(let p of boundaries){
  let x=(p.x-aim.x)*ca-(p.z-aim.z)*sa,y=(p.y-aim.y)*cp-((p.z-aim.z)*ca+(p.x-aim.x)*sa)*sp;
  left=min(left,x);right=max(right,x);top=max(top,y);bottom=min(bottom,y)
 }
 if(fitBoat){
  extent=max(extent,(right-left+1.68)/aspect,top-bottom+1.78);
  let dx=clamp(0,right+.64-aspect*extent*.5,left-.992+aspect*extent*.5);
  let dy=clamp(0,top+.815-extent*.5,bottom-.815+extent*.5);
  aim.add(V(ca*dx-sa*sp*dy,cp*dy,-sa*dx-ca*sp*dy))
 }else{
  // 留边：左右各 6%，上面给天空多一点，底下给倒影
  extent=max((right-left)*1.13/aspect,(top-bottom)*lerp(1.16,1.24,b));
  const spare=extent-(top-bottom),dx=(right+left)/2,dy=(top+bottom)/2+spare*lerp(-.02,.05,b);
  aim.add(V(ca*dx-sa*sp*dy,cp*dy,-sa*dx-ca*sp*dy))
 }
 if(fitBoat&&touring){const f=sq(sin(PI*tourPhase(t))),full=pow(pow(10.53,4)+pow(17.82*w,4),.25)/aspect;extent=lerp(extent,max(extent,full),f)}
 if(focus){aim=v(focus.slice(0,3));extent=focus[3]}
 extent*=zoom/CAM.zoom;U.look.value.copy(aim);
 U.extent.value=extent;U.pitch.value=pitch;U.yaw.value=yaw;
 camera.position.copy(aim).add(V(42*cos(pitch)*sin(yaw),42*sin(pitch),42*cos(pitch)*cos(yaw)));camera.lookAt(aim);
 camera.left=-aspect*extent/2;camera.right=-camera.left;camera.top=extent/2;camera.bottom=-extent/2;camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
// 导演表：自动演示（导出视频、?auto=1）按它来。时间全从配置里的「换一季几秒、停几秒、转一圈几秒」推
let touring=auto,show=null;
function schedule(){
 const A=CFG.time.change,H=CFG.time.stay,turnS=CFG.time.turn,list=[],clickable=order.filter(o=>!['none','season'].includes(verbOf(o))).map(o=>o.id);
 const seasonPart=order.find(o=>verbOf(o)==='season');let t=max(.4,H),i=0,marks=[];
 const n=ALL<2||!seasonPart?0:ALL;
 for(let s=0;s<=n;s++){
  // 每一季停着的时候点几样东西
  const gap=H+(s===turnAt(n)?turnS:0),k=max(1,round(gap/2.4));const from=s?t:.5;
  for(let j=0;j<k&&clickable.length&&i<clickable.length*2;j++)list.push([from+(s?.35:0)+j*gap/k,clickable[i++%clickable.length]]);
  if(s===turnAt(n))marks=[from,from+turnS];
  t=s?t+gap:from+gap;
  if(s<n){list.push([t,seasonPart.id]);t+=A}
 }
 list.sort((a,b)=>a[0]-b[0]);return {list,len:t+.6,turn:marks}
}
const turnAt=n=>n>1?floor(n/2):0;
const tourPhase=t=>show?.turn?clamp((t%show.len-show.turn[0])/(show.turn[1]-show.turn[0])):0;
function tourTurn(t){if(!touring||!show)return 0;const p=tourPhase(t);return (p-sin(tau*p)/tau*.495)*tau}
function tourLift(t){return touring&&show?sq(sin(PI*tourPhase(t)))*.108:0}
let lastShow=-.03;

function swingBy(o,a,k=1){return sin(a*4.326*k)*exp(-.38*a*k)}
function update(t){
 time=t;
 if(started>=0&&(t-started)*SPEED>=4){season=nextSeason();started=-99;if(queued){queued=false;activate(order.find(o=>verbOf(o)==='season')?.id,t)}}
 if(touring&&show){for(const [at,id] of show.list)for(let lap=max(0,floor(lastShow/show.len));lap<=floor(t/show.len);lap++){const a=lap*show.len+at;if(a>lastShow&&a<=t)activate(id,a)}lastShow=t}
 U.source.value=season;U.nextS.value=nextSeason();
 const step=started>=0?clamp((t-started)*SPEED,0,4):-1;
 U.phase.value=step;U.time.value=t;U.flowT.value=t*CFG.water.flowSpeed;U.driftT.value=t*CFG.drift.speed;U.bellHit.value=t-bellHitAt;
 sky();
 const A=U.traitA.value,B=U.traitB.value,show1=i=>A.getComponent(i)>0||step>=0&&B.getComponent(i)>0;
 petalMeshes.forEach(o=>o.visible=show1(0));leafMeshes.forEach(o=>o.visible=show1(o.userData.trait)||o.userData.trait===3&&(S[season].like==='winter'||step>=0&&S[nextSeason()].like==='winter'));
 const y=.028*sin(t*1.21)*CFG.water.bob;U.boatY.value=y;boat.position.y=y;
 poseMoon=false;for(const o of order)move(o,t);
 lampModels.forEach(({o,ord,group,n})=>{
  const a=(t-group.hit)*tempoOf(group)-.19*ord,k=ampOf(group);
  o.rotation.z=.113*sin(t*1.76+n*.89)+(a>0?.32*k*sin(a*8.9)*exp(-a*2.5):0);
  o.rotation.x=.074*cos(t*1.21+n);o.scale.setScalar(1+.3*k*exp(-sq((a-.167)/.116)))
 });
 lamps(t);place(t)
}
const pulseJ=t=>smooth(0,.08,t)*exp(-max(0,t)*3.8),windowJ=d=>1-smooth(0,.15,d)*(1-smooth(1.65,1.91,d));
const seqOf=(g,i,t)=>(verbOf(g)==='chain'||g.type==='lanterns')&&g.hit>-80?pulseJ((t-g.hit)*tempoOf(g)-.19*i):0;
const halo=V(1,1,1);
function lamps(t){
 const t2=LK.steadyLight?1:1,p=U.phase.value,k=smooth(.8,3.6,p),L=col(U.lampA.value,U.lampB.value,k);
 halo.copy(L).multiplyScalar(CFG.light.glow);U.halo.value.copy(halo);
 const D=col(U.ambA.value,U.ambB.value,k);U.driftLight.value.copy(D).lerp(V(1,1,1),.4);
 for(let i=0;i<lampCount;i++){
  const q=lampInfo[i],g=q.group||q.inst;let w=q.power*q.gain,f=.749;
  if(q.role==='lantern'){const s=seqOf(g,q.ord,t),a=ampOf(g);w*=1+2.14*s*a+.043*sin(t*2.8+q.ord*1.31);f=1+s*1.44*a}
  if(q.role==='indoor'){const on=verbOf(g)==='blink'?t-g.hit:99;w*=.024+.976*windowJ(on-.44);f=.749*(.3+.7*abs(1-smooth(.09,.77,on)+smooth(2,2.65,on)))}
  if(q.role==='lamp'&&verbOf(g)==='blink'){const on=t-g.hit;w*=.05+.95*windowJ(on);f*=.2+.8*windowJ(on)}
  if(q.role==='lamp'&&verbOf(g)==='flare'){const s=pulseJ((t-g.hit)*tempoOf(g)*.7);w*=1+1.9*s*ampOf(g);f*=1+.9*s}
  lights[i].w=w;flareArr[i]=f
 }
 for(const o of order)o.aux=o.type==='house'?(o.eaveSeq||[]).reduce((s,[g,i],n)=>s+(n?.15:.221)*seqOf(g,i,t),0):o.type==='pond'?o.aux:0
}
for(const o of order)if(o.type==='pond')o.aux=order.some(q=>q.type==='bridge'&&hypot(q.at.x-o.at.x,q.at.z-o.at.z)<1.2)?1:0;
// 动作库：一个词一种动法，幅度和快慢由配置调
function move(o,t){
 const verb=verbOf(o),k=ampOf(o),a=(t-o.hit)*tempoOf(o),q=o.pivot;let moving=false;
 if(o.type==='bell'){const b=o.movers[0];b.rotation.z=(verb==='ring'||verb==='swing'||verb==='shake'?.67*k*sin(10.34*a)*exp(-1.193*a):0)+.035*sin(t*1.8)}
 if(o.type==='swing'){const s=o.movers[0];s.rotation.x=(verb==='swing'?-.549*k*sin(a*4.326)*exp(-.38*a):0)+.034*sin(t*1.46);if(verb==='spin')s.rotation.y=tau*k*smooth(0,1.6,a)}
 if(o.bunny){
  const B=o.bunny,h=verb==='hop'?a:99;
  B.body.position.y=B.y+.327*k*max(0,sin(PI*clamp((h-.114)*1.84)));
  B.body.scale.y=1-.128*exp(-sq((h-.111)/.075))-.11*exp(-sq((h-.663)/.054))+.018*sin(t*3.26);
  B.body.rotation.y=-1.03-.23*sin(h*5)*exp(-h*1.7)+(verb==='spin'?tau*smooth(0,1.1,a):0);
  if(h<1.1||verb==='spin'&&a<1.2)movingUntil=max(movingUntil,t+.05);
  B.ears.forEach((e,i)=>e.rotation.z=.497+.18*i+.477*(verb==='hop'||verb==='shake'?1:0)*k*sin(a*22+i*.72)*exp(-1.87*a)+.031*sin(t*2+i));return
 }
 if(['lanterns','bell','swing','tree','pond'].includes(o.type)&&!['hop','shake','spin','sway'].includes(verb))return;
 if(o.type==='swing'&&verb==='spin')return;
 // 通用的整件动作
 const live=a>=0&&a<4;let y=0,sx=1,sy=1,rz=0,rx=0,ry=0;
 if(live&&verb==='hop'){const H=min(.6,.3*(o.tall||1)**.5)*k;y=H*max(0,sin(PI*clamp((a-.114)*1.84)))+H*.28*max(0,sin(PI*clamp((a-.69)*3.2)));sy=1-.12*k*exp(-sq((a-.111)/.075))-.1*k*exp(-sq((a-.663)/.054));sx=1+(1-sy)*.5}
 if(live&&verb==='shake')rz=.085*k*sin(a*21)*exp(-2.1*a);
 if(live&&verb==='sway'){rz=.15*k*sin(a*4.2)*exp(-.75*a);rx=.05*k*sin(a*3.1)*exp(-.8*a)}
 if(live&&verb==='spin'){ry=tau*round(max(1,k))*smooth(0,1.5,a)}
 if(live&&verb==='nod'){rx=.16*k*sin(a*6)*exp(-1.3*a)}
 if(rawCfg(o).idle==='breathe')sy*=1+.012*sin(t*2.1+o.index);
 moving=y||rz||rx||ry||sy!==1;
 if(o.shades&&(moving||o.unsettled)){settle(o,max(0,y),ry);o.unsettled=moving}
 if(o.type==='figure'){o.turning=ry;ry=0}
 q.position.set(o.origin.x,o.origin.y+y/o.size,o.origin.z);q.rotation.set(rx,ry,rz);q.scale.set(sx,sy,sx);
 if(live&&moving){movingUntil=max(movingUntil,t+.05);poseMoon=true}
}
blank.inv=new T.Matrix4();
const shift3=new T.Matrix4(),was=new T.Matrix4();
// 投影跟着零件走：把「现在的姿势」换回「画投影时的姿势」
let lastMat=null;
function bind(renderer,scene,cam,geo,mat){
 const o=this.userData.inst||blank;
 if(lastBound===o&&lastMat===mat)return;
 lastBound=o;lastMat=mat;
 const tempo=o.id?tempoOf(o):1,verb=o.id?verbOf(o):'';
 const uses=o.type==='house'?verb==='blink':o.type==='pond'?['ripple','open'].includes(verb):['steam','chain','blink'].includes(verb)||o.type==='lanterns';
 U.part.value.set(o.kind,o.yaw||0,uses?(time-o.hit)*(o.type==='house'?1:tempo):99,o.aux);U.partTint.value.copy(o.tint);U.amp.value=o.id?ampOf(o):1;U.steamRate.value=tempo;
 if(o.pivot){o.pivot.updateMatrix();shift3.copy(o.M).multiply(o.pivot.matrix).multiply(was.makeTranslation(-o.origin.x,-o.origin.y,-o.origin.z));U.partInv.value.copy(shift3).invert()}else U.partInv.value.identity();
 if(o.skin){U.skinMap.value=o.skin}if(o.skinInfo)U.skinInfo.value.copy(o.skinInfo);
 mat.uniformsNeedUpdate=true
}
world.traverse(m=>{if(m.isMesh||m.isPoints)if(m.userData.inst!==undefined||m.isMesh)m.onBeforeRender=bind});
for(const o of order)if(CFG.parts[o.id]?.color&&!['tea'].includes(o.type))o.tint=mix(V(1,1,1),hex(CFG.parts[o.id].color).multiplyScalar(1.55),.85);

let frameNum=0,previousYaw=0,previousPitch=0;
function renderScene(target,fresh=true){
 lastBound=null;
 if(fresh){
  previousYaw=yaw;previousPitch=pitch;
  U.mirror.value=-1;const R=river.visible,F=falling.visible;
  boat.scale.y=-1;boat.position.y=2*waterY-U.boatY.value;river.visible=falling.visible=false;
  gl.setRenderTarget(mirrorRT);gl.clear();if(CFG.light.reflection>.01)gl.render(world,camera);
  boat.scale.y=1;boat.position.y=U.boatY.value;river.visible=R;falling.visible=F;
 }
 U.mirror.value=1;lastBound=null;gl.setRenderTarget(mainRT);gl.clear();gl.render(world,camera);
 gl.setRenderTarget(target);gl.render(post,screenCam)
}
function draw(t){
 if(aspect!==innerWidth/innerHeight)sizing();
 update(t);poseFigures();shadeScene();
 renderScene(null,manual||abs(previousYaw-yaw)>.003||abs(previousPitch-pitch)>.003||frameNum++%3===0)
}
function projected(o,i=0){
 let [p,rad,node]=o.targets[i],pt=node?node.localToWorld(V(0,i?-1.347:-2,0)):toWorld(p,o);
 if(!node)pt.y+=boat.position.y;
 pt.project(camera);return [(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2,max(17,rad*o.size*innerHeight/extent),pt.z]
}
const touchable=()=>order.filter(o=>verbOf(o)!=='none'&&o.targets.length);
function hitAt(x,y){
 let best=1,key=null;
 for(let o of touchable()){
  const tree=o.type==='tree';
  o.targets.forEach((_,i)=>{
    let [X,Y,R,z]=projected(o,i),v=hypot(X-x,Y-y)/R;
    if(v<1){let s=v*.54+z*.63+(tree?.036:0);
     if(s<best){best=s;key=o.id}}
  })
 }
 return key
}
let pressed=null,pinch=0,tap=null;
const touches=new Map();
function span(){const [a,b]=touches.values();return max(1,hypot(a[0]-b[0],a[1]-b[1]))}
canvas.addEventListener('pointerdown',e=>{
 if(!manual)audioStart();
 canvas.setPointerCapture(e.pointerId);
 touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(touches.size>1){pinch=zoom*span();pressed=null;return}
 pressed=[e.clientX,e.clientY,dragX,dragY,false]
});
canvas.addEventListener('pointermove',e=>{
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(touches.size>1){zoom=clamp(pinch/span(),.452,1.667);return}
 if(pressed){
  let dx=e.clientX-pressed[0],dy=e.clientY-pressed[1];
  if(hypot(dx,dy)>4)pressed[4]=true;
  if(pressed[4]){dragX=pressed[2]-dx*4.34/innerWidth;dragY=clamp(pressed[3]+dy*1.72/innerHeight,-.24,.744)}
 }else canvas.style.cursor=hitAt(e.clientX,e.clientY)?'pointer':'grab'
});
canvas.addEventListener('pointerup',e=>{
 touches.delete(e.pointerId);
 if(pressed&&!pressed[4]){
  let name=hitAt(e.clientX,e.clientY);if(name)activate(name);
  else if(tap&&time-tap[0]<.36&&hypot(e.clientX-tap[1],e.clientY-tap[2])<30)dragX=dragY=0,zoom=1;
  tap=name?null:[time,e.clientX,e.clientY]
 }
 pressed=null
});
canvas.addEventListener('pointercancel',e=>{pressed=null;touches.delete(e.pointerId)});
canvas.addEventListener('wheel',e=>{zoom=clamp(zoom*exp(e.deltaY*.00086),.526,1.667)},{passive:true});
canvas.addEventListener('dblclick',e=>{if(!hitAt(e.clientX,e.clientY))dragX=dragY=0,zoom=1});
canvas.addEventListener('webglcontextlost',()=>{window.KIT_LOST=true});
show=schedule();
