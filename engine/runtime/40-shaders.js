// 着色器：所有实物共用一个材质，meta.x 里的编号决定它是木头、瓦、花瓣还是雪。
const common=`
uniform float time,phase,source,nextS,boatY,bellHit,height,aspect,pitch,yaw,extent,mirror;
uniform vec4 part,seed0,traitA,traitB;uniform float bare;
uniform sampler2D noiseMap,woodMap,normalMap,silkMap,wakeMap;
vec2 tile(float i,vec2 uv,float dim){
 return (vec2(mod(i,dim),floor(i/dim))+clamp(uv,.0015,.9985))/dim;
}
vec4 silk(float i,vec2 uv){return texture2D(silkMap,tile(i,uv,4.));}
vec3 wood(float i,vec2 uv){return texture2D(woodMap,tile(i,uv,3.)).rgb;}

float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float pulse(float t){return smoothstep(0.,.08,t)*exp(-max(0.,t)*3.8);}
// 每一季带四个分量：开花、绿叶、红叶、积雪。换季就是从 A 走到 B
#define season(i,p) mix(traitA[i],traitB[i],p)
float late(){return smoothstep(2.88,4.,phase);}
float n(vec2 uv){return texture2D(noiseMap,uv*(1./512.)).x;}
float curtain(vec3 p,float k,float d){
 if(k==2.||k==4.||k==6.||k==7.||k==8.||k==25.||k==26.||k==27.)return d;
 return 1.52+seed0.w*length((p-seed0.xyz)*vec3(1.,.56,1.))+.05*sin(p.x*3.+p.z*5.);
}
float seq(float i){return pulse(part.z-i*.19);}
vec2 turned(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
`;
const plantVert=common+`
attribute vec3 tint,pattern;
varying vec3 tex;
uniform mat4 partInv;
uniform float casting,castYaw;
uniform vec4 skinInfo;
#ifdef USE_INSTANCING
attribute vec2 birth;
#endif
attribute vec4 meta,root;
varying vec3 bindP,P,N,paint;
varying vec4 data;
varying float chill;
vec3 placed(vec3 p){vec4 w=modelMatrix*vec4(p,1.);return vec3(w.x,(w.y-waterLine)*mirror+waterLine-boatY,w.z);}
void main(){
 tex=pattern;
 vec3 p=position;float k=meta.x;
 vec4 root0=root;
 vec3 norm=normal;
 float delay=meta.w;
 #ifdef USE_INSTANCING
 p=(instanceMatrix*vec4(position,1.)).xyz;
 norm=mat3(instanceMatrix)*normal;
 root0=vec4(instanceMatrix[3].xyz,birth.y);
 delay=birth.x;
 #endif
 float start=curtain(placed(p),k,delay);
 float t=smoothstep(start,start+.52,phase);
 float winter=season(3,t),spring=season(0,t),summer=season(1,t),fall=season(2,t);
 float s=root0.w,look=yaw-part.y;
 if(k==25.||k==26.||k==27.||k==28.||k==41.){
   float scale=k==27.?(tex.z<3.5?summer:tex.z<4.5?fall:winter):k==28.?1.-.34*winter:k==41.?(1.-winter)*(1.-fall*.95):spring;
   vec3 diff=p-root0.xyz;
   if(k==25.||k==28.||k==41.){
     vec3 right=vec3(cos(look),0.,-sin(look));
     vec3 back=vec3(sin(look),0.,cos(look));
     float angle=(k==28.?pitch*.42:pitch)+.6*(s-.5);
     vec3 y=vec3(0.,cos(angle),0.)-back*sin(angle);
     vec3 z=cross(right,y);
     mat3 curve=mat3(right,y,z);
     diff=curve*diff;
     norm=curve*norm;
   }
   diff.x+=sin(time*1.35+root0.z*1.7+s*3.)*.069*diff.y;
   p=root0.xyz+diff*scale;
 }
 if(k==43.){p=root0.xyz+(p-root0.xyz)*fall;p.y-=.14*(1.-fall);}
 if(k==38.){float life=(tex.y<.5?spring:fall)*(1.-bare);p=root0.xyz+(p-root0.xyz)*life;}
 if(k==44.)p.y-=.207*(1.-winter);
 if(k==39.||k==47.)p.y-=(1.-winter)*.155;
 // 还没落雪的地方在片元里丢掉。挪顶点的话，盖到一半的面会被拉成竖条
 chill=(k==39.||k==44.||k==47.)?winter:1.;
 if(k>=6.&&k<=8.){
   vec3 diff=p-root0.xyz;
   float sway=sin(time*1.38+root0.x*1.5+root0.z*1.36+s*2.);
   if(k==6.)diff*=spring;
   if(k==7.){diff*=.011+.989*(summer+fall+.19*spring);diff.y-=fall*.19*length(diff);diff*=1.+.108*fall*cos(31.416*meta.z)*sin(3.14*meta.z);}
   if(k==8.)diff*=winter;
   diff.x+=sway*diff.y*.105;
   diff.y+=sway*length(diff.xz)*.081;
   p=root0.xyz+diff;
 }
 if(k==13.||k==14.){
   vec3 diff=p-root0.xyz;float a=part.z-.35*s;
   float open=(1.-winter)*(1.-(k==13.?.96-.87*sin(3.14159*sat(a*.35)):.21)*fall);
   if(k==13.){float f=sin(sat(a*.417)*6.283)*amp;
    diff.xz*=1.+f*.724;diff.y-=f*length(diff.xz)*.31;}
   p=root0.xyz+diff*max(.001,open);p.y-=.16*(1.-open);
 }
 if(k==19.){p=root0.xyz+(p-root0.xyz)*(1.-winter);p.y-=winter*.08;}
 if(k==9.25)p.y-=winter*.23;
 if(k==20.)p.y-=winter*.08;
 if(k==22.)p.y-=.17*(1.-fall);
 if(k==2.||k==4.)p.y+=winter*(k==2.?.057:.021)*max(0.,normal.y-.08);
 if(k==3.)p.y+=winter*(.028+.023*sin(p.x*5.+p.z*3.)+.015*sin(p.x*8.-p.z*11.)+.007*sin(37.*p.x+17.*p.z));
 if(k==15.)p.y+=winter*(.019+.011*cos(p.x*7.+p.z*2.)+.014*sin(p.z*9.));
 if(k==51.){
   // 转身图立牌：绕竖轴一直朝着镜头，脚底往镜头这边挪半个脚印
   float face=(casting>.5?castYaw:yaw)-part.y;
   vec2 q=p.xz-root0.xz;
   p=root0.xyz+vec3(cos(face),0.,-sin(face))*q.x+vec3(0.,(p.y-root0.y)*(casting>.5?1.:pow(max(.3,cos(pitch)),-.8)),0.)+vec3(sin(face),0.,cos(face))*(casting>.5?0.:skinInfo.y);
   norm=vec3(sin(face),0.,cos(face));
 }

 vec4 world=modelMatrix*vec4(p,1.);
 P=vec3(world.x,(world.y-waterLine)*mirror+waterLine-boatY,world.z);
 bindP=(k==35.||k==40.)?root.xyz:(partInv*vec4(P,1.)).xyz;
 N=mat3(modelMatrix)*norm;N.y*=mirror;paint=tint;data=vec4(meta.xyz,delay);
 gl_Position=projectionMatrix*viewMatrix*world;
}`.replaceAll('waterLine','(-.71)').replace('void main(){','uniform float amp;void main(){');
const plantFrag=common+`
varying vec3 bindP,P,N,paint,tex;varying vec4 data;varying float chill;
vec3 repeatWood(float i,vec2 q){
 return textureGrad(woodMap,tile(i,fract(q),3.),dFdx(q)/3.,dFdy(q)/3.).rgb;
}
uniform highp sampler2DShadow lightMap;
uniform mat4 lightVP[6];
uniform float shadowSoft,shadowDeep,translucent,windowLit;
uniform vec3 partTint,ambA,ambB,keyA,keyB,lampA,lampB,fillA,fillB;
uniform vec4 leafA,leafB,groundA,groundB,matTint[8],tray;
uniform vec3 leafAvg[4],groundAvg,matAvg[8];
uniform vec2 plateOn;
uniform sampler2D skinMap;uniform vec4 skinInfo;
// 换颜色：按明暗套上新颜色，原来的细小色差留一点，不会变成一片死色
vec3 recolor(vec3 c,vec3 avg,vec4 to){
 if(to.a<.003)return c;
 const vec3 w=vec3(.3,.59,.11);
 float l=dot(c,w)/max(.02,dot(avg,w));
 vec3 k=to.rgb*l;k=mix(k,vec3(dot(k,w))*vec3(1.05,1.03,1.)+.03,.5*smoothstep(1.04,1.6,l));return mix(c,max(vec3(0.),k+(c-avg*l)*.36),to.a);
}
vec4 between(vec4 a,vec4 b,float t){float w=mix(a.a,b.a,t);return w<.002?vec4(0.):vec4(mix(a.rgb*a.a,b.rgb*b.a,t)/w,w);}
float tap(int index,vec2 uv,float z){return texture(lightMap,vec3(uv,z));}
float shadow(int index,vec3 p,vec3 n){
 vec4 q=lightVP[index]*vec4(p+n*(index==0?.018:.007),1.);
 vec3 v=q.xyz/q.w*.5+.5;
 if(q.w<=0.||v.z>1.||v.z<0.||abs(v.x-.5)>.494||abs(v.y-.5)>.494)return 1.;
 vec2 uv=(v.xy+vec2(index%3,index/3))/vec2(3.,2.);
 float z=v.z-(index==0?.00046:.00015);
 vec2 d=vec2(.00044,.00066)*shadowSoft;
 float a=tap(index,uv+d,z)+tap(index,uv-d,z);
 d.x=-d.x;
 a+=tap(index,uv+d,z)+tap(index,uv-d,z);

#ifdef SOFT_SHADOW
 {
   // 影子调得很软时多取几点，不然会分层
   float turn=6.283*texture2D(noiseMap,gl_FragCoord.xy/512.).x;
   for(int i=0;i<10;i++){float t=turn+float(i)*2.4;vec2 o=vec2(.00044,.00066)*shadowSoft*1.35*sqrt((float(i)+.5)/10.)*vec2(cos(t),sin(t));a+=tap(index,clamp(uv+o,(vec2(index%3,index/3)+.004)/vec2(3.,2.),(vec2(index%3,index/3)+.996)/vec2(3.,2.)),z);}
   a*=4./14.;
 }
#endif
 return mix(1.,mix(.22+.195*a,1.,smoothstep(.418,.497,max(abs(v.x-.5),abs(v.y-.5)))),shadowDeep);
}
vec3 relief(vec3 geom,vec3 raw,vec2 q,float power){
 vec3 dPdx=dFdx(P),dPdy=dFdy(P);
 vec2 a=dFdx(q),b=dFdy(q);
 vec3 t=cross(dPdy,geom),h=cross(geom,dPdx);
 vec3 x=t*a.x+h*b.x,y=t*a.y+h*b.y;
 return normalize(geom+(x*(raw.r-.5)-y*(raw.g-.5))*power*inversesqrt(max(1e-17,max(dot(x,x),dot(y,y)))));
}

uniform sampler2D repaintMap,confidenceMap;
uniform mat4 axes[6];
// 重画投影：每个点只认最靠前的那一层，深度对不上就不贴
vec4 printAt(int i,vec3 p,vec3 N,vec3 eye){
 mat4 a=axes[i];
 vec4 point=vec4(p,1.);
 vec2 q=vec2(dot(point,a[0]),dot(point,a[1]))+.5;
 float incidence=dot(N,a[2].xyz);
 if(incidence<.085||max(abs(q.x-.5),abs(q.y-.5))>.496)return vec4(0.);
 vec2 uv=(a[3].xy+q)/a[3].zw;
 float z=dot(point,a[2])*.125+.5;
 float near=textureLod(repaintMap,uv,0.).a;
 float azimuth=sat(dot(eye,a[2].xyz)*.5+.5);
 float weight=smoothstep(.085,.526,incidence)*(.45+.55*incidence)*(.279+.721*sq(azimuth));
 weight*=1.-smoothstep(.0026,.0076,abs(near-z));
 weight*=texture2D(confidenceMap,uv).r;
 vec3 ink=texture2D(repaintMap,uv,-.34).rgb;
 return vec4(ink,1.)*weight;
}
uniform vec4 bulbs[32],blobs[48],crowns[3];uniform int teaBulb,bulbSlot[32];
// 先压最亮的通道，只有肩部往烛白靠
vec3 shoulder(vec3 c){
 c=max(c,vec3(0.));
 float peak=max(max(c.r,c.g),c.b);
 float excess=max(0.,peak-.72);
 float mapped=min(peak,.72)+.278*(1.-exp(-excess/.278));
 vec3 hue=c/max(peak,.0001);
 vec3 white=mix(vec3(1.,.944,.876),vec3(.979,.984,1.),smoothstep(-.2,.125,hue.b-hue.r));
 return mapped*mix(hue,white,.865*smoothstep(.025,1.33,excess));
}
vec3 candle(float energy,vec3 lamp){
 vec3 c=mix(vec3(1.,.495,.202),vec3(1.,.736,.423),smoothstep(.58,1.52,energy));
 return shoulder(energy*c*lamp);
}
float windowPower(float id){
 float d=part.z-.11*id;
 return 1.-smoothstep(0.,.15,d)*(1.-smoothstep(1.65,1.91,d));
}
void main(){
 if(chill<.01)discard;
 float k=floor(data.x+.5),id=data.w;
 bool house=part.x==1.||part.x==6.;
 vec2 uv=data.yz;
 vec3 nor=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 eye=vec3(sin(yaw)*cos(pitch),sin(pitch)*mirror,cos(yaw)*cos(pitch));
 if(dot(nor,eye)<0.)nor=-nor;
 vec3 p=P,L0=bindP;
 float start=curtain(p,k,id),sweep=smoothstep(start,start+.52,phase);
 float win=season(3,sweep),spring=season(0,sweep),summer=season(1,sweep),fall=season(2,sweep);
 vec3 ambMul=mix(ambA,ambB,sweep),keyMul=mix(keyA,keyB,sweep),lampMul=mix(lampA,lampB,sweep),fillMul=mix(fillA,fillB,sweep);
 float magic=exp(-sq((phase-start-.22)*6.))*(1.-step(3.99,phase));
 float grain=n((p.xz+p.y*vec2(.42,.96))*138.)-.5;
 float noise=n((p.xz+p.y*vec2(.32,.92))*16.)-.5;
 float top=sat(nor.y),rim=pow(1.-abs(dot(nor,eye)),3.);
 bool bloom=k==6.||k==25.||k==26.;
 bool plant=bloom||k==27.||k==28.||k==41.||k==9.||k==13.||k==14.||k==19.||k==20.||k==38.;
 vec3 base=paint;
 vec4 ink=vec4(0.);
 bool fur=k==35.||k==40.;
 // 茶席边上的地面也归茶席那组投影管，先换算到茶席的坐标里
 vec3 Q=L0;float spin=part.y;
 if(part.x==0.){vec2 d=turned((p.xz-tray.xy)/tray.w,tray.z);Q=vec3(d.x-5.22,p.y/tray.w,d.y+.09);spin=tray.z;}
 bool room=bare<.5&&part.x==1.&&plateOn.x>.5&&L0.y>.008&&(k==0.||k==1.||k==11.||k==15.||k==16.||k==17.||k==29.||k==30.);
 bool tea=bare<.5&&plateOn.y>.5&&(part.x==2.||part.x==4.||part.x==0.&&Q.x< -4.29&&Q.x> -8.9)&&(fur||k==1.||k==17.||k==16.||k==31.||k==34.||k==42.);
 vec3 eyeL=eye,norL=nor;if(spin!=0.){eyeL.xz=turned(eye.xz,spin);norL.xz=turned(nor.xz,spin);}
 if(room||tea){
   if(room){
     vec3 side=vec3(-.930869,0.,.365342);
     float face=dot(eyeL,side);
     float inFront=dot(L0-vec3(5.335,0.,-.09),side);
     float fav=k==15.?smoothstep(-.053,.05,inFront):1.;
     ink=printAt(0,L0,norL,eyeL)*fav*(.156+1.29*smoothstep(.037,.87,face));
     ink+=printAt(1,L0,norL,eyeL)*(.186+.847*smoothstep(.175,.944,dot(eyeL,axes[1][2].xyz)));
     ink+=printAt(2,L0,norL,eyeL)*(k==15.?1.-.931*fav:1.)*(.27+.814*smoothstep(.178,.94,dot(eyeL,axes[2][2].xyz)));
     ink+=printAt(3,L0,norL,eyeL)*(.156+.966*smoothstep(.215,.948,dot(eyeL,axes[3][2].xyz)));
   }else{
     ink=printAt(5,Q,norL,eyeL)*(k==31.?.398:1.62-.92*smoothstep(.78,.993,eye.y));
     ink+=printAt(4,Q,norL,eyeL)*(fur?.16:k==31.?1.14:.38+.831*smoothstep(.67,.966,eye.y));
   }
   ink.rgb/=max(.0001,ink.a);
   ink.a=smoothstep(.031,.429,ink.a);
 }
 float gloss=.013;
 vec4 motif=vec4(1.);
 if(tex.z>.5){
   motif=silk(floor(tex.z-.5),tex.xy);
   if(motif.a<.426&&k!=5.&&k!=33.&&k!=35.&&k!=36.&&k!=34.&&k!=53.&&k!=54.)discard;
   base=motif.rgb*paint;
 }
 if(tex.z<-.5){
   float idx=floor(-tex.z-.5);
   vec2 f=tile(idx,tex.xy,3.);
   base=texture2D(woodMap,f).rgb*paint;
   nor=relief(nor,texture2D(normalMap,f).rgb,tex.xy,k==15.?.32:.56);
 }
 if(k==1.){
   vec2 f=abs(nor.y)>.65?p.xz:(abs(nor.x)>.52?p.zy:p.xy);
   if(abs(nor.y)<.65&&uv.y>.0&&uv.y<1.)f+=noise*.002;
   vec3 texel=repeatWood(4.,f*vec2(.48,.69));
   base*=vec3(.47,.53,.63)+texel*vec3(1.21,1.69,1.72);
   base*=vec3(.96,1.03,1.152)*(.973+.07*grain);

#ifdef TINT0
   base=recolor(base,matAvg[0],matTint[0]);
#endif
 }
 if(k==2.||k==4.){
   vec2 f=vec2(uv.x,1.-uv.y);
   vec2 a=tile(0.,f,3.);
   vec3 bark=texture2D(woodMap,a).rgb;
   base=(paint.r+.645)*bark*vec3(1.028,.94,.89);

#ifdef TINT4
   base=recolor(base,matAvg[4],matTint[4]);
#endif
   nor=relief(nor,texture2D(normalMap,a).rgb,f,.74);
 }

#ifdef GROUND_TINT
 vec4 groundTo=between(groundA,groundB,sweep);
#endif
 if(k==3.||k==20.||k==54.){
   vec2 f=p.xz*vec2(.339,.353);
   vec3 moss=repeatWood(3.,f)*vec3(1.05,1.,.89);
   moss*=vec3(1.-summer*.226+fall*.26,1.-.115*fall,.94-.28*fall);

#ifdef GROUND_TINT
   moss=recolor(moss,groundAvg,groundTo);
#endif

#ifdef HAS_ROCK
   if(k==54.){
     // 石头顶上的苔，贴水的一截是湿的
     base*=.95+.126*grain+.118*noise;
#ifdef TINT5
     base=recolor(base,matAvg[5],matTint[5]);
#endif

     float m=smoothstep(.36,.82,nor.y+.62*noise+.1*sin(p.x*2.+p.z*3.))*smoothstep(-.62,-.34,p.y);
     base=mix(base,moss*(.8+.5*noise),m*.92);
     base*=mix(.46,1.,smoothstep(-.7,-.5,p.y+.08*noise));gloss=mix(.16,.02,m);
   }else
#endif
   {base=moss;nor=relief(nor,textureGrad(normalMap,tile(3.,fract(f),3.),dFdx(f)/3.,dFdy(f)/3.).rgb,p.xz,.88);}
 }
 if(k==5.||k==33.||k==53.||k==55.){
   gloss=k==33.?.087:k>=53.?.06:.28;
   if(tex.z<.5)base=paint*(.77+.42*wood(2.,fract(p.xz*1.8)));
   base*=.95+.126*grain+.118*noise;
#ifdef TINT5
   base=recolor(base,matAvg[5],matTint[5]);
#endif
 }
 if(k==16.||k==36.){gloss=.285;base*=.79+.26*noise+.194*grain;}
 if(k==17.||k==37.){
   gloss=k==17.?.317:.89;
   base*=.954+.132*noise+.045*grain;
   if(k==17.)base*=.878+.21*silk(11.,vec2(.484+.039*noise,.31+.038*grain)).rgb;
 }
 if(fur){base=paint*(.974+.042*grain+.043*noise);if(tex.z>.5)base*=.78+.261*motif.rgb;}
 if(k==15.&&tex.z>-.5)base*=.569+.936*wood(2.,fract(vec2(p.z+p.x,p.y)*.73));

#ifdef TINT1
 if(k==15.)base=recolor(base,matAvg[1],matTint[1]);
#endif

#ifdef TINT2
 if(k==31.)base=recolor(base,matAvg[2],matTint[2]);
#endif

#ifdef TINT3
 if(k==32.||k==16.&&part.x==0.&&p.y<0.)base=recolor(base,matAvg[3],matTint[3]);
#endif

#ifdef TINT6
 if(k==29.)base=recolor(base,matAvg[6],matTint[6]);
#endif

#ifdef TINT0
 if(k==30.||k==52.)base=recolor(base,matAvg[0],matTint[0]*vec4(1.,1.,1.,.7));
#endif
 vec3 ownTint=partTint;
 base*=ownTint;
 if(k==46.){gl_FragColor=vec4(base,1.);return;}

#ifdef HAS_GLB
 if(k==50.){
   // 用户的模型：颜色图直接用，光按场景走
   vec4 c=texture2D(skinMap,tex.xy);if(c.a<.4)discard;
   base=c.rgb*paint*partTint;gloss=.05;
 }
#endif
#ifdef HAS_FIGURE
 if(k==51.){
   vec4 c=texture2D(skinMap,tex.xy);if(c.a<.5)discard;
   base=c.rgb/max(.001,c.a)*partTint;
   // 从轮廓鼓起来一点，灯从哪边来就哪边亮
   vec2 e=vec2(.012,0.);float lod=4.6;
   vec2 g=vec2(textureLod(skinMap,tex.xy+e.xy,lod).a-textureLod(skinMap,tex.xy-e.xy,lod).a,textureLod(skinMap,tex.xy+e.yx,lod).a-textureLod(skinMap,tex.xy-e.yx,lod).a);
   vec3 right=vec3(cos(yaw),0.,-sin(yaw)),front=vec3(sin(yaw),0.,cos(yaw));
   nor=normalize(front+right*clamp(-g.x*5.2,-1.6,1.6)+vec3(0.,1.,0.)*clamp(-g.y*4.6+.35,-.6,1.4));rim=pow(1.-abs(dot(nor,eye)),3.);top=sat(nor.y);
 }
#endif
 if(k==25.){
   vec3 texN=silk(13.,tex.xy).rgb;
   nor=relief(nor,texN,tex.xy,1.52);
 }

#ifdef LEAF_TINT
 if(bloom||k==27.){
   int which=bloom?0:tex.z<3.5?1:tex.z<4.5?2:3;
   float wa=traitA[which]*(1.-sweep),wb=traitB[which]*sweep;
   vec4 to=between(leafA*vec4(1.,1.,1.,step(.01,traitA[which])),leafB*vec4(1.,1.,1.,step(.01,traitB[which])),wb/max(.0001,wa+wb));
   base=recolor(base,leafAvg[which],which==3?vec4(0.):to);
 }
#endif
 if(bloom){
   float c=base.g/max(.02,base.r);

#ifdef LEAF_TINT
   if(leafA.a+leafB.a<.01)
#endif
   base=mix(base,vec3(1.,.899,.897),.164*smoothstep(.242,.759,base.r));
   base.b*=.99+.029*c;
   if(k==6.){
    float t=uv.y,x=uv.x-.5;
    base*=.912+.152*smoothstep(.19,.49,abs(x))+.039*cos(42.*x+.9*t);
    base*=1.-.269*sq(1.-t);
    base*=vec3(1.016,1.049,1.092);
   }
 }
 if(k==28.||k==9.){base*=vec3(.91+fall*.32,1.-fall*.138,.92);
#ifdef GROUND_TINT
 if(groundTo.a>.01)base=mix(base,recolor(base,vec3(.30,.36,.17),groundTo),.55);
#endif
 }
 if(k==27.&&tex.z>3.5&&tex.z<4.5)base*=vec3(1.047,1.113,1.055);
 if(k==27.&&tex.z<3.5)base*=vec3(.849,.901,.999);
 if(k==14.){base=mix(base,vec3(.41,.24,.092)*(.66+base.g),fall);gloss=.098;}
 if(k==13.)base*=vec3(1.07,.957,.905);
 if(k==12.){
   vec3 l=L0;
   vec2 q=l.xz-vec2(1.,.86);float wave=length(q)-part.z*1.16;
   float ring=sin(46.*wave)*exp(-sq(wave*2.4))*exp(-max(0.,part.z)*.35)*amp;
   float w=n(l.xz*vec2(7.,34.)+time*.34);
   float sparkle=pow(w,8.);
   base=vec3(.043,.157,.148)*poolMul+vec3(.21,.29,.29)*smoothstep(.48,1.,w)*.39;
   base=mix(base,vec3(.47,.59,.73)*(.82+.34*w+.24*noise),win);
   base+=ring*.36+sparkle*.31;
   base+=vec3(.81,.713,.39)*lampMul*(.86*pow(w,7.)+.14*w)*exp(-sq((l.x-1.815)*2.56));
   float ice=pow(sat(1.-abs(sin(5.*l.x+1.95*l.z+noise*.134+sin(2.2*l.z)))*8.),3.);
   base+=win*vec3(.27,.31,.39)*ice;
   nor=normalize(nor+vec3(.18*w,.0,.14*ring));gloss=.87;
 }
 float burning=sat(max(lampMul.r,max(lampMul.g,lampMul.b))*1.6);
 vec3 dusk=ambMul*vec3(.30,.33,.39)+keyMul*vec3(.2,.23,.28)*sat(dot(nor,keyDir)*.6+.4);
 if(k==10.){
   float ribs=.967+.033*cos(uv.x*75.4);
   vec3 a=silk(12.,vec2(.128+.061*sin(6.283*uv.x),.507-.175*sin((uv.y-.5)*3.14))).rgb;
   float e=(.76+.678*a.r+.46*a.g+.058*grain)*ribs;
   e*=.591+.528*sin(uv.y*3.14)+.51*seq(id);
   gl_FragColor=vec4(candle(e,lampMul)*vec3(1.,.923,1.039)*windowLitTint+(1.-burning)*paint*ribs*dusk*1.5,1.);return;
 }
 if(k==11.){
   float b=house?windowPower(id):1.;float glow=1.-length((uv-.5)*vec2(.912,1.18));
   float paper=silk(12.,vec2(.377+.046*uv.x,.414+.168*uv.y)).r;
   float fibre=paper+.057*noise+.039*grain;
   float e=(.653+1.498*glow)*(.315+.736*fibre)*(.924+.093*base.r);
   vec3 litPaper=mix(candle(e,lampMul),ink.rgb*lampMul,ink.a*.284*smoothstep(.488,.878,ink.r));
   vec3 off=mix(vec3(.147,.126,.108)*fibre*mix(vec3(1.),ambMul,.5),vec3(.82,.77,.68)*fibre*dusk*1.9,1.-burning);
   gl_FragColor=vec4(mix(off,litPaper*windowLitTint+(1.-burning)*off,b),1.);return;
 }
 float snow=0.;
 if(k==3.||k==15.||k==2.||k==4.||k==5.||k==9.||k==1.||k==20.||k==31.||k==39.||k==47.||k==28.||k==50.||k>=53.&&k<=55.||k==33.&&part.x!=0.){
   snow=smoothstep(.232,.738,top+noise*.293+grain*.164)*win;
   if(k==1.){
     if(house&&L0.x>3.9&&L0.x<6.93&&abs(L0.z)<2.02&&L0.y>0.&&L0.y<3.25)snow=0.;
     if(p.y<-.05)snow=0.;
     if(L0.y>1.5&&(!house||L0.x<3.91))snow=0.;
     if(part.x==2.)snow=0.;
   }
   if((k==31.||k==53.)&&tray.w<90.&&part.x==0.){
     if(k==31.){if(Q.x< -4.25)snow*=smoothstep(1.11,1.89,abs(Q.z)+.128*noise+.12*sin(8.*Q.x))*.75;}
     else snow*=smoothstep(1.02,1.7,length((Q.xz-vec2(-5.22,.09))*vec2(1.1,.92))+.2*noise+.1*sin(6.*Q.x+Q.z*3.));
   }
   if(k==5.||k==54.)snow*=.69+.28*noise;
   if(k==50.)snow*=.82*smoothstep(.3,.75,top+.2*noise);
   if(k==39.||k==47.)snow=win;
   if(k==15.)snow=.74*win*smoothstep(.08,.63,top+.083*noise);
   base=mix(base,repeatWood(5.,p.xz*.314)*(1.+.06*noise+.04*grain),snow);
 }
 vec3 moon=keyDir;
 float oc=shadow(0,p,nor);
 float sky=sat(dot(nor,moon));
 top=sat(nor.y);
 float indoor=house?windowPower(4.):1.;
 float warm=0.,specular=0.;
 float rough=sat(.77+.346*grain+.438*noise);
 for(int i=0;i<LAMPS;i++){
   vec4 l=bulbs[i];vec3 L=l.xyz-p;
   float d=dot(L,L)+.0001;
   if(d>9.5)continue;
   float amount=l.w*(1.-smoothstep(3.8,9.5,d))/(.241+d*1.32);
   if(!bloom&&k!=27.)amount*=1.-.82*smoothstep(.53,5.9,d);
   if(i==teaBulb&&k==31.)amount*=.7754;
   if(bulbSlot[i]>0)amount*=shadow(bulbSlot[i],p,nor);
   L*=inversesqrt(d);
   float dL=dot(nor,L);
   warm+=amount*(plant?.424+.532*abs(dL)+.169*dL:.117+.883*sat(dL));
   float reflected=sat(dot(nor,normalize(eye+L)));
   reflected*=reflected;reflected*=reflected;reflected*=reflected;reflected*=reflected;
   specular+=amount*reflected*mix(reflected*reflected,.74,rough);
 }
 vec3 ambient=vec3(.209,.247,.329)+vec3(.076,.092,.142)*top;
 vec3 key=vec3(.347,.438,.595)*sky*oc;
 vec3 bounced=vec3(.142,.081,.041)*exp(-max(0.,p.y)*1.36)*sat(.52-nor.y);
 vec3 light=vec3(1.,.668,.413)*pow(warm,.788);
 vec3 spec=gloss*(vec3(.97,.722,.484)*specular*lampMul+vec3(.47,.54,.591)*keyMul*oc*(rim*.74+pow(sat(dot(nor,normalize(eye+moon))),27.)));
 vec3 irradiance=ambient*ambMul+key*keyMul+(bounced+light)*lampMul,still=ambient+key+bounced+light;
 if(plant)irradiance+=(vec3(.084,.095,.092)+rim*.085)*fillMul;
 if(bloom||k==27.){
   vec4 cr=crowns[0];vec3 dc=p-cr.xyz;float pool=exp(-.298*cr.w*dot(dc,dc));
   for(int i=1;i<3;i++)if(crowns[i].w>0.){dc=p-crowns[i].xyz;pool=max(pool,exp(-.298*crowns[i].w*dot(dc,dc)));}
   float back=sat(-dot(nor,moon));
   vec3 cool=vec3(.589,.597,.669)*fillMul+vec3(.402,.405,.441)*keyMul*(.758*sky+.434*back*translucent+.277*top)*(.66+.34*oc);
   vec3 heat=(vec3(.77,.472,.284)*pow(warm,.607)+pool*vec3(.271,.176,.135))*lampMul*translucent;
   irradiance=cool+heat*vec3(1.155,.896,.711)+rim*vec3(.112,.119,.126)*fillMul;
   if(bloom){
    float edge=1.-smoothstep(.076,.676,warm+pool*.211);
    float veins=(.76+.24*abs(dot(nor,eye)))*smoothstep(.124,.56,warm);
    irradiance+=vec3(.254,.123,.015)*veins*lampMul*translucent;
    base*=mix(vec3(1.026,.935,.836),vec3(1.,1.,1.),edge);
    irradiance+=vec3(.087,.095,.111)*edge*fillMul;
    if(k==6.)base+=vec3(.043,.033,.022)*edge*uv.y;

#ifdef LEAF_TINT
    if(leafA.a+leafB.a<.01)
#endif
    base=mix(base,vec3(.974,.844,.875)*(.711+.292*base.r),edge*.291*smoothstep(.205,.617,base.r));
   }
   if(k==27.){
    cool=vec3(.518,.499,.513)*fillMul+vec3(.42,.466,.512)*keyMul*(.758*sky+.434*back*translucent+.277*top)*(.66+.34*oc);
    if(tex.z<4.5)irradiance=(cool+heat*vec3(1.239,1.239,1.066)+rim*.083*fillMul)*1.081;
    if(tex.z>4.5)irradiance=ambient*ambMul+key*keyMul+light*.899*lampMul+vec3(.253,.254,.301)*fillMul;
   }
 }
 if(fur){
   irradiance=mix(irradiance,(vec3(.794,.734,.722)+.206*nor.y)*fillMul,.36)+vec3(.164,.136,.108)*(.938+rim)*fillMul;
   irradiance+=vec3(.122,.093,.074)*(k==40.?1.113:.824)*rim;
   if(k==40.)irradiance+=vec3(.017,.012,.01);
 }
 vec3 extra=vec3(0.);
 if(k==15.)extra+=vec3(.331,.314,.305)*(1.-.63*win);
 if(k==39.||k==47.)extra+=vec3(.095,.093,.116);
 if(k==44.){base=repeatWood(5.,p.xz*.274)*(.949+.084*grain+.056*noise);extra+=vec3(.227,.212,.213);if(win<.01)discard;}
 if(k==16.||k==36.)extra+=vec3(.222,.187,.148);
 if(k==29.)extra+=vec3(.383,.301,.216);

#ifdef HAS_GLB
 if(k==50.){extra+=vec3(.215,.205,.2);irradiance*=1.-.42*exp(-max(0.,(p.y-skinInfo.z)/max(.05,skinInfo.w))*7.);}
#endif

#ifdef HAS_FIGURE
 if(k==51.){irradiance=mix(irradiance,(vec3(.78,.735,.73)+.18*nor.y)*fillMul,.34)+vec3(.15,.13,.112)*fillMul*(.9+rim);irradiance*=1.-.3*exp(-max(0.,(p.y-skinInfo.z)/max(.05,skinInfo.w))*9.);}
#endif
 if(k==53.||k==54.||k==55.)extra+=vec3(.12,.115,.11);
 if(k==30.){
   float powW=windowPower(id);
   extra+=vec3(.213,.127,.044)*powW*lampMul;
   if(tex.z< -8.5){
    float screen=smoothstep(.332,.544,base.g)*smoothstep(.122,.226,base.b);
    irradiance+=screen*powW*vec3(1.418,.863,.374)*lampMul;
   }
   if(id>11.)irradiance+=vec3(1.551,.847,.427)*windowPower(id-12.)*lampMul;
 }

#ifdef HAS_PICTURE
 if(k==52.){
   // 画出来的墙：浅色的窗纸会透出灯光
   float lum=dot(base,vec3(.3,.59,.11)),paper=smoothstep(wallLum+.1,wallLum+.36,lum)*smoothstep(.16,.34,base.b);
   extra+=vec3(.2,.17,.14);irradiance+=paper*windowPower(floor(uv.x*5.)+2.*floor(uv.y*2.))*vec3(1.35,.78,.33)*lampMul;
 }
#endif
 irradiance+=extra*fillMul;
 if(k==17.){irradiance*=vec3(.81,.892,.871);spec+=vec3(.233,.254,.251)*pow(sat(dot(nor,normalize(eye+vec3(.8,.61,.11)))),46.);}
 if(k==13.)irradiance+=vec3(.22,.19,.166)*fillMul;
 if(k==12.){irradiance*=.559+.441*oc;irradiance*=1.-.62*part.w*exp(-sq(L0.z*2.1));spec+=vec3(.8,.91,1.)*win*exp(-sq((L0.x-part.z*3.27+.48*L0.z+1.17)*4.12));}
 if(k==32.)irradiance+=vec3(.61,.371,.207)*sq(sat(-p.y*1.36))*(.75+.51*noise)*lampMul;
 if(k==54.)irradiance+=vec3(.3,.2,.12)*sq(sat(-p.y*1.3))*lampMul;
 if(k==3.||k==31.||k==53.||k==54.){
   if((k==31.||k==53.)&&Q.x< -4.23&&part.x==0.){
     float pool=exp(-sq((Q.x+5.689)*.982)-sq((Q.z+.656)*1.111));
     irradiance+=vec3(.166,.193,.191)*pool*fillMul;
   }
   if(k==3.)irradiance+=vec3(.163,.159,.105)*fillMul;
   else if(k==31.){
     base*=vec3(.849,.867,.886);
     irradiance+=(1.-snow)*vec3(.11,.062,.026)*smoothstep(.127,.391,warm)*lampMul;
     irradiance*=mix(vec3(.816,.883,.97),vec3(1.16,1.11,1.023),smoothstep(.111,.692,warm)+snow*.24);
   }

#if BLOBS>0
   float under=1.;
   for(int i=0;i<BLOBS;i++){vec4 b=blobs[i*2],c=blobs[i*2+1];vec2 q=turned(p.xz-b.xy,c.y);if(c.z>0.){q=max(abs(q)-b.zw,0.)/c.z;under=min(under,1.-c.x*exp(-dot(q,q)));}else{q*=b.zw;irradiance*=1.-c.x*exp(-dot(q,q));}}
   irradiance*=under;spec*=under;
#endif
 }
 vec3 lit=base*irradiance+spec;
 lit+=magic*vec3(1.,.645,.311)*(k==2.||k==4.?.687:.198);
 lit=shoulder(lit);
 if(bloom){
   float pale=smoothstep(.314,.562,lit.r)*(1.-smoothstep(.596,.829,lit.r))*(1.-smoothstep(.064,.226,lit.r-lit.b));
   lit+=vec3(.096,.076,.074)*pale*fillMul;
 }
 if(ink.a>.0){
   float ratio=k==15.?.811:k==29.?.826:k==17.?.695:.764;
   float lamp=k==30.?windowPower(id>11.?id-12.:id):indoor;
   vec3 closed=mix(vec3(.31,.424,.603),vec3(1.),lamp);
   // 投影是在原来那套夜光里画的。换了天色就按现在的光和那时的光之比来提亮或压暗
   vec3 now=clamp((ambient*ambMul+key*keyMul+(bounced+light)*lampMul)/max(still,vec3(.02)),.25,3.2);
   vec3 raw=ink.rgb;

#ifdef ANY_TINT
   if(k==15.)raw=recolor(raw,matAvg[1],matTint[1]);
   else if(k==31.)raw=recolor(raw,matAvg[2],matTint[2]);
   else if(k==29.)raw=recolor(raw,matAvg[6],matTint[6]);
   else if(k==1.||k==30.)raw=recolor(raw,matAvg[0],matTint[0]);
#endif
   raw*=partTint;
   vec3 layer=raw*mix(closed,vec3(1.),smoothstep(2.41,2.93,L0.y));
   // 窗格后面透亮的纸，不能印到凸出来的木条上
   float keep=k==1.?1.-smoothstep(.47,.813,ink.g):1.;
   if(room){
     layer*=1.+part.w;
     float candles=smoothstep(.12,1.22,warm)*(1.-smoothstep(2.54,2.96,L0.y));
     layer*=vec3(1.)+vec3(.367,.196,.066)*candles*lampMul;
     layer=length(now-vec3(1.))<.004?layer:shoulder(layer*now);
     lit=mix(lit,layer,ink.a*ratio*keep*(1.-max(snow,win*step(2.688,L0.y))));
   }else if(fur){
     float fibre=smoothstep(.305,.62,ink.r)*(1.-smoothstep(.15,.354,abs(ink.r-ink.b)));
     lit=mix(lit,raw*mix(vec3(1.),now,.8),ink.a*.879*fibre)+vec3(.07,.036,.011)*rim*lampMul;
   }else{
     float ratio=k==31.?.638:k==34.?.43:k==1.?.421:k==42.?.677:.776;
     vec3 stain=raw*now;
     if(k==31.)stain*=vec3(.96,.987,1.);
     if(k==31.||k==42.||k==1.)stain=clamp(stain,.622*lit,lit*1.32+.044);
     lit=mix(lit,stain,ink.a*ratio*(1.-snow));
   }
 }
 if(tea){
   float pool=exp(-sq((Q.x+5.694)*.839)-sq((Q.z+.513)*.801));
   float edge=exp(-sq((Q.x+4.829)*1.09)-sq((Q.z-1.625)*1.199));
   lit*=vec3(1.)+(vec3(.222,.19,.164)*pool+vec3(.324,.233,.135)*edge)*((k==31.||k==34.||k==42.)?1.22:.476)*(1.-.82*snow)*lampMul;
 }
 gl_FragColor=vec4(lit+.012*grain,1.);
}`.replace('void main(){','uniform float amp;uniform vec3 keyDir,poolMul,windowLitTint;uniform float wallLum;\nvoid main(){');
