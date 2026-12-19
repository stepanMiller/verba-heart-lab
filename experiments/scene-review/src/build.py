from pathlib import Path
import sys, base64, json
from mimetypes import guess_type
import re
root=Path(__file__).resolve().parents[1]
pub=root/'public'
def raw(path):return path.read_text('utf-8')
html=raw(root/'src/review.html').replace('/*CSS*/',raw(root/'src/base.css')).replace('/*SLIDES*/',raw(root/'src/slides.js')).replace('/*DATA*/[]',raw(pub/'data.json'))
(pub/'index.html').write_text(html,'utf-8')
if '--web' in sys.argv:quit()
assets={}
for d in ['assets','old']:
 for p in (pub/d).glob('*'):
  if p.suffix not in ('.webp','.mp4','.woff','.jpg','.png'): continue
  key=d+'/'+p.name
  data='data:'+guess_type(str(p))[0]+';base64,'+base64.b64encode(p.read_bytes()).decode()
  if p.suffix=='.woff':html=html.replace('"'+key+'"','"'+data+'"')
  else:assets[key]=data
html=html.replace('/*ASSETS*/{}',json.dumps(assets,ensure_ascii=False))
html=html.replace('</body>','<script type="text/plain" id="license">'+raw(pub/'assets/Cormorant-OFL.txt')+'\n'+raw(pub/'assets/Manrope-OFL.txt')+'</script></body>')
(root/'delivery/VERBA_Review.html').write_text(html,'utf-8')
print('html',len(html))
