// Grass tufts and wild flowers by the road (22 December 2026): the lawns were large empty faces of one green. Within 58 m of the car there now grow tufts in the ground's own
// colour and, in patches, daisies, dandelions, harebells and clover. They are never on a road, a path, a yard or a house. Each 10 m square has its plants worked out once (a
// hash of the square, so they are always in the same place) and the squares round the car are copied into two instanced meshes when it enters a new square: two draw calls.
// They grow up out of the ground at the edge of the ring and sway in the wind in the vertex shader, with one time for all.
import {vnoise,hash2} from './look.js';
const CELL=10,REACH=58,TUFTS=7,FLOWERS=4;
export const FLOWER_COLOURS=['#ffffff','#ffd93d','#b9a2ff','#ff9ecb'];
// Three small flowers of five petals on their stems (48 triangles), and a tuft of seven blades.
export function flowerGeometry(T){const p=[],c=[],put=(v,k)=>{p.push(...v);c.push(...k);},white=[1,1,1],mid=[.95,.62,.12],stem=[.16,.34,.09];
 for(const [x,z,h,r,rot] of [[0,0,.42,.15,0],[.3,.16,.31,.125,.5],[-.2,.27,.35,.13,1.1]]){for(let i=0;i<5;i++){const a=rot+i*Math.PI*.4,l=a-.5,w=a+.5,P=(u,d,y)=>[x+Math.cos(u)*r*d,h+y,z+Math.sin(u)*r*d];
    put(P(a,.18,.02),white);put(P(w,.8,.045),white);put(P(l,.8,.045),white);put(P(l,.8,.045),white);put(P(w,.8,.045),white);put(P(a,1.12,.035),white);
    put([x,h+.075,z],mid);put(P(a+Math.PI*.4,.36,.045),mid);put(P(a,.36,.045),mid);}
  put([x-.018,0,z],stem);put([x+.018,0,z],stem);put([x,h+.03,z],stem);}
 return withUp(T,p,c);}
export function tuftGeometry(T){const p=[],c=[];for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*.11,z=Math.sin(a)*.11,h=.24+.13*((i*.618)%1),lean=.13;const u=-Math.sin(a)*.035,v=Math.cos(a)*.035;
  p.push(x-u,0,z-v,x+u,0,z+v,x+Math.cos(a)*lean,h,z+Math.sin(a)*lean);c.push(.86,.86,.86,.86,.86,.86,1.42,1.42,1.2);}return withUp(T,p,c);}
function withUp(T,p,c){const g=new T.BufferGeometry(),n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.BufferAttribute(n,3));return g;} // lit like the level ground they stand on
export function createMeadow({T,scene,free,ground,colour}){
 const uniforms={time:{value:0},eye:{value:new T.Vector2()}},material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float time;\nuniform vec2 eye;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   {vec2 at=instanceMatrix[3].xz;float grow=1.-smoothstep(${(REACH-14).toFixed(1)},${(REACH-2).toFixed(1)},distance(at,eye));float sway=sin(time*1.9+at.x*.31+at.y*.23)*.14*transformed.y;transformed=vec3(transformed.x+sway,transformed.y*grow,transformed.z+sway*.6)*mix(.4,1.,grow);if(grow<=0.)transformed=vec3(0.);}
  #endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');}; // both sides of a blade are lit like the lawn it stands on
 const cells=Math.ceil(Math.PI*(REACH/CELL+1.5)**2),make=(g,max,name)=>{const m=new T.InstancedMesh(g,material,max);m.name=name;m.frustumCulled=false;m.receiveShadow=true;m.count=0;m.setColorAt(0,new T.Color());m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;};
 const tufts=make(tuftGeometry(T),cells*TUFTS,'Gresstuster'),flowers=make(flowerGeometry(T),cells*FLOWERS,'Blomster'),known=new Map(),petals=FLOWER_COLOURS.map(c=>new T.Color(c));
 const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),tint=[0,0,0];let ci=1e9,cj=1e9;
 // In December (winter.js) the flowers are gone and one tuft in three stands up out of the snow, dry and yellow.
 let winter=false;const straw=new T.Color('#b9a274');function dress(on){if(on===winter)return;winter=on;known.clear();ci=cj=1e9;}
 // A square's plants: [tufts' matrices, their colours, flowers' matrices, their colours].
 function plants(i,j){const k=i*65536+j;let e=known.get(k);if(e)return e;const tm=[],tc=[],fm=[],fc=[],patch=vnoise(i*.37+50.5,j*.37+9.1);
  for(let n=0;n<(winter?2:TUFTS+FLOWERS);n++){const flower=n>=TUFTS;if(flower&&patch<.44+.06*(n-TUFTS))break;const x=(i+hash2(i*31+n,j*17+3))*CELL,z=(j+hash2(i*13+7,j*29+n))*CELL;
   colour(x,z,tint);if(tint[1]<tint[0]*1.05||tint[1]<tint[2]*1.25||!free(x,z))continue; // only where the ground is green
   const h=hash2(i*7+n,j*11+n*3);p.set(x,ground(x,z)-.02,z);q.setFromAxisAngle(up,h*6.283);m.compose(p,q,s.setScalar(flower?1.5+.8*h:.9+.8*h));(flower?fm:tm).push(...m.elements);
   if(flower){const c=petals[Math.floor(vnoise(i*.21+7.7,j*.21+3.3)*7.9+h*1.3)%petals.length];fc.push(c.r,c.g,c.b);}else if(winter)tc.push(straw.r,straw.g,straw.b);else tc.push(tint[0],tint[1],tint[2]);}
  e=[Float32Array.from(tm),Float32Array.from(tc),Float32Array.from(fm),Float32Array.from(fc)];known.set(k,e);return e;}
 function update(pos,time){uniforms.time.value=time;uniforms.eye.value.set(pos.x,pos.z);const i0=Math.floor(pos.x/CELL),j0=Math.floor(pos.z/CELL);if(i0===ci&&j0===cj)return;ci=i0;cj=j0;
  const r=Math.ceil(REACH/CELL);let a=0,b=0;if(known.size>4000)known.clear();
  for(let i=i0-r;i<=i0+r;i++)for(let j=j0-r;j<=j0+r;j++){if(Math.hypot((i+.5)*CELL-pos.x,(j+.5)*CELL-pos.z)>REACH+CELL)continue;const [tm,tc,fm,fc]=plants(i,j);
   if(tm.length/16+a<=tufts.instanceMatrix.count){tufts.instanceMatrix.array.set(tm,a*16);tufts.instanceColor.array.set(tc,a*3);a+=tm.length/16;}
   if(fm.length/16+b<=flowers.instanceMatrix.count){flowers.instanceMatrix.array.set(fm,b*16);flowers.instanceColor.array.set(fc,b*3);b+=fm.length/16;}}
  for(const [o,n] of [[tufts,a],[flowers,b]]){o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;}}
 return {tufts,flowers,update,dress,plants,uniforms};
}
