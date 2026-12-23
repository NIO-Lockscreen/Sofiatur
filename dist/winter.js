// Winter (23 December 2026): in December, by the device's own calendar, there is snow on the ground, the roofs, the trees, the walls, the parked cars and along the roads. From January to
// November the game looks as it always has: nothing here is drawn, and no shader or colour is changed. The season is the one of the Santa hats (santa-hat.js santaSeason): it follows the
// calendar while the game is open, and ?jul=1 or ?jul=0 in the address decides instead. world.js dresses the world with it (season).
// The snow costs next to nothing to draw. How much of it lies on each corner of the world's triangles is worked out once, when winter comes (snowCover), kept as one byte a corner beside the
// normal (woven) and mixed into the colour in the vertex shader (teachSnow): no more triangles, no more draw calls, nothing per pixel. What is new to draw is a low bank along the roads (snow-banks.js) and a few
// hundred flakes in one draw call (createSnowfall); the flowers and most of the tufts by the road go.
import {ROAD,PATH,WINTER,lin} from './look.js';
import {PATH_COLOURS} from './street-details.js';
import {WAY_COLOUR} from './roadside.js';
import {LOOK as YARD} from './schoolyard.js';

// ---- Where it lies ---------------------------------------------------------------------------------------------------------------------
// How much snow is kept away from a colour, 0 to 127. The roads are ploughed: the asphalt and everything painted on it is bare, so that a child sees where to drive. What people walk and park
// on is trodden, half snow. On everything else, 0, it lies as it fell. Colours are what tells them apart, as every part of the world is drawn with a colour from look.js or its own module.
export const DEEP=127,BARE=127,PLOUGHED=121,TRODDEN=70;
const KEPT=new Map(),keep=(k,colours)=>{for(const c of colours)KEPT.set(c,k);};
keep(BARE,['#f1f1e8','#e9e9e1','#e8e9df','#efeee2',ROAD.dash,YARD.line,'#b4bcc0']); // lane lines, crossings, give-way teeth, parking bays, the court's lines and the tram's rails
keep(PLOUGHED,[ROAD.asphalt,ROAD.gravel,'#747b7e']); // asphalt and gravel alike, as one goes over into the other without a seam; turning circles and speed tables, as the road they lie in
keep(TRODDEN,[...PATH_COLOURS,PATH.paving,...Object.values(WAY_COLOUR),...YARD.asphalt,YARD.gravel,'#9b9a92','#676e72','#666d70','#757972','#6a7174','#6f7679','#888b82','#7a8081','#b4b2a2','#949b91','#7c8078','#9baba5']); // paths, yards and car parks
export const bareOf=colour=>KEPT.get(colour)||0;

const smooth=(a,b,v)=>{const t=v<=a?0:v>=b?1:(v-a)/(b-a);return t*t*(3-2*t);};
// The snow on each corner of loose triangles: normals N (normalised bytes, three a corner) and bare[i], how much is kept away from triangle i. It lies on what faces up, thinner the steeper it is,
// and not at all past about sixty degrees. 1 to 127 is how much. Added 128: a flat face that is white from above only, for the underside of an eave or a bridge is dry. The ground and the
// roads (kinds[i], world.js soft) are lit as one soft slope, so there the side one sees cannot be told from the normal; they are never seen from below, and snow stays on them on far steeper
// slopes than on a roof: only a wall of earth is bare (.4 as on the roofs until later on 23 December 2026: every bank had bright olive triangles). So it does on every other green slope,
// such as the bank of a path; C: the colours, one byte a channel. 128 alone: no snow, but out of doors,
// where a green slope too steep for snow, or the side of a hedge, is withered, with some rime on it (grass; not for buildings, which may be green all year).
export function snowCover(N,bare=null,kinds=null,grass=true,C=null){const S=new Uint8Array(N.length/3);
 for(let i=0,t=0;i<N.length;i+=9,t++){const w=DEEP-(bare?.[t]||0);if(!w)continue;const flat=!(kinds&&kinds[t]),earth=!flat||grass&&C&&C[i+1]>Math.max(C[i],C[i+2]),lo=earth?.1:.4,hi=earth?.34:.64;
  for(let c=0;c<3;c++){const y=Math.abs(N[i+3*c+1])/127,k=Math.round(w*smooth(lo,hi,y));S[i/3+c]=k?k+(flat?128:0):grass?128:0;}}
 return S;}

// Four bytes a corner for the graphics card: the normal, and the snow in the fourth, which is nothing outside December (S null). Below nothing is a flat face's snow, -127 no snow but withered.
export function woven(N,S=null){const n=N.length/3,W=new Int8Array(4*n);for(let i=0,j=0,k=0;i<n;i++,j+=4,k+=3){W[j]=N[k];W[j+1]=N[k+1];W[j+2]=N[k+2];if(S){const s=S[i];W[j+3]=s<128?s:s===128?-127:Math.max(-126,128-s);}}return W;}

// ---- How it is drawn --------------------------------------------------------------------------------------------------------------------
// The snow is a little lighter or darker as the ground under it is, so a white field still has its hollows and the foot of a wall its shade.
const SNOW=lin(WINTER.snow).map(v=>v.toFixed(4)).join(','),DECLARE='attribute vec4 snow;\n',LAY=`#include <color_vertex>
 {float b=floor(snow.w*127.+.5),k=b>-126.5?abs(b):0.,g=vColor.g-max(vColor.r,vColor.b);
  if(b!=0.&&g>0.)vColor.rgb=mix(vColor.rgb,dot(vColor.rgb,vec3(.3,.6,.1))*vec3(1.07,.95,.76),min(.85,1.8*g/vColor.g));
  if(b<-126.5&&g>0.)vColor.rgb=mix(vColor.rgb,vec3(${SNOW}),.38);
  if(k>0.){vec3 up=normal.y<0.?-normal:normal;if(b>0.||dot(up,cameraPosition-position)>0.)
  vColor.rgb=mix(vColor.rgb,vec3(${SNOW})*(.88+.3*min(.55,dot(vColor.rgb,vec3(.3,.5,.2)))),k/127.);}}`;
// The trees have a snow of their own (trees.js): it rises from the rim of a crown to its top, and where it passes a half the crown is white, so the snow has an edge without a corner there.
const WHITE=`vec3(${lin('#eef3f9').map(v=>v.toFixed(4)).join(',')})`;
export function teachTrees(shader){shader.vertexShader='attribute float snow;varying float vSnow;\n'+shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vSnow=snow;');
 shader.fragmentShader='varying float vSnow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,${WHITE},clamp((vSnow-.5)/max(fwidth(vSnow),.004)+.5,0.,1.));`);}
// A bare tree is no longer looked through as its leaves were from inside the crown: what comes within a few metres of the camera dissolves, as the houses do (see-through.js). Only the few
// meshes the camera is in are drawn with this (world.js).
export function teachNear(shader){shader.fragmentShader='const float BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);\n'+shader.fragmentShader.replace('void main() {',`void main() {
 {float d=length(vViewPosition);if(d<7.5){ivec2 q=ivec2(mod(gl_FragCoord.xy,4.));if((BAYER[q.x+q.y*4]+.5)/16.>smoothstep(4.2,7.5,d))discard;}}`);}
export function teachSnow(shader){shader.vertexShader=DECLARE+shader.vertexShader.replace('#include <color_vertex>',LAY);}

// ---- Snow in the air -------------------------------------------------------------------------------------------------------------------
// A light fall of big soft flakes round the camera, one draw call. Each flake falls in a box that goes with the camera and comes in again on the other side; the place is worked out in the
// shader from the time and a number of its own. Few enough that the road, the arrows and the signs are as easy to see as without.
export const FLAKES=600,AIR=[56,26,56];
export function createSnowfall({T,scene}){
 const uniforms={time:{value:0},eye:{value:new T.Vector3()},size:{value:1}},p=new Float32Array(3*FLAKES);
 for(let i=0;i<FLAKES;i++){p[3*i]=(i*.754878)%1;p[3*i+1]=(i*.569840)%1;p[3*i+2]=(i*.438579)%1;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`uniform float time,size;uniform vec3 eye;varying float vA;
  void main(){vec3 q=position,box=vec3(${AIR.map(v=>v.toFixed(1)).join(',')});float n=fract(q.x*7.31+q.z*3.17),fall=1.1+.9*n;
   vec3 w=q*box+vec3(time*.55+sin(time*(.5+n)+q.y*40.)*.7,-time*fall,time*.25+cos(time*(.4+n)+q.x*40.)*.6);
   vec3 r=mod(w-eye+box*.5,box)-box*.5;vec4 v=viewMatrix*vec4(eye+r,1.);gl_Position=projectionMatrix*v;float d=-v.z;
   gl_PointSize=clamp(size*(.08+.07*n)/max(d,.1),1.5,18.);vA=.85*smoothstep(1.5,5.,d)*(1.-smoothstep(20.,28.,length(r.xz)))*(1.-smoothstep(9.,13.,abs(r.y)));}`,
  fragmentShader:`varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.,a=vA*smoothstep(1.,.25,r);if(a<.01)discard;gl_FragColor=vec4(1.,1.,1.,a);
   #include <colorspace_fragment>
  }`});
 const mesh=new T.Points(g,material);mesh.name='Snøfnugg';mesh.frustumCulled=false;mesh.renderOrder=4;
 return {mesh,show(on){if(on)scene.add(mesh);else scene.remove(mesh);},update(time,camera,pixels){uniforms.time.value=time%4000;uniforms.eye.value.copy(camera.position);uniforms.size.value=pixels*camera.projectionMatrix.elements[5]/2;}};
}
