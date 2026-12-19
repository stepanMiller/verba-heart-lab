"""Update anatomical tracking data and build a portable, offline HTML copy."""
from pathlib import Path
import csv,json,re,base64
root=Path(__file__).resolve().parents[1]
player=root/'player'
standalone=root/'release'/'VERBA_Coronary_Flight.html'
standalone.parent.mkdir(exist_ok=True)
src=player/'index.html'
with (root/'intro'/'track.csv').open() as f:
    track=[[round(float(row[k]),1) for k in ('x','y')] for row in csv.DictReader(f)]
html=src.read_text(encoding="utf-8")
html=re.sub(r'const track=/\*TRACK\*/.*?;',lambda _: 'const track=/*TRACK*/'+json.dumps(track,separators=(',',':'))+';',html)
src.write_text(html,encoding='utf-8')
for path in ['idle.mp4','flight.mp4','flow.mp4','cover.jpg','fonts/sans.woff','fonts/roman.woff','fonts/italic.woff']:
    data=(player/path).read_bytes()
    mime={'mp4':'video/mp4','woff':'font/woff','jpg':'image/jpeg'}[path.split('.')[-1]]
    html=html.replace('"'+path+'"','"data:'+mime+';base64,'+base64.b64encode(data).decode('ascii')+'"')
licenses='\n'.join((player/'fonts'/name).read_text() for name in ['Manrope-OFL.txt','Cormorant-OFL.txt'])
html=html.replace('</body>','<script type="text/plain" id="font-licenses">\n'+licenses+'\n</script>\n</body>')
standalone.write_text(html,encoding='utf-8')
print(standalone,standalone.stat().st_size)
