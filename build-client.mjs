import fs from 'node:fs/promises';
import path from 'node:path';
import {build,transform} from 'esbuild';
import {buildArt} from './build-art.mjs';

// One atomic response for the VK frame. In particular a cold browser must
// not fetch the game module graph, CSS or even the SDK to notify its parent.
// Source files stay separate for local development and the test harness.
export async function buildClient(dir){
 const index=path.join(dir,'index.html');
 const html=await fs.readFile(index,'utf8');
 const styleLink=/<link rel="stylesheet" href="\.\/([^"]+)">/g;
 const sheets=Array.from(html.matchAll(styleLink),match=>fs.readFile(path.join(dir,match[1]),'utf8'));
 const bundle=async(name,format)=>{
  const result=await build({entryPoints:[path.join(dir,name)],bundle:true,format,define:{__COMPACT_ART__:'true'},
   platform:'browser',target:'es2020',minify:true,write:false,charset:'utf8',legalComments:'inline'});
  return result.outputFiles[0].text;
 };
 const [styles,boot,script]=await Promise.all([Promise.all(sheets),bundle('vk-start.js','iife'),bundle('app.js','esm')]);
 if(!styles.length||!html.includes('<script type="module" src="./app.js"></script>'))throw Error('Missing client entry');
 const {game,css:sourceCss,menu,mobileMenu,narrowMenu,crest}=await buildArt(dir,script,styles.join('\n'));
 const {code:css}=await transform(sourceCss,{loader:'css',minifyWhitespace:true,charset:'utf8',legalComments:'inline'});
 if(/<\/script/i.test(game+boot)||/<\/style/i.test(css))throw Error('Embedded source contains an unsafe end tag');
 const early=`<meta name="referrer" content="no-referrer">
<script>
if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key),configurable:true,writable:true});
${boot}
</script>`;
 // The frame can initialise immediately. Discover the artwork after styles,
 // keeping the HTML and controls ahead of the panorama on slow connections.
 const hints=`<link rel="preload" as="image" href="${mobileMenu}" media="${narrowMenu}" fetchpriority="low">
<link rel="preload" as="image" href="${menu}" media="not all and ${narrowMenu}" fetchpriority="low">
<link rel="preload" as="image" href="${crest}">
<link rel="preload" as="font" type="font/woff2" href="./assets/fonts/CormorantGaramond.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="./assets/fonts/GolosText.woff2" crossorigin>`;
 const page=html.replace(styleLink,'')
  .replace('<meta charset="utf-8">',tag=>tag+early)
  .replace('</head>',()=>'<style>'+css+'</style>'+hints+'</head>')
  .replace('<div id="app"></div>',()=>'<div id="app">'+loading+'</div>')
  .replace('<script type="module" src="./app.js"></script>',()=>'<script type="module">'+game+'</script>');
 await fs.writeFile(index,page);
 return page;
}

// The first real render replaces #app, including this status and retry button.
const loading=`<div id="launch-status" role="status" style="position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;text-align:center;background:radial-gradient(ellipse at center,#113f36,#031916);color:#f5dc9e">
<strong style="font:600 clamp(26px,6vw,48px) Georgia,serif;letter-spacing:.06em">ПРЕЗИДЕНТ</strong>
<span id="launch-message" style="color:#fff3d4">Открываем игру…</span>
<button hidden id="launch-retry" type="button" style="color:inherit;background:#0a4739;padding:12px 26px;border:1px solid #deb76d;border-radius:8px">Попробовать снова</button>
<script>
(()=>{
 const retry=()=>{const btn=document.getElementById('launch-retry');if(!btn)return;
  document.getElementById('launch-message').textContent='Не удалось открыть игру. Проверьте соединение и повторите попытку.';
  btn.hidden=false;btn.onclick=()=>location.reload();
 };
 const timeout=setTimeout(retry,12000);
 window.addEventListener('error',retry);
 window.addEventListener('load',()=>{
  clearTimeout(timeout);
  window.removeEventListener('error',retry);
  if(document.getElementById('launch-status'))retry();
 },{once:true});
})();
</script></div>`;
