// Soap bubbles behind the car (the reward for the ninth trip, 3 October 2026; on the start screen an alternative to the rainbow trail
// and Ludvig). Since 22 December 2026 (from Sofias by) they look like real soap bubbles: clear in the middle, a rim where
// pink, green, gold and blue stream slowly round in the film, a window mirrored high on one side and its light low on the other. They are blown up
// from nothing, sway and wobble as they rise, and pop into a ring of drops. Each is a flat square facing the camera with the ball drawn in its
// shader (perfectly round at any size, two triangles each), and all of them are one draw call.
export function createBubbles({T,scene,max=84,rate=13}){
 const quad=new T.InstancedBufferGeometry();quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3]);quad.instanceCount=0;
 const place=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage),film=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
 quad.setAttribute('place',place);quad.setAttribute('film',film); // place: where and how big. film: its own number, how far it has popped (0 to 1), how wide it is just now (1 is round), how much of it shows
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},light:{value:1}},
  vertexShader:`attribute vec4 place;attribute vec4 film;varying vec2 vU;varying vec4 vF;
   void main(){vU=position.xy*1.5;vF=film;vec4 p=modelViewMatrix*vec4(place.xyz,1.);vF.w*=smoothstep(.7,2.6,-p.z);p.xy+=vU*place.w*vec2(film.z,1./film.z);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float time,light;varying vec2 vU;varying vec4 vF;
   vec3 soap(float t){vec3 c=.5+.5*cos(6.2832*(t+vec3(.02,.36,.68)));return c*c;}
   void main(){float r=length(vU),seed=vF.x,pop=vF.y;vec3 c=vec3(0.);float a=0.;
    if(pop<.5&&r<1.){
     float z=sqrt(1.-r*r),f=1.-z;
     // The film: thin at the top and thick at the bottom, streaming slowly round. How thick it is gives the colour.
     float th=seed*3.7-vU.y*.42+f*1.25+.2*sin(vU.x*2.6+time*.7+seed*20.+1.7*sin(vU.y*2.4-time*.5+seed*9.));
     vec3 col=mix(vec3(.93,.97,1.),soap(th),.35+.65*smoothstep(.02,.5,f));
     float body=.05+.2*smoothstep(.0,.62,f)+.62*smoothstep(.5,.97,f);
     // The window high on the left, bent as on a ball, a round dot by it, and the light coming out low on the right.
     vec2 w=vU-vec2(-.41,.44);w=vec2(w.x*.73+w.y*.68,-w.x*.68+w.y*.73);w.y+=w.x*w.x*1.15;
     float hi=smoothstep(.27,.2,abs(w.x))*smoothstep(.125,.075,abs(w.y))+smoothstep(.075,.045,length(vU-vec2(-.71,.1)));
     float low=smoothstep(.72,.99,dot(vU/max(r,.01),vec2(.68,-.73)))*smoothstep(.075,.0,abs(r-.8));
     float shine=min(1.,hi*.95+low*.6),edge=smoothstep(1.,.955,r)*(1.-pop*2.);
     a=min(1.,body+shine);c=mix(col,vec3(1.),shine/max(.001,body+shine));a*=edge;
    }
    if(pop>0.){ // burst: a ring of drops flying out
     float n=11.,g=atan(vU.y,vU.x)/6.2832*n+seed*7.,k=(floor(g)+.5-seed*7.)/n*6.2832,far=.86+.5*pop+.1*sin(floor(g)*7.);
     float d=length(vU-far*vec2(cos(k),sin(k))),q=smoothstep(.1*(1.1-pop),.02,d)*(1.-pop*.6);c=mix(c,vec3(.95,.98,1.),q);a=max(a,q);
    }
    a*=vF.w;if(a<.01)discard;gl_FragColor=vec4(c*light,a);
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(quad,material);mesh.name='Såpebobler';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=3;scene.add(mesh);
 const bubbles=[],pool=[],was={x:0,z:0,set:false};let on=false,carry=0,seed=1;
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 function clear(){while(bubbles.length)pool.push(bubbles.pop());quad.instanceCount=0;mesh.visible=false;carry=0;was.set=false;}
 function setOn(value){if(!!value===on)return;on=!!value;clear();} // already on: kept as it is (a visit to KIWI applies the rewards again)
 // One bubble. Most are small, a few are really big, as when you blow slowly.
 function blow(x,y,z,vx,vy,vz,big=1){
  if(bubbles.length>=max)return;const b=pool.pop()||{},k=rnd();
  b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.r=(k<.55?.09+rnd()*.12:k<.88?.22+rnd()*.16:.42+rnd()*.2)*big;b.age=0;b.life=2.6+rnd()*2.6;b.ph=rnd()*6.28;b.id=rnd();b.up=.35+rnd()*.5;bubbles.push(b);
 }
 function update(dt,pos,facing,light=1,lift=0){
  if(on&&pos){
   const h=Math.hypot(facing.x,facing.z)||1,fx=facing.x/h,fz=facing.z/h;let vx=was.set?(pos.x-was.x)/Math.max(dt,.004):0,vz=was.set?(pos.z-was.z)/Math.max(dt,.004):0;const v=Math.hypot(vx,vz);if(v>45)vx=vz=0;was.x=pos.x;was.z=pos.z;was.set=true;
   // Blown out at the back. They keep some of the car's speed at first, so a cloud of them follows it down the road.
   carry+=dt*(v>1?rate:rate*.5);while(carry>=1){carry--;const side=(rnd()-.5)*1.7;blow(pos.x-fx*2.3-fz*side,pos.y+lift+.55+rnd()*.7,pos.z-fz*2.3+fx*side,vx*.72-fx*(.4+rnd())+(rnd()-.5),.5+rnd()*.9,vz*.72-fz*(.4+rnd())+(rnd()-.5));}
  }
  let n=0;const A=place.array,B=film.array;material.uniforms.time.value+=dt;material.uniforms.light.value=light;
  for(let i=0;i<bubbles.length;i++){const b=bubbles[i];b.age+=dt;if(b.age>=b.life){pool.push(b);continue;}bubbles[n]=b;
   const d=Math.exp(-dt*.75);b.vx*=d;b.vz*=d;b.vy+=(b.up-b.vy)*(1-Math.exp(-dt*1.4));b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
   // Swells up from the wand, wobbles most when it is new, and pops at the end.
   const g=Math.min(1,b.age/.45),s=1-Math.pow(1-g,3),pop=Math.max(0,1-(b.life-b.age)/.24),w=1+Math.sin(b.age*(7-b.r*5)+b.ph)*(.035+.13*Math.exp(-b.age*1.6)),k=n*4;
   A[k]=b.x+Math.sin(b.age*1.6+b.ph)*.16;A[k+1]=b.y+Math.sin(b.age*2.3+b.ph*2)*.05;A[k+2]=b.z+Math.cos(b.age*1.3+b.ph)*.12;A[k+3]=b.r*s*(1+.12*pop);B[k]=b.id;B[k+1]=pop;B[k+2]=w;B[k+3]=Math.min(1,b.age*6);n++;}
  bubbles.length=n;quad.instanceCount=n;mesh.visible=n>0;if(n)for(const a of [place,film]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
 }
 return {setOn,update,clear,blow,mesh,bubbles,isOn:()=>on};
}
