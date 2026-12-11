"""Builds the illustrated design-decisions document (HTML), then print it to PDF with headless Chrome.

Run:  python docs/presentations/design-pdf/build.py
Out:  docs/presentations/design-pdf/design.html  and  docs/presentations/Minis_Design_Decisions.pdf
"""
import os, subprocess, sys, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_HTML = os.path.join(HERE, "design.html")
OUT_PDF = os.path.join(os.path.dirname(HERE), "Minis_Design_Decisions.pdf")

# ---------------------------------------------------------------- palette
COL = {
    "P": ("#CECBF6", "#534AB7"),  # purple
    "T": ("#9FE1CB", "#0F6E56"),  # teal
    "A": ("#FAC775", "#BA7517"),  # amber
    "C": ("#F5C4B3", "#993C1D"),  # coral
    "B": ("#B5D4F4", "#185FA5"),  # blue
    "G": ("#C0DD97", "#3B6D11"),  # green
    "R": ("#F4C0D1", "#993556"),  # pink
}
INK = "#2C2C2A"
MUTED = "#8A887F"
LINE = "#E4E2DA"
PANEL = "#F7F6F2"
OPEN, CLOSING, DANGER = "#97C459", "#EF9F27", "#F09595"


# ---------------------------------------------------------------- drawing kit
def mini(cx, cy, k=1.0, kind="calm", face=1):
    """A Mini. kind: calm | panic | sleep | ball."""
    rx, ry = 8 * k, 8.6 * k
    if kind == "ball":
        return (f'<g><circle cx="{cx}" cy="{cy+1*k}" r="{7.5*k}" fill="#D3D1C7" stroke="#5F5E5A" stroke-width="{0.9*k}"/>'
                f'<path d="M{cx-4*k} {cy-1.5*k} l2.4 2.4 m0 -2.4 l-2.4 2.4 M{cx+1.6*k} {cy-1.5*k} l2.4 2.4 m0 -2.4 l-2.4 2.4" '
                f'stroke="#444441" stroke-width="{1*k}"/></g>')
    fill, stroke = ("#F5B5B5", "#A32D2D") if kind == "panic" else ("#FAC775", "#BA7517")
    g = f'<g><ellipse cx="{cx}" cy="{cy+1.6*k}" rx="{rx}" ry="{ry if kind!="sleep" else ry*0.85}" fill="{fill}" stroke="{stroke}" stroke-width="{0.9*k}"/>'
    if kind == "sleep":
        g += (f'<path d="M{cx-5*k} {cy+1*k} q2 {2*k} {4*k} 0 M{cx+1*k} {cy+1*k} q2 {2*k} {4*k} 0" stroke="{INK}" stroke-width="{1.2*k}" fill="none"/>'
              f'<text x="{cx+8*k}" y="{cy-6*k}" font-size="{8*k}" font-weight="600" fill="#185FA5">z</text>'
              f'<text x="{cx+12*k}" y="{cy-11*k}" font-size="{10*k}" font-weight="600" fill="#185FA5">z</text>')
    else:
        ox = 0.8 * k * face
        g += (f'<circle cx="{cx-2.8*k+ox}" cy="{cy}" r="{1.45*k}" fill="{INK}"/>'
              f'<circle cx="{cx+2.8*k+ox}" cy="{cy}" r="{1.45*k}" fill="{INK}"/>')
        if kind == "panic":
            g += (f'<ellipse cx="{cx+ox}" cy="{cy+4.2*k}" rx="{1.6*k}" ry="{2*k}" fill="{INK}"/>'
                  f'<path d="M{cx+9*k} {cy-7*k} q2 {3*k} 0 {5*k} q-2 {-2*k} 0 {-5*k}z" fill="#85B7EB"/>')
        else:
            g += (f'<ellipse cx="{cx-4.8*k+ox}" cy="{cy+3.1*k}" rx="{1.6*k}" ry="{0.95*k}" fill="#ED93B1"/>'
                  f'<ellipse cx="{cx+4.8*k+ox}" cy="{cy+3.1*k}" rx="{1.6*k}" ry="{0.95*k}" fill="#ED93B1"/>')
    return g + "</g>"


def egg(cx, cy, k=1.0, num=None, ghost=False, hot=False):
    fill = "#FAC775" if hot else ("#FBF3E3" if ghost else "#FAEEDA")
    g = (f'<ellipse cx="{cx}" cy="{cy}" rx="{4.6*k}" ry="{6*k}" fill="{fill}" stroke="#BA7517" stroke-width="{0.6*k}" '
         f'{"opacity=0.55" if ghost else ""}/>')
    if num is not None:
        g += f'<text x="{cx}" y="{cy+3.4*k}" text-anchor="middle" font-size="{8*k}" font-weight="600" fill="#633806">{num}</text>'
    else:
        g += f'<circle cx="{cx-1.4*k}" cy="{cy-0.8*k}" r="{0.85*k}" fill="#BA7517"/>'
    return g


def cell_block(X, Y, s, ch):
    """Draw one filled cell. Uppercase = block, lowercase = block with egg, D = debris, S = stone."""
    if ch == "S":
        return (f'<rect x="{X+1}" y="{Y+1}" width="{s-2}" height="{s-2}" rx="{s*0.18}" fill="#C9C7BE" stroke="#5F5E5A" stroke-width="0.9"/>'
                f'<path d="M{X+s*0.22} {Y+s*0.28} l{s*0.25} {s*0.2} l{-s*0.08} {s*0.25} M{X+s*0.68} {Y+s*0.2} l{-s*0.12} {s*0.3}" '
                f'stroke="#5F5E5A" stroke-width="1" fill="none"/>')
    if ch == "D":
        return (f'<rect x="{X+1.5}" y="{Y+1.5}" width="{s-3}" height="{s-3}" rx="{s*0.18}" fill="#EEEDE8" stroke="#888780" '
                f'stroke-width="1" stroke-dasharray="3 2"/>')
    k = ch.upper()
    f, st = COL[k]
    g = f'<rect x="{X+1}" y="{Y+1}" width="{s-2}" height="{s-2}" rx="{s*0.18}" fill="{f}" stroke="{st}" stroke-width="0.9"/>'
    if ch != k:
        g += egg(X + s / 2, Y + s / 2 + 0.5, s / 22)
    return g


def board(rows, s=20, doors=(), danger=0, row_hl=None, labels=(), path=None, nums=None, ready=False,
          center=False, minis=(), bump=None, grid=True):
    """rows: list of strings. '.' empty, letters = blocks (lowercase has an egg), D debris, S stone,
    m calm Mini, x panicked Mini, z sleeping Mini, o rolling ball."""
    h, w = len(rows), len(rows[0])
    W, H = w * s, h * s
    pad = 7
    o = [f'<svg width="{W+2*pad}" height="{H+2*pad}" viewBox="{-pad} {-pad} {W+2*pad} {H+2*pad}" xmlns="http://www.w3.org/2000/svg">',
         f'<rect x="-4" y="-4" width="{W+8}" height="{H+8}" rx="7" fill="#FFFFFF" stroke="{LINE}"/>']
    if danger:
        o.append(f'<rect x="0" y="0" width="{W}" height="{danger*s}" rx="3" fill="{DANGER}" opacity="0.28"/>')
    if center:
        o.append(f'<line x1="{W/2}" y1="-4" x2="{W/2}" y2="{H+4}" stroke="{MUTED}" stroke-dasharray="3 3"/>')
    for r in range(h):
        for c in range(w):
            X, Y = c * s, r * s
            ch = rows[r][c]
            if ch in ".mxzo":
                if grid:
                    o.append(f'<rect x="{X+0.5}" y="{Y+0.5}" width="{s-1}" height="{s-1}" rx="3" fill="none" stroke="{LINE}"/>')
                k = s / 22
                if ch == "m": o.append(mini(X + s / 2, Y + s / 2, k))
                if ch == "x": o.append(mini(X + s / 2, Y + s / 2, k, "panic"))
                if ch == "z": o.append(mini(X + s / 2, Y + s / 2, k, "sleep"))
                if ch == "o": o.append(mini(X + s / 2, Y + s / 2, k, "ball"))
            else:
                o.append(cell_block(X, Y, s, ch))
                if nums and nums[r][c] not in ". ":
                    o.append(egg(X + s / 2, Y + s / 2 + 0.5, s / 20, nums[r][c]))
    for side, row, state, *rest in doors:
        x = -3.5 if side == "L" else W - 1.5
        col = {"open": OPEN, "closing": CLOSING, "closed": "#B4B2A9"}[state]
        o.append(f'<rect x="{x}" y="{row*s}" width="5" height="{2*s}" rx="2.5" fill="{col}"/>')
        if rest:
            tx = 6 if side == "L" else W - 6
            o.append(f'<text x="{tx}" y="{row*s+s*1.15}" text-anchor="{"start" if side=="L" else "end"}" font-size="{s*0.5}" font-weight="600" fill="#854F0B">{rest[0]}</text>')
    if row_hl is not None:
        o.append(f'<rect x="0" y="{row_hl*s}" width="{W}" height="{s}" rx="4" fill="none" stroke="{CLOSING}" stroke-width="2" stroke-dasharray="5 3"/>')
    if ready:
        o.append(f'<rect x="-2" y="-2" width="{W+4}" height="{H+4}" rx="6" fill="none" stroke="{CLOSING}" stroke-width="2.5"/>')
    if path:
        pts = " ".join(f"{c*s+s/2},{r*s+s/2}" for r, c in path)
        o.append(f'<polyline points="{pts}" fill="none" stroke="#D85A30" stroke-width="1.6" stroke-dasharray="3 3" stroke-linejoin="round"/>')
    if bump:
        r, c = bump
        o.append(f'<path d="M{c*s+s/2} {r*s-s+4} v{s-6}" stroke="{MUTED}" stroke-width="1.2" stroke-dasharray="2 2"/>')
    for m in minis:  # free-placed Minis: (x, y, kind) in cell units
        o.append(mini(m[0] * s, m[1] * s, s / 22, m[2] if len(m) > 2 else "calm"))
    for r, c, t, *col in labels:
        o.append(f'<text x="{c*s+s/2}" y="{r*s+s/2+s*0.18}" text-anchor="middle" font-size="{s*0.5}" font-weight="600" '
                 f'fill="{col[0] if col else INK}">{t}</text>')
    o.append("</svg>")
    return "".join(o)


ARROW = ('<svg width="22" height="16" viewBox="0 0 22 16"><path d="M2 8 H18 M13 3 L18 8 L13 13" '
         f'fill="none" stroke="{MUTED}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def fig(items, caption=None, arrows=True):
    """items: list of (svg, sublabel, tone). tone: '' | 'good' | 'bad'"""
    parts = []
    for i, it in enumerate(items):
        svg, sub = it[0], it[1] if len(it) > 1 else ""
        tone = it[2] if len(it) > 2 else ""
        if i and arrows:
            parts.append(f'<div class="arrow">{ARROW}</div>')
        parts.append(f'<div class="fitem">{svg}' + (f'<div class="sub {tone}">{sub}</div>' if sub else "") + "</div>")
    cap = f'<div class="cap">{caption}</div>' if caption else ""
    return f'<div class="fig"><div class="frow">{"".join(parts)}</div>{cap}</div>'


def piece_icon(cells, colkey, s=14, label=None):
    f, st = COL[colkey]
    mx = max(c for _, c in cells) + 1
    my = max(r for r, _ in cells) + 1
    o = [f'<svg width="{mx*s+4}" height="{my*s+4}" viewBox="-2 -2 {mx*s+4} {my*s+4}">']
    for r, c in cells:
        o.append(f'<rect x="{c*s+0.5}" y="{r*s+0.5}" width="{s-1}" height="{s-1}" rx="3" fill="{f}" stroke="{st}" stroke-width="0.8"/>')
    if label:
        r, c = cells[0]
        o.append(f'<text x="{c*s+s/2}" y="{r*s+s/2+3.5}" text-anchor="middle" font-size="9.5" font-weight="600" fill="{INK}">{label}</text>')
    o.append("</svg>")
    return "".join(o)


SH = {"I": [(0, 0), (0, 1), (0, 2), (0, 3)], "O": [(0, 0), (0, 1), (1, 0), (1, 1)], "T": [(0, 0), (0, 1), (0, 2), (1, 1)],
      "S": [(0, 1), (0, 2), (1, 0), (1, 1)], "Z": [(0, 0), (0, 1), (1, 1), (1, 2)], "L": [(0, 0), (0, 1), (0, 2), (1, 0)],
      "J": [(0, 0), (0, 1), (0, 2), (1, 2)]}
SHCOL = {"I": "T", "O": "A", "T": "P", "S": "G", "Z": "R", "L": "C", "J": "B"}


def bars_svg():
    rows = [(4, 6), (8, 12), (16, 24)]
    W = 420
    o = [f'<svg width="{W}" height="{len(rows)*34+24}" viewBox="0 0 {W} {len(rows)*34+24}">']
    for i, (n, t) in enumerate(rows):
        y = 8 + i * 34
        w = 300 * t / 24
        o.append(f'<text x="0" y="{y+15}" font-size="11" fill="{MUTED}">{n} cells</text>')
        o.append(f'<rect x="54" y="{y}" width="{w}" height="22" rx="7" fill="#E9E7FB"/>')
        for e in range(1, n + 1):
            if n > 8 and e % 2:
                continue
            o.append(egg(54 + w * e / n - 6, y + 11, 0.85))
        o.append(f'<text x="{60+w}" y="{y+15}" font-size="11" font-weight="600" fill="{INK}">{t} s</text>')
    o.append(f'<text x="54" y="{len(rows)*34+18}" font-size="10" fill="{MUTED}">every egg takes the same time (about 1.5 s, to tune)</text>')
    o.append("</svg>")
    return "".join(o)


def steps_html(steps, loop_note=None):
    o = ['<div class="steps">']
    for i, (t, sub) in enumerate(steps):
        if i:
            o.append(f'<div class="arrow">{ARROW}</div>')
        o.append(f'<div class="step"><div class="dot">{i+1}</div><div class="st">{t}</div><div class="ss">{sub}</div></div>')
    o.append("</div>")
    if loop_note:
        o.append(f'<div class="loop">&#8635;&nbsp; {loop_note}</div>')
    return "".join(o)


def chips(items):
    return '<div class="chips">' + "".join(f'<span class="chip {c}">{t}</span>' for t, c in items) + "</div>"


def tiers_svg():
    data = [("Merge", 14, "#CECBF6", "#534AB7", "small"), ("Manual pop · line clear", 22, "#FAC775", "#BA7517", "medium"),
            ("Auto-pop", 32, "#F5C4B3", "#993C1D", "large + alarm")]
    o = ['<svg width="460" height="110" viewBox="0 0 460 110">']
    for i, (t, r, f, st, lab) in enumerate(data):
        cx = 70 + i * 155
        o.append(f'<circle cx="{cx}" cy="45" r="{r}" fill="{f}" stroke="{st}"/>')
        for a in range(8 if i == 2 else (6 if i == 1 else 4)):
            import math
            ang = a * 2 * math.pi / (8 if i == 2 else (6 if i == 1 else 4))
            x1, y1 = cx + math.cos(ang) * (r + 4), 45 + math.sin(ang) * (r + 4)
            x2, y2 = cx + math.cos(ang) * (r + 9 + i * 3), 45 + math.sin(ang) * (r + 9 + i * 3)
            o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{st}" stroke-width="1.4" stroke-linecap="round"/>')
        o.append(f'<text x="{cx}" y="49" text-anchor="middle" font-size="10" font-weight="600" fill="{st}">{lab}</text>')
        o.append(f'<text x="{cx}" y="102" text-anchor="middle" font-size="11" fill="{INK}">{t}</text>')
    o.append("</svg>")
    return "".join(o)


def ramp_html():
    seg = [("0–1 min", "Merging and eggs", "#CECBF6"), ("1–2 min", "Minis, one door", "#FAC775"),
           ("2–4 min", "Doors open and close", "#C0DD97"), ("4+ min", "Panic, rolling stone", "#F5C4B3")]
    return '<div class="ramp">' + "".join(
        f'<div class="rseg"><div class="rbar" style="background:{c}"></div><div class="rt">{t}</div><div class="rs">{s}</div></div>'
        for t, s, c in seg) + "</div>"


def legend_html():
    k = 1.25
    def box(inner, w=34, h=34):
        return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{inner}</svg>'
    items = [
        (box(cell_block(5, 5, 24, "P") + f'<text x="17" y="21" text-anchor="middle" font-size="11" font-weight="600" fill="{INK}">4</text>'), "Body and its cell count"),
        (box(cell_block(5, 5, 24, "p")), "Block with a finished egg"),
        (box(cell_block(5, 5, 24, "P") + f'<rect x="3" y="3" width="28" height="28" rx="6" fill="none" stroke="{CLOSING}" stroke-width="2.5"/>'), "Ready to pop (glows)"),
        (box(cell_block(5, 5, 24, "D")), "Debris (look to be decided)"),
        (box(cell_block(5, 5, 24, "S")), "Stone"),
        (box(mini(17, 16, k)), "Mini, calm"),
        (box(mini(17, 16, k, "panic")), "Mini, panicked"),
        (box(mini(15, 18, k, "sleep")), "Mini, sleeping"),
        (box(mini(17, 17, k, "ball")), "Dying Mini, rolling"),
        (box(f'<rect x="8" y="3" width="6" height="28" rx="3" fill="{OPEN}"/><rect x="20" y="3" width="6" height="28" rx="3" fill="{CLOSING}"/>'), "Door open / closing"),
    ]
    return '<div class="legendgrid">' + "".join(f'<div class="lg">{svg}<span>{t}</span></div>' for svg, t in items) + "</div>"


# ---------------------------------------------------------------- content
def page(n, title, kicker, body):
    return (f'<section class="page"><div class="kicker">{kicker}</div><h1>{title}</h1>{body}'
            f'<div class="foot"><span>Minis · design decisions</span><span>{n}</span></div></section>')


def card(title, body, tone=""):
    return f'<div class="card {tone}"><h3>{title}</h3>{body}</div>'


pages = []
today = datetime.date.today().strftime("%d %B %Y")

# ---- cover
hero = board(["..........", "..........", "......mm..", "..xxz.AAA.", "..PPPPpAA.", ".DPPPPpAAB",
              "SSTTCCCCBB", "STTTCCCSBB"], s=42,
             doors=[("L", 1, "open"), ("R", 1, "closing", "3s")], grid=True)
pages.append(f'''<section class="page cover">
<div class="cv-top"><div class="kicker">Game design document</div>
<div class="cv-title">Minis</div>
<div class="cv-sub">A fast falling-block game where blocks merge, eggs hatch,<br>and tiny creatures climb your stack to escape.</div></div>
<div class="cv-hero">{hero}</div>
<div class="cv-meta"><div><b>What this is</b>Every design decision made so far, one idea per page, with pictures.</div>
<div><b>Status</b>Design phase. Rules marked <span class="tag test">to test</span> need real play to confirm.</div>
<div><b>Date</b>{today}</div></div>
</section>''')

# ---- 1 overview
loop = steps_html([("Place", "normal Tetris pieces"), ("Merge", "same cell count"), ("Eggs grow", "inside each body"),
                   ("Pop", "click, or it auto-pops"), ("Escape", "Minis climb to a door")],
                  "Repeat until the stack reaches the top. Points come only from Minis that escape.")
pages.append(page(2, "The game in one page", "Overview", f'''
<p class="lead">You stack falling pieces like in Tetris. Touching blocks with the same number of cells <b>merge</b>.
Every block slowly fills with <b>eggs</b>. When you <b>pop</b> a block, its eggs hatch into <b>Minis</b>, tiny creatures
that try to climb your stack and leave through a door on the wall. Escaped Minis are your score.</p>
<h2>Core loop</h2>{loop}
<h2>Pillars</h2>
<div class="grid3">
{card("Fast and stressful", "<p>Many small timers run at once: eggs, Minis, doors. The pressure is the point, but every timer must be easy to read.</p>")}
{card("Merge to survive", "<p>Merging keeps blocks alive, unlocks pops and rescues leftovers. One action, three reasons.</p>")}
{card("Every shortcut costs", "<p>Popping early, waiting for an auto-pop, using the elevator trick: each choice saves you now and costs you later.</p>")}
</div>
<h2>Platform</h2>
<p>PC first. <span class="key">←</span> <span class="key">→</span> move, <span class="key">↑</span> rotate, <span class="key">↓</span> soft drop,
<span class="key">Space</span> hard drop, <span class="key">P</span> pause, <b>mouse click</b> to pop. A touch version may come later.
Endless, with no win: you play for a high score.</p>
<h2>What you see on the board</h2>{legend_html()}'''))

# ---- 2 pieces & merging
tl = board(["......", "......", "......", "PPP...", ".PC...", ".CCC.."], s=22, labels=[(3, 0, "4"), (5, 1, "4")])
tl2 = board(["......", "......", "......", "PPP...", ".PP...", ".PPP.."], s=22, labels=[(3, 0, "8")])
no = board(["......", "......", "......", "TTTT..", "PPPP..", "PPPP.."], s=22, labels=[(3, 0, "4"), (4, 0, "8")])
ch1 = board(["PP....", "PPAA..", "PPAA..", "PPTTTT"], s=22, labels=[(0, 0, "8"), (1, 2, "4"), (3, 2, "4")])
ch2 = board(["PP....", "PPPP..", "PPPP..", "PPPPPP"], s=22, labels=[(0, 0, "16")])
pages.append(page(3, "Pieces and merging", "Rules · 1", f'''
<p class="lead">The normal 7 Tetris pieces, 4 cells each. Color only tells pieces apart. Once a piece lands it becomes a
<b>body</b> that shows its cell count.</p>
<div class="pieces">{"".join(piece_icon(SH[k], SHCOL[k]) for k in "IOTSZLJ")}</div>
<h2>Same count merges, whatever the shape</h2>
<p>Two touching bodies with the <b>same cell count</b> become one body. The shape stays exactly as placed.</p>
{fig([(tl, "A T (4) touches an L (4)"), (tl2, "One body of 8", "good")])}
<h2>Like counting in binary</h2>
<p>A 4 next to an 8 does nothing: you need an equal partner. Merges chain, so one placement can trigger several.</p>
{fig([(no, "4 touching 8: no merge", "bad"), (ch1, "An O (4) lands on an I (4), next to an 8"), (ch2, "4+4 = 8, then 8+8 = 16", "good")])}
<div class="note">Merges give <b>no points</b>. Their job is to keep blocks alive and to unlock pops.</div>'''))

# ---- 3 eggs
order = board(["............", "............", "PPPP...CCCC.", "PPPP...CCCC.", "....TTTT....", "....TTTT...."], s=22, center=True,
              nums=["............", "............", "4321...1234.", "8765...5678.", "....3124....", "....7568...."])
m1 = board(["....", "TTTT", "pppP"], s=24, labels=[(1, 0, "4"), (2, 3, "4")])
m2 = board(["....", "pppP", "PPPP"], s=24, labels=[(1, 3, "8")])
pages.append(page(4, "Eggs", "Rules · 2", f'''
<p class="lead">Every body slowly fills with eggs, one cell at a time. A body that is all eggs hatches on its own.</p>
<h2>Fixed speed</h2><p>Every egg takes the same time, in every body. Bigger bodies simply have more cells to fill.</p>
<div class="fig">{bars_svg()}</div>
<h2>Order <span class="tag test">to test</span></h2>
<p>The top row fills first, then the next one down. Within a row, eggs start on the side <b>closest to the center of the
screen</b> and move toward the wall. A body across the center fills from its middle outward.</p>
{fig([(order,)], "Numbers show the order eggs appear. Left bodies fill toward the left wall, right bodies toward the right wall.", arrows=False)}
<h2>Merging keeps the eggs <span class="tag test">to test</span></h2>
<p>The eggs of both bodies add together and move to the <b>top</b> of the new body. The bigger body has more cells left
to fill, so it moves further from hatching: a 4 with 3 eggs (75%) plus a fresh 4 becomes an 8 with 3 eggs (37%).</p>
{fig([(m1, "4 with 3 eggs + fresh 4"), (m2, "8 with 3 eggs, on top", "good")])}'''))

# ---- 4 popping
pa = board(["ppPP"], s=22)
pb = board(["pppp", "PPPP"], s=22, ready=True)
pc = board(["pppp", "PPPP", "PPPP", "PPPP"], s=22)
pd = board(["pppp", "pppp", "PPPP", "PPPP"], s=22, ready=True)
l0 = board(["....", "pppp", "pppP", "BBBB"], s=22)
l1 = board(["....", "mmmm", "mmmP", "BBBB"], s=22)
l2 = board(["....", "xxxx", "xxxx", "BBBB"], s=22)
pages.append(page(5, "Popping", "Rules · 3", f'''
<p class="lead">Only <b>finished</b> eggs hatch. Every cell without a finished egg stays behind as a block.</p>
<h2>Manual pop: click a ready body <span class="tag test">to test</span></h2>
<p>A body is ready when it has <b>at least 4 finished eggs</b> and <b>at least half</b> of its cells are eggs.
A ready body glows. Only the egg cells hatch; the rest stays, with no eggs.</p>
{fig([(pa, "4 with 2 eggs: not yet", "bad"), (pb, "8 with 4 eggs: ready", "good"), (pc, "16 with 4: needs 8", "bad"), (pd, "16 with 8: ready", "good")], arrows=False)}
<p class="small">Because eggs sit on top, a pop removes the top of a body and leaves its base: you can't dig down by popping.
A single piece only reaches 4 eggs when it is full, so manual pops always need a merge first.</p>
<h2>Auto-pop and panic</h2>
<p>When a body is all eggs, it hatches by itself. Those Minis are <b>panicked</b>: faster, but they live only half as long.
Minis from a manual pop are <b>calm</b>. Both score the same.</p>
<h2>The last-egg gamble</h2>
{fig([(l0, "8 with 7 eggs"), (l1, "Click now: 7 calm, 1 leftover"), (l2, "Wait: 8 panicked")])}
<p class="small">Clicking just before the last egg avoids panic, but leaves a 1-cell piece of debris (next page).</p>'''))

# ---- 5 debris, stone, lines
lad = fig([(board(["pP", "PP"], s=26), "Normal: hatches by itself"), (board(["DD", ".."], s=26), "Debris: needs a merge or a line"),
           (board(["SS", ".."], s=26), "Stone: needs a line")])
db1 = board(["....", "....", "DD..", "BBBB"], s=22)
db2 = board(["....", "DD..", "DD..", "BBBB"], s=22)
db3 = board(["....", "TT..", "TT..", "BBBB"], s=22, labels=[(1, 0, "4")])
lc1 = board(["....", "ppP.", "BPBB"], s=22, row_hl=2)
lc2 = board(["....", "....", "DDD."], s=22)
pages.append(page(6, "Debris, stone and lines", "Rules · 4", f'''
<p class="lead">Every mistake leaves a slightly worse leftover. Three levels of "badness":</p>
{lad}
<h2>Debris: bodies under 4 cells <span class="tag test">to test</span></h2>
<p>Debris grows no eggs and never hatches. It still merges (1+1=2, 2+2=4, 3+3=6); once a body reaches 4 or more,
it starts growing eggs again. Otherwise only a line clear removes it.</p>
{fig([(db1, "Two leftover 2s"), (db2, "They touch"), (db3, "A 4: eggs start", "good")])}
<h2>Line clears</h2>
<p>A full row clears like in Tetris. It releases <b>no Minis</b>: lines are pure cleanup. They are the only way to remove
stone. A cut that leaves a part under 4 cells turns it into debris, and its eggs die.</p>
{fig([(lc1, "A line cuts a 4 with 2 eggs"), (lc2, "3 cells left: debris, eggs lost", "bad")])}
<div class="note">Stone falls like normal blocks, never merges and never hatches. How debris and stone look is still open
(they must differ by shape, not only by color).</div>'''))

# ---- 6 resolving
res = steps_html([("Lock", "piece lands"), ("Lines", "clear full rows"), ("Split", "small parts → debris"),
                  ("Fall", "bodies drop"), ("Merge", "equal counts")],
                 "Back to Lines while anything changed. Then Minis react and the next piece appears.")
f1 = board(["......", "......", "..AA..", "PPAA..", "BBBBBB", "TTT..."], s=22, row_hl=4)
f2 = board(["......", "......", "......", "..AA..", "PPAA..", "TTT..."], s=22)
pages.append(page(7, "Resolving a placement", "Rules · 5", f'''
<p class="lead">One placement can trigger lines, splits, falls and merges. They always happen in <b>one fixed order</b>,
repeated until nothing changes.</p>
{res}
<h2>Bodies fall as solid units</h2>
<p>After a clear or a pop, each body drops as one piece until it lands, instead of classic Tetris rows shifting down.
This allows chain reactions: a fall can complete another line.</p>
{fig([(f1, "A line clears under two bodies"), (f2, "Each falls as one piece", "good")])}
<h2>Input during a chain</h2>
<p>Keys and clicks pressed during a chain reaction wait until it finishes. They never apply halfway through.</p>'''))

# ---- 7 Minis movement
c1 = board(["....", "....", "..CC", "..CC"], s=24, minis=[(1.5, 2.3)])
c2 = board(["....", "....", "..CC", "..CC"], s=24, minis=[(1.75, 2.0)])
c3 = board(["....", "..m.", "..CC", "..CC"], s=24)
e1 = board(["......", "..AA..", "..AA..", "..m...", "CCCCCC"], s=22)
e2 = board(["......", "..m...", "..AA..", "..AA..", "CCCCCC"], s=22)
pages.append(page(8, "Minis: moving", "Minis · 1", f'''
<p class="lead">Minis walk on your blocks toward a door and turn around at walls. Their behavior is a small set of
states: walk, hop, climb, fall, lifted, knocked, sleeping, escaping, dying.</p>
<h2>Climbing</h2>
<p>A 1-cell step is a quick hop. A 2-cell step is slower: jump, hang on the edge, pull up. Anything taller blocks them.</p>
{fig([(c1, "Jump"), (c2, "Hang"), (c3, "Pull up")])}
<h2>Choosing a door</h2>
<p>Each Mini <b>picks a door once</b> (when it hatches, or when its door closes) and sticks to it, so it never paces in the
middle. When a door closes, Minis wait about 0.3 s before turning around.</p>
<h2>The elevator</h2>
<p>Minis can't be crushed by pieces: a piece that hits one lifts it on top. A real trick, with a cost: those extra
blocks fill space and get no time to hatch. Only exception: a Mini lifted with no room above dies.</p>
{fig([(e1, "A piece falls on a Mini"), (e2, "The Mini rides on top", "good")])}'''))

# ---- 8 Minis sleeping, dying
s1 = board(["......", "...PPP", "...PPP", "mmzPPP", "BBBBBB"], s=22)
s2 = board(["......", "...PPP", "..mPPP", "..zPPP", "BBBBBB"], s=22, minis=[(2.5, 1.5)])
s3 = board(["...mm.", "...PPP", "..SPPP", "..SPPP", "BBBBBB"], s=22)
r1 = board(["o.....", "TT.m..", "TTTCC.", "TTTCCB", "PPPPBB"], s=22, path=[(0, 0), (0, 2), (1, 2), (1, 3)])
r2 = board(["......", "TT....", "TTTCCm", "TTTCCB", "PPPPBB"], s=22, bump=(2, 5))
pages.append(page(9, "Minis: sleeping and dying", "Minis · 2", f'''
<h2>Sleeping Minis become stairs</h2>
<p>A Mini that makes no progress for about 2 s lies down and <b>sleeps</b>. Other Minis can climb on it, so a crowd slowly
builds its own living stair. If a path opens, the sleeper wakes up and walks again. If its time runs out while asleep,
it turns to <b>stone in place</b>, and the stair stays.</p>
{fig([(s1, "Stuck: it falls asleep"), (s2, "Others climb on top"), (s3, "Time runs out: stone steps", "good")])}
<h2>Dying while walking: the rolling ball</h2>
<p>A walking Mini whose time runs out curls into a ball and <b>rolls downhill</b>, then becomes stone where it stops.
Stones often fill holes (helping lines) but can also block a stair. The ball <b>knocks</b> any Mini in its path one level
down, unhurt.</p>
{fig([(r1, "The ball rolls toward a Mini"), (r2, "The Mini is knocked down", "bad")])}'''))

# ---- 9 exits
d1 = board(["........", "........", "........", "........", "........", ".....A..", "....TAA.", "..CCTTA.", ".PPCCBB.", "PPBBBBBB"],
           s=20, danger=1, doors=[("L", 2, "open"), ("R", 2, "closing", "3s")])
d2 = board(["........", "........", "........", "........", "..A.....", ".AA.....", ".ATT....", ".CCTT...", "PPCCBB..", "PPBBBBBB"],
           s=20, danger=1, doors=[("L", 2, "open"), ("R", 2, "closed")])
pages.append(page(10, "Exits", "Level", f'''
<p class="lead">Two doors, one on each wall, at about <b>three quarters</b> of the board height: close enough to the top
that building up to them is a real risk.</p>
{fig([(d1, "The right door is closing"), (d2, "Rebuild the stair toward the left")])}
<div class="legend"><span><i style="background:{OPEN}"></i>Open</span><span><i style="background:{CLOSING}"></i>Closing (countdown)</span>
<span><i style="background:#B4B2A9"></i>Closed</span><span><i style="background:{DANGER};opacity:.5"></i>Game-over zone</span></div>
<h2>Rules</h2>
<ul><li>Doors <b>open and close</b> on timers: sometimes both are open, sometimes only one.</li>
<li>A closing door always shows a <b>countdown</b>.</li>
<li>Both doors are <b>never closed</b> at the same time.</li>
<li>Moving exits mean you keep rebuilding your stairs in a new direction, which fits blocks that keep hatching away.</li></ul>
<div class="note">Open question: how long doors stay open, and how often both are open at once.</div>'''))

# ---- 10 score, feel, teaching
combo = board(["........", ".....mmm", "....PPPP", "...PPPPP", "BBBBBBBB"], s=22, doors=[("R", 0, "open")],
              labels=[(0, 5, "x1", "#3B6D11"), (0, 6, "x2", "#3B6D11"), (0, 7, "x3", "#3B6D11")])
pages.append(page(11, "Score, feel and pacing", "Run", f'''
<div class="two"><div>
<h2>Score</h2>
<p>Points come <b>only</b> from Minis that escape. Every Mini scores the same. Escapes less than 2.5 s apart raise a
<b>combo</b> multiplier.</p>
<h2>Game over</h2>
<p>When the stack reaches the top and a new piece can't spawn. Pieces fall faster the longer you survive. The best score
is saved.</p></div>
<div>{fig([(combo, "Escapes close together build a combo")], arrows=False)}</div></div>
<h2>Feedback strength</h2>
<p>Feedback matches how important the event is. Freeze frames stay under 0.15 s and never happen during a hard drop;
no more than 3 flashes per second.</p>
<div class="fig"><div class="frow">{tiers_svg()}</div></div>
<h2>Teaching the systems</h2>
<p>An endless run unlocks systems over the first minutes, so you never meet every timer at once.</p>
{ramp_html()}'''))

# ---- 11 open questions
pages.append(page(12, "Open questions and next steps", "Status", f'''
<div class="two"><div>
<h2>Still open</h2>
<ul class="qs">
<li><b>Piece order.</b> Fully random, or a "bag" (all 7 pieces once per 7, shuffled) so there are no long droughts?</li>
<li><b>Door rhythm.</b> How long doors stay open, and how often both are open.</li>
<li><b>Readability.</b> How debris, stone, panicked Minis, ready bodies and doors look; minimum sizes; showing Mini time by
their look instead of bars.</li>
<li><b>Pop charges.</b> Should merges also earn pops? (Parked.)</li></ul>
<h2>To test in play</h2>
{chips([("Pop rule: 4 eggs and half full", "test"), ("Merging keeps eggs", "test"), ("Egg order toward the walls", "test"),
        ("Debris under 4 cells", "test"), ("Any shape merges", "test")])}
</div><div>
<h2>Build plan</h2>
<p>One question per prototype, each with a short brief (question, keep-if, kill-if, time limit), played by someone who
didn't design it.</p>
<ol class="plan"><li><b>Is merge + eggs + popping fun on its own?</b></li>
<li><b>Do the Minis read clearly and feel fair?</b> One exit.</li>
<li><b>What door rhythm feels good?</b> Two doors, debris, rolling stone, the ball knock.</li></ol>
<h2>Parked ideas</h2>
<ul class="small"><li>Touch-screen version</li><li>Line clears releasing a Mini</li><li>Pops breaking nearby stone</li>
<li>Minis collecting items before leaving</li><li>Handmade levels with goals</li></ul>
</div></div>'''))

CSS = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Segoe UI Variable Text', 'Segoe UI', sans-serif; font-weight: 400; color: #33322E;
       font-size: 10.4pt; line-height: 1.55; -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff; }
.page { width: 210mm; height: 297mm; padding: 18mm 18mm 16mm; position: relative; overflow: hidden; page-break-after: always; }
.page:last-child { page-break-after: auto; }
.kicker { font-size: 8.5pt; letter-spacing: .12em; text-transform: uppercase; color: #8A877C; font-weight: 600; }
h1 { font-family: 'Segoe UI Variable Display', 'Segoe UI', sans-serif; font-weight: 400; font-size: 26pt; margin: 2mm 0 5mm; color: #2C2C2A; letter-spacing: -.01em; }
h2 { font-weight: 600; font-size: 11.5pt; color: #2C2C2A; margin: 6mm 0 1.5mm; }
h3 { font-weight: 600; font-size: 10.5pt; margin: 0 0 1mm; color: #2C2C2A; }
p { margin: 0 0 2mm; }
b { font-weight: 600; color: #2C2C2A; }
.lead { font-size: 11.6pt; line-height: 1.6; color: #3A3935; margin-bottom: 3mm; }
.small { font-size: 9.4pt; color: #5E5C55; }
.fig { background: #F7F6F2; border-radius: 4mm; padding: 4mm 5mm 3.5mm; margin: 2.5mm 0 3mm; }
.frow { display: flex; align-items: center; justify-content: center; gap: 4mm; flex-wrap: wrap; }
.fitem { display: flex; flex-direction: column; align-items: center; }
.sub { font-size: 8.6pt; color: #5E5C55; margin-top: 1.2mm; text-align: center; max-width: 56mm; line-height: 1.35; font-weight: 450; }
.sub.good { color: #3B6D11; } .sub.bad { color: #A32D2D; }
.cap { font-size: 8.6pt; color: #5E5C55; font-weight: 450; text-align: center; margin-top: 2mm; }
.arrow { display: flex; align-items: center; }
.note { background: #FAF3E2; border-radius: 3mm; padding: 3mm 4.5mm; font-size: 9.6pt; margin-top: 3mm; color: #5A4A2A; }
.tag { font-size: 7.6pt; font-weight: 600; letter-spacing: .03em; padding: .4mm 2mm; border-radius: 10mm; vertical-align: 2px; }
.tag.test { background: #EAF3DE; color: #3B6D11; }
.grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4mm; }
.card { background: #F7F6F2; border-radius: 4mm; padding: 4mm; font-size: 9.6pt; }
.card p { margin: 0; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; align-items: start; }
.key { display: inline-block; min-width: 6mm; text-align: center; padding: 0 1.6mm; border: .3mm solid #D6D3C9; border-bottom-width: .7mm;
       border-radius: 1.5mm; font-size: 8.6pt; font-weight: 400; background: #fff; }
.steps { display: flex; align-items: flex-start; justify-content: space-between; gap: 2mm; background: #F7F6F2; border-radius: 4mm; padding: 5mm 4mm 4mm; margin: 2mm 0 1mm; }
.step { display: flex; flex-direction: column; align-items: center; width: 27mm; text-align: center; }
.steps .arrow { padding-top: 2.6mm; }
.dot { width: 9mm; height: 9mm; border-radius: 50%; background: #E9E7FB; color: #534AB7; font-weight: 600; display: flex; align-items: center; justify-content: center; font-size: 10pt; }
.st { font-weight: 600; color: #2C2C2A; margin-top: 1.6mm; font-size: 10pt; }
.ss { font-size: 8.4pt; color: #5E5C55; line-height: 1.3; }
.loop { font-size: 9.2pt; color: #534AB7; margin: 1mm 0 2mm 2mm; }
.pieces { display: flex; gap: 6mm; align-items: center; background: #F7F6F2; border-radius: 4mm; padding: 4mm 6mm; justify-content: center; }
.legend { display: flex; gap: 6mm; font-size: 9pt; color: #6E6C64; justify-content: center; margin: -1mm 0 2mm; }
.legend i { display: inline-block; width: 3mm; height: 3mm; border-radius: .8mm; margin-right: 1.5mm; vertical-align: -.3mm; }
ul, ol { margin: 0 0 2mm; padding-left: 5mm; } li { margin-bottom: 1.2mm; }
.qs li { margin-bottom: 2.4mm; }
.plan li { margin-bottom: 2mm; }
.chips { display: flex; flex-wrap: wrap; gap: 2mm; }
.chip { font-size: 8.6pt; padding: 1mm 3mm; border-radius: 10mm; background: #F7F6F2; }
.chip.test { background: #EAF3DE; color: #27500A; }
.ramp { display: flex; gap: 1.5mm; margin-top: 2mm; }
.rseg { flex: 1; } .rbar { height: 4mm; border-radius: 1.5mm; }
.rt { font-weight: 600; font-size: 9.4pt; margin-top: 1.5mm; color: #2C2C2A; } .rs { font-size: 8.6pt; color: #6E6C64; }
.legendgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2mm 8mm; background: #F7F6F2; border-radius: 4mm; padding: 4mm 6mm; }
.lg { display: flex; align-items: center; gap: 3mm; font-size: 9.6pt; }
.foot { position: absolute; left: 18mm; right: 18mm; bottom: 9mm; display: flex; justify-content: space-between; font-size: 8pt; color: #ADAAA0; border-top: .25mm solid #ECEAE3; padding-top: 2mm; }
.cover { display: flex; flex-direction: column; }
.cv-top { margin-top: 8mm; }
.cv-title { font-family: 'Segoe UI Variable Display', 'Segoe UI', sans-serif; font-weight: 350; font-size: 64pt; line-height: 1; color: #2C2C2A; margin: 4mm 0 5mm; letter-spacing: -.02em; }
.cv-sub { font-size: 14pt; line-height: 1.5; color: #45433D; }
.cv-hero { flex: 1; display: flex; align-items: center; justify-content: center; }
.cv-meta { display: grid; grid-template-columns: 1.3fr 1.3fr .8fr; gap: 6mm; font-size: 9.4pt; color: #6E6C64; border-top: .25mm solid #ECEAE3; padding-top: 4mm; }
.cv-meta b { display: block; color: #2C2C2A; font-size: 8.4pt; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 1mm; }
"""

html = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Minis · Design decisions</title>
<style>{CSS}</style>
<script>if(location.hash.startsWith('#p')){{document.addEventListener('DOMContentLoaded',()=>{{const n=+location.hash.slice(2);
document.querySelectorAll('.page').forEach((p,i)=>{{if(i+1!==n)p.style.display='none';}});}});}}</script>
</head><body>{''.join(pages)}</body></html>"""

with open(OUT_HTML, "w", encoding="utf-8") as f:
    f.write(html)
print("pages:", len(pages), "->", OUT_HTML)

if "--no-pdf" not in sys.argv:
    chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    url = "file:///" + OUT_HTML.replace("\\", "/")
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--print-to-pdf-no-header",
                    f"--print-to-pdf={OUT_PDF}", url], check=True, capture_output=True)
    print("pdf ->", OUT_PDF, os.path.getsize(OUT_PDF), "bytes")
