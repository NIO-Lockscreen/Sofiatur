// The lakes added by add-lakes.py (OSM multipolygons, each with a flat water level) and the ground round them.
// The ground meets the water along the lake's outline: over a bank before it the ground runs down to the water level, and
// under the water the bottom falls away gently. The bank is four times as wide as the ground there stands above the water
// (16 to SHORE metres), so a high shore slopes down as gently as a low one and a road along it can follow. (Until
// 30 September 2026 the ground dropped to the level inside the outline, a step that the 8 m ground grid cut into a
// saw-tooth shore with walls.) Heights here are raw terrain metres, before the world's vertical exaggeration.
import {fineGround,RELIEF} from './fine-ground.js';
export const SHORE=64;
const BANK=7; // where the ground is surveyed it already runs down to the water as it does: only the last metres are led to the map's shoreline
export function inRing(ring,x,z){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [ax,az]=ring[j],[bx,bz]=ring[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;}return inside;}
export function createLakes(data){
 const terrain=data.terrain,fine=fineGround(terrain);
 const lakes=data.areas.filter(a=>a.level!=null).map(a=>({...a,holes:a.holes||[],box:[Math.min(...a.p.map(v=>v[0])),Math.min(...a.p.map(v=>v[1])),Math.max(...a.p.map(v=>v[0])),Math.max(...a.p.map(v=>v[1]))]}));
 // Every ground and road sample near a lake asks how far the shore is and on which side of it the point lies, a million times while the world is built. Two small indexes give the same
 // answers without going through the whole shore (23 December 2026; half a second of loading less): the edges that cross each row of 8 m, for the side, and for each cell of 16 m the
 // edges that can be the nearest to a point in it, worked out when it is first asked for.
 for(const l of lakes){const E=[];for(const ring of [l.p,...l.holes])for(let i=0,j=ring.length-1;i<ring.length;j=i++)E.push([...ring[j],...ring[i]]);l.shore=E;l.near=new Map();l.rows=new Map();
  for(const e of E){const [,az,,bz]=e;for(let k=Math.floor(Math.min(az,bz)/8);k<=Math.floor(Math.max(az,bz)/8);k++){if(!l.rows.has(k))l.rows.set(k,[]);l.rows.get(k).push(e);}}}
 // In the water: inside the shore and not on an island (an island's shore counts once more).
 function wet(l,x,z){let inside=false;for(const [ax,az,bx,bz] of l.rows.get(Math.floor(z/8))||[])if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;return inside;}
 function lakeAt(x,z){for(const l of lakes)if(x>l.box[0]&&x<l.box[2]&&z>l.box[1]&&z<l.box[3]&&wet(l,x,z))return l;return null;}
 const toEdge=([ax,az,bx,bz],x,z)=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-t*dx,z-az-t*dz);};
 function shoreDistance(l,x,z){const i=Math.floor(x/16),j=Math.floor(z/16),k=i*65536+j;let some=l.near.get(k);
  if(!some){const d=l.shore.map(e=>toEdge(e,16*i+8,16*j+8)),reach=Math.min(...d)+22.7;some=l.shore.filter((_,n)=>d[n]<=reach);l.near.set(k,some);} // 22.7: the cell's own diagonal, there and back
  let d=Infinity;for(const e of some)d=Math.min(d,toEdge(e,x,z));return d;}
 // The 40 m terrain and, round the start, what the survey found between its points (fine-ground.js).
 function gridHeight(x,z){return fine&&fine.inside(x,z)?coarse(x,z)+fine.detail(x,z)/RELIEF:coarse(x,z);}
 function coarse(x,z){const a=Math.max(0,Math.min(terrain.nx-1.001,(x-terrain.x0)/terrain.step)),b=Math.max(0,Math.min(terrain.nz-1.001,(z-terrain.z0)/terrain.step)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,h=terrain.heights;return (h[j*terrain.nx+i]*(1-u)+h[j*terrain.nx+i+1]*u)*(1-v)+(h[(j+1)*terrain.nx+i]*(1-u)+h[(j+1)*terrain.nx+i+1]*u)*v;}
 function rawHeight(x,z){const g=gridHeight(x,z);
  for(const l of lakes){if(x<l.box[0]-SHORE||x>l.box[2]+SHORE||z<l.box[1]-SHORE||z>l.box[3]+SHORE)continue;const d=shoreDistance(l,x,z);
   if(wet(l,x,z))return l.level-Math.min(2.5,.05+d*.06); // the lake bottom
   // The bank; where the ground beside the lake lies below the water (the outlet, or noise in the terrain tiles) it dips away from the shore instead.
   let bank=Math.min(SHORE,Math.max(16,Math.abs(g-l.level)*4));if(fine)bank+=(BANK-bank)*fine.weight(x,z);if(d<bank){const s=d/bank,k=s*s*(3-2*s);return l.level+(g<l.level?g-l.level:Math.max(.5,g-l.level))*k;}}
  return g;}
 // The big duck's circle on Lianvannet (duck.js, world.js): radius R, as near the turning circle at the end of Vetle
 // Vislies veg (data.lakeside) as leaves 10 m of open water round it. Null without the lake or the turning circle.
 function duckCircle(R=13){const at=data.lakeside&&data.nodes[data.lakeside],lake=at&&lakes.find(l=>l.name==='Lianvannet');if(!lake)return null;let best=null;
  for(let dx=-120;dx<=120;dx+=4)for(let dz=-120;dz<=120;dz+=4){const x=at[0]+dx,z=at[1]+dz,d=Math.hypot(dx,dz);if(best&&d>=best.d||lakeAt(x,z)!==lake||shoreDistance(lake,x,z)<R+10)continue;best={x,z,d};}
  return best&&{lake,centre:[best.x,best.z],R};}
 return {lakes,lakeAt,shoreDistance,gridHeight,rawHeight,duckCircle};
}
