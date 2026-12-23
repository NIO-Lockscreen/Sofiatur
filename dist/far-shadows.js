// Shadows beyond the car's own shadow box (23 December 2026). The sun's shadow map is a box of 124 m round the car, sharp, drawn again every frame. Past it nothing cast a shadow:
// the houses up the hill, the woods and the far side of every valley were lit as flat as a drawing. Here is a second, coarse map of 520 m, of the things that stand still only
// (the ground, the buildings, the trees). It is drawn again when the car has gone some way, a few meshes per frame into the map that is not in use, and then the two change places,
// so no frame carries more than a small part of it. Where the near box ends the one goes over into the other.
// The maps are 16-bit depth textures compared by the graphics card itself (four smoothed reads per pixel, and only outside the near box).
export const FAR={size:2048,half:260,ahead:95,move:42,depth:900,batch:60000};
const PARS=`#ifdef USE_SHADOWMAP
 uniform highp sampler2DShadow farMap;uniform float farOn;varying vec3 vFar;
 float farShadow(){vec2 e=abs(vFar.xy*2.-1.);float m=max(e.x,e.y);if(farOn<.5||m>=1.||vFar.z>=1.)return 1.;const float t=${(.8/FAR.size).toFixed(8)};
  float s=texture(farMap,vec3(vFar.xy+vec2(-.4,-1.)*t,vFar.z))+texture(farMap,vec3(vFar.xy+vec2(1.,-.4)*t,vFar.z))+texture(farMap,vec3(vFar.xy+vec2(.4,1.)*t,vFar.z))+texture(farMap,vec3(vFar.xy+vec2(-1.,.4)*t,vFar.z));
  return mix(s*.25,1.,smoothstep(.84,1.,m));}
#endif
`;
const HEAD='float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {';
const BOTH=`float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowIntensity,float shadowBias,float shadowRadius,vec4 shadowCoord){
 vec2 e=abs(shadowCoord.xy*2.-1.);float k=smoothstep(.86,.98,max(e.x,e.y)),s=1.;
 if(k<1.)s=nearShadow(shadowMap,shadowMapSize,shadowIntensity,shadowBias,shadowRadius,shadowCoord);if(k>0.)s=mix(s,farShadow(),k);return s;}
`;
export function createFarShadows({T,renderer,direction:d}){
 const uniforms={farMap:{value:null},farOn:{value:0},farMatrix:{value:new T.Matrix4()}},chunk=T.ShaderChunk.shadowmap_pars_fragment;
 if(!chunk.includes(HEAD))return null; // another three.js: the near shadows alone
 // The point looked up lies .75 m out from the surface, on the side the sun is on (the pieces of the roads are laid either way up).
 // Teach a material's shader to look in the far map where the near one ends. Called from its onBeforeCompile.
 const near=chunk.replace(HEAD,HEAD.replace('getShadow','nearShadow')),cut=near.lastIndexOf('#endif'),fragment=PARS+near.slice(0,near.indexOf('vec2 cubeToUV'))+BOTH+near.slice(near.indexOf('vec2 cubeToUV'),cut)+near.slice(cut);
 // The near shadows too look their point up a little way out from the surface, along its normal; but five in six of the level pieces of the ground and the roads are laid upside down
 // (both sides are drawn, so it does not show), and there the point went into the ground, which then lay in its own shadow: fine stripes on every slope. Now the way out is always
 // towards the sun (23 December 2026).
 const OUT='vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );',corner=T.ShaderChunk.shadowmap_vertex,sunward=corner.replace(OUT,OUT+`if(dot(shadowWorldNormal,vec3(${d.map(v=>v.toFixed(5)).join(',')}))<0.)shadowWorldNormal=-shadowWorldNormal;`);
 function teach(shader){Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_pars_vertex>','#include <shadowmap_pars_vertex>\n#ifdef USE_SHADOWMAP\nuniform mat4 farMatrix;varying vec3 vFar;\n#endif')
   .replace('#include <shadowmap_vertex>',sunward+'\n#ifdef USE_SHADOWMAP\n{vec3 away=vec3(farMatrix[0].z,farMatrix[1].z,farMatrix[2].z);vFar=(farMatrix*vec4(worldPosition.xyz+shadowWorldNormal*(dot(shadowWorldNormal,away)>0.?-.75:.75),1.)).xyz;}\n#endif');
  shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',fragment);}
 const target=()=>{const map=new T.DepthTexture(FAR.size,FAR.size,T.UnsignedShortType);map.compareFunction=T.LessEqualCompare;map.minFilter=map.magFilter=T.LinearFilter;
  return {rt:new T.WebGLRenderTarget(FAR.size,FAR.size,{format:T.RedFormat,depthTexture:map,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false}),map,matrix:new T.Matrix4()};};
 let front=target(),back=target(),job=null;renderer.initRenderTarget(front.rt);uniforms.farMap.value=front.map; // an empty map of the right kind until the first is drawn: a shader cannot run without one
 const at=new T.Vector3(1e9,0,0),aim=new T.Vector3(),scene=new T.Scene(),items=[];scene.matrixWorldAutoUpdate=false;
 const depth=()=>new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:2.5,polygonOffsetUnits:4}),plain=depth(),many=depth();
 const camera=new T.OrthographicCamera(-FAR.half,FAR.half,FAR.half,-FAR.half,1,FAR.depth),unit=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 // The light's own axes on the map, as in look.js, so the map moves in whole texels and its shadows do not crawl.
 let rx=d[2],rz=-d[0];const rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;const ux=d[1]*rz,uy=d[2]*rx-d[0]*rz,uz=-d[1]*rx,texel=2*FAR.half/FAR.size;
 // What casts: a stand-in for each mesh that never moves, with the same geometry.
 function add(mesh){const g=mesh.geometry,o=mesh.isInstancedMesh?new T.InstancedMesh(g,many,0):new T.Mesh(g,plain);if(mesh.isInstancedMesh){o.instanceMatrix=mesh.instanceMatrix;o.count=mesh.count;}
  o.matrixAutoUpdate=false;o.frustumCulled=false;o.visible=false;scene.add(o);const s=mesh.isInstancedMesh?mesh.boundingSphere:g.boundingSphere;items.push({o,s,get n(){return g.attributes.position.count/3*(o.count??1);}});}
 function start(){let {x,y,z}=aim;const a=x*rx+z*rz,b=x*ux+y*uy+z*uz,da=Math.round(a/texel)*texel-a,db=Math.round(b/texel)*texel-b;x+=da*rx+db*ux;y+=db*uy;z+=da*rz+db*uz;at.copy(aim);
  camera.position.set(x+d[0]*FAR.depth/2,y+d[1]*FAR.depth/2,z+d[2]*FAR.depth/2);camera.lookAt(x,y,z);camera.updateMatrixWorld();
  const u=x*rx+z*rz,v=x*ux+y*uy+z*uz;job=items.filter(({s})=>{const c=s.center,r=s.radius+FAR.half;return Math.abs(c.x*rx+c.z*rz-u)<r&&Math.abs(c.x*ux+c.y*uy+c.z*uz-v)<r;});job.first=true;}
 function step(limit){let n=0;const part=[];while(job.length&&(n===0||n+job.at(-1).n<limit)){const q=job.pop();n+=q.n;q.o.visible=true;part.push(q);}
  const clear=renderer.autoClear,was=renderer.getRenderTarget();renderer.autoClear=job.first;renderer.setRenderTarget(back.rt);renderer.render(scene,camera);renderer.setRenderTarget(was);renderer.autoClear=clear;job.first=false;for(const q of part)q.o.visible=false;
  if(job.length)return;job=null;back.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).premultiply(unit);[front,back]=[back,front];uniforms.farMap.value=front.map;uniforms.farMatrix.value.copy(front.matrix);uniforms.farOn.value=1;}
 // Each frame, before the picture is drawn: the car at (x,y,z), looking along (hx,hz). all: the whole map at once (while loading, and after a jump to another place).
 function update(x,y,z,hx,hz,all=false){aim.set(x+hx*FAR.ahead,y,z+hz*FAR.ahead);const gone=Math.hypot(aim.x-at.x,aim.z-at.z);if(gone>FAR.half){all=true;job=null;}
  if(!job&&gone>FAR.move)start();if(job)do step(all?Infinity:FAR.batch);while(all&&job);}
 return {teach,add,update,uniforms,items};
}
