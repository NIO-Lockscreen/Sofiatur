// Stars on the road (22 December 2026): golden stars hover over the roads, three in a row and then a pause, and the car sweeps them up as it drives past. Each plays
// the next note of a little rising tune (game.js starTaken) and counts on the star beside the buttons. Nothing is won or lost by them: they lie on every road that can be
// chosen, so no road is better than another, and they are all back for the next trip. The car drives itself between the junctions; now there is something to look out for.
// lay(paths): the roads (node paths), given once the map is known. A road's stars are placed the first time the car comes near, so they cost nothing while loading.
// One instanced mesh, one draw call (and one for the shadows); nothing is allocated per frame.
export const STAR_ROW=3,STAR_GAP=9,STAR_PERIOD=96,STAR_ENDS=17;
// Where along a road of this length the stars lie, in metres: rows of three, clear of the junctions at both ends; a short road has one in its middle, a very short one none.
export function starStations(length){
 const free=length-2*STAR_ENDS,row=(STAR_ROW-1)*STAR_GAP;if(free<0)return length>=26?[length/2]:[];if(free<row)return [length/2];
 const rows=1+Math.floor((free-row)/STAR_PERIOD),start=STAR_ENDS+(free-row-(rows-1)*STAR_PERIOD)/2,out=[];for(let r=0;r<rows;r++)for(let k=0;k<STAR_ROW;k++)out.push(start+r*STAR_PERIOD+k*STAR_GAP);return out;}
export function starGeometry(T,points=5,outer=.62,inner=.29,depth=.2){
 const rim=Array.from({length:points*2},(_,i)=>{const a=Math.PI/2+i*Math.PI/points,r=i%2?inner:outer;return [Math.cos(a)*r,Math.sin(a)*r,0];}),p=[];
 for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length];p.push(...a,...b,0,0,depth,...b,...a,0,0,-depth);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;}
export function createRoadStars({T,scene,line,onTake=()=>{},max=150,reach=135,grab=4.6,cell=120}){
 const mesh=new T.InstancedMesh(starGeometry(T),new T.MeshLambertMaterial({color:'#ffc928',emissive:'#ff9d00',emissiveIntensity:.42}),max);
 mesh.name='Veistjerner';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=true;mesh.count=0;scene.add(mesh);
 const grid=new Map(),near=[],at=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4(),tilt=new T.Euler();let sx=1e9,sz=1e9,all=[];
 // path: nodes; from/to: its ends, to skip the same road the other way. box: [x0,z0,x1,z1].
 function lay(roads){const seen=new Set();for(const r of roads){const a=String(r.path[0]),b=String(r.path.at(-1)),mid=r.path.length>2?[...r.path.slice(1,-1)].map(String).sort()[0]:'',key=a<b?a+'|'+b+'|'+mid:b+'|'+a+'|'+mid;if(seen.has(key))continue;seen.add(key);
   const road={path:r.path,stars:null};for(let i=Math.floor(r.box[0]/cell);i<=Math.floor(r.box[2]/cell);i++)for(let j=Math.floor(r.box[1]/cell);j<=Math.floor(r.box[3]/cell);j++){const k=i*65536+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(road);}}sx=1e9;}
 function place(road){const pts=line(road.path);road.stars=[];if(!pts||pts.length<2)return;let length=0;for(let i=1;i<pts.length;i++)length+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  let i=1,done=0;for(const d of starStations(length)){let l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);while(done+l<d&&i<pts.length-1){done+=l;i++;l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);}
   const t=Math.min(1,(d-done)/(l||1)),a=pts[i-1],b=pts[i];road.stars.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t+1.25,taken:false,fly:0,ph:all.length*.55});all.push(road.stars.at(-1));}}
 const roadsSeen=new Set();
 function scan(pos){sx=pos.x;sz=pos.z;near.length=0;roadsSeen.clear();const r=reach+20;
  for(let i=Math.floor((sx-r)/cell);i<=Math.floor((sx+r)/cell);i++)for(let j=Math.floor((sz-r)/cell);j<=Math.floor((sz+r)/cell);j++)for(const road of grid.get(i*65536+j)||[]){if(roadsSeen.has(road))continue;roadsSeen.add(road);if(!road.stars)place(road);
   for(const o of road.stars)if((!o.taken||o.fly>0)&&Math.hypot(o.x-sx,o.z-sz)<r)near.push(o);}}
 function refill(){for(const o of all){o.taken=false;o.fly=0;}sx=1e9;}
 function update(dt,pos,time,collect=true){
  if(Math.hypot(pos.x-sx,pos.z-sz)>12)scan(pos);let n=0;
  for(const o of near){if(o.taken&&o.fly<=0)continue;const d=Math.hypot(o.x-pos.x,o.z-pos.z);
   if(!o.taken&&collect&&d<grab&&Math.abs(o.y-1.25-pos.y)<4){o.taken=true;o.fly=1;onTake(o);}
   if(n>=max)continue;let size=Math.min(1,Math.max(0,(reach-d)/16)),spin=time*2.1+o.ph;at.set(o.x,o.y+Math.sin(time*2.6+o.ph)*.14,o.z);
   // Swept up: it hops up over the car, spinning fast, and is gone in under half a second.
   if(o.taken){o.fly=Math.max(0,o.fly-dt/.42);const t=1-o.fly;at.lerp(s.set(pos.x,pos.y+2.1+Math.sin(t*Math.PI)*1.5,pos.z),Math.min(1,t*1.6));size=(1+.5*Math.sin(t*Math.PI))*Math.min(1,o.fly*2.4);spin+=t*9;}
   if(size<=0)continue;q.setFromEuler(tilt.set(0,spin,0));m.compose(at,q,s.setScalar(size));mesh.setMatrixAt(n++,m);}
  mesh.count=n;mesh.visible=n>0;if(n)mesh.instanceMatrix.needsUpdate=true;
 }
 return {mesh,lay,refill,update,near,get all(){return all;}};
}
