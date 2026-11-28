import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const dist=path.join(root,'dist');
let html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
html=html.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g,(_,file)=>{
 const code=fs.readFileSync(path.join(dist,file.replace(/^\//,'')),'utf8').replace(/<\/script/gi,'<\\/script');
 return `<script type="module">${code}</script>`;
});
html=html.replace(/<link\b[^>]*\bhref="([^"]+\.css)"[^>]*>/g,(_,file)=>`<style>${fs.readFileSync(path.join(dist,file.replace(/^\//,'')),'utf8')}</style>`);
const notices=fs.readFileSync(path.join(root,'THIRD_PARTY_NOTICES.md'),'utf8')+'\n\n'+fs.readFileSync(path.join(root,'MAGIC_UI_LICENSE'),'utf8');
html=html.replace('</head>',`<!--\n${notices.replaceAll('--','—')}\n-->\n</head>`);
const target=path.join(root,'..','trajectory-ui.html');
fs.writeFileSync(target,html);
console.log(`Standalone UI: ${target} (${Buffer.byteLength(html)} bytes)`);
