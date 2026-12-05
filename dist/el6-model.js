// The NIO EL6 (5 December 2026, the user: "If you drive a white NIO car, turn it into an EL6 SUV. Secret unlock. Make a good model."): the white ET5 driven a
// little way grows into an EL6 (game.js whiteDrive, world.js morph). An original, lightweight mesh. Proportions from the EL6's published size: 4.854 m long,
// 1.995 m wide, 1.703 m high, a 2.915 m wheelbase (InsideEVs and Auto Express, 16 June 2023). Design points from the same reports: the roof's "Watchtower" with
// the LiDAR and the front cameras, slim split headlights with round lamps stacked on each side, a flush closed front, pull-out door handles and slim taillights
// joined by a light bar. Not from a source, and so drawn plainly: the roof rails, the body-coloured arches with a dark lip, the 20-inch two-tone wheels.
// The same API as the rides (rides.js): update(dt, speed m/s, time, colour), skins (the KIWI logo on the front doors), honk() (the headlights flash), and
// hover(h, time) like the ET5's (car-model.js): the wheels fold flat on their hinges and a cyan glow lights under each. Forward is −z and the ground is y = 0.
// paint: the ET5's paint material, shared in the world (world.js), so the colour, the rainbow and how metallic it looks are always the car's; the podium makes its own.
import {hoverGlow} from './car-model.js';

export const EL6_WHITE='#eef0ef'; // the "Hvit" swatch (game.js carColours): the EL6 comes in white
const LENGTH=4.854,WIDTH=1.995,HEIGHT=1.703,WHEELBASE=2.915,FRONT=-2.4,REAR=FRONT+LENGTH,AXLES=[-1.44,-1.44+WHEELBASE],R=.382,TRACK=.835,ARCH=.455,SILL=.27;
// The body's plan and shoulder, front to back: [z, half width, shoulder height]. A rounded nose over an upright face, a bonnet rising to the windscreen, and a
// beltline that climbs towards the rear, so the windows taper to the back as the roof falls.
const STATIONS=[[FRONT,.74,.64],[-2.385,.8,.7],[-2.35,.855,.76],[-2.29,.9,.815],[-2.19,.935,.86],[-2.04,.96,.9],[-1.83,.975,.94],[-1.45,.988,.99],[-1.1,.994,1.045],[-.5,.997,1.11],[0,WIDTH/2,1.15],[1,.995,1.175],[1.7,.982,1.2],[2.15,.95,1.205],[2.33,.91,1.18],[REAR,.86,1.13]];
// The glasshouse, front to back: [z, half width of the roof's edge, height of the roof's crown]. Rows 0-5 are the windscreen, 5-9 the roof, 9-11 the tailgate's glass.
const CABIN=[[-1.12,.84,1.08],[-.95,.825,1.2],[-.75,.805,1.35],[-.52,.785,1.5],[-.3,.77,1.615],[-.1,.76,1.675],[.4,.755,HEIGHT],[1.1,.75,1.695],[1.7,.735,1.655],[2.03,.715,1.6],[2.25,.7,1.43],[2.42,.68,1.2]];
const CROWN=.05; // the roof is a little higher in the middle than at its edges

export function profile(z){let i=0;while(i<STATIONS.length-2&&z>STATIONS[i+1][0])i++;const a=STATIONS[i],b=STATIONS[i+1],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
// The underside of the body at z: the sill, or the wheel arch over each tyre.
export function bodyBottom(z){let y=SILL;for(const axle of AXLES){const d=Math.abs(z-axle);if(d<ARCH)y=Math.max(y,R+Math.sqrt(ARCH*ARCH-d*d));}return y;}
// The body's cross-section at z, the left half from the underside over the shoulder to the middle of the top: it tucks in at the sill, is widest below the
// shoulder crease and rounds over the top. Each point is at least 5 mm above the one before, so the low nose and tail fold nowhere.
export function section(z){const [w,h]=profile(z),bottom=bodyBottom(z),arch=bottom>SILL+.001,pts=[[-w*.8,arch?bottom:.25],[-w*.965,bottom]];
 for(const [k,y] of [[.995,.46],[1,h-.3],[.99,h-.14],[.955,h-.04],[.86,h+.005],[.5,h+.025],[0,h+.035]])pts.push([-w*k,Math.max(pts.at(-1)[1]+.005,y)]);return pts;}
// How far out the body's side is at (z, y), between the sill and the top of the shoulder: for the lamps, the handles and the lines that lie on it.
export function surfaceX(z,y){const p=section(z);for(let i=1;i<6;i++){const [x0,y0]=p[i],[x1,y1]=p[i+1];if(y<=y1||i===5){const t=Math.max(0,Math.min(1,(y-y0)/((y1-y0)||1)));return -(x0+(x1-x0)*t);}}return -p[1][0];}

export function createEL6(T,{logos={},paint=null}={}){
 const group=new T.Group();group.name='NIO EL6';
 const body=new T.Group();group.add(body); // everything on the springs; the wheels hang from the group, so the body can bob and pitch over them
 const own=!paint;paint=paint||new T.MeshPhysicalMaterial({color:EL6_WHITE,metalness:.38,roughness:.3,clearcoat:1,clearcoatRoughness:.16});paint.side=T.DoubleSide;
 const glass=new T.MeshPhysicalMaterial({color:'#182c34',metalness:.5,roughness:.1,clearcoat:1,side:T.DoubleSide});
 const piano=new T.MeshStandardMaterial({color:'#0c0e11',metalness:.35,roughness:.22,side:T.DoubleSide}); // gloss black: pillars, the lamp pods, the Watchtower's eyes, the handles
 const trim=new T.MeshStandardMaterial({color:'#2b3136',metalness:.4,roughness:.5,side:T.DoubleSide});     // satin dark grey: the arch lips, the sills, the intake
 const silver=new T.MeshStandardMaterial({color:'#c3ccd1',metalness:.85,roughness:.22});
 const rubber=new T.MeshStandardMaterial({color:'#16191c',roughness:.9}),liner=new T.MeshStandardMaterial({color:'#101214',roughness:1,side:T.DoubleSide});
 const lamp=new T.MeshBasicMaterial({color:'#eefaff'}),red=new T.MeshBasicMaterial({color:'#ff3b3b'}),deepRed=new T.MeshBasicMaterial({color:'#9e1620'}),amber=new T.MeshBasicMaterial({color:'#ffb347'});
 function mesh(g,m,x=0,y=0,z=0,parent=body,shadow=false){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=shadow;parent.add(o);return o;}
 function box(w,h,d,m,x,y,z,parent=body){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);}
 function blob(m,[x,y,z],[sx,sy,sz],parent=body){const o=mesh(new T.SphereGeometry(1,16,10),m,x,y,z,parent);o.scale.set(sx,sy,sz);return o;}
 function line(points,r,m,parent=body){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(8,points.length*6),r,6,false),m,0,0,0,parent);}
 function skin(rows,m,shadow=true){const p=[],ix=[],n=rows[0].length;for(const row of rows)for(const v of row)p.push(...v);for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;ix.push(a,a+n,a+1,a+1,a+n,a+n+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return mesh(g,m,0,0,0,body,shadow);}
 // One geometry from many (the spokes of a wheel, the slats of the intake): fewer draw calls. Every part is an indexed BufferGeometry with position and normal.
 function merge(parts){const p=[],nm=[],ix=[];let base=0;for(const g of parts){const gp=g.attributes.position,gn=g.attributes.normal;for(let i=0;i<gp.count;i++){p.push(gp.getX(i),gp.getY(i),gp.getZ(i));nm.push(gn.getX(i),gn.getY(i),gn.getZ(i));}
  for(const i of g.index.array)ix.push(i+base);base+=gp.count;g.dispose();}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nm,3));g.setIndex(ix);return g;}
 const on=(side,z,y,out=.005)=>[side*(surfaceX(z,y)+out),y,z]; // a point just outside the body's side
 function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;}
 // Number plates (white, SOFIA as on the ET5) and the chrome letters, which sit straight on the paint, whatever its colour.
 function decal(text,w,h,x,y,z,{front=false,plate=false,size=68,weight=500}={}){const tx=canvasTexture(512,128,(q,W,H)=>{if(plate){q.fillStyle='#f0f2e9';q.fillRect(0,0,W,H);q.fillStyle='#24333a';q.fillRect(0,0,30,H);}
   q.fillStyle=plate?'#24333a':'#d8e1e4';q.font=`${weight} ${size}px sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillText(text,W/2+(plate?14:0),H/2+3,W-60);});
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,transparent:!plate}),x,y,z);if(front)o.rotation.y=Math.PI;return o;}
 // A flat rounded rectangle on the front face (the lamp pods), facing forward.
 function pad(w,h,r,m,x,y,z){const s=new T.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const o=mesh(new T.ShapeGeometry(s,4),m,x,y,z);o.rotation.y=Math.PI;return o;}

 // ---- The body: a loft through the stations, open over each tyre ----
 const rows=[];for(let j=0;j<=150;j++){const z=FRONT+j*LENGTH/150,left=section(z).map(([x,y])=>[x,y,z]);rows.push([...left,...left.slice(0,-1).reverse().map(([x,y])=>[-x,y,z])]);}skin(rows,paint);
 // The two ends follow the section exactly: a strip across the car from each point on the left to the same point on the right.
 for(const z of [FRONT,REAR]){const left=section(z);skin([left.map(([x,y])=>[x,y,z]),left.map(([x,y])=>[-x,y,z])],paint);}
 // Black arch liners, so the sky never shows through an arch; each a half tube round the top of the tyre.
 for(const axle of AXLES)for(const side of [-1,1]){const l=mesh(new T.CylinderGeometry(ARCH-.01,ARCH-.01,.3,24,1,true,-Math.PI/2,Math.PI),liner,side*.83,R,axle);l.rotation.z=Math.PI/2;l.rotation.x=-Math.PI/2;} // the half tube's open side faces down

 // ---- The glasshouse: a raked windscreen, a roof in the body's colour that falls towards the back with a panoramic glass panel in it, and the tailgate's glass ----
 const roofRow=([z,w,y],k=1)=>Array.from({length:17},(_,i)=>{const u=(i-8)/8;return [u*w*k,y-CROWN*u*u*k*k,z];});
 skin(CABIN.slice(0,6).map(r=>roofRow(r)),glass);skin(CABIN.slice(5,10).map(r=>roofRow(r)),paint);skin(CABIN.slice(9).map(r=>roofRow(r)),glass);
 skin(CABIN.slice(5,9).map(([z,w,y])=>roofRow([Math.min(1.58,Math.max(.02,z)),w,y+.008],.7)),glass,false);
 const belt=z=>{const [w,h]=profile(z);return [w*.952,h-.035];};
 const roofAt=z=>{let i=0;while(i<CABIN.length-2&&z>CABIN[i+1][0])i++;const a=CABIN[i],b=CABIN[i+1],t=(z-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];};
 for(const side of [-1,1]){
  skin(CABIN.map(([z,w,y])=>{const [bw,bh]=belt(z);return [[side*w,y-CROWN,z],[side*bw,bh,z]];}),glass);
  // Gloss black pillars: the A-pillar along the windscreen, the B and C pillars between the windows, a broad D-pillar under the end of the floating roof.
  const edge=CABIN.map(([z,w,y])=>[side*(w+.004),y-CROWN-.004,z]);line(edge.slice(0,6),.034,piano);
  for(const [z,r,lean] of [[.25,.04,0],[1.32,.05,.05],[1.95,.075,.13]]){const [w,y]=roofAt(z+lean),[bw,bh]=belt(z);line([[side*(bw+.004),bh,z],[side*(w+.006),y-CROWN-.01,z+lean]],r,piano);}
  // A slim silver frame round the side windows, and the waist line under them.
  line(edge.slice(1,10).map(([x,y,z])=>[x*1.006,y+.004,z]),.012,silver);
  line([-1.05,-.5,.3,1.2,2.0,2.32].map(z=>{const [bw,bh]=belt(z);return [side*(bw+.012),bh+.006,z];}),.011,silver);
  // Low roof rails in dark aluminium on three feet.
  const railY=z=>{const [w,y]=roofAt(z),u=.6/w;return y-CROWN*u*u;};
  line([0,.6,1.2,1.85].map(z=>[side*.6,railY(z)+.055,z]),.021,trim);for(const z of [.04,.9,1.8])box(.05,.05,.12,trim,side*.6,railY(z)+.025,z);

  // ---- Doors, handles, mirrors and sills ----
  for(const z of [-1,.25,1.32]){const [,h]=profile(z),b=bodyBottom(z);line([h-.05,h-.3,.6,b+.05].map((y,i)=>on(side,z-.012*i,y,.003)),.005,trim);}
  for(const z of [-.3,.95]){const [,h]=profile(z),y=h-.16;box(.014,.034,.21,piano,side*(surfaceX(z,y)+.006),y,z);box(.016,.008,.16,silver,side*(surfaceX(z,y)+.012),y+.015,z);} // flush handles; they pull out to open
  {const z=-.92,[w,h]=profile(z);const arm=box(.09,.045,.08,piano,side*(w-.04),h+.035,z);arm.rotation.z=side*.25;
   blob(paint,[side*(w+.015),h+.1,z+.02],[.1,.068,.095]);blob(piano,[side*(w+.015),h+.074,z+.02],[.092,.03,.085]);blob(silver,[side*(w+.02),h+.1,z+.11],[.08,.052,.006]);
   box(.05,.012,.02,amber,side*(w+.04),h+.07,z-.065);} // the mirror: painted cap, black base, the glass facing back and an indicator at its front (2.2 m wide over the mirrors)
  {const zs=Array.from({length:21},(_,i)=>-.96+i*.096);skin([zs.map(z=>on(side,z,SILL+.004,.004)),zs.map(z=>on(side,z,SILL+.13,.004))],trim,false); // a dark sill panel along the doors, and a silver line over it
   line([-.94,-.3,.4,.94].map(z=>on(side,z,SILL+.133,.006)),.006,silver);}
  // A dark lip round each arch.
  for(const axle of AXLES)line(Array.from({length:23},(_,i)=>{const a=i/22*Math.PI,z=axle+Math.cos(a)*(ARCH+.008),y=R+Math.sin(a)*(ARCH+.008);return on(side,z,Math.max(y,SILL+.02),.006);}),.03,trim);
  // The charge flap over the left rear wheel, and a camera in each front fender.
  if(side<0){const z=1.98,[,h]=profile(z),y=h-.22;box(.01,.12,.17,paint,side*(surfaceX(z,y)+.003),y,z);line([[y+.06,z-.085],[y-.06,z-.085],[y-.06,z+.085],[y+.06,z+.085],[y+.06,z-.085]].map(([yy,zz])=>on(side,zz,yy,.008)),.004,trim);}
  {const z=-1.82,[,h]=profile(z);blob(piano,on(side,z,h-.12,0),[.012,.03,.07]);}
 }

 // ---- The front: a flush, closed nose with the slim double daytime lights along its top edge, a pod of two round lamps stacked on each side, the NIO emblem and a wide lower intake ----
 const fz=FRONT-.006;
 for(const side of [-1,1]){
  line([[side*.18,.652,fz],[side*.42,.65,fz],[side*.6,.64,fz],on(side,-2.392,.66),on(side,-2.368,.69),on(side,-2.33,.73)],.015,lamp); // the long upper light, round the corner
  line([[side*.38,.625,fz],[side*.58,.618,fz],on(side,-2.394,.63),on(side,-2.375,.65)],.007,lamp);
  pad(.24,.17,.06,piano,side*.575,.495,fz-.002);
  for(const y of [.53,.46]){mesh(new T.CylinderGeometry(.044,.044,.03,24),silver,side*.565,y,fz-.01).rotation.x=Math.PI/2;mesh(new T.CylinderGeometry(.032,.032,.032,20),lamp,side*.565,y,fz-.014).rotation.x=Math.PI/2;}
  box(.03,.12,.02,amber,side*.665,.495,fz-.006); // the indicator along the pod's outer edge
 }
 // The emblem: NIO's geometric mark, a bowed line over a dome, in silver on the nose.
 line([[-.1,.565,fz-.004],[-.055,.59,fz-.004],[0,.599,fz-.004],[.055,.59,fz-.004],[.1,.565,fz-.004]],.007,silver);
 line([[-.078,.547,fz-.004],[-.078,.563,fz-.004],[-.046,.572,fz-.004]],.006,silver);line([[.078,.547,fz-.004],[.078,.563,fz-.004],[.046,.572,fz-.004]],.006,silver);
 // The lower intake: a dark trapezoid with slats, and a silver skid plate under it.
 skin([[[-.36,.285,fz-.002],[-.42,.385,fz-.002]],[[.36,.285,fz-.002],[.42,.385,fz-.002]]],trim,false);
 mesh(merge(Array.from({length:3},(_,i)=>new T.BoxGeometry(.76-i*.04,.012,.02).translate(0,.305+i*.033,0))),piano,0,0,fz-.01);
 box(.7,.025,.05,silver,0,.265,fz+.012);
 decal('SOFIA',.46,.105,0,.34,fz-.03,{front:true,plate:true}); // in front of the slats
 // ---- The Watchtower: the LiDAR in a fairing at the top of the windscreen, with a camera at each front corner of the roof ----
 {const [,y]=roofAt(-.12);blob(paint,[0,y+.008,-.12],[.22,.055,.18]);blob(piano,[0,y+.012,-.255],[.14,.038,.05]);
  for(const side of [-1,1]){const [w,yy]=roofAt(-.15),u=.6/w,ry=yy-CROWN*u*u;blob(paint,[side*.6,ry,-.15],[.075,.038,.09]);blob(piano,[side*.6,ry+.004,-.225],[.04,.022,.02]);}}

 // ---- The rear: slim taillights joined by a light bar right across the tailgate, NIO's letters under it, a roof spoiler with the third brake light ----
 const rz=REAR+.006;
 for(const side of [-1,1]){line([[0,1.064,rz],[side*.5,1.062,rz],[side*.62,1.06,rz],on(side,2.44,1.058,.006),on(side,2.4,1.054,.006),on(side,2.32,1.05,.006)],.012,red);
  line([[side*.58,1.056,rz],[side*.8,1.05,rz-.004],on(side,2.425,1.046,.012),on(side,2.37,1.04,.012),on(side,2.27,1.034,.01)],.025,red);box(.2,.036,.02,deepRed,side*.69,1.01,rz);
  box(.12,.035,.02,red,side*.75,.42,rz+.012);box(.08,.03,.02,lamp,side*.52,.42,rz+.012);} // reflectors and the reversing lamps low in the bumper
 decal('N I O',.42,.105,0,.965,rz+.002,{size:74});decal('EL6',.2,.075,.6,.955,rz+.002,{size:96,weight:600});
 decal('SOFIA',.52,.12,0,.68,rz+.004,{plate:true});
 box(1.5,.12,.04,trim,0,.32,REAR-.01);box(.9,.022,.045,silver,0,.27,REAR);
 for(const x of [-.35,-.12,.12,.35])box(.022,.09,.12,rubber,x,.27,REAR-.06);
 skin([roofRow([2.0,.718,1.607]),roofRow([2.2,.69,1.565])],paint,false);box(.44,.016,.02,red,0,1.548,2.19); // the spoiler carries the roof on over the glass; the third brake light under it

 // ---- The wheels: 20-inch two-tone aero wheels, five twin silver spokes over a dark face with black inserts, on a hinge each for the hover mode ----
 const spokes=merge(Array.from({length:10},(_,i)=>{const a=Math.floor(i/2)*Math.PI*2/5+(i%2?.16:-.16);return new T.BoxGeometry(.028,.2,.042).translate(0,.155,0).rotateX(a);}));
 const aero=merge(Array.from({length:5},(_,i)=>new T.BoxGeometry(.018,.07,.12).translate(0,.215,0).rotateX(i*Math.PI*2/5+Math.PI/5)));
 const tyreG=new T.CylinderGeometry(R,R,.255,40),wall=new T.TorusGeometry(R-.045,.022,6,40),barrelG=new T.CylinderGeometry(.262,.262,.27,32),lipG=new T.TorusGeometry(.262,.014,6,40),capG=new T.CylinderGeometry(.05,.05,.02,16);
 const dark=new T.MeshStandardMaterial({color:'#24292d',metalness:.5,roughness:.42});
 const wheels=[],hinges=[];
 for(const side of [-1,1])for(const z of AXLES){const hinge=new T.Group();hinge.position.set(side*TRACK,R,z);hinge.userData.side=side;group.add(hinge);const wheel=new T.Group();hinge.add(wheel);wheels.push(wheel);hinges.push(hinge);
  mesh(tyreG,rubber,0,0,0,wheel,true).rotation.z=Math.PI/2;
  mesh(wall,rubber,side*.118,0,0,wheel).rotation.y=Math.PI/2; // the rounded sidewall
  mesh(barrelG,dark,0,0,0,wheel).rotation.z=Math.PI/2;        // the dark face behind the spokes
  mesh(spokes,silver,side*.15,0,0,wheel);mesh(aero,piano,side*.152,0,0,wheel);
  mesh(lipG,silver,side*.15,0,0,wheel).rotation.y=Math.PI/2;
  mesh(capG,silver,side*.158,0,0,wheel).rotation.z=Math.PI/2;
 }
 // The secret KIWI paint: the shop's logo on both front doors, as on the ET5, hidden until chosen (world.js shows the skin).
 const skins={};for(const [name,material] of Object.entries(logos))skins[name]=[-1,1].map(side=>{const [w]=profile(-.46),o=mesh(new T.PlaneGeometry(1,.31),material,side*(w+.008),.66,-.46);o.rotation.y=side*Math.PI/2;o.visible=false;return o;});
 // Honk: the headlights flash twice, a soft glow in front of each lamp pod (see-through, so the software renderer draws the lamps without it).
 const glowTex=(()=>{const N=32,px=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const r=Math.min(1,Math.hypot(x-N/2+.5,y-N/2+.5)/(N/2)),i=(y*N+x)*4;px[i]=255;px[i+1]=250;px[i+2]=228;px[i+3]=255*Math.pow(1-r,1.8);}
  const tx=new T.DataTexture(px,N,N);tx.colorSpace=T.SRGBColorSpace;tx.magFilter=tx.minFilter=T.LinearFilter;tx.needsUpdate=true;return tx;})();
 const flashes=[-1,1].map(side=>{const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(side*.66,.6,FRONT-.12);s.scale.setScalar(.95);s.visible=false;body.add(s);return s;});
 // Hover mode, as the ET5's: h from 0 to 1 folds every wheel flat on its hinge at the car's side, low under the arch, with a cyan glow under it; 0 puts them back.
 const lights=hoverGlow(T,hinges.length,1.55);group.add(lights.group);
 function hover(h,time=0){lights.show(h,time);hinges.forEach((hinge,i)=>{const side=hinge.userData.side;hinge.rotation.z=-side*h*Math.PI/2;hinge.position.x=side*(TRACK+.13*h);hinge.position.y=R-.12*h;lights.discs[i].position.set(hinge.position.x,hinge.position.y-.13,hinge.position.z);});}
 let flash=0,last=0,pitch=0;
 function update(dt,speed,time,colour){
  if(own&&colour&&colour!==paint.color){paint.color.copy(colour);const c=paint.color,darkPaint=Math.max(c.r,c.g,c.b)<.06;paint.metalness=darkPaint?.72:.38;paint.roughness=darkPaint?.24:.3;}
  for(const w of wheels)w.rotation.x-=speed*dt/R;
  // On the springs: it squats a little as it pulls away and dips its nose when it brakes, and the road shakes it softly at speed.
  const accel=dt>0?(speed-last)/dt:0;last=speed;pitch+=(Math.max(-.02,Math.min(.02,accel*.004))-pitch)*(1-Math.exp(-dt*5));body.rotation.x=pitch;
  body.position.y=Math.sin(time*13)*.005*Math.min(1,speed/8)+Math.sin(time*7.3)*.003*Math.min(1,speed/14);
  flash=Math.max(0,flash-dt);const on=flash>0&&Math.sin((1-flash/.9)*Math.PI*4)>0;for(const s of flashes){s.visible=flash>0;s.material.opacity=on?.95:.05;}
 }
 update(0,0,0,own?new T.Color(EL6_WHITE):null);
 group.userData={model:'NIO EL6',length:LENGTH,width:WIDTH,height:HEIGHT,wheelbase:WHEELBASE};
 return {group,body,update,skins,paint,wheels,hinges,glow:lights.group,hover,honk(){flash=.9;},flashes};
}
