// Create a review-only page with all original assets embedded, no network lookups.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const file=path=>fileURLToPath(new URL(path,import.meta.url));
const read=path=>readFileSync(file(path),'utf8');
const script=['models.mjs','topics.mjs','notes.mjs','review.mjs'].map(path=>read(path)
  .replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
  .replace(/'(\.{1,2}\/[^']+\.(png|webp))'/g,(_,path,ext)=>"'data:image/"+ext+";base64,"+readFileSync(file(path)).toString('base64')+"'");
const output=read('index.html')
  .replace('<link rel="stylesheet" href="./review.css">',()=>'<style>'+read('review.css')+'</style>')
  .replace('<script type="module" src="./review.mjs"></script>',()=>'<script type="module">\n'+script+'</script>');
writeFileSync(resolve(process.argv[2]||'preview.html'),output);

