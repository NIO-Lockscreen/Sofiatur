// The machines among the rides, rebuilt from scratch for Sofias by and brought here on 22 December 2026: the rocket, the fire engine and the hot-air balloon
// (until then in rides.js). Like the others (rides.js) each takes the car's place and its paint colour, is about the car's size, has forward
// −z and the ground at y = 0, and update(dt, speed, time, colour) moves it at the car's speed. seat: where Sofia sits. With the KIWI skin
// they wear the KIWI logo on both sides (logos: skin name -> material). honk() makes each one do its own thing.
import {hoverGlow,stopLights} from './car-model.js';
import {flankLogos} from './rides.js';
import {roundBox,drawn,glow} from './ride-kit.js';

const matte=(T,color,roughness=.6,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
const chrome=T=>matte(T,'#dfe6ea',.14,.95);
const clear=T=>new T.MeshPhysicalMaterial({color:'#bfe6f5',roughness:.04,metalness:.1,clearcoat:1,transparent:true,opacity:.3,depthWrite:false});
function builder(T,home){return (g,m,x=0,y=0,z=0,parent=home)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;parent.add(o);if(m.transparent)o.renderOrder=2;return o;};}

// ---- The rocket: a round-bellied space rocket with a glass dome Sofia looks out of, portholes, three swept fins, two boosters and flames ----
export function createRocket(T,{logos={}}={}){
 const group=new T.Group();group.name='Rakett';const body=new T.Group();group.add(body);const add=builder(T,body);
 const paint=matte(T,'#14171c',.26,.35),white=matte(T,'#f6f5f0',.3),red=matte(T,'#e23b30',.3,.1),metal=matte(T,'#7d858c',.28,.85),dark=matte(T,'#23272c',.6,.3),gold=matte(T,'#f2c33c',.25,.7),blue=matte(T,'#7fd0f5',.08,.3,{emissive:'#1d5b7a',emissiveIntensity:.5});
 const Y=1.42,R=.76;
 // The hull is turned round its own axis (+y in the hull, forward on the road), from a curve: round in the belly, a long smooth nose.
 const hull=new T.Group();hull.position.y=Y;hull.rotation.x=-Math.PI/2;body.add(hull);
 const line=new T.SplineCurve([[.5,-1.72],[.64,-1.3],[.74,-.6],[R,.15],[.7,1],[.57,1.7],[.38,2.3],[.17,2.78],[0,2.98]].map(p=>new T.Vector2(...p))).getPoints(72);
 const rAt=y=>{for(let i=0;i<line.length-1;i++)if(y>=line[i].y&&y<=line[i+1].y){const f=(y-line[i].y)/(line[i+1].y-line[i].y||1);return line[i].x+(line[i+1].x-line[i].x)*f;}return .5;};
 const turned=(a,b,m,out=0)=>{const pts=[new T.Vector2(rAt(a)+out,a),...line.filter(p=>p.y>a&&p.y<b).map(p=>new T.Vector2(p.x+out,p.y)),new T.Vector2(b>=2.98?0:rAt(b)+out,b)];return add(new T.LatheGeometry(pts,36),m,0,0,0,hull);};
 turned(-1.72,1.3,paint);turned(1.3,2.45,white);turned(2.45,2.98,red);
 for(const [a,b,m] of [[1.24,1.36,gold],[-1.28,-1.02,white],[-.98,-.9,red]])turned(a,b,m,.012);
 add(new T.CylinderGeometry(.5,.5,.05,28),dark,0,-1.72,0,hull);add(new T.CylinderGeometry(.34,.52,.42,26,1,true),metal,0,-1.92,0,hull).material.side=T.DoubleSide;
 // Portholes in a ring of brass, with rivets.
 for(const s of [-1,1])for(const [z,k] of [[-1.28,.8],[-.1,1],[.62,1]]){const x=s*(rAt(-z)+.005),f=add(new T.TorusGeometry(.17*k,.04,10,24),gold,x*.985,Y+.16,z);f.rotation.y=Math.PI/2;const g=add(new T.SphereGeometry(.16*k,18,10),blue,x*.955,Y+.16,z);g.scale.x=.35;}
 // Three swept fins: one on top at the back, two low at the sides, each with a white edge.
 const fin=new T.Shape();fin.moveTo(.5,-.35);fin.quadraticCurveTo(1.05,-.75,1.36,-1.62);fin.quadraticCurveTo(1.42,-2.05,1.3,-2.12);fin.quadraticCurveTo(.95,-1.62,.45,-1.62);fin.closePath();
 const finG=new T.ExtrudeGeometry(fin,{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:8});finG.translate(0,0,-.025);
 for(const a of [-Math.PI/2,.32,Math.PI-.32]){const f=new T.Group();f.rotation.y=a;hull.add(f);add(finG,red,0,0,0,f);const tip=add(new T.SphereGeometry(.07,12,8),white,1.36,-2.06,0,f);tip.scale.set(1,1.6,1);}
 // Two boosters under its belly.
 for(const s of [-1,1]){add(new T.CapsuleGeometry(.17,.9,6,18),white,s*.6,-.95,-.42,hull);add(new T.CylinderGeometry(.175,.175,.12,18),red,s*.6,-.8,-.42,hull);add(new T.CylinderGeometry(.1,.16,.2,16,1,true),metal,s*.6,-1.66,-.42,hull);}
 // The cockpit: a cut-out with a rim, a seat, a control stick and the glass dome over it.
 const cz=-.42;const rim=add(new T.TorusGeometry(.47,.055,10,32),gold,0,Y+R-.1,cz);rim.rotation.x=Math.PI/2;rim.scale.set(.92,1.3,1);
 const well=add(new T.CylinderGeometry(.45,.45,.04,28),dark,0,Y+R-.09,cz);well.scale.set(.92,1,1.3);add(roundBox(T,.5,.5,.12,.05),red,0,Y+R+.08,cz+.36).rotation.x=.15;
 add(new T.CylinderGeometry(.02,.02,.26,8),metal,0,Y+R-.02,cz-.34).rotation.x=.3;add(new T.SphereGeometry(.05,12,8),red,0,Y+R+.1,cz-.38);
 const dome=add(new T.SphereGeometry(.5,28,14,0,Math.PI*2,0,Math.PI/2),clear(T),0,Y+R-.09,cz);dome.scale.set(.9,1.24,1.28);
 const seat=new T.Group();seat.position.set(0,1.78,cz+.05);body.add(seat);
 // The flames: see-through cones that grow with the speed and flicker, and a warm glow.
 const outerM=new T.MeshBasicMaterial({color:'#ff7a1f',transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),innerM=new T.MeshBasicMaterial({color:'#fff0a0',transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 const cone=new T.ConeGeometry(1,1,18,1,true);cone.translate(0,-.5,0);cone.rotateX(-Math.PI/2);cone.rotateY(Math.PI); // the wide end at 0, the tip towards +z
 const flames=[[0,Y,1.98,.4,1],[-.6,Y-.42,1.72,.13,.5],[.6,Y-.42,1.72,.13,.5]].flatMap(([x,y,z,r,k])=>[[outerM,1,1],[innerM,.6,.62]].map(([m,rr,ll])=>{const f=new T.Mesh(cone,m);f.position.set(x,y,z);f.renderOrder=3;body.add(f);return {f,r:r*rr,k:k*ll};}));
 const heat=glow(T,'#ff9a3d',2.6);heat.position.set(0,Y,2.4);body.add(heat);
 const skins=flankLogos(T,body,logos,{cy:Y,cz:0,rx:R,ry:R,rz:40,w:1.3,h:.4,y:Y-.34,z:-.5});
 let boost=0;
 function update(dt,speed,time,colour){
  if(colour)paint.color.copy(colour);boost=Math.max(0,boost-dt*.8);
  const go=Math.min(1,speed/26),flick=.85+.15*Math.sin(time*37)+.08*Math.sin(time*23),len=(.35+2.3*go+1.6*boost)*flick;
  for(const {f,r,k} of flames){f.scale.set(r*(1+boost*.3),r*(1+boost*.3),Math.max(.01,len*k));}
  outerM.opacity=.4+.4*Math.max(go,boost);heat.set(.25+.5*Math.max(go,boost)*flick);heat.position.z=2.1+len*.3;
  body.position.y=.14+Math.sin(time*2.1)*.08;body.rotation.z=Math.sin(time*1.3)*.05;body.rotation.x=.05*go+.12*boost;
 }
 update(0,0,0);
 return {group,update,skins,seat,sit:1.2,honk(){boost=1;}};
}

// ---- The fire engine: a rounded cab one can see into, roller shutters with chrome handles, a ladder on a turntable that goes up on the horn, a
// water cannon on the roof, chrome bumper, BRANN on the front and 110 on the sides, and beacons that light up ----
// The beacons' two colours for each colour of game.js's picker (3 October 2026, the user: red is the standard fire engine, with blue
// lights; KIWI has green and white lights). 'rainbow' sends them round the rainbow; any other colour gets blue.
export const BEACONS={'#14171c':['#2a6bff','#ff2b2b'],'#c62828':['#2a6bff','#2a6bff'],'#ec6aa8':['#b04cff','#ffffff'],'#7b4cc2':['#ff5fb8','#ffd23a'],'#1f63c6':['#ff2b2b','#ffffff'],
 '#17a2a0':['#ffd23a','#ff5fb8'],'#3b9a43':['#ffd23a','#ffffff'],'#f3c531':['#ff8a00','#ff8a00'],'#f07b22':['#ffd23a','#2a6bff'],'#eef0ef':['#ff2b2b','#2a6bff'],'#9a9186':['#ff8a00','#2a6bff'],'#80694e':['#ff8a00','#ffffff'],kiwi:['#39d353','#ffffff']};
export function createFireTruck(T,{logos={}}={}){
 const group=new T.Group();group.name='Brannbil';const body=new T.Group();group.add(body);const add=builder(T,body),rb=(w,h,d,m,x,y,z,r=.07,p=body)=>add(roundBox(T,w,h,d,r),m,x,y,z,p),bx=(w,h,d,m,x,y,z,p=body)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const red=matte(T,'#c62828',.26,.12),white=matte(T,'#f6f5f0',.35),grey=matte(T,'#aeb6bc',.35,.55),slat=matte(T,'#8f989f',.4,.5),tyre=matte(T,'#1d1f22',.92),black=matte(T,'#25292d',.75),steel=chrome(T),yellow=matte(T,'#ffd23a',.45),seatM=matte(T,'#3a4654',.8),hoseM=matte(T,'#e8d7a6',.85);
 const lampM=new T.MeshStandardMaterial({color:'#fff6d8',emissive:'#fff1b0',emissiveIntensity:.9,roughness:.2}),tail=new T.MeshBasicMaterial({color:'#ff3b34'});
 const blue=[0,1].map(()=>new T.MeshStandardMaterial({color:'#2a6bff',emissive:'#2a6bff',emissiveIntensity:1,roughness:.15}));
 // The frame, and the cab: a low shell, corner posts, a roof, and glass between them.
 rb(2.0,.3,5.2,black,0,.62,.05,.06);
 rb(2.26,.86,1.62,red,0,1.13,-1.78,.14);rb(2.26,.2,1.56,red,0,2.33,-1.72,.09);rb(2.2,1.5,.1,red,0,1.6,-.98,.04);
 for(const s of [-1,1]){const p=rb(.1,.86,.1,red,s*1.05,1.92,-2.47,.03);p.rotation.x=-.1;rb(.09,.82,.1,red,s*1.07,1.92,-1.62,.03);rb(.05,.05,.62,steel,s*1.14,1.47,-1.75,.02);rb(.04,.05,.18,steel,s*1.14,1.36,-1.14,.015);
  bx(.03,.72,.62,clear(T),s*1.09,1.92,-1.28);bx(.03,.72,.72,clear(T),s*1.09,1.92,-2.05);
  const arm=rb(.3,.04,.04,black,s*1.25,2.12,-2.42,.015);arm.rotation.y=s*.4;rb(.07,.36,.2,black,s*1.38,1.98,-2.48,.03);}
 const pane=bx(2.02,.8,.03,clear(T),0,1.92,-2.5);pane.rotation.x=-.1;for(const s of [-1,1]){const w=bx(.6,.025,.02,black,s*.4,1.6,-2.57);w.rotation.z=s*.35;}
 rb(1.9,.12,.4,black,0,1.58,-2.24,.05);for(const x of [-.5,.5])rb(.5,.6,.12,seatM,x,1.75,-1.2,.05);
 const sw=add(new T.TorusGeometry(.17,.024,8,20),black,-.5,1.72,-2.0);sw.rotation.x=-.6;
 const seat=new T.Group();seat.position.set(-.5,1.24,-1.45);body.add(seat);
 // The front: a grille, a chrome bumper with fog lamps, round headlamps in chrome rings, and the word to read.
 rb(1.3,.34,.06,black,0,1.02,-2.6,.03);for(let i=0;i<4;i++)rb(1.24,.03,.08,steel,0,.9+i*.08,-2.61,.012);
 rb(2.34,.28,.3,steel,0,.62,-2.62,.12);for(const s of [-1,1]){const r=add(new T.TorusGeometry(.17,.035,10,24),steel,s*.86,1.05,-2.59);r.scale.z=1.4;const l=add(new T.SphereGeometry(.155,18,12),lampM,s*.86,1.05,-2.56);l.scale.z=.5;const f=add(new T.SphereGeometry(.07,12,8),lampM,s*.7,.62,-2.76);f.scale.z=.5;rb(.16,.09,.05,yellow,s*1.02,.82,-2.57,.02);}
 const word=(t,w,h,bg,fg)=>new T.MeshBasicMaterial({map:drawn(T,512,Math.round(512*h/w),(q,W,H)=>{q.fillStyle=bg;q.fillRect(0,0,W,H);q.fillStyle=fg;q.font=`900 ${Math.round(H*.82)}px Arial`;q.textAlign='center';q.textBaseline='middle';q.fillText(t,W/2,H*.55,W*.94);})});
 const nameM=word('BRANN',1.2,.24,'#f6f5f0','#c62828');add(new T.PlaneGeometry(1.2,.24),nameM,0,1.36,-2.595).rotation.y=Math.PI;
 // The body: a big rounded box with three roller shutters on each side, a stripe of white and a band of yellow and red squares.
 rb(2.28,1.72,3.42,red,0,1.62,.86,.12);rb(2.31,.15,3.36,white,0,.98,.86,.05);
 const checks=new T.MeshBasicMaterial({map:drawn(T,512,32,q=>{for(let i=0;i<32;i++){q.fillStyle=i%2?'#e23b3b':'#ffd23a';q.fillRect(i*16,0,16,32);}})});
 for(const s of [-1,1]){const c=add(new T.PlaneGeometry(3.2,.12),checks,s*1.16,.8,.86);c.rotation.y=s*Math.PI/2;
  for(const z of [-.22,.86,1.94]){rb(.05,1.06,.94,black,s*1.125,1.68,z,.02);for(let i=0;i<9;i++)rb(.05,.095,.86,i%2?grey:slat,s*1.14,1.25+i*.106,z,.02);rb(.06,.04,.3,steel,s*1.17,1.24,z,.015);}
  // a step between the wheels, on two brackets, and a rail along the roof on its posts
  rb(.3,.07,1.0,steel,s*1.1,.6,-.55,.03);for(const z of [-.9,-.2])rb(.3,.05,.06,black,s*1.0,.55,z,.01);rb(.045,.045,3.0,steel,s*.98,2.6,.86,.02);for(let i=0;i<5;i++)rb(.04,.16,.04,steel,s*.98,2.52,-.6+i*.73,.01);}
 const n110=word('110',.62,.3,'#ffd23a','#1d1f22');for(const s of [-1,1]){const p=add(new T.PlaneGeometry(.4,.193),n110,s*1.136,1.27,-1.75);p.rotation.y=s*Math.PI/2;}
 // The back: a hose on its reel, a step and the lamps.
 rb(1.5,1.1,.05,black,0,1.6,2.57,.02);const reel=add(new T.CylinderGeometry(.34,.34,.5,24),hoseM,0,1.55,2.62);reel.rotation.z=Math.PI/2;for(const x of [-.27,.27]){const d=add(new T.CylinderGeometry(.43,.43,.05,24),red,x,1.55,2.62);d.rotation.z=Math.PI/2;}
 for(let i=0;i<5;i++){const t=add(new T.TorusGeometry(.345,.045,8,24),hoseM,-.2+i*.1,1.55,2.62);t.rotation.y=Math.PI/2;}
 rb(2.1,.1,.3,steel,0,.6,2.72,.04);for(const s of [-1,1]){rb(.2,.36,.06,tail,s*.98,1.02,2.58,.02);rb(.16,.12,.05,yellow,s*.98,1.26,2.58,.02);}
 // The ladder lies forward on its turntable over the roof; on the horn it goes up, and out.
 add(new T.CylinderGeometry(.5,.56,.16,26),grey,0,2.53,1.75);const mast=new T.Group();mast.position.set(0,2.72,1.85);
 // In front it rests in a cradle on the cab's roof.
 for(const s of [-1,1]){rb(.07,.42,.07,steel,s*.44,2.6,-1.38,.015);rb(.05,.05,.5,steel,s*.44,2.42,-1.38,.015);}rb(.95,.06,.08,steel,0,2.7,-1.38,.02);body.add(mast);rb(.62,.3,.5,red,0,0,0,.08,mast);
 const ladder=(len,w,m)=>{const g=new T.Group();for(const s of [-1,1]){rb(.06,.1,len,m,s*w,.12,-len/2,.02,g);rb(.035,.035,len,m,s*w,.3,-len/2,.012,g);}for(let z=.15;z<len;z+=.32)rb(w*2,.045,.05,m,0,.12,-z,.015,g);for(const s of [-1,1])for(let z=.04;z<=len;z+=(len-.08)/4)rb(.03,.2,.03,m,s*w,.21,-z,.008,g);return g;};
 const lower=ladder(3.5,.34,steel);lower.position.y=-.04;mast.add(lower);const upper=ladder(3.1,.25,yellow);upper.position.y=.03;mast.add(upper);
 // The beacons: a bar with two domes on the cab, with halos, and the water cannon between them.
 rb(1.7,.07,.3,black,0,2.46,-1.95,.03);const halos=[-1,1].map((s,i)=>{const d=add(new T.CapsuleGeometry(.12,.26,6,16),blue[i],s*.62,2.56,-1.95);d.rotation.z=Math.PI/2;const h=glow(T,'#2a6bff',1.9);h.position.set(s*.62,2.62,-1.95);body.add(h);return h;});
 const gun=new T.Group();gun.position.set(0,2.62,-1.95);body.add(gun);add(new T.CylinderGeometry(.09,.12,.12,14),steel,0,-.09,0,gun);add(new T.SphereGeometry(.12,14,10),steel,0,0,0,gun);const pipe=add(new T.CylinderGeometry(.045,.07,.55,14),steel,0,.08,-.26,gun);pipe.rotation.x=-Math.PI/2+.28;add(new T.CylinderGeometry(.07,.055,.1,14),red,0,.155,-.52,gun).rotation.x=-Math.PI/2+.28;
 const jet=new T.Object3D();jet.position.set(0,.17,-.58);gun.add(jet);
 // Each wheel hangs on a hinge group (5 October 2026), which the hover mode folds flat at the fire engine's side, under its body; the wheel inside it still rolls.
 const hinges=[],TY=new T.CylinderGeometry(.5,.5,.32,28),wheels=[[-1,-1.8],[1,-1.8],[-1,.72],[1,.72],[-1,1.84],[1,1.84]].map(([s,z])=>{const hinge=new T.Group();hinge.position.set(s*1.06,.5,z);hinge.userData.side=s;body.add(hinge);hinges.push(hinge);const w=new T.Group();hinge.add(w);
  add(TY,tyre,0,0,0,w).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.3,.33,.05,24),steel,s*.155,0,0,w).rotation.z=-s*Math.PI/2;add(new T.CylinderGeometry(.1,.13,.1,16),red,s*.2,0,0,w).rotation.z=-s*Math.PI/2;
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add(new T.SphereGeometry(.032,8,6),black,s*.185,Math.cos(a)*.21,Math.sin(a)*.21,w);}
  const arch=add(new T.TorusGeometry(.58,.055,8,22,Math.PI),black,s*1.165,.52,z);arch.rotation.y=Math.PI/2;const well=add(new T.CylinderGeometry(.58,.58,.04,26,1,false,0,Math.PI),black,s*1.15,.52,z);well.rotation.set(0,0,Math.PI/2);return w;});
 // Hover mode (5 October 2026, "Back to the Future"; 6 October: like the DeLorean's): hover(h, time) with h from 0 to 1 folds the six wheels flat (the tyre's outer face turns
 // down) at the sides of the fire engine, just under its body, so about the outer half of each tyre sticks out; each has a cyan glow. h = 0 puts them back exactly.
 const under=hoverGlow(T,hinges.length,2.1);body.add(under.group);
 function hover(h,time=0){under.show(h,time);hinges.forEach((hinge,i)=>{const side=hinge.userData.side;hinge.rotation.z=-side*h*Math.PI/2;hinge.position.x=side*(1.06+.02*h);hinge.position.y=.5-.28*h;under.discs[i].position.set(hinge.position.x,hinge.position.y-.14,hinge.position.z);});}
 const stop=stopLights(T,tail,{lamps:[[-.98,1.05,2.64,.78],[.98,1.05,2.64,.78]],road:[2.7,1.14]});body.add(stop.group);
 const skins=flankLogos(T,body,logos,{cy:1.45,cz:.75,rx:1.2,ry:20,rz:20,w:1.6,h:.52,y:1.7,z:.86});
 let flash=0,hop=0,up=0,out=0,rainbowLights=false;const hsl={h:0,s:0,l:0};
 // The paint is the car's colour (red by default, the standard fire engine); on a pale paint the stripe turns red. The beacons follow the colour chosen.
 function beacons(key){rainbowLights=key==='rainbow';const pair=BEACONS[key]||BEACONS[String(key).toLowerCase()]||['#2a6bff','#2a6bff'];pair.forEach((c,i)=>{blue[i].color.set(c);blue[i].emissive.set(c);halos[i].material.color.set(c);});}
 function update(dt,speed,time,colour){
  if(colour){red.color.copy(colour);white.color.set(colour.getHSL(hsl).l>.75?'#c62828':'#f6f5f0');}
  if(rainbowLights)blue.forEach((m,i)=>{m.color.setHSL((time*.4+i*.5)%1,1,.55);m.emissive.copy(m.color);halos[i].material.color.copy(m.color);});
  for(const w of wheels)w.rotation.x-=speed*dt/.5;
  flash+=dt*(hop>0?14:6);const on=Math.sin(flash*Math.PI)>0,live=hop>0||speed>.5;blue.forEach((m,i)=>{const lit=on===(i===0);m.emissiveIntensity=lit?1.6:.12;halos[i].set(lit?(live?.85:.35):0);});
  hop=Math.max(0,hop-dt/2.6);up+=((hop>.12?1:0)-up)*(1-Math.exp(-dt*3.2));out+=((hop>.25?1:0)-out)*(1-Math.exp(-dt*2.6));mast.rotation.x=.72*up;upper.position.z=-1.9*out;gun.rotation.y=Math.sin(time*2.2)*.5*Math.min(1,hop*3);
  body.position.y=Math.sin(time*9)*.01*Math.min(1,speed/5);
 }
 update(0,0,0);
 return {group,update,skins,beacons,beaconColours:()=>blue.map(m=>'#'+m.emissive.getHexString()),paint:red,stripe:white,honk(){hop=1;},hover,brakeLight:stop.show,hinges,wheels,seat,sit:1.25,jet,get spraying(){return hop>.2;}};
}

// ---- The hot-air balloon: a big round envelope in the car's colour and yellow with a zigzag band and a heart, ropes, a wicker basket with a leather
// rim that Sofia stands in, sandbags, flags, and a burner with a real glow ----
export function createBalloon(T,{logos={}}={}){
 const group=new T.Group();group.name='Luftballong';const body=new T.Group();group.add(body);const add=builder(T,body);
 const paint=matte(T,'#14171c',.42),yellow=matte(T,'#ffd34d',.42),white=matte(T,'#fff8ea',.45),leather=matte(T,'#7a4322',.5),rope=matte(T,'#6a5642',.9),sand=matte(T,'#d8b27a',.9),steel=chrome(T),red=matte(T,'#e23b4b',.4);
 for(const m of [paint,yellow])m.side=T.DoubleSide;
 const envY=4.9,line=new T.SplineCurve([[.46,-2.2],[.8,-1.75],[1.3,-1.05],[1.68,-.2],[1.72,.55],[1.42,1.25],[.85,1.72],[.3,1.9],[0,1.92]].map(p=>new T.Vector2(...p))).getPoints(36);
 const G=16,PER=3;
 // The gores: every other one in the paint colour, each bulging a little between its seams.
 for(const odd of [0,1]){const pos=[],idx=[];for(let k=odd;k<G;k+=2){const base=pos.length/3;for(let j=0;j<=PER;j++){const u=j/PER,a=(k+u)*Math.PI*2/G,puff=1+.045*Math.sin(Math.PI*u);for(const p of line)pos.push(Math.sin(a)*p.x*puff,p.y,Math.cos(a)*p.x*puff);}
   const n=line.length;for(let j=0;j<PER;j++)for(let i=0;i<n-1;i++){const p=base+j*n+i;idx.push(p,p+n,p+1,p+1,p+n,p+n+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(g,odd?yellow:paint,0,envY,0);}
 // A white zigzag band round the widest part, and a crown on top.
 const rAt=y=>{for(let i=0;i<line.length-1;i++)if(y>=line[i].y&&y<=line[i+1].y){const f=(y-line[i].y)/(line[i+1].y-line[i].y||1);return line[i].x+(line[i+1].x-line[i].x)*f;}return .5;};
 {const pos=[],idx=[],N=G*4;for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,z=i%4===0?0:i%4===2?.34:.17;for(const y of [-.62+z,-.36+z]){const r=rAt(y)*1.05+.015;pos.push(Math.sin(a)*r,y,Math.cos(a)*r);}}
  for(let i=0;i<N;i++){const p=i*2;idx.push(p,p+2,p+1,p+1,p+2,p+3);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const b=add(g,white,0,envY,0);b.material.side=T.DoubleSide;}
 add(new T.SphereGeometry(.34,20,8,0,Math.PI*2,0,Math.PI/2),white,0,envY+1.8,0).scale.y=.5;add(new T.SphereGeometry(.09,12,8),red,0,envY+2.0,0);
 // The basket: woven walls, a floor, a fat leather rim, sandbags on the corners.
 const weave=new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide,map:drawn(T,128,128,q=>{q.fillStyle='#8a5a2c';q.fillRect(0,0,128,128);for(let y=0;y<8;y++)for(let x=0;x<4;x++){q.fillStyle=(x+y)%2?'#c08a4c':'#b07a3e';q.beginPath();q.roundRect(x*32+2+(y%2)*2,y*16+2,28,12,5);q.fill();}})});
 for(const [x,z,ry] of [[0,-.76,Math.PI],[0,.76,0],[-.76,0,-Math.PI/2],[.76,0,Math.PI/2]]){const w=add(new T.PlaneGeometry(1.52,.86),weave,x,.76,z);w.rotation.y=ry;}
 add(new T.BoxGeometry(1.5,.08,1.5),leather,0,.34,0);for(const s of [-1,1]){add(new T.CapsuleGeometry(.085,1.5,6,14),leather,s*.77,1.2,0).rotation.x=Math.PI/2;add(new T.CapsuleGeometry(.085,1.5,6,14),leather,0,1.2,s*.77).rotation.z=Math.PI/2;add(new T.CapsuleGeometry(.05,1.5,6,12),leather,s*.77,.36,0).rotation.x=Math.PI/2;add(new T.CapsuleGeometry(.05,1.5,6,12),leather,0,.36,s*.77).rotation.z=Math.PI/2;}
 for(const [x,z] of [[-1,-.45],[-1,.45],[1,-.45],[1,.45]]){const b=add(new T.SphereGeometry(.15,14,10),sand,x*.9,.82,z);b.scale.set(.8,1.25,.9);add(new T.CylinderGeometry(.045,.075,.1,10),rope,x*.9,1.03,z);}
 // Ropes up to the skirt, a frame with the burner, and a string of little flags.
 const up=new T.Vector3(0,1,0),tie=(a,b,r=.018,m=rope)=>{const d=b.clone().sub(a),o=add(new T.CylinderGeometry(r,r,d.length(),5),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(up,d.normalize());o.castShadow=false;return o;},V=(x,y,z)=>new T.Vector3(x,y,z);
 for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){tie(V(x*.72,1.2,z*.72),V(x*.42,envY-1.95,z*.42));tie(V(x*.72,1.2,z*.72),V(x*.36,2.42,z*.36),.025,steel);}
 const ring=add(new T.TorusGeometry(.5,.03,8,24),steel,0,2.42,0);ring.rotation.x=Math.PI/2;add(new T.CylinderGeometry(.13,.17,.2,16),steel,0,2.46,0);for(const a of [0,Math.PI/2]){const c=add(new T.CylinderGeometry(.028,.028,1,8),steel,0,2.42,0);c.rotation.set(Math.PI/2,0,a);}
 const flagG=new T.BufferGeometry();flagG.setAttribute('position',new T.Float32BufferAttribute([-.09,0,0,.09,0,0,0,-.2,0],3));flagG.computeVertexNormals();
 for(let e=0;e<4;e++){const a=e*Math.PI/2,P=[-.77,-.4,0,.4,.77].map(u=>V(Math.sin(a)*.875+Math.cos(a)*u,1.115-.05*Math.cos(u*2),Math.cos(a)*.875-Math.sin(a)*u));add(new T.TubeGeometry(new T.CatmullRomCurve3(P),12,.014,5),rope,0,0,0);for(const p of [P[0],P[4]])tie(p,V(p.x*.94,1.2,p.z*.94),.014);}
 const flagM=['#e23b4b','#41a7f4','#5ccf66','#ffa63d'].map(c=>matte(T,c,.6,0,{side:T.DoubleSide}));for(let e=0;e<4;e++)for(let i=0;i<5;i++){const u=(i+.5)/5-.5,a=e*Math.PI/2,f=add(flagG,flagM[(i+e)%4],Math.sin(a)*.87+Math.cos(a)*u*1.5,1.1-.05*Math.cos(u*Math.PI),Math.cos(a)*.87-Math.sin(a)*u*1.5);f.rotation.y=a;}
 const flameM=[['#ff8a2b',.8],['#fff0a0',.95]].map(([color,opacity])=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})),flames=flameM.map((m,i)=>{const f=new T.Mesh(new T.ConeGeometry(i?.1:.18,1,12,1,true),m);f.renderOrder=3;body.add(f);return f;});
 const light=glow(T,'#ffb347',2.4);light.position.y=2.9;body.add(light);
 const seat=new T.Group();seat.position.set(0,.38,0);body.add(seat);
 const skins=flankLogos(T,body,logos,{cy:envY+.3,cz:0,rx:1.8,ry:2.1,rz:1.8,w:1.7,h:.56,y:envY+.42,z:0});
 let hop=0;
 function update(dt,speed,time,colour){
  if(colour)paint.color.copy(colour);
  body.position.y=.4+Math.sin(time*1.1)*.18+Math.min(1,hop)*.5;body.rotation.z=Math.sin(time*.7)*.04;body.rotation.x=-.07*Math.min(1,speed/10);
  hop=Math.max(0,hop-dt*.8);const puff=Math.max(0,Math.sin(time*1.7)-.5)/.5+hop*1.4,h=.15+.8*puff;flames.forEach((f,i)=>{f.visible=puff>.03;f.scale.set(1+puff*.2,h*(i?.65:1),1+puff*.2);f.position.y=2.56+h*(i?.65:1)/2;});light.set(Math.min(.9,puff*.7));
 }
 update(0,0,0);
 return {group,update,skins,honk(){hop=1;},seat};
}
