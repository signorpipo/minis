# Concept frame v4: in-world interface (jars, gauges, amber terminals, vial). Run: python gen4.py -> writes v4.svg
import math, random, os
random.seed(11)
S=36; X0=620; YB=748; W=10; H=18
def cx(c): return X0+c*S
def ty(r): return YB-(r+1)*S
# gel palette: cool to magenta only. Warm cream = eggs/life, white-cyan = open exit, red-orange = danger.
COL={'teal':'#39c2b4','sky':'#52a8f0','cobalt':'#5b7cf2','indigo':'#8a6cf0','purple':'#b468e0','magenta':'#e0589f','sea':'#4fbf86'}
bodies=[
 ('teal',[(0,0),(1,0),(2,0),(3,0),(0,1),(1,1),(2,1),(3,1)],3,'gel'),
 ('cobalt',[(4,0),(5,0),(4,1),(5,1)],4,'gel'),
 (None,[(6,0)],0,'stone'),(None,[(7,0)],0,'stone'),
 ('magenta',[(8,0),(9,0),(9,1),(9,2)],2,'gel'),
 (None,[(7,1),(8,1)],0,'debris'),
 ('indigo',[(1,2),(2,2),(3,2),(2,3)],1,'gel'),
 ('sea',[(6,1),(6,2),(5,2),(5,3)],4,'gel'),
 ('sky',[(0,2),(0,3),(0,4),(0,5)],2,'gel'),
 ('purple',[(7,2),(8,2),(8,3),(8,4)],2,'gel'),
 (None,[(9,3)],0,'stone'),
 ('magenta',[(1,3),(1,4),(2,4),(1,5)],0,'gel'),
 ('teal',[(0,6),(0,7),(0,8),(1,6)],1,'gel'),
 (None,[(0,9)],0,'stone'),
 ('purple',[(0,10),(1,10),(0,11),(1,11)],3,'gel'),
]
occ={}
for b in bodies:
    for c in b[1]: occ[c]=b
def egg_order(cells):
    ctr=(W-1)/2
    return sorted(cells,key=lambda p:(-p[1],abs(p[0]-ctr)))
o=[];A=o.append
A('<svg viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t2 d2"><title id="t4">Minis concept frame v4</title><desc id="d4">A larger glass culture tank in a dim lab. Gel bodies with clear outlines and cell counts, glowing cream eggs, white Minis, glowing exit portals in the tank walls.</desc>')
A('''<defs>
<linearGradient id="b4bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101d2a"/><stop offset="1" stop-color="#0a121b"/></linearGradient>
<linearGradient id="b4sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22355a"/><stop offset=".6" stop-color="#3a5072"/><stop offset="1" stop-color="#5e5f80"/></linearGradient>
<radialGradient id="b4vig" cx=".5" cy=".45" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
<linearGradient id="b4cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6ebff" stop-opacity=".16"/><stop offset="1" stop-color="#d6ebff" stop-opacity="0"/></linearGradient>
<radialGradient id="b4pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".22"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient>
<linearGradient id="b4back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2530"/><stop offset=".7" stop-color="#0d1f28"/><stop offset="1" stop-color="#1a2a2a"/></linearGradient>
<linearGradient id="b4steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a3239"/><stop offset=".45" stop-color="#5d6973"/><stop offset="1" stop-color="#2a3239"/></linearGradient>
<linearGradient id="b4steelh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7680"/><stop offset=".5" stop-color="#3b454e"/><stop offset="1" stop-color="#232a30"/></linearGradient>
<radialGradient id="b4stone" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#9a958e"/><stop offset="1" stop-color="#55524e"/></radialGradient>
<linearGradient id="b4debris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7e8c93"/><stop offset="1" stop-color="#55616a"/></linearGradient>
<radialGradient id="b4egg" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffdf2"/><stop offset=".55" stop-color="#ffefc2"/><stop offset="1" stop-color="#f2c472"/></radialGradient>
<radialGradient id="b4eggglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".9"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient>
<radialGradient id="b4mini" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#eef6f2"/><stop offset="1" stop-color="#b9ccc6"/></radialGradient>
<radialGradient id="b4miniold" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#d9d6d0"/><stop offset="1" stop-color="#8f8a84"/></radialGradient>
<radialGradient id="b4minip" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff0e6"/><stop offset=".6" stop-color="#ff9a73"/><stop offset="1" stop-color="#ff5a3d"/></radialGradient>
<linearGradient id="b4glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
<linearGradient id="b4tube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dff6ff" stop-opacity=".28"/><stop offset=".25" stop-color="#dff6ff" stop-opacity=".06"/><stop offset=".8" stop-color="#dff6ff" stop-opacity=".04"/><stop offset="1" stop-color="#dff6ff" stop-opacity=".22"/></linearGradient>
<linearGradient id="b4tubeh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff6ff" stop-opacity=".28"/><stop offset=".3" stop-color="#dff6ff" stop-opacity=".05"/><stop offset="1" stop-color="#dff6ff" stop-opacity=".2"/></linearGradient>
<filter id="b4blur4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="b4blur8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="b4blur20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>
<filter id="b4grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .08 0"/></filter>
''')
for k,v in COL.items():
    A(f'<linearGradient id="b4g_{k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{v}" stop-opacity=".66"/><stop offset="1" stop-color="{v}" stop-opacity=".38"/></linearGradient>')
A('</defs>')
# ---------- room: quieter ----------
A('<rect width="1600" height="900" fill="url(#b4bg)"/>')
for y in range(0,806,52): A(f'<line x1="0" y1="{y}" x2="1600" y2="{y}" stroke="#15253a" stroke-opacity=".6"/>')
# window: v1 size for the mood, but darker sky than v1 so the tank still wins
A('<path d="M140 640 V210 Q140 96 315 96 Q490 96 490 210 V640 Z" fill="url(#b4sky)"/>')
A('<ellipse cx="400" cy="180" rx="110" ry="70" fill="#d6e0ff" opacity=".22" filter="url(#b4blur20)"/>')
A('<path d="M392 120 l-14 40 l12 4 l-18 48" fill="none" stroke="#eaf0ff" stroke-width="2" opacity=".35"/>')
for i in range(80):
    x=random.uniform(148,484); y=random.uniform(110,630); l=random.uniform(12,26)
    A(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x-3:.0f}" y2="{y+l:.0f}" stroke="#c8dcff" stroke-opacity=".24" stroke-width="1.2"/>')
A('<path d="M140 640 V210 Q140 96 315 96 Q490 96 490 210 V640 Z M315 96 V640 M140 360 H490" fill="none" stroke="#081018" stroke-width="10"/>')
A('<rect x="124" y="636" width="382" height="16" rx="3" fill="#081018"/>')
# cool window light falling on the floor
A('<path d="M150 856 L480 856 L540 900 L130 900 Z" fill="#9fb8e8" opacity=".06"/>')
for x in (60,82): A(f'<rect x="{x}" y="0" width="14" height="806" fill="#0c1720"/>')
# right: two dim shelves only
for s in range(2):
    y=300+s*170
    A(f'<rect x="1290" y="{y}" width="260" height="9" rx="2" fill="#0b141c"/>')
    for j in range(4):
        jc=list(COL.values())[(s*2+j)%7]; h=50+((s+j)%3)*14; x=1306+j*60
        A(f'<rect x="{x}" y="{y-h}" width="38" height="{h}" rx="9" fill="#0d1820" stroke="#1d2f3e" stroke-width="2"/><rect x="{x+5}" y="{y-h*0.55}" width="28" height="{h*0.55-4}" rx="6" fill="{jc}" opacity=".12"/>')
# floor + pools
A('<rect x="0" y="856" width="1600" height="44" fill="#0a1219"/><line x1="0" y1="856" x2="1600" y2="856" stroke="#1d2e3b" stroke-width="2"/>')
A('<ellipse cx="800" cy="880" rx="330" ry="30" fill="url(#b4pool)"/>')
# lamp
A('<path d="M770 0 L830 0 L1010 856 L590 856 Z" fill="url(#b4cone)"/>')
A('<rect x="796" y="0" width="8" height="18" fill="#081018"/><path d="M772 18 H828 L818 34 H782 Z" fill="#26323c"/><ellipse cx="800" cy="35" rx="18" ry="4" fill="#eaf4ff"/>')
# ---------- exits: tubes behind, portals in the walls ----------
EY=ty(13)+S/2
def tube(side):
    xw=X0 if side<0 else X0+W*S
    h0=xw-70 if side<0 else xw
    A(f'<rect x="{h0}" y="{EY-19}" width="70" height="38" fill="url(#b4tubeh)" stroke="#dff6ff" stroke-opacity=".55" stroke-width="2"/>')
    xv=xw-104 if side<0 else xw+66
    A(f'<rect x="{xv}" y="0" width="38" height="{EY+19:.0f}" rx="0" fill="url(#b4tube)" stroke="#dff6ff" stroke-opacity=".5" stroke-width="2"/>')
    A(f'<path d="M{xv+38 if side<0 else xv} {EY-19:.0f} q{-0 if side<0 else 0} 0 0 0" />')
    if side<0: A(f'<rect x="{xv+8}" y="0" width="22" height="{EY:.0f}" fill="#cfefff" opacity=".12" filter="url(#b4blur4)"/>')
    for yy in range(40,int(EY)-20,70): A(f'<rect x="{xv-4}" y="{yy}" width="46" height="7" rx="2" fill="#26323c"/>')
    return xv
xl=tube(-1); xr=tube(1)
# ---------- tank ----------
A(f'<rect x="{X0}" y="{ty(H-1)}" width="{W*S}" height="{H*S}" fill="url(#b4back)"/>')
# caustic-ish blobs on back
for i in range(9):
    A(f'<ellipse cx="{random.uniform(X0+20,X0+W*S-20):.0f}" cy="{random.uniform(ty(H-1)+30,ty(8)):.0f}" rx="{random.uniform(18,40):.0f}" ry="{random.uniform(6,12):.0f}" fill="#6fd6d0" opacity=".05"/>')
# egg light pooling on the back wall
A(f'<ellipse cx="{X0+120}" cy="{YB-60}" rx="210" ry="80" fill="#ffe2a6" opacity=".09" filter="url(#b4blur20)"/>')
A(f'<ellipse cx="{X0+250}" cy="{YB-70}" rx="120" ry="70" fill="#ffe2a6" opacity=".08" filter="url(#b4blur20)"/>')
# ---------- bodies ----------
def cells_rects(cells,inset=1,rx=8):
    return ''.join(f'<rect x="{cx(c)+inset}" y="{ty(r)+inset}" width="{S-2*inset}" height="{S-2*inset}" rx="{rx}"/>' for c,r in cells)
def contour(cells,col,width,op):
    segs=[]
    for c,r in cells:
        x,y=cx(c),ty(r)
        if (c,r+1) not in cells: segs.append(f'M{x+2} {y+1.5} H{x+S-2}')
        if (c,r-1) not in cells: segs.append(f'M{x+2} {y+S-1.5} H{x+S-2}')
        if (c-1,r) not in cells: segs.append(f'M{x+1.5} {y+2} V{y+S-2}')
        if (c+1,r) not in cells: segs.append(f'M{x+S-1.5} {y+2} V{y+S-2}')
    return f'<path d="{" ".join(segs)}" fill="none" stroke="{col}" stroke-opacity="{op}" stroke-width="{width}" stroke-linecap="round"/>'
def fused(cells,fill):
    # union fill without visible seams
    out=[f'<g fill="{fill}">']
    for c,r in cells:
        x,y=cx(c),ty(r)
        l=0 if (c-1,r) in cells else 2; rr=0 if (c+1,r) in cells else 2
        t=0 if (c,r+1) in cells else 2; bb=0 if (c,r-1) in cells else 2
        out.append(f'<rect x="{x+l}" y="{y+t}" width="{S-l-rr}" height="{S-t-bb}" rx="{0 if (l==0 or rr==0 or t==0 or bb==0) else 8}"/>')
    out.append('</g>');return ''.join(out)
for color,cells,eggs,kind in bodies:
    n=len(cells)
    if kind=='stone':
        for c,r in cells:
            x,y=cx(c),ty(r)
            A(f'<rect x="{x+2}" y="{y+2}" width="{S-4}" height="{S-4}" rx="14" fill="url(#b4stone)"/>')
            A(f'<path d="M{x+11} {y+9} l6 8 l-4 7 M{x+22} {y+24} l5 -6" stroke="#3e3b48" stroke-width="1.6" fill="none"/>')
            A(f'<circle cx="{x+12}" cy="{y+26}" r="2" fill="#6e6a65"/><circle cx="{x+26}" cy="{y+12}" r="1.6" fill="#6e6a65"/>')
        continue
    if kind=='debris':
        A(fused(cells,'url(#b4debris)'))
        A(f'<g opacity=".45">'+''.join(f'<path d="M{cx(c)+6} {ty(r)+10} l8 6 l5 -3 l9 8" stroke="#c3ced3" stroke-width="1.2" fill="none"/>' for c,r in cells)+'</g>')
        A(contour(cells,'#a7b4ba',1.6,.6))
        continue
    v=COL[color]; fin=eggs; pop=fin>=4 and fin>=n/2
    if pop: A(f'<g fill="#fff" opacity=".35" filter="url(#b4blur8)">{cells_rects(cells,-3,10)}</g>')
    A(fused(cells,f'url(#b4g_{color})'))
    # inner shading: darker bottom band
    for c,r in cells:
        if (c,r-1) not in cells: A(f'<rect x="{cx(c)+3}" y="{ty(r)+S-9}" width="{S-6}" height="6" rx="3" fill="#000" opacity=".1"/>')
    # top rim highlight (light from lamp)
    for c,r in cells:
        if (c,r+1) not in cells: A(f'<path d="M{cx(c)+7} {ty(r)+6} H{cx(c)+S-7}" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>')
    A(contour(cells,'#ffffff' if pop else v, 2.4 if pop else 1.8, .95 if pop else .9))
    for i,(c,r) in enumerate(egg_order(cells)):
        ex,ey=cx(c)+S/2,ty(r)+S/2+1
        if i<fin:
            A(f'<circle cx="{ex}" cy="{ey}" r="17" fill="url(#b4eggglow)"/>')
            A(f'<ellipse cx="{ex}" cy="{ey}" rx="8" ry="9.4" fill="url(#b4egg)"/>')
            A(f'<path d="M{ex-1.5} {ey-1} q2.5 3 0 6" stroke="#d6a050" stroke-width="1.3" fill="none" opacity=".75"/>')
        elif i==fin and n>=4:
            A(f'<ellipse cx="{ex}" cy="{ey}" rx="4.5" ry="5.2" fill="#ffefc2" opacity=".45"/>')
    # cell count badge on the top-left cell
    tr=max(r for c,r in cells); tc=min(c for c,r in cells if r==tr)
    bx,by=cx(tc)+3,ty(tr)+3
    A(f'<rect x="{bx}" y="{by}" width="{15 if n<10 else 20}" height="13" rx="4" fill="#07121a" fill-opacity=".7"/><text x="{bx+(7.5 if n<10 else 10)}" y="{by+10}" text-anchor="middle" font-family="Inter,sans-serif" font-size="10" font-weight="600" fill="#fff">{n}</text>')
# falling piece + landing shadow
fp=[(4,15),(5,15),(6,15),(5,14)]
A(fused(fp,'url(#b4g_sky)'))
for c,r in fp:
    if (c,r+1) not in fp: A(f'<path d="M{cx(c)+7} {ty(r)+6} H{cx(c)+S-7}" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>')
A(contour(fp,COL['sky'],1.8,.9))
A(f'<text x="{cx(4)+4}" y="{ty(15)+14}" font-family="Inter,sans-serif" font-size="10" font-weight="600" fill="#fff" opacity=".85">4</text>')
# ---------- minis ----------
def feet(c):
    h=0
    for r in range(H):
        if (c,r) in occ: h=r+1
    return YB-h*S
M=[]
def mini(x,yf,st='walk',d=1,kind='calm',sc=1.0): M.append((x,yf,st,d,kind,sc))
mini(cx(0)+18,feet(0),'walk',-1)
mini(cx(1)+18,feet(1),'sleep')
mini(cx(1)+16,feet(1)-15,'walk',-1)
mini(cx(2)+16,feet(2),'walk',-1,'old')
mini(cx(3)+18,feet(3),'walk',1)
mini(cx(4)+14,feet(4),'sleep')
mini(cx(4)+16,feet(4)-15,'walk',1)
mini(cx(6)+20,feet(6),'walk',1,'panic')
mini(cx(7)+16,feet(7),'walk',1,'panic')
mini(cx(9)+18,feet(9),'walk',-1)
mini(xl+19,170,'float',1,'calm',.95); mini(xl+19,92,'float',1,'calm',.9)
for x,yf,st,d,kind,sc in M:
    w,h=24*sc,19*sc
    if st=='sleep': h*=0.68
    y=yf-h/2-1
    glow={'calm':'#fff4d8','old':'#9a948d','panic':'#ff7a55'}[kind]
    A(f'<ellipse cx="{x}" cy="{y}" rx="{w*0.85}" ry="{h*0.85}" fill="{glow}" opacity="{.18 if kind=="old" else .4}" filter="url(#b4blur4)"/>')
    A(f'<ellipse cx="{x}" cy="{yf}" rx="{w*0.45}" ry="2.2" fill="#000" opacity=".35"/>') if st!='float' else None
    hair={'calm':'#ffffff','old':'#a7a29b','panic':'#ffc3ad'}[kind]
    for k in range(5):
        a=math.pi*(0.2+0.6*k/4)
        A(f'<line x1="{x+math.cos(a)*w*0.42:.1f}" y1="{y-math.sin(a)*h*0.42:.1f}" x2="{x+math.cos(a)*(w/2+4):.1f}" y2="{y-math.sin(a)*(h/2+5):.1f}" stroke="{hair}" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>')
    grad={'calm':'b4mini','old':'b4miniold','panic':'b4minip'}[kind]
    A(f'<ellipse cx="{x}" cy="{y}" rx="{w/2}" ry="{h/2}" fill="url(#{grad})"/>')
    if st=='sleep':
        A(f'<path d="M{x-7} {y} q2.5 2.5 5 0 M{x+2} {y} q2.5 2.5 5 0" stroke="#24302c" stroke-width="1.5" fill="none"/>')
        A(f'<text x="{x+11}" y="{y-9}" font-size="10" fill="#fff4d8" opacity=".85" font-family="Inter,sans-serif" font-weight="600">z</text>')
    else:
        ex=x+d*3
        A(f'<ellipse cx="{ex-4}" cy="{y-1}" rx="2.4" ry="3.1" fill="#101a17"/><ellipse cx="{ex+4}" cy="{y-1}" rx="2.4" ry="3.1" fill="#101a17"/><circle cx="{ex-3.4}" cy="{y-2.2}" r=".9" fill="#fff"/><circle cx="{ex+4.6}" cy="{y-2.2}" r=".9" fill="#fff"/>')
        if kind=='panic': A(f'<path d="M{ex-2.5} {y+5} q2.5 -2.5 5 0" stroke="#5a1d12" stroke-width="1.3" fill="none"/><path d="M{x-d*14} {y-2} h-6 M{x-d*14} {y+3} h-8" stroke="#ffb49a" stroke-width="1.4" stroke-linecap="round" transform="scale(1 1)"/>')
        if st=='float': A(f'<path d="M{x-8} {y+13} l2 6 M{x} {y+14} v7 M{x+8} {y+13} l-2 6" stroke="#dff6ff" stroke-opacity=".5" stroke-width="1.3"/>')
# ---------- glass + frame ----------
A(f'<rect x="{X0}" y="{ty(H-1)}" width="{W*S}" height="{H*S}" fill="url(#b4glass)"/>')
A(f'<path d="M{X0+46} {ty(H-1)+14} L{X0+74} {ty(H-1)+14} L{X0+14} {ty(H-1)+330} L{X0+8} {ty(H-1)+270} Z" fill="#fff" opacity=".045"/>')
FW=16
for xx in (X0-FW, X0+W*S): A(f'<rect x="{xx}" y="{ty(H-1)-6}" width="{FW}" height="{H*S+12}" fill="url(#b4steel)"/>')
A(f'<rect x="{X0-34}" y="{ty(H-1)-36}" width="{W*S+68}" height="32" rx="5" fill="url(#b4steelh)"/>')
for x in (X0+70,): A(f'<rect x="{x}" y="0" width="18" height="{ty(H-1)-36}" fill="url(#b4steel)"/>')
# pedestal: amber screen, two gauges, plate, switches and knob
PX0,PX1=X0-44,X0+W*S+44; PH=104
A(f'<rect x="{PX0}" y="{YB}" width="{PX1-PX0}" height="{PH}" rx="8" fill="url(#b4steelh)"/><rect x="{PX0}" y="{YB}" width="{PX1-PX0}" height="3" fill="#8794a0" opacity=".6"/>')
for xx in (PX0+10,PX1-10):
    for yy in (YB+10,YB+PH-10): A(f'<circle cx="{xx}" cy="{yy}" r="2.4" fill="#8794a0"/>')
# amber screen
SX,SY,SW,SH=X0+95,YB+12,170,50
A(f'<rect x="{SX-6}" y="{SY-6}" width="{SW+12}" height="{SH+12}" rx="8" fill="#1b2025"/>')
A(f'<rect x="{SX}" y="{SY}" width="{SW}" height="{SH}" rx="5" fill="#140b02"/>')
A(f'<rect x="{SX}" y="{SY}" width="{SW}" height="{SH}" rx="5" fill="#ffb347" opacity=".05"/>')
for k in range(0,SH,4): A(f'<line x1="{SX}" y1="{SY+k}" x2="{SX+SW}" y2="{SY+k}" stroke="#000" stroke-opacity=".35"/>')
A(f'<text x="{SX+12}" y="{SY+20}" font-family="monospace" font-size="11" fill="#ffb347" opacity=".75">MINIS COLLECTED</text>')
A(f'<text x="{SX+12}" y="{SY+43}" font-family="monospace" font-size="22" font-weight="bold" fill="#ffc46a">0142</text>')
A(f'<rect x="{SX+82}" y="{SY+27}" width="10" height="17" fill="#ffc46a" opacity=".8"/>')
A(f'<rect x="{SX-10}" y="{SY-10}" width="{SW+20}" height="{SH+20}" rx="10" fill="#ffb347" opacity=".08" filter="url(#b4blur8)"/>')
def gauge(cx_,cy_,label,frac,ticks_red=0.75,sub=''):
    r=24
    A(f'<circle cx="{cx_}" cy="{cy_}" r="{r+5}" fill="#1b2025"/><circle cx="{cx_}" cy="{cy_}" r="{r}" fill="#e9e3d2"/>')
    a0,a1=math.radians(140),math.radians(400)
    for t in range(11):
        a=a0+(a1-a0)*t/10; col='#c0392b' if t/10>=ticks_red else '#3a3a3a'
        A(f'<line x1="{cx_+math.cos(a)*(r-3):.1f}" y1="{cy_+math.sin(a)*(r-3):.1f}" x2="{cx_+math.cos(a)*(r-8):.1f}" y2="{cy_+math.sin(a)*(r-8):.1f}" stroke="{col}" stroke-width="1.6"/>')
    ar=a0+(ticks_red)*(a1-a0)
    A(f'<path d="M{cx_+math.cos(ar)*(r-5):.1f} {cy_+math.sin(ar)*(r-5):.1f} A{r-5} {r-5} 0 0 1 {cx_+math.cos(a1)*(r-5):.1f} {cy_+math.sin(a1)*(r-5):.1f}" stroke="#c0392b" stroke-width="3" fill="none" opacity=".7"/>')
    a=a0+(a1-a0)*frac
    A(f'<line x1="{cx_}" y1="{cy_}" x2="{cx_+math.cos(a)*(r-6):.1f}" y2="{cy_+math.sin(a)*(r-6):.1f}" stroke="#1b2025" stroke-width="2.4" stroke-linecap="round"/><circle cx="{cx_}" cy="{cy_}" r="3.2" fill="#1b2025"/>')
    if sub: A(f'<text x="{cx_}" y="{cy_+15}" text-anchor="middle" font-family="monospace" font-size="9" font-weight="bold" fill="#3a3a3a">{sub}</text>')
    A(f'<text x="{cx_}" y="{cy_+r+17}" text-anchor="middle" font-family="monospace" font-size="9" fill="#c9d0d6">{label}</text>')
gauge(X0+40,YB+40,'SPEED',0.58)
gauge(X0+W*S-40,YB+40,'COMBO',0.45,1.1,'x3')
# plate, calm switch, volume knob
A(f'<rect x="{X0+125}" y="{YB+74}" width="110" height="20" rx="3" fill="#b9c0c6"/><text x="{X0+180}" y="{YB+88}" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="600" font-size="12" fill="#1b2025">CULTURE 07</text>')
A(f'<rect x="{X0+86}" y="{YB+72}" width="12" height="24" rx="3" fill="#1b2025"/><rect x="{X0+88}" y="{YB+74}" width="8" height="10" rx="2" fill="#e9e3d2"/><text x="{X0+92}" y="{YB+103}" text-anchor="middle" font-family="monospace" font-size="7" fill="#c9d0d6">CALM</text>')
A(f'<circle cx="{X0+275}" cy="{YB+84}" r="10" fill="#2a3239" stroke="#8794a0" stroke-width="2"/><line x1="{X0+275}" y1="{YB+84}" x2="{X0+281}" y2="{YB+77}" stroke="#e9e3d2" stroke-width="2.2" stroke-linecap="round"/><text x="{X0+275}" y="{YB+103}" text-anchor="middle" font-family="monospace" font-size="7" fill="#c9d0d6">VOL</text>')
# exits built into the tank: a steel hatch in the wall, lit from inside the tube when open.
# closing = shutter half down, red bulb on the hatch, a column of small bulbs on the post switching off.
def portal(side,open_):
    x=X0-FW/2 if side<0 else X0+W*S+FW/2
    inward=1 if side<0 else -1
    if open_:
        # light spilling into the tank and the air current pulling in
        A(f'<ellipse cx="{x+inward*60}" cy="{EY}" rx="80" ry="34" fill="#cfefff" opacity=".16" filter="url(#b4blur20)"/>')
        for k in range(14):
            px=x+inward*random.uniform(14,95); py=EY+random.uniform(-26,26)*(abs(px-x)/95+0.2)
            A(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{random.uniform(1,2.2):.1f}" fill="#e6fbff" opacity="{random.uniform(.25,.6):.2f}"/>')
    A(f'<rect x="{x-21}" y="{EY-36}" width="42" height="72" rx="10" fill="url(#b4steelh)" stroke="#1c232a" stroke-width="2"/>')
    for yy in (EY-30,EY+30):
        for xx in (x-15,x+15): A(f'<circle cx="{xx}" cy="{yy}" r="2" fill="#8794a0"/>')
    if open_:
        A(f'<rect x="{x-13}" y="{EY-22}" width="26" height="44" rx="12" fill="#dff8ff"/>')
        A(f'<rect x="{x-13}" y="{EY-22}" width="26" height="44" rx="12" fill="#bff6ff" filter="url(#b4blur4)"/>')
        A(f'<rect x="{x-9}" y="{EY-18}" width="18" height="36" rx="9" fill="#ffffff" opacity=".9"/>')
    else:
        A(f'<rect x="{x-13}" y="{EY-22}" width="26" height="44" rx="12" fill="#081217"/>')
        A(f'<rect x="{x-13}" y="{EY-22}" width="26" height="27" rx="6" fill="url(#b4steelh)" stroke="#1c232a" stroke-width="1.5"/>')
        for k in range(3): A(f'<line x1="{x-10}" y1="{EY-16+k*7}" x2="{x+10}" y2="{EY-16+k*7}" stroke="#ffcf3d" stroke-opacity=".55" stroke-width="2" stroke-dasharray="4 3"/>')
        A(f'<circle cx="{x}" cy="{EY-44}" r="9" fill="#ff5a3d" opacity=".6" filter="url(#b4blur4)"/><circle cx="{x}" cy="{EY-44}" r="5" fill="#ff7a5c"/><rect x="{x-6}" y="{EY-40}" width="12" height="4" fill="#2a3239"/>')
    # countdown bulbs on the frame post
    for i in range(5):
        by=EY+54+i*14
        lit=open_ or i<2
        col='#bff6ff' if open_ else ('#ff7a5c' if lit else '#2b2420')
        A(f'<circle cx="{x}" cy="{by}" r="4" fill="{col}" opacity="{.9 if lit else 1}"/>')
        if lit: A(f'<circle cx="{x}" cy="{by}" r="7" fill="{col}" opacity=".25" filter="url(#b4blur4)"/>')
portal(-1,True); portal(1,False)
# ---------- in-world readouts ----------
# jar rack on the left of the pedestal: collected Minis, 10 per jar
RX,RY=PX0-222,YB+70
A(f'<rect x="{RX}" y="{RY}" width="212" height="10" rx="2" fill="#26323c"/><rect x="{RX+202}" y="{RY-60}" width="10" height="70" fill="#26323c"/>')
fills=[1,1,1,0.4]
for k,f in enumerate(fills):
    jx=RX+10+k*48; jw,jh=40,66; jy=RY-jh
    A(f'<rect x="{jx}" y="{jy}" width="{jw}" height="{jh}" rx="12" fill="#dff6ff" fill-opacity=".06" stroke="#dff6ff" stroke-opacity=".5" stroke-width="1.8"/>')
    if f>=1: A(f'<rect x="{jx-2}" y="{jy-8}" width="{jw+4}" height="10" rx="3" fill="#5d6973"/>')
    n=10 if f>=1 else 4
    for m in range(n):
        col=m%2; row=m//2
        mx=jx+12+col*16+(row%2)*2; my=jy+jh-9-row*10
        A(f'<ellipse cx="{mx}" cy="{my}" rx="7" ry="5.6" fill="#fff4d8"/>')
        A(f'<circle cx="{mx-2.2}" cy="{my-.6}" r="1.1" fill="#101a17"/><circle cx="{mx+2.2}" cy="{my-.6}" r="1.1" fill="#101a17"/>')
    A(f'<path d="M{jx+6} {jy+10} V{jy+jh-12}" stroke="#fff" stroke-opacity=".2" stroke-width="3" stroke-linecap="round"/>')
A(f'<ellipse cx="{RX+100}" cy="{RY-30}" rx="110" ry="40" fill="#fff4d8" opacity=".07" filter="url(#b4blur20)"/>')
# collection crate at the left end of the rack: full jars slide left and drop in
CX0,CY0,CW,CHH=RX-118,YB+40,96,68
A(f'<rect x="{CX0}" y="{CY0}" width="{CW}" height="{CHH}" rx="4" fill="#2a2f35" stroke="#1b2025" stroke-width="2"/>')
for k in range(1,3): A(f'<line x1="{CX0}" y1="{CY0+k*CHH/3:.0f}" x2="{CX0+CW}" y2="{CY0+k*CHH/3:.0f}" stroke="#1b2025" stroke-width="2"/>')
A(f'<rect x="{CX0+14}" y="{CY0+26}" width="{CW-28}" height="16" fill="#e9e3d2" opacity=".85"/><text x="{CX0+CW/2}" y="{CY0+37}" text-anchor="middle" font-family="monospace" font-size="8" fill="#1b2025">COLLECTED</text>')
for k in range(3):
    A(f'<rect x="{CX0+10+k*28}" y="{CY0-10}" width="22" height="14" rx="5" fill="#dff6ff" fill-opacity=".07" stroke="#dff6ff" stroke-opacity=".4" stroke-width="1.4"/><rect x="{CX0+9+k*28}" y="{CY0-14}" width="24" height="6" rx="2" fill="#5d6973"/>')
# a full jar tipping off the end of the rack
A(f'<g transform="translate(-52 -14) rotate(-38 {RX-4} {RY-30})"><rect x="{RX-24}" y="{RY-62}" width="40" height="62" rx="12" fill="#dff6ff" fill-opacity=".06" stroke="#dff6ff" stroke-opacity=".5" stroke-width="1.8"/><rect x="{RX-26}" y="{RY-70}" width="44" height="10" rx="3" fill="#5d6973"/>'+''.join(f'<ellipse cx="{RX-12+(m%2)*16}" cy="{RY-9-(m//2)*10}" rx="7" ry="5.6" fill="#fff4d8"/>' for m in range(10))+'</g>')
A(f'<path d="M{RX-96} {RY-104} q-10 10 -14 24 M{RX-84} {RY-110} q-8 12 -10 26" stroke="#8aa3ad" stroke-width="1.5" fill="none" opacity=".7"/>')
# next-piece vial on the right, piped up to a dispenser on the lid
VX,VY=X0+W*S+150,300
A(f'<path d="M{VX+24} {VY} V30 H{X0+W*S-40} V{ty(H-1)-50}" fill="none" stroke="#dff6ff" stroke-opacity=".45" stroke-width="14" stroke-linejoin="round"/>')
A(f'<path d="M{VX+24} {VY} V30 H{X0+W*S-40} V{ty(H-1)-50}" fill="none" stroke="#0f1c28" stroke-opacity=".7" stroke-width="9" stroke-linejoin="round"/>')
for yy in (90,170,250): A(f'<rect x="{VX+14}" y="{yy}" width="20" height="6" rx="2" fill="#26323c"/>')
A(f'<rect x="{VX-8}" y="{VY+40}" width="18" height="8" fill="#3b454e"/><rect x="{X0+W*S+16}" y="{VY+40}" width="{VX-X0-W*S-24}" height="8" fill="#3b454e"/>')
A(f'<rect x="{VX}" y="{VY}" width="48" height="96" rx="22" fill="#dff6ff" fill-opacity=".07" stroke="#dff6ff" stroke-opacity=".55" stroke-width="2"/>')
A(f'<rect x="{VX+4}" y="{VY-8}" width="40" height="12" rx="3" fill="#5d6973"/>')
A(f'<path d="M{VX+10} {VY+12} V{VY+84}" stroke="#fff" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>')
for c,r in [(0,0),(1,0),(2,0),(2,1)]:
    A(f'<rect x="{VX+6+c*12}" y="{VY+62-r*12}" width="11" height="11" rx="3" fill="{COL["indigo"]}" fill-opacity=".6" stroke="{COL["indigo"]}" stroke-width="1.2"/>')
A(f'<rect x="{VX+8}" y="{VY+100}" width="32" height="9" fill="#e9e3d2" opacity=".85"/><text x="{VX+24}" y="{VY+107}" text-anchor="middle" font-family="monospace" font-size="6.5" fill="#1b2025">NEXT</text>')
# dispenser on the lid
DX=X0+W*S-66
A(f'<rect x="{DX}" y="{ty(H-1)-60}" width="52" height="26" rx="5" fill="url(#b4steelh)" stroke="#1c232a" stroke-width="1.5"/><rect x="{DX+8}" y="{ty(H-1)-54}" width="36" height="14" rx="3" fill="#0f2229" stroke="#dff6ff" stroke-opacity=".4"/>')
# scientist's monitor hanging above the tank
MX,MY,MW,MH=X0+W*S-210,6,190,46
for xx in (MX+30,MX+MW-30): A(f'<line x1="{xx}" y1="0" x2="{xx}" y2="{MY}" stroke="#3b454e" stroke-width="3"/>')
A(f'<rect x="{MX}" y="{MY}" width="{MW}" height="{MH}" rx="6" fill="#2a3239" stroke="#1b2025" stroke-width="2"/><rect x="{MX+6}" y="{MY+6}" width="{MW-12}" height="{MH-12}" rx="3" fill="#140b02"/>')
for k in range(0,MH-12,4): A(f'<line x1="{MX+6}" y1="{MY+6+k}" x2="{MX+MW-6}" y2="{MY+6+k}" stroke="#000" stroke-opacity=".35"/>')
A(f'<text x="{MX+14}" y="{MY+21}" font-family="monospace" font-size="9" fill="#ffb347" opacity=".7">LOG 07:14</text>')
A(f'<text x="{MX+14}" y="{MY+33}" font-family="monospace" font-size="9" fill="#ffc46a">#112 is now a rock. Noted.</text>')
A(f'<rect x="{MX-6}" y="{MY-4}" width="{MW+12}" height="{MH+8}" rx="10" fill="#ffb347" opacity=".06" filter="url(#b4blur8)"/>')
A('<rect width="1600" height="900" fill="url(#b4vig)"/><rect width="1600" height="900" filter="url(#b4grain)"/>')
A('</svg>')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'v4.svg'),'w',encoding='utf-8').write('\n'.join(o))
print('ok')
