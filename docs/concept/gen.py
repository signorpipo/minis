# Generates concept.html: a vector concept frame for Minis. Run: python gen.py
import math, random, os
random.seed(7)
S=33; X0=635; YB=700; W=10; H=18
def cx(c): return X0+c*S
def ty(r): return YB-(r+1)*S
COL={'teal':'#4fe3c1','amber':'#ffb347','pink':'#ff6fb5','violet':'#a98bff','lime':'#b6f05a','sky':'#5cc8ff','coral':'#ff7a6b'}
bodies=[
 ('teal',[(0,0),(1,0),(2,0),(3,0),(0,1),(1,1),(2,1),(3,1)],3,'gel'),
 ('amber',[(4,0),(5,0),(4,1),(5,1)],4,'gel'),
 (None,[(6,0)],0,'stone'),(None,[(7,0)],0,'stone'),
 ('pink',[(8,0),(9,0),(9,1),(9,2)],2,'gel'),
 (None,[(7,1),(8,1)],0,'debris'),
 ('violet',[(1,2),(2,2),(3,2),(2,3)],1,'gel'),
 ('lime',[(6,1),(6,2),(5,2),(5,3)],4,'gel'),
 ('sky',[(0,2),(0,3),(0,4),(0,5)],2,'gel'),
 ('coral',[(7,2),(8,2),(8,3),(8,4)],2,'gel'),
 (None,[(9,3)],0,'stone'),
 ('pink',[(1,3),(1,4),(2,4),(1,5)],0,'gel'),
 ('teal',[(0,6),(0,7),(0,8),(1,6)],1,'gel'),
 (None,[(0,9)],0,'stone'),
 ('violet',[(0,10),(1,10),(0,11),(1,11)],3,'gel'),
]
occ={}
for b in bodies:
    for c in b[1]: occ[c]=b
def egg_order(cells):
    ctr=(W-1)/2
    return sorted(cells,key=lambda p:(-p[1],abs(p[0]-ctr)))
o=[]
A=o.append
A('<svg viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t d"><title id="t">Minis concept frame</title><desc id="d">A glass culture tank in a dusky lab, colored gel blocks with glowing eggs, tiny creatures climbing toward collection tubes.</desc>')
A('''<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#132433"/><stop offset=".6" stop-color="#0f1c28"/><stop offset="1" stop-color="#0a131c"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3f63"/><stop offset=".55" stop-color="#3f5a7a"/><stop offset="1" stop-color="#7a6f8f"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".48" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6ff" stop-opacity=".22"/><stop offset="1" stop-color="#cfe6ff" stop-opacity="0"/></linearGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7fe8d0" stop-opacity=".35"/><stop offset="1" stop-color="#7fe8d0" stop-opacity="0"/></radialGradient>
<linearGradient id="tankback" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16303a"/><stop offset="1" stop-color="#0f2229"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6670"/><stop offset=".5" stop-color="#3a444d"/><stop offset="1" stop-color="#262d33"/></linearGradient>
<linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d8a85"/><stop offset="1" stop-color="#5e5b57"/></linearGradient>
<radialGradient id="egg" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe9"/><stop offset=".5" stop-color="#ffe7a8"/><stop offset="1" stop-color="#f5b85a"/></radialGradient>
<radialGradient id="eggglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd98a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="mini" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#f4fff9"/><stop offset=".6" stop-color="#a8f5d6"/><stop offset="1" stop-color="#5ccfae"/></radialGradient>
<radialGradient id="minip" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff1e8"/><stop offset=".6" stop-color="#ffab8a"/><stop offset="1" stop-color="#ff6f5a"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity=".02"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient>
<filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur14" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .07 0"/></filter>
''')
for k,v in COL.items():
    A(f'<linearGradient id="g_{k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{v}" stop-opacity=".62"/><stop offset="1" stop-color="{v}" stop-opacity=".34"/></linearGradient>')
A('</defs>')
# room
A('<rect width="1600" height="900" fill="url(#bg)"/>')
# back wall tiles
for y in range(0,700,46): A(f'<line x1="0" y1="{y}" x2="1600" y2="{y}" stroke="#1b2e3d" stroke-width="1"/>')
for x in range(0,1600,46): A(f'<line x1="{x}" y1="0" x2="{x}" y2="700" stroke="#182937" stroke-width="1"/>')
# window
A('<path d="M150 600 V200 Q150 90 325 90 Q500 90 500 200 V600 Z" fill="url(#sky)"/>')
A('<ellipse cx="420" cy="170" rx="90" ry="60" fill="#c9d6ff" opacity=".18" filter="url(#blur14)"/>')
for i in range(70):
    x=random.uniform(160,495); y=random.uniform(110,590); l=random.uniform(10,26)
    A(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x-3:.0f}" y2="{y+l:.0f}" stroke="#c8dcff" stroke-opacity=".22" stroke-width="1.2"/>')
A('<path d="M150 600 V200 Q150 90 325 90 Q500 90 500 200 V600 Z M325 90 V600 M150 330 H500" fill="none" stroke="#0b141c" stroke-width="10"/>')
A('<rect x="135" y="596" width="380" height="16" rx="3" fill="#0b141c"/>')
# shelves right
for s in range(3):
    y=230+s*140
    A(f'<rect x="1150" y="{y}" width="330" height="10" rx="2" fill="#0c151d"/>')
    for j in range(5):
        jc=['#4fe3c1','#a98bff','#5cc8ff','#ffb347','#ff6fb5'][(s+j)%5]
        h=46+((s*3+j)%3)*16; x=1168+j*62
        A(f'<rect x="{x}" y="{y-h}" width="38" height="{h}" rx="9" fill="#0e1922" stroke="#24384a" stroke-width="2"/>')
        A(f'<rect x="{x+5}" y="{y-h*0.6}" width="28" height="{h*0.6-4}" rx="6" fill="{jc}" opacity=".22"/>')
        A(f'<rect x="{x+2}" y="{y-h-8}" width="34" height="9" rx="2" fill="#1a2733"/>')
# pipes left wall
for i,x in enumerate((60,82)): A(f'<rect x="{x}" y="0" width="14" height="700" fill="#0d1820"/>')
# desk + monitor right
A('<rect x="1120" y="640" width="420" height="16" rx="3" fill="#0c151d"/><rect x="1140" y="656" width="14" height="110" fill="#0c151d"/><rect x="1500" y="656" width="14" height="110" fill="#0c151d"/>')
A('<rect x="1250" y="540" width="170" height="100" rx="8" fill="#0a1218" stroke="#24384a" stroke-width="3"/><path d="M1262 600 q12 -26 24 0 t24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="#7dffb2" stroke-width="2.5" opacity=".7"/><rect x="1325" y="640" width="20" height="8" fill="#24384a"/>')
A('<rect x="1300" y="545" width="170" height="100" rx="8" fill="#7dffb2" opacity=".05" filter="url(#blur14)"/>')
# floor
A('<rect x="0" y="760" width="1600" height="140" fill="#0b141c"/><line x1="0" y1="760" x2="1600" y2="760" stroke="#1f3240" stroke-width="2"/>')
A('<ellipse cx="800" cy="830" rx="340" ry="55" fill="url(#pool)"/>')
# lamp + light cone
A('<path d="M760 0 L840 0 L1010 760 L590 760 Z" fill="url(#cone)"/>')
A('<rect x="796" y="0" width="8" height="34" fill="#0b141c"/><path d="M760 34 H840 L826 58 H774 Z" fill="#26323c"/><ellipse cx="800" cy="60" rx="24" ry="5" fill="#eaf4ff" opacity=".9"/>')
# tubes (behind tank frame)
def tube(side,open_):
    xw=X0 if side<0 else X0+W*S
    y=ty(13)+S/2
    ring='#7dffb2' if open_ else '#ffb347'
    xo=xw-60 if side<0 else xw
    # horizontal tube
    A(f'<rect x="{xo}" y="{y-20}" width="60" height="40" fill="#cfefff" fill-opacity=".16" stroke="#dff6ff" stroke-opacity=".7" stroke-width="2"/>')
    # vertical tube going up
    xv=xw-80 if side<0 else xw+40
    A(f'<rect x="{xv}" y="0" width="40" height="{y+20:.0f}" fill="#cfefff" fill-opacity=".12" stroke="#dff6ff" stroke-opacity=".6" stroke-width="2"/>')
    A(f'<path d="M{xv+6} 10 V{y:.0f}" stroke="#fff" stroke-opacity=".18" stroke-width="3"/>')
    # ring at wall
    rx=xw-6 if side<0 else xw-2
    A(f'<rect x="{rx}" y="{y-24}" width="8" height="48" rx="3" fill="{ring}" filter="url(#blur6)"/>')
    A(f'<rect x="{rx}" y="{y-24}" width="8" height="48" rx="3" fill="{ring}"/>')
    if not open_:
        # countdown pips above the door
        for i in range(5):
            on=i<2
            A(f'<rect x="{xw-36+i*15}" y="{y-44}" width="11" height="6" rx="2" fill="{ring if on else "#3a3326"}"/>')
    else:
        # a mini being sucked up the tube
        mini(xv+20, 160, 1.0, sucked=True)
        mini(xv+20, 80, 0.9, sucked=True)
    return y
# minis defined later -> collect calls
minis=[]
def mini(x,yfeet,scale=1.0,state='walk',dirn=1,sucked=False,panic=False):
    minis.append((x,yfeet,scale,state,dirn,sucked,panic))
y_exit=tube(-1,True); tube(1,False)
# tank back
A(f'<rect x="{X0-6}" y="{ty(H-1)-6}" width="{W*S+12}" height="{H*S+12}" fill="url(#tankback)"/>')
for c in range(1,W): A(f'<line x1="{cx(c)}" y1="{ty(H-1)}" x2="{cx(c)}" y2="{YB}" stroke="#1f3d47" stroke-width="1"/>')
for r in range(1,H): A(f'<line x1="{X0}" y1="{ty(r-1)}" x2="{X0+W*S}" y2="{ty(r-1)}" stroke="#1f3d47" stroke-width="1"/>')
A(f'<ellipse cx="{X0+150}" cy="{YB-80}" rx="200" ry="90" fill="#ffd98a" opacity=".10" filter="url(#blur14)"/>')
# bodies
def body_path(cells):
    return ''.join(f'<rect x="{cx(c)+1}" y="{ty(r)+1}" width="{S-2}" height="{S-2}" rx="7"/>' for c,r in cells)
for color,cells,eggs,kind in bodies:
    n=len(cells)
    if kind=='stone':
        for c,r in cells:
            A(f'<rect x="{cx(c)+2}" y="{ty(r)+2}" width="{S-4}" height="{S-4}" rx="11" fill="url(#stone)" stroke="#45423e" stroke-width="1.5"/>')
            A(f'<path d="M{cx(c)+9} {ty(r)+8} l5 7 l-3 6 M{cx(c)+19} {ty(r)+20} l4 -5" stroke="#4a4743" stroke-width="1.5" fill="none"/>')
            A(f'<path d="M{cx(c)+7} {ty(r)+6} q8 -3 16 0" stroke="#b0aca6" stroke-width="2" fill="none" opacity=".6"/>')
        continue
    if kind=='debris':
        A(f'<g fill="#6f7c78" fill-opacity=".55" stroke="#93a29d" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 3">{body_path(cells)}</g>')
        for c,r in cells: A(f'<circle cx="{cx(c)+10}" cy="{ty(r)+18}" r="3" fill="#a9b5b1" opacity=".35"/><circle cx="{cx(c)+20}" cy="{ty(r)+11}" r="2" fill="#a9b5b1" opacity=".35"/>')
        continue
    v=COL[color]
    fin=eggs; poppable=fin>=4 and fin>=n/2
    if poppable:
        A(f'<g fill="{v}" opacity=".55" filter="url(#blur6)">{body_path(cells)}</g>')
    # fused body: base fill + connectors between same-body neighbors
    A(f'<g fill="url(#g_{color})">{body_path(cells)}</g>')
    for c,r in cells:
        if (c+1,r) in cells: A(f'<rect x="{cx(c)+S-8}" y="{ty(r)+3}" width="16" height="{S-6}" fill="{v}" fill-opacity=".45"/>')
        if (c,r+1) in cells: A(f'<rect x="{cx(c)+3}" y="{ty(r)-8}" width="{S-6}" height="16" fill="{v}" fill-opacity=".45"/>')
    # rim highlight on exposed top edges
    for c,r in cells:
        if (c,r+1) not in cells: A(f'<path d="M{cx(c)+6} {ty(r)+5} H{cx(c)+S-6}" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>')
        if (c-1,r) not in cells: A(f'<path d="M{cx(c)+4} {ty(r)+8} V{ty(r)+S-8}" stroke="#fff" stroke-opacity=".22" stroke-width="1.6" stroke-linecap="round"/>')
    # outline
    A(f'<g fill="none" stroke="{v}" stroke-opacity=".9" stroke-width="1.4">{body_path(cells)}</g>')
    # eggs
    for i,(c,r) in enumerate(egg_order(cells)):
        ex,ey=cx(c)+S/2,ty(r)+S/2+1
        if i<fin:
            A(f'<circle cx="{ex}" cy="{ey}" r="15" fill="url(#eggglow)"/>')
            A(f'<ellipse cx="{ex}" cy="{ey}" rx="7.2" ry="8.4" fill="url(#egg)"/>')
            A(f'<path d="M{ex-1} {ey-1} q2 3 0 5" stroke="#d99a3c" stroke-width="1.2" fill="none" opacity=".7"/>')
        elif i==fin and n>=4:
            A(f'<ellipse cx="{ex}" cy="{ey}" rx="4" ry="4.6" fill="#ffe7a8" opacity=".55"/>')
    if poppable:
        top=max(r for c,r in cells); xs=[c for c,r in cells if r==top]
        mx=cx(sum(xs)/len(xs))+S/2
# falling piece (lime T)
fp=[(4,15),(5,15),(6,15),(5,14)]
A(f'<g fill="url(#g_coral)">{body_path(fp)}</g><g fill="none" stroke="{COL["coral"]}" stroke-width="1.4">{body_path(fp)}</g>')
for c,r in fp: A(f'<path d="M{cx(c)+6} {ty(r)+5} H{cx(c)+S-6}" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>')
A(f'<g stroke="{COL["coral"]}" stroke-opacity=".25" stroke-width="2">'+''.join(f'<line x1="{cx(c)+15}" y1="{ty(15)-40}" x2="{cx(c)+15}" y2="{ty(15)-6}"/>' for c in (4,5,6))+'</g>')
# minis on the board
def feet(c): 
    h=0
    for r in range(H):
        if (c,r) in occ: h=r+1
    return YB-h*S
mini(cx(0)+15, feet(0), 1, 'walk', -1)          # about to hop into the left tube
mini(cx(1)+15, feet(1), 1, 'sleep')            # sleeping step
mini(cx(1)+15, feet(1)-17, 1, 'climb', -1)     # climbing on the sleeping one
mini(cx(2)+12, feet(2), 1, 'walk', -1)
mini(cx(3)+15, feet(3), 1, 'walk', 1)
mini(cx(4)+10, feet(4), 1, 'sleep')
mini(cx(4)+12, feet(4)-17, 1, 'walk', 1)
mini(cx(6)+15, feet(6), 1, 'walk', 1, panic=True)
mini(cx(9)+14, feet(9), 1, 'walk', -1)
mini(cx(7)+15, feet(7), 0.95, 'walk', 1)
for (x,yf,sc,st,d,suck,pan) in minis:
    w,h=19*sc,15*sc
    grad='minip' if pan else 'mini'
    y=yf-h/2-1
    if st=='sleep': h*=0.72; y=yf-h/2-1
    A(f'<ellipse cx="{x}" cy="{y}" rx="{w*0.9}" ry="{h*0.9}" fill="{"#ff8a6a" if pan else "#9dffd0"}" opacity=".35" filter="url(#blur3)"/>')
    # cilia
    for k in range(5):
        a=math.pi*(0.15+0.7*k/4); r0=w/2
        x1=x+math.cos(a)*r0*(-1 if k%2 else 1)*0.9; y1=y-math.sin(a)*h/2
        A(f'<line x1="{x+math.cos(a)*w/2:.1f}" y1="{y-math.sin(a)*h/2:.1f}" x2="{x+math.cos(a)*(w/2+4):.1f}" y2="{y-math.sin(a)*(h/2+4):.1f}" stroke="{"#ffb39a" if pan else "#c8ffe9"}" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>')
    A(f'<ellipse cx="{x}" cy="{y}" rx="{w/2}" ry="{h/2}" fill="url(#{grad})"/>')
    if suck:
        A(f'<path d="M{x-6} {y+10} q6 10 12 0" stroke="#c8ffe9" stroke-opacity=".5" fill="none"/>')
    if st=='sleep':
        A(f'<path d="M{x-6} {y} q2 2 4 0 M{x+2} {y} q2 2 4 0" stroke="#173b30" stroke-width="1.4" fill="none"/>')
        A(f'<text x="{x+9}" y="{y-8}" font-size="9" fill="#c8ffe9" opacity=".8" font-family="Inter,sans-serif">z</text>')
    else:
        ex=x+d*2.5
        A(f'<ellipse cx="{ex-3.5}" cy="{y-1}" rx="2" ry="2.6" fill="#0d1f1a"/><ellipse cx="{ex+3.5}" cy="{y-1}" rx="2" ry="2.6" fill="#0d1f1a"/>')
        A(f'<circle cx="{ex-3}" cy="{y-2}" r=".8" fill="#fff"/><circle cx="{ex+4}" cy="{y-2}" r=".8" fill="#fff"/>')
        if pan: A(f'<path d="M{ex-2} {y+4} q2 -2 4 0" stroke="#5a1d12" stroke-width="1.2" fill="none"/><path d="M{x+9} {y-9} l2 -4 M{x+12} {y-6} l4 -2" stroke="#ffb39a" stroke-width="1.3"/>')
# tank frame & glass
A(f'<rect x="{X0}" y="{ty(H-1)}" width="{W*S}" height="{H*S}" fill="url(#glass)"/>')
A(f'<path d="M{X0+40} {ty(H-1)+20} L{X0+70} {ty(H-1)+20} L{X0+10} {ty(H-1)+300} L{X0+5} {ty(H-1)+250} Z" fill="#fff" opacity=".05"/>')
A(f'<path d="M{X0+W*S-30} {ty(H-1)+60} L{X0+W*S-20} {ty(H-1)+60} L{X0+W*S-60} {ty(H-1)+240} L{X0+W*S-66} {ty(H-1)+240} Z" fill="#fff" opacity=".06"/>')
for xx in (X0-14, X0+W*S): A(f'<rect x="{xx}" y="{ty(H-1)-6}" width="14" height="{H*S+12}" fill="url(#steel)"/>')
A(f'<rect x="{X0-30}" y="{ty(H-1)-34}" width="{W*S+60}" height="30" rx="5" fill="url(#steel)"/>')
for x in (X0+60,X0+150,X0+240): A(f'<rect x="{x}" y="0" width="16" height="{ty(H-1)-34}" fill="url(#steel)"/>')
A(f'<rect x="{X0-40}" y="{YB}" width="{W*S+80}" height="60" rx="6" fill="url(#steel)"/>')
A(f'<rect x="{X0-40}" y="{YB}" width="{W*S+80}" height="3" fill="#7d8a95" opacity=".6"/>')
A(f'<rect x="{X0+95}" y="{YB+20}" width="110" height="22" rx="3" fill="#b9c0c6"/><text x="{X0+150}" y="{YB+36}" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="600" font-size="13" fill="#1b2025">CULTURE 07</text>')
for i in range(4): A(f'<rect x="{X0+230+i*14}" y="{YB+28}" width="9" height="5" rx="1.5" fill="#7dffb2" opacity="{.95 if i<3 else .3}"/>')
# HUD left: collected + combo
A('<g font-family="Space Grotesk,Inter,sans-serif">')
A('<text x="480" y="210" text-anchor="end" font-size="15" fill="#8fb5ad" letter-spacing=".5">collected</text>')
A('<text x="480" y="262" text-anchor="end" font-size="54" font-weight="600" fill="#e8fff6">142</text>')
A('<circle cx="452" cy="320" r="24" fill="none" stroke="#24384a" stroke-width="5"/>')
A('<path d="M452 296 A24 24 0 1 1 429 326" fill="none" stroke="#7dffb2" stroke-width="5" stroke-linecap="round"/>')
A('<text x="452" y="327" text-anchor="middle" font-size="18" font-weight="600" fill="#7dffb2">×3</text>')
A('<text x="414" y="327" text-anchor="end" font-size="13" fill="#8fb5ad">combo</text>')
# next vial
A('<text x="1100" y="210" font-size="15" fill="#8fb5ad">next</text>')
A('<rect x="1100" y="222" width="96" height="84" rx="16" fill="#cfefff" fill-opacity=".06" stroke="#cfefff" stroke-opacity=".3" stroke-width="2"/>')
nx=[(0,0),(1,0),(2,0),(2,1)]
for c,r in nx:
    A(f'<rect x="{1116+c*21}" y="{276-r*21}" width="20" height="20" rx="5" fill="{COL["sky"]}" fill-opacity=".5" stroke="{COL["sky"]}" stroke-width="1.2"/>')
A('</g>')
# grain + vignette
A('<rect width="1600" height="900" fill="url(#vig)"/>')
A('<rect width="1600" height="900" filter="url(#grain)" opacity=".9"/>')
# note markers
notes=[(cx(2),ty(0),1),(cx(5),ty(0),2),(cx(3)+12,ty(9),3),(cx(8),ty(0),4),(cx(7)+18,ty(4)+4,5),(X0-50,y_exit+52,6),(X0+W*S+60,y_exit+52,7),(cx(7)+22,ty(15)+16,8),(330,205,9),(1225,210,10),(325,640,11)]
A('<g class="notes" font-family="Inter,sans-serif">')
for x,y,n in notes:
    A(f'<circle cx="{x}" cy="{y}" r="10" fill="#0b141c" fill-opacity=".85" stroke="#fff" stroke-width="1.5"/><text x="{x}" y="{y+4}" text-anchor="middle" font-size="11" font-weight="600" fill="#fff">{n}</text>')
A('</g></svg>')
svg='\n'.join(o)
page=open(os.path.join(os.path.dirname(__file__),'template.html'),encoding='utf-8').read().replace('%%SVG%%',svg)
open(os.path.join(os.path.dirname(__file__),'index.html'),'w',encoding='utf-8').write(page)
print('ok',len(page))
