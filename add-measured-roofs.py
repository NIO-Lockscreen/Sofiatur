"""Measured roofs and heights for the buildings of the map (data.measured in dist/map.json; the format is described in dist/measured.js).

Source: Kartverket, hoydedata.no: surface model (DOM) and ground model (DTM), 0.5 m, from the laser survey "NDH Trondheim 30pkt 2022"
(30 points a square metre). Licence CC BY 4.0, (c) Kartverket. Only numbers are derived from it: no picture is stored in the game.

  python add-measured-roofs.py [--cache DIR]          downloads the tiles (about 290 MB, kept in DIR), fits every building and writes the map
  python add-measured-roofs.py --check id id ...      fits only these and compares them with the map, writes nothing

Needs numpy, pyproj, shapely and tifffile. Run it after add-buildings.py (it reads the finished footprints). About 5 minutes on four cores.
Method and limits: docs/measured-buildings.md
"""
import argparse,glob,json,math,os,re,tempfile,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
import numpy as np,tifffile
from pyproj import Transformer
from shapely import contains_xy
from shapely.geometry import Polygon
A_=argparse.ArgumentParser(description='Measured roofs and heights');A_.add_argument('--cache',default=os.path.join(tempfile.gettempdir(),'sofiatur-hoydedata'));A_.add_argument('--check',nargs='*');ARGS=A_.parse_args()
MAP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'dist','map.json')
D=json.load(open(MAP,encoding='utf8'));B=D['buildings'];lon0,lat0=D['origin'];sx=111320*math.cos(math.radians(lat0));T=Transformer.from_crs(4326,25832,always_xy=True);S=.5;TILE=1000
NEW=8. # the smallest part, square metres
STEEP=1.43 # 55 degrees: nothing here has a steeper roof, what fits steeper is a tree or the edge of a higher part
xs=[v[0] for b in B for v in b['p']];zs=[v[1] for b in B for v in b['p']]
E=[T.transform(lon0+x/sx,lat0-z/111320) for x in(min(xs)-20,max(xs)+20) for z in(min(zs)-20,max(zs)+20)]
X0,X1=(f(g(e[0] for e in E)/100)*100 for f,g in((math.floor,min),(math.ceil,max)));Y0,Y1=(f(g(e[1] for e in E)/100)*100 for f,g in((math.floor,min),(math.ceil,max)))
def get(job):
 k,x,y=job;f=os.path.join(ARGS.cache,f'{k}_{x}_{y}.tif')
 if os.path.exists(f) and os.path.getsize(f)>1000:return None
 q=urllib.parse.urlencode(dict(bbox=f'{x},{y},{x+TILE},{y+TILE}',bboxSR=25832,imageSR=25832,size=f'{TILE*2},{TILE*2}',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation',f='image'));e=''
 for _ in range(3):
  try:
   d=urllib.request.urlopen(f'https://hoydedata.no/arcgis/rest/services/{k}/ImageServer/exportImage?{q}',timeout=90).read()
   if d[:2] in(b'II',b'MM'):open(f,'wb').write(d);return None
   e=d[:200]
  except Exception as x_:e=x_
 return f'{job}: {e}'
os.makedirs(ARGS.cache,exist_ok=True)
if __name__=='__main__':
 with ThreadPoolExecutor(4) as p:bad=[m for m in p.map(get,[(k,x,y) for k in('DOM','DTM') for x in range(X0,X1,TILE) for y in range(Y0,Y1,TILE)]) if m]
 if bad:raise SystemExit('Not downloaded: '+'; '.join(bad))
def load(k):
 A=np.full((int((Y1-Y0)/S),int((X1-X0)/S)),np.nan,np.float32)
 for f in glob.glob(os.path.join(ARGS.cache,f'{k}_*.tif')):
  x,y=map(int,re.findall(r'_(\d+)_(\d+)\.tif',f)[0]);t=tifffile.imread(f).astype(np.float32)[::-1] # row 0 = south
  j,i=int((y-Y0)/S),int((x-X0)/S);h=min(t.shape[0],A.shape[0]-j);w=min(t.shape[1],A.shape[1]-i);A[j:j+h,i:i+w]=t[:h,:w]
 A[(A<-100)|(A>3000)]=np.nan;return A
DOM=load('DOM');DTM=load('DTM')
def samp(A,x,z):
 e,n=T.transform(lon0+np.asarray(x)/sx,lat0-np.asarray(z)/111320);fi=(e-X0)/S-.5;fj=(n-Y0)/S-.5;i=np.clip(np.floor(fi).astype(int),0,A.shape[1]-2);j=np.clip(np.floor(fj).astype(int),0,A.shape[0]-2);u=fi-i;v=fj-j
 return (A[j,i]*(1-u)+A[j,i+1]*u)*(1-v)+(A[j+1,i]*(1-u)+A[j+1,i+1]*u)*v
def solve(M,h,it):
 w=np.ones(len(h));k=M.shape[1];reg=np.eye(k)*1e-6
 for _ in range(it):
  Mw=M*w[:,None]
  try:c=np.linalg.solve(M.T@Mw+reg,Mw.T@h)
  except np.linalg.LinAlgError:return np.zeros(k),h
  r=h-M@c;a=np.abs(r);s=max(.04,1.48*np.median(a));w=1/np.maximum(1,(a/(1.5*s))**2)
 return c,h-M@c
def cost(r):a=np.minimum(np.abs(r),1.2);a=np.sort(a);return float(a[:max(3,int(len(a)*.93))].mean())
def fits(v,u,h,ext,fine):
 """v,u: coordinates along the two axes; ext=(v0,v1,u0,u1) of the part. Leaf: (cost, type, axis, f, R, EL, ER, how far in the hip reaches at the low and the high end)"""
 it=5 if fine else 3;c=float(np.median(h));best=(cost(h-c),'F',0,0,c,c,c,0);pen={'F':0,'S':.02,'G':.03,'H':.035}
 def see(o):
  nonlocal best
  if o[0]+pen[o[1]]<best[0]+pen[best[1]]:best=o
 for ax in(0,1):
  a,b=(v,u) if ax==0 else(u,v);a0,a1,b0,b1=ext if ax==0 else(ext[2],ext[3],ext[0],ext[1]);W=a1-a0;U=b1-b0
  if W<1.6 or U<1.2:continue
  c,r=solve(np.c_[np.ones_like(a),a],h,it);l,m=c[0]+c[1]*a0,c[0]+c[1]*a1
  if abs(l-m)>.3 and abs(c[1])>.035:see((cost(r),'S',ax,1. if m>l else 0.,max(l,m),l,m,0))
  if W<2.6:continue
  for f in(np.arange(.2,.81,.05) if fine else(.25,.35,.42,.5,.58,.65,.75)):
   k=a0+W*f;M=np.c_[np.ones_like(a),-np.maximum(0,k-a),-np.maximum(0,a-k)];c,r=solve(M,h,it)
   if c[1]<.1 or c[2]<.1 or c[1]>2.2 or c[2]>2.2:continue
   o=(cost(r),'G',ax,float(f),float(c[0]),float(c[0]-c[1]*W*f),float(c[0]-c[2]*W*(1-f)),0);see(o)
   if fine and U>=W*.8 and .4<f<.6:
    # hip: the ends of the ridge slope too
    s=(c[1]+c[2])/2;mu=(b0+b1)/2;run=min(W,U)/2;d=np.maximum(np.maximum(0,k-a)*c[1]/s,np.maximum(0,a-k)*c[2]/s);d=np.maximum(d,np.abs(b-mu)-(U/2-run));c2,r2=solve(np.c_[np.ones_like(d),-d],h,it);end=np.abs(b-mu)>U/2-run*.7
    if end.sum()>4 and np.abs(np.clip(r2[end],-1.5,1.5)).mean()<.6*np.abs(np.clip(r[end],-1.5,1.5)).mean() and cost(r2)<o[0]+.02:see((cost(r2)-.01,'H',ax,float(f),float(c2[0]),float(c2[0]-c2[1]*W*f),float(c2[0]-c2[1]*W*(1-f)),(run,run)))
 if fine and best[1]=='G' and .33<best[3]<.67:
  # A hipped end covers so little of a long roof that the robust fit takes it for noise: each end is tried by itself, on the points where a hip would lie below the gable
  e,_,ax,f,Rr,EL,ER,_=best;a,b=(v,u) if ax==0 else(u,v);a0,a1,b0,b1=ext if ax==0 else(ext[2],ext[3],ext[0],ext[1]);W=a1-a0;U=b1-b0;k=a0+W*f;lo=min(EL,ER);g=np.where(a<k,Rr-(k-a)*(Rr-EL)/(W*f),Rr-(a-k)*(Rr-ER)/(W*(1-f)));ends=[0,0]
  for j,to in enumerate((b-b0,b1-b)):
   near=to<W*.6;err=lambda m,z:float(np.abs(np.clip(h[z]-m[z],-1,1)).mean());found=None
   if near.sum()<6:continue
   for run in np.arange(.15,.61,.05)*W:
    if run>(U if not ends[0] else U-ends[0]) or run<.8:continue
    hp=Rr-(run-to)*(Rr-lo)/run;m=np.minimum(g,hp);z=hp<g-.25
    if z.sum()>=4 and err(m,z)<.5*err(g,z) and (found is None or err(m,near)<found[0]):found=(err(m,near),float(run),m)
   if found:ends[j]=found[1];g=found[2]
  if any(ends):best=(cost(h-g),'H',ax,f,Rr,EL,ER,tuple(ends))
 return best
def axis(q):
 e=np.diff(np.vstack([q,q[:1]]),axis=0);L=np.hypot(*e.T);a=np.arctan2(e[:,1],e[:,0]);return math.atan2((L*np.sin(4*a)).sum(),(L*np.cos(4*a)).sum())/4
def chords(q,ax,k):
 """cut polygon q (n×2 in axis coordinates, open ring) along coordinate ax = k: list of (chord index, polygon low side/first, polygon second)"""
 n=len(q);X=[]
 for i in range(n):
  a,b=q[i],q[(i+1)%n];sa,sb=a[ax]-k,b[ax]-k
  if (sa<0)!=(sb<0):t=sa/(sa-sb);X.append((a[1-ax]+(b[1-ax]-a[1-ax])*t,i))
 X.sort();out=[]
 for c in range(0,len(X)-1,2):
  (p0,i0),(p1,i1)=X[c],X[c+1];P0=[0,0];P0[ax]=k;P0[1-ax]=p0;P1=[0,0];P1[ax]=k;P1[1-ax]=p1
  if i0>i1:i0,i1,P0,P1=i1,i0,P1,P0
  A=[P0]+[list(q[j]) for j in range(i0+1,i1+1)]+[P1];C=[P1]+[list(q[j%n]) for j in range(i1+1,i0+1+n)]+[P0]
  out.append((c//2,np.array(A),np.array(C)))
 return out
def area(q):x,y=q[:,0],q[:,1];return abs((x*np.roll(y,-1)-np.roll(x,-1)*y).sum())/2
def thick(q,least=.65):
 """smallest width of a polygon across any direction, at least `least` metres (a long thin strip has area but no width to it)"""
 from shapely.geometry import Polygon as P2
 h=P2(q).minimum_rotated_rectangle
 if h.is_empty:return 0
 xs,ys=h.exterior.coords.xy;d=[math.hypot(xs[i+1]-xs[i],ys[i+1]-ys[i]) for i in range(4)]
 return min(d[0],d[1])>=least
class Pts:
 def __init__(s,v,u,h):s.v,s.u,s.h=v,u,h
 def take(s,k):return Pts(s.v[k],s.u[k],s.h[k])
def inside(q,P,er):
 g=Polygon(q);g=g if g.is_valid else g.buffer(0);i=g.buffer(-er);i=i if i.area>g.area*.3 else g.buffer(-er/3);return contains_xy(i,P.v,P.u)
def ext(q):return q[:,0].min(),q[:,0].max(),q[:,1].min(),q[:,1].max()
def turn(p,d):c,s=math.cos(d),math.sin(d);return np.c_[p[:,0]*c+p[:,1]*s,p[:,1]*c-p[:,0]*s] # coordinates in axes turned by d
def turned(P,d):v=turn(np.c_[P.v,P.u],d);return Pts(v[:,0],v[:,1],P.h)
def bends(q):
 """directions of the walls that do not follow the axes: a school with wings at an angle"""
 e=np.diff(np.vstack([q,q[:1]]),axis=0);n=np.hypot(*e.T);a=(np.degrees(np.arctan2(e[:,1],e[:,0]))+45)%90-45;out=[];w=n.sum()
 for d in np.arange(-44,46,2.):
  near=np.abs((a-d+45)%90-45)<=3;m=n[near].sum()
  if abs(d)>7 and m>.12*w:out.append((m,float(np.average(d+((a[near]-d+45)%90-45),weights=n[near]))))
 out.sort(reverse=True);use=[]
 for m,d in out:
  if all(abs((d-x+45)%90-45)>8 for x in use):use.append(d)
 return [math.radians(d) for d in use[:2]]
def wings(q,P,depth,B=(),loose=False):
 """split() for the big buildings the plain cuts do not fit: it goes on where only one part gets better, and a part may have axes of its own"""
 p=P.take(inside(q,P,.45))
 if len(p.h)<10:return None
 lf=fits(p.v,p.u,p.h,ext(q),True)
 for d in B:
  t=turned(p,d);w=turn(q,d);l2=fits(t.v,t.u,t.h,ext(w),True)
  if l2[0]<lf[0]-.05:
   T=wings(w,turned(P,d),depth,[(x-d+math.pi/4)%(math.pi/2)-math.pi/4 for x in B if x!=d]+[-d],loose);return T and dict(turn=d,t=T,A=T['A'])
 leaf=dict(q=q,lf=lf,n=len(p.h),A=area(q))
 if depth==0 or lf[0]<.12 or leaf['A']<60:return leaf
 def quick(z,part):return min([fits(z.v,z.u,z.h,ext(part),False)[0]]+[fits(*(lambda t:(t.v,t.u,t.h))(turned(z,d)),ext(turn(part,d)),False)[0] for d in B])
 every=max(1,len(p.h)//1300);some=p.take(np.arange(0,len(p.h),every));best=None
 for ax in(0,1):
  lo,hi=q[:,ax].min(),q[:,ax].max()
  for k in sorted(set(np.round(q[:,ax]+0,1))|set(np.round(np.arange(lo+2,hi-1.9,2.),1))):
   if k<lo+1.4 or k>hi-1.4:continue
   for ci,a,b in chords(q,ax,k+.013):
    if min(area(a),area(b))<NEW*2:continue
    if not(thick(a) and thick(b)):continue
    s=n=0;tail=0;low=9
    for part in(a,b):
     z=some.take(inside(part,some,.45))
     if len(z.h)<8:s=None;break
     c=quick(z,part);low=min(low,c+(.3 if len(z.h)<.08*len(some.h) else 0));s+=c*len(z.h);n+=len(z.h)
    if s is None:continue
    s=s/n;rank=s+.4*(1-n/len(some.h))
    if best is None or rank<best[-1]:best=(s,ax,k+.013,ci,a,b,low,rank)
 if best is None or best[0]>lf[0]*1.02:return leaf
 # a row of steps gets little better by its first cut: go on, and take back what did not help in the end
 s,ax,k,ci,a,b,*_=best;x,y=wings(a,P,depth-1,B,loose) or dict(q=a,lf=lf,n=0,A=area(a)),wings(b,P,depth-1,B,loose) or dict(q=b,lf=lf,n=0,A=area(b));T=dict(q=q,ax=ax,k=k,c=ci,a=x,b=y,A=leaf['A'],own=lf);ls=leaves(T)
 return T if sum(l['lf'][0]*l['A'] for l in ls)/leaf['A']<lf[0]*(.97 if loose else .8)-(0 if loose else .01*len(ls)) else leaf
def split(q,P,depth,fine=True):
 k=inside(q,P,.45);p=P.take(k)
 if len(p.h)<10:return None
 lf=fits(p.v,p.u,p.h,ext(q),True);leaf=dict(q=q,lf=lf,n=len(p.h),A=area(q))
 if depth==0 or lf[0]<.09 or leaf['A']<30:return leaf
 best=None;base=lf[0];pid=p
 for ax in(0,1):
  lo,hi=q[:,ax].min(),q[:,ax].max();c=set(np.round(q[:,ax]+0,1))|set(np.round(np.arange(lo+1.5,hi-1.4,1.),1))
  for k in sorted(c):
   if k<lo+1.4 or k>hi-1.4:continue
   for ci,a,b in chords(q,ax,k+.013):
    Aa,Ab=area(a),area(b)
    if min(Aa,Ab)<NEW:continue
    if not(thick(a) and thick(b)):continue
    s=0;n=0;tail=0
    for part in(a,b):
     m=inside(part,pid,.45);z=pid.take(m)
     if len(z.h)<8:s=None;break
     s+=fits(z.v,z.u,z.h,ext(part),False)[0]*len(z.h);n+=len(z.h)
     x=ext(part);tail+=max(z.v.min()-x[0],x[1]-z.v.max(),z.u.min()-x[2],x[3]-z.u.max())>1.6 # a narrow strip sticks out of this part: its roof would be drawn far past where it ends
    if s is None:continue
    s=s/n;rank=s+.4*(1-n/len(pid.h))+.08*tail # of two cuts as good, the one that leaves no narrow strip of one part on the other
    if best is None or rank<best[6]:best=(s,ax,k+.013,ci,a,b,rank)
 if best is None or best[0]>base-.035-.12*base:return leaf
 s,ax,k,ci,a,b,_=best;return dict(q=q,ax=ax,k=k,c=ci,a=split(a,P,depth-1) or dict(q=a,lf=lf,n=0,A=area(a)),b=split(b,P,depth-1) or dict(q=b,lf=lf,n=0,A=area(b)),A=leaf['A'],own=lf)
def leaves(t,d=0.):return leaves(t['a'],d)+leaves(t['b'],d) if 'ax' in t else leaves(t['t'],d+t['turn']) if 'turn' in t else [{**t,'d':d}]
def surface(l,v,u):
 e,m,ax,f,Rr,EL,ER,ends=l['lf'];v0,v1,u0,u1=ext(l['q'])
 if m=='F':return np.full_like(v,Rr)
 a,a0,a1=(v,v0,v1) if ax==0 else(u,u0,u1);W=a1-a0;k=a0+W*f;out=np.full_like(v,1e9)
 if f>0:out=np.minimum(out,Rr-(k-a)*(Rr-EL)/(W*f))
 if f<1:out=np.minimum(out,Rr-(a-k)*(Rr-ER)/(W*(1-f)))
 if m=='H':
  b,b0,b1=(u,u0,u1) if ax==0 else(v,v0,v1);lo=min(EL,ER)
  if ends[0]:out=np.minimum(out,Rr-(b0+ends[0]-b)*(Rr-lo)/ends[0])
  if ends[1]:out=np.minimum(out,Rr-(b-(b1-ends[1]))*(Rr-lo)/ends[1])
 return out
OUT=('garage','garages','carport','shed','outbuilding');GARAGE=(181,182,183,184,189) # house-looks.js
def small(b):return b['t'].get('building') in OUT or b.get('mk',[0])[0] in GARAGE
def one(i):
 b=B[i];q=np.array(b['p'],float)
 if np.allclose(q[0],q[-1]):q=q[:-1]
 P=Polygon(q)
 if not P.is_valid or P.area<9:return None
 t=axis(q);c,s=math.cos(t),math.sin(t);o=q.mean(0);Q=np.c_[(q-o)@[c,s],(q-o)@[-s,c]]
 st=.5 if P.area<2500 else 1.;x0,z0,x1,z1=P.bounds;gx,gz=np.meshgrid(np.arange(x0,x1,st),np.arange(z0,z1,st));k=contains_xy(P,gx,gz);x,z=gx[k],gz[k]
 h=samp(DOM,x,z);g=samp(DTM,x,z);ok=np.isfinite(h)&np.isfinite(g);x,z,h,g=x[ok],z[ok],h[ok],g[ok]
 if len(x)<16:return None
 X=np.c_[x,z]-o;pts=Pts(X@[c,s],X@[-s,c],h)
 # ground: along the outside of the walls, 1 m out
 ring=P.buffer(1.).exterior;d=np.arange(0,ring.length,1.);rp=np.array([ring.interpolate(v).coords[0] for v in d]);rg=samp(DTM,rp[:,0],rp[:,1]);top=float(np.nanpercentile(rg,88));low=float(np.nanpercentile(rg,8))
 r=dict(id=str(b['id']),t=round(math.degrees(t),2),o=[round(float(v),3) for v in o],top=top,low=low,A=round(P.area,1))
 if np.median(h-g)<1.4:r['none']=1;return r
 inn=inside(Q,pts,.45)
 def off(T):
  res=np.full(len(h),np.nan)
  for l in leaves(T):
   w=turned(pts,l['d']);m=inside(l['q'],w,.0);res[m]=h[m]-surface(l,w.v[m],w.u[m])
  a=np.abs(res[inn]);a=a[np.isfinite(a)];return res,round(float(np.sort(a)[:int(len(a)*.93)].mean()),3)
 T=split(Q,pts,4 if P.area>150 else 3)
 if T is None:return None
 res,r['e']=off(T)
 if P.area>150 and r['e']>.25: # schools with wings and blocks stepping down a hill: more parts, where that makes it clearly better
  T2=wings(Q,pts,8 if P.area>1500 else 7,bends(Q),P.area>1500);res2,e2=off(T2)
  if e2<r['e']*.75:T,res,r['e']=T2,res2,e2
 if P.area>=100 and not small(b) and r['e']>.45: # the outline takes in a strip of garden or a terrace with bushes: judged by its parts, where a metre is as wrong as five
  c=lambda T:sum(l['lf'][0]*l['A'] for l in leaves(T))/P.area
  T2=T2 if P.area>150 and c(T2)<c(T) else T
  if c(T2)<=.36 and max(l['lf'][4] for l in leaves(T2))-top<(12 if P.area<250 else 60):T=T2;res=off(T)[0];r['e'],r['clip']=round(float(c(T)),3),1
 if P.area<=130 and r['e']>.2 and small(b): # a tree over one end of a garage: the roof that shows, carried on under the tree
  seen=[inside(l['q'],pts,.45) for l in leaves(T) if l['lf'][0]<=.15 and l['lf'][4]-top<5.5 and l['lf'][4]-low>1.9]
  k=np.any(seen,axis=0) if seen else inn&False
  if k.sum()>=.55*inn.sum():
   lf=fits(pts.v[k],pts.u[k],pts.h[k],ext(Q),True)
   if lf[0]<=.15 and lf[4]-min(lf[5],lf[6])<2.2 and lf[4]-top<5.5:T=dict(q=Q,lf=lf,n=int(k.sum()),A=area(Q));r['e']=round(lf[0],3);r['tree_over']=round(1-float(k.sum()/inn.sum()),2);res=np.where(k,h-surface(T,pts.v,pts.u),0)
 def middle(q):e=ext(q);return [round(float(e[0]+e[1])/2,2),round(float(e[2]+e[3])/2,2)]
 def ser(t):
  if 'turn' in t:return dict(turn=round(math.degrees(t['turn']),1),t=ser(t['t']))
  if 'ax' in t:return dict(ax=t['ax'],k=round(float(t['k']),2),c=t['c'],a=ser(t['a']),b=ser(t['b']))
  e,m,ax,f,Rr,EL,ER,ends=t['lf'];q_=t['q'][:,ax];return dict(m=m,W=round(float(q_.max()-q_.min()),2),**({'ends':ends} if ends else {}),ax=ax,f=round(f,2),R=round(Rr-top,2),EL=round(EL-top,2),ER=round(ER-top,2),e=round(e,3),A=round(float(t['A']),1),n=t['n'],box=middle(t['q']))
 # a slope or gable needs at least half a metre of width across its own direction, or the game cannot build it (dist/measured.js); such a leaf
 # keeps its area but is redrawn as flat at the same height, rather than the whole building being thrown out
 def narrow(l):
  if l['lf'][1]=='F':return False
  ax=l['lf'][2];return l['q'][:,ax].max()-l['q'][:,ax].min()<.55
 for l in leaves(T):
  if narrow(l):
   e,_,ax,f,Rr,EL,ER,ends=l['lf'];l['lf']=(e,'F',0,0,(Rr+min(EL,ER))/2,(Rr+min(EL,ER))/2,(Rr+min(EL,ER))/2,0)
 r['tree']=ser(T)
 # walk the tree exactly as the game will (dist/measured.js: cut, walk): a cut is stored to the nearest centimetre, and very rarely that shifts
 # which slice of the ring it names, breaking the building outright. Caught here, a shallower, simpler shape is used instead.
 def js_cut(q,ax,k,c):
  n=len(q);X=[]
  for i in range(n):
   a_,b_=q[i],q[(i+1)%n];sa,sb=a_[ax]-k,b_[ax]-k
   if (sa<0)!=(sb<0):t=sa/(sa-sb);X.append((a_[1-ax]+(b_[1-ax]-a_[1-ax])*t,i))
  X.sort();
  if 2*c+1>=len(X):return None
  (v0,i0),(v1,i1)=X[2*c],X[2*c+1]
  if i0>i1:i0,i1,v0,v1=i1,i0,v1,v0
  P0=[0.,0.];P0[ax]=k;P0[1-ax]=v0;P1=[0.,0.];P1[ax]=k;P1[1-ax]=v1
  A=[P0]+[list(q[j]) for j in range(i0+1,i1+1)]+[P1];C=[P1]+[list(q[j%n]) for j in range(i1+1,i0+1+n)]+[P0]
  return np.array(A),np.array(C)
 def js_ok(t,q):
  if 'turn' in t:
   d=math.radians(t['turn']);c,s_=math.cos(d),math.sin(d);return js_ok(t['t'],q@np.array([[c,-s_],[s_,c]]))
  if 'a' in t:
   k=round(t['k'],2);two=js_cut(q,t['ax'],k,t['c'])
   return two is not None and js_ok(t['a'],two[0]) and js_ok(t['b'],two[1])
  ax=t['ax'] if t['m']!='F' else 0;w=q[:,ax];return area(q)>=4 and (t['m']=='F' or w.max()-w.min()>=.5)
 cj,sj=math.cos(math.radians(r['t'])),math.sin(math.radians(r['t']));QJ=np.c_[(q-o)@[cj,sj],(q-o)@[-sj,cj]] # the game turns the footprint by the rounded angle
 if not js_ok(r['tree'],QJ):
  for depth in (3,2,1,0):
   T=split(Q,pts,depth);res,e2=off(T);t2=ser(T)
   if js_ok(t2,QJ):r['tree']=t2;r['e']=e2;break
 # The same rounding can put a cut exactly on a corner of the footprint, and the two halves then come out the other way round: Sabrura at Munkvoll had its gable at the back and
 # the low part in front (22 December 2026). How far the leaves lie from where they were fitted ('box': the middle of the extent); halves that fit better exchanged change places.
 def placed(t,q): # (how far off, the tree)
  if 'turn' in t:
   d=math.radians(t['turn']);c,s_=math.cos(d),math.sin(d);w,n_=placed(t['t'],q@np.array([[c,-s_],[s_,c]]));return w,{**t,'t':n_}
  if 'a' in t:
   two=js_cut(q,t['ax'],round(t['k'],2),t['c'])
   if two is None:return 99.,t
   (a0,a),(b0,b_)=placed(t['a'],two[0]),placed(t['b'],two[1])
   if a0+b0<.5:return a0+b0,{**t,'a':a,'b':b_}
   (b1,b2),(a1,a2)=placed(t['b'],two[0]),placed(t['a'],two[1])
   return (a1+b1,{**t,'a':b2,'b':a2}) if a1+b1<a0+b0-.5 else (a0+b0,{**t,'a':a,'b':b_})
  return max(abs(m-n) for m,n in zip(middle(q),t['box'])),t
 r['tree']=placed(r['tree'],QJ)[1]
 # chimneys: narrow things that stand up from the fitted roof, not at the edge
 if P.area<1200:
  hh=(res>.55)&inside(Q,pts,.7);idx=np.where(hh)[0];ch=[];used=set()
  for j in sorted(idx,key=lambda j:-res[j]):
   if j in used:continue
   comp=[j];st_=[j];used.add(j)
   while st_:
    y=st_.pop()
    for m in idx:
     if m not in used and abs(pts.v[m]-pts.v[y])<.8 and abs(pts.u[m]-pts.u[y])<.8:used.add(m);comp.append(m);st_.append(m)
   w=np.array(comp)
   ang=np.linspace(0,2*np.pi,16,endpoint=False);X0_,Z0_=np.average(x[w],weights=res[w]),np.average(z[w],weights=res[w]);free=np.nanmax(np.r_[samp(DOM,X0_+1.35*np.cos(ang),Z0_+1.35*np.sin(ang))])<h[w].max()-.35 # stands free: not the edge of a higher part
   if free and len(w)<=9 and np.ptp(x[w])<=1.6 and np.ptp(z[w])<=1.6 and res[w].max()<2.6:ch.append([round(float(np.average(x[w],weights=res[w])),1),round(float(np.average(z[w],weights=res[w])),1),round(float(res[w].max()),1)])
  r['ch']=sorted(ch,key=lambda c:-c[2])[:4]
 return r
def L(t):return L(t['a'])+L(t['b']) if 'a' in t else L(t['t']) if 'turn' in t else [t]
def record(r,b):
 """A fit as the map stores it, or None when it is not good enough to use (more than 45 cm off, or lower than 1.6 m and not a garage dug into a slope)."""
 if 'none' in r or 'tree' not in r:return None
 ls=L(r['tree'])
 R=max(l['R'] for l in ls);dug=small(b) and R<1.6 and R+r['top']-r['low']>=1.9 # a garage dug into the hill: its roof lies near the ground behind it, the door is on the low side
 if r['e']>(.2 if dug else .45) or R<1.6 and not dug:return None
 if sum(l['A'] for l in ls)<40 and r['e']>.19 and max(l['R'] for l in ls)>4.5:return None # a shed under a tree: tall for its size and rough, where a roof is smooth
 big=max(ls,key=lambda l:l['A'])
 def enc(t):
  if 'turn' in t:return [t['turn'],enc(t['t'])]
  if 'a' in t:return [t['ax'],round(t['k']*100),t['c'],enc(t['a']),enc(t['b'])]
  d=lambda v:round(v*10)
  if t['e']>.3 and t is not big: # a tree or a pile of things over a small part: a flat roof at about the right height
   return [0,d(min((t['R']+min(t['EL'],t['ER']))/2,big['R']))]
  if t['m']=='F':return [0,d(t['R'])]
  w=t['W'];sides=[(t['EL'],w*t['f'] if t['m']!='S' else w),(t['ER'],w*(1-t['f']) if t['m']!='S' else w)]
  if any(run>.01 and (t['R']-e)/run>STEEP for e,run in sides):
   if t is not big:return [0,d(min((t['R']+min(t['EL'],t['ER']))/2,big['R']))]
   t={**t,'EL':max(t['EL'],t['R']-STEEP*sides[0][1]),'ER':max(t['ER'],t['R']-STEEP*sides[1][1])}
  top,low=d(t['R']),min(d(t['EL']),d(t['ER']))
  if t is not big and -5<=top<=10 and top-low>=15:return [0,round((top+low)/2)] # it starts at the ground and slopes down from there: a bank or a stepped terrace, not a roof
  return ['FSGH'.index(t['m']),t['ax'],round(t['f']*100),top,d(t['EL']),d(t['ER']),*(d(v) for v in t.get('ends',()))]
 q=b['p'];q=q[:-1] if q[0]==q[-1] else q;ox=sum(v[0] for v in q)/len(q);oz=sum(v[1] for v in q)/len(q)
 ch=[[round((x-ox)*10),round((z-oz)*10),round(h*10)] for x,z,h in r.get('ch',[]) if h>=.65];e=[r['t'],enc(r['tree'])]
 def tops(t):return tops(t[1]) if isinstance(t[1],list) else tops(t[3])+tops(t[4]) if isinstance(t[3] if len(t)>3 else 0,list) else [t[1] if len(t)==2 else t[3]]
 if max(tops(e[1]))<5 and not dug:return None # nothing left that stands above the ground
 return e+[ch] if ch else e
if __name__=='__main__':
 J=[i for i,b in enumerate(B) if ARGS.check is None or str(b['id']) in ARGS.check]
 with Pool(4) as p:R=[q for q in p.imap_unordered(one,J,chunksize=8) if q]
 by={str(b['id']):b for b in B};out={r['id']:record(r,by[r['id']]) for r in sorted(R,key=lambda r:r['id'])};none=sum('none' in r or 'tree' not in r for r in R);good={k:v for k,v in out.items() if v}
 err=np.percentile([r['e'] for r in R if 'e' in r],[50,75,90]).round(3);print(f'{len(J)} buildings, {len(good)} measured, {none} not built (or gone) at the time, {len(R)-none-len(good)} not good enough; error median {err[0]} m, 75 % under {err[1]}, 90 % under {err[2]}')
 if ARGS.check is not None:
  for k,v in out.items():print('same' if D.get('measured',{}).get(k)==v else 'DIFFERENT',k)
 else:D['measured']=good;open(MAP,'w',encoding='utf8').write(json.dumps(D,separators=(',',':'),ensure_ascii=False))
