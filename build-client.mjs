import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {build,transform} from 'esbuild';
import {buildArt,createDecorations} from './build-art.mjs';

export async function buildClient(dir){
 // Neither the private design atlas nor a local network address belongs in
 // either of the two distribution copies (Pages and the room server).
 await Promise.all(['atelier.html','atelier.js','atelier.css','network-launch.json']
  .map(file=>fs.rm(path.join(dir,file),{force:true})));
 const index=path.join(dir,'index.html');
 const html=await fs.readFile(index,'utf8');
 const styleLink=/<link rel="stylesheet" href="\.\/([^"]+)">/g;
 const sheets=Array.from(html.matchAll(styleLink),match=>fs.readFile(path.join(dir,match[1]),'utf8'));
 const bundle=async(name,format,define={})=>{
  const result=await build({entryPoints:[path.join(dir,name)],bundle:true,format,define:{__COMPACT_ART__:'true',...define},
   platform:'browser',target:'es2020',minify:true,write:false,charset:'utf8',legalComments:'inline'});
  return result.outputFiles[0].text;
 };
 // Ship each on-demand view as a single module. This also lets a failed
 // request for the atlas data be retried without reloading the campaign.
 const art=createDecorations();
 const officeVersions=await Promise.all(['scene','atlas','deals'].map(async name=>{
  const file='office-'+name;
  const sheet=path.join(dir,file+'.css');
  const [code,source]=await Promise.all([bundle(file+'.js','esm'),fs.readFile(sheet,'utf8')]);
  // Match the warm-up URLs in the main bundle before computing the cache key.
  const css=art.optimize(source);
  await Promise.all([fs.writeFile(path.join(dir,file+'.js'),code),fs.writeFile(sheet,css)]);
  return [name,createHash('sha256').update(code).update(css).digest('hex').slice(0,16)];
 }));
 const versions={__OFFICE_VERSIONS__:JSON.stringify(Object.fromEntries(officeVersions))};
 const [styles,boot,script]=await Promise.all([Promise.all(sheets),bundle('vk-start.js','iife'),bundle('app.js','esm',versions)]);
 if(!styles.length||!html.includes('<script type="module" src="./app.js"></script>'))throw Error('Missing client entry');
 const {game,css:sourceCss,avif,mobileAvif,narrowMenu,crest}=await buildArt(dir,script,styles.join('\n'),art);
 const {code:css}=await transform(sourceCss,{loader:'css',minifyWhitespace:true,charset:'utf8',legalComments:'inline'});
 if(/<\/script/i.test(boot))throw Error('Unsafe end tag in VK bootstrap');
 // VK changes its launch parameters between visits. Give each payload
 // its own cache key, independent of vk_ts, signatures and seats.
 const output=async(name,source)=>{
  const version=createHash('sha256').update(source).digest('hex').slice(0,16);
  await fs.writeFile(path.join(dir,name),source);
  // Keep the module in the same directory as the page for import.meta.url,
  // relative artwork, and older VK tabs reloading after a release.
  return './'+name+'?v='+version;
 };
 const [scriptUrl,styleUrl]=await Promise.all([output('campaign.js',game),output('campaign.css',css)]);
 const early=`<meta name="referrer" content="no-referrer">
<script>
if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key),configurable:true,writable:true});
${boot}
</script>
<link id="campaign-code" rel="modulepreload" fetchpriority="high" href="${scriptUrl}">
<link rel="preload" as="style" fetchpriority="high" href="${styleUrl}">
<style>body{margin:0;background:#031916}body:not([data-screen]) #fullscreen-toggle{visibility:hidden}</style>`;
 const hints=`<link rel="preload" as="image" type="image/avif" href="${mobileAvif}" media="${narrowMenu}">
<link rel="preload" as="image" type="image/avif" href="${avif}" media="not all and ${narrowMenu}">
<link rel="preload" as="image" href="${crest}">
<link rel="preload" as="font" type="font/woff2" crossorigin href="./assets/fonts/CormorantGaramond-core.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="./assets/fonts/GolosText-core.woff2">`;
 const start=launcher(styleUrl,scriptUrl);
 // Let the browser select the right painting using the device viewport.
 // Start it and the two small font subsets while the app is in flight.
 const page=html.replace(styleLink,'')
  .replace('<meta charset="utf-8">',tag=>tag+early)
  .replace(/<meta name="viewport"[^>]*>/,tag=>tag+hints)
  .replace('<div id="app"></div>',()=>'<div id="app">'+loading+'</div>')
  .replace('<script type="module" src="./app.js"></script>',()=>start);
 await fs.writeFile(index,page);
 return page;
}

// The first real render replaces #app, including this status and retry button.
const loading=`<div id="launch-status" role="status" style="position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;text-align:center;background:radial-gradient(ellipse at center,#113f36,#031916);color:#f5dc9e">
<strong style="font:600 clamp(26px,6vw,48px) Georgia,serif;letter-spacing:.06em">ПРЕЗИДЕНТ</strong>
<span id="launch-message" style="color:#fff3d4">Открываем игру…</span>
<button hidden id="launch-retry" type="button" style="color:inherit;background:#0a4739;padding:12px 26px;border:1px solid #deb76d;border-radius:8px">Попробовать снова</button>
</div>`;

// WebKit can execute inline modules before a body stylesheet is ready.
// Attach both handlers before inserting the link and only start once styled.
function launcher(styleUrl,scriptUrl){
 return `<script>
(()=>{
 const status=document.getElementById('launch-status');
 const message=document.getElementById('launch-message');
 const button=document.getElementById('launch-retry');
 let timer;
 function wait(){
  button.hidden=true;
  message.textContent='Открываем игру…';
  timer=setTimeout(()=>failed(()=>location.reload()),12000);
 }
 function failed(again){
  clearTimeout(timer);
  if(!status.isConnected)return;
  message.textContent='Не удалось открыть игру. Проверьте соединение и повторите попытку.';
  button.hidden=false;
  button.onclick=()=>{wait();again()};
 }
 // Reload just the failed resource under a fresh URL. WebKit can remember
 // failed preloads, and a module that failed to fetch stays in the module map.
 const retryUrl=url=>url+'&retry='+Date.now();
 function start(url){
  import(url).then(()=>{
   clearTimeout(timer);
   if(status.isConnected)failed(()=>location.reload());
  },()=>failed(()=>start(retryUrl('${scriptUrl}'))));
 }
 function styles(url){
  const link=document.createElement('link');
  link.rel='stylesheet';
  link.href=url;
  link.onerror=()=>{
   link.remove();
   failed(()=>styles(retryUrl('${styleUrl}')));
  };
  link.onload=()=>start('${scriptUrl}');
  document.head.append(link);
 }
 wait();
 styles('${styleUrl}');
})();
</script>`;
}
