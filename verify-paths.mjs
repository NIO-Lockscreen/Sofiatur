import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathBed,layPath,TILT} from './dist/path-bed.js';
import {createRoadSurface} from './dist/road-surface.js';
import {PATH_WIDTH,fitPath} from './dist/street-details.js';
import {streetSegments,segmentIndex} from './dist/transit-geometry.js';

// Paths lie on a level bed (dist/path-bed.js, 22 December 2026): no grass sticks up through the asphalt, nothing leans more than a little, nothing hangs in the air
// without a bank under it, and a path that ends just short of a road goes on to the kerb. Checked on every sidewalk, cycleway and mapped way of the real map.

// 1. On a made-up hillside: 3 m of path across a slope of 1:2 with a ridge every 8 m.
{const ground=(x,z)=>z*.5+Math.abs((x%8)-4)*.15,quads=[],road=(x,z)=>x>42?20:null;
 const line=[[0,0],[20,1],[40,0]],c=pathBed(line,3,.12,ground);
 for(let i=0;i<c.length-1;i++)for(let t=0;t<=1;t+=.1)for(let o=-1;o<=1;o+=.25){const a=c[i],b=c[i+1],P=(q,k)=>[q.x+q.mx*q.s*o,(q.l+q.r)/2+(q.l-q.r)/2*o,q.z+q.mz*q.s*o][k],m=k=>P(a,k)*(1-t)+P(b,k)*t;assert.ok(m(1)>ground(m(0),m(2)),'the ground stays under the path');}
 for(const q of c)assert.ok(Math.abs(q.l-q.r)<=2*q.s*TILT+1e-9,'nearly level from side to side');
 assert.ok(c.length<22,'straight, even stretches use few cross-sections: '+c.length);
 const n=layPath({p:line,width:3,colour:'#686f72',lift:.12,ground,bucket:()=>({}),quad:(b,...v)=>quads.push(v),bank:()=>'#80a857',road});
 const banks=quads.filter(q=>q[4]==='#80a857');assert.ok(n>0&&banks.length>=c.length-1,'a grass bank on the downhill side: '+banks.length);
 for(const q of banks)assert.ok(q[2][1]<=ground(q[2][0],q[2][2])+.3,'the bank reaches the ground');
 assert.equal(quads.filter(q=>q[4]!=='#80a857').length,c.length-1,'a road 20 m higher is not joined');
 const low=[];layPath({p:line,width:3,colour:'#686f72',lift:.12,ground:()=>0,bucket:()=>({}),quad:(b,...v)=>low.push(v),bank:()=>'#80a857',road:x=>x>42?.3:null});
 const last=low.filter(q=>q[4]!=='#80a857').at(-1);assert.ok(last[2][0]>42&&last[2][0]<42.4&&Math.abs(last[2][1]-.315)<1e-9,'the last piece reaches the kerb');
 assert.ok(low.slice(low.indexOf(last)+1).filter(q=>q[4]==='#80a857'&&q[2][1]<0).length===2,'and is closed down to the ground on both sides');
 // an end beside a crossing turns to the kerb there; an end on a slope with nothing to join gets a bank, not an open edge in the air
 const turn=[];layPath({p:line,width:3,colour:'#686f72',lift:.12,ground:()=>0,bucket:()=>({}),quad:(b,...v)=>turn.push(v),bank:()=>'#80a857',road:(x,z)=>z>3?.2:null,aim:x=>x>30?[41,8]:null});
 assert.equal(turn.filter(q=>q[4]==='#686f72'&&q[2][2]>3&&q[3][2]>3&&Math.abs(q[2][1]-.215)<1e-9).length,1,'one end is joined to the kerb at the crossing');
 const air=[];layPath({p:[[0,0],[20,0]],width:3,colour:'#686f72',lift:.12,ground:x=>x>19.5?-1:0,bucket:()=>({}),quad:(b,...v)=>air.push(v),bank:()=>'#80a857'});
 const end=air.at(-1);assert.ok(end[4]==='#80a857'&&end[0][0]===20&&end[1][0]===20&&end[2][0]>20.3&&end[2][1]<-1,'a bank below the open end');
 console.log('A path across a slope: level, over the ground, grass bank below and at an open end, joined to the kerb ahead or at the crossing beside it: OK');}

// 2. On the real map.
{const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),t=data.terrain,segments=streetSegments(data.roads),index=segmentIndex(segments);
 const height=(x,z)=>{const a=Math.max(0,Math.min(t.nx-1.001,(x-t.x0)/t.step)),b=Math.max(0,Math.min(t.nz-1.001,(z-t.z0)/t.step)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,h=t.heights;return 160+(((h[j*t.nx+i]*(1-u)+h[j*t.nx+i+1]*u)*(1-v)+(h[(j+1)*t.nx+i]*(1-u)+h[(j+1)*t.nx+i+1]*u)*v)-160)*1.45;};
 const surface=createRoadSurface(data.roads,height,data),ground=surface.groundTop;
 let metres=0,samples=0,hidden=0,worst=0,leans=0,sections=0;const lines=[];for(const p of data.street.paths)for(const line of fitPath(p.p,(PATH_WIDTH[p.t]||2.2)/2,index))lines.push([line,PATH_WIDTH[p.t]||2.2,.12]);
 for(const [line,width,lift] of lines){const c=pathBed(line,width,lift,ground);sections+=c.length;
  for(const q of c)if(Math.abs(q.l-q.r)>2*q.s*(TILT+1e-6))leans++;
  for(let i=0;i<c.length-1;i++){const a=c[i],b=c[i+1],L=Math.hypot(b.x-a.x,b.z-a.z);metres+=L;for(let t=.1;t<1;t+=.2)for(const o of [-.95,-.5,0,.5,.95]){const f=q=>[q.x+q.mx*q.s*o,(q.l+q.r)/2+(q.l-q.r)/2*o,q.z+q.mz*q.s*o],A=f(a),B=f(b),m=[0,1,2].map(k=>A[k]*(1-t)+B[k]*t),d=ground(m[0],m[2])-m[1];samples++;if(d>0){hidden++;worst=Math.max(worst,d);}}}}
 assert.ok(lines.length>200&&metres>20000,'the real paths: '+lines.length);assert.equal(leans,0,'nothing leans more than '+TILT);assert.ok(hidden/samples<.0015&&worst<.25,`grass through the asphalt: ${(hidden/samples*100).toFixed(3)} % of ${samples} samples, worst ${worst.toFixed(2)} m`);
 console.log(`${lines.length} sidewalks and cycleways, ${(metres/1000).toFixed(1)} km: ${(hidden/samples*100).toFixed(3)} % of ${samples} samples under the grass (worst ${worst.toFixed(2)} m), a cross-section every ${(metres/sections).toFixed(1)} m: OK`);}
console.log('Paths: OK');
