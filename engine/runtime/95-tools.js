// 给检查、预览、导出用的入口。平时打开网页用不到这一段。
if(manual){
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
 const snap=(type='image/png',q)=>canvas.toDataURL(type,q);
 const reset=()=>{started=-99;queued=false;lastShow=-.03;for(const o of order)o.hit=-90;bellHitAt=-90;movingUntil=-1;shadowSeason=-1;cues.length=0;dragX=dragY=0;zoom=1;focus=null;time=0};
 window.KITAPI={draw,activate,snap,reset,
  lost:()=>gl.getContext().isContextLost()||!!window.KIT_LOST,
  season:n=>{reset();season=n},orbit:(x,y=0,z=1)=>{dragX=x;dragY=y;zoom=z},focus:f=>focus=f,
  state:()=>({season,time,started,queued,zoom,dragX,dragY,yaw,pitch,extent,size:[widthPx,heightPx],hits:Object.fromEntries(order.map(o=>[o.id,o.hit]))}),
  parts:()=>order.map(o=>({id:o.id,type:o.type,verb:verbOf(o),sound:soundOf(o),at:o.at.toArray(),size:o.size,yaw:o.yaw,tall:o.tall||0,flat:!!o.flat,targets:o.targets.length,feet:o.feet.map(f=>f.poly?{poly:f.poly.map(p=>{const q=toWorld(p,o);return [q.x,q.z]})}:{at:f.at||[o.at.x,o.at.z],r:f.r*(f.at?1:o.size)})})),
  hits:()=>Object.fromEntries(touchable().map(o=>[o.id,o.targets.slice(0,40).map((_,i)=>{const p=projected(o,i);return [...p,hitAt(p[0],p[1])]})])),
  info:()=>({lamps:lampCount,lampDropped,blooms:blooms.length,rim:base.rim(96),xmin:base.xmin,xmax:base.xmax,triangles:(()=>{let n=0;world.traverse(m=>{if(m.isMesh&&m.geometry.index)n+=m.geometry.index.count/3*(m.count||1)});return round(n)})()}),
  show:()=>show,cues:()=>cues.slice(),mixdown,
  tour(on){touring=on;lastShow=-.03},
  // 把时间快进到 t，不出画：导出视频断了能从半截接上
  seek(t){reset();const k=1/30;for(let q=0;q<t;q+=k)update(q)},
  lens:()=>show.len,
  // 重画用的六个机位：只留要重画的那组东西，出一张彩图、一张深度图和它的投影矩阵
  async plate(g,i){
   const SH={house:[[5.335,1.59,-.09,4.94,-PI/2+.374,.566],[5.335,1.802,-.09,5.38,.374,.422],[5.335,1.59,-.09,5.42,2.596,.564],[5.335,1.785,-.09,5.663,-2.596,.475]],tea:[[-5.826,.125,.09,4.46,-.04,1.39],[-5.75,.315,.05,3.38,-1.188,.566]]}[g][i],o=order.find(o=>o.type===g);if(!o||!SH)return null;
   reset();season=max(0,S.findIndex(s=>s.like==='spring'));U.bare.value=1;update(0);boat.position.y=0;U.boatY.value=0;
   const near=q=>q===o||g==='tea'&&q.type==='rabbit'&&q.at.distanceTo(o.at)<2.6*o.size,off=[];
   for(const c of boat.children){const q=order.find(k=>k.holder===c),keep=q?near(q):g==='tea'&&c.isGroup;if(!keep&&c.visible){off.push(c);c.visible=false}}
   for(const L of lampModels)if(L.o.visible){off.push(L.o);L.o.visible=false}
   const R=river.visible,F=falling.visible;river.visible=falling.visible=false;for(const c of [lightsGlow,...steams])c.visible=false;
   const [x,y,z,e,h,b]=SH,at=V(x,y,z).applyMatrix4(o.M),k=o.size,dir=V(sin(h)*cos(b),sin(b),cos(h)*cos(b)).applyAxisAngle(up,o.yaw);
   yaw=h+o.yaw;pitch=b;U.yaw.value=yaw;U.pitch.value=pitch;const ex=e*k;camera.position.copy(at).addScaledVector(dir,42);camera.lookAt(at);camera.left=camera.bottom=-ex/2;camera.right=camera.top=ex/2;camera.updateProjectionMatrix();camera.updateMatrixWorld();U.extent.value=ex;
   shadowSeason=-1;shadeScene();const W=2048,rt=new T.WebGLRenderTarget(W,W,{samples:4}),flat=new T.WebGLRenderTarget(W,W),px=new Uint8Array(W*W*4),shot=async()=>{const c=new OffscreenCanvas(W,W),im=new ImageData(W,W);for(let r=0;r<W;r++)im.data.set(px.subarray((W-1-r)*W*4,(W-r)*W*4),r*W*4);c.getContext('2d').putImageData(im,0,0);return await c.convertToBlob({type:'image/png'})};
   const keepW=widthPx,keepH=heightPx;U.mirror.value=1;U.height.value=W;U.aspect.value=1;lastBound=null;gl.setRenderTarget(rt);gl.setClearColor(new T.Color().setRGB(22/255,33/255,48/255,T.LinearSRGBColorSpace),1);gl.clear();gl.render(world,camera);gl.readRenderTargetPixels(rt,0,0,W,W,px);for(let j=3;j<px.length;j+=4)px[j]=255;const color=await shot();
   world.overrideMaterial=new T.ShaderMaterial({uniforms:{...U,unit:{value:k}},side:T.DoubleSide,vertexShader:plantVert,fragmentShader:common+'uniform float unit;varying vec4 data;varying vec3 tex;varying float chill;void main(){if(chill<.01)discard;if(tex.z>.5&&silk(floor(tex.z-.5),tex.xy).a<.425&&data.x!=35.&&data.x!=5.&&data.x!=53.&&data.x!=54.)discard;float d=.5+(42.-(.1+109.9*gl_FragCoord.z))/8./unit;gl_FragColor=vec4(d,data.x/255.,0.,1.);}'});
   lastBound=null;gl.setRenderTarget(flat);gl.setClearColor(0,0);gl.clear();gl.render(world,camera);gl.readRenderTargetPixels(flat,0,0,W,W,px);for(let j=0;j<px.length;j+=4)if(!px[j+3])px[j]=px[j+1]=px[j+2]=0;for(let j=3;j<px.length;j+=4)px[j]=255;const depth=await shot();
   world.overrideMaterial.dispose();world.overrideMaterial=null;gl.setRenderTarget(null);rt.dispose();flat.dispose();
   const M=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.M).elements,row=(r,s)=>[0,1,2,3].map(c=>M[c*4+r]*s),local=dir.clone().applyAxisAngle(up,-o.yaw),T0=V().setFromMatrixPosition(o.M);
   off.forEach(c=>c.visible=true);river.visible=R;falling.visible=F;for(const c of [lightsGlow,...steams])c.visible=true;U.bare.value=0;U.height.value=keepH;U.aspect.value=aspect;shadowSeason=-1;
   return {color,depth,axis:[...row(0,.5),...row(1,-.5),local.x,local.y,local.z,(dir.dot(T0)-dir.dot(at))/k]}
  },
  // 每个零件各染一种纯色，量它露出来多少、被挡多少
  mask(ids){
   const paintIn=k=>new T.ShaderMaterial({vertexShader:plantVert,uniforms:{...U,tag:{value:k}},side:T.DoubleSide,fragmentShader:common+'uniform float tag;uniform sampler2D skinMap;varying vec4 data;varying vec3 tex;varying float chill;void main(){if(chill<.01)discard;if(data.x==51.){if(texture2D(skinMap,tex.xy).a<.5)discard;}else if(tex.z>.5&&silk(floor(tex.z-.5),tex.xy).a<.426&&(data.x<32.||data.x==38.||data.x==41.))discard;gl_FragColor=vec4(tag/255.,0.,0.,1.);}'});
   const kept=new Map(),w=widthPx,h=heightPx,rt=new T.WebGLRenderTarget(w,h,{samples:0}),px=new Uint8Array(w*h*4),count=()=>{gl.readRenderTargetPixels(rt,0,0,w,h,px);const c={};for(let i=0;i<px.length;i+=4)if(px[i+3])c[px[i]]=(c[px[i]]||0)+1;return c};
   const sprites=[lightsGlow,...steams,river,falling];sprites.forEach(o=>o.visible=false);
   const mats=new Map();world.traverse(o=>{if(!o.isMesh)return;kept.set(o,[o.material,o.onBeforeRender]);const k=o.userData.inst?.index||255;if(!mats.has(k))mats.set(k,paintIn(k));o.material=mats.get(k)});
   U.mirror.value=1;lastBound=null;gl.setRenderTarget(rt);gl.clear();gl.render(world,camera);const all=count(),out={};
   for(const o of order){if(ids&&!ids.includes(o.id))continue;const off=[];for(const q of order)if(q!==o){if(q.holder.visible)off.push(q);q.holder.visible=false}const stray=boat.children.filter(c=>!order.some(q=>q.holder===c)&&c.visible);stray.forEach(c=>c.visible=false);lastBound=null;gl.clear();gl.render(world,camera);const alone=count()[o.index]||0;off.forEach(q=>q.holder.visible=true);stray.forEach(c=>c.visible=true);out[o.id]=[all[o.index]||0,alone]}
   gl.setRenderTarget(null);for(const [o,[a,b]] of kept){o.material=a;o.onBeforeRender=b}sprites.forEach(o=>o.visible=true);rt.dispose();for(const m of mats.values())m.dispose();lastBound=null;return out
  }};
}else{
 let start;
 const live=now=>{start??=now;draw((now-start)/1000);requestAnimationFrame(live)};
 requestAnimationFrame(live)
}
