#!/usr/bin/env python3
# What stands on the ground round the start point, from Kartverket's laser survey (23 December 2026; docs/start-area.md). Run after add-start-terrain.py:
#   python3 add-start-details.py [cache folder]
# The survey is a map of the ground (DTM) and one of the top of everything (DOM), half a metre to the point. The difference is the height of what stands there. Measured:
#   trees   place, height and width of the crown, one for each top the survey shows (within 400 m of the start; in the depth of the wood only the tallest of each group),
#   dug     the ids of garages dug into the hill, whose flat roofs go into D['measured'],
#   lines   hedges and fences: things 0.6 to 2.6 m tall that run on for 5 m or more,
#   shrubs  the rest between 0.8 and 2.8 m,
#   walls   where the ground itself steps up 0.7 m or more along a line, and is far less steep on both sides of it.
# Estimated: the kind of tree (a crown that falls away steeply is drawn as a spruce, a round one as a birch or a broadleaf), and whether a line is a hedge (0.9 m wide or more) or a fence.
# Nothing is copied from a picture, and no plot, owner or address is involved: only heights.
from survey_lib import *
from collections import deque
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.filters import apply_hysteresis_threshold
from skimage.morphology import skeletonize
R,S,FAR=440,2,398
ax=np.arange(-R,R+.01,1/S);X,Z=np.meshgrid(ax,ax);g=region(472,.5,'dtm','DTM').at(X,Z);v=np.maximum(0,region(472,.5,'dom','DOM').at(X,Z)-g)
B=mask([b['p'] for b in D['buildings']],R,S);v[nd.binary_dilation(B,iterations=2)]=0
def lines_near(lines,reach): # distance to the nearest of some lines [(a,b,half width)], at most `reach`
    out=np.full(X.shape,float(reach))
    for a,b,w in lines:
        x0,x1=min(a[0],b[0])-reach,max(a[0],b[0])+reach;z0,z1=min(a[1],b[1])-reach,max(a[1],b[1])+reach
        if x1<-R or x0>R or z1<-R or z0>R:continue
        s=np.s_[max(0,int((z0+R)*S)):int((z1+R)*S)+1,max(0,int((x0+R)*S)):int((x1+R)*S)+1];np.minimum(out[s],segdist(X[s],Z[s],a,b)-w,out=out[s])
    return out
pairs=lambda e,w:[(a,b,w) for a,b in zip(e['p'],e['p'][1:])]
road=lines_near([s for r in D['roads'] for s in pairs(r,(r.get('width') or 4)/2)],60);known=lines_near([s for b in D['roadside']['barriers'] for s in pairs(b,0)],4)
way=lines_near([s for w in D['roadside']['ways'] for s in pairs(w,w['w']/2)],4);home=np.hypot(X,Z);at=lambda a,j,i:a[np.clip(j,0,a.shape[0]-1),np.clip(i,0,a.shape[1]-1)]
r1=lambda q:round(float(q),1)
# ---- trees
sm=nd.gaussian_filter(v,1.1);J,I=np.where((sm==nd.maximum_filter(sm,size=3))&(sm>=2.6)&(home<FAR));h=at(nd.maximum_filter(v,size=3),J,I);x,z=I/S-R,J/S-R;o=np.argsort(-h);tree=cKDTree(np.c_[x,z]);dead=np.zeros(len(x),bool);keep=[]
for a in o:
    if dead[a]:continue
    keep.append(a);deep=road[J[a],I[a]]>30 and home[J[a],I[a]]>110;rad=(1.2+.12*h[a])*(2.3 if road[J[a],I[a]]>58 else 1.8 if deep else 1.25 if road[J[a],I[a]]>30 else 1)
    for b in tree.query_ball_point([x[a],z[a]],rad):dead[b]=True
x,z,h,J,I=(q[keep] for q in (x,z,h,J,I));pj,pi=np.where(v>1.5);d,n=cKDTree(np.c_[x,z]).query(np.c_[pi/S-R,pj/S-R],k=4,distance_upper_bound=7)
w=d/np.append(.6+.14*h,1)[n];w[v[pj,pi][:,None]<.45*np.append(h,1e9)[n]]=np.inf;k=np.arange(len(w));b=np.argmin(w,1);ok=w[k,b]<1.7;crown=np.sqrt(np.bincount(n[k,b][ok],minlength=len(x))/S/S/np.pi) # every leaf belongs to the nearest top, in crown widths
ring=lambda r:np.median([at(v,np.round(J+r*S*np.sin(a)).astype(int),np.round(I+r*S*np.cos(a)).astype(int)) for a in np.arange(16)*np.pi/8],0);fall=(ring(.25*crown)-ring(.75*crown))/h # how far the crown falls from a quarter to three quarters of its width: a cone 0.47 of its height, a ball 0.12
A=D['roadside']['ar5'];cls=np.zeros((A['nz'],A['nx']),int) # NIBIO's AR5: 1 conifers, 2 broadleaves, 3 mixed
for row,line_ in zip(cls,A['rows']):
    i=0
    for run in line_.split():
        a,c=map(int,run.split(':'));row[i:i+c]=a;i+=c
wood=cls[np.clip(((z-A['z0'])/A['cell']).astype(int),0,A['nz']-1),np.clip(((x-A['x0'])/A['cell']).astype(int),0,A['nx']-1)]
if '-v' in sys.argv:
    for a in range(5):
        for lo,hi in ((5,9),(9,14),(14,40)):
            m=(wood==a)&(h>=lo)&(h<hi)
            if m.sum()>20:print('AR5',a,lo,hi,m.sum(),'fall',np.percentile(fall[m],[10,25,50,75,90]).round(2),'c/h',np.percentile((crown/h)[m],[10,50,90]).round(2))
# Which are conifers? The crown alone does not tell (in the conifer woods it is only a little steeper than in the gardens). So the share comes from the kind of wood AR5 has there, an estimate of 30 % in
# gardens, and within each it is the steepest crowns that are drawn as spruces; in the conifer woods the flattest tall ones are pines.
kinds=np.where(h<6.5,'r',np.where(crown/h<.24,'b','l'))
for a,share,pine in ((0,.3,0),(1,.76,.1),(2,.1,0),(3,.46,.05)):
    m=wood==a
    if m.any():kinds[m&(fall>=np.quantile(fall[m],1-share))&(h>3.5)]='s';kinds[m&(fall<=np.quantile(fall[m],pine))&(h>8)&(pine>0)]='p'
trees=sorted([r1(a),r1(b),str(q),r1(t),r1(max(.8,c))] for a,b,t,c,q in zip(x,z,h,crown,kinds))
# ---- lines and shrubs
def paths(m,j0,i0,least): # the longest ways through a thin shape, as lines of (x,z)
    left=set(map(tuple,np.argwhere(skeletonize(m))));out=[]
    def far(s):
        seen={s:None};q=deque([s]);last=s
        while q:
            last=q.popleft()
            for a in (-1,0,1):
                for c in (-1,0,1):
                    t=(last[0]+a,last[1]+c)
                    if t in left and t not in seen:seen[t]=last;q.append(t)
        return last,seen
    while len(left)>least*S:
        s=next(iter(left));a,seen=far(s);b,prev=far(a);p=[];t=b
        while t is not None:p.append(t);t=prev[t]
        if len(p)>=least*S:out.append(np.array([((i+i0)/S-R,(j+j0)/S-R) for j,i in p]))
        gone={(j+a,i+c) for j,i in p for a in range(-2,3) for c in range(-2,3)};left-=gone
        if len(p)<least*S:left-=set(seen)
    return out
def simple(p,tol): # Douglas-Peucker
    if len(p)<3:return list(map(tuple,p))
    d=segdist(p[:,0],p[:,1],p[0],p[-1]);k=int(np.argmax(d))
    return [tuple(p[0]),tuple(p[-1])] if d[k]<tol else simple(p[:k+1],tol)[:-1]+simple(p[k:],tol)
long=lambda p:sum(math.dist(a,b) for a,b in zip(p,p[1:]))
seen_from=(road<26)|(home<120)
big=nd.binary_dilation(nd.binary_opening(v>3.2),iterations=2);low=nd.binary_closing((v>.55)&(v<2.8)&~big);lab,_=nd.label(low&(home<FAR),np.ones((3,3)));lines=[];shrubs=[];fringe=nd.binary_dilation(big,iterations=2) # what grows under the edge of a crown belongs to it
for k,s in enumerate(nd.find_objects(lab),1):
    m=lab[s]==k;area=m.sum()/S/S
    if area<1.5 or not (seen_from[s]&m).any():continue
    j0,i0=s[0].start,s[1].start;took=np.zeros(m.shape,bool);wide=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1]
    for p in paths(m,j0,i0,5):
        jj=np.round((p[:,1]+R)*S).astype(int);ii=np.round((p[:,0]+R)*S).astype(int);w=(2*np.median(wide[jj-j0,ii-i0])-1)/S;H=float(np.percentile(nd.maximum_filter(v[s]*m,size=3)[jj-j0,ii-i0],50))
        q=simple(p,.45);straight=long(q)/max(.1,long(list(map(tuple,p))))
        if w>1.6 or not .6<=H<=2.6 or known[jj,ii].min()<1.5 or road[jj,ii].min()<.2 or len(q)>2+long(q)/4:continue
        lines.append({'k':'hedge' if w>=.9 else 'fence','h':r1(min(2.2,max(.7,H))),'p':[[r1(a),r1(b)] for a,b in q]});r=nd.binary_dilation(np.isin(np.arange(m.size).reshape(m.shape),(jj-j0)*m.shape[1]+ii-i0),iterations=3);took|=r
    rest=np.where(m&~took&~fringe[s],v[s],0)
    while True: # the rest: a shrub on the tallest point left, as wide as what is there
        t=int(np.argmax(rest));j,i=divmod(t,m.shape[1]);H=rest[j,i]
        if H<.8:break
        yy,xx=np.ogrid[:m.shape[0],:m.shape[1]];dist=np.hypot(yy-j,xx-i)/S;have=(rest>0)&(dist<1.9);c=math.sqrt(have.sum()/S/S/math.pi);rest[dist<1.9]=0
        if c>=.75 and road[j+j0,i+i0]>.8 and way[j+j0,i+i0]>.6 and (road[j+j0,i+i0]<14 or home[j+j0,i+i0]<75):shrubs.append([r1((i+i0)/S-R),r1((j+j0)/S-R),r1(H),r1(c)])
# ---- walls
gx,gz=nd.sobel(g,1)/8*S,nd.sobel(g,0)/8*S;steep=np.hypot(gx,gz);edge=steep-nd.uniform_filter(steep,11) # a wall is steep where the ground round it is not; a bank is steep all over
lab,_=nd.label(apply_hysteresis_threshold(np.where(nd.binary_dilation(B,iterations=3)|(home>=FAR)|(steep<.5),0,edge),.22,.5),np.ones((3,3)));walls=[]
for k,s in enumerate(nd.find_objects(lab),1):
    m=lab[s]==k;j0,i0=s[0].start,s[1].start
    if m.sum()<9 or not (seen_from[s]&m).any():continue
    for p in paths(m,j0,i0,4):
        jj=np.round((p[:,1]+R)*S).astype(int);ii=np.round((p[:,0]+R)*S).astype(int);ux,uz=gx[jj,ii]/steep[jj,ii],gz[jj,ii]/steep[jj,ii] # uphill
        lo=np.min([at(g,np.round((p[:,1]-uz*t+R)*S).astype(int),np.round((p[:,0]-ux*t+R)*S).astype(int)) for t in (.5,1,1.5)],0);hi=np.max([at(g,np.round((p[:,1]+uz*t+R)*S).astype(int),np.round((p[:,0]+ux*t+R)*S).astype(int)) for t in (.5,1,1.5)],0)
        H=float(np.median(hi-lo));w=m.sum()/S/S/max(1,long(list(map(tuple,p))));q=simple(p,.5)
        wild=cls[np.clip(((p[:,1]-A['z0'])/A['cell']).astype(int),0,A['nz']-1),np.clip(((p[:,0]-A['x0'])/A['cell']).astype(int),0,A['nx']-1)]>0
        if wild.mean()>.5 and road[jj,ii].min()>4:continue # a rock face or a path's edge in the wood: the ground has it
        if H<(.7 if home[jj,ii].min()<120 else 1) or w>2.4 or len(q)>2+long(q)/3.5 or known[jj,ii].min()<2:continue
        a,b=q[0],q[-1];left=np.median(ux*-(b[1]-a[1])+uz*(b[0]-a[0]))>0 # is uphill to the left of the line's way?
        if not left:q=q[::-1] # uphill always lies at (-dz,dx) from the way the line runs
        walls.append({'k':'terrace','h':r1(H),'p':[[r1(a),r1(b)] for a,b in q]})
def along(p):return [(a[0]+(b[0]-a[0])*t/8,a[1]+(b[1]-a[1])*t/8) for a,b in zip(p,p[1:]) for t in range(9)]
close=lambda q:min((float(segdist(*q,a,b)) for w in walls for a,b in zip(w['p'],w['p'][1:])),default=99)
lines=[f for f in lines if np.median([close(q) for q in along(f['p'])])>1.4] # the edge of a wall seen again as something that stands on it
out={'source':'Derived from Kartverket, Nasjonal hoydemodell (DTM and DOM 0.5 m, NDH Trondheim 30pkt 2022), CC BY 4.0','trees':' '.join(','.join(map(str,q)) for q in trees),'shrubs':' '.join(','.join(map(str,q)) for q in sorted(shrubs)),'lines':sorted(lines+walls,key=lambda l:(l['k'],l['p']))}
# ---- garages (and one small house) dug into the hill: the ground model goes smoothly over them, so add-measured-roofs.py took them for no building at all. Their flat roof lies near the ground
# uphill (a metre outside the walls, the 88th percentile) and the door is on the low side, two metres or more down. Only the roof's height goes into D['measured'].
from shapely.geometry import Polygon
from shapely import contains_xy
top=region(472,.5,'dom','DOM');dtm=region(472,.5,'dtm','DTM');dug=[]
for b in D['buildings']:
    P=Polygon(b['p']);c=P.centroid
    if math.hypot(c.x,c.y)>FAR or b['t'].get('building') not in ('garage','garages','shed','yes','house') or not 10<P.area<100 or (str(b['id']) in D['measured'] and str(b['id']) not in D['surveyed'].get('dug',[]) if 'surveyed' in D else str(b['id']) in D['measured']):continue
    x0,z0,x1,z1=P.bounds;xx,zz=np.meshgrid(np.arange(x0,x1,.4),np.arange(z0,z1,.4));k=contains_xy(P.buffer(-.4),xx,zz);ring=np.array([P.buffer(1).exterior.interpolate(d).coords[0] for d in np.arange(0,P.length+6,1)]);q=dtm.at(ring[:,0],ring[:,1])
    hill,foot=np.percentile(q,[88,8]);lo,mid,hi=np.percentile(top.at(xx[k],zz[k])-hill,[25,50,75])
    if hill-foot<1.85 or hi-lo>.9 or not -1<=mid<=1.55:continue
    e=max(zip(b['p'],b['p'][1:]),key=lambda e:math.dist(*e));D['measured'][str(b['id'])]=[round(math.degrees(math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0])),2),[0,max(2,round(float(mid)*10))]];dug.append(str(b['id']))
out['dug']=sorted(dug);print(len(dug),'garages dug into the hill',[(i,D['measured'][i][1][1]/10) for i in dug])
D['surveyed']=out;json.dump(D,open(MAP,'w'),ensure_ascii=False,separators=(',',':'))
from collections import Counter
print(len(trees),'trees',Counter(q[2] for q in trees),len(shrubs),'shrubs',{k:(sum(l['k']==k for l in out['lines']),round(sum(long(l['p']) for l in out['lines'] if l['k']==k)),'m') for k in ('hedge','fence','terrace')},len(json.dumps(out)),'bytes')
print('nearest walls',sorted([(round(min(math.hypot(*q) for q in l['p'])),l['h'],round(long(l['p']))) for l in walls])[:12])
