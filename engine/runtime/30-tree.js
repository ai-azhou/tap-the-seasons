// 树：一棵盘着长的老树，每根枝条都记得自己什么时候「长到」。三种树形共用同一套长法。
const petalMeshes=[],leafMeshes=[],blooms=[];
const trunkCol=0x744128;
kinds.tree=(id,cfg)=>{
 const form=cfg.form||'leaning',o=open(id,'tree',cfg,[-2.63,0,-.3],{kind:7});o.form=form;
 const squash=form==='leaning'?.777:1,cluster=new T.Group();o.body.add(cluster);cluster.position.z=form==='leaning'?-.716:0;cluster.scale.z=squash;
 const shift=form==='leaning'?-.716:0,treeCoords=p=>{let q=v(p);return V(q.x,q.y,q.z*squash+shift)};
 const R0=form==='leaning'?V(-2.63,0,-.3):V(-2.63,0,-.3);
 const mine=[];
 start(id,cluster);seed=783124;
 function limb(points,R,D,H,smooth=15,ends=.22,degree=8){
  return tube(points,t=>R*(ends+(1-ends)*pow(1-t,.86))*(1+.11*sin(t*11)+.054*sin(t*21)),shade(trunkCol,r(.86,1.16)),R>.062?2:4,smooth,degree,(u,t)=>lerp(D,H,t),R>.085?.12:.036)
 }
 function trunk(points,R,D,H,ends=.4){
  let path=limb(points,R,D,H,44,ends,24),offset=r(0,6);
  for(let a=0;a<9;a++){
   let pts=[];
   for(let j=0;j<=29;j++){
    let t=j/29,angle=a*tau/9+t*5.4+.22*sin(t*12+a)+offset;
    let p=path.getPoint(t),dir=path.getTangent(t),e=V().crossVectors(dir,V(0,0,1)).normalize(),w=V().crossVectors(dir,e);
    let rad=R*(.91+.19*sin(t*9+a*.95)+.073*cos(t*26+a))*(1-t*(1-ends));
    pts.push(p.addScaledVector(e,cos(angle)*rad).addScaledVector(w,sin(angle)*rad))
   }
   tube(pts,t=>R*(.182+.046*sin(t*22))*(1-t*.71),shade(trunkCol,r(.66,1.26)),2,38,7,(u,t)=>lerp(D,H,t),.127)
  }
  return path
 }
 for(let j=0;j<13;j++){
  let a=j*tau/13,s=r(.54,1.34);
  limb([add(R0,ring(a,s,.023)),add(R0,ring(a+.31,s*.86,.09)),add(R0,ring(a-.109,s*.524,.278)),add(R0,ring(a-.063,.163,r(.406,.82)))],.074,0,.13,11,1.75,9)
 }
 function bud(p,direction,scale,delay){
  let q=v(p),axis=add(mul(direction,.54),[r(-.46,.46),r(.07,1.11),r(-.591,.982)]).normalize();
  if(axis.y<-.43)axis.y*=-.6;
  let size=r(.114,.305)*scale;
  if(r()<.142)size*=.59;
  if(form==='leaning'&&q.z>.85&&q.x<-.665)size*=1.212;
  mine.push([q,axis,size,delay+r(.035,.149),r()]);
 }
 function tip(path,where,scale,D){bud(path.getPoint(where),path.getTangent(where),scale,D)}
 // 一根主枝带一串小枝，小枝尖上长花叶
 function spray(nodes,R,N,D=.553,H=1.15,S=1,reach=1){
  let path=limb(nodes,R,D,H,16,.118,8);
  tip(path,1,S,H);
  for(let i=0;i<N;i++){
   let t=.147+.84*(i+r(.02,.98))/N,a=i*2.4+r(-.59,.59),q=path.getPoint(t),ax=path.getTangent(t),[u,w]=frame(ax);
   let L=r(.43,.986)*(1.21-.48*t)*reach,v1=mul(u,cos(a)).addScaledVector(w,sin(a)),e=add(mul(ax,r(.14,.75)),mul(v1,r(.42,.956))).normalize();
   let last=add(q,mul(e,L));last.y+=r(.043,.243);
   let middle=add(mix(q,last,.5),ring(r(0,tau),r(.054,.152),r(-.176,.069)));
   let arrival=lerp(D,H,t),end=arrival+.164,branch=limb([q,mix(q,middle,.473).addScaledVector(ax,.083),middle,last],r(.011,.027),arrival,end,7,.25,5);
   tip(branch,1,S,end);
   for(let m=0;m<3;m++){
    let t2=r(.17,.843),p=branch.getPoint(t2),dir=add(mul(e,.58),ring(a+2.066*m,r(.61,1.35),r(-.12,.694))).normalize();
    let q2=add(p,mul(dir,r(.177,.476)));
    let twig=limb([p,mix(p,q2,.42).addScaledVector(up,-.045),q2],.009,arrival+t2*.164,end+.16,4,.34,5);
    tip(twig,1,S,end+.164);
    if(r()<.4)tip(twig,r(.41,.592),S*.63,end+.124)
   }
  }
 }
 if(form==='leaning'){
  let fork=[-4.57,2.606,-.337],crown=[-3.321,4.334,-.326],elbow=[-.79,3.815,-.13],left=[-5.31,3.005,-.57],main=[R0,[-2.563,.47,-.31],[-2.733,1.072,-.153],[-3.249,1.617,-.09],[-3.58,2.039,-.207],[-4.19,2.233,-.239],fork];
  trunk(main,.308,0,.425,.642);
  trunk([fork,[-4.55,3.086,-.35],[-4.37,3.485,-.351],[-3.843,3.806,-.279],crown,[-2.737,4.752,-.311]],.193,.42,.675,.433);
  trunk([fork,[-4.996,2.718,-.48],left,[-5.29,3.633,-.49],[-5.64,4.28,-.496]],.136,.433,.705,.413);
  trunk([crown,[-2.911,4.608,-.288],[-2.342,4.692,-.215],[-1.549,4.358,-.243],[-.77,4.17,-.126],elbow,[-.223,3.65,-.18],[.326,3.522,-.255],[1.343,3.776,-.123],[2.223,3.97,-.1],[2.94,3.978,.231]],.117,.557,1.084,.35);
  spray([left,[-5.935,3.123,-.409],[-6.59,2.91,.026],[-6.72,2.485,.326]],.068,7,.468,.91,.827);
  spray([left,[-5.73,2.784,.2],[-5.83,2.434,.756],[-5.757,2.72,1.323]],.063,7,.477,.89,.825);
  spray([left,[-5.483,3.693,-.515],[-5.68,4.396,-.51],[-6.596,4.825,-.212],[-7.41,4.794,-.41]],.083,9);
  spray([[-5.29,3.622,-.49],[-5.987,3.719,.195],[-6.761,3.661,.637],[-7.213,3.196,.562]],.073,9);
  spray([[-5.632,4.24,-.496],[-5.92,4.765,-.728],[-5.934,5.302,-.824],[-6.357,5.775,-.696]],.05,8);
  spray([[-4.55,3.086,-.35],[-4.62,3.752,.229],[-5.263,4.172,.999],[-5.765,4.804,1.519]],.118,11);
  spray([[-4.55,3.086,-.35],[-4.981,3.279,-1.17],[-5.218,3.984,-1.916],[-4.887,4.658,-2.27]],.105,9);
  spray([[-4.38,3.48,-.351],[-4.193,4.125,-.426],[-4.521,4.834,-.29],[-4.91,5.733,-.055]],.105,10);
  spray([[-4.37,3.485,-.351],[-3.82,3.74,-1.21],[-3.236,4.162,-1.869],[-2.769,4.684,-2.39]],.094,9);
  spray([[-3.59,2.009,-.203],[-3.28,2.554,.171],[-2.878,2.87,.91],[-1.939,2.938,1.367],[-1.738,2.655,1.629]],.093,8,.379,.887,.93);
  spray([[-4.555,3.122,-.347],[-3.976,3.71,.559],[-3.814,4.566,1.704],[-3.957,5.301,1.99]],.103,11);
  spray([crown,[-3.37,4.783,.22],[-3.465,5.386,.476],[-3.138,6.106,.457]],.082,9);
  spray([crown,[-3.395,4.873,-.849],[-3.681,5.427,-1.295],[-3.377,5.883,-1.334]],.062,7);
  spray([crown,[-2.7,4.443,.648],[-2.575,4.61,1.152],[-2.642,5.676,1.904]],.081,10);
  spray([crown,[-2.637,4.754,-.306],[-2.264,5.424,-.218],[-1.517,5.859,-.253],[-.78,6.224,-.525]],.102,9);
  spray([crown,[-2.478,4.873,-.167],[-1.848,4.748,-.74],[-1.013,4.782,-1.445],[-.47,5.458,-1.523]],.075,9);
  spray([[-2.362,4.693,-.216],[-1.745,4.986,.527],[-1.075,5.36,1.006],[-.777,5.742,1.248]],.063,9);
  spray([[-2.362,4.693,-.216],[-2.14,4.191,.474],[-1.647,3.944,1.37],[-.913,3.799,1.937]],.057,8);
  spray([elbow,[-.42,4.34,-.397],[.31,4.74,-.531],[1.017,4.935,-.536]],.065,8,.782,1.28,.87);
  spray([elbow,[-.251,4.123,.476],[.487,4.176,1.371],[1.02,4.28,1.428]],.06,8,.755,1.261,.918);
  spray([elbow,[-.28,3.846,-.91],[.212,4.032,-1.39],[.838,4.242,-1.929]],.06,8,.811,1.259,.851);
  spray([[.32,3.52,-.245],[1.033,3.702,-.124],[1.776,3.422,.44],[2.376,3.181,.757]],.067,8,.889,1.32,.863);
  spray([[1.34,3.78,-.124],[1.99,4.022,-.31],[2.085,4.496,-.468],[2.661,5.229,-.727]],.052,7,.891,1.36,.767);
  spray([[1.34,3.78,-.124],[2.034,4.169,-.561],[2.723,4.284,-1.142],[3.763,4.421,-1.256]],.061,9,.91,1.345,.833);
  spray([[1.34,3.78,-.124],[2.123,4.31,.487],[3.04,4.341,.786],[3.524,4.83,1.263]],.063,9,.914,1.354,.776);
  spray([[2.224,3.973,-.127],[2.94,3.978,.231],[3.65,4.099,.328],[4.35,4.022,.427],[4.96,4.273,.366]],.053,10,1.043,1.473,.773);
  limb([fork,[-4.721,2.84,-.972],[-4.91,2.728,-1.876],[-5.342,2.744,-1.939]],.107,.42,.78,13,.41);
  for(let p of main)aim(treeCoords(p),.513);
  o.tie=i=>toWorld([[-4.488,3.287,-.981],[-.79,3.815,-.817]][i],o);
  o.hangLamps=cfg.lanterns===false?null:[[[-3.321,4.334,-.97],[-3.306,3.943,-.84]],[[-.77,4.17,-.819],[-.78,3.415,-.707]]];
  o.crown=[V(-2.9,4.84,-.53),1];
  lampLight([-2.839,4.532,-.708],1.382,{role:'fill',shadow:5,target:[-2.7,6.1,-.67]});lampLight([.43,4.42,-.745],.879,{role:'fill'});
  lampLight([-4.93,4.143,-.787],.826,{role:'fill'});lampLight([2.316,4.346,-.49],.496,{role:'fill'});
 }else{
  // 圆冠和垂枝：主干往上分几叉，每叉朝冠面上的一个点长过去
  const weep=form==='weeping',at=p=>add(R0,p),H=weep?4.1:3.9,W=weep?3.0:2.95;
  const main=[R0,at([.09,.5,.02]),at([.2,1.05,-.07]),at([.06,1.62,-.02]),at([-.13,2.15,.06]),at([-.02,2.6,0])];
  trunk(main,.3,0,.4,.62);
  const top=main[5],forks=[];
  for(let i=0;i<4;i++){const a=i*tau/4+.5,e=add(top,ring(a,.92,.86+.2*sin(i*2)));trunk([main[4],add(top,ring(a,.28,.18)),add(top,ring(a+.2,.62,.52)),e],.15,.36,.6,.42);forks.push(e)}
  trunk([main[4],add(top,[.1,.5,.06]),add(top,[-.05,1.1,-.04]),add(top,[.05,1.55,.02])],.14,.38,.64,.4);forks.push(add(top,[0,1.35,0]));
  const n=weep?30:26;
  for(let i=0;i<n;i++){
   // 黄金角撒在冠面上，下半截少一点，人从侧面能看见树干
   const g=(i+.5)/n,y=lerp(weep?.96:-.22,weep?.34:.98,g),a=i*2.39996+.4,k=sqrt(max(.04,1-y*y)),c=add(R0,[0,H,0]);
   const tipP=add(c,[cos(a)*k*W*r(.86,1.1),y*1.75*r(.9,1.08),sin(a)*k*W*r(.86,1.1)]);
   const from=forks.reduce((b,f)=>f.distanceTo(tipP)<b.distanceTo(tipP)?f:b),away=sub(tipP,from),mid=add(mix(from,tipP,.42),[r(-.16,.16),.16+.1*away.length(),r(-.16,.16)]);
   if(weep){const out=V(cos(a),0,sin(a)),drop=r(1.5,2.5);spray([from,mid,tipP,add(tipP,mul(out,.34)).addScaledVector(up,-drop*.45),add(tipP,mul(out,.42)).addScaledVector(up,-drop)],.052,11,.56,1.35,.86,.62)}
   else spray([from,mid,tipP],r(.056,.08),10,.56,1.24,.98,1.06)
  }
  for(let p of main)aim(p,.46);
  o.tie=i=>toWorld(add(top,[[-.5,.2,.45],[.5,.35,.5]][i]),o);
  o.hangLamps=cfg.lanterns===false?null:[[add(forks[0],[0,-.05,0]),add(forks[0],[.05,-.75,.06])],[add(forks[2],[0,-.05,0]),add(forks[2],[-.05,-.95,.04])]];
  o.crown=[add(R0,[0,H,0]),1];
  lampLight(add(R0,[-.2,H-.1,-.2]),1.382,{role:'fill',shadow:5,target:add(R0,[0,H+1.5,0])});lampLight(add(R0,[1.5,H,-.3]),.8,{role:'fill'});lampLight(add(R0,[-1.6,H-.2,.2]),.8,{role:'fill'})
 }
 for(let [p] of mine)aim(treeCoords(p),.335);
 end();
 foot({r:.55});o.tall=6;o.bounds=mine.map(([p])=>treeCoords(p));o.mine=mine;o.cluster=cluster;

 // 花叶的疏密和大小：疏密小于 1 按固定的抽签去掉，大于 1 就近补
 const dense=cfg.density??1,list=mine.filter((b,i)=>dense>=1||hash(i,3.7)<dense);
 if(dense>1)mine.forEach((b,i)=>{if(hash(i,9.1)<dense-1)list.push([add(b[0],[.2*(hash(i,1)-.5),.2*(hash(i,2)-.5)+.06,.2*(hash(i,5)-.5)]),b[1],b[2]*.92,b[3]+.03,hash(i,11)])});
 const bloomK=cfg.bloomSize??1,leafK=cfg.leafSize??1,petal=cfg.petals||'cup';
 blooms.push(...list);growCanopy(id,cluster,list,bloomK,leafK,petal)
};
// 春天的花：一层真的弯花瓣，一层花的照片；夏秋冬各一层枝叶照片
const petalForms={
 // 片数、外圈几片、张开、瓣宽、瓣长、内收
 cup:{n:8,outer:5,open:[.52,1.22],wide:[.381,.569],turn:2.397,tall:1},
 flat:{n:5,outer:5,open:[1.3,1.62],wide:[.62,.78],turn:tau/5,tall:.5},
 layered:{n:17,outer:7,open:[.75,1.35],wide:[.42,.6],turn:2.399,tall:.78},
 slender:{n:13,outer:13,open:[1.2,1.6],wide:[.17,.24],turn:2.399,tall:.62}
};
function growCanopy(id,cluster,blooms,bloomK,leafK,petal){
 const traits=CFG.seasons.map(s=>s.like),last=baseGroup;baseGroup=cluster;
 seed=1321920210;
 if(traits.includes('spring')){
  const detailed=petal==='none'?[]:blooms.filter(([p,dir,size,d,s])=>s<.535),F=petalForms[petal]||petalForms.cup,own1=KIT.meta.blossom?.petal,center=KIT.meta.blossom?.heart?hex(KIT.meta.blossom.heart):C(0xbf5c32);
  if(detailed.length)for(let j0=0;j0<23;j0++){
   const k=id+'-corolla'+j0;
   start(k);
   const spread=r(...F.open),warm=r(.86,1.07);
   const corolla=own1?mix(hex(own1),C(0xffffff),r(.05,.3)):C(pick([0xffede0,0xfde9dc,0xffdfcc,0xffebdf,0xfff5ed]));if(own1)r();
   for(let j=0;j<F.n;j++){
    let angle=j*F.turn+r(-.28,.28)*(petal==='cup'?1:.4),inner=j>=F.outer,open=spread*(inner?.56:1)*r(.86,1.14),size=r(.93,1.214)*(inner?.88:1);
    if(petal==='layered')open*=lerp(1,.3,j/F.n);
    let tilt=r(-.52,.52)*(petal==='cup'?1:.5),width=r(...F.wide),slope=r(.86,1.247)*F.tall;
    let c=shade(corolla,warm*r(.956,1.096));
    function leaf(u,t){
     t=1-pow(1-t,1.35);
     let z=u*2-1,flute=max(.00001,sin(PI*t)),rad=(.071+open*pow(t,1.517))*(1-.168*z*z);
     let h=.042+(1.454-open*.521)*t*slope+.133*flute-.176*t**4*open+.144*z*z*flute+tilt*z*t*.57+.085*t*flute*cos(z*4+j);
     let dx=width*z*pow(.001+flute,.433)*(.656+.591*t)+tilt*t*t*.37;
     return ring(angle,size*rad,h*size).add(ring(angle+PI/2,dx*size))
    }
    let deep=KIT.meta.blossom?.deep?hex(KIT.meta.blossom.deep):C(0xde7350),tint=(u,t)=>mix(deep,c,1-pow(1-t,3.77));
    mapping(cell(0,0,4,4,(u,t)=>[.494+.202*(u-.5)*sin(PI*t),.483-.35*t]),()=>grid(5,7,leaf,tint,6));
   }
   ball([0,.205*F.tall,0],.143,.188*F.tall,.144,center,6,9,6);
   for(let j=0;j<9;j++){
    let p=ring(j*2.4,r(.037,.157),r(.247,.451)*(F.tall<1?.7:1));
    ball(p,.039,.078,.04,0xffd997,6,4,3);
   }
   end();
   let g=batches[k],m=g.children[0],set=detailed.filter((_,i)=>i%23===j0);
   g.remove(m);if(!set.length)continue;
   let im=new T.InstancedMesh(m.geometry,material,set.length),attrs=[];
   set.forEach(([p,axis,size,d,s],i)=>{
    let q=new T.Quaternion().setFromUnitVectors(up,axis);
    q.multiply(new T.Quaternion().setFromAxisAngle(up,s*13.));
    size=min(size,.209+.027*s)*.956*bloomK;
    im.setMatrixAt(i,new T.Matrix4().compose(p,q,V(size,size,size)));attrs.push(d,s)
   });
   m.geometry.setAttribute('birth',new T.InstancedBufferAttribute(new Float32Array(attrs),2));
   own(im,cur,g);petalMeshes.push(g)
  }
 }
 function shoot(p,axis,size,d,s,tile,idx){
  let [u,w]=frame(axis),a=r(0,tau),X=mul(u,cos(a)).addScaledVector(w,sin(a)),Z=V().crossVectors(axis,X);
  let col=shade(0xfffdfa,r(.77,1.25));
  mapping(cell(tile,idx,3),()=>grid(5,5,(i,j)=>{
    let x=i-.14,y=j-.13;
    return p.clone().addScaledVector(axis,(x+y)*size*.704).addScaledVector(X,(x-y)*size*.71)
        .addScaledVector(Z,size*(.15*sin(x*4.2)*sin(y*2.6)+.22*x*y));
  },col,tile===1?26:27,d,p,s));
 }
 seed=3452138507;
 if(traits.includes('spring')){
  petalMeshes.push(start(id+'-silk'));
  for(let [p,axis,size,d,s] of blooms){
   if(s<.535&&petal!=='none'||s>.959)continue;
   size=min(size,.233+.02*s)*bloomK;
   if(s>.901){shoot(p,axis,size*3.35,d,s,1,round(r(0,8)));continue}
   let id=pick([0,0,1,2,2,3,4,4,5,7,9,10,11,13,14,15,15]),a=id<=2||id===15?r(-PI,PI):r(-1.23,1.23);
   let c=shade(pick([0xfff2e3,0xffeddb,0xfffcf5]),r(.868,1.18));
   let center=add(p,mul(axis,size*.447));
   mapping(cell(0,id,4),()=>grid(6,6,(u,w)=>{
     let x=u-.5,y=w-.5;
     return add(center,mul(V(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),.099-.65*(x*x+y*y)+.056*sin(8*x+id)),size*2.412))
   },c,25,d,center,r()));
  }
  end()
 }
 seed=2563049443;
 for(let sn=1;sn<=3;sn++){
  const want=traits.includes(['','summer','autumn','winter'][sn]),o=start(id+'-canopy'+sn);
  for(let [p,dir,size,d,s] of blooms){
    if(s>(sn===3?.362:sn===1?.813:.901))continue;
    let D=(sn===3?2.164:sn===1?3.279:3.572)*(sn===3?1:leafK);
    if(sn===3){let rot=new T.Quaternion().setFromUnitVectors(up,dir);if(!KIT.mine.twig_winter)ball(add(p,mul(dir,.044)),.029,.076,.032,0x7d5b42,8,7,5,new T.Euler().setFromQuaternion(rot),d,p,s)}
    shoot(p,dir,size*D,d,s,sn+1,floor(r(0,9)))
  }
  if(!want){batch=null;cluster.remove(o);continue}
  end();o.userData.trait=sn;leafMeshes.push(o)
 }
 baseGroup=last
}

// —— 按配置里的次序造零件。灯的编号跟着次序走 ——
// 灯笼串最后造：它要挂在别人身上，别人得先在
const first=['tree','house'],all=Object.entries(CFG.parts);
for(const [id,p] of [...all.filter(([,p])=>first.includes(p.type)),...all.filter(([,p])=>!first.includes(p.type)&&p.type!=='lanterns'),...all.filter(([,p])=>p.type==='lanterns')])kinds[p.type]?.(id,p);
extraLanterns();
cur=null;baseGroup=boat;
