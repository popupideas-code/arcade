"""Makes the private test page: a copy of the game with only Catch an Asteroid in it.
Usage: python3 tools/haul/page.py <output folder>"""
import pathlib, re, shutil, sys
root = pathlib.Path(__file__).resolve().parents[2]
src, out = root / 'soft-landing', pathlib.Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
html = (src / 'index.html').read_text()
html = re.sub(r'<title>.*?</title>', '<title>Catch an Asteroid</title>\n<meta name="claude:search" content="A playable 3D space mission for phones. You fly a space tug through a field of tumbling boulders, turn it as fast as a spinning asteroid near Earth, catch the rock in a giant inflatable bag and stop its spin with short thruster bursts. Has an optional race against the clock. You can also harpoon a piece of a comet and save its water. A test level of the game ExoFall. Shows its frame rate for testing.">', html, count=1, flags=re.S)
head = '''<script>window.SL_ONLY=["haul"];window.SL_BRAND={name:"ExoFall",logo:"brand/logo.webp",version:"Asteroid test"};
try{ if(!localStorage.getItem('softlanding.v1')) localStorage.setItem('softlanding.v1',JSON.stringify({seen:true,v6:1,v7:1,cfg:{voice:'off',budget:'off'}})); }catch(e){}
addEventListener('load',()=>setTimeout(()=>{ const c=s=>{ const b=document.querySelector(s); if(b) b.click(); }; c('[data-act=play]'); },500));</script>'''
html = re.sub(r'<head>', lambda m: '<head>' + head, html, count=1)
(out / 'index.html').write_text(html)
files = re.findall(r'<script src="([^"]+)"></script>', html) + ['lib/big-shoulders.woff2', 'lib/chime.mp3', 'music/title.mp3'] + [f'music/haul-{n}.mp3' for n in ('space', 'pulse', 'drums', 'ice')] + [f'img/{n}' for n in ('earth.jpg', 'clouds.jpg', 'moon-globe.webp', 'hadley-stars.bin', 'hadley-galaxy.webp', 'mars-rock.jpg', 'mars-soil.jpg')]
for f in files:
    (out / f).parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(src / f, out / f)
(out / 'brand').mkdir(exist_ok=True)
shutil.copy(root / 'ios/brand/logo.webp', out / 'brand/logo.webp')
print(*sorted(str(p.relative_to(out)) for p in out.rglob('*') if p.is_file()), sep='\n')
