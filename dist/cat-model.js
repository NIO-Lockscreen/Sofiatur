// The cat (22 December 2026, from a photograph of a long-haired forest cat): brown tabby fur with dark stripes down the sides and rings on the legs, an M on the forehead, a
// big golden ruff round the neck, a white chin, green eyes, tufts in the ears and a bushy tail with a dark tip. It is the reward for the second trip to the kindergarten in
// Sofias biltur, and both the cat to ride and the pet cats in Sofias by; the file is the same in both games. About the car's size, forward is −z and the ground is y = 0.
// The fur is some five thousand flat locks laid along the body, a few triangles each, in one mesh for every part that moves. A lock knows how dark, how golden and how shaded it
// is (tone), and the shader mixes the colours from that, so the cat takes any paint: brown is its own (CAT_TABBY), and another colour gives a tabby in shades of it.
// update() swings the legs in a bounding gallop at the car's speed, bobs the body and sways the tail; standing still it breathes and flicks its tail and ears.
export const CAT_TABBY='#80694e';
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};

// Collects one part's skin and locks into a single geometry. p, n: a point and the way out of the skin there; tone: [how dark, how golden, light or shaded (1 is even)].
// locks: how many of them there are, 1 for a cat to ride; a small cat seen from afar gets by with fewer and wider ones.
function pelt(T,rnd,locks=1){
 const P=[],N=[],C=[],I=[];const vert=(x,y,z,n,t,k=1)=>{P.push(x,y,z);N.push(n[0],n[1],n[2]);C.push(t[0],t[1],t[2]*k);return P.length/3-1;};
 const self={
  // The skin of an ellipsoid (centre c, radii r), coloured by tone(p, n).
  ball(c,r,tone,w=26,h=18){if(locks<1){w=Math.ceil(w*.65);h=Math.ceil(h*.65);}const base=P.length/3;for(let i=0;i<=h;i++)for(let j=0;j<=w;j++){const a=i/h*Math.PI,b=j/w*Math.PI*2,d=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)],m=[d[0]/r[0],d[1]/r[1],d[2]/r[2]],l=Math.hypot(...m),p=[c[0]+d[0]*r[0],c[1]+d[1]*r[1],c[2]+d[2]*r[2]],n=m.map(v=>v/l);vert(...p,n,tone(p,n));}
   for(let i=0;i<h;i++)for(let j=0;j<w;j++){const a=base+i*(w+1)+j,b=a+w+1;I.push(a,a+1,b,a+1,b+1,b);}return self;},
  // One lock: a leaf from p along dir (a unit vector), len long and wid wide, lying close to the skin and lit like it (lit(q): the way out of the body at q), so only its
  // colour and its edge tell it from the next one.
  lock(p,n,dir,len,wid,tone,lit=()=>n){let s=[n[1]*dir[2]-n[2]*dir[1],n[2]*dir[0]-n[0]*dir[2],n[0]*dir[1]-n[1]*dir[0]];const l=Math.hypot(...s)||1;s=s.map(v=>v/l*wid/2);const at=(k,w,q)=>[0,1,2].map(i=>p[i]+dir[i]*len*k+s[i]*w+n[i]*q*len),t2=[tone[0]*.94,Math.min(1,tone[1]+.1),tone[2]],put=(q,t,k)=>vert(...q,lit(q),t,k);
   const a=put(at(-.08,-.8,-.05),tone,.9),b=put(at(-.08,.8,-.05),tone,.9),c=put(at(.45,-1,.04),tone,.98),d=put(at(.45,1,.04),tone,.98),e=put(at(1,(rnd()-.5)*.9,0),t2,1.06);I.push(a,c,b,b,c,d,c,e,d);return self;},
  // n locks spread evenly over an ellipsoid (r) where ok(p, n) allows, combed the way flow(p, n) says (made to follow the skin and lifted off it by lift).
  comb(c,r,count,{ok=()=>true,flow,lift=.3,len=.2,wid=.09,tone}){count=Math.round(count*locks);wid/=Math.sqrt(locks);const lit=q=>{const m=q.map((v,k)=>(v-c[k])/r[k]**2),l=Math.hypot(...m)||1;return m.map(v=>v/l);};for(let i=0;i<count;i++){const y=1-(i+.5)/count*2,q=Math.sqrt(1-y*y),a=i*2.399963,d=[Math.cos(a)*q,y,Math.sin(a)*q],m=[d[0]/r[0],d[1]/r[1],d[2]/r[2]],l=Math.hypot(...m),n=m.map(v=>v/l),p=d.map((v,k)=>c[k]+v*r[k]);if(!ok(p,n))continue;
    const f=flow(p,n),along=f[0]*n[0]+f[1]*n[1]+f[2]*n[2],g=f.map((v,k)=>v-n[k]*along+(rnd()-.5)*.36),gl=Math.hypot(...g)||1,dir=g.map((v,k)=>v/gl+n[k]*lift),dl=Math.hypot(...dir),t=tone(p,n),k=.75+rnd()*.5;self.lock(p,n,dir.map(v=>v/dl),len*k,wid*(.8+rnd()*.4),[clamp(t[0]+(rnd()-.5)*.1),clamp(t[1]+(rnd()-.5)*.24),t[2]*(.96+rnd()*.08)],lit);}return self;},
  mesh(material,parent){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('tone',new T.Float32BufferAttribute(C,3));g.setIndex(I);const m=new T.Mesh(g,material);m.castShadow=true;m.userData.live=true;parent.add(m);return m;}}; // live: never joined with others (it would lose its tones)
 return self;}

export function createCat(T,{logos={},locks=1}={}){
 const group=new T.Group();group.name='Katt';let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 // The coat: the paint, mixed with a golden and a dark shade of it by each lock's tone. Both sides of a lock are lit as the skin under it.
 const coat=new T.MeshStandardMaterial({color:CAT_TABBY,roughness:.9,side:T.DoubleSide}),gold={value:new T.Color()},dark={value:new T.Color()};
 coat.onBeforeCompile=s=>{s.uniforms.uGold=gold;s.uniforms.uDark=dark;s.vertexShader='attribute vec3 tone;varying vec3 vTone;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTone=tone;');
  s.fragmentShader='varying vec3 vTone;uniform vec3 uGold,uDark;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(mix(diffuseColor.rgb,uGold,vTone.y),uDark,vTone.x)*vTone.z;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);');};
 coat.customProgramCacheKey=()=>'cat-coat';
 const std=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness}),flat=color=>new T.MeshBasicMaterial({color});
 const light=std('#f3ead9',.9),pink=std('#d98476',.6),inner=std('#e6cbb8',.8),line=std('#2a1d18',.7),iris=flat('#a3b84c'),rim=flat('#1c1613'),pupil=flat('#101214'),shine=flat('#ffffff'),whisker=flat('#fbf8f0');
 const sphere=new T.SphereGeometry(1,18,12),limb=new T.CylinderGeometry(1,.8,1,8);
 function part(g,m,[x,y,z],[sx,sy,sz]=[1,1,1],parent=body){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;parent.add(o);return o;}
 const body=new T.Group();group.add(body);
 // ---- The body: a stocky barrel with a dark line along the back, broken stripes down the sides and a golden belly ----
 const torso=new T.Group();body.add(torso);const B={c:[0,1.27,.15],r:[.76,.7,1.42]};
 const sides=(p,out=0)=>{const a=Math.atan2(Math.abs(p[0])/B.r[0],(p[1]-B.c[1])/B.r[1]),w=Math.sin(p[2]*10.2+.8*Math.sin(a*2.6+p[2]*2)+.5*Math.sin(p[2]*3.1)); // a: from the back (0) round to the belly (π)
  return [Math.max(.86*step(.25,.8,w)*(1-step(1.55,2.15,a)),1-step(.12,.42,a))+out,.12+.85*step(1.45,2.3,a),.96+.06*Math.sin(p[2]*13+a*5)];};
 const hide=pelt(T,rnd,locks).ball(B.c,B.r,p=>sides(p),40,26).ball([0,1.36,-.72],[.72,.7,.72],p=>[sides(p)[0]*.7,.45,.98],26,18);hide.mesh(coat,torso);
 const back=(p,n)=>[n[0]*.2,-.5*Math.abs(n[0])-.12,1];
 const fuzz=pelt(T,rnd,locks).comb(B.c,B.r,1250,{ok:p=>p[2]>-.75,flow:back,lift:.13,len:.24,wid:.085,tone:p=>sides(p)}).comb([0,1.36,-.72],[.72,.7,.72],300,{ok:(p,n)=>n[2]<.4&&p[1]>.9,flow:back,lift:.16,len:.25,wid:.085,tone:p=>[sides(p)[0]*.7,.45,1]}).mesh(coat,torso);
 fuzz.userData.fuzz=true;group.userData.fluff=.055; // for the saddle (ride-kit.js): it is laid on the skin, this far out, over the locks
 // The ruff: long golden locks round the neck and down the chest, a dark one here and there.
 const ruffTone=(p,n)=>[rnd()<.09?.6:.05,.62+.35*step(.2,-.9,n[1]),1.02];
 pelt(T,rnd,locks).ball([0,1.62,-1.12],[.56,.56,.52],()=>[.1,.7,.86],22,14).comb([0,1.56,-1.08],[.66,.68,.5],520,{ok:(p,n)=>n[1]<.86,flow:(p,n)=>[n[0]*.55,-.75,.42-.5*Math.max(0,-n[2])],lift:.36,len:.42,wid:.1,tone:ruffTone}).comb([0,1.28,-1.2],[.46,.52,.4],210,{ok:(p,n)=>n[2]<.2,flow:()=>[0,-1,.1],lift:.32,len:.38,wid:.1,tone:()=>[rnd()<.07?.4:0,.95,1.06]}).mesh(coat,body);
 // ---- The head: broad, with fluffy cheeks, an M on the forehead and stripes from the eyes ----
 const head=new T.Group();head.position.set(0,1.92,-1.5);body.add(head);const H=[.62,.54,.55];
 const face=(p,n)=>[.5*step(.25,.5,p[1])*step(.15,-.1,-p[2])+.55*step(.3,.5,p[2]),.3+.4*step(.05,-.35,p[1]),1];
 const fur=pelt(T,rnd,locks).ball([0,0,0],H,face,30,20).ball([0,-.03,-.42],[.15,.21,.17],()=>[0,.95,1.02],14,10);
 fur.comb([0,0,0],H,560,{ok:(p,n)=>n[2]>-.72,flow:(p,n)=>[n[0]*.6,-.2+.5*n[1],1],lift:.15,len:.17,wid:.065,tone:face}).comb([0,-.1,.02],[.62,.46,.46],330,{ok:(p,n)=>Math.abs(n[0])>.5&&n[1]<.55&&n[2]>-.62,flow:(p,n)=>[Math.sign(n[0])*.7,-.8,.35],lift:.36,len:.29,wid:.08,tone:(p,n)=>[rnd()<.12?.6:.04,.75,1.03]});
 // A streak: dark locks end to end along a line over the face.
 const streak=(pts,w)=>{const at=([x,y])=>{const z=-H[2]*Math.sqrt(Math.max(0,1-(x/H[0])**2-(y/H[1])**2)),m=[x/H[0]**2,y/H[1]**2,z/H[2]**2],l=Math.hypot(...m);return {p:[x+m[0]/l*.022,y+m[1]/l*.022,z+m[2]/l*.022],n:m.map(v=>v/l)};};
  for(let i=0;i<pts.length-1;i++){const a=at(pts[i]),b=at(pts[i+1]),d=b.p.map((v,k)=>v-a.p[k]),l=Math.hypot(...d);fur.lock(a.p,a.n,d.map(v=>v/l),l*1.5,w,[1,0,1.1]);}};
 streak([[0,.24],[0,.33],[0,.42],[0,.5]],.075);
 for(const s of [-1,1]){streak([[s*.1,.27],[s*.105,.36],[s*.12,.45]],.07);streak([[s*.21,.3],[s*.22,.37],[s*.25,.44]],.065);streak([[s*.1,.27],[s*.16,.24],[s*.21,.3]],.05);
  streak([[s*.39,.08],[s*.47,.03],[s*.54,-.03]],.07);streak([[s*.36,-.08],[s*.44,-.14],[s*.5,-.2]],.06);}
 fur.mesh(coat,head);
 for(const s of [-1,1]){part(sphere,light,[s*.12,-.2,-.55],[.155,.115,.12],head);
  part(sphere,rim,[s*.232,.09,-.462],[.148,.14,.08],head).rotation.z=s*.3;part(sphere,iris,[s*.232,.09,-.481],[.128,.122,.08],head);part(sphere,pupil,[s*.226,.09,-.55],[.066,.094,.022],head);part(sphere,shine,[s*.226+.035,.135,-.568],[.032,.034,.014],head);part(sphere,shine,[s*.226-.03,.045,-.566],[.015,.016,.01],head);
  const smile=part(new T.TorusGeometry(.075,.014,6,12,Math.PI),line,[s*.074,-.2,-.672],[1,.8,1],head);smile.rotation.z=Math.PI;
  for(const tilt of [-.16,0,.16]){const w=part(limb,whisker,[s*.44,-.16+tilt*.34,-.54],[.008,.56,.008],head);w.rotation.set(0,s*.22,s*(Math.PI/2-tilt));}}
 part(sphere,light,[0,-.31,-.47],[.18,.11,.14],head);part(sphere,line,[0,-.075,-.62],[.088,.062,.05],head);part(sphere,pink,[0,-.075,-.637],[.074,.05,.046],head);part(limb,line,[0,-.155,-.66],[.01,.09,.01],head);
 const earShape=new T.ConeGeometry(1,1,4,3),earTone=(x,y)=>[.35+.6*step(.2,.5,y),.35,1];
 const ears=[-1,1].map(s=>{const ear=new T.Group();ear.position.set(s*.35,.38,.0);head.add(ear);const q=pelt(T,rnd,locks),n0=[0,.3,.95];
  // The shell of the ear as locks from its rim, and the ear itself as a cone with tones of its own.
  const g=earShape.toNonIndexed();g.rotateY(Math.PI/4);g.scale(.28,.5,.15);g.translate(0,.21,0);g.computeVertexNormals();const p=g.attributes.position,t=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)t.set(earTone(p.getX(i),p.getY(i)),i*3);g.deleteAttribute('uv');g.setAttribute('tone',new T.BufferAttribute(t,3));const shell=new T.Mesh(g,coat);shell.castShadow=true;shell.userData.live=true;ear.add(shell);
  const hole=part(new T.ConeGeometry(1,1,4),inner,[0,.175,-.085],[.2,.37,.05],ear);hole.geometry.rotateY(Math.PI/4);
  for(let i=0;i<5;i++)q.lock([(i-2)*.045+s*-.03,.03+.02*(i%2),-.13],[0,0,-1],[(-s*.35+(i-2)*.12),.93,-.12],.24+.05*(i%3),.05,[0,1,1.25]);
  for(let i=0;i<3;i++)q.lock([0,.41,0],n0,[(i-1)*.16,.98,.05],.14,.04,[1,0,1]);for(let i=0;i<9;i++){const u=i/8;q.lock([s*(.18-.16*u),-.02+.4*u,.03],n0,[s*.24,.95,.2],.15,.05,[.45,.4,1]);}
  q.mesh(coat,ear);ear.rotation.set(.04,s*-.2,-s*.2);return ear;});
 // ---- The legs hang from the shoulders and hips: dark rings, soft paws with toes; fluffy trousers behind ----
 const legs=[[-.37,-.78],[.37,-.78],[-.38,.92],[.38,.92]].map(([x,z],k)=>{const hip=new T.Group();hip.position.set(x,1.12,z);body.add(hip);const hind=k>1,ring=p=>[.92*step(.2,.75,Math.sin(p[1]*21+1.2+.6*Math.sin(p[0]*9)))*step(-.98,-.86,p[1]),.32,1],q=pelt(T,rnd,locks),L=[.185,.52,.195],lc=[0,-.5,0];
  q.ball(lc,L,ring,14,22).ball([0,-.12,hind?.04:0],hind?[.27,.42,.36]:[.24,.36,.27],ring,14,12);
  q.comb(lc,L,190,{ok:p=>p[1]>-.93,flow:()=>[0,-1,.12],lift:.17,len:.16,wid:.07,tone:ring}).comb([0,-.12,hind?.04:0],hind?[.27,.42,.36]:[.24,.36,.27],150,{ok:p=>p[1]<.12,flow:()=>[0,-1,.25],lift:.2,len:hind?.24:.19,wid:.075,tone:ring});
  q.ball([0,-.985,-.07],[.205,.135,.265],()=>[.04,.45,1],16,10);for(const s of [-1,0,1])q.ball([s*.115,-1.005,-.28+Math.abs(s)*.03],[.075,.095,.09],()=>[0,.55,1.05],10,8);
  q.mesh(coat,hip);for(const s of [-1,1])part(sphere,line,[s*.058,-.985,-.36],[.009,.05,.02],hip);return hip;});
 // ---- The tail: a chain of segments, each turning a little further, so it curls and sways; bushiest beyond the middle, ringed, with a dark tip ----
 const tail=[];let joint=new T.Group();joint.position.set(0,1.5,1.42);body.add(joint);const wide=[.17,.23,.29,.33,.34,.31,.24];
 for(let i=0;i<7;i++){const r=wide[i],end=step(3.6,5.4,i),tone=p=>[Math.max(end,.85*step(.1,.7,Math.sin(p[1]*16+i*2.1))),.3*(1-end),1];
  pelt(T,rnd,locks).ball([0,.19,0],[r*.8,.29,r*.8],tone,14,10).comb([0,.17,0],[r*.8,.29,r*.8],i<6?135:150,{flow:(p,n)=>[n[0]*.4,1,n[2]*.4],lift:.34,len:i<6?.29:.32,wid:.085,tone}).mesh(coat,joint);
  tail.push(joint);const next=new T.Group();next.position.set(0,.36,0);joint.add(next);joint=next;}
 // Skin logos (logos: skin name -> material; the KIWI car's logo for the KIWI skin), hidden until that skin is chosen: one on
 // each flank, a strip bent round the body just outside the fur, reading tail to head on the right and head to tail on the
 // left, as on the car's doors.
 const skins={};
 for(const [name,material] of Object.entries(logos))skins[name]=[-1,1].map(s=>{const g=new T.PlaneGeometry(1.3,.42,16,4),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=1.3+p.getY(i),z=.3-s*p.getX(i),e=1-((y-B.c[1])/B.r[1])**2-((z-B.c[2])/B.r[2])**2;p.setXYZ(i,s*(B.r[0]*Math.sqrt(Math.max(0,e))+.1),y,z);}
  g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name+' logo';m.visible=false;body.add(m);return m;});
 // The paint: brown is the cat of the photograph; any other colour gives stripes and a ruff in shades of it (on a dark paint they are lighter, or they would not show).
 const own=new T.Color(CAT_TABBY),hsl={h:0,s:0,l:0};let worn=-1;
 function dress(c){const hex=c.getHex();if(hex===worn)return;worn=hex;coat.color.copy(c);if(hex===own.getHex()){gold.value.set('#bc9a6e');dark.value.set('#261d17');return;}
  c.getHSL(hsl);const l=hsl.l;if(l<.2){gold.value.setHSL(hsl.h,hsl.s*.8,l+.035);dark.value.setHSL(hsl.h,hsl.s*.8,l+.1);}else{gold.value.setHSL(hsl.h,hsl.s*.9,Math.min(.93,l*1.3+.03));dark.value.setHSL(hsl.h,hsl.s*.9,l*.36);}}
 let phase=0;dress(own);
 function update(dt,speed,time,colour){
  if(colour)dress(colour);
  const run=Math.min(1,speed/6),amp=.2+.7*Math.min(1,speed/14);phase+=dt*(1.5+speed*.42);
  // Bounding gallop: the front pair and the hind pair each move nearly together, half a stride apart.
  const swing=[0,.3,Math.PI,Math.PI+.3].map(o=>Math.sin(phase+o)*amp*run);legs.forEach((leg,i)=>{leg.rotation.x=swing[i];});
  body.position.y=Math.abs(Math.sin(phase))*.16*run;body.rotation.x=Math.sin(phase+Math.PI/2)*.07*run;
  torso.scale.y=1+Math.sin(time*2.4)*.016*(1-run); // breathing when it stands
  head.rotation.x=-Math.sin(phase+Math.PI/2)*.05*run;head.rotation.y=Math.sin(time*.7)*.12*(1-run);
  ears.forEach((ear,i)=>{ear.rotation.x=.04+(1-run)*Math.max(0,Math.sin(time*1.3+i*2)-.9)*3-.25*run;});
  // Standing, the tail rises behind and curls forward at the tip; running, it streams out behind.
  tail.forEach((seg,i)=>{seg.rotation.x=i===0?1.05+.3*run:-.17*(1-run)+.03*run;seg.rotation.z=Math.sin(time*(2+2*run)-i*.6)*(.1+.1*(1-run));});
 }
 update(0,0,0);
 return {group,update,skins};
}
