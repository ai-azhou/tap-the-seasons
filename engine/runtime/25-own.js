// 用户自己的东西：一张八个方向的转身图，或者一个 .glb 模型。
const figures=[],pendingSkins=[];
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
// 贴地的是哪几块：只看最低 8% 那一薄层，分开的脚各算一块，最多四块。手和武器伸得再宽也不算
function soles(P,I,h,size){
 const top=h*.08,W=max(size[0],size[2]),n=64,c=W/n*1.0001,G=new Uint8Array(n*n),put=(x,z)=>{const i=floor(x/c+n/2),j=floor(z/c+n/2);if(i>=0&&j>=0&&i<n&&j<n)G[j*n+i]=1};
 for(let t=0;t<I.length;t+=3){
  const [A,B,D]=[0,1,2].map(k=>I[t+k]*3);if(min(P[A+1],P[B+1],P[D+1])>top)continue;
  const u=[P[B]-P[A],P[B+1]-P[A+1],P[B+2]-P[A+2]],w=[P[D]-P[A],P[D+1]-P[A+1],P[D+2]-P[A+2]],area=.5*hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]),m=min(48,max(2,ceil(sqrt(area)/c*2)));
  for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const a=i/m,b=j/m;if(P[A+1]+u[1]*a+w[1]*b<=top)put(P[A]+u[0]*a+w[0]*b,P[A+2]+u[2]*a+w[2]*b)}
 }
 // 连在一起的算一块，隔着一两格的小缝也算连着
 const id=new Int16Array(n*n).fill(-1),list=[];
 for(let s0=0;s0<n*n;s0++)if(G[s0]&&id[s0]<0){const q=[s0],cells=[];id[s0]=list.length;while(q.length){const k=q.pop(),x=k%n,y=floor(k/n);cells.push([(x+.5-n/2)*c,(y+.5-n/2)*c]);for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=n||Y>=n)continue;const m=Y*n+X;if(G[m]&&id[m]<0){id[m]=list.length;q.push(m)}}}list.push(cells)}
 list.sort((a,b)=>b.length-a.length);
 return list.filter(g=>g.length>max(1,list[0].length*.05)).slice(0,4).map(g=>{
  // 套一个最小的方框，斜着站的也贴得住
  let best=null;for(let d=0;d<90;d+=6){const t=d*PI/180,cs=cos(t),sn=sin(t);let a=1e9,b=-1e9,e=1e9,f=-1e9;for(const [x,z] of g){const u=x*cs-z*sn,w=x*sn+z*cs;a=min(a,u);b=max(b,u);e=min(e,w);f=max(f,w)}const S=(b-a+c)*(f-e+c);if(!best||S<best.S-1e-9)best={S,t,u:(a+b)/2,w:(e+f)/2,hx:(b-a+c)/2,hz:(f-e+c)/2}}
  const cs=cos(best.t),sn=sin(best.t);return {x:best.u*cs+best.w*sn,z:-best.u*sn+best.w*cs,hx:best.hx,hz:best.hz,turn:best.t}
 })
}
kinds.figure=(id,cfg)=>{
 const m=KIT.meta['figure_'+cfg.image];if(!m||!KIT.images['figure_'+cfg.image])return;
 const h=cfg.height||1,o=open(id,'figure',cfg,[0,0,0],{kind:8}),W=h/m.tall,S2=W/2; // 一格图的边长换成场景里的长度
 o.spread=[max(.12,m.foot*W*.5),max(.1,m.foot*W*.36)];o.lifted=cfg.lift>.05;o.soles=(m.feet||[[0,0,m.foot*.42,m.foot*.3]]).map(([x,z,hx,hz])=>({x:x*W,z:z*W,hx:hx*W,hz:hz*W,turn:0}));o.paws=m.paws?{...m.paws,W}:null;
 const k=o.size;start(id);const y0=-(1-m.ground)*W;
 // 立牌：一格图的四角，落脚线压在地面上
 grid(1,1,(u,w)=>[(u-.5)*W,y0+w*W,0],0xffffff,51,0,[0,0,0]);
 end();
 const g=batches[id].children[0].geometry,a=g.attributes.pattern;for(let i=0;i<a.count;i++)a.setXYZ(i,g.attributes.meta.getY(i),g.attributes.meta.getZ(i),0);
 o.skinInfo=new T.Vector4(0,o.spread[1]*.85,o.at.y,h*k);
 const side=QUALITY.dpr>1.2?768:512;
 o.rt=new T.WebGLRenderTarget(side,side,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});o.skin=o.rt.texture;
 o.flow=m.flow?{n:m.flow.n,d:new Int8Array(bytes(m.flow.data).buffer),k:m.flow.k}:null;o.tall=h;
 o.reverse=!!cfg.reverse;
 aim([0,h*.5,0],max(.22,h*.42));foot({r:max(...o.spread)/k*k});o.bounds=[V(0,h,0),V(-W*.4,h*.5,0),V(W*.4,h*.5,0)];o.top=h;figures.push(o)
};
// 两格之间按位移图互相变过去，再交叉淡化，转起来不会一格一格地跳
let morph=null;
function makeMorph(){
 const n=40,P=[],I=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(i/n,j/n,0);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);
 const u={sheet:{value:null},field:{value:null},which:{value:0},pair:{value:0},amount:{value:0},weight:{value:1},reach:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`uniform sampler2D field;uniform float pair,amount,reach;varying vec2 at;void main(){at=position.xy;vec2 d=(texture2D(field,vec2((position.x*.96+.02+pair)/16.,position.y*.96+.02)).rg-128./255.)*255./127.*reach;vec2 q=position.xy+d*amount;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}`,
  fragmentShader:`uniform sampler2D sheet;uniform float which,weight;varying vec2 at;void main(){vec2 c=(vec2(mod(which,4.),floor(which/4.))+clamp(at,.003,.997))/vec2(4.,2.);vec4 t=texture2D(sheet,c);gl_FragColor=vec4(t.rgb*t.a,t.a)*weight;}`});
 const s=new T.Scene(),mesh=new T.Mesh(g,m);mesh.frustumCulled=false;s.add(mesh);return {s,u}
}
function poseFigures(force=false){
 for(const o of figures){
  let v0=((yaw-o.yaw-(o.turning||0))/(tau/8)*(o.reverse?-1:1)%8+8)%8;
  const still=!force&&abs(v0-(o.seen??-9))<.004;if(!still)o.seen=v0;if(o.paws&&o.shades)settle(o,o.up||0,0);if(still)continue;
  morph??=makeMorph();const {s,u}=morph,a=floor(v0)%8,b=(a+1)%8,t=v0-floor(v0),w=smooth(.22,.78,t);
  const last=gl.getRenderTarget();gl.setRenderTarget(o.rt);gl.clear();
  u.sheet.value=o.sheet;u.field.value=o.field;u.reach.value=o.flow?o.flow.k:0;
  for(const [cell,pair,amount,weight] of [[a,a*2,t,1-w],[b,a*2+1,1-t,w]])if(weight>.001){u.which.value=cell;u.pair.value=pair;u.amount.value=amount;u.weight.value=weight;gl.render(s,screenCam)}
  gl.setRenderTarget(last)
 }
}
function readyFigures(load){
 for(const o of figures){
  o.sheet=load('figure_'+o.cfg.image);
  const n=o.flow?.n||2,d=new Uint8Array(n*16*n*4).fill(128);
  // 16 张小位移图横着排：第 i 对的去和回
  if(o.flow)for(let p=0;p<16;p++)for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<2;c++)d[((y*n*16)+(p*n+x))*4+c]=o.flow.d[(p*n*n+y*n+x)*2+c]+128;
  const f=new T.DataTexture(d,n*16,n,T.RGBAFormat);f.minFilter=f.magFilter=T.LinearFilter;f.needsUpdate=true;o.field=f
 }
}
kinds.glb=(id,cfg)=>{
 const key='glb_'+cfg.model,m=KIT.meta[key];if(!m||!KIT.models[key])return;
 const h=cfg.height||1,o=open(id,'glb',cfg,[0,0,0],{kind:9});
 const raw=bytes(KIT.models[key]),B=raw.buffer,n=m.vertices,q=new Int16Array(B,0,n*3),N=new Int8Array(B,m.at.normal,n*3),uv=new Uint16Array(B,m.at.uv,n*2),I=new Uint32Array(B,m.at.index,m.indices);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),T3=new Float32Array(n*3).fill(0),C1=new Float32Array(n*3).fill(1),D=new Float32Array(n*4),R=new Float32Array(n*4),k=h/m.size[1];
 for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=q[i*3+c]/32767*m.scale[c]*k+(m.offset[c])*k;NN[i*3+c]=N[i*3+c]/127}T3[i*3]=uv[i*2]/65535;T3[i*3+1]=uv[i*2+1]/65535;D[i*4]=50;R[i*4+3]=.5}
 const g=new T.BufferGeometry();for(const [name,a,d] of [['position',P,3],['normal',NN,3],['pattern',T3,3],['tint',C1,3],['meta',D,4],['root',R,4]])g.setAttribute(name,new T.BufferAttribute(a,d));g.setIndex(new T.BufferAttribute(I,1));
 const b=new T.Group();o.body.add(b);batches[id]=b;own(new T.Mesh(g,undefined),o,b);
 o.spread=[m.size[0]*k*.5*(cfg.size??1),m.size[2]*k*.5*(cfg.size??1)];o.lifted=cfg.lift>.05;o.skinInfo=new T.Vector4(0,0,o.at.y,h*o.size);o.soles=soles(P,I,h,m.size.map(v=>v*k));o.skinKey=key;o.tall=h;o.top=h;
 const X=m.size[0]*k/2,Z=m.size[2]*k/2;foot({poly:[[-X*.92,-Z*.92],[X*.92,-Z*.92],[X*.92,Z*.92],[-X*.92,Z*.92]].map(([x,z])=>V(x,0,z))});
 o.bounds=[V(-X,h,-Z),V(X,h,Z),V(-X,h,Z),V(X,h,-Z),V(-X,0,-Z),V(X,0,Z),V(-X,0,Z),V(X,0,-Z)];aim([0,h*.5,0],max(.2,hypot(X,h*.5)*.8));
 if(cfg.glow){o.glowAt=lampLight([0,h*(cfg.glowAt??.95),0],cfg.glow,{role:'lamp'})}
};
function readyModels(img){for(const o of order)if(o.skinKey){const t=new T.Texture(img[o.skinKey]);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;o.skin=t}}
