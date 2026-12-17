import numpy as np, colorsys
from PIL import Image
im=np.asarray(Image.open('santa-skate-orig.png').convert('RGBA')).astype(float)
def hx(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
RAMPS={
 'rose':  [hx('#5E2333'),hx('#8A3245'),hx('#A9455A'),hx('#B65466')],
 'white': [hx('#B9A7AF'),hx('#DCCDD3'),hx('#F4ECEE')],
 'ochre': [hx('#6E4618'),hx('#9A6624'),hx('#BF842F'),hx('#D9A24A')],
 'teal':  [hx('#163F39'),hx('#22605A'),hx('#2F7C70'),hx('#43978A')],
 'black': [hx('#141214'),hx('#2A2427'),hx('#3D3539')],
 'gold':  [hx('#9C7A2E'),hx('#D2A64A')],
 'skin':  [hx('#D9A08E'),hx('#ECBFAE')],
}
def ramp(name,t):
    r=RAMPS[name]; t=min(max(t,0),1)*(len(r)-1); i=min(int(t),len(r)-2); f=t-i
    return r[i]*(1-f)+r[i+1]*f
out=im.copy()
cols={}
H,W,_=im.shape
for y in range(H):
    for x in range(W):
        if im[y,x,3]==0: continue
        c=tuple(im[y,x,:3].astype(int)); cols.setdefault(c,[]).append((y,x))
fam={}
for c in cols:
    r,g,b=[v/255 for v in c]; h,l,s=colorsys.rgb_to_hls(r,g,b); hd=h*360
    ch=max(c)-min(c)
    if b>r and b>g-5 and s<0.35 and l>0.5: f=None        # blades/ice: keep
    elif l<0.17: f='black'
    elif ch<48 and l>0.6: f='white'                       # fur, beard, pompom
    elif 75<hd<185: f='teal'
    elif (hd<14 or hd>330) and s>0.3: f='rose'
    elif 14<=hd<40 and l>0.6: f='skin'
    elif 40<=hd<70 and s>0.45: f='gold'
    elif 10<=hd<50 and l<0.25: f='black'                 # eyes, mouth, boots
    elif 10<=hd<50: f='ochre'
    elif l<0.3: f='black'
    else: f=None
    fam[c]=(f,l)
# luminance range per family -> ramp position
rng={}
for c,(f,l) in fam.items():
    if f: lo,hi=rng.get(f,(1,0)); rng[f]=(min(lo,l),max(hi,l))
for c,(f,l) in fam.items():
    if not f: continue
    lo,hi=rng[f]; t=(l-lo)/(hi-lo) if hi>lo else 0.5
    for (y,x) in cols[c]:
        g=f
        # ochre is the sack's: a brown outside the sack (the hat's rim, the
        # belt's edge) goes dark rose instead
        if f=='ochre' and (x % 84) > 50: g='black'; tt=min(1,t*1.5)
        else: tt=t
        out[y,x,:3]=ramp(g,tt)
Image.fromarray(out.astype(np.uint8)).save('santa-skate.png',optimize=True)
from collections import Counter
print(Counter(f for f,_ in fam.values()))
s=Image.open('santa-skate.png'); FW=84
b=Image.new('RGBA',(FW*3,71),(12,12,12,255))
for j,i in enumerate([0,3,9]): b.alpha_composite(s.crop((i*FW,0,i*FW+FW,71)),(j*FW,0))
b2=Image.new('RGBA',(FW*3,71),(12,12,12,255)); o=Image.open('santa-skate-orig.png')
for j,i in enumerate([0,3,9]): b2.alpha_composite(o.crop((i*FW,0,i*FW+FW,71)),(j*FW,0))
cmp=Image.new('RGB',(FW*3,142)); cmp.paste(b2.convert('RGB'),(0,0)); cmp.paste(b.convert('RGB'),(0,71))
cmp.resize((FW*3*4,142*4),Image.NEAREST).save('recolor_cmp.png')
