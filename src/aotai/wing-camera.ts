import type {PerspectiveCamera} from 'three';
import {clamp,ease,mix} from './relief.ts';
import type {AirView} from './wings.ts';

type Framing={yaw:number,pitch:number,weight:number};
export type SkyPreview={from:Framing,to:Framing,progress:number};

function frame(s:SkyPreview){
 const t=ease(s.progress),{from,to}=s,delta=to.yaw-from.yaw;
 return {
  yaw:from.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*t,
  pitch:mix(from.pitch,to.pitch,t),weight:mix(from.weight,to.weight,t)
 };
}

// 起飞前的环看是叠在用户选定方向之上的取景偏移。全程不写入 look 和 heading，
// 中途换时段沿最短弧继续，起飞和手动操作时收回偏移，让跳出方向仍由用户控制。
export function previewSky(v:AirView,target:{yaw:number,pitch:number}|undefined,instant=false){
 if(target&&v.flight.phase!=='ready')return;
 if(!target&&!v.preview?.to.weight)return;
 const from=v.preview?frame(v.preview):{yaw:0,pitch:target!.pitch,weight:0};
 const to=target?{yaw:target.yaw-v.flight.heading-v.look,pitch:target.pitch,weight:1}:{yaw:0,pitch:from.pitch,weight:0};
 v.preview=instant&&!target?undefined:{from,to,progress:instant?1:0};
}

export function stepPreview(v:AirView,dt:number,steady:boolean){
 const s=v.preview;
 if(!s||s.progress===1)return false;
 s.progress=steady?1:clamp(s.progress+dt/(s.to.weight?1.45:.63));
 if(s.progress===1&&!s.to.weight)v.preview=undefined;
 return s.progress<1;
}

// 相机只读飞行状态。贴地时让跟拍距离、滚转和俯角一起收回，身后有山坡也不会把相机推入山体。
export function chaseWeight(v:AirView){
 return ease(v.chase)*ease(clamp((v.flight.clearance-12)/52));
}

export function setWingCamera(cam:PerspectiveCamera,v:AirView,steady:boolean){
 const f=v.flight,cloud=f.launch==='cloud',open=f.inflation;
 const sky=v.preview&&frame(v.preview);
 const ready=f.phase==='ready',heading=f.heading+v.look+(sky?.yaw??0);
 const leap=cloud?Number(f.airborne||ready):f.airborne?ease(clamp(f.elapsed/1.8)):0;
 const deploy=f.phase==='opening'?Math.sin(Math.PI*open):0;
 const settle=Math.sin(v.settle*Math.PI);
 const flare=open*ease(clamp(1-f.clearance/8));
 const high=chaseWeight(v);
 const start=cloud?ease(clamp(f.elapsed/.82)):1;
 const forward=mix(-.41,-Math.atan2(Math.max(0,f.sink),Math.max(1,f.speed))*.77-.046,start);
 const glance=v.tilt*(f.airborne?1-ease(clamp(f.elapsed/1.15)):1);
 const glide=mix(-.45,forward,leap);
 const normal=f.airborne?mix(mix(glide,-.35-.16*f.pitch,open),-.16,flare):ready?glide:-.16;
 const eyes=clamp(normal+glance+(steady?0:.23*deploy-.074*settle),-1.49,1.27);
 const eyeHeight=1.65-leap*(1-open)*.87-(steady?0:.28*settle);
 const focus=ready?0:ease(clamp(f.elapsed/2.35));
 // 高空展开视野，俯冲时往下看，拉起时抬头望向远处的山脊。近地逐渐把落点放到画面前方。
 const height=ease(clamp((f.clearance-45)/405));
 const down=mix(.55,.865,height)+.31*f.pitch-(cloud&&!steady?.217*(1-focus):0);
 const follow=clamp(-mix(down,.65+.18*f.pitch,open)+glance,-1.41,-.34);
 const pitch=mix(mix(eyes,follow,high),sky?.pitch??0,sky?.weight??0);
 const roll=-f.bank*(1-flare)*(steady?.06:mix(mix(.63,.225,open),.195,high));
 const normalLens=(cam.aspect<1?76:64)+(steady?0:clamp(f.speed/58)*16*start);
 const wideLens=(cam.aspect<1?84:80)+(steady?0:focus*(3+6*f.pitch))-8*open;
 cam.clearViewOffset();
 // 视角跟随实际加速量，松手或靠近山坡后自然收回。平稳模式保留原来的视场角和主体大小。
 const rush=steady?0:f.boost+.75*f.surge;
 cam.fov=mix(normalLens,wideLens,high)+rush*8;
 cam.near=mix(.000045,.00045,high);
 cam.position.copy(f.position);
 cam.position.y+=eyeHeight*.001;
 if(high>0){
  // 根据取景器短边决定跟拍距离。手机竖屏也要容纳双翼，伞下则要给向上展开的伞衣留空间。
  // 起飞前主体高于标题，飞行中移到中央偏下；抬头转弯时主体不会随镜头摆出画框。
  const lens=Math.tan(cam.fov*Math.PI/360);
  const portrait=Math.min(1,cam.aspect);
  const above=mix(mix(cam.aspect>1.92?.34:.422,.535,focus)+.058*open,.45,sky?.weight??0);
  // 开伞向外切时先拉出足够距离，再淡入伞面。切回时则先淡出，避免伞沿穿过取景框。
  const travel=1-(1-high)**(1+2*Math.sqrt(open));
  const angle=-pitch+Math.atan((above-.5)*2*lens)*travel;
  const size=mix(mix(.305,.235,focus),.396,open)*(1-.1*rush);
  const d=travel*mix(.00204,.0069,open)/(2*lens*size*portrait);
  const offset=Math.cos(angle)*d;
  cam.position.x-=Math.sin(heading)*offset;
  cam.position.z+=Math.cos(heading)*offset;
  cam.position.y+=Math.sin(angle)*d+travel*(.00092-eyeHeight*.001+.001*open);
  cam.position.y=Math.max(cam.position.y,f.field.height(cam.position.x,cam.position.z)+.0004);
 }
 cam.rotation.set(pitch,-heading,roll,'YXZ');
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 return high;
}
