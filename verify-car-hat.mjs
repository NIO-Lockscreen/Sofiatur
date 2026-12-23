import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {roundaboutChoices} from './dist/roundabouts.js';
import {createDrivingLines} from './dist/driving-line.js';
import {createFreeDrive} from './dist/free-drive.js';
import {createMusic} from './dist/music.js';
import {createRoadSurface} from './dist/road-surface.js';
import {createLakes} from './dist/lakes.js';
import {setSantaSeason} from './dist/santa-hat.js';
import {createCarHat,createHatLuck,aimHat,standsRound,READY,CHANCE,GUST} from './dist/car-hat.js';
// The Santa hat on the car's roof (dist/car-hat.js, 23 December 2026): it is there when the game starts in December, sits for the first 500 metres that are really driven, is taken by the wind once,
// in a real bend that luck picks or by a gust on a long straight road, comes to rest beside the road, and is not back before the game is started again.
const dice=seed=>{let s=seed*7919%2147483647||1;return ()=>(s=s*16807%2147483647)/2147483647;};
assert.equal(READY,500);

// 1. The luck, on roads made for it. drive(l, metres, bend): half a metre at a time at 8 m/s; bend(m) is the heading after m metres.
const drive=(l,metres,yaw,speed=8)=>{for(let m=.5;m<=metres;m+=.5){const go=l.step(.5,yaw(m),speed);if(go)return {m,...go};}return null;};
{// A road with a right-angled bend every 60 metres: never in the first 500 metres, always in a bend, always within eight bends, only once.
 const zigzag=m=>{const k=Math.floor(m/60),u=Math.min(1,(m%60)/10);return (k%2?1-u:u)*Math.PI/2;},at=[];
 for(let s=1;s<=400;s++){const l=createHatLuck(dice(s)),go=drive(l,2000,zigzag);assert.ok(go,'the hat goes, drive '+s);assert.ok(go.m>READY,`not in the first 500 metres (${go.m})`);assert.ok(go.m%60<26,`in a bend: ${go.m%60} m into it`);
  assert.ok(l.bends>=1&&l.bends<=CHANCE.length);assert.equal(go.side,Math.floor(go.m/60)%2?-1:1,'it knows which way the bend goes');assert.equal(drive(l,3000,zigzag),null,'and only once');at.push(go.m);}
 const bends=new Set(at.map(m=>Math.floor(m/60)));assert.ok(bends.size>=4,'different bends: '+bends.size);assert.ok(new Set(at).size>40,'and different places in them: '+new Set(at).size);
 assert.ok(at.filter(m=>m<READY+3).length===0,'never at 500 metres on the dot');
 // A straight road: a gust, after another 600 to 900 metres.
 const far=[];for(let s=1;s<=200;s++){const go=drive(createHatLuck(dice(s)),3000,()=>.4);assert.ok(go&&go.side===0);assert.ok(go.m>=READY+GUST[0]&&go.m<=READY+GUST[1]+1,'a gust at '+go.m);far.push(go.m);}assert.ok(Math.max(...far)-Math.min(...far)>200);
 // A long gentle curve is no bend, and neither is weaving about in the lane: there too it takes a gust.
 for(const road of [m=>m/90,m=>.15*Math.sin(m/6)])assert.ok(drive(createHatLuck(dice(3)),3000,road).m>=READY+GUST[0]);
 // Standing still, turning on the spot and going round and round before the 500 metres are driven: nothing.
 const l=createHatLuck(dice(5));for(let i=0;i<20000;i++)assert.equal(l.step(0,i*.05,0),null);assert.equal(l.driven,0);assert.equal(drive(l,499,m=>m/6),null,'499 metres in a circle');assert.ok(!l.ready);
 // It needs some speed: a car that creeps round the bends keeps its hat.
 assert.equal(drive(createHatLuck(dice(2)),2500,zigzag,1),null);
 console.log(`Luck: ${at.length} winding drives, off after ${Math.min(...at)} to ${Math.max(...at)} m in ${bends.size} different bends; straight road ${Math.min(...far)} to ${Math.max(...far)} m; once each: OK`);}

// 2. The real game drives every trip (its state machine on the real drawn road, as in verify-driving-line.mjs) and the path of the car is kept.
const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),els=new Map();let callbacks=[],now=0,frames=[];
const canvasContext=new Proxy({},{get:()=>()=>{}});
const element=id=>{if(!els.has(id))els.set(id,{hidden:false,textContent:'',value:'',style:{},children:[],classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(...v){this.children.push(...v)},replaceChildren(){this.children=[]},addEventListener(){},getContext(){return canvasContext},showModal(){},close(){}});return els.get(id);};
const {rawHeight,lakeAt,waterY}=createLakes(data),height=(x,z)=>160+(rawHeight(x,z)-160)*1.45,surface=createRoadSurface(data.roads,height,data);
const env={T,roundaboutChoices,createDrivingLines,createFreeDrive,createMusic,console,performance:{now:()=>now},document:{getElementById:element,createElement:()=>element(Symbol()),body:element('body'),addEventListener(){}},window:{addEventListener(){}},setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:cb=>callbacks.push(cb),fetch:async()=>({ok:true,json:async()=>data}),
 createWorld:()=>({height,rawHeight,carHeight:(x,z)=>(surface.heightAt(x,z)??height(x,z)+.39)+.08,roadLine:p=>surface.edgeLine(p,.08),surfaceTop:surface.heightAt,carHat:env.hat={},
  update(dt,pos,tan,vel,mode,done,time,facing){frames.push([pos.x,pos.y,pos.z,Math.atan2(-facing.x,-facing.z),vel]);},resetCamera(){},setTurnArrow(){}})};
const ctx=vm.createContext(env),code=fs.readFileSync('dist/game.js','utf8').replace(/^import .*?;\n/gm,'');
const init=vm.runInContext(`(async()=>{${code}\n globalThis.test={read:gameState,start,reset,choose:id=>choose(id,true),choices:()=>choices};})()`,ctx);
const frame=()=>{now+=45;const q=callbacks.splice(0);q.forEach(cb=>cb(now));};for(let i=0;i<12;i++){await Promise.resolve();frame();}await init;
const reverse=new Map();for(const e of data.edges){if(!reverse.has(e.to))reverse.set(e.to,[]);reverse.get(e.to).push(e);}
const distances=goal=>{const d=new Map([[goal,0]]),todo=[goal];while(todo.length){todo.sort((a,b)=>d.get(b)-d.get(a));const n=todo.pop();for(const e of reverse.get(n)||[]){const k=d.get(n)+e.length;if(k<(d.get(e.from)??Infinity)){d.set(e.from,k);todo.push(e.from);}}}return d;};
function trip(goals){frames=[];if(env.test.read().state!=='intro')env.test.reset();env.test.start();for(const goal of goals){const d=distances(goal);let i=0;for(;i<60000;i++){const s=env.test.read();if(s.state==='finished'||s.state==='decision'&&s.currentNode===goal)break;
   if(s.state==='decision')env.test.choose(env.test.choices().reduce((a,c)=>!a||(d.get(c.to)??1e9)+c.length<(d.get(a.to)??1e9)+a.length?c:a,null).id);frame();}assert.ok(i<60000,'arrives at '+goal);}return frames;}
const places=['rema-parkering','bunnpris-parkering','ishall-parkering','kiwi-parkering','ludvig-parkering',data.lakeside],trips=[['the kindergarten',trip([data.goal])],...places.map(p=>[p===data.lakeside?'Lianvannet':p.replace('-parkering',''),trip([p,data.goal])])];
// The game tells the child when it happens: a line on the screen and a sound.
{assert.equal(typeof env.hat.onBlow,'function');element('toast').textContent='';env.hat.onBlow();assert.match(element('toast').textContent,/nisselua/);assert.equal(typeof env.hat.onLand,'function');env.hat.onLand();}

// 3. On each of them 300 drives with other luck.
const length=f=>{let m=0;for(let i=1;i<f.length;i++)m+=Math.min(5,Math.hypot(f[i][0]-f[i-1][0],f[i][2]-f[i-1][2]));return m;};
for(const [name,f] of trips){const at=[],where=new Map();let kept=0;for(let s=1;s<=300;s++){const l=createHatLuck(dice(s*31+7));let hit=null,n=0;for(let i=1;i<f.length;i++){const m=Math.hypot(f[i][0]-f[i-1][0],f[i][2]-f[i-1][2]);if(m>5)l.skip();else if(l.step(m,f[i][3],Math.abs(f[i][4]))){n++;hit=[l.driven,f[i]];}}
   assert.ok(n<=1);if(!hit){kept++;continue;}assert.ok(hit[0]>READY,name+': '+hit[0]);at.push(hit[0]);const k=Math.round(hit[1][0]/25)+','+Math.round(hit[1][2]/25);where.set(k,(where.get(k)||0)+1);}
  at.sort((a,b)=>a-b);const len=length(f),most=Math.max(...where.values())/300;
  assert.ok(kept<=300*.02||len<1200,`${name}: the hat goes on nearly every trip (${kept} of 300 kept it)`);assert.ok(where.size>=4,`${name}: ${where.size} places`);assert.ok(most<.6,`${name}: no place takes most of them (${most})`);assert.ok(at.filter(m=>m<READY+2).length<=6,name+': not at 500 metres on the dot');
  console.log(`${name}: ${(len/1000).toFixed(1)} km, off after ${at[0].toFixed(0)} to ${at.at(-1).toFixed(0)} m (half of them by ${at[at.length>>1].toFixed(0)} m), ${where.size} places, the most common ${(most*100).toFixed(0)} %, kept to the end ${kept}`);}

// 4. The hat itself: on the roof, loose, in the air, in the snow. On the real roads, with the real ground and the outlines of the houses.
const cells=new Map();for(const b of data.buildings){const xs=b.p.map(v=>v[0]),zs=b.p.map(v=>v[1]),q={p:b.p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};for(let i=Math.floor(q.x0/40);i<=Math.floor(q.x1/40);i++)for(let j=Math.floor(q.z0/40);j<=Math.floor(q.z1/40);j++){const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q);}}
const house=(x,z)=>(cells.get(Math.floor(x/40)+','+Math.floor(z/40))||[]).some(q=>x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1);
const ground=(x,z)=>{const l=lakeAt(x,z);return Math.max(surface.heightAt(x,z)??surface.groundTop(x,z),l?waterY(l):-1e9);},free=(x,z)=>surface.heightAt(x,z)===null&&!house(x,z)&&!lakeAt(x,z);
function garage(seed,opts={}){const scene=new T.Scene(),car=new T.Group(),roof=new T.Group(),truck=new T.Group();scene.add(car);car.add(roof,truck);let puffs=0;const calls={blow:0,land:0};
 const hat=createCarHat({T,scene,ground,look:()=>free,house,rnd:dice(seed),puff:()=>puffs++,seatOf:m=>m==='car'?{parent:roof,at:[0,1.45,0],size:.5}:m==='firetruck'?{parent:truck,at:[0,2.5,2.7],size:.56}:null,...opts});hat.onBlow=()=>calls.blow++;hat.onLand=()=>calls.land++;
 const step=([x,y,z,yaw,v],dt=.045,model='car')=>{car.position.set(x,y,z);car.rotation.y=yaw;hat.update(dt,{pos:car.position,yaw,speed:v,model,time:step.t=(step.t||0)+dt});};return {hat,scene,car,roof,truck,step,calls,get puffs(){return puffs;}};}
setSantaSeason(true);
let flights=0,road=0,longest=0,rests=[];
for(const [name,f] of trips)for(let s=1;s<=6;s++){const g=garage(s*101+name.length),h=g.hat;assert.ok(h.on&&h.phase==='on'&&h.holder.parent===g.roof,'on the roof from the start');let left=null,top=0,i=0,last=null;
  for(;i<f.length&&h.phase!=='lying';i++){const was=h.phase;g.step(f[i]);if(h.phase==='on')assert.ok(h.holder.parent===g.roof&&Math.hypot(h.holder.position.x,h.holder.position.z)<.05&&Math.abs(h.holder.position.y-1.45)<.01);
   if(was!=='flying'&&h.phase==='flying'){left=[i,h.at,Math.abs(f[i][4])];assert.ok(h.luck.driven>READY);assert.ok(h.holder.parent===g.scene,'it lets go of the car');assert.ok(Math.hypot(left[1][0]-f[i][0],left[1][2]-f[i][2])<1.2,'it starts where the car is');}
   if(h.phase==='flying'){top=Math.max(top,h.at[1]-left[1][1]);if(last)assert.ok(Math.hypot(h.at[0]-last[0],h.at[1]-last[1],h.at[2]-last[2])<.8+left[2]*.09,'no jumps in the air');last=h.at;}}
  if(h.phase==='on'){continue;} // a trip where it stayed on
  assert.equal(h.phase,'lying',name);flights++;const at=h.at,secs=(i-left[0])*.045;longest=Math.max(longest,secs);assert.ok(secs>1&&secs<9,`a flight of ${secs.toFixed(1)} s`);assert.ok(top>1&&top<3.5,`it rises ${top.toFixed(1)} m`);assert.ok(Math.abs(at[1]-ground(at[0],at[2]))<.3,'it lies on the ground');assert.ok(!house(at[0],at[2]),'not in a house');
  if(!free(at[0],at[2]))road++;rests.push(at);assert.ok(new T.Vector3(0,1,0).applyQuaternion(h.holder.quaternion).y>.85,'it lies the right way up');assert.deepEqual([g.calls.blow,g.calls.land],[1,1]);assert.ok(g.puffs>=6,'snow flies where it lands');
  // Never back: not further on, not after the trip starts again (the car is moved home and drives on), not on another car.
  for(let k=0;k<f.length;k+=3)g.step(f[k]);for(let k=0;k<200;k++)g.step(f[k],.045,'firetruck');h.skip();for(let k=0;k<200;k++)g.step(f[k]);assert.equal(h.phase,'lying');assert.deepEqual(h.at.map(v=>+v.toFixed(3)),at.map(v=>+v.toFixed(3)),'it stays where it fell');assert.equal(g.calls.blow,1,'once');}
assert.ok(flights>=trips.length*5,flights+' flights');assert.equal(road,0,`${road} of ${flights} ended on a road`);
// From everywhere on the seven trips: thrown at every 25 metres, to either side, it lands where it can lie or it is not thrown at all; where it is not, there is such a place soon after.
{let thrown=0,kept=0,run=0,most=0;for(const [name,f] of trips){let m=0,next=READY;run=0;for(let i=1;i<f.length;i++){const d=Math.hypot(f[i][0]-f[i-1][0],f[i][2]-f[i-1][2]);if(d>5)continue;m+=d;if(m<next)continue;next=m+25;const [x,y,z,yaw,v]=f[i],fw=[-Math.sin(yaw),-Math.cos(yaw)];
   const a=aimHat({p:[x,y+1.6,z],f:fw,r:[-fw[1],fw[0]],side:thrown%2?1:-1,speed:Math.max(3,Math.abs(v)),up:4.9,ground,free,house,rnd:dice(i)});if(!a){kept++;most=Math.max(most,++run);continue;}run=0;thrown++;assert.ok(free(a.at[0],a.at[2]),name+': on a road or in a house');assert.ok(Math.hypot(a.at[0]-x,a.at[2]-z)<16+2*Math.abs(v),'no further than the speed takes it');}}
 assert.ok(thrown>600&&kept<thrown*.05,`${kept} kept, ${thrown} thrown`);console.log(`Landing: thrown from ${thrown} places on the seven trips, always beside the road and outside the houses; from ${kept} it would wait, ${most*25} m at most: OK`);
 // Where there is nowhere to lie it stays on the roof, and goes as soon as there is.
 let open=false,asked=0;const g=garage(3,{look:()=>{asked++;return ()=>open;}}),f2=trips[0][1];let i=0;for(;i<f2.length&&asked<4;i++)g.step(f2[i]);assert.equal(asked,4,'it asks again and again');assert.equal(g.calls.blow,0);assert.ok(g.hat.phase!=='flying'&&g.hat.holder.parent===g.roof,'it waits on the roof');open=true;const from=g.hat.luck.driven;for(;i<f2.length&&!g.calls.blow;i++)g.step(f2[i]);assert.ok(g.hat.luck.driven-from<40,`and goes within 40 metres (${(g.hat.luck.driven-from).toFixed(0)})`);for(;i<f2.length&&g.hat.phase!=='lying';i++)g.step(f2[i]);assert.equal(g.hat.phase,'lying');assert.equal(g.calls.blow,1);
 // What stands there is seen from what is drawn: a fence, a post, a bank of snow, a tree and a path take a place, the lawn between them is free.
 const tri=(...v)=>v,wall=[...tri(2,0,-3,2,1,-3,2,1,3),...tri(2,0,-3,2,1,3,2,0,3)],lawn=[...tri(-9,0,-9,-9,0,9,9,0,9),...tri(-9,0,-9,9,0,9,9,0,-9)],heap=[...tri(-4,.4,-1,-4,.4,1,-3,.4,1),...tri(-4,.4,-1,-3,.4,1,-3,.4,-1)],path=[...tri(-1,.05,4,-1,.05,6,1,.05,6),...tri(-1,.05,4,1,.05,6,1,.05,4)],tree=new Array(16).fill(0);tree[12]=0;tree[14]=-4;
 const taken=standsRound([{p:Float32Array.from([...wall,...lawn,...heap])},{p:Float32Array.from(path),bare:Uint8Array.of(70,70)},{m:Float32Array.from(tree),n:1}],0,0,26,()=>0);
 for(const [x,z,is] of [[0,0,false],[2.3,0,true],[1.2,0,false],[-3.5,0,true],[0,5,true],[0,3.3,false],[.3,-4,true],[0,-2.8,false]])assert.equal(taken(x,z),is,`(${x}, ${z})`);}
{const f=trips[0][1],g=garage(9);const h=g.hat;
 // Being moved is not driving; the rides that are no cars carry no hat, and their metres do not count.
 for(let i=0;i<400;i++)g.step([f[0][0]+(i%2)*300,f[0][1],f[0][2],0,9]);assert.ok(h.luck.driven<1,'moved about: '+h.luck.driven);for(let i=0;i<3000;i++)g.step(f[i],.045,'cat');assert.ok(!h.holder.visible&&h.luck.driven<1);g.step(f[3000],.045,'firetruck');assert.ok(h.holder.visible&&h.holder.parent===g.truck,'and on the fire engine it has a place of its own');
 // Outside December there is none, and a new start of the game puts it back on.
 setSantaSeason(false);g.step(f[10]);assert.ok(!h.on);const n=garage(9);assert.ok(!n.hat.on,'no hat from January to November');for(const q of f)n.step(q);assert.equal(n.hat.luck.driven,0);assert.equal(n.calls.blow,0);setSantaSeason(true);n.step(f[0]);assert.ok(n.hat.on,'1 December');assert.ok(garage(1).hat.on,'on again after a new start');
 let meshes=0;n.hat.holder.traverse(o=>{if(o.isMesh)meshes++;});assert.equal(meshes,3,'three draw calls');
 // Less motion for those who have asked for it: it still goes, more quietly.
 const q=garage(4,{still:true});for(const p of f)q.step(p);assert.equal(q.hat.phase,'lying');}
setSantaSeason(null);
console.log(`Flights: ${flights} on ${trips.length} trips, at most ${longest.toFixed(1)} s, ${flights-road} came to rest off the road, none in a house, none came back: OK`);
console.log('verify-car-hat: all checks passed');
