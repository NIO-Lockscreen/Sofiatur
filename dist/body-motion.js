// How the car moves on its springs (22 December 2026): the nose lifts when it sets off and dips when it brakes, the body leans out of the turns, and it bounces once when it
// lands from a hop; the front wheels turn with the road, the light at the back brightens while it brakes, and it says when there should be dust (puffs.js).
// Before, the car slid along its line like a tram. Everything follows from the speed and the heading it is given, so it needs no help from the driving code.
export const WHEELBASE=2.888;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function createBodyMotion(){
 const pitch={x:0,v:0},roll={x:0,v:0},heave={x:0,v:0},out={pitch:0,roll:0,heave:0,steer:0,brake:0,dust:0,landed:false};let lastV=0,lastYaw=null,steer=0,brake=0,hold=0,due=0,hopping=false;
 // A spring that overshoots once and settles: w is its speed (rad/s), z the damping. Stable for the longest step of the game (.045 s).
 function spring(s,to,dt,w,z){s.v+=((to-s.x)*w*w-2*z*w*s.v)*dt;s.x+=s.v*dt;return s.x;}
 function reset(){for(const s of [pitch,roll,heave])s.x=s.v=0;lastV=0;lastYaw=null;steer=brake=hold=due=0;hopping=false;}
 // velocity in m/s (negative while it reverses), yaw of the car, hop: it is in the air, slip: the angle between where it points and where it goes (drift).
 function update(dt,velocity,yaw,hop=false,slip=0){
  if(!(dt>0)){out.dust=0;out.landed=false;return out;}
  const acc=clamp((velocity-lastV)/dt,-18,20),pace=Math.abs(velocity),gain=velocity<0?-acc:acc;let turn=lastYaw===null?0:yaw-lastYaw;turn=clamp(Math.atan2(Math.sin(turn),Math.cos(turn))/dt,-2.4,2.4);lastV=velocity;lastYaw=yaw;
  out.landed=hopping&&!hop;hopping=hop;if(out.landed){heave.v-=1.15;pitch.v-=.35;}
  out.pitch=spring(pitch,clamp(acc*.0031,-.055,.062),dt,10.5,.42);out.roll=spring(roll,clamp(-turn*velocity*.0105,-.085,.085),dt,9,.45);out.heave=clamp(spring(heave,0,dt,15,.34),-.13,.13);
  // The wheels point where the curve goes, a little more than they really would so it can be seen from behind.
  const want=pace<.6?0:clamp(Math.atan(WHEELBASE*turn/(Math.sign(velocity)*Math.max(pace,2.5)))*1.7,-.52,.52);steer+=(want-steer)*(1-Math.exp(-dt*10));out.steer=steer;
  // The brake light comes on at once and stays on for a moment after the last touch of the brakes, so that it does not flicker on the way into a turn (23 December 2026).
  if(gain<-2.5||pace<.3)hold=.28;else hold=Math.max(0,hold-dt);brake+=((hold>0?1:0)-brake)*(1-Math.exp(-dt*(hold>0?26:11)));out.brake=brake;
  // Dust: setting off, braking hard at speed, drifting; and a ring of it where the car lands.
  const rate=gain>7&&pace<13?15:gain<-9&&pace>6?13:slip>.24&&pace>6?26:0;due=rate?due+rate*dt:0;out.dust=Math.floor(due);due-=out.dust;if(out.landed)out.dust+=8;return out;}
 return {update,reset};
}
