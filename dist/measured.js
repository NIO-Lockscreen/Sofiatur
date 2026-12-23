// Buildings as they were measured from the air (22 December 2026). data.measured[id] = [axis in degrees, tree, chimneys]: Kartverket's laser survey of Trondheim
// (2022, 30 points a square metre) inside each OSM footprint, fitted as parts with a flat, single-slope, gabled or hipped roof each (add-measured-roofs.py,
// docs/measured-buildings.md). The footprint is cut along straight lines, across one of the building's two directions; a leaf is one part.
//  cut   [axis 0|1, where (cm), which of the chords inside the footprint, the part between the two crossings on the way round the footprint, the rest]
//  turn  [degrees, the rest]: a wing at an angle to the rest of the building, cut and roofed along axes of its own
//  leaf  [0, height] flat, or [1 slope | 2 gable | 3 hip, axis across the ridge 0|1, ridge position in % of the width, ridge, eave before, eave after] and for a hip how far in it reaches at either end (0: a gable there); heights and hips in dm
// Heights are over the ground at the uphill side of the building.
const DM=.1;
// Cuts the ring q ([a,b] in the building's axes, tag[i] = footprint edge of q[i] to q[i+1], or -1 inside the building) along coordinate ax = k; c is the chord to use.
function cut(q,tag,ax,k,c){
 const n=q.length,X=[];for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],sa=a[ax]-k,sb=b[ax]-k;if((sa<0)!==(sb<0)){const t=sa/(sa-sb);X.push([a[1-ax]+(b[1-ax]-a[1-ax])*t,i]);}}
 X.sort((s,t)=>s[0]-t[0]||s[1]-t[1]);let s=X[2*c],e=X[2*c+1];if(!s||!e)return null;if(s[1]>e[1])[s,e]=[e,s];
 const P=v=>{const o=[0,0];o[ax]=k;o[1-ax]=v;return o;},p0=P(s[0]),p1=P(e[0]),A=[p0],ta=[tag[s[1]]],B=[p1],tb=[tag[e[1]]];
 for(let j=s[1]+1;j<=e[1];j++){A.push(q[j]);ta.push(tag[j]);}A.push(p1);ta.push(-1);
 for(let j=e[1]+1;j<=s[1]+n;j++){B.push(q[j%n]);tb.push(tag[j%n]);}B.push(p0);tb.push(-1);return [[A,ta],[B,tb]];
}
// p: the footprint without the repeated first point. Returns {parts, walls, chimneys} or null. Heights are over `y`.
//  part   {shape, nx, nz, cx, cz, k, low, high, u0, u1, R, EL, ER, h, p, tag, top(v)}; walls {a, c, part, edge, last} in the order of the footprint
export function measuredBuilding(record,p,raise=()=>0){
 if(!record)return null;const [deg,tree,chimneys=[]]=record,n=p.length,ox=p.reduce((s,v)=>s+v[0],0)/n,oz=p.reduce((s,v)=>s+v[1],0)/n,C=Math.cos(deg*Math.PI/180),S=Math.sin(deg*Math.PI/180);
 const leaves=[];let whole=true;
 (function walk(t,q,tag,C,S){
  if(t.length===2&&Array.isArray(t[1])){const c=Math.cos(t[0]*Math.PI/180),s=Math.sin(t[0]*Math.PI/180);walk(t[1],q.map(v=>[v[0]*c+v[1]*s,v[1]*c-v[0]*s]),tag,C*c-S*s,S*c+C*s);return;}
  if(t.length===5){const two=cut(q,tag,t[0],t[1]/100,t[2]);if(!two){whole=false;return;}walk(t[3],...two[0],C,S);walk(t[4],...two[1],C,S);return;}
  leaves.push([t,q,tag,C,S]);})(tree,p.map(v=>[(v[0]-ox)*C+(v[1]-oz)*S,-(v[0]-ox)*S+(v[1]-oz)*C]),p.map((_,i)=>i),C,S);
 if(!whole)return null;
 const parts=leaves.map(([t,q,tag,C,S])=>{const out=v=>[ox+v[0]*C-v[1]*S,oz+v[0]*S+v[1]*C];const ax=t[0]?t[1]:0,a=q.map(v=>v[ax]),b=q.map(v=>v[1-ax]),low=Math.min(...a),high=Math.max(...a),u0=Math.min(...b),u1=Math.max(...b),nx=ax?-S:C,nz=ax?C:S,mx=ax?C:-S,mz=ax?S:C; // n across the ridge, m along it
  const part={shape:['flat','skillion','gabled','hipped'][t[0]],hip:t[0]===3?[t[6]*DM,t[7]*DM]:[0,0],nx,nz,mx,mz,cx:ox,cz:oz,low,high,u0,u1,p:q.map(out),tag,R:(t[0]?t[3]:t[1])*DM,EL:(t[0]?t[4]:t[1])*DM,ER:(t[0]?t[5]:t[1])*DM,k:t[0]?low+(high-low)*t[2]/100:0};part.area=Math.abs(q.reduce((s,v,i)=>{const w=q[(i+1)%q.length];return s+v[0]*w[1]-w[0]*v[1];},0)/2);return part;});
 if(parts.some(q=>q.area<4||q.high-q.low<.5))return null; // a cut that does not fit the footprint
 // the ends of the walls, in the order of the footprint
 const walls=[];for(const part of parts)part.p.forEach((a,i)=>{const edge=part.tag[i],c=part.p[(i+1)%part.p.length];if(edge<0||Math.hypot(c[0]-a[0],c[1]-a[1])<.05)return;walls.push({a,c,part,edge,t:Math.hypot(a[0]-p[edge][0],a[1]-p[edge][1])});});
 walls.sort((s,t)=>s.edge-t.edge||s.t-t.t);walls.forEach((w,i)=>{w.last=walls[(i+1)%walls.length].edge!==w.edge;w.next=walls[(i+1)%walls.length];});
 for(const q of parts)finish(q);
 const lift=raise(walls);if(lift>0)for(const q of parts){q.R+=lift;q.EL+=lift;q.ER+=lift;finish(q);}
 return {parts,walls,lift,chimneys:chimneys.map(([x,z,h])=>({x:ox+x*DM,z:oz+z*DM,h:h*DM})),main:parts.reduce((m,q)=>!m||q.area*(2+q.h)>m.area*(2+m.h)?q:m,null)};
}
// The roof planes of a part: top(v) is the roof's height over the point v.
function finish(q){const across=v=>(v[0]-q.cx)*q.nx+(v[1]-q.cz)*q.nz,along=v=>(v[0]-q.cx)*q.mx+(v[1]-q.cz)*q.mz,planes=[];
 if(q.shape==='flat'){q.h=q.R;q.top=()=>q.R;q.planes=[];return;}
 const a=q.k-q.low,b=q.high-q.k;q.h=Math.min(q.EL,q.ER);
 if(a>.01)planes.push(v=>q.R-(q.k-across(v))*(q.R-q.EL)/a);if(b>.01)planes.push(v=>q.R-(across(v)-q.k)*(q.R-q.ER)/b);
 if(q.shape==='hipped'){const [r0,r1]=q.hip,rise=q.R-q.h;if(r0)planes.push(v=>q.R-(q.u0+r0-along(v))*rise/r0);if(r1)planes.push(v=>q.R-(along(v)-q.u1+r1)*rise/r1);}
 q.planes=planes;q.top=v=>{let m=Infinity;for(const f of planes){const y=f(v);if(y<m)m=y;}return m;};q.across=across;q.along=along;
}
// A lower gabled wing that meets a higher roof runs on into that roof's slope: how far, for the inner edge i of the part (0 where it does not).
export function runIn(part,i,parts){
 if(part.shape!=='gabled'&&part.shape!=='skillion')return 0;const a=part.p[i],c=part.p[(i+1)%part.p.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<1)return 0;
 const dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;if(Math.abs(dx*part.nx+dz*part.nz)<.9)return 0; // the edge must lie across the ridge
 const m=[(a[0]+c[0])/2,(a[1]+c[1])/2],s=part.along(m)>(part.u0+part.u1)/2?1:-1,dir=[part.mx*s,part.mz*s],e=part.shape==='skillion'?(part.EL>part.ER?part.low:part.high):part.k,at=d=>{const u=part.along(m)+s*d;return [part.cx+part.nx*e+part.mx*u,part.cz+part.nz*e+part.mz*u];};
 for(let d=.1;d<7;d+=.25){const v=at(d),into=parts.find(q=>q!==part&&inside(q.p,v[0],v[1]));if(!into)return 0;if(into.top(v)>=part.R-.02)return d<.2&&into.h>part.R?0:d+.1;}return 0;
}
export function inside(p,x,z){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[j],[bx,bz]=p[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;}
