"""Writes the Minis concept deck: project/deck.json, project/deck.css, project/slides/*.html"""
import os, json

ROOT = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(ROOT, "project")
os.makedirs(os.path.join(P, "slides"), exist_ok=True)

COL = {"P": ("#CECBF6", "#534AB7"), "T": ("#9FE1CB", "#0F6E56"), "A": ("#FAC775", "#BA7517"),
       "C": ("#F5C4B3", "#993C1D"), "B": ("#B5D4F4", "#185FA5"), "G": ("#C0DD97", "#3B6D11")}
INK = "#2C2C2A"
LINE = "#E6E3EE"
OPEN, CLOSING, DANGER = "#97C459", "#EF9F27", "#F09595"
PAD = 8


def mini(cx, cy, k=1.0, kind="calm"):
    rx, ry = 8 * k, 8.6 * k
    fill, stroke = ("#F5B5B5", "#A32D2D") if kind == "panic" else ("#FAC775", "#BA7517")
    if kind == "sleep":
        return (f'<g><ellipse cx="{cx}" cy="{cy+2.5*k}" rx="{rx*1.1:.1f}" ry="{ry*0.8:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{0.9*k:.2f}"/>'
                f'<path d="M{cx-5*k:.1f} {cy+1.5*k:.1f} q{2*k:.1f} {2*k:.1f} {4*k:.1f} 0 M{cx+1*k:.1f} {cy+1.5*k:.1f} q{2*k:.1f} {2*k:.1f} {4*k:.1f} 0" stroke="{INK}" stroke-width="{1.2*k:.2f}" fill="none"/>'
                f'<path d="M{cx+8*k:.1f} {cy-9*k:.1f} h{3.5*k:.1f} l{-3.5*k:.1f} {3.5*k:.1f} h{3.5*k:.1f} M{cx+12*k:.1f} {cy-15*k:.1f} h{4.5*k:.1f} l{-4.5*k:.1f} {4.5*k:.1f} h{4.5*k:.1f}" stroke="#185FA5" stroke-width="{1.1*k:.2f}" fill="none" stroke-linejoin="round"/></g>')
    g = f'<g><ellipse cx="{cx}" cy="{cy+1.6*k:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{0.9*k:.2f}"/>'
    g += (f'<circle cx="{cx-2.8*k:.1f}" cy="{cy}" r="{1.45*k:.2f}" fill="{INK}"/>'
          f'<circle cx="{cx+2.8*k:.1f}" cy="{cy}" r="{1.45*k:.2f}" fill="{INK}"/>')
    if kind == "panic":
        g += (f'<ellipse cx="{cx}" cy="{cy+4.2*k:.1f}" rx="{1.6*k:.1f}" ry="{2*k:.1f}" fill="{INK}"/>'
              f'<path d="M{cx+9*k:.1f} {cy-7*k:.1f} q{2*k:.1f} {3*k:.1f} 0 {5*k:.1f} q{-2*k:.1f} {-2*k:.1f} 0 {-5*k:.1f}z" fill="#85B7EB"/>')
    else:
        g += (f'<ellipse cx="{cx-4.8*k:.1f}" cy="{cy+3.1*k:.1f}" rx="{1.6*k:.1f}" ry="{0.95*k:.2f}" fill="#ED93B1"/>'
              f'<ellipse cx="{cx+4.8*k:.1f}" cy="{cy+3.1*k:.1f}" rx="{1.6*k:.1f}" ry="{0.95*k:.2f}" fill="#ED93B1"/>')
    return g + "</g>"


def egg(cx, cy, k=1.0):
    return (f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{4.6*k:.1f}" ry="{6*k:.1f}" fill="#FAEEDA" stroke="#BA7517" stroke-width="{0.6*k:.2f}"/>'
            f'<circle cx="{cx-1.4*k:.1f}" cy="{cy-0.8*k:.1f}" r="{0.85*k:.2f}" fill="#BA7517"/>')


def cell(X, Y, s, ch):
    if ch == "S":
        return (f'<rect x="{X+1}" y="{Y+1}" width="{s-2}" height="{s-2}" rx="{s*0.18:.1f}" fill="#C9C7BE" stroke="#5F5E5A" stroke-width="1.2"/>'
                f'<path d="M{X+s*0.22:.1f} {Y+s*0.28:.1f} l{s*0.25:.1f} {s*0.2:.1f} l{-s*0.08:.1f} {s*0.25:.1f} M{X+s*0.68:.1f} {Y+s*0.2:.1f} l{-s*0.12:.1f} {s*0.3:.1f}" stroke="#5F5E5A" stroke-width="1.6" fill="none"/>')
    if ch == "D":
        return (f'<rect x="{X+2}" y="{Y+2}" width="{s-4}" height="{s-4}" rx="{s*0.18:.1f}" fill="#EEEDE8" stroke="#888780" stroke-width="1.4" stroke-dasharray="5 4"/>')
    k = ch.upper()
    f, st = COL[k]
    g = f'<rect x="{X+1.5}" y="{Y+1.5}" width="{s-3}" height="{s-3}" rx="{s*0.2:.1f}" fill="{f}" stroke="{st}" stroke-width="1.4"/>'
    if ch != k:
        g += egg(X + s / 2, Y + s / 2 + 0.5, s / 22)
    return g


def svg(rows, s, label, frame=True, grid=True, doors=(), danger=0):
    """A full-board-size drawing. Layers with frame=False/grid=False line up exactly over a framed board."""
    h, w = len(rows), len(rows[0])
    W, H = w * s + 2 * PAD, h * s + 2 * PAD
    o = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" aria-label="{label}" xmlns="http://www.w3.org/2000/svg">']
    if frame:
        o.append(f'<rect x="1" y="1" width="{W-2}" height="{H-2}" rx="14" fill="#FFFFFE" stroke="{LINE}" stroke-width="2"/>')
    if danger:
        o.append(f'<rect x="{PAD}" y="{PAD}" width="{w*s}" height="{danger*s}" rx="6" fill="{DANGER}" opacity="0.3"/>')
    for r in range(h):
        for c in range(w):
            X, Y = PAD + c * s, PAD + r * s
            ch = rows[r][c]
            if ch in ".mxzo ":
                if grid and ch != " ":
                    o.append(f'<rect x="{X+1}" y="{Y+1}" width="{s-2}" height="{s-2}" rx="5" fill="none" stroke="{LINE}" stroke-width="1.2"/>')
                k = s / 22
                if ch == "m": o.append(mini(X + s / 2, Y + s / 2, k))
                if ch == "x": o.append(mini(X + s / 2, Y + s / 2, k, "panic"))
                if ch == "z": o.append(mini(X + s / 2, Y + s / 2, k, "sleep"))
            else:
                o.append(cell(X, Y, s, ch))
    for side, row, state in doors:
        x = 0 if side == "L" else W - 8
        col = {"open": OPEN, "closing": CLOSING, "closed": "#B4B2A9"}[state]
        o.append(f'<rect x="{x}" y="{PAD+row*s}" width="8" height="{2*s}" rx="4" fill="{col}"/>')
    o.append("</svg>")
    return "".join(o)


def blank(rows):
    return [" " * len(rows[0]) for _ in rows]


def layer(rows, cells, s, label):
    """Only the given cells {(r,c): ch} drawn, at their board positions."""
    g = [list(" " * len(rows[0])) for _ in rows]
    for (r, c), ch in cells.items():
        g[r][c] = ch
    return svg(["".join(x) for x in g], s, label, frame=False, grid=False)


def size_of(rows, s):
    return len(rows[0]) * s + 2 * PAD, len(rows) * s + 2 * PAD


def pin(inner, cls="", style="", i=None):
    v = f"--i:{i};" if i is not None else ""
    return f'<div class="pin {cls}" style="left:0px;top:0px;{v}{style}">{inner}</div>'


def stage(rows, s, layers, extra_style=""):
    W, H = size_of(rows, s)
    return f'<div class="stage" style="width:{W}px;height:{H}px;{extra_style}">{"".join(layers)}</div>'


def section(id_, cls, body, notes, transition="push"):
    return f'<section id="{id_}" class="{cls}" data-transition="{transition}">\n{body}\n<aside>{notes}</aside>\n</section>\n'


slides = {}

# ------------------------------------------------------------------ 1 cover
S = 64
cov = [".........", ".........", "......mm.", "..mm..AAA", "..PPPPpAA", "..PPPPpAA", "TTTTCCCBB"]
base = svg(cov, S, "A board of colourful blocks with small round Minis standing on top and a door on each wall",
           doors=[("L", 1, "open"), ("R", 1, "closing")])
piece = layer(cov, {(4, 0): "B", (4, 1): "B", (5, 0): "B", (5, 1): "B"}, S, "A blue square piece falling into place")
slides["cover"] = section("cover", "cover", f'''<div class="cover-wrap">
<div class="cover-text">
<p class="eyebrow a-rise" style="--i:0">Game concept</p>
<h1 class="a-rise" style="--i:1">Minis</h1>
<p class="lead a-rise" style="--i:2">A fast falling-block game where blocks merge, eggs hatch, and tiny creatures climb your stack to escape.</p>
</div>
{stage(cov, S, [pin(base, "a-fade", i=1), pin(piece, "a-drop", i=4)])}
</div>''', "Minis is a falling-block game with a twist: the blocks merge, grow eggs, and hatch tiny creatures called Minis that you help escape.")

# ------------------------------------------------------------------ 2 idea
def mini_card_svg(kind):
    if kind == "stack":
        r = ["....", ".PP.", "PPC.", "TCCC"]
        return svg(r, 54, "A small stack of falling-block pieces")
    if kind == "merge":
        r = ["....", "....", "PPP.", ".PPP"]
        return svg(r, 54, "Two pieces merged into one purple block")
    if kind == "eggs":
        r = ["....", "....", "pppp", "pPPP"]
        return svg(r, 54, "A block filling with eggs")
    r = ["....", "...m", "..AA", "AAAA"]
    return svg(r, 54, "A Mini at the top of a stair, next to a door", doors=[("R", 0, "open")])

cards = [("stack", "Stack", "Normal falling pieces, like in Tetris."), ("merge", "Merge", "Touching blocks with the same size become one."),
         ("eggs", "Grow eggs", "Every block slowly fills with eggs."), ("mini", "Escape", "Eggs hatch into Minis. Help them reach a door.")]
cards_html = "".join(f'<div class="card a-rise" style="--i:{i+2}"><p class="stepnum">{i+1}</p>{mini_card_svg(k)}<h3>{t}</h3><p class="small">{d}</p></div>'
                     for i, (k, t, d) in enumerate(cards))
slides["idea"] = section("idea", "alt", f'''<p class="eyebrow a-rise" style="--i:0">The idea</p>
<h2 class="a-rise" style="--i:1">Stack, merge, hatch, escape</h2>
<div class="cards">{cards_html}</div>''', "The whole game in four verbs. Every rule we added serves one of these four steps.")

# ------------------------------------------------------------------ 3 merge
S = 76
mg = ["......", "......", "......", "......", ".C....", ".CCC.."]
base = svg(mg, S, "An L-shaped coral piece of 4 cells resting at the bottom of the board")
tpiece = layer(mg, {(3, 1): "P", (3, 2): "P", (3, 3): "P", (4, 2): "P"}, S, "A purple T piece of 4 cells dropping onto the L piece")
merged = layer(mg, {(3, 1): "P", (3, 2): "P", (3, 3): "P", (4, 2): "P", (4, 1): "P", (5, 1): "P", (5, 2): "P", (5, 3): "P"}, S,
               "The T and the L merged into one purple body of 8 cells")
def tag(text, x, y, cls, i, w=64):
    return f'<p class="tag {cls}" style="left:{x}px;top:{y}px;width:{w}px;--i:{i}">{text}</p>'
lay = [pin(base, "a-fade", i=0), pin(tpiece, "a-drop", i=2), pin(merged, "a-merge"),
       tag("4", PAD + 3 * S + 10, PAD + 5 * S + 14, "a-tagout", 0), tag("4", PAD + 1 * S + 10, PAD + 3 * S + 14, "a-tagout2", 0),
       tag("8", PAD + 1 * S + 10, PAD + 3 * S + 14, "a-tagin", 0)]
slides["merge"] = section("merge", "", f'''<div class="split">
<div class="col-text">
<p class="eyebrow a-rise" style="--i:0">Rule 1</p>
<h2 class="a-rise" style="--i:1">Same size? They merge</h2>
<p class="body a-rise" style="--i:2">Any two touching blocks with the same number of cells become one block, whatever their shape. A T and an L are both 4, so together they make an 8.</p>
<div class="chips a-rise" style="--i:3"><p class="chip">4 + 4 = 8</p><p class="chip">8 + 8 = 16</p><p class="chip muted">4 next to 8: nothing</p></div>
</div>
{stage(mg, S, lay)}
</div>''', "Merging works like counting in binary: you always need an equal partner. A new piece is always 4 cells, so where you drop it decides what merges.")

# ------------------------------------------------------------------ 4 eggs
S = 108
eg = ["PPPP", "PPPP"]
base = svg(eg, S, "A purple block of 8 cells")
order = [(0, 1), (0, 2), (0, 0), (0, 3), (1, 1), (1, 2), (1, 0), (1, 3)]
eggs = []
for n, (r, c) in enumerate(order):
    e = f'<svg width="{S}" height="{S}" viewBox="0 0 {S} {S}" aria-label="An egg" xmlns="http://www.w3.org/2000/svg">{egg(S/2, S/2+1, S/22)}</svg>'
    eggs.append(f'<div class="pin a-pop" style="left:{PAD+c*S}px;top:{PAD+r*S}px;--i:{n+2}">{e}</div>')
slides["eggs"] = section("eggs", "", f'''<div class="split">
<div class="col-text">
<p class="eyebrow a-rise" style="--i:0">Rule 2</p>
<h2 class="a-rise" style="--i:1">Every block grows eggs</h2>
<p class="body a-rise" style="--i:2">Eggs appear one cell at a time, at the same speed in every block.</p>
<p class="body a-rise" style="--i:3">When a block is full of eggs, it hatches by itself.</p>
</div>
{stage(eg, S, [pin(base, "a-fade", i=0)] + eggs)}
</div>''', "Eggs fill the top row first. Every egg takes the same time, about one and a half seconds for now.")

# ------------------------------------------------------------------ 5 hatch
S = 88
ht = ["........", "........", "BBBBBBBB"]
base = svg(ht, S, "An empty board with a blue floor")
full = layer(ht, {(0, c): "p" for c in range(2, 6)} | {(1, c): "p" for c in range(2, 6)}, S, "A block of 8 cells, all eggs, sitting on the floor")
minis = []
spots = [(1, 3), (1, 4), (1, 2), (1, 5), (1, 1), (1, 6), (1, 0), (1, 7)]
for n, (r, c) in enumerate(spots):
    m = f'<svg width="{S}" height="{S}" viewBox="0 0 {S} {S}" aria-label="A Mini" xmlns="http://www.w3.org/2000/svg">{mini(S/2, S/2+4, S/22)}</svg>'
    minis.append(f'<div class="pin a-hatch" style="left:{PAD+c*S:.0f}px;top:{PAD+r*S:.0f}px;--i:{n}">{m}</div>')
calm = f'<svg width="64" height="64" viewBox="0 0 64 64" aria-label="A calm Mini" xmlns="http://www.w3.org/2000/svg">{mini(32, 32, 2.4)}</svg>'
panic = f'<svg width="64" height="64" viewBox="0 0 64 64" aria-label="A panicked Mini" xmlns="http://www.w3.org/2000/svg">{mini(32, 32, 2.4, "panic")}</svg>'
slides["hatch"] = section("hatch", "", f'''<div class="split">
<div class="col-text">
<p class="eyebrow a-rise" style="--i:0">Rule 3</p>
<h2 class="a-rise" style="--i:1">Pop a block, Minis hatch</h2>
<p class="body a-rise" style="--i:2">When a block is at least half full of eggs, click it: the eggs hatch into Minis, ready to walk.</p>
<div class="kinds">
<div class="kind a-rise" style="--i:3"><div class="ico">{calm}</div><p class="small"><b>You click it:</b> calm Minis</p></div>
<div class="kind a-rise" style="--i:4"><div class="ico">{panic}</div><p class="small"><b>It fills up first:</b> it hatches by itself, and the Minis panic, with half the time to escape</p></div>
</div>
</div>
{stage(ht, S, [pin(base, "a-fade", i=0), pin(full, "a-vanish")] + minis)}
</div>''', "A block is ready to pop once it has at least 4 eggs and is at least half full. Popping early is safe but gives fewer Minis; waiting gives more, but they panic.")

# ------------------------------------------------------------------ 6 climb
S = 72
cl = ["........", "........", "........", "......BB", "....CCBB", "..TTCCBB", "PPTTCCBB"]
base = svg(cl, S, "A stair of blocks rising to an open door on the right wall", doors=[("R", 1, "open")])
pts = [(5, 0), (5, 1), (4, 2), (4, 3), (3, 4), (3, 5), (2, 6), (2, 7), (2, 7.6)]
path = "M" + " L".join(f"{PAD+c*S+S/2:.0f} {PAD+r*S+S/2+4:.0f}" for r, c in pts)
mini_svg = f'<svg width="{S}" height="{S}" viewBox="0 0 {S} {S}" aria-label="A Mini walking up the stair" xmlns="http://www.w3.org/2000/svg">{mini(S/2, S/2, S/22)}</svg>'
walkers = "".join(f'<div class="walker w{n}" style="offset-path:path(\'{path}\');width:{S}px;height:{S}px">{mini_svg}</div>' for n in (1, 2, 3))
slides["climb"] = section("climb", "alt", f'''<div class="split">
<div class="col-text">
<p class="eyebrow a-rise" style="--i:0">The Minis</p>
<h2 class="a-rise" style="--i:1">They climb your stack to a door</h2>
<p class="body a-rise" style="--i:2">Minis walk on your blocks. They hop up 1-cell steps and climb 2-cell ones, slowly. Anything taller stops them.</p>
<p class="body a-rise" style="--i:3">Build them a stair to an open door. Every Mini that gets out is a point.</p>
</div>
{stage(cl, S, [pin(base, "a-fade", i=0), walkers])}
</div>''', "Points come only from Minis that escape. Pieces can't crush them: a piece that lands on a Mini lifts it up, which players can use as an elevator.")

# ------------------------------------------------------------------ 7 tension (statement)
S = 42
tn = ["........", "........", ".....m..", "....AAA.", "..TTAAB.", ".PTTCCB.", "PPCCCCBB", "PPBBBBBB"]
base = svg(tn, S, "A tall stack reaching the door near the top, close to the red game-over zone",
           doors=[("L", 1, "open"), ("R", 1, "open")], danger=1)
slides["tension"] = section("tension", "alt", f'''<div class="split">
<div class="col-text wide">
<p class="eyebrow a-rise" style="--i:0">The core tension</p>
<p class="statement a-rise" style="--i:1">A tall stack is <span class="good">the way out</span>.<br>A tall stack is also <span class="bad">game over</span>.</p>
<p class="body a-rise" style="--i:3">The doors sit a few rows below the top. Every stair you build brings you closer to losing.</p>
</div>
{stage(tn, S, [pin(base, "a-fade", i=2)])}
</div>''', "This is the heart of the game: the same stack that saves the Minis can end your run.")

# ------------------------------------------------------------------ 8 costs
def small(rows, label, s=60, **kw):
    return svg(rows, s, label, **kw)
c1 = small(["....", "....", "mmm.", "BBBP"], "Three Minis hatched early, with one cell left behind")
c2 = small(["....", "xxxx", "xxxx", "BBBB"], "Eight panicked Minis")
c3 = small(["....", "..m.", "..AA", "BBAA"], "A Mini riding on top of a piece that landed on it")
cost = [(c1, "Pop early", "Fewer Minis, all calm. The cells without eggs stay behind as a small block."),
        (c2, "Wait for it", "The most Minis, but they panic and have half the time to escape."),
        (c3, "Ride a piece", "Drop a piece on a Mini and it rides on top. A quick way up, but it fills your board.")]
cost_html = "".join(f'<div class="card a-rise" style="--i:{i+2}">{g}<h3>{t}</h3><p class="small">{d}</p></div>' for i, (g, t, d) in enumerate(cost))
slides["costs"] = section("costs", "", f'''<p class="eyebrow a-rise" style="--i:0">Choices</p>
<h2 class="a-rise" style="--i:1">Every shortcut has a cost</h2>
<div class="cards three">{cost_html}</div>''', "There's no free move. Each choice helps you now and costs you later, which keeps every decision interesting.")

# ------------------------------------------------------------------ 9 doors
S = 64
dr = ["........", "........", "........", ".....A..", "....TAA.", "..CCTTA.", ".PPCCBB.", "PPBBBBBB"]
base = svg(dr, S, "A stair built toward the right wall of the board")
W, H = size_of(dr, S)
doorL = f'<div class="door open" style="left:0px;top:{PAD+1*S}px;height:{2*S}px"></div>'
doorR = (f'<div class="door" style="left:{W-8}px;top:{PAD+1*S}px;height:{2*S}px"></div>'
         f'<div class="door amber a-amber" style="left:{W-8}px;top:{PAD+1*S}px;height:{2*S}px"></div>'
         f'<div class="door open a-green" style="left:{W-8}px;top:{PAD+1*S}px;height:{2*S}px"></div>')
slides["doors"] = section("doors", "", f'''<div class="split">
<div class="col-text">
<p class="eyebrow a-rise" style="--i:0">The exits</p>
<h2 class="a-rise" style="--i:1">The doors keep moving</h2>
<p class="body a-rise" style="--i:2">Two exits, one on each wall, open and close on timers. A closing door always counts down, and both are never closed at once.</p>
<p class="body a-rise" style="--i:3">Your stair has to keep changing direction.</p>
<div class="legend a-rise" style="--i:4"><p class="small"><span class="dot-open">●</span> Open</p><p class="small"><span class="dot-closing">●</span> Closing</p><p class="small"><span class="dot-closed">●</span> Closed</p></div>
</div>
{stage(dr, S, [pin(base, "a-fade", i=0), doorL, doorR])}
</div>''', "Here the right door closes, so the stair built toward the right is suddenly useless. Time to build toward the left.")

# ------------------------------------------------------------------ 10 stone
S = 72
f1 = svg(["......", "...PPP", "...PPP", "mmzPPP", "BBBBBB"], S, "A Mini stuck against a tall wall falls asleep")
f2 = svg(["......", "..mPPP", "..mPPP", "..zPPP", "BBBBBB"], S, "Other Minis climb on top of the sleeping one")
f3 = svg(["...mm.", "...PPP", "..SPPP", "..SPPP", "BBBBBB"], S, "The stuck Minis turned to stone, and others walk over them")
frames = [(f1, "Stuck: it falls asleep"), (f2, "Others climb on top"), (f3, "Out of time: stone steps")]
fr_html = "".join(f'<div class="frame a-rise" style="--i:{i+2}">{g}<p class="small center">{t}</p></div>' for i, (g, t) in enumerate(frames))
slides["stone"] = section("stone", "alt", f'''<p class="eyebrow a-rise" style="--i:0">When things go wrong</p>
<h2 class="a-rise" style="--i:1">Lost Minis become stone</h2>
<div class="frames">{fr_html}</div>
<p class="body a-rise" style="--i:5">Stuck Minis sleep and become a stair for the others. Stone only goes away with a full line.</p>''',
                          "A Mini that runs out of time turns to stone. It's a punishment, but a crowd of stuck Minis can also build its own way up.")

# ------------------------------------------------------------------ 11 next
cols = [("Done", "The core design: merging, eggs, popping, Minis and doors."),
        ("Next", "Three small prototypes, one question each: is popping fun, do the Minis read clearly, and what door rhythm feels good?"),
        ("Later", "The look, sound and feel. A touch-screen version.")]
cols_html = "".join(f'<div class="card a-rise" style="--i:{i+2}"><p class="stepnum">{i+1}</p><h3>{t}</h3><p class="small">{d}</p></div>' for i, (t, d) in enumerate(cols))
slides["next"] = section("next", "", f'''<p class="eyebrow a-rise" style="--i:0">Where we are</p>
<h2 class="a-rise" style="--i:1">From design to a first playable</h2>
<div class="cards three">{cols_html}</div>
<p class="closing a-rise" style="--i:6">Stack, merge, hatch, escape.</p>''', "The rules are written down in the design document. The next step is small, throwaway prototypes, each answering one question.")

ORDER = ["cover", "idea", "merge", "eggs", "hatch", "climb", "tension", "costs", "doors", "stone", "next"]
for k in ORDER:
    with open(os.path.join(P, "slides", f"{k}.html"), "w", encoding="utf-8") as f:
        f.write(slides[k])

deck = {"v": 5, "createdOnFiles": {"v": 1, "at": "2026-12-10T12:18:14Z"}, "lists": "css",
        "format": {"v": 1, "shared": ["project/deck.css"]}, "title": "Minis game concept", "cover": "cover", "order": ORDER,
        "sections": {"s1": {"description": "What the game is, in one picture and four verbs.", "start": "cover"},
                     "s2": {"description": "The three core rules: merging, eggs and hatching.", "start": "merge"},
                     "s3": {"description": "The Minis, the tension and the choices that make it a game.", "start": "climb"},
                     "s4": {"description": "Where the project stands and what comes next.", "start": "next"}},
        "faces": {"fredoka": {"family": "Fredoka", "href": "https://fonts.googleapis.com/css2?family=Fredoka:wght@400..700&display=swap"},
                  "nunito-sans": {"family": "Nunito Sans", "href": "https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700&display=swap"}},
        "designSystems": []}
with open(os.path.join(P, "deck.json"), "w", encoding="utf-8") as f:
    json.dump(deck, f, indent=1)

CSS = """
section { padding:128px; box-sizing:border-box; background:#FBFAF6; color:#55535E; font-family:'Nunito Sans', Arial, sans-serif; display:flex; flex-direction:column; }
section.alt { background:#F2F0FA; }
section.dark { background:#2B2A35; color:#D9D7E8; }
h1, h2, h3 { font-family:'Fredoka', Verdana, sans-serif; color:#2B2A35; margin:0; }
section.dark h2, section.dark h3, section.dark .statement { color:#FBFAF6; }
h1 { font-size:160px; font-weight:600; line-height:1; margin:8px 0 32px; }
h2 { font-size:64px; font-weight:600; line-height:1.1; margin:0 0 40px; }
h3 { font-size:36px; font-weight:600; line-height:1.2; margin:20px 0 8px; }
p { margin:0; }
.eyebrow { font-size:24px; font-weight:700; letter-spacing:3px; text-transform:uppercase; color:#5B4FC4; margin-bottom:16px; }
section.dark .eyebrow { color:#FAC775; }
.lead { font-size:36px; line-height:1.45; color:#4A4856; }
.body { font-size:32px; line-height:1.5; margin-bottom:24px; }
.small { font-size:26px; line-height:1.4; }
.center { text-align:center; }
.statement { font-family:'Fredoka', Verdana, sans-serif; font-size:64px; font-weight:500; line-height:1.15; margin-bottom:40px; }
.cover-wrap { display:flex; align-items:center; justify-content:space-between; gap:64px; flex:1; }
.cover-text { width:860px; }
.split { display:flex; align-items:center; justify-content:space-between; gap:72px; flex:1; }
.col-text { width:700px; }
.col-text.wide { width:1080px; }
.stage { position:relative; }
.pin { position:absolute; }
.cards { display:flex; gap:32px; align-items:stretch; }
.card { flex:1; background:#FFFFFE; border-radius:28px; padding:36px; border:2px solid #E6E3EE; }
section.alt .card { border-color:#E1DDF2; }
.cards.three .card { padding:44px; }
.ncard { flex:1; background:#36354A; border-radius:28px; padding:44px; color:#D9D7E8; }
.chips { display:flex; gap:16px; flex-wrap:wrap; margin-top:8px; }
.chip { font-size:28px; font-weight:700; color:#3C3489; background:#E9E7FB; padding:10px 24px; border-radius:40px; }
.chip.muted { color:#6E6C64; background:#EEEDE8; }
.tag { position:absolute; font-size:28px; font-weight:700; color:#2B2A35; text-align:center; }
.kinds { display:flex; flex-direction:column; gap:20px; margin-top:8px; }
.kind { display:flex; align-items:center; gap:24px; }
.ico { width:64px; height:64px; flex-shrink:0; }
.closing { font-family:'Fredoka', Verdana, sans-serif; font-size:44px; font-weight:500; color:#5B4FC4; margin-top:72px; }
.stepnum { font-family:'Fredoka', Verdana, sans-serif; font-size:28px; font-weight:600; color:#3C3489; background:#E9E7FB; width:52px; height:52px; border-radius:26px; text-align:center; line-height:52px; margin-bottom:20px; }
.statement { color:#2B2A35; }
.statement .good { color:#3B6D11; }
.statement .bad { color:#A32D2D; }
.frames { display:flex; gap:48px; justify-content:center; margin-bottom:48px; }
.frame { display:flex; flex-direction:column; align-items:center; gap:16px; }
.legend { display:flex; gap:32px; }
.dot-open { color:#639922; } .dot-closing { color:#BA7517; } .dot-closed { color:#888780; }
.door { position:absolute; width:8px; border-radius:4px; background-color:#B4B2A9; }
.door.open { background-color:#97C459; }

@keyframes rise { from { opacity:0; transform:translateY(32px); } to { opacity:1; transform:translateY(0px); } }
@keyframes fade { from { opacity:0; } to { opacity:1; } }
@keyframes drop { from { opacity:0; transform:translateY(-420px); } to { opacity:1; transform:translateY(0px); } }
@keyframes pop { from { opacity:0; transform:scale(0.2); } to { opacity:1; transform:scale(1); } }
@keyframes out { from { opacity:1; } to { opacity:0; } }
@keyframes hatch { from { opacity:0; transform:translateY(24px) scale(0.4); } to { opacity:1; transform:translateY(0px) scale(1); } }
@keyframes walk1 { from { offset-distance:0%; } to { offset-distance:100%; } }
@keyframes walk2 { from { offset-distance:0%; } to { offset-distance:62%; } }
@keyframes walk3 { from { offset-distance:0%; } to { offset-distance:28%; } }

.a-rise { animation:rise 600ms cubic-bezier(.2,.7,.2,1) both; animation-delay:calc(var(--i) * 120ms); }
.a-fade { animation:fade 500ms ease-out both; animation-delay:calc(var(--i) * 120ms); }
.a-drop { animation:drop 700ms cubic-bezier(.5,0,.75,1) both; animation-delay:calc(var(--i) * 120ms); }
.a-pop { animation:pop 400ms cubic-bezier(.3,1.4,.5,1) both; animation-delay:calc(400ms + var(--i) * 260ms); }
.a-merge { animation:fade 500ms ease-out both; animation-delay:1300ms; }
.a-tagout { opacity:0; animation:out 400ms ease-in both; animation-delay:1200ms; }
.a-tagout2 { opacity:0; animation:out 400ms ease-in both; animation-delay:1200ms; }
.a-tagin { animation:fade 500ms ease-out both; animation-delay:1500ms; }
.a-vanish { opacity:0; animation:out 500ms ease-in both; animation-delay:900ms; }
.a-hatch { animation:hatch 500ms cubic-bezier(.3,1.4,.5,1) both; animation-delay:calc(1200ms + var(--i) * 140ms); }
.door.amber { background-color:#EF9F27; }
.a-green { opacity:0; animation:out 700ms ease-in-out both; animation-delay:1400ms; }
.a-amber { opacity:0; animation:fade 600ms ease-out 1400ms both, out 700ms ease-in-out 3200ms both; }
.walker { position:absolute; left:0px; top:0px; offset-rotate:0deg; offset-anchor:50% 50%; }
.w1 { offset-distance:100%; animation:walk1 4200ms ease-in-out both; animation-delay:600ms; }
.w2 { offset-distance:62%; animation:walk2 3200ms ease-in-out both; animation-delay:1400ms; }
.w3 { offset-distance:28%; animation:walk3 2200ms ease-in-out both; animation-delay:2200ms; }
"""
with open(os.path.join(P, "deck.css"), "w", encoding="utf-8") as f:
    f.write(CSS.strip() + "\n")

# a local preview page (not uploaded) to screenshot each slide
fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400..700&family=Nunito+Sans:wght@400;600;700&display=swap">'
prev = ["<!DOCTYPE html><html><head><meta charset='utf-8'>", fonts, "<style>body{margin:0} section{width:1920px;height:1080px;overflow:hidden} aside{display:none}",
        CSS, "</style><script>document.addEventListener('DOMContentLoaded',()=>{const h=location.hash.slice(1);if(h)document.querySelectorAll('section').forEach(s=>{if(s.id!==h)s.style.display='none'})})</script></head><body>"]
prev += [slides[k] for k in ORDER] + ["</body></html>"]
with open(os.path.join(ROOT, "preview.html"), "w", encoding="utf-8") as f:
    f.write("".join(prev))
sizes = {k: len(slides[k].encode()) for k in ORDER}
print("written", len(ORDER), "slides; bytes:", sizes)
