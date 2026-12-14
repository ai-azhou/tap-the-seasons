// 零件库。每种零件按自己的原始坐标造，open() 负责把它放到配置写的位置。
const lampModels=[],kinds={};
const houseAt=p=>sub(p,[5.54,0,0]).multiply(V(.93,.91,.88)).applyAxisAngle(up,.374).add(V(5.335,0,-.09));
const listOf=t=>Object.entries(CFG.parts).filter(([,p])=>p.type===t);

// —— 铜铃：船头的钩子上，或者自己带一根木架 ——
kinds.bell=(id,cfg)=>{
 const hung=!cfg.at&&base.hook,o=open(id,'bell',hung?{...cfg,at:undefined}:cfg,hung?base.hook:[0,0,0],{fixed:!!hung});
 const bp=hung?v(base.hook):V(.17,1.46,0);
 if(!hung){start(id+'-post');tube([[-.28,0,0],[-.27,.7,.01],[-.235,1.34,0],[-.1,1.55,0],[.17,1.535,0]],t=>.052-.014*t,dark,1,26,9);cyl([-.28,.03,0],.15,.07,0x857063,5,16);rod([-.235,1.2,0],[.02,1.52,0],.02,oak);end();foot({r:.22})}
 o.movers=[piece(id,bp,()=>{
  rod([0,0,0],[0,-.32,0],.012,gold,16);
  tube(Array.from({length:16},(_,j)=>ring(j*tau/15,.057)).map(p=>[p.x,p.z-.34,0]),.019,brass,16);
  mapping((u,w)=>[.603+.030*sin(tau*u),.66-.319*w,13],()=>lathe([0,-.9,0],[[.012,.52],[.099,.49],[.142,.448],[.147,.34],[.164,.117],[.196,.052],[.213,.032],[.218,0],[.182,-.006],[.169,.036]],0xf2ddc6,36,32));
  for(let h of [-.862,-.792,-.482])cyl([0,h,0],h<-.85?.216:h<-.62?.181:.154,.019,gold,16,25);
  ball([0,-.90,0],.066,.063,.066,dark,16)
 })];
 aim(add(bp,[0,-.64,0]),.35);o.bounds=[add(bp,[-.13,-.98,0]),add(bp,[0,.2,0])];o.swingPivot=o.movers[0]
};

// —— 小楼：两层（或一层）木楼，能换成用户画的墙面 ——
kinds.house=(id,cfg)=>{
 const hx=5.54,hz=0,floors=cfg.floors||2,drop=floors===1?1.335:0,pic=cfg.walls==='picture',o=open(id,'house',{...cfg,yaw:(cfg.yaw??0)},[5.335,0,-.09],{kind:1,windows:20});
 const inner=new T.Group();o.body.add(inner);
 const hr=.374,home=p=>sub(p,[hx,0,0]).multiply(V(.93,.91,.88)).applyAxisAngle(up,hr).add(V(hx-.205,0,-.09));
 start(id,inner);inner.rotation.y=hr;inner.scale.set(.93,.91,.88);inner.position.copy(home([0,0,0]));o.home=home;
 seed=3955813202;
 const roof=(x,z)=>{let a=abs(x)/1.5,b=abs(z)/2.24;return V(hx+x,3.642-drop-.693*a+.153*a*a+.086*b**6*(.65+a),z)};o.roof=roof;
 const xwall=[4.48,6.6];let windowIndex=0;
 function screen(x,y,z,angle,w,h,lit=true){
  let axis=ring(angle),face=ring(angle+PI/2),p=V(x,y,z);
  function beam(u,v,w0,h0,depth=.034,c=wood,offset=.0){
    box(p.clone().addScaledVector(axis,u).addScaledVector(up,v).addScaledVector(face,offset),w0,h0,depth,c,1,angle)
  }
  if(lit)box(p,w,h,.023,shade(0xffa260,r(.9,1.23)),11,angle,windowIndex++%11);
  for(let s of signs){beam(s*(w/2-.026),0,.052,h,.07);beam(0,s*(h/2-.035),w,.07,.07)}
  const count=round(w/.105);
  for(let j=1;j<count;j++)beam((j/count-.5)*w,0,j%4?.015:.032,h,.055,j%4?wood:dark);
  for(let t of [-.36,-.26,.26,.36])beam(0,t*h,w,.018,.057);
  for(let j=0;j<count;j+=3)for(let s of signs)beam((j/count-.5+.5/count)*w,s*h*.31,.016,h*.112,.055);
 }
 if(pic)pictureWalls(cfg,xwall,floors,drop,roof);
 else for(let j=0;j<floors;j++){
  let level=j*1.335+.246,W=j?2.73:2.48,D=j?4.16:3.9;
  for(let t of [-.09,-.017,.024])box([hx,level+t,hz],W+(t<0?.0:.054),.087,D+t*.34,t===-.017?oak:wood);
  for(let a of xwall){
   for(let z of [-1.68,-.638,.638,1.68]){
    box([a,level+.65,z],.10,1.35,.10,0x743e23);
    for(let y of [.064,1.193])box([a,level+y,z],.14,.089,.138,oak);
   }
   for(let t of signs){
    box([a,level+.17,t*1.153],.066,.286,.98,oak);
    screen(a,level+.782,t*1.163,PI/2,.923,.89);
    if(a<5)screen(a-.078,level+.65,t*.54,PI/2,.173,1.11,false)
   }
   if(a>6)screen(a,level+.689,0,PI/2,1.24,1.145);
   box([a,level+1.263,0],.114,.106,3.63,wood)
  }
  for(let t of signs){
   let z=1.68*t;
   box([hx,level+.159,z],2.13,.216,.069,oak);
   box([hx,level+1.25,z],2.19,.112,.1,wood);
   if(!j||t<0)screen(hx,level+.755,z,0,1.76,.96);
   else for(let s of signs)box([hx+s*.75,level+.72,z],.053,1.08,.069,dark);
   for(let x of [4.624,6.456])box([x,level+.8,z],.26,1.11,.048,0xe4bb8c,0);
  }
  if(j){
   for(let s of signs){
    for(let t=0;t<5;t++)rails([hx+s*1.31,level+.063,-2+.8*t],[hx+s*1.31,level+.063,-1.2+.8*t],.327,dark);
    for(let t=0;t<3;t++)rails([hx-1.31+t*.873,level+.063,s*2],[hx-.437+t*.873,level+.063,s*2],.327,dark)
   }
  }
  box([hx,level+.426,0],.85,.082,1.11,dark);
  for(let s of signs){
   box([hx,level+.245,s*.774],.59,.058,.31,wood);
   for(let t of signs){
     box([hx+s*.35,level+.227,t*.45],.054,.405,.053,dark);
     box([hx+s*.22,level+.14,t*.77],.051,.22,.18,dark)
   }
   cyl([hx,level+.49,s*.336],.11,.043,ivory,17)
  }
  ball([hx,level+.54,0],.103,.109,.115,0x88a58c,17);
 }
 for(let j=0;j<3;j++)box([3.71+j*.218,.041+.038*j,0],.227,.087+j*.076,1.83,0xc9814a);
 for(let s of signs)rod([3.61,.079,s*.94],[4.29,.305,s*.94],.051,oak);
 const RC=KIT.meta.roof?.cols||10,RR=KIT.meta.roof?.rows||8;
 for(let s of signs){
  let tri=y=>y-drop;
  if(!pic)quad([4.09,tri(2.86),s*1.716],[6.99,tri(2.86),s*1.716],[5.551,tri(3.58),s*1.716],[5.529,tri(3.58),s*1.716],0xefcd8a);
  for(let t of signs){
   const pts=Array.from({length:7},(_,j)=>add(roof(t*j/4,2.22*s),[0,-.067,0]));tube(pts,.089,wood,1,13,7)
  }
  // 雪顺着瓦沟起伏，到檐口再翻下来
  const cap=(u,w)=>{
    let z=4.561*(w-.5),a=u*1.583;
    let packed=.01*sin(5.9*z+3.42*a)+.014*sin(13*z+6.2*a)+.007*cos(29*z+9*a)+.004*sin(58*u+49*z);
    let wave=.024*cos(tau*(29*w-.5))*(1-.63*u**6);
    return add(roof(s*a,z),[0,.115+wave+packed-.048*u**21+.021*u**7*(1+cos(z*7.9)),0])
  };
  grid(30,232,cap,0xf1f4ff,44);
  grid(232,5,(w,v)=>{
    let z=4.561*(w-.5),p=cap(1,w);
    return add(p,[s*(.021*sin(PI*v)-.069*v*v),-v*(.127+.023*cos(14*z)+.033*sin(7*z)+.018*cos(z*23)),0]);
  },0xe0ebf6,44);
  for(let edge of [0,1])grid(26,4,(u,w)=>add(cap(u,edge),[0,-.136*w,(edge?1:-1)*(.012*sin(PI*w)-w*.028)]),0xe2e9f4,44);
  const columns=29,rows=11;
  for(let j=0;j<columns;j++){
    for(let m=0;m<rows;m++){
      let varH=r(-.004,.004),worn=r(.88,1.134);
      const arcPos=(u,w,t=0)=>{
        let b=(u-.5)*2,arc=sqrt(max(.006,1.-b*b*.947));
        let z=((j+.5+b*(.494-.066*t))/columns-.5)*4.55;
        let a=(m+w*1.159)/rows;
        let h=varH-.035+(.05-.015*t)*arc+.023*w-.006*m/rows-.006*t;
        return add(roof(s*a*1.529,z),[0,h,0])
      };
      let tint=shade(0xf7eee6,worn);
      mapping((u,w)=>[(j%RC+.025+.95*u)/RC,(m%RR+.014+.951*w)/RR,-3],()=>{
        grid(10,3,(u,w)=>arcPos(u,w),tint,15);
        grid(10,1,(u,w)=>arcPos(u,1,1-w),shade(tint,.59),15);
      });
      if(m===rows-1){
        grid(10,2,(u,w)=>arcPos(u,.23+.77*w,1),0x252529,15);
        grid(8,2,(u,w)=>add(arcPos(u,.25+.75*w,1),[0,-.067*sin(PI*u),0]),0x1e1e20,15);
      }
      if(!j||j===columns-1)grid(1,2,(u,w)=>add(arcPos(j?1:0,w),[0,-.054*u,0]),0x444144,15);
    }
  }
  grid(8,14,(u,w)=>add(roof(s*1.54*u,4.55*(w-.5)),[0,-.042,0]),0x37271f,1);
  tube(Array.from({length:16},(_,j)=>add(roof(s*1.505,-2.26+4.52*j/15),[0,-.062,0])),.047,dark,1,22);
  for(let t of signs)tube(Array.from({length:12},(_,j)=>add(roof(s*j*1.545/11,2.222*t),[0,.011,0])),.054,0x615f5a,15,21,10);
 }
 const crownLine=arc([[hx,3.917,-2.45],[hx,3.791,-2.28],[hx,3.724,-1.67],[hx,3.714,0],[hx,3.724,1.67],[hx,3.791,2.28],[hx,3.917,2.45]].map(p=>[p[0],p[1]-drop,p[2]]));
 tube(crownLine,.064,0x373639,15,54,10);
 for(let i=0;i<29;i++){
  const c=shade(0x706d69,.907+.096*sin(19*i));
  grid(13,5,(u,w)=>{
    let t=(i+.008+w*.981)/29,o=crownLine.getPoint(t),k=.077*(.842+.158*min(1,w*5,5-5*w));
    return add(o,[cos(tau*u)*k,sin(tau*u)*k,0]);
  },c,15)
 }
 for(let t of [0,1])ball(crownLine.getPoint(t),.067,.074,.05,0x5c5853,15,12,9);
 tube(crownLine.getPoints(40).map(p=>add(p,[0,.065,0])),t=>.077+.008*sin(33*t),0xeaf1fb,44,48,9);
 {
  const restore=seed;seed=71934;
  for(let s of signs){
    for(let i=0;i<46;i++){
     let a=r(.23,1.465),z=pick([-1,1])*(1.7+r(-.55,.48));
     if(i%7===0)z=r(-1.57,1.58);
     let p=roof(s*a,z);p.y+=.019;
     for(let j=0;j<5;j++){
       let q=add(p,[r(-.052,.051),r(-.015,.012),r(-.04,.041)]);
       ball(q,r(.014,.039),r(.01,.022),r(.017,.033),shade(0x828145,r(.63,1.14)),45,6,4)
     }
    }
    for(let j=0;j<31;j++){
      let p=roof(s*r(.284,1.481),r(-2.08,2.05)),a=r(0,6),rad=r(.126,.223);
      p.y+=.039;
      mapping(cell(5,j<16?j%8:8+j%8,4),()=>grid(4,4,(u,w)=>{
        let q=ring(a,(u-.5)*rad).add(ring(a+PI/2,(w-.5)*rad));
        q.y=-.351*s*q.x+.028*sq(2*u-1);
        return add(q,p)
      },0xfff3e9,38,0,p))
    }
  }
  seed=restore
 }
 // 门扇是活的合页，屋里的陈设退在桌子后面。取图框用参考图的像素坐标
 function panel(idx,rect,p,axis,w,h,intensity,id){
  let [x,y,X,Y]=rect,off=idx===7?75:131,scale=idx===7?450:337.5;
  mapping((u,t)=>[lerp(x,X,u)/600,(lerp(Y,y,t)-off)/scale,-idx-1],()=>{
   grid(4,4,(u,t)=>add(add(p,mul(axis,(u-.5)*w)),[0,(t-.5)*h,0]),shade(0xffefe0,intensity),30,id)
  })
 }
 if(!pic)for(let j=0;j<floors;j++){
  let y=.246+1.335*j;
  for(let s of signs){
    box([4.78,y+.28,s*.288],.062,.432,.059,dark);
    cyl([4.74,y+.532,s*.263],.071,.056,ivory,17,18)
  }
  box([4.78,y+.47,0],.411,.071,.815,0x694324);
  box([4.813,y+.54,-.093],.177,.056,.229,wood);
  box([4.81,y+.701,-.093],.136,.261,.178,0xffce8a,11,0,j*4);
  box([4.81,y+.858,-.093],.172,.042,.224,dark);
  for(let s of signs)for(let t of signs)box([4.81+s*.067,y+.705,-.093+t*.089],.011,.293,.01,dark);
  lathe([4.692,y+.501,.134],[[.049,0],[.088,.088],[.073,.137],[.039,.177],[.047,.215]],0x92ae96,17);
  panel(6,[283,306,317,416],[6.115,y+.694,0],V(0,0,1),1.36,1.132,1.14,12+j*4);
  for(let s of signs){
   let pivot=V(4.379,y+.682,s*.596),axis=V(-.578,0,-s*.816);
   for(let f of [1,-1]){
    let q=add(pivot,mul(axis,.133));q.x+=.013*f;
    panel(6,[243,306,268,418],q,axis,.266,1.119,1.31,12+j*4+(s>0?1:2));
   }
   for(let a of [0,.26]){
    let p=add(pivot,mul(axis,a));box(p,.033,1.127,.034,wood)
   }
   box([4.421,y+1.224,s*1.154],.083,.075,.938,oak);
   for(let a of [-.36,.36])box([4.393,y+1.185,s*1.154+a],.11,.111,.069,dark)
  }
  panel(8,j?[140,178,463,252]:[120,304,476,445],[6.681,y+.684,0],V(0,0,-1),3.42,1.206,1.18,8+j);
 }
 if(!pic){
  if(floors>1)panel(7,[211,214,388,265],[hx,2.378,-.722],V(1,0,0),1.98,.938,1.174,16);
  for(let s of signs){
   panel(7,[203,349,398,458],[hx,1.006,1.707*s],V(1,0,0),1.763,.951,1.08,18+(s>0?1:0));
   for(let j=1;j<11;j++)box([hx-.882+j*.16,1.01,1.73*s],.018,.945,.034,oak)
  }
 }
 // 山花、翘角、矮几和高瓶
 for(let s of signs){
  let z=1.771*s;
  if(!pic)for(let j=0;j<8;j++){
   let a=j*PI/4;
   ball([hx+.094*cos(a),3.172-drop+.082*sin(a),z],.046,.021,.018,gold,16,8,5,E(0,0,a));
  }
  if(!pic)for(let k=0;k<floors;k++){
   let y=.246+1.335*k;
   for(let a of xwall){
    for(let side of signs){
     let p=V(a+side*.054,y+1.225,s*1.668);
     tube([add(p,[.066*side,-.201,0]),add(p,[.099*side,-.098,0]),add(p,[.215*side,.012,0])],.03,wood)
    }
   }
   let p=V(hx+s*.76,y+.078,.79);
   lathe(p,[[.067,0],[.122,.114],[.081,.247],[.05,.279],[.072,.315]],0xa9865b,17);
   for(let a=0;a<4;a++){
    let b=add(p,[0,.316,0]),q=add(b,ring(1.7*a,.114,.23+.113*cos(a)));
    rod(b,q,.009,wood);ball(q,.039,.041,.036,0xffcb8a)
   }
   for(let x of [4.3,6.75])for(let i=0;i<7;i++)box([x,y+1.235,s*(.054+.079*i)],.061,.144,.022,dark);
   box([6.061,y+.213,s*1.231],.42,.29,.435,dark);
   box([6.061,y+.391,s*1.231],.488,.053,.468,oak);
   box([6.061,y+.559,s*1.231],.196,.262,.206,0xffb258,11,0,7);
   for(let h of [.431,.689])box([6.061,y+h,s*1.231],.239,.028,.238,brass);
  }
 }
 end();
 o.indoor=[];
 for(let [p,sh] of [[[4.17,1.123,.048],1],[[5.64,2.18,.636]],[[5.58,.972,1.37]],[[5.7,1.01,-1.4]]]){
  if(p[1]>2&&floors<2)p=[p[0],p[1]-1.1,p[2]];
  lampLight(home(p),.878,{role:'indoor',...(sh?{shadow:4,target:[3.1,.11,.13]}:{})})
 }
 aim(home([5.58,1.75-drop*.5,0]).setComponent(1,1.75-drop*.5).setX(5.58).setZ(0),1.88-.4*(drop?1:0));
 for(let x of [-1.49,1.49])for(let s of signs)o.bounds.push(home(roof(x,s*2.23)),home([hx,3.94-drop,s*2.41]));
 o.bounds.push(home([3.6,0,-1]),home([3.6,0,1]),home([6.9,0,-2]),home([6.9,0,2]));
 foot({poly:[[4.12,-2],[6.9,-2],[6.9,2],[4.12,2]].map(([x,z])=>home([x,0,z]))});o.tall=3.6-drop;
 if(cfg.eaveLamps!==false)o.eaves=[[4.276,1.571,-1.44],[4.276,1.571,1.44]].map((p,i)=>[home(p),home([4.254,1.226,[-1.448,1.448][i]])]);
 o.ends=[home([4.504,2.456-drop,1.68]),home([4.49,2.385-drop,1.68]),home([4.504,2.456-drop,-1.68])]
};
// 用户自己画的墙面：正面、山墙、背面各一张平铺，厚度由明暗算出来的凹凸和真柱子撑
function pictureWalls(cfg,xwall,floors,drop,roof){
 const hx=5.54,y0=.17,under=x=>roof(x-hx,0).y-.1,top=under(xwall[0]);
 // 墙的外形照着图里的轮廓走：每一竖条从哪儿到哪儿有墙，收图的时候量好了
 const wall=(tile,n,place,H)=>{
  const M=KIT.meta[['wall_front','wall_gable','wall_back'][tile-6]]||{},E=M.edge||[[0,1],[0,1]],at=u=>{const q=u*(E.length-1),i=min(E.length-2,floor(q)),t=q-i;return [0,1].map(k=>lerp(E[i][k],E[i+1][k],t))};
  mapping((u,w)=>{const [a,b]=at(u);return [u,lerp(b,a,w),-tile-1]},()=>grid(n,24,(u,w)=>{const [a,b]=at(u);return place(u,1-lerp(b,a,w),H)},0xffffff,52,0))
 };
 box([hx,.1,0],2.6,.2,4.0,wood);box([hx,.215,0],2.5,.05,3.9,oak);
 // 里面垫一层素木墙，图上镂空的地方不会看穿
 for(const x of xwall)box([x+(x<hx?.05:-.05),(top+y0)/2,0],.05,top-y0,3.42,0x5a3a28);
 for(const s of signs)grid(12,1,(u,w)=>{const x=lerp(xwall[0],xwall[1],u);return V(x,w?under(x):y0,s*1.69)},0x5a3a28,1);
 wall(6,40,(u,h)=>V(xwall[0]-.01,lerp(y0,top,h),lerp(-1.78,1.78,u)));
 wall(8,40,(u,h)=>V(xwall[1]+.01,lerp(y0,top,h),lerp(1.78,-1.78,u)));
 // 山墙：图带尖顶就让尖顶伸进屋檐下，平顶就只到檐口
 const G=KIT.meta.wall_gable?.edge,flat=G?max(G[floor(G.length*.12)][0],G[floor(G.length*.88)][0]):0,tall=flat>.06&&flat<.5?1-flat:1;
 for(const s of signs)wall(7,40,(u,h)=>{const x=lerp(xwall[0]-.02,xwall[1]+.02,s>0?u:1-u);return V(x,min(under(x),lerp(y0,top-.1,h/tall)),s*1.76)});
 for(const x of xwall)for(const z of [-1.76,1.76])box([x,(top+y0)/2,z],.12,top-y0,.12,0x743e23);
 for(const x of xwall)box([x,top-.02,0],.12,.11,3.6,wood)
}

// —— 一只灯笼 ——
function lantern(id,pos,radius,ord,group){
 let p=v(pos),i=lampLight(p,.412,{role:'lantern',ord,group,flick:lights.length,...(group.shadowAt===ord?{shadow:3}:{})});
 const info=lampInfo[i];if(info.shadow){const w=toWorld(p);info.target=V(w.x+.09,0,w.z-1.27)}
 const L=piece(id+'-paper'+ord,add(p,[0,radius*1.74,0]),()=>{
  rod([0,0,0],[0,-.86*radius,0],.009,brass);
  let center=V(0,-radius*1.74,0);
  ball(center,radius,radius*.905,radius,ivory,10,24,12,null,ord);
  for(let s of signs)cyl(add(center,[0,s*radius*.886,0]),radius*.378,.032,brass,16);
  for(let j=0;j<12;j++){
    let a=j*PI/6,pts=[];
    for(let t=0;t<9;t++){let b=lerp(-1.19,1.19,t/8);pts.push(add(center,ring(a,radius*1.005*cos(b),radius*.91*sin(b))))}
    tube(pts,.0025,0xe09c50,16,10,4)
  }
 });
 lampModels.push({o:L,ord,group,n:lampModels.length});
}
// —— 灯笼串：两头挂在树、楼或自己写的位置上；一头没处挂就立一根杆子 ——
const spotsOn=(name,at,other)=>{
 const o=parts[name];
 if(Array.isArray(name))return v(name);
 if(o?.type==='tree')return o.tie(at);
 if(o?.ends)return toWorld(o.ends[at?1:0],o);
 if(!o)return null;
 // 用户自己的东西：挂在朝着另一头的那一侧，差不多檐口的高度
 const q=Array.isArray(other)?v(other):parts[other]?.at||V(0,0,0),d=V(q.x-o.at.x,0,q.z-o.at.z).normalize(),h=(o.top||o.tall||1.6)*o.size,w=o.spread?hypot(o.spread[0]*d.x,o.spread[1]*d.z):.2;
 return V(o.at.x+d.x*w,o.at.y+h*.7,o.at.z+d.z*w)
};
kinds.lanterns=(id,cfg)=>{
 const A=cfg.from||'tree',B=cfg.to||'house',boatTree=parts[A]?.type==='tree',house=parts[B]?.type==='house';
 let a=spotsOn(A,0,B),b=spotsOn(B,0,A),path;const n=cfg.count??8;
 if(!a||!b)return;
 const o=open(id,'lanterns',{},[0,0,0],{fixed:true,kind:3});o.own=cfg;
 const post=p=>{const g=base.ground(p.x,p.z);rod([p.x,g,p.z],[p.x,p.y+.12,p.z],.03,dark,1,8);cyl([p.x,g+.04,p.z],.1,.08,0x857063,5,12);ball([p.x,p.y+.15,p.z],.045,.045,.045,brass,16,8,6);foot({at:[p.x,p.z],r:.1})};
 start(id);
 const radius=.158*(cfg.size??1),group=o;
 if(boatTree&&house&&parts[A].form==='leaning'&&!cfg.sag){
  // 原版的走线：中段几个点记成相对两头的偏移，树和楼挪了也跟着走
  const t0=V(-4.488,3.287,-.981),h0=houseAt([4.504,2.456,1.68]),h1=houseAt([4.49,2.385,1.68]),blend=(p,t)=>{const A0=mix(t0,h0,t),A1=mix(a,b,t);return add(A1,sub(p,A0))};
  const k=x=>clamp((x-t0.x)/(h0.x-t0.x));
  path=[a,...[[-3.01,2.773,.686],[-1.13,2.575,1.07],[.42,2.452,1.33],[2.876,2.258,1.245]].map(p=>blend(v(p),k(p[0]))),b];
  const a2=parts[A].tie(1),b2=spotsOn(B,1,A),t1=V(-.79,3.815,-.817),blend2=p=>{const t=clamp((p[0]-t1.x)/(h1.x-t1.x));return add(mix(a2,b2,t),sub(p,mix(t1,h1,t)))};
  tube([a2,...[[-.619,3.24,.104],[.556,2.473,1.035],[2.38,2.295,1.203]].map(blend2),b2],.007,0xbe955e,1,31,5);
 }else{
  const sag=cfg.sag??.5,side=cfg.bow??0,d=sub(b,a),nrm=V(-d.z,0,d.x).normalize();
  if(Array.isArray(A))post(a);if(Array.isArray(B))post(b);
  path=Array.from({length:7},(_,i)=>{const t=i/6,s=4*t*(1-t);return mix(a,b,t).addScaledVector(up,-sag*s).addScaledVector(nrm,side*s)})
 }
 const cord=arc(path);
 tube(cord,.010,0xac8658,1,44,5);end();
 o.shadowAt=floor(n/2);
 const at=n===8?[.054,.169,.287,.402,.532,.652,.759,.861]:Array.from({length:n},(_,i)=>(i+.6)/(n+.2));
 at.forEach((t,i)=>{const p=add(cord.getPointAt(t),[0,-.26,0]);lantern(id,p,radius,i,o);aim(p,.235)});
 o.next=n;o.count=n
};
// 树枝和屋檐下单挂的几盏，跟着同一串一起亮
function extraLanterns(){
 const strings=order.filter(o=>o.type==='lanterns'),lead=strings[0];
 for(const h of order.filter(o=>(o.type==='tree'&&o.hangLamps)||o.eaves)){
  cur=h;baseGroup=h.body;const list=h.hangLamps||h.eaves,g=lead||h;if(g===h){h.next=0;h.kind||=3}
  for(const [src,p] of list){
   start(h.id+'-cord'+g.next);rod(src,add(p,[0,.271,0]),.009,oak);end();
   lantern(h.id,p,.158,g.next,g);if(h.eaves)(h.eaveSeq??=[]).push([g,g.next]);
   if(lead){const w=toWorld(p);lead.targets.push([toLocal(w,lead),.235,null])}
   g.next++;g.count=g.next
  }
 }
}
// —— 落地灯 ——
kinds.lamps=(id,cfg)=>{
 const o=open(id,'lamps',{},[0,0,0],{fixed:true,kind:3});
 start(id);(cfg.spots||[]).forEach(([x,z,H=.4],n)=>{
  let p=V(x,base.ground(x,z)+(paved(x,z)?.06:0),z);const at=y=>add(p,[0,y,0]),q0=p.clone();
  cyl(at(.035),.115,.068,dark);
  if(H>.43){rod(at(0),at(H),.023,oak);rod(at(H),add(at(H),[.21,0,0]),.022,oak);p=add(p,[.175,0,0])}
  for(let s of signs)box(at(H-.13+s*.103),.227,.032,.226,dark);
  box(at(H-.13),.162,.193,.158,0xffd485,11,0,10);
  for(let s of signs)for(let t of signs)box(add(at(H-.13),[s*.082,0,t*.082]),.016,.217,.016,brass);
  lampLight(at(H-.119),.68,{gain:n<2?1.27:1,role:'lamp',...(n===0?{shadow:2,target:[q0.x+.82,0,q0.z-.91]}:{})});
  aim(at(H-.13),.24);foot({at:[q0.x,q0.z],r:.13})
 });end()
};

// —— 茶席 ——
kinds.tea=(id,cfg)=>{
 const tea=V(-5.22,0,.09),o=open(id,'tea',cfg,tea,{kind:2});start(id);seed=664703057;
 aim(add(tea,[0,.4,0]),.692);foot({poly:[[-.62,-1.0],[.62,-1.0],[.62,1.0],[-.62,1.0]].map(([x,z])=>add(tea,[x,0,z]))});o.tall=.7;
 box(add(tea,[0,.314,0]),1.149,.076,.841,0x443029);
 mapping((u,w)=>[.027+.823*u,.361+.116*w,-5],()=>grid(1,1,(u,w)=>add(tea,[(u-.5)*1.144,.353,(w-.5)*.842]),0xb7b1b1,42));
 for(let s of signs){
  box(add(tea,[s*.576,.33,0]),.021,.055,.868,0x4b3222);
  box(add(tea,[0,.33,s*.427]),1.153,.055,.021,0x4b3222)
 }
 box(add(tea,[0,.255,0]),1.075,.063,.757,dark);
 for(let x of signs)for(let z of signs)box(add(tea,[x*.456,.151,z*.299]),.096,.292,.091,ebony);
 const jade=cfg.color?hex(cfg.color):0xacc9b7,pot=add(tea,[-.169,.369,-.082]);
 lathe(pot,[[.001,0],[.081,.004],[.098,.009],[.098,.018],[.127,.037],[.147,.068],[.158,.111],[.151,.158],[.128,.19],[.105,.207],[.096,.222],[.106,.224],[.11,.232],[.087,.244],[.063,.252],[.03,.256],[.019,.264],[.035,.279],[.032,.292],[.02,.299],[.001,.301]],jade,17,42);
 cyl(add(pot,[0,.221,0]),.103,.009,0x644731,36,34);
 tube([add(pot,[-.09,.111,0]),add(pot,[-.18,.084,0]),add(pot,[-.237,.144,0]),add(pot,[-.179,.211,0]),add(pot,[-.065,.202,0])],.022,jade,17,19);
 tube([add(pot,[.084,.057,0]),add(pot,[.176,.118,0]),add(pot,[.208,.201,0]),add(pot,[.273,.215,0])],t=>.059-.037*t,jade,17);
 for(let [x,z] of [[-.377,.214],[.004,.203],[.325,.221],[.252,-.253]]){
  let p=add(tea,[x,.367,z]);lathe(p,[[.048,0],[.061,.017],[.073,.032],[.084,.063],[.09,.104],[.087,.11],[.078,.104],[.063,.021],[.001,.02]],jade,17,32);cyl(add(p,[0,.087,0]),.079,.008,0x643217,16,26)
 }
 for(let s of signs){
  let p=add(tea,[0,.06,s*.771]);
  mapping((u,w)=>[.5+.096*cos(tau*u)*sin(PI*w),.769+.093*sin(tau*u)*sin(PI*w),12],()=>ball(p,.346,.069,.307,0xe5d6c7,34,26,11));
  tube(Array.from({length:24},(_,i)=>add(p,[.326*cos(tau*i/23),.023,.281*sin(tau*i/23)])),.013,gold)
 }
 end();
 o.spouts=[add(pot,[.26,.226,0])];
 lampLight([-5.69,1.56,-.656],2.49,{gain:1.171,role:'fill',shadow:1,target:[-5.63,0,0],tea:true})
};

// —— 兔子：连续截面的身体，一根根短毛 ——
kinds.rabbit=(id,cfg)=>{
 const bunnyBase=V(-6.481,.008,.085),ears=[],o=open(id,'rabbit',cfg,bunnyBase,{kind:4});seed=664703057;
 aim(add(bunnyBase,[0,.359,0]),.394);foot({r:.34});o.tall=.95;o.bounds=[add(bunnyBase,[0,1,0])];
 function coat(param,N,M,hair,dir){
  const fur=(u,t)=>[.623+.05*cos(tau*u)*sin(PI*t),.337+.048*sin(tau*u)*sin(PI*t),11];
  mapping(fur,()=>grid(N,M,param,0xfffbf7,35));
  for(let i=0;i<hair;i++){
    let u=r(),w=r(.038,.958),p=param(u,w),dx=sub(param(u+.001,w),p).normalize(),dy=sub(param(u,w+.001),p).normalize();
    let n=V().crossVectors(dy,dx).normalize();
    let tip=add(add(p,mul(n,r(.0028,.0084))),mul(dy,dir*r(.005,.0175)));
    let depth=dir>0?.00176:.00209;
    let start=batch.P.length/3,c=shade(0xfff7f2,r(.915,1.054));
    batch.N.push([start,n]);point(add(p,mul(dx,-depth)),c,40);point(add(p,mul(dx,depth)),c,40);point(tip,c,40);
    batch.I.push(start,start+1,start+2)
  }
 }
 const bunny=piece(id,bunnyBase,()=>{
  let b=0xfff5e9;
  let profile=arc([[-.021,.021,.035],[-.043,.043,.171],[-.069,.103,.219],[-.09,.172,.238],[-.089,.28,.244],[-.068,.353,.213],[.018,.402,.174],[.086,.435,.17],[.126,.473,.184],[.125,.523,.183],[.115,.581,.159],[.101,.643,.086],[.082,.665,.002]]);
  coat((u,t)=>{
    let a=tau*u,{x,y,z}=profile.getPoint(t);
    let brow=pow(max(0,cos(a)),5),snout=.029*exp(-sq((y-.486)*18))*brow;
    let cheek=.057*exp(-sq((y-.476)*23))*max(0,cos(a))*(1.-brow);
    let bib=.072*exp(-sq((y-.313)*8.59))*max(0,cos(a));
    return V(x+z*cos(a)+snout+bib+cheek,y,z*sin(a)*(.827+.062*sin(PI*t))+.019*sin(a*2)*cheek)
  },42,48,14800,-1);
  coat((u,w)=>{
    let a=tau*u,z=.084*sin(PI*w);
    return V(-.333+z*cos(a),.034+.175*w,-.026+z*sin(a)*.89)
  },18,14,1070,-1);
  ball([.342,.486,0],.012,.01,.014,0xbc7264,37,14);
  for(let s of signs){
   coat((u,w)=>{
    let a=u*tau,z=pow(.0001+sin(PI*w),.61);
    return V(-.127+.171*z*cos(a)-.012*w,.006+.354*w,s*(.103+.033*z)+.113*z*sin(a))
   },23,15,2520,-1);
   coat((u,w)=>{
    let a=u*tau,z=sin(PI*w);
    return V(-.032+.174*z*cos(a),-.002+.129*w,s*.124+.081*z*sin(a))
   },18,11,765,-1);
   coat((u,w)=>{
    let a=u*tau,r0=.052*pow(.001+sin(PI*w),.39),x=.169-.055*w;
    return V(x+r0*cos(a),.011+.307*w,s*.092+r0*sin(a)*.82)
   },16,13,908,-1);
   coat((u,w)=>{
    let a=u*tau,r0=.069*sin(w*PI);
    return V(.194+r0*cos(a),-.003+.087*w,s*.093+r0*sin(a)*.763)
   },17,12,431,-1);
   ball([.201,.55,s*.128],.032,.032,.019,0x4a3128,37,19,13);
   ball([.203,.552,s*.134],.026,.028,.017,0x1a1011,37,19,12);
   ball([.21,.564,s*.148],.006,.005,.004,0xfaf5e9,46,10,7);
   ball([.194,.546,s*.151],.003,.003,.002,0xaabdc3,46,8,6);
   for(let i=0;i<4;i++){
    let h=.458+i*.007;
    tube([[.286,h,s*.047],[.346,h-.021,s*.093],[.397,h+r(-.136,.053),s*r(.145,.204)]],t=>.00119-.0011*t,b,35,4,3)
   }
  }
 });
 for(let s of signs){
  let ear=piece(id+'-ear'+s,[.088,.605,s*.059],()=>{
   coat((u,t)=>{let a=u*tau,R=pow(.001+sin(PI*t),.58)*(.66+.45*t);
    return V(.048*cos(a)*R-.025*t*t,.334*t,s*.024*t+.063*sin(a)*R)
   },19,16,976,1);
   grid(8,14,(u,w)=>{let t=.117+w*.812,a=(u-.5)*1.97*sin(PI*w)**.61;
    let R=pow(.001+sin(PI*t),.58)*(.66+.45*t);
    return [.049*cos(a)*R-.025*t*t,.334*t,s*.024*t+.062*sin(a)*R]
   },(u,w)=>mix(C(0xe49584),C(0xffedda),abs(2*u-1)),35);
  },bunny);ear.rotation.x=s*.327;ears.push(ear)
 }
 // 重画投影按最初的姿势对位，跳起来、耳朵抖的时候也认得自己是哪根毛
 bunny.rotation.y=-1.03;ears.forEach((e,i)=>e.rotation.z=.497+.18*i+.031*sin(i));
 bunny.updateMatrix();const A=bunny.matrix.clone();
 for(const [node,M] of [[bunny,A],...ears.map(e=>{e.updateMatrix();return [e,A.clone().multiply(e.matrix)]})])for(const m of node.children)if(m.isMesh){
  let {root,position}=m.geometry.attributes,p=V();
  for(let j=0;j<position.count;j++){p.fromBufferAttribute(position,j).applyMatrix4(M);root.setXYZ(j,p.x,p.y,p.z)}
 }
 o.bunny={body:bunny,ears,y:bunnyBase.y}
};

// —— 秋千：挂在老树的横枝上，或者自己带架子 ——
kinds.swing=(id,cfg)=>{
 const tree=order.find(o=>o.type==='tree'),hung=!cfg.at&&tree?.form==='leaning',top=V(-4.879,2.715,-2.171);
 const o=hung?open(id,'swing',{at:[tree.at.x,tree.at.z],yaw:tree.cfg.yaw,size:tree.size,flip:tree.cfg.flip},[-2.63,0,-.3]):open(id,'swing',cfg.at?cfg:{...cfg,at:[0,0]},[-4.879,0,-2.171]);
 seed=3391435727;
 if(!hung){
  start(id+'-frame');
  for(let s of signs){for(let t of signs)tube([add([top.x,0,top.z],[s*.62,0,t*.46]),add([top.x,1.45,top.z],[s*.585,0,t*.2]),add(top,[s*.56,.04,0])],.062,0x8a5a38,1,12,9);rod(add([top.x,.95,top.z],[s*.6,0,-.3]),add([top.x,.95,top.z],[s*.6,0,.3]),.036,oak)}
  rod(add(top,[-.86,.07,0]),add(top,[.86,.07,0]),.066,0x7a4a2c,1,10);end();
  foot({r:.72});o.bounds=[add(top,[0,.2,0])]
 }
 const s0=piece(id,top,()=>{
  for(let s of signs){
    let x=s*.259;rod([x,0,0],[x,-1.994,0],.013,0xb98e5b);ball([x,-1.943,0],.032,.045,.034,oak);
    for(let j of signs)rod([x,-1.87,0],[x,-2.082,j*.109],.012,0xb88c61)
  }
  box([0,-2.02,0],.62,.054,.227,0xd08a51);
 });
 o.swingPivot=s0;o.movers=[s0];o.tall=2.8;
 aim([-4.879,.695,-2.171],.407,s0);aim([-4.879,1.368,-2.171],.329)
};

// —— 荷池 ——
kinds.pond=(id,cfg)=>{
 const o=open(id,'pond',{...cfg},[.86,0,.02],{kind:5});start(id);seed=2556937303;
 const pcenter=[.86,.034,.02];
 const pond=(a,t=1)=>add(pcenter,[1.245*t*cos(a)*(1-.218*cos(2*a))+.185*t*sin(a),0,2.14*t*sin(a)]);
 grid(96,9,(u,w)=>pond(tau*u,.001+w),0x679482,12);
 aim([1,.143,1.223],.953);aim([.736,.17,-1.279],.721);foot({poly:Array.from({length:24},(_,i)=>pond(i/24*tau))});o.flat=true;
 for(let i=0;i<104;i++){
  let a=tau*i/104,t=pond(a);stone(t,r(.083,.147),r(.053,.102),r(.073,.12),shade(0xab9885,r(.65,1.15)))
 }
 for(let i=0;i<32;i++){
  let a=r(0,tau),t=pond(a,r(.64,.9));stone(add(t,[0,.01,0]),.043,.042,.061,0x7c695b)
 }
 for(let i=0;i<36;i++){
  let t=pond(r(0,tau),sqrt(r(.06,.756)));t.y=.048+r(0,.029);
  let wide=r(.15,.299),rot=r(0,tau),rad=r(.15,.28),col=shade(0x638142,r(.6,1.29)),c3=floor(r(0,3)),c4=r(.74,1.15);
  if(cfg.lotus===false)continue;
  mapping(cell(6,c3,3,3,(u,w)=>[.5+.402*sin(u*tau)*w,.529+.406*cos(u*tau)*w]),()=>
  grid(28,6,(u,w)=>add(t,ring(rot+u*tau,w*wide,w*w*.027+.008*sin(u*39.)*w)),shade(0xf2f9ec,c4),14,.0,t))
 }
 for(let [x,z,R] of [[1.01,1.69,.186],[.362,1.23,.177],[1.63,1.31,.19],[1.154,.665,.113],[.51,-1.25,.164],[1.21,-1.578,.131],[.117,-.991,.096]]){
  let p=V(x,.132,z),t=r();if(cfg.lotus===false)continue;rod([x,.041,z],p,.014,0x506534,9.25);
  for(let j=0;j<21;j++){
   let a=j*2.399,h=1-j/28;
   mapping(cell(6,4,3,3,(u,t)=>[.5+.172*(u-.5),.55-.286*t]),()=>grid(5,7,(u,w)=>add(p,ring(a+(u-.5)*.94*pow(sin(PI*w),.72),R*(.092+w*h),R*(w*(1.32-h)-.132*sin(PI*w)+.21*sq(u-.5)))),
    (u,w)=>mix(C(0xfff8ba),C(0xffdfed),w),13,0,p,t))
  }
  for(let j=0;j<12;j++)ball(add(p,ring(j*2.4,.041,.091+.012*sin(j))),.008,.018,.01,0xffe554,13,5,3,null,0,p,t);
  ball(add(p,[0,.067,0]),.041,.036,.042,0xffbb43,13,10,6,null,0,p,t)
 }
 seed=3267125761;
 if(cfg.lotus!==false)for(let i=0;i<16;i++){
  let t=pond(r(0,tau),r(.4,.84)),angle=r(0,tau);t.y=.083;
  mapping(cell(6,8,3),()=>grid(4,4,(u,w)=>add(t,ring(angle,(u-.5)*.514,(w-.5)*.219)).add(ring(angle+PI/2,(w-.5)*.352)),0xe5d2b1,43,0,t))
 }
 end();
 lampLight([-.49,1.53,.16],.724,{role:'fill'})
};
// —— 拱桥 ——
kinds.bridge=(id,cfg)=>{
 open(id,'bridge',cfg,[.768,0,-.076],{kind:0});start(id);seed=2100052892;
 const arch=(u,z,H=0)=>[.768+(u-.5)*2.79,.078+.406*(1-sq(u*2-1))+H,z-.076],boards=KIT.meta.deck?.rows||12;
 grid(42,2,(u,w)=>arch(u,.814*(w-.5),-.018),dark,1);
 for(let i=0;i<27;i++){
  mapping((u,w)=>[w*.58,(i%boards+.01+.98*u)/boards,-2],()=>grid(3,3,(u,w)=>arch((i+.016+u*.968)/27,.858*(w-.5)),shade(0xf1e0d9,r(.85,1.16)),31))
 }
 for(let s of signs){
  let pts=(h)=>Array.from({length:18},(_,i)=>arch(i/17,s*.391,h));
  tube(pts(-.052),.064,oak,1,34,9);tube(pts(.276),.029,oak,1,30);
  tube(pts(.016),.024,wood,1,30);
  for(let i=0;i<=6;i++){
   let u=i/6;rod(arch(u,s*.395,-.018),arch(u,s*.395,.305),.027,wood);
   ball(arch(u,s*.395,.313),.037,.041,.037,brass,16,7,4)
  }
 }
 end();foot({poly:[[-1.42,-.45],[1.42,-.45],[1.42,.45],[-1.42,.45]].map(([x,z])=>V(.768+x,0,z-.076))});aim([.768,.45,-.076],.7);cur.tall=.8
};
// —— 踏石 ——
kinds.steps=(id,cfg)=>{
 open(id,'steps',{},[0,0,0],{fixed:true});start(id);seed=4290266765;
 let spots=cfg.spots;
 if(!spots&&cfg.path){const c=new T.CatmullRomCurve3(cfg.path.map(([x,z])=>V(x,0,z)),false,'centripetal'),n=max(2,round(c.getLength()/(cfg.gap||.5)));spots=Array.from({length:n+1},(_,i)=>{const p=c.getPointAt(i/n);return [p.x+.1*sin(i*2.6),p.z+.1*cos(i*2.2)]})}
 for(let [x,z] of spots||[]){
  let R=r(.219,.272),idx=floor(r(0,8)),a=r(0,tau),y=base.ground(x,z);const c=r(.804,.952);
  if(paved(x,z))continue;
  mapping(cell(8,idx,4,4,(u,w)=>[.5+.363*cos(u*tau)*w,.5+.362*sin(u*tau)*w]),()=>
  grid(25,5,(u,w)=>add([x,y+.075,z],ring(u*tau+a,R*w*(.965+.052*cos(u*5*tau)),w>.9?-.027:0)),shade(0xdacdc2,c),33));
  cyl([x,y+.039,z],R*.946,.046,0x857063,5,18)
 }
 end()
};
// —— 花草石丛 ——
function herb(p,idx,R,H,k=28){
 mapping(cell(7,idx,4),()=>grid(5,5,(u,w)=>add(p,[(u-.5)*R,(w-.117)*H,.205*R*(.61-2*sq(u-.5)-2*sq(w-.37))]),shade(0xfff8e9,r(.87,1.12)),k,0,p,r()))
}
const bushSeeds=[1249201357,411988481,329293033,76115717,1778778109,3759106773,1030814709,600350121,2900474893,1168876865,2511984681,131125205,2650082221,3112964777];
kinds.bushes=(id,cfg)=>{
 open(id,'bushes',{},[0,0,0],{fixed:true});start(id);
 (cfg.spots||[]).forEach(([x,z,h=.45,kind],n)=>{
  seed=bushSeeds[n]??(n*7919+31337);const flower=kind==='flower'||kind===true,g=base.ground(x,z),rocks=cfg.rocks!==false&&kind!=='soft';
  for(let i=0;i<9;i++){
   let t=add([x,g+.054,z],ring(r(0,tau),r(.36,1.06)*h)),H=r(.094,.187),c=pick(tints);
   t.y+=base.ground(t.x,t.z)-g;
   if(rocks)stone(t,.199,H,.149,c);else{r();r();r();r();r()}sprig(t,r(.183,.527),0x5e7f33)
  }
  const p=[x,g+.066,z],R=h;
  herb(p,flower?pick([3,4,12]):pick([2,6,10,14,15]),R*2.11,R*2.18);
  for(let i=0;i<9;i++){
   let b=add(p,ring(r(0,tau),r(.33,1.06)*R,-.035));
   let idx=i<3&&flower?pick([3,4,12]):pick([0,1,5,8,11,13,14,15]);
   herb(b,idx,R*r(.7,1.48),R*r(.56,1.27))
  }
 });
 end()
};
// —— 竹丛 ——
kinds.bamboo=(id,cfg)=>{
 open(id,'bamboo',{},[0,0,0],{fixed:true});start(id);
 (cfg.spots||[]).forEach(([x,z,len=2.75,yaw=90],n)=>{
  seed=n?hash(n,7)*4e9>>>0:1748157369;const c=cos(yaw*PI/180),s=sin(yaw*PI/180),H=base.ground(x,z);
  // 两排，沿 yaw 方向展开
  for(let o of [-.1,.1])for(let j=0;j<7;j++){
   let t=r(-1.359,1.39)*len/2.75,p=V(x+o*s+t*c,H+.042,z+t*s-o*c),q=add(p,ring(r(0,tau),r(.111,.424),r(.571,1.581)));
   rod(p,q,.014,0x5b6327,1,5);
   for(let k=0;k<6;k++)sprig(mix(p,q,r(.28,1)),r(.174,.379),0x49803f)
  }
 });end()
};
// —— 小花树和蕨 ——
kinds.shrub=(id,cfg)=>{
 open(id,'shrub',cfg,[3.218,0,-1.842]);start(id);seed=3299512073;
 let b0=V(3.218,.055,-1.842),b1=add(b0,[-.086,.928,.048]);
 tube([b0,add(b0,[.059,.664,.02]),b1,add(b1,[.126,.298,.11])],t=>.069-.049*t,wood,1,18,8);
 for(let i=0;i<12;i++){
  let a=i*2.37,L=r(.227,.547),h=r(.111,.557),q=add(b1,ring(a,L,h)),base=mix(b0,b1,r(.63,.91));
  tube([base,mix(base,q,.61).addScaledVector(up,-.07),q],t=>.026-t*.019,wood,1,9,5);
  herb(q,4,.54,.42,41)
 }
 end();cur.tall=1.5
};
kinds.ferns=(id,cfg)=>{
 open(id,'ferns',{},[0,0,0],{fixed:true});start(id);seed=203838533;
 for(let [x,z] of cfg.spots||[]){
  const y=base.ground(x,z);
  for(let j=0;j<9;j++){
   let a=r(0,6),l=r(.213,.627);
   let path=tube([[x,y+.031,z],add([x,y+.031,z],ring(a,l*.364,l*.95)),add([x,y+.031,z],ring(a,l,l*r(.79,1.5)))],.006,0x714c1e,1,7,4);
   for(let j=0;j<11;j++)for(let sign of signs){
    let p=path.getPoint(j*.083+.12),L=l*(.29-.017*j);
    grid(2,2,(u,w)=>add(p,ring(a+sign*(1.16+(u-.5)*.364),L*w,L*.43*w)),shade(0x5c7938,r(.5,1.2)),nearPond(p.x,p.z)?9.25:9)
   }
  }
 }
 end()
};
// —— 石头、栏杆 ——
kinds.rocks=(id,cfg)=>{
 open(id,'rocks',{},[0,0,0],{fixed:true});start(id);
 (cfg.spots||[]).forEach(([x,z,s=.4],n)=>{seed=n*104729+4242;const y=base.ground(x,z);rock([x,y+s*.28,z],s,s*r(.55,.95),s*r(.7,1.05));for(let i=0;i<3;i++){const t=r(0,tau);rock([x+cos(t)*s*1.05,y+s*.1,z+sin(t)*s*1.05],s*r(.2,.42),s*r(.18,.32),s*r(.2,.4))}for(let i=0;i<5;i++)sprig([x+r(-1,1)*s,y+.03,z+r(-1,1)*s],r(.1,.3),0x5e7f33);foot({at:[x,z],r:s*.85})});
 end()
};
kinds.rail=(id,cfg)=>{
 open(id,'rail',{},[0,0,0],{fixed:true});start(id);const P=cfg.path||[];
 for(let i=1;i<P.length;i++){const a=V(P[i-1][0],0,P[i-1][1]),b=V(P[i][0],0,P[i][1]),n=max(1,round(a.distanceTo(b)/.881)),at=t=>{const q=mix(a,b,t);q.y=base.ground(q.x,q.z)+.02;return q};for(let j=0;j<n;j++)rails(at(j/n),at((j+1)/n),.36*(cfg.size??1),0xbe884f)}
 end()
};
