import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {createLakes} from './dist/lakes.js';
import {createRoadSurface} from './dist/road-surface.js';
import {RELIEF} from './dist/fine-ground.js';
import {drawTerraces} from './dist/terraces.js';
import {createTreeGeometries,addTrees} from './dist/trees.js';
import {addRoadside} from './dist/roadside.js';
import {createBeds,layPath} from './dist/path-bed.js';
import {segmentIndex,projectPoint} from './dist/transit-geometry.js';

// The start area (23 December 2026, docs/start-area.md): the ground, the roads, the lake, the terrace walls, the trees and the hedges round the start point against Kartverket's laser survey.
const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),{rawHeight,lakeAt,lakes,duckCircle}=createLakes(data),height=(x,z)=>160+(rawHeight(x,z)-160)*RELIEF;
const surface=createRoadSurface(data.roads,height,data),fine=surface.fine,t=data.terrain,pct=(l,p)=>l.slice().sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(p*l.length))];
// The 40 m terrain alone, and what a surveyed height comes to in the game: hills 1.45 times as tall, what lies between the 40 m heights as tall as it is.
const coarse=(x,z)=>{const a=(x-t.x0)/t.step,b=(z-t.z0)/t.step,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,h=t.heights;return (h[j*t.nx+i]*(1-u)+h[j*t.nx+i+1]*u)*(1-v)+(h[(j+1)*t.nx+i]*(1-u)+h[(j+1)*t.nx+i+1]*u)*v;},inGame=(x,z,real)=>160+RELIEF*(coarse(x,z)-160)+real-coarse(x,z);

// --- 1. Heights read straight from the survey (metres above sea level), on open ground and in the middle of the drawn roads ----------------------------------
const GROUND=[[30,0,228.12],[21,21,227.81],[-21,21,223.96],[-30,0,228.65],[-21,-21,229.56],[27,65,216.42],[-27,65,221.38],[-65,27,229.72],[-65,-27,232.24],[27,-65,235.47],[65,-27,236.23],[78,78,219.55],[0,110,206.94],[-78,-78,233.5],[0,-110,235.5],[78,-78,232.79],[57,139,206.43],[-57,139,204.76],[-139,-57,243.68],[139,-57,231.9],[190,0,223.89],[134,134,208.23],[0,190,201.49],[-134,-134,238.38],[0,-190,230.85],[134,-134,229.04],[212,88,209.85],[88,212,199.88],[-88,212,189.1],[-212,88,209.88],[88,-212,225.92],[270,0,205.25],[0,270,196.85],[-191,191,194.35],[-270,0,219.83],[-191,-191,226.05],[0,-270,217.71],[119,286,190.41],[-119,286,190.34],[-286,-119,220.62],[-119,-286,221.77],[119,-286,211.11],[350,0,203.19],[0,350,189.55],[-247,247,208.11],[-350,0,221.79],[-247,-247,230.52],[0,-350,216.12],[360,149,191.82],[149,360,202.01],[-149,360,202.21],[-360,149,221.74],[-149,-360,222.08],[149,-360,198.57]];
const ROADS=[[-110.9,-333.3,220.44],[154.8,-176.8,221.46],[200.0,-32.7,227.62],[339.0,-15.8,203.8],[-97.5,-114.4,233.66],[106.1,-30.7,230.12],[247.4,-113.0,211.41],[330.9,159.6,190.46],[-171.5,91.3,202.73],[335.0,87.7,197.29],[-13.0,312.5,184.64],[20.7,170.7,201.79],[4.8,-261.0,217.64],[-1.1,65.9,216.27],[13.3,-30.7,230.95],[185.5,252.3,187.3],[255.7,274.7,183.67],[90.5,-212.3,223.99],[202.5,87.3,210.6],[-30.8,10.9,229.23],[44.2,366.6,194.02],[195.6,-83.7,224.93],[-6.1,-140.8,232.09],[-79.1,62.6,218.78],[-237.9,-126.7,225.0],[155.3,-51.2,232.49],[-94.1,-183.4,227.85],[91.4,-119.7,230.56],[251.2,-183.1,219.68],[187.6,342.3,202.51],[32.8,237.5,201.99],[155.3,12.1,221.76],[41.6,-95.8,231.93],[192.7,-201.2,216.82],[70.8,211.1,200.2],[348.8,-130.5,206.7],[-167.3,146.1,196.4],[197.7,37.8,212.5],[-210.7,-33.2,220.38],[283.0,-256.9,213.36],[306.5,-61.5,205.38],[313.0,236.5,183.69],[-55.9,-52.6,231.66],[137.8,273.7,189.21],[116.1,199.9,199.7],[148.7,-252.3,213.13],[102.8,325.1,198.78],[375.3,27.7,201.61],[-59.5,-387.6,220.5],[270.9,-7.8,205.07],[-105.8,-247,222.93],[-111.9,205.4,187.61],[-51.9,-342.6,219.16],[250.2,41.3,204.35],[74.3,112.1,213.31],[-86.8,272.6,184.25],[284.8,149.0,187.19],[-143.0,-0.4,225.1],[77.8,-269.7,210.97],[315.4,-171.4,206.66],[198.0,199.8,187.95],[-38.0,161.5,202.88],[67.7,-368.7,208.62],[-80.4,136.6,203.44],[-240.3,-81.2,222.19],[378.2,121.2,197.5],[-181.8,-155.5,227.7],[163.1,159.0,201.56],[64.7,297.3,188.81],[242.4,-308.7,206.31],[11.4,-390.1,212.57],[235.7,-261.1,213.11],[120.8,103.6,212.36],[397.7,-15.9,202.38],[93.3,13.5,232.9],[-198.4,13.4,212.76],[189.4,-272.2,211.88],[-21.6,-211.3,223.8],[239.6,176.9,186.73],[39.2,-226.6,219.57],[132.6,-101.4,234.04],[-134.2,-159.3,227.54],[65.4,-156.9,230.66]];
{const g=GROUND.filter(p=>!lakeAt(p[0],p[1])).map(([x,z,h])=>Math.abs(height(x,z)-inGame(x,z,h))),r=ROADS.map(([x,z,h])=>{const y=surface.heightAt(x,z);assert.ok(y!==null,`a road at ${x},${z}`);return Math.abs(y-.39-inGame(x,z,h));}),mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
 assert.ok(g.length>=48&&mean(g)<.25&&pct(g,.9)<.6&&Math.max(...g)<1.8,`the ground at ${g.length} places: mean ${mean(g).toFixed(2)}, 90 % within ${pct(g,.9).toFixed(2)}, most ${Math.max(...g).toFixed(2)} m`);
 assert.ok(r.length>=60&&mean(r)<.25&&pct(r,.9)<.5&&Math.max(...r)<1.7,`the roads at ${r.length} places: mean ${mean(r).toFixed(2)}, 90 % within ${pct(r,.9).toFixed(2)}, most ${Math.max(...r).toFixed(2)} m`);
 console.log(`Heights: the ground at ${g.length} places ${mean(g).toFixed(2)} m off on average (most ${Math.max(...g).toFixed(2)}), the roads at ${r.length} places ${mean(r).toFixed(2)} m (most ${Math.max(...r).toFixed(2)}): OK`);}

// --- 2. The fine mesh: no crack inside it nor at its edge, every triangle seen from above ------------------------------------------------------------------
{const sides=new Map(),X=fine.px,Z=fine.pz;let n=0,area=0;for(let j=0;j<fine.n;j++)for(let i=0;i<fine.n;i++)fine.cell(i,j,(a,b,c)=>{n++;const s=((X[b]-X[a])*(Z[c]-Z[a])-(Z[b]-Z[a])*(X[c]-X[a]))/2;assert.ok(Math.abs(s)>.4,'no empty triangle');area+=s;for(const [p,q] of [[a,b],[b,c],[c,a]]){const k=Math.min(p,q)*1e6+Math.max(p,q);sides.set(k,(sides.get(k)||0)+(p<q?1:1e3));}});
 near(Math.abs(area),fine.end**2,1,'the mesh covers its square once');let edge=0;for(const [k,v] of sides){if(v===1001)continue;assert.ok(v===1||v===1e3,'a side is shared by two triangles, from either side');const a=Math.floor(k/1e6),b=k%1e6,on=(P,o)=>P[a]===P[b]&&(P[a]===o||P[a]===o+fine.end);assert.ok(on(X,fine.x0)||on(Z,fine.z0),`a crack at ${X[a]},${Z[a]}`);near(Math.hypot(X[a]-X[b],Z[a]-Z[b]),8,1e-6,'at the edge the mesh has the points of the 8 m grid');edge++;assert.ok(!fine.d[a]&&!fine.d[b],'and its height');}
 assert.equal(edge,4*fine.n);assert.ok(n<62000,`${n} triangles`);assert.equal(fine.weight(0,0),1);assert.equal(fine.weight(456,0),0);console.log(`Fine ground: ${fine.count} points, ${n} triangles, closed: OK`);}
function near(a,b,e,m){assert.ok(Math.abs(a-b)<=e,`${m}: ${a} (${b})`);}

// --- 3. Lianvannet lies at its surveyed level ------------------------------------------------------------------------------------------------------------------
{const l=lakes.find(l=>l.name==='Lianvannet');near(l.level,220.62,.01,'the level of the lake');}

// --- 4. Walls: every one stands on the ground at its foot, holds the terrace up behind it, and stays off the roads ----------------------------------------------
{const walls=surface.terraces.walls,q=[];let drawn=0,gaps=0,high=0;drawTerraces({T,walls,bucket:()=>0,quad:(b,...p)=>q.push(p.slice(0,4))});
 for(const w of walls)for(const p of w.pts){if(!p.strip)continue;drawn++;high=Math.max(high,p.top-p.low);const g=surface.meshAt(p.x-p.nx*.25,p.z-p.nz*.25);if(p.low>g+.12)gaps++;assert.ok(p.top-p.low<5.5,`a wall of ${(p.top-p.low).toFixed(1)} m`);assert.ok(surface.heightAt(p.x,p.z)===null,`a wall in the road at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);}
 assert.ok(q.length>3000&&q.flat().every(v=>v.every(Number.isFinite)),'drawn');assert.ok(drawn>1500&&gaps<=drawn*.01,`${gaps} of ${drawn} places where a wall hangs over the ground`);console.log(`Terrace walls: ${walls.length}, ${drawn} places, the highest ${high.toFixed(1)} m, ${gaps} over the ground: OK`);}

// --- 5. Trees: faces outwards; those round the start are the surveyed ones, and none stands between the car and the duck -----------------------------------------
{for(const [k,g] of Object.entries(createTreeGeometries(T))){const p=g.attributes.position;let v=0;for(let i=0;i<p.count;i+=3){const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,i+j));v+=a.dot(b.cross(c))/6;}assert.ok(v>0,`${k}: the faces look outwards (${v.toFixed(3)})`);}
 const segments=surface.geometry.roadSegments(),c=duckCircle(),[x,z]=data.nodes[data.lakeside],dx=c.centre[0]-x,dz=c.centre[1]-z,l=Math.hypot(dx,dz),y=surface.heightAt(x,z),W=160+(c.lake.level-160)*RELIEF,view={from:[x-dx/l*17,y+7.5,z-dz/l*17],to:[c.centre[0],W,c.centre[1]],half:[4,c.R+2]};
 const plant=view=>addTrees({T,scene:new T.Scene(),data,ground:surface.groundTop,idx:segmentIndex(segments),segments,clear:()=>true,lakeAt,onSurface:(x,z)=>surface.heightAt(x,z)!==null,view}),out=plant(view),home=out.list.filter(q=>Math.hypot(q.x,q.z)<390),kinds={};for(const q of home)kinds[q.src]=(kinds[q.src]||0)+1;
 assert.ok(kinds.surveyed>3000&&kinds['surveyed shrub']>1500,JSON.stringify(kinds));assert.ok(!home.some(q=>!['surveyed','surveyed shrub','mapped'].includes(q.src)),'nothing made up inside the surveyed circle '+JSON.stringify(kinds));
 assert.ok(out.opened>5&&out.opened<60,`${out.opened} trees left out of the view of the duck`);
 // the sight itself, from behind the car to the duck wherever she swims: no crown in the way
 const eye=view.from;let hidden=0,looks=0;for(let k=0;k<16;k++){const a=k/16*Math.PI*2,D=[c.centre[0]+Math.cos(a)*c.R,W+1.6,c.centre[1]+Math.sin(a)*c.R],hit=out.list.some(q=>{const p=projectPoint([q.x,q.z],[eye[0],eye[2]],[D[0],D[2]]),f=Math.hypot(p.x-eye[0],p.z-eye[2])/Math.hypot(D[0]-eye[0],D[2]-eye[2]);return p.distance<q.r*.8&&f>.02&&f<.98&&surface.groundTop(q.x,q.z)+q.h*.9>eye[1]+(D[1]-eye[1])*f;});looks++;if(hit)hidden++;}
 assert.ok(hidden<=3,`the duck is hidden in ${hidden} of ${looks} places of her circle`);console.log(`Trees: ${JSON.stringify(kinds)}; ${out.opened} left out for the view of the duck, hidden in ${hidden} of ${looks} places: OK`);}

// --- 6. A hedge is closed all round, ends and corners too; a fence along a sidewalk stands on its edge and opens where the sidewalk crosses it ----------------------
{const slope=(x,z)=>10+.2*z,idx=[],run=(barriers,beds)=>{const quads=[];const out=addRoadside({T,scene:new T.Scene(),data:{...data,surveyed:null,street:{...data.street,crossings:[]},buildings:[],areas:[],stops:[],roadside:{barriers,ways:[],furniture:[],trees:[],shrubs:[],forest:[],scrub:[],parking:[],power_lines:[]}},height:slope,ground:slope,roadTop:slope,bucket:()=>0,tri(){},quad:(b,...p)=>quads.push(p.slice(0,4)),box(){},segments:[],beds,density:0,groundColour:null});return {quads,out};};
 const {quads}=run([{k:'hedge',t:'hedge',h:1.4,p:[[0,0],[9,1],[11,8]],o:'x'}]),count=new Map(),key=v=>v.map(n=>n.toFixed(2)).join();for(const q of quads)for(let i=0;i<4;i++){const a=key(q[i]),b=key(q[(i+1)%4]);if(a===b)continue;const k=a<b?a+'|'+b:b+'|'+a;count.set(k,(count.get(k)||0)+1);}
 const open=[...count].filter(([,n])=>n===1).map(([k])=>k.split('|').map(v=>v.split(',').map(Number)));assert.ok(quads.length>10&&open.length>0);for(const e of open)for(const [x,y,z] of e)assert.ok(y<slope(x,z)+.02,`a hedge open at ${x},${y},${z}`);
 const beds=createBeds();layPath({p:[[0,4],[30,4]],width:2.2,colour:0,lift:.1,ground:slope,bucket:()=>0,quad(){},note:beds.note});const e=beds.at(12,2.9,.4);assert.ok(e&&Math.abs(e.over)<.02&&beds.at(12,9)===null,'the edge of a sidewalk is found');
 const line=[[2,3.6],[28,3.6]],f=run([{k:'fence',t:'picket',h:1.2,p:line,c:'#7b6a52',o:'x'}],beds).out.barriers;assert.equal(f.length,1);for(const [,z] of f[0].p)assert.ok(z<4-1.1-.1&&z>4-1.1-.3,`the fence stands beside the sidewalk (${z})`);
 const across=run([{k:'fence',t:'board',h:1.4,p:[[15,-6],[15,14]],o:'x'}],beds).out.barriers;assert.equal(across.length,2,'a fence across it opens');for(const b of across)for(const [,z] of b.p)assert.ok(Math.abs(z-4)>1);
 console.log('Hedges closed, fences on the edge of the sidewalk: OK');}

// --- 7. The shadow of a level face is looked up on the side of the sun, whichever way it is laid ---------------------------------------------------------------------
{const far=fs.readFileSync('dist/far-shadows.js','utf8'),out='vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );';assert.ok(T.ShaderChunk.shadowmap_vertex.includes(out)&&far.includes(out)&&far.includes('shadowWorldNormal=-shadowWorldNormal'),'three.js still has the line that far-shadows.js mends');}

// --- 8. Garages (and a small house) dug into the hill have the height the survey saw above the ground -----------------------------------------------------------------
{const dug=data.surveyed.dug;assert.equal(dug.length,12);for(const id of dug){assert.ok(data.buildings.some(b=>String(b.id)===id),id);const m=data.measured[id];assert.ok(m&&m.length===2,id);}console.log(`Dug into the hill: ${dug.length} buildings: OK`);}
console.log('Start area verified.');
