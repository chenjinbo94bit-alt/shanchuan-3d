// 在第一次真实输入后才创建音频上下文。用合成的带限气流与短促撞击代替反复播放同一段脚步录音。
export class MountainSound {
 private context?:AudioContext;
 private noise?:AudioBuffer;
 private bus?:GainNode;
 private breeze?:GainNode;
 private shower?:GainNode;
 private rain=0;
 private gust=1;
 private rush?:{gain:GainNode,filter:BiquadFilterNode,pan:StereoPannerNode};
 private brook?:{volume:GainNode,pan:StereoPannerNode,low:BiquadFilterNode};
 private wind=true;
 private strength=.35;
 private muted=false;
 private visible=true;

 private setup(){
  const ctx=new AudioContext();
  this.context=ctx;
  const bus=this.bus=ctx.createGain();
  bus.gain.value=0;bus.connect(ctx.destination);
  const noise=this.noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
  const buf=noise.getChannelData(0);
  for(let i=0;i<buf.length;i++)buf[i]=2*Math.random()-1;
  this.breeze=ctx.createGain();
  this.breeze.gain.value=this.wind?this.strength*this.gust:0;this.breeze.connect(bus);
  // 两侧低风不共相，过滤掉尖锐高频。独立慢变的滤波中心让停步后还能听见山风掠过。
  for(const [pan,freq,rate] of [[-.72,310,.107],[.67,490,.083],[0,132,.167]]){
   const gust=ctx.createOscillator(),depth=ctx.createGain();
   gust.frequency.value=rate;depth.gain.value=freq*.47;
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),stereo=ctx.createStereoPanner();
   filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=1.33;
   stereo.pan.value=pan;
   source.buffer=noise;source.loop=true;
   source.connect(filter).connect(stereo).connect(this.breeze);
   gust.connect(depth).connect(filter.frequency);gust.start();source.start(0,1+pan);
  }
  this.mixWeather();
 }
 enable(on:boolean){
  this.muted=!on;
  if(on&&!this.context)this.setup();
  if(on&&this.context?.state==='suspended')void this.context.resume().catch(()=>{});
  this.volume();
 }
 private volume(){
  if(!this.bus||!this.context)return;
  const gain=this.bus.gain;
  gain.setTargetAtTime(this.muted||!this.visible?0:.55,this.context.currentTime,.045);
 }
 show(visible:boolean){this.visible=visible;this.volume();}
 // 风雨共用环境声开关。总线负责暂停和静音，不重复创建声源，不打断落脚和开伞。
 setWind(on:boolean){
  this.wind=on;
  this.mixWeather();
  if(!on)this.airflow(0,0);
 }
 weather(rain:number,wind:number){
  const gust=.48+.52*wind;
  if(this.rain===rain&&this.gust===gust)return;
  this.rain=rain;this.gust=gust;this.mixWeather();
 }
 private mixWeather(){
  const ctx=this.context;
  if(!ctx||!this.breeze||!this.bus||!this.noise)return;
  if(!this.shower&&this.rain>0&&this.wind){
   const drops=ctx.createBuffer(1,this.noise.length,ctx.sampleRate);
   const data=drops.getChannelData(0),noise=this.noise.getChannelData(0);
   // 底噪是远处的雨幕，长短不一的短音模拟近处雨点。用同一个循环缓冲避免逐滴分配节点。
   for(let i=0;i<data.length;i++)data[i]=noise[i]*.11;
   for(let i=0;i<960;i++){
    const start=Math.floor(Math.random()*(data.length-ctx.sampleRate*.06));
    const decay=ctx.sampleRate*(.002+.009*Math.random());
    const pitch=(750+2600*Math.random())*Math.PI*2/ctx.sampleRate;
    const volume=.06+.29*Math.random()**3;
    for(let j=0;j<5*decay;j++)data[start+j]+=Math.exp(-j/decay)*volume*(noise[start+j]+.45*Math.sin(j*pitch));
   }
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
   source.buffer=drops;source.loop=true;
   filter.type='lowpass';filter.frequency.value=6200;
   this.shower=ctx.createGain();this.shower.gain.value=0;
   source.connect(filter).connect(this.shower).connect(this.bus);source.start();
  }
  const t=ctx.currentTime;
  this.breeze.gain.setTargetAtTime(this.wind?this.strength*this.gust:0,t,.065);
  this.shower?.gain.setTargetAtTime(this.wind?this.rain*.78:0,t,.065);
 }
 // 只在第一次靠近溪流时创建声路。最近岸段决定声像，水流远处低沉，走近可听到细碎的水沫。
 // 三个错相声层共享已有的噪声缓冲，转头和快走只更新参数，不会留下反复启动的循环音轨。
 water(distance:number,side:number){
  const ctx=this.context;
  if(!ctx||!this.bus||!this.noise)return;
  if(!this.brook){
   if(distance>=90||this.muted)return;
   const volume=ctx.createGain(),pan=ctx.createStereoPanner(),low=ctx.createBiquadFilter();
   low.type='lowpass';low.frequency.value=1000;volume.gain.value=0;
   low.connect(pan).connect(volume).connect(this.bus);
   for(const [frequency,rate,amount,offset] of [[290,.18,.28,.2],[1100,.37,.26,1.9],[3470,.71,.134,3.2]]){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain();
    const oscillation=ctx.createOscillator(),range=ctx.createGain();
    oscillation.frequency.value=rate;range.gain.value=amount*.21;
    oscillation.connect(range).connect(level.gain);oscillation.start();
    src.buffer=this.noise;src.loop=true;
    filter.type='bandpass';filter.Q.value=.93;filter.frequency.value=frequency;
    level.gain.value=amount;
    src.connect(filter).connect(level).connect(low);src.start(0,offset);
   }
   this.brook={volume,pan,low};
  }
  const {volume,pan,low}=this.brook;
  const amount=distance>90?0:1/(1+(distance/16)**1.5);
  volume.gain.setTargetAtTime(amount,ctx.currentTime,.14);
  pan.pan.setTargetAtTime(Math.max(-.84,Math.min(.84,side)),ctx.currentTime,.12);
  low.frequency.setTargetAtTime(540+5200*amount,ctx.currentTime,.23);
 }
 // 风切声与步行山风共用噪声缓冲和总静音。首次飞行才接通一条持续声路，
 // 帧间只平滑调参，不按帧创建节点；开伞减速时高频与声压会一起收回。
 airflow(speed:number,bank:number){
  const ctx=this.context;
  if(!ctx||!this.bus||!this.noise)return;
  if(!this.rush){
   if(!speed||!this.wind||this.muted)return;
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),gain=ctx.createGain();
   src.buffer=this.noise;src.loop=true;
   filter.type='lowpass';filter.Q.value=.58;gain.gain.value=0;
   src.connect(filter).connect(pan).connect(gain).connect(this.bus);src.start();
   this.rush={filter,gain,pan};
  }
  const {filter,gain,pan}=this.rush;
  // 普通滑翔沿用原有响度。高速段只打开更高频的风声，避免长时间加速造成音量过大。
  const s=Math.min(1,speed/65),rush=Math.min(1,Math.max(0,(speed-65)/65)),now=ctx.currentTime;
  const surge=Math.min(1,Math.max(0,(speed-130)/425));
  gain.gain.setTargetAtTime(this.wind?s*(.72-.08*surge):0,now,.09);
  filter.frequency.setTargetAtTime(130+1500*s*s+1150*rush+1050*surge,now,.13);
  pan.pan.setTargetAtTime(-bank*.45,now,.15);
 }
 // 开伞的短促布料声与持续气流分离，暂停或静音时仍受总线控制。
 unfold(){
  const ctx=this.context;
  if(!ctx||!this.noise||!this.bus||this.muted||!this.visible)return;
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
  src.buffer=this.noise;filter.type='lowpass';
  const t=ctx.currentTime;
  filter.frequency.setValueAtTime(1550,t);filter.frequency.exponentialRampToValueAtTime(90,t+.47);
  env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(1.3,t+.072);
  env.gain.exponentialRampToValueAtTime(.001,t+.69);
  src.connect(filter).connect(env).connect(this.bus);src.start(t,.7,.7);
 }
 contact(foot:number,stone:number,speed:number,wading=false){
  const ctx=this.context;
  if(!ctx||!this.bus||!this.noise||this.muted||!this.visible||ctx.state!=='running')return;
  const pan=ctx.createStereoPanner();
  pan.pan.value=foot%2?.18:-.18;
  pan.connect(this.bus);
  this.strength=.29+stone*.19;
  if(this.wind)this.breeze!.gain.setTargetAtTime(this.strength*this.gust,ctx.currentTime,1.7);
  const power=Math.min(1.2,.56+.32*speed)*(.85+Math.random()*.24);
  // 鞋跟着地、脚掌碾压和零星碎砾错开。每个发生器都有确定的结束时间，最后一个结束时释放该脚的声像节点。
  const pulse=(delay:number,frequency:number,level:number,span:number,q:number)=>{
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
   src.buffer=this.noise!;filter.type='bandpass';filter.Q.value=q;
   filter.frequency.value=frequency*(.88+Math.random()*.23);
   const t=ctx.currentTime+delay;
   env.gain.setValueAtTime(.00001,t);
   env.gain.linearRampToValueAtTime(level*power,t+.004);
   env.gain.exponentialRampToValueAtTime(.00001,t+span);
   src.connect(filter).connect(env).connect(pan);
   src.start(t,Math.random()*4);src.stop(t+span);
   return src;
  };
  if(wading){
   pulse(.0,280,.98,.28,.51);
   pulse(.07,1680,.72,.45,.66).onended=()=>pan.disconnect();
   for(let k=0;k<7;k++)pulse(.07+Math.random()*.13,700+k*390,.17,.16,2);
   return;
  }
  pulse(0,108,2.1,.22,.78);
  pulse(.023,430,1.2,.19,.9);
  pulse(.076,1870,.28-.12*stone,.32,.51).onended=()=>pan.disconnect();
  for(let i=0;i<4+stone*6;i++)pulse(Math.random()*.14,900+Math.random()*2700,.052+.17*stone,.033+Math.random()*.07,1.25);
 }
 dispose(){void this.context?.close();}
}
