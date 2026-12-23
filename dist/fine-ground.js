// The ground round the start point, as the laser survey has it (add-start-terrain.py writes data.terrain.fine; docs/start-area.md) · 23 December 2026.
// The map's terrain is one height every 40 m, drawn on an 8 m grid. Within 456 m of the start the ground also has what lies between those heights: the shelf the drive runs on,
// banks, cuttings, terraced gardens. It is a mesh of square cells, 8 m where the ground is plain, 4 m and 2 m where it is not; a cell beside finer ones is a fan round its middle,
// so no crack opens between them. terrain.fine: x0,z0 the corner, n cells of 8 m each way, split the tree (a bit per cell of 8 m, then of 4 m: divided or not; hexadecimal),
// d the difference to the 40 m terrain at each point in steps of `unit` metres, in the order the points are first met.
export const RELIEF=1.45; // the world stands 1.45 times as tall as it is (world.js); what the survey adds between the 40 m heights keeps its real height, so that a bank of two metres by a house is two metres
const made=new WeakMap();
export function fineGround(terrain){if(!terrain?.fine)return null;if(!made.has(terrain))made.set(terrain,createFineGround(terrain));return made.get(terrain);}
export function createFineGround(terrain){
 const f=terrain&&terrain.fine;if(!f)return null;
 const n=f.n,NC=4*n,NV=NC+1,x0=f.x0,z0=f.z0,end=8*n; // cells and points of 2 m
 const size=new Uint8Array(NC*NC).fill(4),fan=new Uint8Array(NC*NC),id=new Int32Array(NV*NV).fill(-1),px=[],pz=[],leaves=[];
 let at=0;const bit=()=>{const k=at++;return parseInt(f.split[k>>2],16)>>(3-(k&3))&1;};
 for(let j=0;j<NC;j+=4)for(let i=0;i<NC;i+=4){if(!bit()){leaves.push([i,j,4]);continue;}
  for(let c=0;c<4;c+=2)for(let a=0;a<4;a+=2){const s=bit()?1:2;for(let q=0;q<2;q++)for(let p=0;p<2;p++)size[(j+c+q)*NC+i+a+p]=s;if(s===2)leaves.push([i+a,j+c,2]);else for(let q=0;q<2;q++)for(let p=0;p<2;p++)leaves.push([i+a+p,j+c+q,1]);}}
 const vertex=(i,j)=>{const k=j*NV+i;if(id[k]<0){id[k]=px.length;px.push(x0+2*i);pz.push(z0+2*j);}return id[k];};
 const less=(i,j,di,dj,s)=>{for(let k=0;k<s;k++){const a=i+di*k,b=j+dj*k;if(a<0||b<0||a>=NC||b>=NC)return false;if(size[b*NC+a]<s)return true;}return false;};
 for(const [i,j,s] of leaves){vertex(i,j);vertex(i+s,j);vertex(i+s,j+s);vertex(i,j+s);if(s<2)continue;
  const m=(less(i,j-1,1,0,s)?1:0)|(less(i+s,j,0,1,s)?2:0)|(less(i,j+s,1,0,s)?4:0)|(less(i-1,j,0,1,s)?8:0);if(!m)continue; // north, east, south, west: the sides with a point in the middle
  const h=s/2;if(m&1)vertex(i+h,j);if(m&2)vertex(i+s,j+h);if(m&4)vertex(i+h,j+s);if(m&8)vertex(i,j+h);vertex(i+h,j+h);for(let q=0;q<s;q++)for(let p=0;p<s;p++)fan[(j+q)*NC+i+p]=16|m;}
 const count=px.length,d=new Float32Array(count);for(let k=0;k<count;k++)d[k]=f.d[k]*f.unit;
 // The triangle under (x,z): out = three points and their weights. False outside the region.
 function locate(x,z,out){const fx=(x-x0)/2,fz=(z-z0)/2;if(!(fx>=0&&fz>=0&&fx<NC&&fz<NC))return false;const ci=Math.floor(fx),cj=Math.floor(fz),c=cj*NC+ci,s=size[c],i=ci-ci%s,j=cj-cj%s,u=(fx-i)/s,v=(fz-j)/s,m=fan[c],V=(a,b)=>id[(j+b)*NV+i+a];
  if(!m){if(u>=v){out[0]=V(0,0);out[1]=V(s,0);out[2]=V(s,s);out[3]=1-u;out[4]=u-v;out[5]=v;}else{out[0]=V(0,0);out[1]=V(s,s);out[2]=V(0,s);out[3]=1-v;out[4]=u;out[5]=v-u;}return true;}
  const h=s/2,dx=u-.5,dz=v-.5,ax=Math.abs(dx),az=Math.abs(dz),r=2*Math.max(ax,az),side=az>=ax?(dz<0?0:2):(dx>0?1:3);let q=r>1e-9?(side===0||side===2?.5+dx/r:.5+dz/r):.5; // how far along the side the ray from the middle meets it
  const P=(k,t)=>k===0?V(t,0):k===1?V(s,t):k===2?V(t,s):V(0,t);out[0]=V(h,h);out[3]=1-r;
  if(m>>side&1){if(q<.5){out[1]=P(side,0);out[2]=P(side,h);q*=2;}else{out[1]=P(side,h);out[2]=P(side,s);q=2*q-1;}}else{out[1]=P(side,0);out[2]=P(side,s);}
  out[4]=r*(1-q);out[5]=r*q;return true;}
 const T=new Float64Array(6);
 // The measured ground less the 40 m terrain, in real metres; 0 outside.
 function detail(x,z){return locate(x,z,T)?d[T[0]]*T[3]+d[T[1]]*T[4]+d[T[2]]*T[5]:0;}
 // Every drawn triangle of the cell of 8 m number (i,j) of the region, corners in the order the ground grid has them (seen from above).
 function cell(i,j,fn){for(let b=4*j;b<4*j+4;){let step=4;for(let a=4*i;a<4*i+4;){const s=size[b*NC+a];step=Math.min(step,s);if(a%s||b%s){a+=1;continue;}leaf(a,b,s,fn);a+=s;}b+=step;}}
 function leaf(i,j,s,fn){const V=(a,b)=>id[(j+b)*NV+i+a],m=fan[j*NC+i];if(!m){fn(V(0,0),V(s,0),V(s,s));fn(V(0,0),V(s,s),V(0,s));return;}
  const h=s/2,c=V(h,h),ring=[V(0,0)];if(m&1)ring.push(V(h,0));ring.push(V(s,0));if(m&2)ring.push(V(s,h));ring.push(V(s,s));if(m&4)ring.push(V(h,s));ring.push(V(0,s));if(m&8)ring.push(V(0,h));for(let k=0;k<ring.length;k++)fn(c,ring[k],ring[(k+1)%ring.length]);}
 const plain=(i,j)=>{for(let q=0;q<4;q++)for(let p=0;p<4;p++){const c=(4*j+q)*NC+4*i+p;if(size[c]<4||fan[c])return false;}return true;};

 // How much the survey counts at (x,z): 1 out to 400 m from the start, 0 from 456 m.
 const weight=(x,z)=>{const r=(456-Math.sqrt(x*x+z*z))/56;return r<=0?0:r>=1?1:r*r*(3-2*r);};
 return {weight,x0,z0,n,end,count,px,pz,d,locate,detail,cell,plain,inside:(x,z)=>x>=x0&&z>=z0&&x<x0+end&&z<z0+end,leaves,bits:at};
}
