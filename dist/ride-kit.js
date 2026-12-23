// What the rides are built from (22 December 2026, from Sofias by, where the vehicles were rebuilt): rounded boxes, soft glows for lamps and beacons, lettering, a
// saddle with a blanket for the animals, and signs laid over a curved side. Forward is −z and the ground is y = 0, as for all the rides.

// A box with rounded corners and edges: a box whose outermost strips are bent round balls of radius r in the corners. A thin one (a slat, a rail) gets by with one strip.
export function roundBox(T,w,h,d,r=.08,seg=Math.min(w,h,d)<.13?1:2){
 r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const n=2*seg+1,g=new T.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,m=g.attributes.normal,half=[w/2-r,h/2-r,d/2-r],v=new T.Vector3();
 for(let i=0;i<p.count;i++){const at=[],dir=[];for(let k=0;k<3;k++){const t=p.getComponent(i,k)*n,e=Math.max(0,(Math.abs(t)-.5)/seg),s=t<0?-1:1;at.push(s*half[k]);dir.push(s*Math.tan(e*Math.PI/4));}
  v.set(...dir).normalize();p.setXYZ(i,at[0]+v.x*r,at[1]+v.y*r,at[2]+v.z*r);m.setXYZ(i,v.x,v.y,v.z);}
 g.deleteAttribute('uv');g.clearGroups();return g;
}

// A picture drawn on a canvas, as a texture.
export function drawn(T,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

// A round soft glow that always faces the camera: a lamp that is lit. set(strength 0..1).
let glowTex=null;
export function glow(T,colour,size=1){
 glowTex||=drawn(T,64,64,q=>{const g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);});
 const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:colour,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));s.scale.setScalar(size);s.visible=false;s.raycast=()=>{};
 s.set=k=>{s.visible=k>.01;s.material.opacity=k;};return s;
}

// A saddle for an animal: a blanket with a golden hem laid over its back (found by feeling for the skin with rays, so it fits any of them), a
// strap round the belly, a leather seat with a knob to hold on to, and two stirrups. Gives the place to sit, in the animal's own body.
export const BLANKETS={cat:'#5b7fe0',dog:'#d8352d',duck:'#ffd34d',pig:'#7b4cc2',unicorn:'#ec6aa8',trex:'#f07b22'};
export function saddleUp(T,group,name){
 const V=(x,y,z)=>new T.Vector3(x,y,z),ray=new T.Raycaster();group.updateMatrixWorld(true);
 const box=new T.Box3(),solid=[];group.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent&&!o.userData.fuzz){box.expandByObject(o);solid.push(o);}});const fluff=group.userData.fluff||0; // on a furry one it lies on the skin, this much further out, over the locks
 const inv=new T.Matrix4().copy(group.matrixWorld).invert(),toLocal=p=>p.applyMatrix4(inv),lb=box.clone().applyMatrix4(inv),zc=(lb.min.z+lb.max.z)/2+(lb.max.z-lb.min.z)*(name==='trex'?-.1:.06);
 const cast=(from,dir,list)=>{const o=from.clone().applyMatrix4(group.matrixWorld),d=dir.clone().transformDirection(group.matrixWorld);ray.set(o,d);const h=ray.intersectObjects(list,false)[0];return h?{p:toLocal(h.point.clone()),o:h.object}:null;};
 const topHit=cast(V(0,lb.max.y+3,zc),V(0,-1,0),solid.filter(o=>o.geometry.type!=='ConeGeometry'&&o.geometry.type!=='TorusGeometry'));if(!topHit)return null;
 const body=topHit.o.parent,skin=solid.filter(o=>o.parent===body&&o.geometry.type!=='TorusGeometry'&&o.geometry.type!=='ConeGeometry');
 const side=cast(V(4,topHit.p.y-.5,zc),V(-1,0,0),skin),r=side?Math.min(1.1,Math.max(.45,side.p.x)):.6,cy=topHit.p.y-r*.95;
 const root=new T.Group();root.name='sal';root.applyMatrix4(new T.Matrix4().copy(body.matrixWorld).invert().multiply(group.matrixWorld));body.add(root);
 // the skin at an angle a round the body (0: the top) at z, lift metres off it
 const at=(a,z,lift)=>{const d=V(Math.sin(a),Math.cos(a),0),h=cast(V(0,cy,z).addScaledVector(d,4),d.clone().negate(),skin),p=h?h.p:V(0,cy,z).addScaledVector(d,r);return p.addScaledVector(d,lift+fluff);};
 const sheet=(a0,a1,na,z0,z1,nz,lift,colour)=>{const pos=[],col=[],idx=[],c=new T.Color();for(let i=0;i<=na;i++)for(let j=0;j<=nz;j++){const p=at(a0+(a1-a0)*i/na,z0+(z1-z0)*j/nz,lift);pos.push(p.x,p.y,p.z);c.set(colour(i/na,j/nz));col.push(c.r,c.g,c.b);}
  for(let i=0;i<na;i++)for(let j=0;j<nz;j++){const p=i*(nz+1)+j;idx.push(p,p+1,p+nz+1,p+1,p+nz+2,p+nz+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;root.add(m);return m;};
 const L=.62,A=1.22,hem='#ffd34d',main=BLANKETS[name]||'#5b7fe0';
 sheet(-A,A,22,zc-L,zc+L,12,.035,(u,v)=>u<.07||u>.93||v<.1||v>.9?hem:(Math.round(u*22)+Math.round(v*12))%6===0?'#ffffff':main);
 sheet(A-.1,Math.PI*2-A+.1,18,zc-.07,zc+.07,1,.02,()=>'#6b3a1e');
 const leather=new T.MeshStandardMaterial({color:'#9a5529',roughness:.42}),dark=new T.MeshStandardMaterial({color:'#6b3a1e',roughness:.5}),brass=new T.MeshStandardMaterial({color:'#f0c040',roughness:.25,metalness:.8}),ball=new T.SphereGeometry(1,16,12);
 const part=(g,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;root.add(o);return o;},ty=topHit.p.y;
 part(ball,leather,0,ty+.07,zc,.36,.11,.44);part(ball,leather,0,ty+.17,zc+.38,.31,.16,.09);part(new T.CylinderGeometry(.045,.06,.24,10),dark,0,ty+.2,zc-.38);part(ball,brass,0,ty+.34,zc-.38,.085,.07,.085);
 for(const s of [-1,1]){const p=at(s*(A-.12),zc-.1,.05),q=part(new T.CylinderGeometry(.018,.018,.34,6),dark,p.x,p.y-.1,p.z);q.castShadow=false;const t=part(new T.TorusGeometry(.1,.022,6,16),brass,p.x+s*.02,p.y-.36,p.z);t.rotation.y=Math.PI/2;}
 const seat=new T.Group();seat.position.set(0,ty+.08,zc);root.add(seat);return seat;
}

// The logos of the skins laid over a curved or bumpy side (skin name -> material; the KIWI logo on the duck's wings and the spider's abdomen): a sheet of points on each
// side, each let go straight at the ride until it meets it, lift metres off. y, z: the middle of the sign (how high, how far back), w × h its size, on the ride as it is built.
// may(mesh): what it may lie on. The signs hang in the group they lie on, so they lean, bounce and flap along. As flankLogos (rides.js): { name: [left, right] }, hidden.
export function laidLogos(T,group,logos,{y,z,w,h,lift},may=()=>true){
 const skins={};if(!Object.keys(logos).length)return skins;group.updateMatrixWorld(true);const solid=[];group.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent&&may(o))solid.push(o);});
 const sides=[-1,1].map(s=>{const g=new T.PlaneGeometry(w,h,16,4),P=g.attributes.position,ray=new T.Raycaster(),dir=new T.Vector3(-s,0,0),from=[],hits=[],score=new Map();
  for(let i=0;i<P.count;i++){const o=new T.Vector3(s*5,y+P.getY(i),z-s*P.getX(i));ray.set(o,dir);const hit=ray.intersectObjects(solid,false),seen=new Set();from.push(o);hits.push(hit);
   hit.forEach((k,j)=>{if(!seen.has(k.object)){seen.add(k.object);score.set(k.object,(score.get(k.object)||0)+(j?1:2));}});}
  // on: the shape it mostly lies on
  const on=[...score].sort((a,b)=>b[1]-a[1])[0][0],far=hits.map(q=>q.find(k=>k.object===on)?.distance??null),known=far.filter(d=>d!=null),mean=known.reduce((a,b)=>a+b,0)/known.length,back=on.parent.matrixWorld.clone().invert();
  for(let i=0;i<P.count;i++){const p=from[i].addScaledVector(dir,(far[i]??mean)-lift).applyMatrix4(back);P.setXYZ(i,p.x,p.y,p.z);}g.computeVertexNormals();return {g,parent:on.parent};});
 for(const [name,material] of Object.entries(logos))skins[name]=sides.map(({g,parent})=>{const m=new T.Mesh(g,material);m.name=name+' logo';m.visible=false;parent.add(m);return m;});
 return skins;
}
