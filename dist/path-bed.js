// The bed of a path: sidewalks, cycleways, footpaths and driveways lie as they are built, nearly level from side to side, on the highest ground across their
// width, with a grass bank down to the hillside where that falls away (22 December 2026). Before, both edges followed the ground every four metres, and between
// those points the ground mesh stuck up through the asphalt in jagged teeth on every slope (most of the cycleway along General Bangs veg and Byåsveien).
const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
// Where a point lies on the pieces laid (cells of 12 m): the piece it is on or beside, within m of its edge: how far from the middle (o, + to the left), the half width there (s),
// the way along it (tx,tz), and the height of the edge on that side. Things that stand along a sidewalk stand on its edge, not on the hillside below its bank (23 December 2026).
export function createBeds(){
 const cells=new Map(),pieces=[];
 function note(a,d){const s=[a,d];pieces.push(s);const r=Math.max(a.s,d.s)+.6;for(let i=Math.floor((Math.min(a.x,d.x)-r)/12);i<=Math.floor((Math.max(a.x,d.x)+r)/12);i++)for(let j=Math.floor((Math.min(a.z,d.z)-r)/12);j<=Math.floor((Math.max(a.z,d.z)+r)/12);j++){const k=i*65536+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 function at(x,z,m=.4){let best=null;for(const [a,d] of cells.get(Math.floor(x/12)*65536+Math.floor(z/12))||[]){const dx=d.x-a.x,dz=d.z-a.z,l2=dx*dx+dz*dz;if(l2<1e-6)continue;const t=((x-a.x)*dx+(z-a.z)*dz)/l2;if(t<-.02||t>1.02)continue;
   const l=Math.sqrt(l2),tx=dx/l,tz=dz/l,o=(z-a.z)*tx-(x-a.x)*tz,s=Math.min(a.s+(d.s-a.s)*t,Math.max(a.s,d.s)),over=Math.abs(o)-s;if(over>m||best&&over>=best.over)continue;
   best={o,s,over,tx,tz,y:o>0?a.l+(d.l-a.l)*t:a.r+(d.r-a.r)*t};}return best;}
 return {note,at,pieces};
}
export const STEP=2,TILT=.1,FILL=.4,REACH=5,BANK_EASE=.35; // metres between cross-sections, the most it leans sideways, how much a dip along it is filled beyond the ground, how far it goes on to a kerb
// Cross-sections along the line: {x,z,mx,mz,s,l,r}: the point, the mitred sideways direction and half width, and the height of the left (+m) and right edge.
export function pathBed(p,width,lift,ground){
 const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],c=p[i+1],k=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/STEP));for(let j=1;j<=k;j++)q.push([a[0]+(c[0]-a[0])*j/k,a[1]+(c[1]-a[1])*j/k]);}
 const n=q.length,at=q.map((v,i)=>{const d1=i?unit(v[0]-q[i-1][0],v[1]-q[i-1][1]):null,d2=i<n-1?unit(q[i+1][0]-v[0],q[i+1][1]-v[1]):null,a=d1||d2||[1,0],c=d2||d1||[1,0],n1=[-a[1],a[0]],n2=[-c[1],c[0]],m=unit(n1[0]+n2[0],n1[1]+n2[1]);
  return {x:v[0],z:v[1],mx:m[0],mz:m[1],s:Math.min(1.6,1/Math.max(.1,m[0]*n1[0]+m[1]*n1[1]))*width/2,plan:v};});
 const O=[-1,-.5,0,.5,1],row=(x,z,mx,mz,s)=>O.map(o=>ground(x+mx*s*o,z+mz*s*o));
 const own=at.map(c=>row(c.x,c.z,c.mx,c.mz,c.s)),tilt=own.map((g,i)=>Math.max(-TILT,Math.min(TILT,(g[4]-g[0])/(2*at[i].s))));
 const lean=tilt.map((t,i)=>((tilt[i-1]??t)+t*2+(tilt[i+1]??t))/4),need=own.map((g,i)=>Math.max(...g.map((y,k)=>y-lean[i]*O[k]*at[i].s)));
 // the ground halfway to the next cross-section too: a crease of the ground mesh may lie between them
 for(let i=0;i<n-1;i++){const a=at[i],c=at[i+1],s=(a.s+c.s)/2,mx=(a.mx+c.mx)/2,mz=(a.mz+c.mz)/2,t=(lean[i]+lean[i+1])/2;for(const f of [.5]){const y=Math.max(...row(a.x+(c.x-a.x)*f,a.z+(c.z-a.z)*f,mx,mz,s).map((y,k)=>y-t*O[k]*s)),have=need[i]*(1-f)+need[i+1]*f;if(y>have){need[i]+=y-have;need[i+1]+=y-have;}}}
 const level=need.slice();for(let pass=0;pass<4;pass++)for(let i=1;i<n-1;i++)level[i]=Math.min(need[i]+FILL,Math.max(level[i],(level[i-1]+level[i+1])/2));
 for(let i=0;i<n;i++){const c=at[i];c.l=level[i]+lift+lean[i]*c.s;c.r=level[i]+lift-lean[i]*c.s;}
 // Cross-sections that say nothing new are left out: on a straight and even stretch one every ten metres is enough.
 const out=[at[0]];for(let i=1;i<n-1;i++){const a=out[out.length-1],b=at[i],c=at[i+1],L=Math.hypot(c.x-a.x,c.z-a.z)||1,t=Math.hypot(b.x-a.x,b.z-a.z)/L,off=Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))/L;
  if(L<10&&off<.03&&Math.abs(a.l+(c.l-a.l)*t-b.l)<.025&&Math.abs(a.r+(c.r-a.r)*t-b.r)<.025)continue;out.push(b);}
 out.push(at[n-1]);return out;
}
// Draws it. bank(x,z) gives the colour of the grass there; road(x,z) the height of the drawn road there, or null: a bank keeps off it, and a path that stops
// just short of a road (paths are cut before the kerb) goes on to the kerb, each side as far as it needs, so it does not end square in the lawn. aim(x,z) is the
// middle of a crossing close by, or null: an end that misses the road straight ahead (it was pushed out of the kerb) turns towards it. Any other end that stands
// over the ground gets a grass bank too, so that it is no loose slab in the air (22 December 2026).
// note(a,d): called with the two cross-sections of each piece that is laid.
export function layPath({p,width,colour,lift,ground,bucket,quad,bank=null,road=()=>null,aim=()=>null,edge='#a9aba6',note=null}){
 if(p.length<2)return 0;const c=pathBed(p,width,lift,ground);let banks=0;if(note)for(let i=0;i<c.length-1;i++)note(c[i],c[i+1]);
 // foot: how far out the bank ends beside a cross-section, as far as the room to the next road allows. Its width changes by no more than BANK_EASE per metre along the path:
 // a wide foot beside a narrow one made a crumpled bank with dark creases where a path comes up to a road (22 December 2026).
 const P=(a,o,y)=>[a.x+a.mx*a.s*o,y,a.z+a.mz*a.s*o],wide=(a,o)=>{const y=o>0?a.l:a.r,e=P(a,o,y),drop=y-ground(e[0],e[2]);if(drop<lift+.12)return null;
  for(const k of [1.5,.8,.35,.12]){const w=Math.min(2.4,drop*k),x=e[0]+a.mx*o*w,z=e[2]+a.mz*o*w;if(road(x,z)===null&&road(e[0]+a.mx*o*w/2,e[2]+a.mz*o*w/2)===null)return {e,y,drop,w,wall:k<.3&&drop>1.1};}
  return {e,y,drop,w:0,wall:true};};
 const feet=[1,-1].map(o=>{const f=c.map(a=>wide(a,o)),step=i=>BANK_EASE*Math.hypot(c[i].x-c[i-1].x,c[i].z-c[i-1].z);
  for(let i=1;i<f.length;i++)if(f[i]&&f[i-1])f[i].w=Math.min(f[i].w,f[i-1].w+step(i));for(let i=f.length-1;i>0;i--)if(f[i]&&f[i-1])f[i-1].w=Math.min(f[i-1].w,f[i].w+step(i));
  return f.map((q,i)=>{if(!q)return null;const a=c[i],x=q.e[0]+a.mx*o*q.w,z=q.e[2]+a.mz*o*q.w;return {e:q.e,f:[x,Math.min(q.y-.02,ground(x,z)-.05),z],wall:q.wall};});}),foot=(i,o)=>feet[o>0?0:1][i];
 for(let i=0;i<c.length-1;i++){const a=c[i],d=c[i+1],b=bucket(a.x,a.z);quad(b,P(a,1,a.l),P(a,-1,a.r),P(d,-1,d.r),P(d,1,d.l),colour);
  if(bank)for(const o of [1,-1]){const A=foot(i,o),D=foot(i+1,o);if(!A&&!D)continue;const rest=(s,t)=>{const y=o>0?s.l:s.r,e=P(s,o,y);return t||{e,f:[e[0],y-lift-.02,e[2]],wall:false};},u=rest(a,A),v=rest(d,D);banks++;
   quad(b,u.e,v.e,v.f,u.f,u.wall&&v.wall?edge:bank((u.f[0]+v.e[0])/2,(u.f[2]+v.e[2])/2));}}
 for(const [a,b] of [[c[0],c[1]],[c[c.length-1],c[c.length-2]]]){const [dx,dz]=unit(a.x-b.x,a.z-b.z),q=bucket(a.x,a.z),L=P(a,1,a.l),R=P(a,-1,a.r);
  const join=(L,R,dx,dz)=>{const hit=e=>{for(let s=.1;s<=REACH;s+=.2){const x=e[0]+dx*s,z=e[2]+dz*s,y=road(x,z);if(y!==null)return Math.abs(y-e[1])<1?[x,y+.015,z]:null;}return null;},l=hit(L),r=hit(R);if(!l||!r)return null;quad(q,L,R,r,l,colour);return [l,r];};
  // the sides of a piece that goes on to a kerb: down to the ground, so that no hollow shows under it
  const skirt=(e,k)=>{if(bank&&Math.max(e[1]-ground(e[0],e[2]),k[1]-ground(k[0],k[2]))>lift+.12)quad(q,e,k,[k[0],Math.min(k[1],ground(k[0],k[2]))-.05,k[2]],[e[0],Math.min(e[1],ground(e[0],e[2]))-.05,e[2]],bank(e[0],e[2]));};
  const ahead=join(L,R,dx,dz);if(ahead){skirt(L,ahead[0]);skirt(R,ahead[1]);continue;}
  const t=aim(a.x,a.z);if(t){const [ex,ez]=unit(t[0]-a.x,t[1]-a.z),y=(a.l+a.r)/2,s=width/2,E=[a.x-ez*s,y,a.z+ex*s],F=[a.x+ez*s,y,a.z-ex*s],to=join(E,F,ex,ez);
   if(to){skirt(E,to[0]);skirt(F,to[1]);continue;}}
  const down=e=>{const drop=e[1]-ground(e[0],e[2]);for(const k of [1.5,.8,.35,.12]){const w=Math.min(2.4,drop*k),x=e[0]+dx*w,z=e[2]+dz*w;if(road(x,z)===null)return [x,Math.min(e[1]-.02,ground(x,z)-.05),z];}return [e[0],e[1]-drop-.05,e[2]];};
  if(bank&&Math.max(L[1]-ground(L[0],L[2]),R[1]-ground(R[0],R[2]))>lift+.12){const l=down(L),r=down(R);quad(q,L,R,r,l,bank((l[0]+r[0])/2,(l[2]+r[2])/2));}}
 return banks;
}
