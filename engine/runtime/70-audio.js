// 全部声音都是现算的：底乐、换季、每样东西一个声音。网页里实时放，导出视频时离线放，用同一套。
let ac,acOut;
const SND=CFG.sound,keyShift=pow(2,SND.key/12);
// 五声音阶，同一组音换主音就换一种调子
const modes={gong:[0,2,4,7,9],shang:[0,2,5,7,10],jue:[0,3,5,8,10],zhi:[0,2,5,7,9],yu:[0,3,5,7,10]};
const scale=SND.mode==='gong'&&!SND.key?[293.665,329.628,369.994,440,493.883,587.33,659.255,739.989,880,987.77,1174.66,1318.51]
 :Array.from({length:12},(_,i)=>293.665*keyShift*pow(2,(modes[SND.mode][i%5]+12*floor(i/5))/12));
function voice(ctx,at,f,d,v,partials=[1,.27,.119],bend=0,delay=.009){
 for(let i=0;i<partials.length;i++){
  let tone=ctx.createOscillator(),env=ctx.createGain(),end=at+d/(1+.12*i);
  tone.frequency.value=f*(i+1)*(1+.00146*i*i);if(bend)tone.frequency.exponentialRampToValueAtTime(tone.frequency.value*bend,end);
  env.gain.setValueAtTime(.00001,at);env.gain.exponentialRampToValueAtTime(max(.00002,v*partials[i]),at+delay);
  env.gain.exponentialRampToValueAtTime(.00001,end);tone.connect(env);env.connect(ctx.kitOut||ctx.destination);tone.start(at);tone.stop(end+.009)
 }
}
function puff(ctx,at,d,v,f0,f1,q=1.2){
 const n=round(ctx.sampleRate*d),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);let s=7;for(let i=0;i<n;i++){s=(s*16807)%2147483647;a[i]=s/1073741823-1}
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=b;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,at);f.frequency.exponentialRampToValueAtTime(f1,at+d);
 g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(v,at+d*.18);g.gain.exponentialRampToValueAtTime(.00001,at+d);src.connect(f);f.connect(g);g.connect(ctx.kitOut||ctx.destination);src.start(at)
}
const floatTimes=[0,.217,.466,.829,1.162,1.447,1.937,2.42,3.17];
const ding=(ctx,t,i,d=0,f=1,amp=.074,len=2.01)=>{voice(ctx,t+d,scale[i]*f,len,amp);voice(ctx,t+d+.175,scale[i]*f*.999,len*.91,amp*.17,[1,.14])};
const sounds={
 bell(ctx,t){for(let [f,a] of [[393,.112],[781,.063],[1176,.024],[1987,.021],[2411,.011]]){f*=keyShift;voice(ctx,t,f,3.85,a,[1,.21]);voice(ctx,t+.288,f*.997,2.51,.41*a,[1])}},
 season(ctx,t,s){const k=CFG.time.change/4;[0,3,5,4,7,9,8,6,3].forEach((n,i)=>ding(ctx,t,n,floatTimes[i]*k,s===2?.5:1,.054,2.5));voice(ctx,t,scale[s%3]*.5,4.5,.09,[1,.41,.17],0,.354)},
 scale(ctx,t){[0,1,2,4,5,7,6,4,5,3,2,0].forEach((v,i)=>ding(ctx,t,v,.19*i))},
 hop(ctx,t){voice(ctx,t,492*keyShift,.35,.087,[1,.22],2.15);ding(ctx,t,8,.306,1,.04,.761)},
 sway(ctx,t){for(let i=0;i<5;i++)ding(ctx,t,i%2?4:6,i*.658,1,.061/(1+i*.26))},
 porcelain(ctx,t){for(let i=0;i<6;i++)voice(ctx,t+.173*i,(670+i*116)*keyShift,.224,.034,[1,.17],1.34)},
 water(ctx,t){for(let i=0;i<7;i++)voice(ctx,t+.154*i,scale[4+i],.51,.042,[1,.28],1.72)},
 windows(ctx,t){for(let i=0;i<9;i++)ding(ctx,t,i,.11*i,.5,.047,.915);ding(ctx,t,5,2)},
 wood(ctx,t){for(const [d,f,a] of [[0,212,.16],[.13,268,.12],[.29,188,.1]]){voice(ctx,t+d,f*keyShift,.19,a,[1,.5,.22,.1],.82,.003);puff(ctx,t+d,.05,.05,1900,900,.8)}},
 stone(ctx,t){for(const [d,f,a] of [[0,96,.2],[.02,142,.1]])voice(ctx,t+d,f*keyShift,.5,a,[1,.6,.3],.7,.004);puff(ctx,t,.34,.09,620,160,.7)},
 pluck(ctx,t){[2,4,6,8].forEach((n,i)=>{voice(ctx,t+i*.105,scale[n]*.5,1.5,.1/(1+i*.2),[1,.62,.4,.25,.15,.08],0,.003)})},
 wind(ctx,t){puff(ctx,t,1.7,.1,300,820,2.2);puff(ctx,t+.5,1.5,.06,640,330,2.6)},
 chirp(ctx,t){for(let i=0;i<3;i++)voice(ctx,t+i*.16,(1480+i*190)*keyShift,.12,.05,[1,.12],1.42,.006)}
};
for(let i=1;i<=10;i++)sounds['note-'+i]=(ctx,t)=>ding(ctx,t,i-1,0,1,.095,2.4);
function sound(ctx,name,t,s=0){if(ctx&&SND.on&&sounds[name])sounds[name](ctx,t,s)}
const tune=[0,4,3,1,2,0,3,4,0,2,1,3,2,1,4,2,3,0];
function bar(ctx,at,i){
 const n=tune[i%tune.length],k=SND.musicVolume;if(k<.01)return;
 voice(ctx,at,scale[n]/2,4.26,.038*k,[1,.45,.28],0,.53);voice(ctx,at+.847,scale[(n+3)%5],2.9,.017*k,[1,.21],0,.38)
}
let barAt=0,barNext=0;
function audioStart(){
 if(!SND.on)return;
 if(!ac){ac=new AudioContext();const g=ac.createGain();g.gain.value=SND.volume;g.connect(ac.destination);ac.kitOut=g;barNext=ac.currentTime+.05;
  if(SND.music)setInterval(()=>{while(barNext<ac.currentTime+3){bar(ac,max(barNext,ac.currentTime),barAt++);barNext+=2}},600)}
 if(ac.state==='suspended')ac.resume()
}
// 导出视频时按同一张时间表离线合成
async function mixdown(cues,len){
 const ctx=new OfflineAudioContext(2,ceil(48000*len),48000);
 const g=ctx.createGain();g.gain.value=1.55*SND.volume;g.connect(ctx.destination);ctx.kitOut=g;
 if(SND.on){if(SND.music)for(let i=0;i*2<len-1;i++)bar(ctx,i*2,i);for(const [t,name,s] of cues)sound(ctx,name,t,s)}
 const b=await ctx.startRendering(),out=new Float32Array(b.length*2);
 for(let c=0;c<2;c++){const d=b.getChannelData(min(c,b.numberOfChannels-1));for(let i=0;i<d.length;i++)out[i*2+c]=clamp(d[i],-.98,.98)*min(1,(d.length-i)/9600)}
 return out
}
