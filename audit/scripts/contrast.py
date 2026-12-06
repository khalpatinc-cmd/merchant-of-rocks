import sys, json
from PIL import Image
def lin(c):
    c/=255; return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def L(rgb): r,g,b=rgb; return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def ratio(a,b):
    la,lb=sorted([L(a),L(b)],reverse=True); return (la+0.05)/(lb+0.05)
def blend(fg,bg,a): return tuple(fg[i]*a+bg[i]*(1-a) for i in range(3))
def hexrgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
# worst-case (brightest) background in a box, sampled from the shot
def bg_box(img,box):
    px=list(img.crop(box).getdata()); px.sort(key=L); return px[int(len(px)*0.9)]
themes={'pulses':'#F3F6EE','terminal':'#DCE3FF','bumblebee':'#FFF3D6','bubblegum':'#FFE7F5'}
d=sys.argv[1]
for t,fg in themes.items():
    im=Image.open(f'{d}/09-desktop-{t}.png').convert('RGB')
    fgc=hexrgb(fg)
    rows=[]
    # strips just above each element (no text) -> background behind it
    for name,box,alphas in [('subtitle',(32,48,256,56),[.55]),('hint',(20,850,378,858),[.7,.35]),('count',(1303,850,1420,858),[.55])]:
        bg=bg_box(im,box)
        rows.append(name+' bg=#%02x%02x%02x '%bg+' '.join(f'a{a}:{ratio(blend(fgc,bg,a),bg):.2f}' for a in alphas))
    print(t,'|',' | '.join(rows))
