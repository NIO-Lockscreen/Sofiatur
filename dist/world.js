import {createHouses} from './houses.js';
import {createJunctionBuildings} from './junction-buildings.js';
import {roadWidth} from './transit-geometry.js';
import {createRoadSurface} from './road-surface.js';
import {createET5} from './car-model.js';
import {createCat} from './cat-model.js';
import {createDog,createRideDuck,createUnicorn,createTRex,createPig} from './rides.js';
import {createRocket,createFireTruck,createBalloon} from './machines.js';
import {BLANKETS,saddleUp} from './ride-kit.js';
import {createRider} from './riding.js';
import {mergeRide} from './merge.js';
import {createGirlModel} from './girl.js';
import {createSpider} from './spider.js';
import {createBubbles} from './bubbles.js';
import {createDuck} from './duck.js';
import {createLakes,inRing} from './lakes.js';
import {addMunkvoll,addTransit,addMunkvollDetails,addFuelCanopy} from './munkvoll.js';
import {createTrafficLights} from './traffic-lights.js';
import {createRainbowTrail} from './rainbow-trail.js';
import {createBoy} from './boy.js';
import {createDuckRunner,createDucklingRunner} from './duck-runner.js';
import {addLandmark,addLandmarkGround} from './landmarks.js';
import {buildingStyles,addKiwi} from './building-details.js';
import {addDalgardSchool,addSportsGrounds,addDalgardDetails} from './dalgard.js';
import {addStavset,addStavsetDetails,addBridges} from './stavset.js';
import {addStreetDetails,indexStreetDetails} from './street-details.js';
import {createFarShadows} from './far-shadows.js';
import {createLook,createGround,createRoadPainter,ROAD,WATER,RENDER} from './look.js';
import {addFootbridges} from './footbridges.js';
import {addLudvig} from './ludvig.js';
import {createSeeThrough} from './see-through.js';
import {addRoadside} from './roadside.js';
import {drawTerraces} from './terraces.js';
import {createSchoolyard} from './schoolyard.js';
import {createCameraControls} from './camera-controls.js';
import {SoftwareRenderer} from './software-renderer.js';
import {createRoadStars} from './road-stars.js';
import {createPuffs} from './puffs.js';
import {createMeadow} from './meadow.js';
import {createGulls} from './gulls.js';
import {santaSeason} from './santa-hat.js';
import {BARE,PLOUGHED,TRODDEN,bareOf,snowCover,woven,teachSnow,teachTrees,teachNear,createSnowfall} from './winter.js';
import {createBanks,createPlough,groundTaken} from './snow-banks.js';
import {createCarHat,standsRound} from './car-hat.js';
import {createWelcomeKids} from './welcome-kids.js';
import {createBodyMotion} from './body-motion.js';
import {flatNormals} from './merge.js';
import * as T from './vendor/three.js';
export { T };
export function createWorld(canvas, data) {
 const terrain=data.terrain;
 const verticalExaggeration=1.45,verticalDatum=160;
 // Lakes lie flat at their level, and the ground runs down to the water along their outline (lakes.js).
 const {lakes,lakeAt,shoreDistance,rawHeight,duckCircle}=createLakes(data);
 function terrainHeight(x,z){return verticalDatum+(rawHeight(x,z)-verticalDatum)*verticalExaggeration;}
 // The road is built on the plain terrain; the ground everything else stands on is lowered wherever it would poke through a road.
 const roadSurface=createRoadSurface(data.roads,terrainHeight,data);
 function height(x,z){return terrainHeight(x,z)+roadSurface.lowerAt(x,z);}
 // look.js: fog, sun and sky light, the sky with clouds and hills, the water and the world's material (the look of the world is decided there).
 const scene=new T.Scene(),mood=createLook({T,scene});
 // Small procedural sky/ground reflection map keeps the black sedan's curvature readable on mobile, without an external HDR download or a mirror-render pass.
 scene.environment=mood.environment();
 const FOV=51,camera=new T.PerspectiveCamera(FOV,1,.2,1700);let fov=FOV;
 const orbit=createCameraControls(canvas);
 let renderer; const supported=!!document.createElement('canvas').getContext('webgl2'); if(supported){renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}else{renderer=new SoftwareRenderer(canvas);console.info('WebGL unavailable: using software 3D renderer');}
 mood.configureRenderer(renderer);if(!supported)mood.sky.group.visible=false; // the software rasteriser draws no sky; water is see-through, which it skips, so the lake bed shows
 const staticMaterial=mood.staticMaterial;
 const buckets=new Map();const colorCache=new Map();
 function col(c){if(!colorCache.has(c)){const k=new T.Color(c);k.bare=bareOf(c);colorCache.set(c,k);}return colorCache.get(c);}
 function bucket(x,z){const i=Math.floor(x/160),j=Math.floor(z/160),k=i*4096+j;let b=buckets.get(k);if(!b){b={x:i*160+80,z:j*160+80,p:new Float32Array(2304),c:new Float32Array(2304),n:0};buckets.set(k,b);}return b;}
 // See-through buildings (see-through.js): while a building is drawn (drawing: its id), the triangles that stand up off the ground go to the chunk's
 // building twin, with the id per triangle (d), so the building can fade out when it is in the camera's way.
 const seeThrough=supported?createSeeThrough({T,base:staticMaterial}):null;let drawing=0;
 function twin(b){return b.twin||(b.twin={x:b.x,z:b.z,p:new Float32Array(2304),c:new Float32Array(2304),d:new Uint16Array(256),n:0,ids:new Set()});}
 function into(b,a,c,d){if(!drawing||!seeThrough.claim(drawing,a,c,d,height((a[0]+c[0]+d[0])/3,(a[2]+c[2]+d[2])/3)))return b;const t=twin(b);t.ids.add(drawing);return t;}
 function grow(b){const p=new Float32Array(b.p.length*2),q=new Float32Array(b.p.length*2);p.set(b.p);q.set(b.c);b.p=p;b.c=q;if(b.d){const d=new Uint16Array(b.d.length*2);d.set(b.d);b.d=d;}if(b.s){const s=new Uint8Array(b.p.length/9);s.set(b.s);b.s=s;}}
 // soft: while the roads are laid, the triangles are marked (b.s) to take light as one even surface (merge.js flatNormals), not each as its own facet: where roads meet, the asphalt
 // is a fan of long thin triangles, and with a normal each it looked like a patchwork (23 December 2026).
 let soft=0;const mark=(b,n)=>{if(!b.s)b.s=new Uint8Array(b.p.length/9);b.s[n]=soft;};
 // Where no snow lies, or little (winter.js): on roads and what is painted on them, on paths and yards. b.w holds, for those triangles, how much is kept away; it stays beside the chunk
 // until December needs it. What stands up in a building takes all the snow there is, whatever its colour. bare: the same for the triangles with a colour per corner.
 let bare=0;const sweep=(b,n,k)=>{if(!b.w||b.w.length<=n){const w=new Uint8Array(b.p.length/9);if(b.w)w.set(b.w);b.w=w;}b.w[n]=k;};
 // Chunks collect straight into growing Float32Arrays: about half the memory of plain arrays and no conversion afterwards.
 function tri(b,a,c,d,colour){b=into(b,a,c,d);let n=b.n;if(n+9>b.p.length)grow(b);const q=col(colour);if(b.d)b.d[n/9]=drawing;else if(q.bare)sweep(b,n/9,q.bare);if(soft)mark(b,n/9);const p=b.p,cc=b.c;
  p[n]=a[0];p[n+1]=a[1];p[n+2]=a[2];p[n+3]=c[0];p[n+4]=c[1];p[n+5]=c[2];p[n+6]=d[0];p[n+7]=d[1];p[n+8]=d[2];
  for(let i=n;i<n+9;i+=3){cc[i]=q.r;cc[i+1]=q.g;cc[i+2]=q.b;}b.n=n+9;}
 function quad(b,a,c,d,e,colour){tri(b,a,c,d,colour);tri(b,a,d,e,colour);}
 // A triangle with a colour per corner: k holds linear r,g,b triples, i/j/l pick the corners' colours (the ground and the road surface are painted this way).
 function triV(b,a,c,d,k,i,j,l){b=into(b,a,c,d);let n=b.n;if(n+9>b.p.length)grow(b);if(b.d)b.d[n/9]=drawing;if(bare)sweep(b,n/9,bare);if(soft)mark(b,n/9);const p=b.p,cc=b.c;
  p[n]=a[0];p[n+1]=a[1];p[n+2]=a[2];p[n+3]=c[0];p[n+4]=c[1];p[n+5]=c[2];p[n+6]=d[0];p[n+7]=d[1];p[n+8]=d[2];
  cc[n]=k[3*i];cc[n+1]=k[3*i+1];cc[n+2]=k[3*i+2];cc[n+3]=k[3*j];cc[n+4]=k[3*j+1];cc[n+5]=k[3*j+2];cc[n+6]=k[3*l];cc[n+7]=k[3*l+1];cc[n+8]=k[3*l+2];b.n=n+9;}
 function box(b,cx,cy,cz,wx,wy,wz,colour,angle=0){let pts=[];for(let y of [-.5,.5])for(let z of [-.5,.5])for(let x of [-.5,.5])pts.push([cx+x*wx*Math.cos(angle)+z*wz*Math.sin(angle),cy+y*wy,cz-x*wx*Math.sin(angle)+z*wz*Math.cos(angle)]);for(let f of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])quad(b,...f.map(i=>pts[i]),colour);}
 function groundPoly(poly,colour,lift=.07){if(poly.length<3)return;let p=poly.slice();if(p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();const shapes=p.map(v=>new T.Vector2(v[0],v[1]));for(const f of T.ShapeUtils.triangulateShape(shapes,[])){const vertices=f.map(i=>[p[i][0],height(...p[i])+lift,p[i][1]]);tri(bucket(vertices[0][0],vertices[0][2]),...vertices,colour);}}
 // A paved yard, a car park or a painted line lies on the ground as it is drawn, cut along its creases (road-surface.js onGround, 22 December 2026). groundPoly above only knows
 // the height at its corners: on uneven ground the tram depot's yard hung up to 2.8 m over the rails in it, and grass showed through the car parks at Stavset.
 // colour: one, or a function of the middle of each triangle of the outline.
 // under: it passes under the roads (carPark). Returns the number of triangles.
 function pavedPoly(poly,colour,lift=.07,holes=[],under=false){let p=poly.slice(),n=0;if(p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();const shades=new Map();
  if(under){roadSurface.carPark(T,p,lift,(a,b,c)=>{n++;tri(bucket(a[0],a[2]),a,b,c,colour);});return n;}
  roadSurface.onGround(T,p,holes,(a,b,c,part)=>{let k=colour;if(typeof colour==='function'){k=shades.get(part);if(!k)shades.set(part,k=colour((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3));}for(const v of [a,b,c])if(!v.up){v[1]+=lift;v.up=true;}n++;tri(bucket(a[0],a[2]),a,b,c,k);});return n;}
 function ribbon(points,width,colour,lift=.13,ground=height){for(let j=0;j<points.length-1;j++){let a=points[j],b=points[j+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.01)continue;let dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;for(let d=0;d<len;d+=8){let e=Math.min(len,d+8),ax=a[0]+d*dx,az=a[1]+d*dz,bx=a[0]+e*dx,bz=a[1]+e*dz;quad(bucket(ax,az),[ax-dz*width/2,ground(ax-dz*width/2,az+dx*width/2)+lift,az+dx*width/2],[ax+dz*width/2,ground(ax+dz*width/2,az-dx*width/2)+lift,az-dx*width/2],[bx+dz*width/2,ground(bx+dz*width/2,bz-dx*width/2)+lift,bz-dx*width/2],[bx-dz*width/2,ground(bx-dz*width/2,bz+dx*width/2)+lift,bz+dx*width/2],colour);}}}
 // Terrain uses the same interpolated DTM surface as roads and the car.
 let seed=42;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
 // Each grid vertex is looked up once (four cells share it), as the road surface has it: the terrain there less how far the road lowered it.
 const groundStep=8,gxn=Math.round((terrain.nx-1)*terrain.step/groundStep),gzn=Math.round((terrain.nz-1)*terrain.step/groundStep),gh=new Float32Array((gxn+1)*(gzn+1));
 for(let j=0;j<=gzn;j++)for(let i=0;i<=gxn;i++)gh[j*(gxn+1)+i]=roadSurface.meshAt(terrain.x0+i*groundStep,terrain.z0+j*groundStep);
 // The ground is painted per vertex (look.js): lawn where people live, rough meadow and forest floor where they do not, rock on steep
 // ground, noise, darker at the foot of buildings, a lake bed coloured by depth. The diagonal of each cell is the one the road surface lowers the ground for.
 const waterY=l=>verticalDatum+(l.level-verticalDatum)*verticalExaggeration+.12;
 const ground=createGround({data,gh,nx:gxn+1,nz:gzn+1,step:groundStep,x0:terrain.x0,z0:terrain.z0,lakes,shoreDistance,waterY}),gv=ground.colours;
 // The lie of the land at the grid's corners, before the roads were cut into it: the ground takes most of its light from this, so a hillside is one soft slope and not a heap of facets.
 const slopes=new Float32Array(2*gh.length);{const h=new Float32Array(gh.length);for(let j=0;j<=gzn;j++)for(let i=0;i<=gxn;i++)h[j*(gxn+1)+i]=terrainHeight(terrain.x0+i*groundStep,terrain.z0+j*groundStep);
  for(let j=0;j<=gzn;j++)for(let i=0;i<=gxn;i++){const a=Math.max(0,i-1),b=Math.min(gxn,i+1),c=Math.max(0,j-1),d=Math.min(gzn,j+1),k=j*(gxn+1);slopes[2*(k+i)]=(h[k+b]-h[k+a])/((b-a)*groundStep);slopes[2*(k+i)+1]=(h[d*(gxn+1)+i]-h[c*(gxn+1)+i])/((d-c)*groundStep);}}
 // Round the start the mesh is finer (fine-ground.js): its own slopes, one per point, the mean of the triangles round it.
 const fine=roadSurface.fine,fineSlopes=fine?new Float32Array(2*fine.count):null;
 if(fine){const w=new Float32Array(fine.count),y=Float32Array.from({length:fine.count},(_,k)=>roadSurface.finePoint(k)),X=fine.px,Z=fine.pz;
  for(let j=0;j<fine.n;j++)for(let i=0;i<fine.n;i++)fine.cell(i,j,(a,b,c)=>{const ux=X[b]-X[a],uz=Z[b]-Z[a],vx=X[c]-X[a],vz=Z[c]-Z[a],A=ux*vz-uz*vx,p=y[b]-y[a],q=y[c]-y[a],gx=p*vz-q*uz,gz=q*ux-p*vx;for(const k of [a,b,c]){fineSlopes[2*k]+=gx;fineSlopes[2*k+1]+=gz;w[k]+=A;}});
  for(let k=0;k<fine.count;k++){fineSlopes[2*k]/=w[k]||1;fineSlopes[2*k+1]/=w[k]||1;}}
 const under=new Float64Array(6);
 function lean(x,z,out){if(fine&&fine.locate(x,z,under)){for(let n=0;n<2;n++)out[n]=fineSlopes[2*under[0]+n]*under[3]+fineSlopes[2*under[1]+n]*under[4]+fineSlopes[2*under[2]+n]*under[5];return;}
  const u=Math.min(gxn-.001,Math.max(0,(x-terrain.x0)/groundStep)),v=Math.min(gzn-.001,Math.max(0,(z-terrain.z0)/groundStep)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=2*(j*(gxn+1)+i),q=k+2*(gxn+1);
  for(let n=0;n<2;n++)out[n]=(slopes[k+n]*(1-a)+slopes[k+2+n]*a)*(1-b)+(slopes[q+n]*(1-a)+slopes[q+2+n]*a)*b;}
 soft=2;
 // The bed of a lake keeps its colour in winter: there is water over it,
 const bed=(x,z,a,b,c)=>{const l=lakeAt(x,z);bare=!l||Math.max(a,b,c)>=waterY(l)+.05?0:Math.min(a,b,c)<waterY(l)-1.4?BARE:TRODDEN;}; // and where it is shallow a rim of ice shows through it
 const tints=fine?new Float32Array(3*fine.count).fill(-1):null,tint=([x,z,,k])=>{if(tints[3*k]<0){const c=ground.between(x,z,Math.hypot(fineSlopes[2*k],fineSlopes[2*k+1]),[0,0,0]);tints[3*k]=c[0];tints[3*k+1]=c[1];tints[3*k+2]=c[2];}return k;};
 for(let j=0;j<gzn;j++)for(let i=0;i<gxn;i++){const x=terrain.x0+i*groundStep,z=terrain.z0+j*groundStep,s=groundStep,k=j*(gxn+1)+i,b=bucket(x,z);if(roadSurface.fineCell(i,j,(p,q,r)=>{bed((p[0]+q[0]+r[0])/3,(p[1]+q[1]+r[1])/3,p[2],q[2],r[2]);triV(b,[p[0],p[2],p[1]],[q[0],q[2],q[1]],[r[0],r[2],r[1]],tints,tint(p),tint(q),tint(r));}))continue;
  const A=[x,gh[k],z],B=[x+s,gh[k+1],z],C=[x+s,gh[k+gxn+2],z+s],D=[x,gh[k+gxn+1],z+s];bed(x+s*.67,z+s*.33,A[1],B[1],C[1]);triV(b,A,B,C,gv,k,k+1,k+gxn+2);bed(x+s*.33,z+s*.67,A[1],C[1],D[1]);triV(b,A,C,D,gv,k,k+gxn+2,k+gxn+1);}
 soft=0;bare=0;

 for(const a of data.areas)if(a.type==='water'&&a.level==null)groundPoly(a.p,WATER.pond,.09);
 // Lake surfaces are flat, a little above the ground where it meets them at the shore, with holes for the islands. They are one see-through mesh
 // (look.js) over the lake bed, which is coloured by depth, so the water is light at the shore and deep blue further out.
 const waterTriangles=[];
 for(const l of lakes){const y=waterY(l),all=[...l.p,...l.holes.flat()];
  for(const f of T.ShapeUtils.triangulateShape(l.p.map(v=>new T.Vector2(...v)),l.holes.map(h=>h.map(v=>new T.Vector2(...v)))))for(const i of f)waterTriangles.push(all[i][0],y,all[i][1]);}
 if(waterTriangles.length)scene.add(mood.water.build(waterTriangles));
 // The big duck (duck.js) swims round its circle on Lianvannet by the turning circle at the end of Vetle Vislies veg
 // (lakes.js duckCircle); the car stops there and the camera turns to it (game.js). It rises out of the lake the first
 // time the car comes within 140 m of it, and stays for the rest of the visit.
 const duck=(()=>{const circle=duckCircle();if(!circle)return null;const model=createDuck(T);model.group.visible=false;scene.add(model.group);
  return {model,centre:circle.centre,R:circle.R,y:waterY(circle.lake),angle:0,rise:0,shown:false};})();
 function updateDuck(dt,pos,time){
  if(!duck)return;if(!duck.shown&&Math.hypot(pos.x-duck.centre[0],pos.z-duck.centre[1])<140)duck.shown=true;if(!duck.shown)return;
  duck.rise=Math.min(1,duck.rise+dt/1.8);duck.angle+=dt*2.2/duck.R;const a=duck.angle,g=duck.model.group,r=duck.rise,pop=1+2.7*(r-1)**3+1.7*(r-1)**2; // rises with a little overshoot
  g.visible=true;g.position.set(duck.centre[0]+Math.cos(a)*duck.R,duck.y-(1-r)*4,duck.centre[1]+Math.sin(a)*duck.R);g.rotation.y=Math.atan2(Math.sin(a),-Math.cos(a));g.scale.setScalar(1.4*Math.max(.01,pop));
  duck.model.update(dt,time);
 }
 // A tap on it (22 December 2026): it quacks with its bill, and every other time it beats its wings, flies up and lands with a splash.
 let tricks=0;function duckTrick(){if(!duck?.shown||duck.model.flying)return;duck.model.quack();if(tricks++%2)duck.model.leap(()=>{const p=duck.model.group.position;puffs.splash(p.x,p.y,p.z,4);});}
 const gravel=new Set(data.roads.filter(road=>['gravel','compacted','unpaved'].includes(road.surface)||(road.name==='Herlofsons veg'&&road.p.some(p=>Math.hypot(p[0],p[1])<58))));
 // Asphalt, kerb band, island grass, verge and steep faces get their colour per corner (look.js); the verges take the colour of the ground beside them.
 const va=[0,0,0],vb=[0,0,0],vc=[0,0,0],vd=[0,0,0],roadCol=new Float32Array(12),paintRoad=createRoadPainter(ground,{roads:data.roads,gravel,width:roadWidth});
 // Where a gravel road meets asphalt the one goes over into the other in a ragged edge of a few metres: the pieces there are cut small, for the colours of their corners alone.
 const blend=(b,p,q,r,road)=>{const e=(u,v)=>(u[0]-v[0])**2+(u[2]-v[2])**2,l=[e(p,q),e(q,r),e(r,p)],m=Math.max(...l);
  if(m>1.7){const [u,v,w]=m===l[0]?[p,q,r]:m===l[1]?[q,r,p]:[r,p,q],h=[(u[0]+v[0])/2,(u[1]+v[1])/2,(u[2]+v[2])/2];blend(b,u,h,w,road);blend(b,h,v,w,road);return;}
  const c=[...p,...q,...r];paintRoad(0,gravel.has(road),3,c,roadCol,road);triV(b,p,q,r,roadCol,0,1,2);};
 // A piece of kerb with nothing but road round it, where two carriageways run into each other, is ploughed with them, as is a steep piece of a junction (class 4): both were white wedges in
 // the road. A kerb with the verge on one side, or the corner of one, keeps its snow. (A kerb's band goes in under the asphalt, so its middle says nothing; its edges do.)
 const onTop=(x,z,y)=>{const a=roadSurface.asphaltAt(x,z,y);return a!==null&&a>(roadSurface.heightAt(x,z,y)??-1e9)-.012;}; // asphalt, and not the lane that runs on below a roundabout's island
 const between=(n,c)=>{for(let i=0;i<n;i++){const a=3*i,b=3*((i+1)%n),dx=c[b]-c[a],dz=c[b+2]-c[a+2],l=Math.hypot(dx,dz);if(l<.05)continue;const x=(c[a]+c[b])/2,y=(c[a+1]+c[b+1])/2,z=(c[a+2]+c[b+2])/2,k=(i+2)%n,s=((c[3*k]-x)*-dz+(c[3*k+2]-z)*dx>0?-1:1)/l;
   if(roadSurface.asphaltAt(x+dz*s*.25,z-dx*s*.25,y)===null&&roadSurface.heightAt(x-dz*s*.3,z+dx*s*.3)===null)return false;}
  const D=n>3?9:6,far=(i,j)=>Math.max(3,Math.min(24,Math.ceil(Math.hypot(c[i]-c[j],c[i+2]-c[j+2])/.45))),U=far(0,3),V=Math.max(far(0,D),far(3,6));for(let i=0;i<U;i++)for(let j=0;j<V;j++){const u=(i+.5)/U,v=(j+.5)/V,q=i=>(1-u)*((1-v)*c[i]+v*c[D+i])+u*((1-v)*c[3+i]+v*c[6+i]),x=q(0),y=q(1),z=q(2);if(y<roadSurface.heightAt(x,z,y)-.012)continue; // what is seen of it has asphalt within a metre on both sides
    const hit=(a,b)=>[.3,.6,.95].some(d=>onTop(x+a*d,z+b*d,y));if(![[1,0],[.71,.71],[0,1],[-.71,.71]].some(([a,b])=>hit(a,b)&&hit(-a,-b)))return false;}
  return true;};
 roadSurface.paint((cls,road,n,c,flip)=>{const b=bucket(c[0],c[2]);soft=cls===0||cls===1?1:cls===3?2:0;bare=cls===0||cls===4||cls===1&&between(n,c)?PLOUGHED:0;va[0]=c[0];va[1]=c[1];va[2]=c[2];vb[0]=c[3];vb[1]=c[4];vb[2]=c[5];vc[0]=c[6];vc[1]=c[7];vc[2]=c[8];if(n>3){vd[0]=c[9];vd[1]=c[10];vd[2]=c[11];}
  if(cls===0&&paintRoad.mixed(n,c,road)){if(n===3)blend(b,va,vb,vc,road);else if(flip){blend(b,vb,vc,vd,road);blend(b,vb,vd,va,road);}else{blend(b,va,vb,vc,road);blend(b,va,vc,vd,road);}return;}
  paintRoad(cls,cls===0&&gravel.has(road),n,c,roadCol,road);
  if(n===3)triV(b,va,vb,vc,roadCol,0,1,2);else if(flip){triV(b,vb,vc,vd,roadCol,1,2,3);triV(b,vb,vd,va,roadCol,1,3,0);}else{triV(b,va,vb,vc,roadCol,0,1,2);triV(b,va,vc,vd,roadCol,0,2,3);}});soft=0;bare=0;
 // Lane lines sit on the drawn road in pieces of 1.5 m, so they neither float above nor sink into it.
 for(const d of roadSurface.dashes)quad(bucket(d[0][0],d[0][2]),...d,ROAD.dash);for(const d of roadSurface.edgeLines||[])quad(bucket(d[0][0],d[0][2]),...d,'#f1f1e8');
 // The car rides 8 cm above the drawn road (wheel bottoms on the asphalt), on terrain elsewhere.
 const roadTop=(x,z)=>roadSurface.heightAt(x,z)??height(x,z)+.39,carHeight=(x,z)=>roadTop(x,z)+.08;
 // The way the camera looks at the duck from behind the car on the turning circle: no tree is planted in it that would hide her (trees.js; 23 December 2026: the real spruces do).
 const duckView=duck&&(()=>{const [x,z]=data.nodes[data.lakeside],dx=duck.centre[0]-x,dz=duck.centre[1]-z,l=Math.hypot(dx,dz);return {from:[x-dx/l*17,roadTop(x,z)+7.5,z-dz/l*17],to:[duck.centre[0],duck.y,duck.centre[1]],half:[4,duck.R+2]};})();
 // Trees, bus stops and the like keep clear of the smoothed centre lines.
 const roadSegments=roadSurface.geometry.roadSegments();
 addTransit({T,scene,data,height,bucket,quad,box,groundPoly:pavedPoly,ribbon,roadSegments});
 const junctionBuildings=createJunctionBuildings(data);
 const houseBounds=[[1775,101,1810.5,124], // the gravel yard at Bøckmans veg 102 (ludvig.js): no trees on it
  [-22,-16,16,16],[1798,226,1861,268],[1790,270,1850,337],[1450,169,1648,285]];
 // Pitches, the running track and car parks at Dalgård: drawn on the ground and kept free of trees.
 houseBounds.push(...addSportsGrounds({T,data,height,bucket,tri,box,ribbon,pave:pavedPoly}));
 const houses=createHouses({T,scene,data,height,bucket,tri,quad,box,groundPoly,junctionBuildings,buildingStyles,groundColour:ground.sample,onRoad:(x,z)=>roadSurface.heightAt(x,z)!==null,surveyed:(x,z)=>roadSurface.fine?.weight(x,z)??0});
const wallBase=new Map(); // Wall base and height per footprint, for details added after the loop.
 for(const building of data.buildings){let p=building.p.slice(0,-1);if(p.length<3)continue;let cx=p.reduce((a,b)=>a+b[0],0)/p.length,cz=p.reduce((a,b)=>a+b[1],0)/p.length;
 let area=0;for(let i=0;i<p.length;i++)area+=p[i][0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*p[i][1];area=Math.abs(area/2);if(area<4)continue;
 drawing=seeThrough?seeThrough.add(p):0; // what this building draws can fade out (see-through.js)
 const landmark=addMunkvoll({T,scene,data,building,height,bucket,tri,quad,box})||addFuelCanopy({T,scene,building,height,bucket,tri,quad,box,groundPoly:pavedPoly})||addLandmark({T,scene,building,height,bucket,tri,quad,box})||addDalgardSchool({T,scene,data,building,height,bucket,tri,quad,box,groundPoly:pavedPoly})||addStavset({T,scene,data,building,height,bucket,tri,quad,box});if(landmark){houseBounds.push(landmark.bounds);continue;}
 if(String(building.id)==='526443228'){const result=addKiwi({T,scene,building,height,bucket,tri,quad,box,groundPoly:pavedPoly,ribbon});houseBounds.push(result.bounds);continue;}
 // Roofs without walls (building=roof: fuel canopies, bicycle and bus shelters) stand on posts at their corners.
 if(building.t.building==='roof'){const hs=p.map(v=>height(...v)),y=Math.max(...hs),top=y+(parseFloat(building.t.height)||(area>60?4.8:2.4)),b=bucket(cx,cz);
  for(const f of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(...v)),[])){tri(b,...f.map(i=>[p[i][0],top,p[i][1]]),'#e6e8e4');tri(b,...f.map(i=>[p[i][0],top-.4,p[i][1]]),'#cfd2cd');}
  for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];quad(b,[a[0],top-.4,a[1]],[c[0],top-.4,c[1]],[c[0],top,c[1]],[a[0],top,a[1]],'#d7dad5');const x=a[0]+(cx-a[0])*.12,z=a[1]+(cz-a[1])*.12;box(b,x,(height(x,z)+top)/2,z,.22,top-height(x,z),.22,'#9aa0a2');}
  houseBounds.push([Math.min(...p.map(v=>v[0]))-1,Math.min(...p.map(v=>v[1]))-1,Math.max(...p.map(v=>v[0]))+1,Math.max(...p.map(v=>v[1]))+1]);continue;}
 // Ordinary buildings (houses.js): walls, plinth, cladding, windows, doors, roof with eaves, chimney, balcony or veranda.
 houses.add({building,p,cx,cz,area,wallBase,houseBounds});
 }
 drawing=0;
 function insideFootprint(poly,x,z){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,az]=poly[j],[bx,bz]=poly[i];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;}return inside;}
 function distanceSegment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);}
 // A spatial index keeps decorative trees away from real roads and buildings.
 const obstacles=new Map();function index(x,z,val){let k=Math.floor(x/40)+','+Math.floor(z/40);if(!obstacles.has(k))obstacles.set(k,[]);obstacles.get(k).push(val);}
 for(const r of roadSegments){const [a,b]=r;let len=Math.hypot(a[0]-b[0],a[1]-b[1]);for(let d=0;d<=len;d+=15){let t=len?d/len:0;index(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,{road:r});}index(b[0],b[1],{road:r});}
 for(const b of houseBounds)for(let x=Math.floor(b[0]/40)*40;x<=b[2];x+=40)for(let z=Math.floor(b[1]/40)*40;z<=b[3];z+=40)index(x,z,{house:b});
 function clear(x,z,margin=4){if(lakeAt(x,z))return false;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){let a=obstacles.get((Math.floor(x/40)+dx)+','+(Math.floor(z/40)+dz))||[];for(const o of a){if(o.road&&distanceSegment(x,z,o.road[0],o.road[1])<o.road[2]/2+margin)return false;if(o.house&&x>o.house[0]&&x<o.house[2]&&z>o.house[1]&&z<o.house[3])return false;}}return true;}
 function cone(b,x,y,z,r,h,c,sides=7){for(let i=0;i<sides;i++){let a=i/sides*Math.PI*2,a2=(i+1)/sides*Math.PI*2;tri(b,[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(a2)*r,y,z+Math.sin(a2)*r],[x,y+h,z],c);}}
 addLandmarkGround({height,bucket,quad,box,groundPoly:pavedPoly,ribbon});
 addMunkvollDetails({T,scene,data,wallBase,height,bucket,quad,box});
 addDalgardDetails({T,scene,data,wallBase,bucket,quad,box});
 addStavsetDetails({T,scene,data,wallBase,height,ground:roadSurface.groundTop,bucket,quad,box,ribbon,pave:pavedPoly});addBridges({data,roadTop,roadWidth,bucket,quad,box,height,geometry:roadSurface.geometry});
 // Bøckmans veg 102 (ludvig.js): the gravel yard in front of the houses, the earth bed and the dark timber terrace of 102C-D, from the photos.
 addLudvig({data,wallBase,ground:roadSurface.groundTop,bucket,quad,box,onRoad:(x,z)=>roadSurface.heightAt(x,z)!==null});
 // Street details (gangfelt, haitenner, islands, sidewalks, lamps...): the paths and roundabout islands keep the trees off them.
 const street=addStreetDetails({T,scene,data,height,roadTop,bucket,quad,tri,box,ribbon,groundPoly,segments:roadSegments,ground:roadSurface.groundTop,surfaceAt:(x,z)=>roadSurface.heightAt(x,z),asphaltAt:roadSurface.asphaltAt,lakeAt,groundColour:ground.sample,turning:roadSurface.turning});indexStreetDetails(street,index);
 // Footbridges and underpasses (footbridges.js): decks over the roads, dips under them cut out of the ground mesh drawn above.
 addFootbridges({data,surface:roadSurface,bucket,quad,box,index,segments:roadSegments});
 // Low plants on the bed by the yard at home. The taller ones round the house stand where the laser survey has them (trees.js).
 const homeShrubs=[[-18.2,-7.4,.9],[-16,-7.6,1.1],[-13.9,-6.9,.9],[-12,-5.4,1.1],[-10.4,-3.4,1],[-9.4,-.9,.9],[-8.6,1.6,1],[-15.6,-5,1],[-13.4,-3.6,1.1],[-11.8,-1.2,1],[-14.9,-2,1],[-10.6,1.8,1.1],[-12.6,1.6,.9],[-9.7,4.4,1]];for(const [x,z,r] of homeShrubs){const b=bucket(x,z),y=height(x,z);const g=new T.IcosahedronGeometry(1,1);g.scale(r,.62*r,.92*r);g.translate(x,y+.3*r,z);const p=g.attributes.position;for(let i=0;i<p.count;i+=3)tri(b,...[0,1,2].map(j=>[p.getX(i+j),p.getY(i+j),p.getZ(i+j)]),['#688845','#5d7f3f','#759650'][Math.floor(Math.abs(x*7+z*3))%3]);g.dispose();}
 // Roadside (roadside.js, data.roadside): fences, hedges, walls, noise barriers, guard rails, driveways, paths, benches, playground equipment, parked cars,
 // pylons, and all the trees (trees.js: five instanced species from OSM, NVDB and AR5 forest types). It keeps the trees off everything it draws.
 // The school grounds (schoolyard.js, data.schoolyard): asphalt yard, playgrounds, court, statue, road signs; roadside.js leaves out what it draws instead (skip).
 const schoolyard=createSchoolyard({T,scene,data,ground:roadSurface.groundTop,roadTop,pave:pavedPoly,bucket,tri,quad,box,ribbon,segments:roadSegments,onSurface:(x,z)=>roadSurface.heightAt(x,z)!==null});
 const snowy=supported&&santaSeason(); // is it winter (winter.js)? The trees are built for the season; everything else is dressed for it further down
 const roadside=addRoadside({T,scene,data,height,pave:pavedPoly,ground:roadSurface.groundTop,roadTop,onSurface:(x,z)=>roadSurface.heightAt(x,z)!==null,bucket,tri,quad,box,segments:roadSegments,index,clear,lakeAt,skip:schoolyard.owns,groundColour:ground.sample,road:(x,z)=>roadSurface.heightAt(x,z),beds:street.beds,view:duckView,winter:snowy});
 if(roadSurface.terraces?.any)drawTerraces({T,walls:roadSurface.terraces.walls,bucket,quad}); // the walls that hold up the terraces round the start (terraces.js)
 const chunks=[],buildingMeshes=[];
 // The chunks hold nearly all the world's geometry (2 October 2026: 225 MB as 32-bit floats). Colours go to the GPU as 8-bit and the flat face normals as
 // 8-bit too (normalised integers), which halves the memory and the upload: about 105 MB. Positions stay 32-bit floats.
 // The normals are worked out in one tight loop (merge.js flatNormals, 22 December 2026) instead of three.js' general one: a second less of loading on an iPad, the same numbers.
 // Later on 23 December 2026 the fourth byte beside the normal became the snow's (winter.js woven), and the game no longer keeps a copy of the two once the graphics card has them: 28 MB less.
 // They are worked out again, from the positions, when the season turns and when the card has lost its memory, as an iPad's may while another app is in front (reweave).
 const weaves=[];
 function packed(g,kinds=null,bare=null,grass=true,keep=true){const p=g.attributes.position.array,c=g.attributes.color.array,C=new Uint8Array(c.length);
  for(let i=0;i<c.length;i++)C[i]=Math.round(Math.min(1,Math.max(0,c[i]))*255);
  // In December the normal and the snow stand together, four bytes a corner; in the other months there is the normal alone, as before.
  const w={on:null,again(on){const N=flatNormals(p,kinds,lean,mood.lights.direction);let a=w.on===on&&w.a;const n=on?woven(N,snowCover(N,bare,kinds,grass,C)):N;if(a){a.array=n;a.needsUpdate=true;return;}
   a=w.a=on?new T.InterleavedBuffer(n,4):new T.BufferAttribute(n,3,true);w.on=on;if(supported)a.onUpload(function(){this.array=null;});
   g.setAttribute('normal',on?new T.InterleavedBufferAttribute(a,3,0,true):a);if(on)g.setAttribute('snow',new T.InterleavedBufferAttribute(a,4,0,true));else g.deleteAttribute('snow');}};
  w.again(snowy);if(keep)weaves.push(w);g.setAttribute('color',new T.BufferAttribute(C,3,true));return w;}
 for(const b of buckets.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(b.p.slice(0,b.n),3));g.setAttribute('color',new T.BufferAttribute(b.c.slice(0,b.n),3));b.p=b.c=null;const bare=b.w?.slice(0,b.n/9)||null;packed(g,b.s?.slice(0,b.n/9)||null,bare);g.computeBoundingSphere();const m=new T.Mesh(g,staticMaterial);m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);chunks.push({mesh:m,x:b.x,z:b.z,bare});
  const t=b.twin;if(!t)continue;const tg=new T.BufferGeometry(),ids=new Uint16Array(t.n/3);for(let i=0;i<ids.length;i++)ids[i]=t.d[Math.floor(i/3)];
  tg.setAttribute('position',new T.BufferAttribute(t.p.slice(0,t.n),3));tg.setAttribute('color',new T.BufferAttribute(t.c.slice(0,t.n),3));tg.setAttribute('buildingId',new T.BufferAttribute(ids,1));t.p=t.c=t.d=null;packed(tg,null,null,false);tg.computeBoundingSphere();
  const tm=new T.Mesh(tg,staticMaterial);tm.name='Bygninger';tm.receiveShadow=true;tm.matrixAutoUpdate=false;tm.updateMatrix();scene.add(tm);chunks.push({mesh:tm,x:t.x,z:t.z});buildingMeshes.push(tm);for(const id of t.ids)seeThrough.attach(id,tm);}
 seeThrough?.index();

 chunks.push(...roadside.chunks);
 // Beyond the sun's own shadow box the houses, the woods and the hills take their shadows from a second, coarse map of what stands still (far-shadows.js, 23 December 2026).
 const far=supported?createFarShadows({T,renderer,direction:mood.lights.direction}):null;
 if(far){for(const c of chunks)far.add(c.mesh);for(const m of new Set([staticMaterial,seeThrough.material,...roadside.chunks.map(c=>c.mesh.material)])){const own=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(shader,r)=>{own.call(m,shader,r);far.teach(shader);};m.customProgramCacheKey=()=>key+'+far';}}
 // The snow (winter.js): the world's materials learn to draw it, but only while there is any.
 let winter=false;const leaves=new Set(roadside.chunks.map(c=>c.mesh.material));for(const m of [staticMaterial,seeThrough?.material,...leaves])if(m){const own=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=(shader,r)=>{own.call(m,shader,r);if(winter)(leaves.has(m)?teachTrees:teachSnow)(shader);};m.customProgramCacheKey=()=>key.call(m)+(winter?'+snow':'');}
 const close=new Map([...leaves].map(m=>{const q=m.clone();q.onBeforeCompile=(shader,r)=>{m.onBeforeCompile(shader,r);teachNear(shader);};q.customProgramCacheKey=()=>m.customProgramCacheKey()+'+near';return [m,q];})); // for the trees the camera is among, in winter
 for(const c of roadside.chunks)c.own=c.mesh.material;
 function label(text,x,z,colour='#164e48',scale=10){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=colour;ctx.beginPath();ctx.roundRect(4,6,504,108,24);ctx.fill();ctx.strokeStyle='#fff5d9';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#fff9e8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 32px sans-serif';ctx.fillText(text,256,61,465);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const mat=new T.SpriteMaterial({map:tex,depthTest:true});const s=new T.Sprite(mat);s.position.set(x,height(x,z)+7,z);s.scale.set(scale,scale/4,1);s.matrixAutoUpdate=false;s.updateMatrix();scene.add(s);return s;}
 const labels=[];labels.push(label('⌂  Hjemme',0,0,'#654d3e',10));for(const l of lakes)if(l.label)labels.push(label('≈  '+l.name,...l.label,'#2f6f96',12));for(const p of data.pois)if(['supermarket','school','kindergarten','fuel','bakery','sports_centre'].includes(p.type))labels.push(label(p.name,p.x,p.z,p.type==='kindergarten'?'#c98938':p.type==='sports_centre'?'#2f5f8a':'#3b6955',p.name.length>19?17:13));
 const goalPos=data.nodes[data.goal];const goalRing=new T.Mesh(new T.TorusGeometry(4,.18,6,48),new T.MeshBasicMaterial({color:'#ffe17a'}));goalRing.rotation.x=Math.PI/2;goalRing.position.set(goalPos[0],height(...goalPos)+.7,goalPos[1]);scene.add(goalRing);labels.push(label('⚑  Her er barnehagen!',...goalPos,'#c58b29',14));
 const trafficLights=createTrafficLights({T,scene,height,data});
 const {car,wheels,hinges,paint,skins,taxi,glow,hover:carHover,brakeLight,stop:stopGlare,seat:carSeat}=createET5(T);scene.add(car);
 // The running cat (the reward for the second trip) rides in the car's group and takes its place: model 'car' or 'cat'.
 // The cat wears the car's skin logos on its flanks (the KIWI logo with the KIWI skin).
 // The dog, the duck and the rocket (rides.js, the rewards for the fifth, sixth and seventh trip) ride in it the same way: model 'dog', 'duck' or 'rocket'.
 // The taxi (5 October 2026) is the car's bodywork with the taxi group on top; the KIWI logos, the taxi group and the hover glow follow rules of their own (showModel).
 const bodywork=[...car.children],skinParts=new Set([...Object.values(skins).flat(),taxi,glow,stopGlare]),logos=Object.fromEntries(Object.entries(skins).map(([k,list])=>[k,list[0].material]));
 // A ride is built the first time it is wanted (22 December 2026; all ten used to be built while the game loaded, and carried along hidden): prepareRide does it ahead of time,
 // while nothing moves. Its still parts are joined (merge.js), the animals get a saddle, and Sofia sits on whatever is driven (riding.js); the spider has always had her (11 November 2026).
 const MAKE={cat:createCat,dog:createDog,duck:createRideDuck,rocket:createRocket,unicorn:createUnicorn,firetruck:createFireTruck,balloon:createBalloon,trex:createTRex,pig:createPig,spider:createSpider},rides={},rider=createRider(T);
 function ride(name){if(rides[name]||!MAKE[name])return rides[name];const r=rides[name]=MAKE[name](T,name==='spider'?{logos,rider:createGirlModel(T)}:{logos});if(BLANKETS[name])r.saddle=saddleUp(T,r.group,name);if(supported)mergeRide(T,r);
  if(name==='balloon')r.seat.add(balloonGirl.group);r.group.visible=false;mount.add(r.group);if(name==='firetruck')paintBeacons();return r;}
 function prepareRide(name){if(rides[name]||!MAKE[name])return;const r=ride(name);if(supported)renderer.compile(r.group,camera,scene);} // its shaders too, so an arrival that unlocks it does not stutter
 // The body on its springs (body-motion.js, 22 December 2026): the bodywork hangs in `chassis` and leans, dips and bounces over the wheels, which stay on the road; the rides
 // hang in `mount` and lean into the turns instead, as a running animal does.
 const chassis=new T.Group(),mount=new T.Group(),motion=createBodyMotion();car.add(chassis,mount);for(const o of bodywork)if(!hinges.includes(o)&&o!==glow)chassis.add(o);
 // An easter egg (5 October 2026): once Sofia has been inside the house, a small girl with brown hair rides in the hot-air balloon's basket (no announcement, not an unlock).
 const balloonGirl=createGirlModel(T);balloonGirl.group.scale.setScalar(1.75);balloonGirl.group.position.x=.5;balloonGirl.group.visible=false;
 function setBalloonGirl(on){balloonGirl.group.visible=!!on;}
 let model='car',skin=null,rainbow=false;
 function showModel(){const drive=model==='car'||model==='taxi',now=drive?null:ride(model);rider.sit(model,drive?carSeat:now.saddle||(model==='balloon'||model==='spider'?null:now.seat));for(const o of bodywork)if(!skinParts.has(o))o.visible=drive;taxi.visible=model==='taxi';for(const [k,list] of Object.entries(skins))for(const m of list)m.visible=drive&&k===skin;for(const [name,r] of Object.entries(rides)){for(const [k,list] of Object.entries(r.skins))for(const m of list)m.visible=k===skin;r.group.visible=model===name;}}
 function setCarSkin(name){skin=name||null;car.userData.skin=skin;taxi.userData.dress(skin);showModel();paintBeacons();}
 // The fire engine's beacons follow the colour chosen (rides.js BEACONS): KIWI green and white, the rainbow round the rainbow.
 function paintBeacons(){rides.firetruck?.beacons(skin==='kiwi'?'kiwi':rainbow?'rainbow':car.userData.colour);}
 function setCarModel(name){model=MAKE[name]||name==='taxi'?name:'car';car.userData.body=model;showModel();}showModel();
 // The horn (the reward for the fourth trip): a little hop, and the ride's own reaction (the T. rex opens its jaws).
 const holdAt=new T.Vector3(),holdQ=new T.Quaternion();
 let hopT=0;function honk(){hopT=.55;rides[model]?.honk?.();}function hop(){hopT=.55;} // hop: a jump for joy on arrival, without the ride's horn face
 // Hover mode (5 October 2026, "Back to the Future"): the wheeled rides (the car, the taxi, the fire engine) fold their wheels flat at their sides (like the DeLorean's) and float; hv eases 0 to 1.
 let hoverOn=false,hv=0;function setHover(on){hoverOn=!!on;}
 // Paint colour (a reward). Black keeps the original deep metallic look; brighter colours are less metallic so they read as colour.
 // 'rainbow' (the reward for the eleventh trip) runs through all the colours in a little over three seconds; update() turns it.
 function setCarColour(hex){rainbow=hex==='rainbow';car.userData.colour=hex;paintBeacons();if(rainbow){paint.metalness=.3;paint.roughness=.28;return;}paint.color.set(hex);const c=paint.color,dark=Math.max(c.r,c.g,c.b)<.06;paint.metalness=dark?.72:.38;paint.roughness=dark?.24:.3;}
 const trail=createRainbowTrail({T,scene}),boy=createBoy({T,scene}),duckRunner=createDuckRunner({T,scene}),duckling=createDucklingRunner({T,scene}),bubbles=createBubbles({T,scene}); // behind the car: the rainbow trail, Ludvig running after it (boy.js), a running duck (duck-runner.js) or soap bubbles (bubbles.js), one at a time
 // What makes the drive feel alive (22 December 2026): stars to sweep up, dust and glitter, tufts and flowers by the road, gulls, and three children waiting at the kindergarten.
 const puffs=createPuffs({T,scene,draw:supported}),stars=createRoadStars({T,scene,line:path=>roadSurface.edgeLine(path,.08),onTake:o=>{puffs.glitter(o.x,o.y,o.z);starTaken?.(o);}});let starTaken=null;
 const still=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches; // no wind in the trees and the grass for those who have asked for less motion
 // In December a Santa hat on the roof, until the wind takes it (car-hat.js).
 const houseAt=(x,z)=>(obstacles.get(Math.floor(x/40)+','+Math.floor(z/40))||[]).some(o=>o.house&&x>o.house[0]&&x<o.house[2]&&z>o.house[1]&&z<o.house[3]);
 const HAT_SEATS={car:{at:[0,1.45,.02],size:.5},taxi:{at:[0,1.84,.58],size:.42},firetruck:{at:[0,2.56,2.72],size:.56}};
 const hatGround=(x,z)=>{const l=lakeAt(x,z);return Math.max(roadSurface.heightAt(x,z)??roadSurface.groundTop(x,z),l?waterY(l):-1e9);};
 // Where it can lie, round (x0,z0): off the roads, the paths and the car parks, on fairly level ground, clear of the houses and of everything that stands there.
 function hatPlaces(x0,z0){const list=[],off=(c,r)=>Math.abs(c.x-x0)<r&&Math.abs(c.z-z0)<r;for(const c of chunks)if(off(c,(c.half??80)+40))list.push(c.mesh.isInstancedMesh?{m:c.mesh.instanceMatrix.array,n:c.mesh.count}:{p:c.mesh.geometry.attributes.position.array,bare:c.bare});
  for(const h of plough?.made.values()||[])if(h.m&&off(h.q,120))list.push({p:h.m.geometry.attributes.position.array});
  const stands=standsRound(list,x0,z0,26,hatGround);
  return (x,z)=>{if(!clear(x,z,.8))return false;const g=hatGround(x,z);for(const [a,b] of [[.45,0],[-.45,0],[0,.45],[0,-.45]])if(roadSurface.heightAt(x+a,z+b)!==null||Math.abs(hatGround(x+a,z+b)-g)>.3)return false;return !stands(x,z);};}
 const carHat=createCarHat({T,scene,still,puff:puffs.dust,house:houseAt,ground:hatGround,look:hatPlaces,
 
  seatOf:m=>{const s=HAT_SEATS[m];return s&&Object.assign(s,{parent:m==='firetruck'?ride(m).group:chassis});}});
 const meadow=supported?createMeadow({T,scene,free:(x,z)=>roadSurface.heightAt(x,z)===null&&clear(x,z,3),ground:roadSurface.groundTop,colour:ground.sample}):null,gulls=supported?createGulls({T,scene}):null; // the software fallback colours an instanced mesh by its material only
 const flakes=supported&&!still?createSnowfall({T,scene}):null;
 // The banks along the roads (snow-banks.js), made round the car as it drives while there is snow. They are too low to be seen from far off, or to throw a shadow.
 const nearGround=(x,z)=>chunks.filter(c=>c.bare&&Math.abs(c.x-x)<=160&&Math.abs(c.z-z)<=160).map(c=>({p:c.mesh.geometry.attributes.position.array,bare:c.bare}));
 let plough=null;const ploughed=()=>plough??=createPlough({banks:createBanks({data,segments:roadSegments,top:roadSurface.heightAt,asphalt:roadSurface.asphaltAt,ground:roadSurface.groundTop,paths:street.paths,ways:roadside.ways,turning:street.turning,lakeAt,taken:(x,z)=>groundTaken(nearGround(x,z),x,z)}),
  mesh(c){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(c.p,3));g.setAttribute('color',new T.BufferAttribute(c.c,3));const w=g.userData.weave=packed(g,null,null,true,false);if(!w.on)w.again(true);g.computeBoundingSphere();
   const m=new T.Mesh(g,staticMaterial);m.name='Brøytekanter';m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);return m;},
  drop(m){scene.remove(m);m.geometry.dispose();}});
 const reweave=()=>{for(const w of weaves)w.again(winter);if(plough)for(const h of plough.made.values())h.m?.geometry.userData.weave.again(winter);};
 canvas.addEventListener?.('webglcontextrestored',reweave); // after three.js' own listener, which starts the renderer anew
 // Dresses the world for the season, when the game starts and when December begins or ends while it is open.
 function season(){const on=santaSeason();if(on===winter)return;winter=on;if(!supported)return; // the software fallback has no shader to lay the snow with: it stays green
  mood.dress(on);scene.environment?.dispose();scene.environment=mood.environment();roadside.dress?.(on);meadow?.dress(on);puffs.dress(on);flakes?.show(on);
  for(const w of weaves)if(w.on!==on)w.again(on);if(!on)plough?.clear();
  for(const m of [staticMaterial,seeThrough.material,...leaves])m.needsUpdate=true;for(const c of roadside.chunks)c.mesh.material=c.own;}
 season();
 const lastRoad=data.edges.find(e=>e.to===data.goal),[ga,gb]=lastRoad.path.slice(-2).map(n=>data.nodes[n]),gl=Math.hypot(gb[0]-ga[0],gb[1]-ga[1])||1;
 const kids=createWelcomeKids({T,scene,at:goalPos,dir:[(gb[0]-ga[0])/gl,(gb[1]-ga[1])/gl],ground:roadSurface.groundTop});
 // Soft contact shadow remains visible with economical mobile shadows.
 const shc=document.createElement('canvas');shc.width=64;shc.height=64;const sc=shc.getContext('2d'),gr=sc.createRadialGradient(32,32,6,32,32,32);gr.addColorStop(0,'rgba(24,40,35,.48)');gr.addColorStop(1,'rgba(24,40,35,0)');sc.fillStyle=gr;sc.fillRect(0,0,64,64);const sm=new T.Mesh(new T.PlaneGeometry(3.4,6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shc),transparent:true,depthWrite:false}));sm.rotation.x=-Math.PI/2;scene.add(sm);
 // Arrival confetti (rebuilt 11 November 2026): 140 pieces in seven colours as seven InstancedMeshes (20 each, one draw call and one material per colour; one mesh per colour and not per-instance colours,
 // because the software fallback colours an instanced mesh by its material only). It starts as a burst from above the car when `finished` turns true (confettiT0), spreads out over the first
 // second and then keeps falling in a loop. Every piece is derived from its index and the time since the burst, so nothing is random and nothing is allocated per frame. Neither casts nor receives shadows.
 const CONF_COLOURS=['#ffd66c','#6ad2c9','#e99584','#fff5cf','#f29bb8','#8fb8f0','#7fd26b'],CONF_N=140,CONF_RADIUS=7,CONF_SPAN=9.3,CONF_SIZES=[.9,1.2,1.6],confetti=[],cdummy=new T.Object3D(),cg=new T.BoxGeometry(.12,.04,.24);let confettiT0=-1,confettiOn=false;
 for(let c=0;c<CONF_COLOURS.length;c++){const m=new T.InstancedMesh(cg,new T.MeshBasicMaterial({color:CONF_COLOURS[c]}),CONF_N/CONF_COLOURS.length);m.name='Confetti';m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;m.visible=false;m.count=0;scene.add(m);confetti.push(m);}
 function confettiShow(on){for(const m of confetti){m.visible=on;m.count=on?m.instanceMatrix.count:0;}}
 function confettiUpdate(finished,time,pos){
  if(!finished){if(confettiOn){confettiOn=false;confettiShow(false);}return;}
  if(!confettiOn){confettiOn=true;confettiT0=time;confettiShow(true);}
  const t=Math.max(0,time-confettiT0),s=Math.min(1,t/1.1),ease=1-(1-s)*(1-s)*(1-s);
  for(let i=0;i<CONF_N;i++){const m=confetti[i%CONF_COLOURS.length],j=(i/CONF_COLOURS.length)|0,a=i*2.399963,r=CONF_RADIUS*Math.sqrt((i+.5)/CONF_N)*(.93+.07*Math.sin(i*7.1)), // a sunflower spread, so the disc is covered evenly
   v=1.3+.9*((i*.618034)%1),top=9.5+((i*.381966)%1)*2.5,shift=((i*.754878)%1)*CONF_SPAN,d=v*t,k=Math.floor(d/CONF_SPAN),fall=k?(d+k*shift)%CONF_SPAN:d, // the first pass starts at the top for every piece; later passes are out of step
   fl=Math.min(1,t)*.35,sw=t*(1.1+(i%5)*.23)+i;
   cdummy.position.set(pos.x+Math.cos(a)*r*ease+Math.sin(sw)*fl,pos.y+top-fall,pos.z+Math.sin(a)*r*ease+Math.cos(sw*.9)*fl);
   cdummy.rotation.set(t*(2+i%4)+i,t*(1.5+i%3*.6),Math.sin(sw)*.8+i);cdummy.scale.setScalar(CONF_SIZES[i%3]);cdummy.updateMatrix();m.setMatrixAt(j,cdummy.matrix);}
  for(const m of confetti)m.instanceMatrix.needsUpdate=true;
 }
 // A floating turn cue follows the car. It shows the next road Sofia has chosen ahead.
 const arrowCanvas=document.createElement('canvas');arrowCanvas.width=256;arrowCanvas.height=256;const arrowCtx=arrowCanvas.getContext('2d');
 const arrowTexture=new T.CanvasTexture(arrowCanvas);arrowTexture.colorSpace=T.SRGBColorSpace;const arrowMat=new T.SpriteMaterial({map:arrowTexture,transparent:true,depthTest:false,depthWrite:false});const turnArrow=new T.Sprite(arrowMat);turnArrow.scale.set(4.8,4.8,1);turnArrow.visible=false;scene.add(turnArrow);
 function paintTurnArrow(symbol,label){arrowCtx.clearRect(0,0,256,256);arrowCtx.fillStyle='#f5c656';arrowCtx.beginPath();arrowCtx.arc(128,128,108,0,Math.PI*2);arrowCtx.fill();arrowCtx.strokeStyle='#fff8dd';arrowCtx.lineWidth=10;arrowCtx.stroke();arrowCtx.fillStyle='#173e3c';arrowCtx.textAlign='center';arrowCtx.textBaseline='middle';arrowCtx.font='bold 112px Arial';arrowCtx.fillText(symbol,128,120);arrowCtx.font='bold 22px Arial';arrowCtx.fillText(label.toUpperCase(),128,210);arrowTexture.needsUpdate=true;}
 function setTurnArrow(info){if(!info){turnArrow.visible=false;return;}paintTurnArrow(info.symbol,info.label);turnArrow.visible=true;}
 const look=new T.Vector3(),target=new T.Vector3();let initialized=false,overview=false,puffCount=0,sprayDue=0;
 const up=new T.Vector3(0,1,0),horizontal=new T.Vector3(),orbitDirection=new T.Vector3(),camLook=new T.Vector3(),facing=new T.Euler(0,0,0,'YXZ'),rot=new T.Quaternion();
 const follows={high:{back:26,up:22,ahead:13},intro:{back:14,up:7,ahead:2},introCar:{back:14,up:7,ahead:2},follow:{back:14,up:7.8,ahead:8},arrived:{back:14,up:7.8,ahead:0}}; // arrived (11 November 2026): at the kindergarten the camera looks at the car itself, not 8 m ahead of it, so the view shift puts the car in the middle of the free part beside the finish card
 // Adaptive resolution, judged over ~1.5 s: when many frames are slow (under ~45 fps) the pixel ratio steps down; with steady headroom it steps
 // back up. A step up that proves too slow makes the next try wait twice as long.
 const maxRatio=renderer.getPixelRatio(),minRatio=Math.min(maxRatio,.8);let frameAt=0,frames=0,slowFrames=0,fastFrames=0,frameTime=0,raiseAt=0,raisedAt=-1e9,backoff=8000;
 function adaptResolution(){
  const now=performance.now(),ms=now-frameAt;frameAt=now;if(!supported||ms>1000)return;frames++;frameTime+=ms;if(ms>22)slowFrames++;else if(ms<18)fastFrames++;if(frameTime<1500||frames<5)return;
  const ratio=renderer.getPixelRatio();
  if(slowFrames>frames*.3&&ratio>minRatio){if(now-raisedAt<6000)backoff=Math.min(backoff*2,120000);renderer.setPixelRatio(Math.max(minRatio,ratio-(frameTime/frames>40?.3:.15)));raiseAt=now+backoff;}
  else if(fastFrames>frames*.9&&ratio<maxRatio&&now>raiseAt){renderer.setPixelRatio(Math.min(maxRatio,ratio+.1));raisedAt=now;raiseAt=now+3000;}
  frames=slowFrames=fastFrames=frameTime=0;
 }
 function update(dt,pos,tangent,velocity,mode,finished,time,carFacing=tangent){
 adaptResolution();season();const pace=Math.abs(velocity);
 const carrying=model==='trex'&&boy.isOn();if(rides.trex)rides.trex.carrying=carrying; // the easter egg: the T. rex carries Ludvig in its mouth
 trail.update(dt,pos,carFacing);boy.update(dt,pos,carFacing,velocity,time,{held:carrying});duckRunner.update(dt,pos,carFacing,velocity,time);duckling.update(dt,pos,carFacing,velocity,time);bubbles.update(dt,pos,carFacing);trafficLights.update(dt,pos);updateDuck(dt,pos,time);
 if(rainbow)paint.color.setHSL((time*.3)%1,.9,.42);if(rides[model])rides[model].update(dt,pace,time,paint.color);
 if(model==='balloon'&&balloonGirl.group.visible)balloonGirl.update(dt,0,time,Math.min(1,Math.max(0,Math.sin(time*.5)*1.7-.9))); // she waves now and then
 const wheeled=model==='car'||model==='taxi'||model==='firetruck';hv=wheeled?hv+((hoverOn?1:0)-hv)*(1-Math.exp(-dt*3)):0;carHover(model==='firetruck'?0:hv,time);rides.firetruck?.hover(model==='firetruck'?hv:0,time);
 car.position.copy(pos);car.position.y+=hv*(.85+Math.sin(time*2.3)*.07); // the contact shadow stays on the ground and shows the height
 if(hopT>0){hopT=Math.max(0,hopT-dt);car.position.y+=Math.sin(Math.PI*hopT/.55)*.45;}const yaw=Math.atan2(-carFacing.x,-carFacing.z);rot.setFromEuler(facing.set(Math.atan2(carFacing.y,Math.hypot(carFacing.x,carFacing.z)),yaw,0));car.quaternion.slerp(rot,1-Math.exp(-dt*9));wheels.forEach(w=>w.rotation.x-=velocity*dt/.39);
 // The springs, the steering front wheels, the brake light and the dust under the wheels.
 const flying=model==='rocket'||model==='balloon'||hv>.4,body=motion.update(dt,velocity,yaw,hopT>0,flying?0:Math.acos(Math.min(1,Math.max(-1,tangent.x*carFacing.x+tangent.z*carFacing.z))));
 chassis.rotation.set(body.pitch,0,body.roll);chassis.position.set(.35*body.roll,body.heave,-.35*body.pitch);const lean=model==='firetruck'?.5:model==='balloon'?0:-.7;mount.rotation.set(body.pitch*.4,0,body.roll*lean);mount.position.y=body.heave*.5;
 rider.update(dt,pace,time,-body.steer*1.6,finished||hopT>0?1:0);if(model==='firetruck')for(const h of rides.firetruck.hinges)if(h.position.z<-1)h.rotation.y=body.steer*(1-hv);
 for(const h of hinges)if(h.position.z<0)h.rotation.y=body.steer*(1-hv);const stopping=mode==='intro'||mode==='introCar'?0:body.brake;rides.firetruck?.brakeLight(model==='firetruck'?stopping:0,1-hv);brakeLight(model==='car'||model==='taxi'?stopping:0,1-hv); // not on the start screen, where the car is parked
 if(!flying)for(let n=body.dust;n>0;n--){const s=(puffCount++%2)*2-1,c=Math.cos(yaw),q=Math.sin(yaw),lx=s*.9,lz=body.landed?(puffCount%4<2?-1.4:1.4):1.55;puffs.dust(pos.x+lx*c+lz*q,pos.y,pos.z-lx*q+lz*c,carFacing.x*velocity*.12+(body.landed?s*c*1.6:0),carFacing.z*velocity*.12-(body.landed?s*q*1.6:0));}
 if(rides[model]?.spraying){sprayDue+=dt*46;car.updateMatrixWorld(true);rides[model].jet.getWorldPosition(holdAt);for(;sprayDue>=1;sprayDue--)puffs.water(holdAt.x,holdAt.y,holdAt.z,carFacing.x*(9+pace),4.6,carFacing.z*(9+pace));} // the fire engine's cannon on the horn
 carHat.update(dt,{pos,yaw,speed:velocity,model,time});puffs.update(dt);stars.update(dt,pos,time,!finished&&mode!=='intro'&&mode!=='introCar');meadow?.update(pos,still?0:time);if(!still)roadside.wind?.(time);kids.update(dt,pos,time,finished);
 if(carrying){car.updateMatrixWorld(true);boy.hold(rides.trex.grip.getWorldPosition(holdAt),rides.trex.grip.getWorldQuaternion(holdQ),dt,time);}
 sm.position.set(pos.x,height(pos.x,pos.z)+.25,pos.z);sm.rotation.z=-yaw;turnArrow.position.set(pos.x,pos.y+6.2+Math.sin(time*3)*.22,pos.z);turnArrow.scale.setScalar(4.5+Math.sin(time*3)*.16);if(finished)turnArrow.visible=false;
 const follow=follows[mode]||follows.follow;if(pace>2)orbit.settle(dt); // a while after a swipe the camera swings back behind the car
 horizontal.set(tangent.x,0,tangent.z).normalize();if(horizontal.lengthSq()<.1)horizontal.set(0,0,-1);
 orbitDirection.copy(horizontal).applyAxisAngle(up,orbit.yaw);
 const orbitAngle=Math.atan2(follow.up,follow.back)+orbit.tilt,orbitDistance=Math.hypot(follow.back,follow.up);
 target.copy(pos).addScaledVector(orbitDirection,-Math.cos(orbitAngle)*orbitDistance);target.y=Math.max(pos.y+Math.sin(orbitAngle)*orbitDistance,height(target.x,target.z)+2.5);
 camLook.copy(pos).addScaledVector(orbitDirection,orbit.active?0:follow.ahead);camLook.y+=1;
 // Face the home's photographed west-facing gables before setting off.
 if(mode==='intro'&&!orbit.active){target.set(-27,height(-27,-15)+5,-15);camLook.set(0,height(-7,-3)+2.4,0);if(camera.aspect<1.15)camLook.set(pos.x,pos.y+2,pos.z);} // on a tall screen there is only room for the car beside the card, not for the whole house
 // With the colour picker on the start screen, look at the parked car: the view shift below puts it in the middle of the screen beside the card.
 if(mode==='introCar'&&!orbit.active){target.set(-27,height(-27,-15)+5,-15);camLook.set(pos.x,pos.y+2,pos.z);}
 if(!initialized){camera.position.copy(target);look.copy(camLook);initialized=true;shiftX=wantShiftX;shiftY=wantShiftY;}else{const keep=Math.max(0,pace-12)*.09;camera.position.lerp(target,1-Math.exp(-dt*(3+keep)));look.lerp(camLook,1-Math.exp(-dt*(4+keep)));}camera.lookAt(look); // keep: at speed the camera follows closer (it fell 18 m behind at 200 km/h, and the car became small)
 // ... and the picture widens a little at speed (22 December 2026).
 {const want=FOV+7*Math.min(1,Math.max(0,(pace-14)/36));fov+=(want-fov)*(1-Math.exp(-dt*1.8));if(Math.abs(fov-camera.fov)>.02){camera.fov=fov;camera.updateProjectionMatrix();}}
 // The view shift (3 October 2026): the start card covers the left of the screen (the bottom on a phone), so the picture's middle, where the camera looks,
 // is moved into the free part (a view offset, in CSS pixels; setViewShift). It eases there and back (and jumps with the camera), so the car is never behind
 // the card, also after a swipe has turned the camera round it.
 const ease=1-Math.exp(-dt*4);shiftX+=(wantShiftX-shiftX)*ease;shiftY+=(wantShiftY-shiftY)*ease;
 if(Math.abs(shiftX)+Math.abs(shiftY)>.5){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;camera.setViewOffset(w,h,-shiftX,shiftY,w,h);shifted=true;}else if(shifted){camera.clearViewOffset();shifted=false;}
 // See-through buildings: those in the line from the camera to the car fade out; only their chunks draw with the see-through material meanwhile.
 if(seeThrough){const now=seeThrough.update(dt,camera.position,seeAt.set(pos.x,pos.y+1.2,pos.z));
  for(const m of cutMeshes)if(!now.has(m)){m.material=staticMaterial;cutMeshes.delete(m);}for(const m of now)if(!cutMeshes.has(m)){m.material=seeThrough.material;cutMeshes.add(m);}}
 gulls?.update(dt,pos,orbitDirection.x,orbitDirection.z,time,height);
 mood.update(time,camera.position,pos,orbitDirection.x,orbitDirection.z);if(winter)flakes?.update(time,camera,canvas.height); // the sun's shadow box follows the car, the sky follows the camera
 // Shadow casters: every chunk whose square reaches into the sun's shadow box (look.js), widened by how far a tall building's shadow falls, so a shadow
 // never appears suddenly inside the box (it did when chunks cast only with their centre within 110 m of the car). Chunks are 160 m, the trees' 320 m (100 m round the start).
 const st=mood.lights.sun.target.position,reach=RENDER.shadowHalf+30;
 for(const c of chunks){const d=Math.hypot(c.x-pos.x,c.z-pos.z),h=c.half??80;c.mesh.visible=d<680;c.mesh.castShadow=Math.abs(c.x-st.x)<h+reach&&Math.abs(c.z-st.z)<h+reach;}
 if(winter)for(const c of roadside.chunks)c.mesh.material=Math.abs(c.x-camera.position.x)<c.half+12&&Math.abs(c.z-camera.position.z)<c.half+12?close.get(c.own):c.own;
 if(winter&&supported)ploughed().update(pos.x,pos.z);
 far?.update(pos.x,pos.y,pos.z,orbitDirection.x,orbitDirection.z);
 for(const l of labels)l.visible=l.position.distanceTo(pos)<165&&l.position.distanceTo(pos)>27;
 goalRing.visible=Math.hypot(pos.x-goalPos[0],pos.z-goalPos[1])<150;goalRing.scale.setScalar(1+.08*Math.sin(time*2));
 confettiUpdate(finished,time,pos);
 renderer.render(scene,camera);
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;if(shifted)camera.setViewOffset(w,h,-shiftX,shiftY,w,h);camera.updateProjectionMatrix();}
 const seeAt=new T.Vector3(),cutMeshes=new Set();let shiftX=0,shiftY=0,wantShiftX=0,wantShiftY=0,shifted=false;function setViewShift(x=0,y=0){wantShiftX=x;wantShiftY=y;}
 // Warm-up (2 October 2026): every chunk's geometry goes to the GPU and every shader is compiled while the game loads, into a tiny target with the culling
 // off and every chunk casting, instead of the first time a chunk comes into view or into the shadow box while driving. Each of those was a stall of
 // tens of milliseconds on an iPad: the stutter and the pop-in after the graphics polish. Drawn in a corner of the canvas itself, which resize() clears before anyone
 // sees it (22 December 2026): for an off-screen target three.js builds every shader a second time, without the tone mapping, never to be used again.
 if(supported){if(winter)ploughed().update(...data.nodes[data.start]);const keep=chunks.map(c=>[c.mesh.visible,c.mesh.frustumCulled,c.mesh.castShadow]);
  for(const c of chunks){c.mesh.visible=true;c.mesh.frustumCulled=false;c.mesh.castShadow=true;}
  puffs.mesh.visible=stars.mesh.visible=true;confettiShow(true); // the confetti's instanced shader too, so there is no hitch at the moment of arrival
  renderer.setViewport(0,0,8,8);renderer.compile(scene,camera);renderer.render(scene,camera);
  const trees=winter?roadside.chunks:[];for(const m of buildingMeshes)m.material=seeThrough.material;for(const c of trees)c.mesh.material=close.get(c.own);renderer.compile(scene,camera);renderer.render(scene,camera);for(const m of buildingMeshes)m.material=staticMaterial;for(const c of trees)c.mesh.material=c.own; // the see-through shader, compiled now
  confettiShow(false);puffs.mesh.visible=false;
  chunks.forEach((c,i)=>{[c.mesh.visible,c.mesh.frustumCulled,c.mesh.castShadow]=keep[i];});}
 // What a tap on the picture hits: 'car', 'duck' (the big one in the lake) or null; x and y in CSS pixels. At least a finger's width (44 px) round the middle of it.
 const tapAt=new T.Vector3();function near(p,radius,x,y){tapAt.copy(p).project(camera);if(tapAt.z>1)return false;const w=canvas.clientWidth||1,h=canvas.clientHeight||1,r=Math.max(44,radius/(p.distanceTo(camera.position)*Math.tan(camera.fov*Math.PI/360))*h/2);return Math.hypot((tapAt.x+1)/2*w-x,(1-tapAt.y)/2*h-y)<r;}
 const tapPoint=new T.Vector3();function pick(x,y){if(near(tapPoint.copy(car.position).setY(car.position.y+1),2.5,x,y))return 'car';if(duck?.shown&&near(tapPoint.copy(duck.model.group.position).setY(duck.model.group.position.y+2.4),4.5,x,y))return 'duck';return null;}
 resize();window.addEventListener('resize',resize);return {pick,layStars(roads,onTake){starTaken=onTake;stars.lay(roads);},refillStars:stars.refill,duckTrick,sparkle(){puffs.glitter(car.position.x,car.position.y+1.7,car.position.z,10);},houseStats:houses.stats,height,rawHeight,carHeight,roadLine:path=>roadSurface.edgeLine(path,.08),surfaceTop:(x,z,near)=>roadSurface.heightAt(x,z,near),scene,camera,renderer,car,update,resize,setTurnArrow,setCarColour,setCarSkin,setCarModel,prepareRide,setHover,setBalloonGirl,setViewShift,hop,cameraYaw:()=>orbit.yaw,carHat,hatPlaces,hatGround,houseAt,get plough(){return plough;},setTrail:trail.setOn,setBoy:boy.setOn,setDuckRunner:duckRunner.setOn,setDuckling:duckling.setOn,setBubbles:bubbles.setOn,boy,honk,trafficLights,duck:duck&&{centre:duck.centre,get shown(){return duck.shown;}},resetCamera(){initialized=false;motion.reset();carHat.skip();puffs.clear();gulls?.reset();orbit.reset();trail.clear();boy.clear();duckRunner.clear();duckling.clear();bubbles.clear();}};
}
