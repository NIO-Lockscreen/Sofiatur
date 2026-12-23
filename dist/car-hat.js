// The Santa hat on the car's roof (23 December 2026): in December the car, the taxi and the fire engine start the day with a big Santa hat on the roof (santa-hat.js; the animals are no cars, and
// the duck has a hat of her own). The wind takes it once, somewhere on the way, and it is not back before the game is started again: it stays in the snow where it fell.
// Where, is luck, so that no two drives are alike (createHatLuck): for the first 500 metres it sits firmly. After that every real bend may take it, the first with a chance of one in four and
// each new one with a better chance; the ways in, round and out of a roundabout are one bend. On a road without bends a gust takes it after another 600 to 900 metres.
import {addSantaHat} from './santa-hat.js';
export const READY=500,CHANCE=[.25,.3,.35,.4,.5,.6,.8,1],GUST=[600,900];
const BEND=.62,OUT=.26,OVER=16,APART=30,FAST=2.5; // a bend: more than 35 degrees within 16 metres, over again under 15, and the next one no sooner than 30 metres after the last; how fast the car must go for the wind to take a hat (m/s)
// The luck of one drive, without anything to draw. step(metres, yaw, speed) counts what the car has really driven with the hat on and answers null until the hat goes, and then once {side}: the way
// the car turns (1 left, -1 right), or 0 on a straight road.
export function createHatLuck(rnd=Math.random){const gust=GUST[0]+rnd()*(GUST[1]-GUST[0]);let trail=[],driven=0,turned=0,last=null,bends=0,inBend=false,straight=0,due=null,gone=false,over=-1e9;
 return {get driven(){return driven;},get ready(){return driven>=READY;},get bends(){return bends;},get gone(){return gone;},
  skip(){trail=[];last=null;inBend=false;}, // the car was moved, not driven
  step(m,yaw,speed){if(gone)return null;driven+=m;if(last!==null){const d=yaw-last;turned+=Math.atan2(Math.sin(d),Math.cos(d));}last=yaw;
   if(m>0||!trail.length)trail.push([driven,turned]);while(trail.length>1&&trail[1][0]<=driven-OVER)trail.shift();const turn=turned-trail[0][1];
   if(!inBend&&Math.abs(turn)>BEND){inBend=true;const next=driven-over>APART;over=driven;if(driven>=READY&&next){straight=0;if(rnd()<CHANCE[Math.min(bends++,CHANCE.length-1)]&&due===null)due=driven+rnd()*5;}}
   else if(inBend){over=driven;if(Math.abs(turn)<OUT)inBend=false;}
   if(driven>=READY&&!inBend&&(straight+=m)>=gust&&due===null)due=driven;
   if(due===null||driven<due||speed<FAST)return null;gone=true;return {side:Math.abs(turn)>OUT?Math.sign(turn):0};}};}

// Its flight, one step of h seconds: thrown up with the speed of the car, carried by the wind and held back by the air, it falls as slowly as a hat does and hops a few times in the snow.
// b: {p, v, hops, down}; ground(x,z): the height of what it lands on. Answers true when it hits the ground.
export const LOW=.12;
export function fly(b,h,ground){if(b.down)return false;b.v[1]-=5.4*h;const k=Math.exp(-(b.hops?1.1:.32)*h);b.v[0]*=k;b.v[2]*=k;b.v[1]*=Math.exp(-.22*h);for(let i=0;i<3;i++)b.p[i]+=b.v[i]*h;
 const g=ground(b.p[0],b.p[2])+LOW;if(b.p[1]>g)return false;
 if(g-b.p[1]>.45){b.p[0]-=b.v[0]*h;b.p[2]-=b.v[2]*h;b.v[0]*=-.35;b.v[2]*=-.35;return false;} // against a wall: it drops off it, and does not jump up on it
b.p[1]=g;const hard=-b.v[1];b.hops++;b.v[0]*=.5;b.v[2]*=.5;b.v[1]=hard*.46;if(b.hops>3||b.v[1]<.7){b.down=true;b.v=[0,0,0];}return true;}

// seatOf(model): where it sits on that vehicle {parent, at, size, tilt}, or nothing on the rides that are not cars; ground(x,z); free(x,z): can it lie there (off the road, outside the houses); house(x,z): is there a house; puff(x,y,z,vx,vz).
export function createCarHat({T,scene,seatOf,ground,free=()=>true,house=()=>false,puff=()=>{},still=false,rnd=Math.random}){
 const holder=new T.Group();holder.name='Bilens nisselue';holder.rotation.order='YXZ';const hat=addSantaHat(T,holder,{size:1,flop:-.75}),luck=createHatLuck(rnd);
 // The brim and its fourteen tufts in one piece: the hat is three draw calls, not seventeen.
 {const parts=hat.group.children.filter(o=>o.isMesh),pos=[],nor=[],idx=[];for(const o of parts){o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),p=g.attributes.position,n=g.attributes.normal,k=pos.length/3;for(const v of p.array)pos.push(v);for(const v of n.array)nor.push(v);for(const i of g.index.array)idx.push(k+i);g.dispose();hat.group.remove(o);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);const m=new T.Mesh(g,hat.brim.material);m.castShadow=true;hat.group.add(m);}
 let phase='on',seat=null,lean=[0,0],vel=[0,0],at=null,yaw0=null,loose=0,go=null,body=null,rest=0,spin=null,from=null;const q=new T.Quaternion(),axis=new T.Vector3(),flat=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ');
 const out={onBlow:null,onLand:null,luck,holder,get phase(){return phase;},get on(){return hat.on;},get at(){return holder.getWorldPosition(new T.Vector3()).toArray();},skip(){at=null;yaw0=null;luck.skip();}};
 const sit=model=>{seat=seatOf(model)||null;holder.visible=!!seat;if(!seat)return;if(holder.parent!==seat.parent)seat.parent.add(holder);holder.scale.setScalar(seat.size);};
 // Off it goes: up, and out of the bend. It is tried in thought first, further out, to the other side or held back by a stronger wind, until it comes to rest in the snow beside
 // the road and flies through no house on the way.
 const TRIES=[1,.7,.45,.25].flatMap(k=>[[2.6,k],[3.3,k],[4.1,k],[5,k],[-2.6,k],[-3.6,k],[-5,k]]);
 function launch(dir,speed){scene.updateMatrixWorld(true);scene.attach(holder);const side=go.side||(rnd()<.5?1:-1),up=(still?3:4.5)+rnd()*.8,p=holder.position.toArray(),f=[Math.sin(-dir),-Math.cos(-dir)],r=[-f[1],f[0]]; // f: the way the car goes, r: to its right
  let best=null,through=null;for(const [w,k] of TRIES){const u=w*(.92+.16*rnd())*side,v=[f[0]*speed*k+r[0]*u,up,f[1]*speed*k+r[1]*u],b={p:[...p],v:[...v],hops:0,down:false};let ok=true;
   for(let i=0;i<600&&!b.down;i++){fly(b,1/60,ground);if(i%6===0&&house(b.p[0],b.p[2])){ok=false;break;}}through=v;if(!ok||!b.down)continue;if(!best)best=v;if(free(b.p[0],b.p[2])){best=v;break;}}best=best||through;
  body={p,v:best,hops:0,down:false};const s=Math.sign(best[0]*r[0]+best[2]*r[1]-0)||1;spin=new T.Vector3(r[0]*6.5+f[0]*s*3,1.6*s,r[1]*6.5+f[1]*s*3).multiplyScalar(still?.25:.85+.3*rnd());rest=0;phase='flying';}
 let owed=0;
 out.update=function(dt,{pos,yaw,speed,model,time}){hat.update(time);
  if(phase==='on'||phase==='loose'){sit(model);if(!hat.on||!seat){at=null;return;} // on another ride the hat waits, and the metres do not count
   const m=at?Math.hypot(pos.x-at[0],pos.z-at[1]):0,jump=m>5;at=[pos.x,pos.z];if(jump){luck.skip();yaw0=null;}
   const turn=yaw0===null||!dt?0:Math.atan2(Math.sin(yaw-yaw0),Math.cos(yaw-yaw0))/dt;yaw0=yaw;const pace=Math.abs(speed);
   if(phase==='on'){go=luck.step(jump?0:m,yaw,pace);if(go){phase='loose';loose=0;}}
   // It leans back with the speed and out of the bends, on a soft spring; once it can go, it sits a little looser.
   const slack=luck.ready?1.7:1,aim=[Math.min(.15,pace*.009)*slack,-Math.max(-.2,Math.min(.2,turn*pace*.028))*slack];for(let i=0;i<2;i++){vel[i]+=((aim[i]-lean[i])*70-vel[i]*7)*Math.min(dt,.03);lean[i]+=vel[i]*Math.min(dt,.03);}
   const shake=still?0:Math.sin(time*11)*.012*Math.min(1,pace/8)*slack*slack;let lift=0,tip=0;
   if(phase==='loose'){loose+=dt/.65;tip=(still?.2:.55)*loose*loose+(still?0:Math.sin(loose*21)*.13*loose);lift=.22*loose;} // the wind gets under the front of the brim
   const [x,y,z]=seat.tilt||[0,0,0];holder.rotation.set(x+lean[0]+shake+tip,y,z+lean[1]-shake*.7);holder.position.set(seat.at[0],seat.at[1]+lift,seat.at[2]+.12*lift);
   if(phase==='loose'&&loose>=1){launch(yaw,speed);out.onBlow?.();}
   return;}
  if(phase!=='flying')return;
  for(owed=Math.min(.1,owed+dt);owed>=1/60;owed-=1/60){const hit=fly(body,1/60,ground);if(hit){spin.multiplyScalar(-.55);for(let i=0;i<6;i++){const a=i*1.05;puff(body.p[0]+Math.cos(a)*.3,body.p[1]-LOW,body.p[2]+Math.sin(a)*.3,Math.cos(a)*1.3,Math.sin(a)*1.3);}if(body.hops===1)out.onLand?.();}
   if(!body.down){q.setFromAxisAngle(axis.copy(spin).normalize(),spin.length()/60);holder.quaternion.premultiply(q);}
   else{if(!rest){from=holder.quaternion.clone();e.setFromQuaternion(from);flat.setFromEuler(e.set(.2,e.y,-.24,'YXZ'));}rest=Math.min(1,rest+1/27);holder.quaternion.slerpQuaternions(from,flat,rest*rest*(3-2*rest));if(rest===1){phase='lying';break;}}}
  holder.position.fromArray(body.p);};
 sit('car');return out;
}
