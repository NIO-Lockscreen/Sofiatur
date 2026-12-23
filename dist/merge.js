// Fewer draw calls (22 December 2026): meshes that share a parent and a material and never move against each other are joined into one. The car was 133 meshes
// (every spoke of every wheel its own), drawn twice a frame (picture and shadow): two thirds of all the draw calls of the game. The picture is the same.
// mergeMeshes(T, parent, meshes) replaces the given children of `parent` by one mesh per material and returns the meshes that now stand there.
// Only positions and normals are kept, so a mesh whose material has a texture, or colours of its own, is left as it is; so is one marked userData.live.
export function mergeMeshes(T,parent,meshes){
 const groups=new Map(),out=[];
 for(const m of meshes){if(!m.isMesh||m.isInstancedMesh||m.children.length||m.material.map||m.material.vertexColors||m.userData.live||!m.geometry.attributes.normal){out.push(m);continue;}
  const k=m.material.uuid+(m.castShadow?'c':'')+(m.receiveShadow?'r':'')+(m.visible?'':'h')+m.renderOrder;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m);}
 const v=new T.Vector3(),n3=new T.Matrix3();
 for(const list of groups.values()){if(list.length<2){out.push(...list);continue;}
  let points=0,corners=0;for(const m of list){const g=m.geometry;points+=g.attributes.position.count;corners+=g.index?g.index.count:g.attributes.position.count;}
  const p=new Float32Array(points*3),n=new Float32Array(points*3),ix=points>65535?new Uint32Array(corners):new Uint16Array(corners);let a=0,b=0;
  for(const m of list){const g=m.geometry,P=g.attributes.position,N=g.attributes.normal;m.updateMatrix();n3.getNormalMatrix(m.matrix);const flip=m.matrix.determinant()<0?1:0,tri=g.index?g.index.count:P.count; // a mirrored part keeps its outside out
   for(let i=0;i<tri;i++){const j=flip&&i%3?i-i%3+3-i%3:i;ix[b++]=a+(g.index?g.index.getX(j):j);}
   for(let i=0;i<P.count;i++,a++){v.fromBufferAttribute(P,i).applyMatrix4(m.matrix);p[3*a]=v.x;p[3*a+1]=v.y;p[3*a+2]=v.z;v.fromBufferAttribute(N,i).applyMatrix3(n3).normalize();n[3*a]=v.x;n[3*a+1]=v.y;n[3*a+2]=v.z;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setIndex(new T.BufferAttribute(ix,1));
  const first=list[0],m=new T.Mesh(g,first.material);m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;m.visible=first.visible;m.renderOrder=first.renderOrder;for(const o of list)parent.remove(o);parent.add(m);out.push(m);}
 return out;
}
// The same for a whole model: in every group of it, the meshes that share a material (a figure's head, an arm). The groups still move.
export function mergeModel(T,root){const groups=[];root.traverse(o=>{if(!o.isMesh&&o.children.length>1)groups.push(o);});for(const g of groups)mergeMeshes(T,g,g.children.filter(o=>o.isMesh));return root;}
// The same for a model that moves some of its meshes one by one (a flame that grows, a chest that breathes, a spider's leg): play(see) runs it through all it can do and calls
// see() at every step, and only the meshes that never moved, hid or changed material are joined. Returns how many there were and are.
export function mergeStill(T,root,play){
 const all=[];root.traverse(o=>{if(o.isMesh)all.push(o);});const was=all.map(o=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible,m:o.material})),live=new Set();
 play(()=>{for(let i=0;i<all.length;i++){const o=all[i],w=was[i];if(!live.has(o)&&!(o.position.equals(w.p)&&o.quaternion.equals(w.q)&&o.scale.equals(w.s)&&o.visible===w.v&&o.material===w.m))live.add(o);}});
 const groups=new Set(all.map(o=>o.parent));for(const g of groups)if(g&&!g.isMesh)mergeMeshes(T,g,g.children.filter(o=>o.isMesh&&!live.has(o)));
 let now=0;root.traverse(o=>{if(o.isMesh)now++;});return {before:all.length,now,live:live.size};
}
// A ride (rides.js, machines.js, cat-model.js, spider.js): stands, runs, sounds its horn, carries Ludvig, hovers, all in a few steps, and is left standing as it was.
export function mergeRide(T,ride){return mergeStill(T,ride.group,see=>{
 let time=0;const step=(dt,speed)=>{time+=dt;ride.update(dt,speed,time);see();};
 for(let i=0;i<10;i++)step(.13,0);for(let i=0;i<14;i++)step(.09,3+i*3);
 if('carrying' in ride){ride.carrying=true;for(let i=0;i<6;i++)step(.1,8);ride.carrying=false;}
 ride.hover?.(1,.5);see();ride.hover?.(0);ride.honk?.();for(let i=0;i<30;i++)step(.12,i%2?0:9);for(let i=0;i<24;i++)step(.12,0);});}
// The flat face normals of loose triangles (nine floats each) as normalised bytes, straight from the positions: exactly what three.js' computeVertexNormals and rounding
// to 1/127 give (verify-delight.mjs), in one loop over the numbers instead of a dozen vector calls a triangle.
// even[i] (23 December 2026): 1, triangle i is a piece of a road. It takes the light as a surface that leans only a fifth as much as the piece itself, so neighbours look alike.
// 2, a piece of the ground: each corner takes seven tenths of its light from the lie of the land there, lean(x,z,out) → the slope along x and z, and the rest from its own facet.
// Less for a facet that hardly faces the sun: there its own shadow falls on it in fine stripes, seen only if it is lit as if it faced the sun more than it does.
export function flatNormals(p,even=null,lean=null,sun=null){const n=p.length,N=new Int8Array(n),f=Math.fround,out=[0,0];
 for(let i=0;i+8<n;i+=9){const bx=p[i+3],by=p[i+4],bz=p[i+5],cx=p[i+6]-bx,cy=p[i+7]-by,cz=p[i+8]-bz,ax=p[i]-bx,ay=p[i+1]-by,az=p[i+2]-bz;
  let x=f(cy*az-cz*ay),y=f(cz*ax-cx*az),z=f(cx*ay-cy*ax);const kind=even?even[i/9]:0,up=Math.abs(y)>.5*Math.hypot(x,z);if(kind===1&&up){x*=.2;z*=.2;}
  const k=1/(Math.sqrt(x*x+y*y+z*z)||1);if(kind===2&&up&&lean){const d=(y<0?-1:1),w=.7*(sun?Math.min(1,Math.max(0,((x*sun[0]+y*sun[1]+z*sun[2])*k*d-.04)/.3)):1);for(let q=i;q<i+9;q+=3){lean(p[q],p[q+2],out);const m=w/Math.sqrt(1+out[0]*out[0]+out[1]*out[1]),a=x*k*d*(1-w)-out[0]*m,b=y*k*d*(1-w)+m,c=z*k*d*(1-w)-out[1]*m,l=127*d/(Math.sqrt(a*a+b*b+c*c)||1);N[q]=Math.round(a*l);N[q+1]=Math.round(b*l);N[q+2]=Math.round(c*l);}continue;}
  N[i]=N[i+3]=N[i+6]=Math.round(f(x*k)*127);N[i+1]=N[i+4]=N[i+7]=Math.round(f(y*k)*127);N[i+2]=N[i+5]=N[i+8]=Math.round(f(z*k)*127);}
 return N;}
