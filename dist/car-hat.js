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
 return {hold(m){gone=false;due=driven+m;}, // it could not go here: again in m metres
  get driven(){return driven;},get ready(){return driven>=READY;},get bends(){return bends;},get gone(){return gone;},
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

// Where it is thrown: up, and out of the bend. It is tried in thought first, further out, to the other side or held back by a stronger wind, until it comes to rest where it can lie (free) and
// flies through no house on the way. Where all of those fail, the free places round about are taken one by one, the nearest beside the car first, and the throw is worked out from the place:
// it goes as far as it is thrown hard, so two or three corrections find it. Answers {v, at}, or null where there is nowhere to lie: then it stays on (later on 23 December 2026: one flight in
// 42 had ended in the middle of the road). f: the way the car goes, r: to its right, side: 1 to the right first, or -1.
const TRIES=[1,.7,.45,.25].flatMap(k=>[[2.6,k],[3.3,k],[4.1,k],[5,k],[-2.6,k],[-3.6,k],[-5,k]]);
export function aimHat({p,f,r,side,speed,up,ground,free,house,rnd=Math.random}){
 const flight=v=>{const b={p:[...p],v:[...v],hops:0,down:false};for(let i=0;i<600&&!b.down;i++){fly(b,1/60,ground);if(i%6===0&&house(b.p[0],b.p[2]))return null;}return b.down?b.p:null;};
 for(const [w,k] of TRIES){const u=w*(.92+.16*rnd())*side,v=[f[0]*speed*k+r[0]*u,up,f[1]*speed*k+r[1]*u],at=flight(v);if(at&&free(at[0],at[2]))return {v,at};}
 const places=[];for(let d=3;d<=13;d+=1.25)for(let i=0;i<20;i++){const a=i*Math.PI/10+d,x=p[0]+Math.cos(a)*d,z=p[2]+Math.sin(a)*d,ahead=Math.cos(a)*f[0]+Math.sin(a)*f[1];places.push([d+3*Math.abs(ahead-.35),x,z]);}
 let left=16;for(const [,x,z] of places.sort((a,b)=>a[0]-b[0])){if(!free(x,z))continue;if(!left--)break;let v=[(x-p[0])/1.6,up,(z-p[2])/1.6];
  for(let n=0;n<4;n++){const at=flight(v);if(!at)break;const gx=at[0]-p[0],gz=at[2]-p[2];if(Math.hypot(at[0]-x,at[2]-z)<.7&&free(at[0],at[2]))return {v,at};const k=Math.min(2.5,Math.hypot(x-p[0],z-p[2])/(Math.hypot(gx,gz)||1));v=[v[0]*k,up,v[2]*k];}}
 return null;}

// What stands or lies round a place, out of everything that is drawn there: the hat must not come to rest in a fence, a wall, a hedge, a parked car or a bank of snow. list: loose triangles
// {p: positions, bare: what of it is a road, a path or a yard (winter.js), if any} and trees {m: their matrices, n}; ground(x,z). Answers taken(x,z): is there anything within .45 m, from a
// hand's breadth above the ground to a metre up, or is it no snow but a road, a path or a yard where people walk and drive.
const ROUND=[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]];
export function standsRound(list,x0,z0,R,ground){const near=[],trunks=[];
 for(const {p,bare,m,n} of list){if(m){for(let i=0;i<n;i++)if(Math.abs(m[16*i+12]-x0)<R&&Math.abs(m[16*i+14]-z0)<R)trunks.push(m[16*i+12],m[16*i+14]);continue;}
  for(let i=0;i<p.length;i+=9)if(Math.abs(p[i]-x0)<R+8&&Math.abs(p[i+2]-z0)<R+8)near.push(p,i,bare?.[i/9]||0);}
 const seg=(x,z,p,a,b)=>{const ux=p[b]-p[a],uz=p[b+2]-p[a+2],t=Math.max(0,Math.min(1,((x-p[a])*ux+(z-p[a+2])*uz)/(ux*ux+uz*uz||1)));return Math.hypot(p[a]+t*ux-x,p[a+2]+t*uz-z);};
 return (x,z)=>{const g=ground(x,z),lo=g+.16,hi=g+1;for(let i=0;i<trunks.length;i+=2)if(Math.hypot(trunks[i]-x,trunks[i+1]-z)<.8)return true;
  for(let k=0;k<near.length;k+=3){const p=near[k],a=near[k+1],b=a+3,c=a+6,way=near[k+2];if(Math.max(p[a+1],p[b+1],p[c+1])<(way?g-.4:lo)||Math.min(p[a+1],p[b+1],p[c+1])>hi||Math.min(p[a],p[b],p[c])>x+.45||Math.max(p[a],p[b],p[c])<x-.45||Math.min(p[a+2],p[b+2],p[c+2])>z+.45||Math.max(p[a+2],p[b+2],p[c+2])<z-.45)continue;
   const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],ny=uz*vx-ux*vz,nx=uy*vz-uz*vy,nz=ux*vy-uy*vx;
   if(Math.abs(ny)>.5*Math.hypot(nx,nz)){ // it lies: how high is it over the place itself
    for(const [dx,dz] of way?ROUND:ROUND.slice(0,1)){const s=1/ny,qx=x+dx-p[a],qz=z+dz-p[a+2],u=(qz*vx-qx*vz)*s,v=(uz*qx-ux*qz)*s;if(u<0||v<0||u+v>1)continue;const y=p[a+1]+u*uy+v*vy;if(y>(way?g-.4:lo)&&y<hi)return true;}}
   else if(Math.min(seg(x,z,p,a,b),seg(x,z,p,b,c),seg(x,z,p,c,a))<.45)return true;}
  return false;};}

// seatOf(model): where it sits on that vehicle {parent, at, size, tilt}, or nothing on the rides that are not cars; ground(x,z); look(x,z): what is there round about now, answers free(x,z): can it lie there; house(x,z): is there a house; puff(x,y,z,vx,vz).
export function createCarHat({T,scene,seatOf,ground,look=()=>()=>true,house=()=>false,puff=()=>{},still=false,rnd=Math.random}){
 const holder=new T.Group();holder.name='Bilens nisselue';holder.rotation.order='YXZ';const hat=addSantaHat(T,holder,{size:1,flop:-.75}),luck=createHatLuck(rnd);
 // The brim and its fourteen tufts in one piece: the hat is three draw calls, not seventeen.
 {const parts=hat.group.children.filter(o=>o.isMesh),pos=[],nor=[],idx=[];for(const o of parts){o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),p=g.attributes.position,n=g.attributes.normal,k=pos.length/3;for(const v of p.array)pos.push(v);for(const v of n.array)nor.push(v);for(const i of g.index.array)idx.push(k+i);g.dispose();hat.group.remove(o);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);const m=new T.Mesh(g,hat.brim.material);m.castShadow=true;hat.group.add(m);}
 let phase='on',free=null,seat=null,lean=[0,0],vel=[0,0],at=null,yaw0=null,loose=0,go=null,body=null,rest=0,spin=null,from=null;const q=new T.Quaternion(),axis=new T.Vector3(),flat=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ');
 const out={onBlow:null,onLand:null,luck,holder,get phase(){return phase;},get on(){return hat.on;},get at(){return holder.getWorldPosition(new T.Vector3()).toArray();},skip(){at=null;yaw0=null;luck.skip();}};
 const sit=model=>{seat=seatOf(model)||null;holder.visible=!!seat;if(!seat)return;if(holder.parent!==seat.parent)seat.parent.add(holder);holder.scale.setScalar(seat.size);};
 function launch(dir,speed){scene.updateMatrixWorld(true);const side=go.side||(rnd()<.5?1:-1),up=(still?3:4.5)+rnd()*.8,p=holder.getWorldPosition(new T.Vector3()).toArray(),f=[Math.sin(-dir),-Math.cos(-dir)],r=[-f[1],f[0]];
  const aim=aimHat({p,f,r,side,speed,up,ground,free,house,rnd});if(!aim)return false;
  scene.attach(holder);body={p,v:[...aim.v],hops:0,down:false};const s=Math.sign(aim.v[0]*r[0]+aim.v[2]*r[1]-0)||1;spin=new T.Vector3(r[0]*6.5+f[0]*s*3,1.6*s,r[1]*6.5+f[1]*s*3).multiplyScalar(still?.25:.85+.3*rnd());rest=0;phase='flying';return true;}
 let owed=0;
 out.update=function(dt,{pos,yaw,speed,model,time}){hat.update(time);
  if(phase==='on'||phase==='loose'){sit(model);if(!hat.on||!seat){at=null;return;} // on another ride the hat waits, and the metres do not count
   const m=at?Math.hypot(pos.x-at[0],pos.z-at[1]):0,jump=m>5;at=[pos.x,pos.z];if(jump){luck.skip();yaw0=null;}
   const turn=yaw0===null||!dt?0:Math.atan2(Math.sin(yaw-yaw0),Math.cos(yaw-yaw0))/dt;yaw0=yaw;const pace=Math.abs(speed);
   if(phase==='on'){go=luck.step(jump?0:m,yaw,pace);if(go){phase='loose';loose=0;free=look(pos.x,pos.z);}else if(loose)loose=Math.max(0,loose-dt/.5);}
   // It leans back with the speed and out of the bends, on a soft spring; once it can go, it sits a little looser.
   const slack=luck.ready?1.7:1,aim=[Math.min(.15,pace*.009)*slack,-Math.max(-.2,Math.min(.2,turn*pace*.028))*slack];for(let i=0;i<2;i++){vel[i]+=((aim[i]-lean[i])*70-vel[i]*7)*Math.min(dt,.03);lean[i]+=vel[i]*Math.min(dt,.03);}
   const shake=still?0:Math.sin(time*11)*.012*Math.min(1,pace/8)*slack*slack;let lift=0,tip=0;
   if(phase==='loose')loose+=dt/.65;if(loose){tip=(still?.2:.55)*loose*loose+(still?0:Math.sin(loose*21)*.13*loose);lift=.22*loose;} // the wind gets under the front of the brim
   const [x,y,z]=seat.tilt||[0,0,0];holder.rotation.set(x+lean[0]+shake+tip,y,z+lean[1]-shake*.7);holder.position.set(seat.at[0],seat.at[1]+lift,seat.at[2]+.12*lift);
   if(phase==='loose'&&loose>=1){if(launch(yaw,speed))out.onBlow?.();else{phase='on';loose=1;luck.hold(12);}} // nowhere to lie here: it sits down again until a little further on
   return;}
  if(phase!=='flying')return;
  for(owed=Math.min(.1,owed+dt);owed>=1/60;owed-=1/60){const hit=fly(body,1/60,ground);if(hit){spin.multiplyScalar(-.55);for(let i=0;i<6;i++){const a=i*1.05;puff(body.p[0]+Math.cos(a)*.3,body.p[1]-LOW,body.p[2]+Math.sin(a)*.3,Math.cos(a)*1.3,Math.sin(a)*1.3);}if(body.hops===1)out.onLand?.();}
   if(!body.down){q.setFromAxisAngle(axis.copy(spin).normalize(),spin.length()/60);holder.quaternion.premultiply(q);}
   else{if(!rest){from=holder.quaternion.clone();e.setFromQuaternion(from);flat.setFromEuler(e.set(.2,e.y,-.24,'YXZ'));}rest=Math.min(1,rest+1/27);holder.quaternion.slerpQuaternions(from,flat,rest*rest*(3-2*rest));if(rest===1){phase='lying';break;}}}
  holder.position.fromArray(body.p);};
 sit('car');return out;
}
