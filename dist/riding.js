// Sofia on what she drives (22 December 2026, as in Sofias by): at the wheel of the car, the taxi and the fire engine, under the rocket's dome, and astride the saddle of
// the animals (ride-kit.js saddleUp). One Sofia moves from ride to ride. She turns the wheel with the road, leans into the run with her pigtails blowing back, and throws
// her arms up and laughs when there is something to be happy about. (The spider has its own Sofia, spider.js, and the balloon its easter egg, world.js.)
import {createGirlModel} from './girl.js';
import {mergeStill} from './merge.js';

// How she sits, how big she is, and whether the wind reaches her. Under a roof there is no room for the Santa hat.
const SEATS={car:{pose:'seat',size:1.1,roof:true},taxi:{pose:'seat',size:1.1,roof:true},firetruck:{pose:'seat',size:1.25,roof:true},rocket:{pose:'seat',size:1.2,roof:true}},SADDLE={pose:'astride',size:1.6,roof:false};
const lerp=(a,b,k)=>a+(b-a)*k;
export function createRider(T){
 const girl=createGirlModel(T);let time=0,how=null,on=null,joy=0;
 mergeStill(T,girl.group,see=>{for(let i=0;i<24;i++){girl.setLaugh(i%4>1);girl.setAsleep(i%8>5);girl.update(.05,i%3,time+=.31,i%2);see();}girl.setLaugh(false);girl.setAsleep(false);girl.update(0,0,0);see();});
 // Put her on a ride: seat is the group she sits in (null: nowhere).
 function sit(name,seat){if(on===seat)return;girl.group.removeFromParent();on=seat;if(!seat)return;how=SEATS[name]||SADDLE;
  let s=1;for(let o=seat;o;o=o.parent)if(o.scale.x!==1&&!o.isScene)s*=o.scale.x; // a ride may be drawn smaller than it is built (the duck)
  const k=how.size/s;girl.group.scale.setScalar(k);girl.group.position.set(0,how.pose==='astride'?-.36*k+.1:-.42*k+.06,0);girl.hat.group.visible=!how.roof;seat.add(girl.group);}
 // speed in m/s, turn −1..1 (left..right), happy 0..1.
 function update(dt,speed,t,turn,happy){
  if(!on)return;joy+=(happy-joy)*(1-Math.exp(-dt*9));const wind=Math.min(1,speed/14);girl.update(dt,0,t);
  for(let i=0;i<2;i++){const s=i?1:-1,leg=girl.legs[i].rotation,arm=girl.arms[i].rotation;
   if(how.pose==='seat'){leg.set(1.35,0,s*.08);arm.set(1.1,0,-s*.18+turn*.5);}else{leg.set(.25,0,s*.95);arm.set(.95,0,-s*.32);} // hands on the wheel; or astride, holding on
   if(joy>.01){arm.x=lerp(arm.x,-.1,joy);arm.z=lerp(arm.z,s*(2.5+Math.sin(t*14+i)*.25),joy);} // hooray!
   if(!how.roof)girl.pigtails[i].rotation.x+=-.9*wind+.12*wind*Math.sin(t*13+i*2);}
  if(girl.laughing!==joy>.3)girl.setLaugh(joy>.3);girl.head.rotation.y=girl.head.rotation.y*(1-wind)-turn*.5;girl.head.rotation.z*=1-wind;
 }
 return {girl,sit,update,get seat(){return on;}};
}
