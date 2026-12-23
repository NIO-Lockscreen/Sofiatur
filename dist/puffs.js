// Little puffs (22 December 2026): soft dust from the wheels when the car sets off, brakes hard, drifts or lands from a hop, golden sparkles where a star is swept up, and
// the water of the fire engine's cannon. One instanced mesh for all of them, a fixed number, recycled: flat squares that face the camera, each with its shape drawn in the
// shader (a soft uneven cloud, a four-pointed sparkle, a round drop), so nothing has a hard edge. Nothing random: a counter spreads them.
const DUST=0,GLITTER=1,WATER=2;
export function createPuffs({T,scene,max=96,draw=true}){
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 vU;varying vec3 vC,vK; // instanceMatrix holds no matrix here: (size, how much it shows, its kind), (its angle, its number) and the place
   void main(){vec3 k=instanceMatrix[0].xyz;vK=vec3(k.y,k.z,instanceMatrix[1].y);vC=instanceColor;float a=instanceMatrix[1].x,c=cos(a),s=sin(a);vU=vec2(c*position.x+s*position.y,c*position.y-s*position.x);
    vec4 p=viewMatrix*vec4(instanceMatrix[3].xyz,1.);p.xy+=position.xy*k.x;gl_Position=projectionMatrix*p;
    vec4 q=projectionMatrix*vec4(p.xy,min(p.z+k.x*1.6,-.2),1.);gl_Position.z=q.z/q.w*gl_Position.w;} // measured a little nearer than it is, or the road would cut it off in a straight line`,
  fragmentShader:`varying vec2 vU;varying vec3 vC,vK;
   void main(){float r=length(vU),a=vK.x;vec3 c=vC;
    if(vK.y<.5){float g=atan(vU.y,vU.x);r*=1.16+.09*sin(g*3.+vK.z)+.06*sin(g*5.-vK.z*2.);a*=smoothstep(1.,.1,r);}
    else if(vK.y<1.5){float s=pow(abs(vU.x),.6)+pow(abs(vU.y),.6);a*=min(1.,smoothstep(1.,.72,s)+.35*smoothstep(.7,0.,r));c=mix(c,vec3(1.),smoothstep(.75,.35,s));}
    else{a*=smoothstep(1.,.75,r);c=mix(c,vec3(1.),smoothstep(.5,.1,length(vU-vec2(-.3,.35))));}
    if(a<.01)discard;gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),material,max),at=mesh.instanceMatrix;
 mesh.name='Støvskyer';at.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.renderOrder=2;scene.add(mesh);
 const COLOURS=[['#e9e2d2','#ded7c7','#f1ece0'],['#ffd23f','#ffe27a','#ffb52e'],['#8fd0ff','#b9e4ff','#a4dafe']].map(l=>l.map(c=>new T.Color(c))),dress=on=>(on?['#f7faff','#e9f0f8','#ffffff']:['#e9e2d2','#ded7c7','#f1ece0']).forEach((c,i)=>COLOURS[DUST][i].set(c));for(let i=0;i<max;i++)mesh.setColorAt(i,COLOURS[0][0]); // in December the wheels throw up snow (winter.js)
 const pool=Array.from({length:max},()=>({life:0,age:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,kind:DUST,c:0}));let next=0,count=0;
 function add(kind,x,y,z,vx,vy,vz,r,life){const o=pool[next];next=(next+1)%max;o.kind=kind;o.x=x;o.y=y;o.z=z;o.vx=vx;o.vy=vy;o.vz=vz;o.r=r;o.life=life;o.age=0;o.c=count++;}
 const spread=k=>((count*k)%1)*2-1; // -1..1, evenly spread over the calls
 function dust(x,y,z,vx=0,vz=0){add(DUST,x+spread(.618)*.18,y+.2,z+spread(.382)*.18,vx+spread(.755)*.9,.7+.5*Math.abs(spread(.569)),vz+spread(.245)*.9,.5+.3*Math.abs(spread(.448)),.8);}
 function glitter(x,y,z,n=7){for(let i=0;i<n;i++){const a=i/n*Math.PI*2+count;add(GLITTER,x,y,z,Math.cos(a)*3.1,2.6+1.4*Math.abs(spread(.618)),Math.sin(a)*3.1,.3,.7);}}
 function water(x,y,z,vx,vy,vz){add(WATER,x,y,z,vx+spread(.618)*.7,vy+spread(.382)*.5,vz+spread(.755)*.7,.13+.07*Math.abs(spread(.448)),1);}
 function splash(x,y,z,R,n=20){for(let i=0;i<n;i++){const a=i/n*Math.PI*2;add(WATER,x+Math.cos(a)*R,y+.2,z+Math.sin(a)*R,Math.cos(a)*(2+spread(.618)),5+2*Math.abs(spread(.382)),Math.sin(a)*(2+spread(.618)),.42,1.3);}}
 function update(dt){let n=0;const A=at.array;for(const o of pool){if(o.age>=o.life)continue;o.age+=dt;if(o.age>=o.life)continue;const t=o.age/o.life;
   if(o.kind)o.vy-=8*dt;else{const k=1-Math.min(1,2.2*dt);o.vx*=k;o.vz*=k;o.vy*=k;}o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
   const r=o.r*(o.kind===DUST?.45+t*1.3:o.kind===GLITTER?1-t*t:.7+.6*t);if(r<=.004)continue;const i=n*16;
   A[i]=r;A[i+1]=o.kind===DUST?.62*Math.min(1,t*8)*(1-t)*(1-t*.4):Math.min(1,(1-t)*4);A[i+2]=o.kind;A[i+4]=o.kind===GLITTER?o.c+t*5:0;A[i+5]=o.c*1.7;A[i+12]=o.x;A[i+13]=o.y;A[i+14]=o.z;mesh.setColorAt(n++,COLOURS[o.kind][o.c%3]);}
  mesh.count=n;mesh.visible=draw&&n>0;if(n){at.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}}
 function clear(){for(const o of pool)o.age=o.life;mesh.count=0;mesh.visible=false;}
 return {mesh,dress,dust,glitter,water,splash,update,clear,pool};
}
