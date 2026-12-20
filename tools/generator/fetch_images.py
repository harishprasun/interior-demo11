import sys,os,subprocess,io,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from catalog import CATALOG
from PIL import Image, ImageOps
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
raw=os.path.join(os.path.dirname(os.path.abspath(__file__)),'_raw'); os.makedirs(raw,exist_ok=True)
V={'d':(1600,1000),'t':(1024,768),'m':(720,900)}
man=[]
for key,src,iid,alt,cats in CATALOG:
    url=(f"https://images.unsplash.com/photo-{iid}?w=2000&q=85&fm=jpg" if src=='u' else f"https://images.pexels.com/photos/{iid}/pexels-photo-{iid}.jpeg?auto=compress&cs=tinysrgb&w=2000")
    rp=f"{raw}/{key}.jpg"
    if not os.path.exists(rp) or os.path.getsize(rp)<5000:
        r=subprocess.run(['curl','-sfL','--max-time','60','-o',rp,url])
        if r.returncode: print('FAIL',key); continue
    im=Image.open(rp).convert('RGB')
    for v,(w,h) in V.items():
        ImageOps.fit(im,(w,h),Image.LANCZOS,centering=(0.5,0.5)).save(f"{out}/{key}-{v}.webp",'WEBP',quality=76,method=5)
    page=(f"https://unsplash.com/photos/{iid}" if src=='u' else f"https://www.pexels.com/photo/{iid}/")
    man.append(dict(key=key,alt=alt,categories=cats,source='Unsplash' if src=='u' else 'Pexels',source_url=url.split('?')[0],license='Unsplash License' if src=='u' else 'Pexels License',files={v:f"assets/images/{key}-{v}.webp" for v in V},sizes={v:list(V[v]) for v in V},original_size=list(im.size)))
    print('ok',key,im.size)
json.dump(man,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'manifest_raw.json'),'w'),indent=1)
