# Kartverket's laser survey round the start point, shared by add-start-terrain.py and add-start-vegetation.py (23 December 2026). hoydedata.no, CC BY 4.0. Only numbers are derived from it.
import json,math,os,sys,urllib.parse,urllib.request
import numpy as np
from PIL import Image,ImageDraw
from pyproj import Transformer
MAP='dist/map.json';CACHE=sys.argv[1] if len(sys.argv)>1 and not sys.argv[1].startswith('-') else 'terrain-cache/start';os.makedirs(CACHE,exist_ok=True)
D=json.load(open(MAP,encoding='utf8'));t=D['terrain'];lon0,lat0=D['origin'];sx=111320*math.cos(math.radians(lat0));T=Transformer.from_crs(4326,25832,always_xy=True)
utm=lambda x,z:T.transform(lon0+np.asarray(x)/sx,lat0-np.asarray(z)/111320)
def fetch(name,service,x0,y0,x1,y1,st):
    f=f'{CACHE}/{name}.tif'
    if not os.path.exists(f):
        q=urllib.parse.urlencode(dict(bbox=f'{x0},{y0},{x1},{y1}',bboxSR=25832,imageSR=25832,size=f'{round((x1-x0)/st)},{round((y1-y0)/st)}',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation',f='image'))
        d=urllib.request.urlopen(f'https://hoydedata.no/arcgis/rest/services/{service}/ImageServer/exportImage?{q}',timeout=90).read();assert d[:2] in (b'II',b'MM'),d[:200];open(f,'wb').write(d)
    A=np.array(Image.open(f),dtype=np.float64);assert np.isfinite(A).all() and A.min()>-50 and A.shape==(round((y1-y0)/st),round((x1-x0)/st)),f'{f} is of another extract';return A
class Raster:
    def __init__(s,A,x0,y1,st):s.A,s.x0,s.y1,s.st=A,x0,y1,st
    def at(s,x,z):
        E,N=utm(x,z);r=(s.y1-N)/s.st-.5;c=(E-s.x0)/s.st-.5;i=np.clip(np.floor(r).astype(int),0,s.A.shape[0]-2);j=np.clip(np.floor(c).astype(int),0,s.A.shape[1]-2);u=np.clip(r-i,0,1);v=np.clip(c-j,0,1);A=s.A
        return (A[i,j]*(1-v)+A[i,j+1]*v)*(1-u)+(A[i+1,j]*(1-v)+A[i+1,j+1]*v)*u
def region(R,st,name,service):
    E,N=utm(np.array([-R,R,-R,R]),np.array([-R,-R,R,R]));x0,x1=math.floor(E.min()/10)*10-10,math.ceil(E.max()/10)*10+10;y0,y1=math.floor(N.min()/10)*10-10,math.ceil(N.max()/10)*10+10
    return Raster(fetch(name,service,x0,y0,x1,y1,st),x0,y1,st)
def segdist(px,pz,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];t=np.clip(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz or 1),0,1);return np.hypot(px-a[0]-t*dx,pz-a[1]-t*dz)
def mask(polys,R,scale=1): # outlines filled on a raster of 1/scale m, corner (-R,-R)
    n=int(2*R*scale)+1;im=Image.new('L',(n,n),0);d=ImageDraw.Draw(im)
    for p in polys:
        q=[((v[0]+R)*scale,(v[1]+R)*scale) for v in p]
        if any(0<=x<n and 0<=y<n for x,y in q):d.polygon(q,fill=1)
    return np.array(im)>0
