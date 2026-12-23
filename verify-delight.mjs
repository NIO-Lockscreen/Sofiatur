import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {mergeMeshes,mergeRide,flatNormals} from './dist/merge.js';
import {createCat,CAT_TABBY} from './dist/cat-model.js';
import {createDog,createRideDuck,createUnicorn,createTRex,createPig} from './dist/rides.js';
import {createRocket,createFireTruck,createBalloon} from './dist/machines.js';
import {createSpider} from './dist/spider.js';
import {createET5} from './dist/car-model.js';
import {createRider} from './dist/riding.js';
import {saddleUp,BLANKETS} from './dist/ride-kit.js';
import {createRoadStars,starStations,STAR_ROW,STAR_GAP,STAR_ENDS} from './dist/road-stars.js';
import {createBodyMotion} from './dist/body-motion.js';
import {createCameraControls,SETTLE_AFTER} from './dist/camera-controls.js';
import {createPuffs} from './dist/puffs.js';
import {createMeadow} from './dist/meadow.js';
import {createGulls,GULLS} from './dist/gulls.js';
import {createWelcomeKids} from './dist/welcome-kids.js';
import {createDuck} from './dist/duck.js';
import {roundaboutChoices} from './dist/roundabouts.js';
import {createDrivingLines} from './dist/driving-line.js';
import {createFreeDrive} from './dist/free-drive.js';
import {createMusic} from './dist/music.js';

// The improvement pass of 22 December 2026: what makes the game livelier (stars on the road, the body on its springs, dust, grass, gulls, waving children, Sofia on her ride, the furry
// cat) and what keeps it fast (joined meshes, rides built when needed, files fetched early). What it looks like is checked in a browser; here are the rules.
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,p)=>/Gradient$/.test(p)?()=>({addColorStop(){}}):p==='measureText'?()=>({width:10}):()=>{}}),width:0,height:0})};
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m} (${a} and ${b})`),count=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n++;});return n;};
let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};

// 1. The quick flat normals are three.js' own, to the byte.
{const p=new Float32Array(9*4000);for(let i=0;i<p.length;i++)p[i]=(rnd()-.5)*(i%7?30:900);p.fill(3,900,909); // one triangle with no area
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeVertexNormals();const want=Int8Array.from(g.attributes.normal.array,v=>Math.round(v*127)),got=flatNormals(p);
 assert.deepEqual(got,want);console.log('Flat normals: 4000 triangles as three.js computes them: OK');}

// 2. Joining meshes: the same corners with the same normals; mirrored parts stay the right way out; what has a picture or colours of its own is left alone.
{const paint=new T.MeshStandardMaterial(),glass=new T.MeshStandardMaterial(),pic=new T.MeshBasicMaterial({map:new T.Texture()}),root=new T.Group(),add=(g,m,x,sx=1)=>{const o=new T.Mesh(g,m);o.position.set(x,x*.5,1);o.rotation.set(.3,x,.1);o.scale.set(sx,1.5,.7);root.add(o);return o;};
 const box=new T.BoxGeometry(1,2,3),ball=new T.SphereGeometry(1,8,6);add(box,paint,1);add(box,paint,-1,-1);add(ball,paint,2,-.6);add(ball,glass,3);const flat=add(new T.PlaneGeometry(1,1),pic,4),live=add(ball,paint,5);live.userData.live=true;
 const faces=o=>{const out=[],v=[0,1,2].map(()=>new T.Vector3());o.updateMatrixWorld(true);o.traverse(m=>{if(!m.isMesh)return;const P=m.geometry.attributes.position,I=m.geometry.index,f=m.matrixWorld.determinant()<0;for(let i=0;i<(I?I.count:P.count);i+=3){v.forEach((q,k)=>q.fromBufferAttribute(P,I?I.getX(i+(f&&k?3-k:k)):i+k).applyMatrix4(m.matrixWorld));const n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));out.push([v[0].x+v[1].x+v[2].x,v[0].y+v[1].y+v[2].y,v[0].z+v[1].z+v[2].z,n.x,n.y,n.z].map(q=>Math.round(q*500)/500+0).join());}});return out.sort();};
 const before=faces(root);mergeMeshes(T,root,root.children.slice());assert.equal(root.children.length,4,'three painted ones are one; the glass, the picture and the live one are left');assert.ok(root.children.includes(flat)&&root.children.includes(live));
 const after=faces(root);assert.equal(after.length,before.length);assert.ok(after.filter((f,i)=>f!==before[i]).length<before.length*.01,'every triangle where it was, facing the same way');console.log('Joined meshes: the same triangles, facing out, in fewer draw calls: OK');}

// 3. Every ride, joined as the game joins it, moves exactly like the one that is not, over a long ride with stops and horns.
{const make={cat:createCat,dog:createDog,duck:createRideDuck,rocket:createRocket,unicorn:createUnicorn,firetruck:createFireTruck,balloon:createBalloon,trex:createTRex,pig:createPig,spider:createSpider},said=[];
 // where all the corners of each material are: their middle and their spread
 const where=o=>{const by=new Map(),v=new T.Vector3();o.updateMatrixWorld(true);(function walk(m){if(!m.visible)return;if(m.isMesh){const k=(m.material.color?.getHexString()||'')+m.material.type+(m.material.opacity??1).toFixed(2),P=m.geometry.attributes.position;if(!by.has(k))by.set(k,[0,0,0,0,0]);const s=by.get(k);for(let i=0;i<P.count;i+=1){v.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld);s[0]++;s[1]+=v.x;s[2]+=v.y;s[3]+=v.z;s[4]+=v.lengthSq();}}m.children.forEach(walk);})(o);return by;};
 for(const [name,fn] of Object.entries(make)){const a=fn(T),b=fn(T),{before,now}=mergeRide(T,b);let t=0;assert.ok(now<=before,name);said.push(`${name} ${before}→${now}`);
  mergeRide(T,new Proxy(a,{get:(o,k)=>k==='group'?new T.Group():o[k]})); // joining runs the ride through all it can do: the other one is taken through the same, with nothing to join
  for(let i=0;i<90;i++){if(i===40||i===70){a.honk?.();b.honk?.();}t+=.045;for(const r of [a,b])r.update(.045,i<15?0:i<60?i*.4:0,t);if(i%6)continue;
   const A=where(a.group),B=where(b.group);assert.equal(B.size,A.size,name);for(const [k,s] of B){const r=A.get(k);assert.equal(s[0],r[0],`${name}: as many corners in ${k}`);for(let q=1;q<5;q++)near(s[q]/s[0],r[q]/r[0],.004,`${name} at ${t.toFixed(2)} s, ${k}`);}}}
 console.log('Rides with their still parts joined move like the ones that are not: '+said.join(', ')+': OK');}

// 4. The cat: brown as a tabby to begin with, furry (locks in every moving part), stripes in shades of any other paint, fewer locks for a small one, and cheap to draw.
{const cat=createCat(T),coats=[];cat.group.traverse(o=>{if(o.geometry?.attributes.tone)coats.push(o);});const mat=coats[0].material,tris=c=>{let n=0;c.group.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n;};
 assert.ok(coats.every(o=>o.material===mat)&&coats.length>=12,'one coat for the body, the head, the ears, the legs and the tail');assert.equal('#'+mat.color.getHexString(),CAT_TABBY);const u={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>#include <normal_fragment_begin>'};mat.onBeforeCompile(u);
 const lum=c=>c.r*.3+c.g*.6+c.b*.1,{uGold,uDark}=u.uniforms;assert.ok(lum(uDark.value)<lum(mat.color)*.4&&lum(uGold.value)>lum(mat.color)*1.4&&uGold.value.r>uGold.value.b*1.6,'dark stripes, a golden ruff');
 for(const hex of ['#c62828','#1f63c6','#eef0ef']){cat.update(.02,0,1,new T.Color(hex));assert.equal('#'+mat.color.getHexString(),hex);assert.ok(lum(uDark.value)<lum(mat.color)*.5,hex+': darker stripes');}
 cat.update(.02,0,1,new T.Color('#14171c'));assert.ok(lum(uDark.value)>lum(mat.color)*1.5,'on black the stripes are lighter, or they would not show');cat.update(.02,0,1,new T.Color(CAT_TABBY));assert.ok(uGold.value.r>uGold.value.b*1.6,'and brown again');
 assert.ok(tris(cat)<45000,'triangles: '+tris(cat));assert.ok(tris(createCat(T,{locks:.45}))<tris(cat)*.62,'a small cat has far fewer');assert.ok(mergeRide(T,cat).now<=45,'draw calls: '+count(cat.group));
 for(const o of coats)for(const k of ['position','normal','tone'])assert.ok(o.geometry.attributes[k].array.every(Number.isFinite),'no broken numbers in the fur');
 console.log(`Cat: brown tabby, takes any paint, ${coats.length} furry parts, ${tris(cat)} triangles (${tris(createCat(T,{locks:.45}))} small), ${count(cat.group)} meshes: OK`);}

// 5. Sofia on her ride: at the wheel without the hat, or in the saddle; the same size on every ride; her arms go up when she is happy.
{const rider=createRider(T),car=createET5(T),size=()=>{rider.girl.group.updateWorldMatrix(true,false);return rider.girl.group.getWorldScale(new T.Vector3()).x;};rider.sit('car',car.seat);assert.equal(rider.girl.group.parent,car.seat);assert.equal(rider.girl.hat.group.visible,false,'no room for a hat under the roof');near(size(),1.1,.01,'in the car');
 for(const [name,fn] of [['cat',createCat],['dog',createDog],['duck',createRideDuck],['pig',createPig],['unicorn',createUnicorn],['trex',createTRex]]){assert.ok(BLANKETS[name]);const r=fn(T);r.update(0,0,0);const seat=saddleUp(T,r.group,name);assert.ok(seat,name+' has a saddle');rider.sit(name,seat);near(size(),1.6,.02,name);assert.equal(rider.girl.hat.group.visible,true);
  const y=seat.getWorldPosition(new T.Vector3()).y;assert.ok(y>1.2&&y<3.4,`${name}: the saddle is on its back (${y.toFixed(2)} m)`);}
 for(let i=0;i<40;i++)rider.update(.045,10,i*.045,0,0);const low=Math.abs(rider.girl.arms[0].rotation.z);for(let i=0;i<40;i++)rider.update(.045,10,2+i*.045,0,1);assert.ok(Math.abs(rider.girl.arms[0].rotation.z)>low+1.5,'hooray!');rider.sit('balloon',null);assert.equal(rider.girl.group.parent,null);
 console.log('Sofia rides along: at the wheel or in the saddle, one size, cheering: OK');}

// 6. Stars on the road: rows of three clear of the junctions, one set for a road whichever way it is driven, swept up once, back for the next trip.
{for(const L of [10,30,60,120,400,1500]){const s=starStations(L);assert.ok(s.every(d=>d>=Math.min(13,STAR_ENDS)&&d<=L-13),L+' m: clear of both ends');if(L>=STAR_ENDS*2+(STAR_ROW-1)*STAR_GAP)assert.equal(s.length%STAR_ROW,0);if(L<26)assert.equal(s.length,0);else assert.ok(s.length);}
 const scene=new T.Scene(),taken=[],road=[[0,0],[300,0]],stars=createRoadStars({T,scene,line:p=>p.map(([x,z])=>[x,z,50]),onTake:o=>taken.push(o)}),box=[0,0,300,0];stars.lay([{path:['a','b'],box},{path:['b','a'],box}].map((r,i)=>({...r,path:i?road.slice().reverse():road})));
 const pos=new T.Vector3(-20,50.08,0);stars.update(.045,pos,0);const n=stars.all.length;assert.equal(n,starStations(300).length,'one set for both ways');assert.equal(stars.mesh.count>0,true);let last=-1;for(let x=-20;x<320;x+=.6){pos.x=x;stars.update(.045,pos,x/13);if(taken.length!==last)last=taken.length;}
 assert.equal(taken.length,n,'driving past sweeps up every one');assert.equal(new Set(taken).size,n,'each once');for(let x=320;x>-20;x-=.6){pos.x=x;stars.update(.045,pos,60-x/13);}assert.equal(taken.length,n,'and they are gone on the way back');stars.refill();for(let x=-20;x<320;x+=.6){pos.x=x;stars.update(.045,pos,90+x/13);}assert.equal(taken.length,2*n,'back for the next trip');
 stars.refill();pos.set(150,70,0);for(let i=0;i<9;i++)stars.update(.045,pos,120);assert.equal(taken.length,2*n,'not from a bridge high over the road');console.log('Stars on the road: '+n+' on 300 m, clear of junctions, swept up once, back for the next trip: OK');}

// 7. The body on its springs: the nose lifts setting off and dips braking, it leans out of a turn, bounces once on landing, always settles; the same at any frame rate.
{const run=fps=>{const m=createBodyMotion(),dt=1/fps,r={};let v=0,yaw=0,o;const step=(s,acc,turn=0,hop=false)=>{let hi=-9,lo=9,roll=0,brake=0,dust=0,sink=0;for(let i=0;i<Math.round(s*fps);i++){v=Math.max(0,v+acc*dt);yaw+=turn*dt;o=m.update(dt,v,yaw,hop);hi=Math.max(hi,o.pitch);lo=Math.min(lo,o.pitch);roll=Math.abs(o.roll)>Math.abs(roll)?o.roll:roll;brake=Math.max(brake,o.brake);dust+=o.dust;sink=Math.min(sink,o.heave);}return {hi,lo,roll,brake,dust,sink};};
   step(.5,0);r.go=step(1.5,8);r.cruise=step(3,0);r.left=step(2,0,.6);step(3,0);r.right=step(2,0,-.6);step(2,0);r.stop=step(1,-12);r.rest=step(4,0);step(.5,0,0,true);r.land=step(.6,0);r.end=step(4,0);r.last={...o};return r;};
 const a=run(60),b=run(24);assert.ok(a.go.hi>.015&&a.stop.lo<-.02,'the nose lifts and dips');assert.ok(a.go.dust>3&&a.cruise.dust===0,'dust when it sets off, none on the way');assert.ok(a.cruise.brake<.1&&a.stop.brake>.9,'the light at the back');
 assert.ok(a.left.roll*a.right.roll<0&&Math.abs(a.left.roll)>.03,'leans one way in a left turn and the other in a right turn');assert.ok(a.land.sink<-.03&&a.land.sink>=-.13&&a.land.dust>=8,'dips where it lands, in a ring of dust');for(const k of ['pitch','roll','heave'])near(a.last[k],0,.002,'settles: '+k);
 for(const [p,q] of [[a.go.hi,b.go.hi],[a.left.roll,b.left.roll],[a.stop.lo,b.stop.lo]])near(p,q,.02,'the same at 24 and 60 frames a second');console.log('The body on its springs: OK');}
// The brake lights (23 December 2026): dark on the way, bright at once when the car brakes, and they hold a moment so that they do not flicker; glare at the lamps and a red shine on the road only while they are on.
{const m=createBodyMotion();let o;for(let i=0;i<120;i++)o=m.update(1/60,14,0,false);assert.ok(o.brake<.02,'dark while cruising');let v=14;for(let i=0;i<9;i++)o=m.update(1/60,v-=.15,0,false);assert.ok(o.brake>.8,'bright within 0.15 s ('+o.brake.toFixed(2)+')');
 for(let i=0;i<9;i++)o=m.update(1/60,v,0,false);assert.ok(o.brake>.8,'held for a moment');for(let i=0;i<60;i++)o=m.update(1/60,v,0,false);assert.ok(o.brake<.05,'then dark again');
 const car=createET5(T),stop=car.stop;const drawn=()=>stop.visible;car.brakeLight(0);assert.ok(!drawn(),'no glare while driving');car.brakeLight(1);assert.ok(drawn()&&stop.children.length===2&&stop.children.every(c=>c.material.opacity>.3&&c.material.blending===T.AdditiveBlending&&!c.material.depthWrite),'glare and shine while braking');
 car.brakeLight(1,0);assert.ok(stop.children[0].material.opacity>.3&&stop.children[1].material.opacity===0,'no shine on the road from a car in the air');console.log('Brake lights: at once, held, dark on the way: OK');}

// 8. The camera swings back behind the car a while after a swipe, never while the finger is down.
{const on={},canvas={addEventListener:(t,f)=>on[t]=f,setPointerCapture(){},releasePointerCapture(){}},c=createCameraControls(canvas),e=(x,y=100)=>({pointerId:1,clientX:x,clientY:y,isPrimary:true,button:0,preventDefault(){}});on.pointerdown(e(100));on.pointermove(e(300));const y0=c.yaw;assert.ok(Math.abs(y0)>.2);
 for(let i=0;i<200;i++)c.settle(.045);assert.equal(c.yaw,y0,'held: it stays');(on.pointerup||on.lostpointercapture)(e(300));for(let t=0;t<SETTLE_AFTER-.1;t+=.045)c.settle(.045);assert.equal(c.yaw,y0,'and for a while after');for(let i=0;i<150;i++)c.settle(.045);assert.equal(c.yaw,0,'then back behind the car');console.log('The camera settles behind the car after a swipe: OK');}

// 9. Dust, sparkles and water are a fixed number of squares; grass never grows on a road and only on green ground; gulls keep over the hills; the children wait, wave and jump.
{const scene=new T.Scene(),puffs=createPuffs({T,scene});for(let i=0;i<500;i++){puffs.dust(i,0,0);puffs.glitter(0,0,0);puffs.water(0,0,0,1,1,1);puffs.update(.02);}assert.ok(puffs.mesh.count<=96&&puffs.pool.length===96);for(let i=0;i<120;i++)puffs.update(.045);assert.equal(puffs.mesh.count,0,'and they are gone after a while');assert.equal(puffs.mesh.visible,false);
 const m=createMeadow({T,scene,free:x=>Math.abs(x)>6,ground:()=>20,colour:(x,z,c)=>{c[0]=z>0?.2:.4;c[1]=.4;c[2]=.1;return c;}});m.update(new T.Vector3(0,20,0),1);assert.ok(m.tufts.count>150&&m.flowers.count>5,'tufts and flowers');for(const o of [m.tufts,m.flowers])for(let i=0;i<o.count;i++){const A=o.instanceMatrix.array;assert.ok(Math.abs(A[i*16+12])>6,'off the road');assert.ok(A[i*16+14]>0,'only on green ground');near(A[i*16+13],20,.05,'on the ground');}
 const g=createGulls({T,scene}),hill=x=>x>50?90:10;for(let i=0;i<300;i++)g.update(.045,new T.Vector3(0,12,0),1,0,i*.045,hill);assert.equal(g.mesh.count,GULLS);for(let i=0;i<GULLS;i++)assert.ok(g.mesh.instanceMatrix.array[i*16+13]>95,'over the hill');
 const kids=createWelcomeKids({T,scene,at:[0,0],dir:[0,1],ground:()=>5});kids.update(.045,new T.Vector3(0,5,-400),0,false);assert.equal(kids.kids,null,'nothing built far away');const at=new T.Vector3(0,5,-30);let top=5;for(let i=0;i<60;i++)kids.update(.045,at,i*.045,false);assert.equal(kids.kids.length,3);assert.ok(kids.kids.every(k=>Math.abs(k.model.group.position.y-5)<.01),'standing');
 for(let i=0;i<60;i++){kids.update(.045,at,3+i*.045,true);top=Math.max(top,...kids.kids.map(k=>k.model.group.position.y));}assert.ok(top>5.3,'jumping when she arrives');kids.update(.045,new T.Vector3(0,5,-400),9,false);assert.ok(kids.kids.every(k=>!k.model.group.visible));console.log('Dust, grass and flowers, gulls, the waving children: OK');}

// 10. The big duck: a leap takes it up and brings it back to where it sat, once.
{const duck=createDuck(T),y0=duck.height;let top=0,landed=0;assert.equal(duck.leap(()=>landed++),true);assert.equal(duck.leap(),false,'not again while it flies');for(let i=0;i<150&&!landed;i++){duck.update(.045,i*.045);top=Math.max(top,duck.height);}assert.equal(landed,1,'it lands');for(let i=0;i<60;i++)duck.update(.045,9+i*.045);assert.equal(landed,1);assert.ok(top>y0+1.5,'up in the air: '+top.toFixed(1));near(duck.height,y0,.3,'and down again');console.log('The big duck flies up and lands: OK');}

// 11. In the game: the arrows show the places she knows, one waves when nobody has chosen for a while, a tap on the car hops or honks, buttons that come up under a finger wait.
{const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),code=fs.readFileSync('dist/game.js','utf8').replace(/^import .*?;\n/gm,'');
 const launch=async(save={})=>{const store=new Map([['sofiatur.fremgang',JSON.stringify(save)]]),els=new Map(),timers=[],did={hop:0,honk:0,sparkle:0,duck:0,ready:[],colour:null};let calls=[],now=0,hit=null;const paint=new Proxy({},{get:()=>()=>{}});
  const make=()=>{const cls=new Set(),kids=[];return {style:{},children:kids,attrs:{},hidden:false,textContent:'',value:'',classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,on)=>on?cls.add(c):cls.delete(c),contains:c=>cls.has(c)},setAttribute(k,v){this.attrs[k]=v;},append(...v){kids.push(...v);},replaceChildren(){kids.length=0;},addEventListener(t,f){(this.on??={})[t]=f;},close(){},getContext:()=>paint,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})};},$=id=>{if(!els.has(id))els.set(id,make());return els.get(id);};
  const speech={cancel(){},speak(){},getVoices:()=>[]},env={T,roundaboutChoices,createDrivingLines,createFreeDrive,createMusic,console,performance:{now:()=>now},document:{getElementById:$,createElement:make,body:$('body'),addEventListener(){}},window:{addEventListener(){},speechSynthesis:speech},speechSynthesis:speech,SpeechSynthesisUtterance:class{},setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimeout(){},requestAnimationFrame:f=>calls.push(f),fetch:async()=>({ok:true,json:async()=>data}),localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
   createWorld:()=>({height:()=>160,update(){},resetCamera(){},setTurnArrow(){},cameraYaw:()=>0,hop:()=>did.hop++,honk:()=>did.honk++,sparkle:()=>did.sparkle++,duckTrick:()=>did.duck++,pick:()=>hit,setCarColour:c=>did.colour=c,prepareRide:m=>did.ready.push(m)})};
  const ctx=vm.createContext(env),init=vm.runInContext(`(async()=>{${code}\n globalThis.t={start,state:()=>state,badge:to=>placeBadge({to}),starTaken,stars:()=>starCount,colour:()=>carColour,snap:snapshot,apply:applySaved,items:()=>worldLayout?.items||[],best:()=>best?.id,finish};})()`,ctx);
  const tick=n=>{for(let i=0;i<n;i++){const q=calls.splice(0);q.forEach(f=>f(now+=45));}};for(let i=0;i<12;i++){await Promise.resolve();tick(1);}await init;
  return {$,t:env.t,tick,did,timers,data,store,tap(what){hit=what;const c=$('world').on;c.pointerdown({clientX:9,clientY:9});c.pointerup({clientX:9,clientY:9});}};};
 let g=await launch({arrivals:1});const {t,data:d}=g;assert.equal(t.badge(d.goal),'⭐');assert.equal(t.badge(d.start),'🏠');assert.equal(t.badge('kiwi-parkering'),'🛒');assert.equal(t.badge('ludvig-parkering'),'','a secret is not given away');
 g.tap('car');assert.deepEqual([g.did.hop,g.did.honk,g.did.sparkle],[1,0,1],'before she has the horn the car hops');g.tap('car');assert.equal(g.did.hop,1,'not twice at once');g.tick(20);g.tap('duck');assert.equal(g.did.duck,1);g.tick(20);g.tap(null);assert.equal(g.did.sparkle,1);
 t.start();assert.deepEqual(g.did.ready,['cat'],'the cat of the second trip is built on the way');for(let i=0;i<400&&t.state()!=='decision';i++)g.tick(1);assert.equal(t.state(),'decision');const waves=()=>Array.from(t.items()).filter(i=>i.b.classList.contains('nudge')).map(i=>i.id);g.tick(100);assert.deepEqual(waves(),[],'no hurry');g.tick(180);assert.deepEqual(waves(),[t.best()],'then the arrow towards the kindergarten waves');
 for(let i=0;i<3;i++)t.starTaken();assert.equal(g.$('starCount').textContent,'3');assert.equal(g.$('stars').hidden,false);t.finish();assert.equal(g.$('again').style.pointerEvents,'none','the finish button waits for a finger still tapping');g.timers.filter(x=>x.ms===900).forEach(x=>x.f());assert.equal(g.$('again').style.pointerEvents,'');assert.equal(g.$('finishStarCount').textContent,'3');
 g.$('again').onclick();assert.equal(t.stars(),0,'a new trip counts from nothing');assert.equal(g.$('start').style.pointerEvents,'none');
 g=await launch({arrivals:4});g.tap('car');assert.equal(g.did.honk,1,'with the horn a tap honks');
 g=await launch({arrivals:3,model:'cat',colour:'#14171c'});assert.equal(g.did.colour,CAT_TABBY,'a cat saved when black was its own colour is brown');const kept=g.t.snap();kept.colour='#14171c';g.t.apply(JSON.parse(JSON.stringify(kept)));assert.equal(g.t.colour(),'#14171c','one she has painted black since stays black');
 console.log('In the game: places on the arrows, a nudge, taps on the car and the duck, guarded buttons, the star count, the brown cat: OK');}

// 11b. Trees sway in the vertex shader, nothing does with "reduce motion"; the warm-up draws on the canvas itself (an off-screen target makes three.js build every shader twice).
{const trees=fs.readFileSync('dist/trees.js','utf8'),world=fs.readFileSync('dist/world.js','utf8');assert.match(trees,/uniform float breeze/);assert.match(trees,/out\.wind=time=>/);assert.match(world,/prefers-reduced-motion/);assert.match(world,/if\(!still\)roadside\.wind\?\.\(time\)/);assert.doesNotMatch(world,/WebGLRenderTarget/);console.log('Wind in the trees, off with reduced motion; one shader for each material at load: OK');}

// 12. The page asks for every module of the game (and the map) at once, instead of finding them one after the other. A module added or removed must be so here too.
{const seen=new Set();(function walk(f){if(seen.has(f))return;seen.add(f);for(const m of fs.readFileSync('dist/'+f,'utf8').matchAll(/^\s*(?:import|export)\s[^'"\n]*from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm))walk(path.posix.join(path.posix.dirname(f),m[1]||m[2]));})('game.js');
 const html=fs.readFileSync('dist/index.html','utf8'),asked=[...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1]);assert.deepEqual(asked.slice().sort(),[...seen].sort(),'the modulepreload links in index.html are the modules the game uses');
 // The map once, not twice: Safari does not hand a preload link over to fetch() (seen in WebKit 26.6, 22 December 2026), so the page starts the request itself and the game waits for that one.
 assert.doesNotMatch(html,/<link rel="preload" href="map.json"/);assert.match(html,/<script>globalThis\.mapRequest=fetch\('map\.json'\)/);assert.ok(html.indexOf('mapRequest=')<html.indexOf('modulepreload'),'asked for first');assert.match(fs.readFileSync('dist/game.js','utf8'),/globalThis\.mapRequest\|\|fetch\('\.\/map\.json'\)/);
 assert.match(html,/maximum-scale=1, user-scalable=no/);assert.match(fs.readFileSync('dist/style.css','utf8'),/touch-action/,'no accidental zoom');console.log('The page fetches its '+asked.length+' modules and the map at once: OK');}
