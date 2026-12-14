// 天、水、倒影、光带、飘落物，还有最后一道画面处理。
const mainRT=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:QUALITY.samples});
const mirrorRT=new T.WebGLRenderTarget(1,1);
const post=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
uni('look',V(0,2,0));
uni('plate',mainRT.texture);uni('depths',mainRT.depthTexture);uni('reflection',mirrorRT.texture);
const aroundBase=`
uniform vec4 hull;uniform vec2 beamScale;uniform sampler2D outlineMap;
uniform float flowT,flowWide,flowGain;uniform vec4 driftA,driftB;
#define drifting(i) mix(driftA[i],driftB[i],late())
// 底座在 x 处有多宽：船用算式，别的底座查轮廓表
float beamAt(float x,float side,float B,float e){
 float f=sat((x-hull.y)/(hull.z-hull.y));
 if(hull.x<.5)return B*beamScale.y*pow(max(.0,sin(3.14159*f*.917)),e);
 vec2 t=texture2D(outlineMap,vec2(f,.5)).rg;return side>0.?t.x:t.y;
}
`;
const skyFrag=common+aroundBase+`
uniform vec3 look,skyTop,skyLow,skyGlow,waterTint,waterAdd,flowColor,moonTint;
uniform vec4 moonAt;uniform vec2 mirrorMix;
uniform float starGain,haze,ripples,grainGain,vignetteGain,blurGain,exposure,contrast,saturation;
uniform sampler2D plate,depths,reflection,moonMap;
varying vec2 st;
float starsAt(vec2 point,float scale){
 vec2 cell=point*scale;
 vec3 s=texture2D(noiseMap,(floor(cell)+.5)/512.).rgb;
 vec2 d=fract(cell)-.6*(s.xy-.5)-.5;
 return pow(s.z,4.)*exp(-dot(d,d)*(80.+s.y*110.));
}
float cloud(vec2 q){
 vec2 f=fract(q);f=f*f*(3.-2.*f);
 return n(floor(q)+f+.5);
}
vec3 night(vec2 uv){
 vec2 q=(uv-.5)*vec2(aspect,1.);
 vec2 pos=q*extent;
 float coverage=smoothstep(.4,-.51,q.y);
 vec3 sky=skyTop;
 sky+=skyLow*exp(-sq(q.y-.02)*9.);
 vec2 air=mat2(.73,-.685,.685,.73)*q;
 air+=vec2(.07*cloud(q*6.1),.05*cloud(air*9.2));
 float fog=.457*cloud(4.*air+vec2(12.,.006*time))+.273*cloud(q*9.1)+.198*cloud(air*19.)+.072*cloud(q*54.);
 float leftGlow=exp(-dot(q+vec2(.42,-.06),q+vec2(.42,-.06))*2.3);
 sky+=skyGlow*leftGlow*(.629+fog*.81)*haze+.043*(fog-.51)*haze;
 vec2 moon=(uv-moonAt.xy)*vec2(aspect,1.)/max(moonAt.z,.001);
 float m=length(moon);
 vec3 maria=texture2D(moonMap,moon*vec2(29.94,-29.94)+.5).rgb;
 float disc=1.-smoothstep(.01583,.01667,m);
 if(moonAt.z>.01){
  sky+=moonTint*vec3(.289,.263,.236)*(.215*exp(-m*23.)+.166*exp(-m*62.)+.178*exp(-abs(m-.0163)*236.))*(1.-.85*moonAt.w);
  sky+=moonTint*moonAt.w*(.12*exp(-m*7.)+.16*exp(-m*24.)+.16*exp(-max(0.,m-.0158)*150.));
  disc=mix(disc,1.-smoothstep(.0145,.0178,m),moonAt.w);
  sky=mix(sky,moonTint*mix(maria*vec3(.789,.777,.749)+vec3(.293,.294,.295),vec3(1.12,1.1,1.02)-.12*smoothstep(.004,.016,m),moonAt.w),disc);
 }
 float starlight=.164*starsAt(q,43.)+.227*starsAt(q+vec2(.28,.1),92.)+.12*starsAt(q,177.);
 sky+=vec3(.84,.871,1.)*starlight*(1.-.75*coverage)*starGain;
 sky=mix(sky,sky*waterTint+waterAdd,coverage);
 float ny=pos.y/sin(pitch)+((look.y+.71)*cos(pitch))/sin(pitch);
 vec2 w=vec2(pos.x*cos(yaw)-ny*sin(yaw),-pos.x*sin(yaw)-ny*cos(yaw))+look.xz;
 vec2 ripple=vec2(cloud(w*vec2(1.55,6.2)+time*.204),cloud(w*vec2(2.05,12.3)-time*.204))-.5;
 vec2 r=uv+(ripple*vec2(.00087,.00147)+vec2(0.,.000217*sin(42.*w.y+time*1.48+sin(w.x*3.8))))*ripples;
 vec2 dw=vec2(.00039/aspect,.000261);
 vec4 refl=texture2D(reflection,r)*.39;
 refl+=.1525*(texture2D(reflection,r+dw)+texture2D(reflection,r-dw));
 dw.x=-dw.x;
 refl+=.1525*(texture2D(reflection,r+dw)+texture2D(reflection,r-dw));
 sky=mix(sky,sky*mirrorMix.x+refl.rgb*vec3(.254,.253,.256)*mirrorMix.y,refl.a*sat(mirrorMix.y*3.));
 if(flowGain>.004){
  // 光带铺在和倒影同一张水面上，从前面流过来，绕过底座，在后面合起来
  vec2 wf=vec2(w.x/hull.w,w.y);float bank=sign(w.y);
  float beam=beamAt(w.x,bank,3.08,.64);
  float trail=smoothstep(6.73,9.35,abs(wf.x));
  float dist=(abs(w.y)-beam-.012)/flowWide;
  float axis=w.x-.667*flowT;
  float bend=.198*sin(w.x*1.36+bank*.6-.318*flowT)+.075*cos(w.x*2.19+bank*.97-.391*flowT);
  float bankDist=mix(dist-.351+bend*.717,abs(w.y)/flowWide*.487-.743+bend,trail);
  float seam=smoothstep(6.87,8.31,abs(wf.x));
  float lateral=mix(bankDist*bank,w.y/flowWide*.323+.126*sin(.71*w.x-.261*flowT),seam);
  vec2 flow=vec2(fract((axis+bank*(1.-seam))*.0332),.485+lateral*.409);
  flow.x=1.-abs(2.*flow.x-1.);
  flow+=ripple*.00137;
  vec3 dust=texture2D(wakeMap,clamp(flow,.001,.999)).rgb;
  float rippleLight=pulse(bellHit-.064*(8.9+w.x));
  float fading=(1.-smoothstep(.23,.485,abs(flow.y-.5)))*mix(1.,.62,trail);
  float sign2=bank*(1.-seam);
  float breaks=.119+.867*smoothstep(-.76,.407,sin(w.x*1.624+sign2*2.87-flowT*.416)+.66*cos(axis*2.361+sign2));
  sky+=dust*flowColor*vec3(1.051,.973,.871)*fading*breaks*(.924+rippleLight*2.)*flowGain;
  sky+=flowColor*vec3(.082,.041,.016)*exp(-sq(bankDist*3.28))*breaks*(1.-.65*trail)*flowGain;
 }
 sky+=.012*ripple.y*coverage*min(3.,ripples);
 float noise=n(gl_FragCoord.xy*1.5)-.5;
 return sky+.022*noise*grainGain;
}
void main(){
 vec4 col=texture2D(plate,st);
 vec3 result=col.rgb;
 if(col.a<.999)result+=night(st)*(1.-col.a);
 if(col.a>.01){
   float z=texture2D(depths,st).x;float shade=0.;
   vec2 d=vec2(.00031,.000079);
   for(int i=0;i<12;i++){
    d=mat2(-.738,.675,-.675,-.738)*d;
    vec2 uv=st+d*vec2(1./aspect,1.)*(float(i)*3.1+1.);
    float dz=(z-texture2D(depths,uv).x)*110.;
    shade+=smoothstep(.009,.052,dz)*(1.-smoothstep(.15,.59,dz));
   }
   result*=1.-min(.395,shade*.054)*col.a;
   float blur=smoothstep(.395,.462,z);
   if(blurGain<1.02){
    vec2 k=vec2(1./aspect,1.)*(.003+.00087*blur*height)/height;
    vec4 b=(texture2D(plate,st+k)+texture2D(plate,st-k)+texture2D(plate,st+vec2(-k.x,k.y))+texture2D(plate,st+vec2(k.x,-k.y)))*.25;
    result=mix(result,b.rgb,blur*.278*b.a*blurGain);
   }else{
    // 景深调大：清楚的一带在正中，离得越近越远都慢慢虚掉
    float away=sat(abs(z-.3818)*110./9.-.16);float R=(blurGain-1.)*.0052*away+.00087*blur;
    vec4 b=vec4(result,1.);float ww=1.;
    for(int i=0;i<22;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/22.);vec2 o=st+vec2(cos(a)/aspect,sin(a))*q*R;vec4 s=texture2D(plate,o);float far=sat(abs(texture2D(depths,o).x-.3818)*110./9.-.16);float k=s.a*smoothstep(.0,.12,far+.02);b.rgb+=s.rgb*k;ww+=k;}
    result=mix(result,b.rgb/ww,smoothstep(.0003,.0012,R));
   }
   result+=.013*(n(gl_FragCoord.xy)-.5)*grainGain;
 }
 float vignette=dot(st-.5,st-.5);
 result*=1.016-.371*vignette*vignetteGain;
 if(grainGain>1.001)result+=(n(gl_FragCoord.xy+vec2(floor(time*24.)*37.,floor(time*24.)*91.))-.5)*.03*(grainGain-1.);
 if(abs(exposure-1.)+abs(contrast-1.)+abs(saturation-1.)>.002){
  result*=exposure;
  result=(result-.18)*contrast+.18;
  result=mix(vec3(dot(result,vec3(.2126,.7152,.0722))),result,saturation);
  float peak=max(max(result.r,result.g),result.b);if(peak>.86)result*=(.86+.14*(1.-exp(-(peak-.86)/.14)))/peak;
 }
 gl_FragColor=vec4(result,1.);
}`;
// 按每一季的配置，算出这一刻天、水、灯该是什么颜色
const S=CFG.seasons,LK=CFG.look;
const col=(a,b,t)=>a.clone().lerp(b,t);
const seasonVec=S.map(s=>({
 sky:V(...s.skyV),low:V(...s.lowV),glow:V(...s.glowV),water:V(...s.waterV),waterAdd:V(...s.waterAddV),flow:V(...s.flowV),moon:V(...s.moonV),
 amb:V(...s.ambV),key:V(...s.keyV),lamp:V(...s.lampV),fill:V(...s.fillV),pool:V(...s.poolV),
 trait:new T.Vector4(s.like==='spring'?1:0,s.like==='summer'?1:0,s.like==='autumn'?1:0,s.snow),
 leaf:new T.Vector4(...(s.leafV||[0,0,0]),s.leafV?1:0),ground:new T.Vector4(...(s.groundV||[0,0,0]),s.groundV?1:0),
 drift:new T.Vector4(...['petal','firefly','leaf','snow'].map(k=>k===s.drift?1:0)),stars:s.starGain,sun:s.sun,flowGain:s.flowGain,moonSize:s.moonSize,mirror:s.mirror,sunlit:s.steady?.49:.74
}));
for(const k of ['skyTop','skyLow','skyGlow','waterTint','waterAdd','flowColor','moonTint','poolMul','windowLitTint','keyDir','ambA','ambB','keyA','keyB','lampA','lampB','fillA','fillB'])uni(k,V(1,1,1));
for(const k of ['traitA','traitB','leafA','leafB','groundA','groundB','driftA','driftB'])uni(k,new T.Vector4(0,0,0,0));
uni('moonAt',new T.Vector4(.15,.84,1,0));uni('mirrorMix',new T.Vector2(.49,1));
uni('starGain',1);uni('haze',LK.haze);uni('ripples',CFG.water.ripple);uni('grainGain',CFG.finish.grain);uni('vignetteGain',CFG.finish.vignette);uni('blurGain',CFG.finish.depthBlur);
uni('exposure',CFG.finish.exposure);uni('contrast',CFG.finish.contrast);uni('saturation',CFG.finish.saturation);
uni('flowT',0);uni('flowWide',CFG.water.flowWidth);uni('flowGain',CFG.water.flow);
uni('shadowSoft',CFG.light.shadowSoft);uni('shadowDeep',CFG.light.shadow);uni('translucent',CFG.light.translucency);
uni('hull',new T.Vector4(base.kind,base.xmin,base.xmax,base.kind?(base.xmax-base.xmin)/16.1:base.L));uni('beamScale',new T.Vector2(1,base.kind?1:base.W));
{
 const n=256,d=new Uint16Array(n*4);
 if(base.kind)for(let i=0;i<n;i++){d[i*4]=T.DataUtils.toHalfFloat(base.top[i]);d[i*4+1]=T.DataUtils.toHalfFloat(base.low[i])}
 const t=new T.DataTexture(d,n,1,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;uni('outlineMap',t)
}
function sky(){
 const a=seasonVec[season],b=seasonVec[nextSeason()],p=U.phase.value,t=smooth(2.88,4,p),t2=CFG.look.steadyLight?t:smooth(.7,4,p);
 U.skyTop.value.copy(a.sky).lerp(b.sky,t2);U.skyLow.value.copy(a.low).lerp(b.low,t2);U.skyGlow.value.copy(a.glow).lerp(b.glow,t2);
 U.waterTint.value.copy(a.water).lerp(b.water,t2);U.waterAdd.value.copy(a.waterAdd).lerp(b.waterAdd,t2);U.moonTint.value.copy(a.moon).lerp(b.moon,t2);
 U.flowColor.value.copy(a.flow).lerp(b.flow,t);U.poolMul.value.copy(a.pool).lerp(b.pool,t);U.windowLitTint.value.set(1,1,1);
 U.starGain.value=lerp(a.stars,b.stars,t2);U.flowGain.value=CFG.water.flow*lerp(a.flowGain,b.flowGain,t);
 U.mirrorMix.value.set(LK.steadyLight?.49:lerp(a.sunlit,b.sunlit,t2),lerp(a.mirror,b.mirror,t2));
 U.moonAt.value.x=LK.moonX==='auto'?lerp(.155,.125,smooth(.74,1.58,aspect)):LK.moonX;U.moonAt.value.y=LK.moonY==='auto'?.839:LK.moonY;
 U.moonAt.value.z=lerp(a.moonSize,b.moonSize,t2);U.moonAt.value.w=lerp(a.sun,b.sun,t2);
 for(const [k,q] of [['amb','amb'],['key','key'],['lamp','lamp'],['fill','fill']]){U[k+'A'].value.copy(a[q]);U[k+'B'].value.copy(b[q])}
 for(const k of ['trait','leaf','ground','drift']){U[k+'A'].value.copy(a[k]);U[k+'B'].value.copy(b[k])}
}
const screenMaterial=new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:skyFrag,depthTest:false,depthWrite:false});
post.add(new T.Mesh(new T.PlaneGeometry(2,2),screenMaterial));
function points(group,arr,vertex,frag,additive=true,depth=true){
 const geo=new T.BufferGeometry();
 const A=new Float32Array(arr.length*3),B=new Float32Array(arr.length*4);
 arr.forEach((q,i)=>{A.set([q[0],q[1],q[2]],i*3);B.set([q[3],q[4],q[5],q[6]],i*4)});
 geo.setAttribute('position',new T.BufferAttribute(A,3));geo.setAttribute('aux',new T.BufferAttribute(B,4));
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthTest:depth,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
 vertexShader:common+aroundBase+'attribute vec4 aux;varying vec4 shade;varying vec2 par;varying float seed;void main(){seed=aux.x;par=aux.xy;'+vertex+'}',fragmentShader:common+aroundBase+'varying vec4 shade;varying vec2 par;varying float seed;void main(){vec2 q=gl_PointCoord-.5;'+frag+'}'});
 const obj=new T.Points(geo,mat);obj.frustumCulled=false;obj.renderOrder=1e4;group.add(obj);return obj
}
seed=4122923600;
const river=points(world,Array.from({length:round(116000*CFG.water.dust*(CFG.finish.quality==='low'?.35:1))},()=>[r(-18,18),r(),r(),pick(signs),r(-1,1),r(),r()]),`
 vec3 p=position;
 float strand=floor(aux.w*15.);
 float salt=strand*1.311+aux.x*2.13;
 float u=mod(p.x+18.+flowT*(.53+.047*strand),36.)-18.;
 float width=beamAt(u,aux.x,3.09,.64);
 float j=smoothstep(6.76,9.08,abs(u/hull.w));
 float flux=u-.53*flowT;
 float wave=.186*sin(u*1.31+aux.x*.604-.316*flowT)+.094*cos(u*2.195+aux.x*.94-.384*flowT);
 float fork=.159*sin(1.398*u-.419*flowT+salt)+.136*sin(.67*u+salt*2.3-flowT*.66);
 float jitter=aux.y*abs(aux.y);
 float widthD=.024+.116*sq(sin(u*1.667+salt-flowT*.48));
 float offset=(.059+.034*strand+fork*.856-wave*.715+jitter*widthD*1.56+.012*cos(14.*flux+salt+aux.z))*flowWide;
 float z=aux.x*(width+offset);
 z=mix(z,aux.x*(.714+.131*strand+2.079*fork+wave*1.5+.8*sin(u*.57+salt-flowT*.416)+jitter*widthD*1.68)*flowWide,j);
 float y=-.706+.021*position.y+.016*fork;
 float light=pulse(bellHit-.064*(8.9+u));
 float glow=.247+.707*smoothstep(-.31,.881,sin(u*1.627+aux.x*2.87-flowT*.416)+.66*cos(flux*2.361+aux.x));
 float gap=smoothstep(-.413,.747,sin(flux*2.81+salt)+.787*sin(1.37*flux+salt*2.));
 float twinkle=.635+.341*sin(time*(1.73+position.z)+position.x*22.+position.y*64.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(u,y,z,1.);
 float diameter=height/extent*(.0024+.0056*aux.z+.026*pow(aux.z,46.)+.042*pow(position.y,243.));
 float power=(.145+gap)*glow*twinkle*(.36+aux.z*.729)*(.17+.83*smoothstep(.091,.66,diameter));
 gl_PointSize=max(1.42,diameter*2.62)*(1.+light*.61);
 float winter=season(3,late());
 vec3 tint=(vec3(1.,.704,.452)+season(1,late())*vec3(-.016,.076,.03)+season(2,late())*vec3(.0,-.084,-.079))*flowColor;
 shade=vec4(mix(tint,vec3(1.,.929,.807)*mix(vec3(1.),flowColor,.6),winter*.71+pow(aux.z,29.)*.421),power*(1.76+light*4.06)*flowGain);
`,`float d=dot(q,q);gl_FragColor=vec4(shade.rgb,(.169*exp(-d*12.)+1.633*exp(-d*32.))*shade.a);`);
river.material.vertexShader='uniform vec3 flowColor;'+river.material.vertexShader;
const glowOK=i=>['lantern','indoor','lamp'].includes(lampInfo[i].role);
seed=1404776880;
const flareArr=new Float32Array(32);uni('flare',flareArr);uni('halo',V(1,1,1));
const lightsGlow=points(boat,lights.slice(0,32).map((l,i)=>[l.x,l.y,l.z,i,glowOK(i)?lampInfo[i].power:0,r(),lampInfo[i].role==='lantern'?1:0]),`
 float amount=aux.y<.01?0.:flare[int(aux.x+.5)];
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_PointSize=height/extent*(1.76+.76*aux.y)*amount;
 shade=vec4(vec3(1.,.298,.067)*halo,amount*(aux.w>.5?.421:.367));
`,`float d=length(q);gl_FragColor=vec4(shade.rgb,shade.a*(exp(-d*12.)+.18*exp(-d*6.))*(1.-smoothstep(.36,.5,d)));`,true,false);
lightsGlow.material.vertexShader='uniform float flare[32];uniform vec3 halo;'+lightsGlow.material.vertexShader;
seed=1674432794;
const driftN=round(678*CFG.drift.amount);
uni('driftT',0);uni('driftSize',CFG.drift.size);uni('wind',CFG.drift.wind);
const reachX=max(12,-base.xmin+4);
const falling=points(world,Array.from({length:max(678,driftN)},()=>[r(-12,13),r(0,1),r(-6,6),r(),r(),r(),r()]),`
 float winter=drifting(3),summer=drifting(1),fall=drifting(2),any=drifting(0)+summer+fall+winter;
 float t=driftT*(.5+aux.x*.39);
 float age=fract(position.y+t*.092);
 vec3 p=vec3(mod(position.x+12.+driftT*(.58+aux.y*.49)*wind,25.)-12.,7.-age*8.,position.z);
 p.z+=.31*cos(age*26.+aux.y*6.);
 p.x+=.42*sin(age*16.+aux.y*60.);
 p.y+=summer*(.276*sin(t*4.+aux.z*36.)-1.37);
 float along=step(.729,aux.z);
 if(along==1.){
  float age2=fract(position.y+driftT*.086);
  p=vec3(-7.5+age2*24.,-.56+aux.w*.34+.22*sin(age2*22.+aux.x*5.),
   (3.047*pow(max(0.,sin(clamp(age2*1.45,0.,.92)*3.1416)),.68)+.37+aux.x*.64)*sign(position.z));
  if(hull.x>.5)p.z=(beamAt(p.x,sign(position.z),3.,.68)+.37+aux.x*.64)*sign(position.z);
  p.z+=smoothstep(5.,9.,p.x)*(.72*sin(p.x-driftT*.23)+1.27*sin(aux.x*10.+p.x*.79));
  age=age2;
 }
 float size=height/extent;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=size*(.043+.143*aux.w)*(.99+summer*.36-.18*winter)*driftSize;
 shade=vec4(vec3(.991,.821,.759)+vec3(.045,-.17,-.55)*fall+vec3(.01,.21,.26)*winter,
 smoothstep(.0,.14,age)*(1.-smoothstep(.82,1.,age))*smoothstep(.0,.22,aux.z)*(.45+.49*aux.w));
 par=vec2(age*27.+aux.x*32.,summer);
 shade.a*=(1.-smoothstep(.39+.53*winter,.417+.53*winter,aux.y))*sat(any);
`,`
 float t=par.x,s=par.y,w=drifting(3);vec2 uv=mat2(cos(t),sin(t),-sin(t),cos(t))*q;
 float d=length(uv*vec2(1.2,1.6+abs(sin(t*.41))*2.6));
 float a=mix(1.-smoothstep(.31,.48,d),exp(-dot(q,q)*24.),w);
 vec3 c=mix(shade.rgb*(.81+.32*uv.y),vec3(1.,.96,.41),s);
 vec2 turn=uv*vec2(1.27,1.35+abs(sin(t*.41))*.88)+.5;
 float idx=floor(7.99*seed),leafy=step(.001+.998*seed,drifting(2));
 vec4 petal=silk(5.,(vec2(mod(idx,4.),floor(idx/4.)+2.*leafy)+clamp(turn,0.,1.))/4.);
 vec4 to=between(leafA,leafB,late());vec3 avg=leafy>.5?leafAvg[2]:leafAvg[0];
 petal.rgb=recolor(petal.rgb,avg,to*vec4(1.,1.,1.,1.-w));
 a=mix(petal.a*step(max(abs(turn.x-.5),abs(turn.y-.5)),.498),a,w);
 c=mix(petal.rgb*.941*driftLight,c,max(s,w));
 gl_FragColor=vec4(c,shade.a*mix(a,(.57+.43*cos(t*1.1))*(.48*exp(-dot(q,q)*12.)+1.6*exp(-dot(q,q)*121.)),s));
`,false);
falling.geometry.setDrawRange(0,driftN);uni('driftLight',V(1,1,1));
falling.material.vertexShader='uniform float driftT,driftSize,wind;'+falling.material.vertexShader;
falling.material.fragmentShader=falling.material.fragmentShader.replace('void main(){',()=>`uniform vec3 driftLight,leafAvg[4];uniform vec4 leafA,leafB;
vec3 recolor(vec3 c,vec3 avg,vec4 to){if(to.a<.003)return c;const vec3 w=vec3(.3,.59,.11);float l=dot(c,w)/max(.02,dot(avg,w));vec3 k=to.rgb*l;k=mix(k,vec3(dot(k,w))*vec3(1.05,1.03,1.)+.03,.5*smoothstep(1.04,1.6,l));return mix(c,max(vec3(0.),k+(c-avg*l)*.36),to.a);}
vec4 between(vec4 a,vec4 b,float t){float w=mix(a.a,b.a,t);return w<.002?vec4(0.):vec4(mix(a.rgb*a.a,b.rgb*b.a,t)/w,w);}
void main(){`);
// 冒热气：谁挂了这个动作，就在谁的出气口上放一团
const steams=[];
for(const o of order){
 const cfg=o.cfg;if((cfg.click!=='steam'&&cfg.idle!=='steam')||!o.type)continue;
 const s=o.spouts[0]||add(o.origin,[0,(o.top||o.tall||.8)*1.02,0]),k=o.type==='tea'?1:1.5;seed=2164878084;
 const m=points(o.body,Array.from({length:98},()=>[s.x,s.y,s.z,r(),r(),r(),r()]),`
 float t=fract(aux.x+time*.64*steamRate);
 vec3 p=position+vec3(.14*sin(6.*t+aux.w*4.+time)*t+.061*t,t*.994,.13*t*cos(aux.z*6.+time*1.7))*${k.toFixed(2)}*amp;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=height/extent*(.086+.38*t)*${k.toFixed(2)}*amp;
 float a=1.-smoothstep(1.7,3.9,part.z);
 shade=vec4(1.,.964,.892,.26*(1.-t)*smoothstep(.02,.156,t)*a*smoothstep(t,t+.33,part.z));
`,`gl_FragColor=vec4(shade.rgb,shade.a*exp(-dot(q,q)*22.));`,false);
 m.material.vertexShader='uniform float amp,steamRate;'+m.material.vertexShader;m.userData.inst=o;steams.push(m)
}
uni('steamRate',1);
