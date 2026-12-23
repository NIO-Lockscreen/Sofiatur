import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {setSantaSeason,santaSeason} from './dist/santa-hat.js';
import {createLook,SKY,WINTER,ROAD,lin} from './dist/look.js';
import {DEEP,BARE,PLOUGHED,TRODDEN,FLAKES,bareOf,snowCover,woven,teachSnow,teachTrees,teachNear,createSnowfall} from './dist/winter.js';
import {layBanks,createBanks,createPlough,groundTaken,FOOT,BACK,SEEN,MAKE,LEAVE} from './dist/snow-banks.js';
import {createTreeGeometries} from './dist/trees.js';
import {createPuffs} from './dist/puffs.js';
import {createLakes} from './dist/lakes.js';
import {createRoadSurface} from './dist/road-surface.js';
import {PATH_COLOURS} from './dist/street-details.js';
// Winter (dist/winter.js, dist/snow-banks.js, 23 December 2026): snow in December by the device's own calendar, on the ground, the roofs, the trees and along the roads; bare roads and markings;
// and from January to November nothing of it.
const read=f=>fs.readFileSync('dist/'+f,'utf8'),world=read('world.js');

// 1. When. The world asks the calendar of the Santa hats, when it is built and in every frame, so it changes at local midnight with the game open (that calendar: verify-santa-hats.mjs).
{const RealDate=Date;let now;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}};
 const at=(...d)=>{now=new RealDate(...d).getTime();setSantaSeason(null);return santaSeason();};
 for(let m=0;m<12;m++)for(const day of [1,15,new RealDate(2027,m+1,0).getDate()])for(const [h,mi] of [[0,0],[12,0],[23,59]])assert.equal(at(2027,m,day,h,mi),m===11,`${day}.${m+1}. ${h}:${mi}`);
 for(const [from,to] of [[[2026,10,30,23,59,40],true],[[2026,11,31,23,59,40],false]]){assert.equal(at(...from),!to);now+=31000;assert.equal(santaSeason(),to,'past midnight with the game open');}
 globalThis.Date=RealDate;setSantaSeason(null);
 assert.ok(/const on=santaSeason\(\);if\(on===winter\)return;winter=on;/.test(world),'the world is dressed only when the season changes');assert.equal(world.match(/(?<![\w.])season\(\);/g).length,2,'when it is built, and in every frame');
 console.log('When: 1 to 31 December, local time, and it changes at midnight while the game is open: OK');}

// 2. Where the snow lies. Colours: roads and what is painted on them stay bare, paths and yards are trodden, all else is white.
{for(const c of [ROAD.asphalt,ROAD.gravel,ROAD.dash,'#f1f1e8','#efeee2'])assert.ok(bareOf(c)>=PLOUGHED,'clear road and markings: '+c);
 for(const c of PATH_COLOURS)assert.equal(bareOf(c),TRODDEN);for(const c of ['#688845','#8fb35f','#b0483c','#ffffff'])assert.equal(bareOf(c),0);
 assert.ok(DEEP-PLOUGHED<=6&&BARE===DEEP&&TRODDEN>50,'at most a dusting on a road');
 // Every colour named there is still the colour of something in the game: a module that changes one must change it here too.
 const own=read('winter.js'),named=[...own.slice(own.indexOf('keep(BARE'),own.indexOf('export const bareOf')).matchAll(/#[0-9a-f]{6}/g)].map(m=>m[0]),rest=fs.readdirSync('dist').filter(f=>f.endsWith('.js')&&f!=='winter.js').map(read).join('\n');for(const c of named)assert.ok(rest.includes(c),c+' is still used');
 // Corners: normals as normalised bytes, one per corner, three corners a triangle.
 const n=(x,y,z)=>{const l=Math.hypot(x,y,z);return [x,y,z].map(v=>Math.round(v/l*127));},tri=v=>[...v,...v,...v],up=n(0,1,0),wall=n(1,0,0),roof=n(0,1,.7),steep=n(0,1,3),under=n(0,-1,0);
 const S=snowCover(Int8Array.from([up,wall,roof,steep,under,up,up,up].flatMap(tri)),Uint8Array.of(0,0,0,0,0,PLOUGHED,BARE,0),Uint8Array.of(0,0,0,0,0,1,1,1),false),lies=i=>[...S.slice(3*i,3*i+3)].map(v=>v&127),flat=i=>S[3*i]>127;
 assert.deepEqual(lies(0),[127,127,127]);assert.deepEqual(lies(1),[0,0,0],'none on a wall');assert.ok(lies(2)[0]>100,'deep on a roof');assert.equal(lies(3)[0],0,'none where it is too steep');assert.ok(flat(4)&&lies(4)[0]===127,'the underside of a flat face is told from its top by the shader');
 assert.ok(lies(5)[0]<=6,'a ploughed road');assert.equal(lies(6)[0],0,'a painted line');assert.ok(!flat(7)&&lies(7)[0]===127,'the ground is lit as one slope and is never seen from below');
 const garden=snowCover(Int8Array.from([steep,wall].flatMap(tri)));assert.ok(garden.every(v=>v===128),'a steep bank or a hedge without snow is withered');
 // The earth, and any green slope out of doors, keeps its snow on far steeper ground than a roof; a hedge's side and a wall of earth do not.
 const bank=n(0,1,2.5),green=Uint8Array.from([[80,120,60],[80,120,60],[150,140,130]].flatMap(tri)),slopes=snowCover(Int8Array.from([bank,wall,bank].flatMap(tri)),null,null,true,green);assert.ok((slopes[0]&127)>120&&slopes[0]>127,'a green bank is white, from above');assert.equal(slopes[3],128,'the side of a hedge');assert.equal(slopes[6],128,'a grey slope as a roof');
 assert.ok(snowCover(Int8Array.from(tri(bank)),null,Uint8Array.of(2))[0]>120);
 // Beside the normal, in the fourth byte: how much, below nothing on a flat face, -127 withered; nothing outside December.
 const N=Int8Array.from([up,roof,wall].flatMap(tri)),W=woven(N,Uint8Array.of(127,57,0,255,133,128,128,0,6)),bare=woven(N);assert.equal(W.length,4*9);for(let i=0;i<9;i++)for(let k=0;k<3;k++)assert.ok(W[4*i+k]===N[3*i+k]&&bare[4*i+k]===N[3*i+k]);
 assert.deepEqual([...W].filter((_,i)=>i%4===3),[127,57,0,-126,-5,-127,-127,0,6]);assert.ok([...bare].every((v,i)=>i%4!==3||v===0));
 // The shader reads the same numbers back.
 const back=w=>{const b=Math.floor(Math.max(w/127,-1)*127+.5);return [b>-126.5?Math.abs(b):0,b];};assert.deepEqual([127,57,0,-126,-5,-127].map(w=>back(w)[0]),[127,57,0,126,5,0]);
 // One byte a corner, and nothing new in the shader outside December.
 assert.ok(world.includes('if(winter)(leaves.has(m)?teachTrees:teachSnow)(shader)')&&world.includes("(winter?'+snow':'')"),'the shaders know the snow in winter only');
 for(const [teach,base] of [[teachSnow,T.ShaderLib.lambert],[teachTrees,T.ShaderLib.lambert]]){const s={vertexShader:base.vertexShader,fragmentShader:base.fragmentShader};teach(s);assert.ok(s.vertexShader.includes(teach===teachSnow?'attribute vec4 snow':'attribute float snow')&&s.vertexShader!==base.vertexShader);}
 assert.ok(/if\(supported\)a\.onUpload\(function\(\)\{this\.array=null;\}\)/.test(world)&&world.includes("addEventListener?.('webglcontextrestored',reweave)"),'the copy goes when the graphics card has it, and is made again when the card has lost it');
 const s={vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};teachTrees(s);teachNear(s);assert.ok(s.fragmentShader.includes('discard')&&s.fragmentShader.includes('vSnow'));
 console.log(`Snow: ${named.length+[...PATH_COLOURS].length} colours of roads, markings, paths and yards; walls, steep banks and undersides without: OK`);}

// 3. The banks along the roads, on the real map: beside the roads, not on them.
{const data=JSON.parse(read('map.json')),{rawHeight,lakeAt}=createLakes(data),height=(x,z)=>160+(rawHeight(x,z)-160)*1.45,surface=createRoadSurface(data.roads,height,data),segments=surface.geometry.roadSegments(),t=performance.now();
 const laid=layBanks({data,segments,top:surface.heightAt,asphalt:surface.asphaltAt,ground:surface.groundTop,lakeAt}),ms=performance.now()-t;let on=0,wet=0,high=0,low=0,n=0,sum=0;
 for(const c of laid.chunks){assert.equal(c.p.length,c.c.length);assert.equal(c.p.length%9,0);for(let i=0;i<c.p.length;i+=9){n++;assert.ok(Math.abs(c.p[i]-c.x)<90&&Math.abs(c.p[i+2]-c.z)<90,'in its own chunk');
   // It faces up, whichever side of the road it is on.
   const [ax,ay,az,bx,by,bz,cx,cy,cz]=c.p.slice(i,i+9),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);assert.ok(Math.abs(ny)>1e-6);
   for(let k=i;k<i+9;k+=3){const [x,y,z]=c.p.slice(k,k+3);if(surface.asphaltAt(x,z,y)!==null)on++;if(lakeAt(x,z))wet++;const g=surface.heightAt(x,z)??surface.groundTop(x,z),h=y-g;sum++;if(h>.6)high++;if(h<-.35)low++;}}}
 assert.equal(n,laid.triangles);assert.equal(on,0,'no corner of a bank on a carriageway');assert.equal(wet,0,'none in a lake');assert.ok(high<=sum*.002&&low<=sum*.01,`low ridges on the ground (${high} and ${low} of ${sum})`);
 assert.ok(laid.metres>40000,'along most of the roads: '+laid.metres);assert.ok(laid.triangles<260000,'triangles in the whole town: '+laid.triangles);assert.ok(FOOT>=.4&&BACK>FOOT);
 // It opens for a crossing and for a bus stop.
 const near=(x,z,r)=>laid.chunks.some(c=>{for(let i=0;i<c.p.length;i+=3)if(Math.hypot(c.p[i]-x,c.p[i+2]-z)<r)return true;return false;});for(const s of data.stops.slice(0,12))assert.ok(!near(...s.p,6),'a clear way to the stop '+s.name);
 for(const c of data.street.crossings.slice(0,20))assert.ok(!near(c.p[0],c.p[1],2.4),'a clear crossing');
 console.log(`Banks: ${(laid.metres/1000).toFixed(0)} km, ${laid.triangles} triangles in ${laid.chunks.length} chunks, none on a carriageway, made in ${ms.toFixed(0)} ms: OK`);}

// 3b. They are laid round the car while it drives: the same banks, a little at a time, and nothing where the world has a path, a yard or a road.
{const data=JSON.parse(read('map.json')),{rawHeight,lakeAt}=createLakes(data),height=(x,z)=>160+(rawHeight(x,z)-160)*1.45,surface=createRoadSurface(data.roads,height,data),segments=surface.geometry.roadSegments(),options={data,segments,top:surface.heightAt,asphalt:surface.asphaltAt,ground:surface.groundTop,lakeAt};
 const banks=createBanks(options);let clock=0,made=0,most=0,alive=0;const plough=createPlough({banks,mesh:c=>{made++;alive++;return {c,visible:true};},drop:()=>alive--,now:()=>clock+=.4});
 const path=data.edges.slice(0,1).length&&[];for(const e of data.edges){const p=e.path?.map(n=>data.nodes[n]);if(p)path.push(...p);if(path.length>400)break;}
 let [x,z]=path[0],frames=0;plough.update(x,z);const there=(d)=>banks.places.filter(q=>Math.hypot(q.x-x,q.z-z)<d).every(q=>plough.made.has(q.key));assert.ok(there(SEEN-1),'all of them round the car at once when it starts');const first=made;
 for(const [a,b] of path){let l=Math.hypot(a-x,b-z);if(l>150){x=a;z=b;plough.update(x,z);assert.ok(there(SEEN-60),'and after a jump');continue;}while(l>.4){x+=(a-x)/l*.4;z+=(b-z)/l*.4;l=Math.hypot(a-x,b-z);plough.update(x,z);frames++;if(frames%50===0)assert.ok(there(SEEN-60),'always there before it is near');}}
 for(const h of plough.made.values()){assert.ok(Math.hypot(h.q.x-x,h.q.z-z)<=LEAVE+1,'gone behind the car');most++;}assert.ok(alive<=most&&most<60,'only those round the car are kept: '+most);assert.ok(MAKE>SEEN&&LEAVE>MAKE);plough.clear();assert.equal(alive,0);
 // The world's own yards and paths.
 const busy=banks.places.reduce((a,q)=>{let r;const g=banks.lay(q.key);do r=g.next();while(!r.done);return r.value.n>(a?.n||0)?{...r.value,q}:a;},null),P=busy.p,i=9*Math.floor(P.length/18),cx=P[i],cy=P[i+1],cz=P[i+2],yard={p:Float32Array.of(cx-9,cy,cz-9,cx-9,cy,cz+9,cx+9,cy,cz+9,cx-9,cy,cz-9,cx+9,cy,cz+9,cx+9,cy,cz-9),bare:Uint8Array.of(TRODDEN,TRODDEN)};
 const kept=createBanks({...options,taken:(u,v)=>groundTaken([yard],u,v)}).lay(busy.q.key);let r;do r=kept.next();while(!r.done);const inside=p=>{let n=0;for(let k=0;k<p.length;k+=3)if(Math.abs(p[k]-cx)<8.4&&Math.abs(p[k+2]-cz)<8.4)n++;return n;};assert.ok(inside(P)>20);assert.equal(inside(r.value.p),0,'none in a yard that no list knows of');assert.ok(r.value.n>P.length*.5,'and the others as before');
 console.log(`Ploughing: ${first} chunks round the start, ${made} on a drive of ${(frames*.4/1000).toFixed(1)} km, never more than a part per frame, ${most} kept; yards stay clear: OK`);}

// 4. The trees: spruces and pines with snow, birches without leaves, as tall as in summer.
{const summer=createTreeGeometries(T),winter=createTreeGeometries(T,true),size=g=>{g.computeBoundingBox();return g.boundingBox.max.y;},count=g=>(g.index?g.index.count:g.attributes.position.count)/3;let list=[];
 assert.deepEqual(Object.keys(winter).sort(),Object.keys(summer).sort());for(const k in summer){const a=summer[k],b=winter[k];assert.ok(!a.attributes.snow,'no snow in summer');assert.ok(b.attributes.snow&&b.attributes.snow.count===b.attributes.position.count);
  assert.ok(Math.abs(size(b)-size(a))<.3,`${k}: ${size(a).toFixed(2)} and ${size(b).toFixed(2)}`);list.push(`${k} ${count(a)}/${count(b)}`);const s=b.attributes.snow.array;assert.ok(s.some(v=>v>.5)&&s.some(v=>v<.5),k+' is partly white');}
 // Nothing green on a tree that sheds its leaves.
 for(const k of ['b','r','l']){const c=winter[k].attributes.color.array;for(let i=0;i<c.length;i+=3)assert.ok(c[i+1]<=Math.max(c[i],c[i+2])*1.03,k+' is bare');}
 console.log(`Trees, triangles in summer and winter: ${list.join(', ')}: OK`);}

// 5. The light, the sky and the water: a winter's day in December, and afterwards every one of them exactly as before.
{const scene=new T.Scene(),look=createLook({T,scene}),state=()=>{const v=[],add=o=>v.push(o.isColor?o.getHexString():o);add(scene.background);add(scene.fog.color);v.push(scene.fog.near,scene.fog.far);scene.traverse(o=>{if(o.isLight){add(o.color);if(o.groundColor)add(o.groundColor);v.push(o.type,o.intensity);}});
  for(const m of look.sky.group.children){v.push(m.name,m.type,m.geometry.attributes.position.count);const c=m.geometry.attributes.color;if(c)v.push([...c.array].map(q=>+q.toFixed(4)).join());}add(look.water.material.color);add(look.water.material.specular);return JSON.stringify(v);};
 const before=state();look.dress(true);const white=state();assert.notEqual(white,before);assert.equal(scene.fog.color.getHexString(),WINTER.sky.horizon.slice(1));look.dress(true);assert.equal(state(),white);look.dress(false);assert.equal(state(),before,'as it was, to the last colour');assert.equal(scene.fog.color.getHexString(),new T.Color(SKY.horizon).getHexString());
 const lum=c=>{const [r,g,b]=lin(c);return .2126*r+.7152*g+.0722*b;};assert.ok(lum(WINTER.snow)>4*lum(ROAD.asphalt),'the road stands out from the snow: '+(lum(WINTER.snow)/lum(ROAD.asphalt)).toFixed(1)+' times as dark');
 const puffs=createPuffs({T,scene,draw:true}),dust=()=>{puffs.clear();for(let i=0;i<6;i++)puffs.dust(0,0,0,0,0);puffs.update(.01);return puffs.mesh.instanceColor?[...puffs.mesh.instanceColor.array.slice(0,18)].map(q=>+q.toFixed(3)).join():'';},d0=dust();puffs.dress(true);dust();puffs.dress(false);assert.equal(dust(),d0,'and the dust under the wheels');
 // The flakes: one draw call round the camera.
 const f=createSnowfall({T,scene});assert.ok(f.mesh.isPoints&&!f.mesh.parent&&f.mesh.geometry.attributes.position.count===FLAKES&&FLAKES<=800);const cam=new T.PerspectiveCamera(50,1.3,.1,900);f.update(3,cam,768);assert.ok(world.includes('flakes?.show(on);')&&/supported&&!still\?createSnowfall/.test(world),'only in December, and none for those who want less motion');
 console.log('Look: snow light in December, back to the last colour in January, one draw call of flakes: OK');}
console.log('verify-winter: all checks passed');
