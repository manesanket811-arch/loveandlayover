# Makes the pictures of the homepage globe (site/assets/globe/). Run from the repository root, only when a place in
# data/globe-places.json is added or moved:  python3 scripts/globe-images.py dubai japan   (or: world, all)
# world-*.webp: NASA Blue Marble (public domain). <place>.webp: NASA plus "Sentinel-2 cloudless 2016" by EOX (CC BY 4.0,
# credited under the globe; the editions from 2018 on may not be used commercially).
# Each place is one 1536 px sheet of six nested squares, 16 km to 2,000 km across (HALF: half a side in degrees,
# CELL: x, y, size). src/js/globe.js reads the same numbers, in radians. Needs numpy and Pillow.
import numpy as np, os, sys, math, io, json, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
LM={k:(v['name'],v['lat'],v['lon']) for k,v in json.load(open('data/globe-places.json')).items()}
SRC={'s2':'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/%d/%d/%d.jpg','bm':'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/%d/%d/%d.jpeg'}
def tile(a):
    s,z,y,x=a; f=f'/tmp/globe-tiles/{s}-{z}-{y}-{x}.jpg'
    if not os.path.exists(f):
        for k in range(4):
            try:
                b=urllib.request.urlopen(SRC[s]%(z,y,x),timeout=20).read(); open(f,'wb').write(b); break
            except Exception as e:
                if k==3: print('miss',a,e); return Image.new('RGB',(256,256))
                time.sleep(1+k)
    return Image.open(f).convert('RGB')
os.makedirs('/tmp/globe-tiles',exist_ok=True)
pool=ThreadPoolExecutor(6)
def sample(s,z,lat,lon):   # lat, lon in radians, any shape
    n=256*2**z; X=(lon/(2*np.pi)+.5)*n-.5; lat=np.clip(lat,-1.4835,1.4835); Y=(.5-np.log(np.tan(np.pi/4+lat/2))/(2*np.pi))*n-.5
    x0,x1=int(X.min()//256),int((X.max()+1)//256); y0,y1=max(0,int(Y.min()//256)),min(2**z-1,int((Y.max()+1)//256))
    J=[(s,z,y,x%2**z) for y in range(y0,y1+1) for x in range(x0,x1+1)]; im=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256))
    for i,t in enumerate(pool.map(tile,J)): im.paste(t,(i%(x1-x0+1)*256,i//(x1-x0+1)*256))
    A=np.asarray(im,dtype=np.float32); X=np.clip(X-x0*256,0,A.shape[1]-1.01); Y=np.clip(Y-y0*256,0,A.shape[0]-1.01); i=X.astype(int); j=Y.astype(int); u=(X-i)[...,None]; v=(Y-j)[...,None]
    return (A[j,i]*(1-u)+A[j,i+1]*u)*(1-v)+(A[j+1,i]*(1-u)+A[j+1,i+1]*u)*v
def grade(a):   # a gentle lift, the same everywhere
    a=np.clip(a/255,0,1)**.86; g=a.mean(-1,keepdims=True); return np.clip((g+(a-g)*1.08)*255,0,255)
HALF=[.07,.17,.42,1.05,3,9]; CELL=[(0,0,1024),(1024,0,512),(1024,512,512),(0,1024,512),(512,1024,512),(1024,1024,512)]
def place(slug):
    _,la,lo=LM[slug]; la,lo=math.radians(la),math.radians(lo); T=np.array([math.cos(la)*math.sin(lo),math.sin(la),math.cos(la)*math.cos(lo)]); E=np.array([math.cos(lo),0,-math.sin(lo)]); N=np.cross(T,E)
    at=np.zeros((1536,1536,3),np.float32)
    for h,(cx,cy,c) in zip(HALF,CELL):
        h=math.radians(h); u=(np.arange(c)+.5)/c*2-1; X,Y=np.meshgrid(u*h,-u*h); Z=np.sqrt(1-X*X-Y*Y); P=X[...,None]*E+Y[...,None]*N+Z[...,None]*T
        lat=np.arcsin(P[...,1]); lon=np.arctan2(P[...,0],P[...,2]); 
        if abs(lo)>2: lon=np.where(lon*lo<0,lon+np.sign(lo)*2*np.pi,lon)
        src='s2' if h<.03 else 'bm'; z=min(14 if src=='s2' else 8,round(math.log2(2*np.pi/(2*h/c)*math.cos(la)/256)-.1)); at[cy:cy+c,cx:cx+c]=sample(src,z,lat,lon)*(1 if src=='s2' else 1.12)
    im=Image.fromarray(grade(at).astype('uint8')); top=im.crop((0,0,1024,1024)).filter(ImageFilter.UnsharpMask(1.6,90,2)); im.paste(top,(0,0)); im.save(f'site/assets/globe/{slug}.webp',quality=64,method=6)
def world():
    W,H=4096,2048; lon,lat=np.meshgrid((np.arange(W)+.5)/W*2*np.pi-np.pi,np.pi/2-(np.arange(H)+.5)/H*np.pi)
    o=grade(sample('bm',4,lat,lon)*1.12)
    for top in (0,1):
        rows=range(0,70) if top else range(H-1,H-71,-1); edge=o[70 if top else H-71].mean(0)
        for n,r in enumerate(rows): k=min(1,(70-n)/24); o[r]=(o[70 if top else H-71]*(1-k)+edge*k)
    Image.fromarray(o.astype('uint8')).save('/tmp/globe-tiles/world.png'); im=Image.open('/tmp/globe-tiles/world.png'); im.save('site/assets/globe/world-4096.webp',quality=74,method=6); im.resize((2048,1024),Image.LANCZOS).save('site/assets/globe/world-2048.webp',quality=78,method=6)
if __name__=='__main__':
    for s in sys.argv[1:]:
        if s=='world': world()
        elif s=='all':
            for k in LM:
                if not os.path.exists(f'site/assets/globe/{k}.webp'): place(k)
        else: place(s)
