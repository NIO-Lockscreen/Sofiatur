// Gulls over Byåsen (22 December 2026): seven of them glide in wide rings ahead of the car and flap now and then, so the sky is not empty. One instanced mesh; the wings beat in
// the vertex shader. The ring's middle drifts after the car, so they stay in the part of the sky the camera sees without ever hanging still over it.
export const GULLS=7;
export function gullGeometry(T){const p=[],c=[],w=[],white=[1,1,1],grey=[.62,.67,.74],tip=[.12,.13,.15],bill=[.95,.6,.12];
 const t=(a,b,d,k,wa=0,wb=0,wd=0)=>{p.push(...a,...b,...d);c.push(...k,...k,...k);w.push(wa,wb,wd);};
 for(const s of [-1,1]){t([0,.05,-.62],[s*.13,0,0],[0,.13,.05],white);t([0,.13,.05],[s*.13,0,0],[0,.03,.62],white);t([0,-.1,-.05],[s*.13,0,0],[0,.05,-.62],white);t([0,-.1,-.05],[0,.03,.62],[s*.13,0,0],white);
  t([s*.1,.05,-.2],[s*.85,.05,-.3],[s*.1,.05,.2],grey,0,.55,0);t([s*.85,.05,-.3],[s*.8,.05,.08],[s*.1,.05,.2],grey,.55,.5,0);t([s*.85,.05,-.3],[s*1.55,.05,.12],[s*.8,.05,.08],tip,.55,1,.5);}
 t([0,.05,-.62],[.03,.03,-.6],[0,.02,-.78],bill);t([-.13,.03,.72],[.13,.03,.72],[0,.05,.45],white);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('wing',new T.Float32BufferAttribute(w,1));return g;}
export function createGulls({T,scene}){
 const uniforms={time:{value:0}},material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=shader=>{shader.uniforms.time=uniforms.time;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float time;\nattribute float wing;\nattribute float phase;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  {float glide=smoothstep(-.2,.35,sin(time*.55+phase*2.7));float beat=sin(time*8.+phase*5.);transformed.y+=wing*wing*mix(.3,.95*beat+.1,glide);transformed.x*=1.-.12*wing*abs(beat)*glide;}`);};
 const g=gullGeometry(T);g.setAttribute('phase',new T.InstancedBufferAttribute(Float32Array.from({length:GULLS},(_,i)=>i*1.31),1));
 const mesh=new T.InstancedMesh(g,material,GULLS);mesh.name='Måker';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const middle=new T.Vector3(),want=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3(),s=new T.Vector3();let placed=false;
 // hx, hz: the way the camera looks along the ground. ground(x,z) keeps them clear of a hill.
 function update(dt,pos,hx,hz,time,ground){uniforms.time.value=time;want.set(pos.x+hx*78,Math.max(pos.y,ground(pos.x+hx*78,pos.z+hz*78))+17,pos.z+hz*78);if(!placed||middle.distanceTo(want)>400){middle.copy(want);placed=true;}else middle.lerp(want,1-Math.exp(-dt*.9));
  for(let i=0;i<GULLS;i++){const R=17+i*5.5,dir=i%3?1:-1,a=time*(5.2/R+.05)*dir+i*2.399;p.set(middle.x+Math.cos(a)*R,middle.y+(i*3.7)%11+Math.sin(time*.4+i)*1.2,middle.z+Math.sin(a)*R);
   q.setFromEuler(e.set(0,dir>0?Math.PI-a:-a,-dir*.3));m.compose(p,q,s.setScalar(1.15+(i%3)*.15));mesh.setMatrixAt(i,m);}
  mesh.instanceMatrix.needsUpdate=true;}
 return {mesh,update,reset(){placed=false;}};
}
