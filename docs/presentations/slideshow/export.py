"""Exports the Minis slideshow from project/ into two files in docs/presentations/:

  Minis_Slideshow.html  - plays in any browser: arrow keys / space / click to move, F for fullscreen,
                          animations play as each slide arrives
  Minis_Slideshow.pdf   - one page per slide, in its finished (still) look

Run:  python docs/presentations/slideshow/export.py
(gen.py rebuilds project/ from scratch if you change the slides' content.)
"""
import json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.dirname(HERE)
PROJ = os.path.join(HERE, "project")
deck = json.load(open(os.path.join(PROJ, "deck.json"), encoding="utf-8"))
css = open(os.path.join(PROJ, "deck.css"), encoding="utf-8").read()
slides = [open(os.path.join(PROJ, "slides", f"{sid}.html"), encoding="utf-8").read() for sid in deck["order"]]
fonts = "".join(f'<link rel="stylesheet" href="{f["href"]}">' for f in deck["faces"].values() if "href" in f)
title = deck["title"]

PLAYER = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>%TITLE%</title>%FONTS%
<style>
html,body{margin:0;height:100%;background:#1E1D26;overflow:hidden}
#viewport{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
%CSS%
#viewport>section{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;display:none}
#viewport>section.on{display:flex}
section.in-next{animation:pushInNext 600ms cubic-bezier(.2,.7,.2,1) both}
section.in-prev{animation:pushInPrev 600ms cubic-bezier(.2,.7,.2,1) both}
@keyframes pushInNext{from{transform:translateX(100%)}to{transform:translateX(0)}}
@keyframes pushInPrev{from{transform:translateX(-100%)}to{transform:translateX(0)}}
aside{display:none}
#hud{position:fixed;right:16px;bottom:12px;font:14px system-ui,sans-serif;color:#9a98a8;user-select:none}
</style></head><body><div id="viewport">%SLIDES%</div><div id="hud"></div>
<script>
const S=[...document.querySelectorAll('#viewport>section')];let i=0;
const vp=document.getElementById('viewport'),hud=document.getElementById('hud');
function fit(){const k=Math.min(innerWidth/1920,innerHeight/1080);vp.style.transform=`translate(${(innerWidth-1920*k)/2}px,${(innerHeight-1080*k)/2}px) scale(${k})`;}
function show(n,dir){if(n<0||n>=S.length)return;S[i].classList.remove('on','in-next','in-prev');i=n;const s=S[i];
 s.classList.remove('in-next','in-prev');void s.offsetWidth;s.classList.add('on');if(dir)s.classList.add(dir>0?'in-next':'in-prev');
 hud.textContent=(i+1)+' / '+S.length+'   ← →  ·  F fullscreen';location.hash='slide-'+(i+1);}
addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();show(i+1,1)}
 else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();show(i-1,-1)}
 else if(e.key==='Home')show(0,-1);else if(e.key==='End')show(S.length-1,1);
 else if(e.key==='f'||e.key==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}});
addEventListener('click',e=>{e.clientX>innerWidth/2?show(i+1,1):show(i-1,-1)});
addEventListener('resize',fit);fit();
const m=location.hash.match(/slide-(\\d+)/);show(m?Math.min(S.length,+m[1])-1:0,0);
</script></body></html>"""

html = (PLAYER.replace("%TITLE%", title).replace("%FONTS%", fonts).replace("%CSS%", css)
        .replace("%SLIDES%", "".join(slides)))
out_html = os.path.join(DOCS, "Minis_Slideshow.html")
open(out_html, "w", encoding="utf-8").write(html)

PRINT = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>{title}</title>{fonts}
<style>@page{{size:1920px 1080px;margin:0}} html,body{{margin:0}}
section{{width:1920px;height:1080px;overflow:hidden;page-break-after:always;break-after:page}}
section:last-of-type{{page-break-after:auto}} aside{{display:none}}
{css}
*{{animation:none !important}}
body{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>{''.join(slides)}</body></html>"""
tmp = os.path.join(HERE, "_print.html")
open(tmp, "w", encoding="utf-8").write(PRINT)
out_pdf = os.path.join(DOCS, "Minis_Slideshow.pdf")
chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=4000",
                f"--print-to-pdf={out_pdf}", "file:///" + tmp.replace("\\", "/")], check=True, capture_output=True)
os.remove(tmp)
print("html ->", out_html)
print("pdf  ->", out_pdf, os.path.getsize(out_pdf), "bytes")
