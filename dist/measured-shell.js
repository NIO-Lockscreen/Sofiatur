import {measuredBuilding,runIn,inside} from './measured.js';
import {addBuildingRoof} from './building-roofs.js';
// Walls, foundation and roofs of a landmark as measured from the air (measured.js), for the hand-made buildings that put their own windows, doors and signs on them.
// The boards go down to the ground at the uphill end of each wall, concrete below. Returns {y, parts, walls, ...} or null when the map has no measurement.
export function measuredShell({T,data,building,height,bucket,tri,quad,wall,roof,line,trim='#ecebe4',base='#a1a59d',boards=.45,seam=0,overhang=.35}){
 const p=building.p.slice(0,-1),record=data?.measured?.[building.id],y=Math.max(...p.map(v=>height(...v)))+.12,m=measuredBuilding(record,p,walls=>{let need=0;for(const w of walls)for(const f of [0,.5,1]){const v=[w.a[0]+(w.c[0]-w.a[0])*f,w.a[1]+(w.c[1]-w.a[1])*f];need=Math.max(need,height(...v)+2-y-w.part.top(v));}return Math.min(2.4,need);});
 if(!m)return null;const cx=p.reduce((s,v)=>s+v[0],0)/p.length,cz=p.reduce((s,v)=>s+v[1],0)/p.length,b=bucket(cx,cz),sgn=p.reduce((s,a,i)=>{const c=p[(i+1)%p.length];return s+a[0]*c[1]-c[0]*a[1];},0)>0?1:-1,low=Math.min(...m.parts.map(q=>q.h));
 for(const {a,c,part} of m.walls){const len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<.1)continue;const dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len,nx=sgn*dz,nz=-sgn*dx,at=u=>[a[0]+dx*u,a[1]+dz*u],P=(u,yy,o=0)=>[a[0]+dx*u+nx*o,yy,a[1]+dz*u+nz*o],h=Math.min(part.top(a),part.top(c)),n=Math.max(1,Math.ceil(len/2)),
   ground=Array.from({length:n+1},(_,k)=>height(...at(len*k/n))),foot=Math.min(y,Math.max(...ground)+.15,y+h-1.5);
  quad(b,P(0,foot),P(len,foot),P(len,y+h),P(0,y+h),wall);
  for(let k=0;k<n;k++)quad(b,P(len*k/n,Math.min(foot,ground[k]-.25)),P(len*(k+1)/n,Math.min(foot,ground[k+1]-.25)),P(len*(k+1)/n,foot),P(len*k/n,foot),base);
  if(line&&boards)for(let u=boards/2;u<len-.05;u+=boards)quad(b,P(u,foot,.02),P(u+.045,foot,.02),P(u+.045,y+part.top(at(u))-.03,.02),P(u,y+part.top(at(u))-.03,.02),line);}
 for(const q of m.parts){const inner=q.tag.map(t=>t<0),mid=i=>{const v=q.p[i],w=q.p[(i+1)%q.p.length];return [(v[0]+w[0])/2,(v[1]+w[1])/2];},beside=i=>{const v=q.p[i],w=q.p[(i+1)%q.p.length],L=Math.hypot(w[0]-v[0],w[1]-v[1])||1,c=mid(i);for(const s of [.25,-.25]){const x=c[0]+(w[1]-v[1])/L*s,z=c[1]-(w[0]-v[0])/L*s,o=m.parts.find(k=>k!==q&&inside(k.p,x,z));if(o)return o;}return null;};
  const against=q.p.map((v,i)=>{if(!inner[i])return false;const o=beside(i);return !!o&&o.top(mid(i))>q.top(mid(i))-.05;}),extend=q.p.map((v,i)=>inner[i]?runIn(q,i,m.parts):0);
  q.p.forEach((v,i)=>{if(!inner[i]||q.h<low+.05)return;const w=q.p[(i+1)%q.p.length];quad(b,[v[0],y+low,v[1]],[w[0],y+low,w[1]],[w[0],y+q.h,w[1]],[v[0],y+q.h,v[1]],wall);});
  const onPlane=seam?(polygon,index,top,f)=>{ // standing seams or roof battens down the slope
   const ax=f.nz,az=-f.nx,g=v=>(v[0]-f.cx)*ax+(v[1]-f.cz)*az,gs=polygon.map(g);for(let s=Math.min(...gs)+seam/2;s<Math.max(...gs);s+=seam){const cut=[];polygon.forEach((v,i)=>{const w=polygon[(i+1)%polygon.length],sv=g(v)-s,sw=g(w)-s;if((sv<0)!==(sw<0)){const t=sv/(sv-sw);cut.push([v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t]);}});if(cut.length!==2)continue;
    const [A,B]=cut,o=.035,L=(v,s)=>{const x=v[0]+ax*s,z=v[1]+az*s;return [x,top(v)+.03,z];};quad(b,L(A,-o),L(A,o),L(B,o),L(B,-o),'#'+new T.Color(roof).multiplyScalar(.8).getHexString());}}:null;
  addBuildingRoof({T,p:q.p,cx,cz,y,h:q.h,style:{},t:{},area:q.area,b,tri,quad,colour:wall,roofcolour:roof,overhang,fascia:trim,onPlane,part:q,extend,against});}
 return {...m,y,b,topAt:(x,z)=>{const q=m.parts.find(k=>inside(k.p,x,z));return q?y+q.top([x,z]):y;}};
}
