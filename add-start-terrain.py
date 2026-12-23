# The ground round the start point as Kartverket's laser survey has it, and the west side of the map on real heights (23 December 2026).
#   python3 add-start-terrain.py [cache directory]      (needs numpy, scipy, pillow, pyproj; run after add-lakes.py and add-stavset.py)
# 1. The 40 m terrain west of x = -200 came from Mapzen's 30 m tiles and lay up to 20 m off; Lianvannet, 240 m from the start, stood 8.7 m too low. Those grid
#    points (z -680 to 840) take Kartverket's ground model, and the lake the level the laser found on the water.
# 2. terrain.fine: within 456 m of the start, the difference between the 0.5 m ground model and the 40 m grid, on a mesh that is fine only where the ground is: cells of 8 m,
#    split into 4 m and 2 m wherever two triangles would miss the measured ground by more than a hand's breadth (dist/fine-ground.js reads it; docs/start-area.md). Far from any road two and a half times that is let pass.
# Source: hoydedata.no, Kartverket, CC BY 4.0. Only heights are stored.
from survey_lib import *
from scipy import ndimage as nd
t.pop('fine',None)
# ---- 1. the west side
gx=t['x0']+np.arange(t['nx'])*t['step'];gz=t['z0']+np.arange(t['nz'])*t['step'];X,Z=np.meshgrid(gx,gz);E,N=utm(X,Z);bx=(math.floor(E.min()/10)*10-10,math.floor(N.min()/10)*10-10,math.ceil(E.max()/10)*10+10,math.ceil(N.max()/10)*10+10)
bx=(bx[0],bx[1],bx[0]+math.ceil((bx[2]-bx[0])/4)*4,bx[1]+math.ceil((bx[3]-bx[1])/4)*4);W=Raster(fetch('dtm4','DTM',*bx,4),bx[0],bx[3],4);V=W.at(X,Z)
H=np.array(t['heights'],float).reshape(t['nz'],t['nx']);west=(X<-200)&(Z>=-680)&(Z<=840);off=(H-V)[west];H[west]=V[west].round(1)
# South of z = 840 the old terrain goes on. Over the last 240 m the survey is led into it: it takes on, bit by bit, the error of the first old row (no road or house stands there).
end=int(np.where(gz==880)[0][0]);left=(gx<-200)
for j in np.where((gz>640)&(gz<880))[0]:H[j,left]=(V[j]+(H[end]-V[end])*(gz[j]-640)/240)[left].round(1)
print('west: grid points',int(west.sum()),'off before: median',round(float(np.median(np.abs(off))),1),'m, largest',round(float(np.abs(off).max()),1),'m')
lake=next(a for a in D['areas'] if a.get('name')=='Lianvannet');im=Image.new('L',(480,600));ImageDraw.Draw(im).polygon([(v[0]+710,v[1]+410) for v in lake['p']],fill=1)
wet=nd.binary_erosion(np.array(im)>0,iterations=14)
for h in lake.get('holes',[]):
    k=Image.new('L',(480,600));ImageDraw.Draw(k).polygon([(v[0]+710,v[1]+410) for v in h],fill=1);wet&=~nd.binary_dilation(np.array(k)>0,iterations=14)
q=np.argwhere(wet)[::23];lv=W.at(q[:,1]-710.,q[:,0]-410.);print('Lianvannet: level',lake['level'],'->',round(float(np.median(lv)),2),'(5th to 95th percentile of the survey on the water',np.percentile(lv,[5,95]).round(2),')');lake['level']=round(float(np.median(lv)),2)
t['heights']=[round(float(v),1) if v!=round(v) else int(v) for v in H.ravel()]
def grid(x,z):
    a=np.clip((np.asarray(x)-t['x0'])/t['step'],0,t['nx']-1.001);b=np.clip((np.asarray(z)-t['z0'])/t['step'],0,t['nz']-1.001);i=a.astype(int);j=b.astype(int);u=a-i;v=b-j
    return (H[j,i]*(1-u)+H[j,i+1]*u)*(1-v)+(H[j+1,i]*(1-u)+H[j+1,i+1]*u)*v
# ---- 2. the fine ground
R=464;FULL,END=400,456;ax=np.arange(-R,R+1.);X,Z=np.meshgrid(ax,ax);dtm=region(R+8,.5,'dtm','DTM');raw=dtm.at(X,Z);dtm.A=nd.gaussian_filter(dtm.A,1.2) # softened by 0.6 m: the survey's own noise
base=grid(X,Z);r=np.hypot(X,Z);w=np.clip((END-r)/(END-FULL),0,1);w=w*w*(3-2*w);want=(dtm.at(X,Z)-base)*w
house=mask([b['p'] for b in D['buildings']],R);h=want+base # under a house the survey has no ground, only a guess: no detail there
# how far each point is from a road: what cannot be seen from one may be coarser; and the bottom of the lake is not seen at all
way=Image.new('L',X.shape[::-1],0);pen=ImageDraw.Draw(way)
for way_ in D['roads']:pen.line([(v[0]+R,v[1]+R) for v in way_['p']],fill=1,width=3)
off=nd.distance_transform_edt(np.array(way)==0);deep=nd.binary_erosion(mask([lake['p']],R)&~mask(lake.get('holes',[]),R),iterations=10)
def miss(i,j,s):
    a,b,c,d=h[j,i],h[j,i+s],h[j+s,i+s],h[j+s,i];k=np.arange(s+1)/s;U,Q=np.meshgrid(k,k);f=np.where(U>=Q,a*(1-U)+b*(U-Q)+c*Q,a*(1-Q)+c*U+d*(Q-U));e=np.abs(f-h[j:j+s+1,i:i+s+1]);e[house[j:j+s+1,i:i+s+1]]=0;return np.sort(e,axis=None)[-max(2,s*s//10)]
n8=2*R//8;n2=n8*4;size=np.full((n2,n2),4,np.uint8) # leaf size per 2 m cell, in 2 m
for j in range(n8):
    for i in range(n8):
        x,y=8*i,8*j;d=math.hypot(x+4-R,y+4-R)
        if d>END-4 or deep[y:y+9,x:x+9].all():continue
        tol=float(np.interp(d,[60,200,400],[.22,.45,.7]))*float(np.interp(off[y+4,x+4],[15,60],[1,2.5]))
        if miss(x,y,8)<tol:continue
        size[4*j:4*j+4,4*i:4*i+4]=2
        for a in (0,1):
            for c in (0,1):
                if miss(x+4*a,y+4*c,4)>=tol*1.1:size[4*j+2*c:4*j+2*c+2,4*i+2*a:4*i+2*a+2]=1
while True: # neighbours differ by one step at most
    P=np.pad(size,1,mode='edge');m=np.minimum.reduce([P[:-2,1:-1],P[2:,1:-1],P[1:-1,:-2],P[1:-1,2:]]);bad=(size==4)&(m==1)
    if not bad.any():break
    for j,i in {(j//4,i//4) for j,i in np.argwhere(bad)}:size[4*j:4*j+4,4*i:4*i+4]=2
bits=[];order=[];seen=set()
def vertex(i,j):
    if (i,j) not in seen:seen.add((i,j));order.append((i,j))
def leaf(i,j,s): # corners, then the middles of the sides where the neighbour is finer, then the middle (dist/fine-ground.js keeps the same order)
    for c in ((i,j),(i+s,j),(i+s,j+s),(i,j+s)):vertex(*c)
    k=s//2;sides=((j>0 and (size[j-1,i:i+s]<s).any(),(i+k,j)),(i+s<n2 and (size[j:j+s,i+s]<s).any(),(i+s,j+k)),(j+s<n2 and (size[j+s,i:i+s]<s).any(),(i+k,j+s)),(i>0 and (size[j:j+s,i-1]<s).any(),(i,j+k)))
    if s>1 and any(on for on,c in sides):
        for on,c in sides:
            if on:vertex(*c)
        vertex(i+k,j+k)
for j in range(0,n2,4):
    for i in range(0,n2,4):
        if size[j,i]==4 and (size[j:j+4,i:i+4]==4).all():bits.append(0);leaf(i,j,4);continue
        bits.append(1)
        for c in (0,2):
            for a in (0,2):
                if size[j+c,i+a]==2:bits.append(0);leaf(i+a,j+c,2)
                else:
                    bits.append(1)
                    for e in (0,1):
                        for f in (0,1):leaf(i+a+f,j+c+e,1)
while len(bits)%4:bits.append(0)
UNIT=.05;d=[int(round(want[2*j,2*i]/UNIT)) for i,j in order]
t['fine']={'x0':-R,'z0':-R,'n':n8,'unit':UNIT,'split':''.join('%x'%(bits[k]*8+bits[k+1]*4+bits[k+2]*2+bits[k+3]) for k in range(0,len(bits),4)),'d':d,'source':'Kartverket DTM 0.5 m (NDH Trondheim 30pkt 2022), CC BY 4.0'}
tri=int(2*((size==1).sum()+(size==2).sum()/4+(size==4).sum()/16));print('fine ground: points',len(d),'triangles about',tri,'against',2*n8*n8,'json',len(json.dumps(t['fine'],separators=(',',':')))//1000,'kB')
for R0 in (60,150,300,400):
    k=(r<R0)&~house;e=np.abs(base-raw)[k];print(f'within {R0} m of the start: the 40 m grid was off by {e.mean():.2f} m on average, {np.percentile(e,90):.2f} m at the 90th percentile, {e.max():.1f} m at worst')
open(MAP,'w',encoding='utf8').write(json.dumps(D,ensure_ascii=False,separators=(',',':')))
