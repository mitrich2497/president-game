import fs from 'node:fs/promises';
import path from 'node:path';
import {CANDIDATE_ORDER} from './web/nomination-copy.js';
import sharp from 'sharp';
import {narrowMenu,menuImage as menu,arrivalScenes} from './web/asset-variants.js';

// Only process illustrations used by the bundled client. The original masters
// remain available to the development server and previously cached clients.
const png=/\.\/assets\/[\w/-]+\.png\b/g;
const webp=url=>url.replace(/\.png$/,'.webp');
const compact=url=>url.replace('./assets/','./assets/compact/');
const crest='./assets/interface-v24/president-crest.png';
export async function buildArt(dir,game,css){
 const images=new Set([...(game+css).matchAll(png)].map(m=>m[0]));
 if(!images.has(menu)||!images.has(crest))throw Error('Missing start screen illustrations');
 const queue=[];
 function add(input,destination,options={}){
  queue.push(async()=>{
   const out=path.join(dir,destination);
   await fs.mkdir(path.dirname(out),{recursive:true});
   const img=sharp(path.join(dir,input));
   if(options.extract)img.extract(options.extract);
   if(options.width)img.resize({width:options.width,withoutEnlargement:true});
   if(destination.endsWith('.avif'))await img.avif({quality:options.quality,effort:5}).toFile(out);
   else await img.webp({quality:options.quality??90,alphaQuality:96,smartSubsample:true}).toFile(out);
  });
 }
 for(const src of images){
  const output=webp(src);
  if(src===crest)add(src,output,{width:412,quality:90});
  else if(src.startsWith('./assets/city-icons/'))add(src,output,{width:640});
  else add(src,output);
  if(src.startsWith('./assets/portraits'))add(src,compact(output),{width:240,quality:92});
 }
 const mobileMenu=compact(webp(menu));
 add(menu,mobileMenu,{width:1152,quality:83});
 const avif=webp(menu).replace('.webp','.avif');
 add(menu,avif,{quality:70});
 add(menu,compact(avif),{width:1152,quality:65});
 css+='\n@media '+narrowMenu+'{:root{--menu-background:url("'+mobileMenu+'")}}';
 // Reuse the painting selected by <picture> on the following screens.
 const imageSet=(first,fallback)=>`image-set(url("${first}") type("image/avif"),url("${fallback}") type("image/webp"))`;
 css+=`\n@supports (background-image:image-set(url("a") type("image/avif"))){
   :root{--menu-background:${imageSet(avif,webp(menu))}}
   @media ${narrowMenu}{:root{--menu-background:${imageSet(compact(avif),mobileMenu)}}}
 }`;
 // Only the lobby uses the miniature decorations. Keep the originals in the book and finale.
 css=css.replace(/(\.\/assets\/[\w/-]+\.(?:png|webp|jpg))\?room=(\d+)/g,(_,src,width)=>{
  const dest=compact(src.replace(/\.[^.]+$/,'.webp'));
  add(src,dest,{width:Number(width),quality:84});
  return dest;
 });
 for(const id of CANDIDATE_ORDER){
  const src='./assets/history/'+id+'.webp';
  add(src,compact(src),{width:420,quality:84});
 }
 // Differentiate the small painted cells from the detailed atlas views.
 for(const name of await fs.readdir(path.join(dir,'assets/board-tiles'))){
  if(!/^(city|tile)-[\w-]+\.webp$/.test(name))continue;
  const src='./assets/board-tiles/'+name;
  add(src,compact(src),{width:256,quality:87});
 }
 // Each spin fetches just the selected panorama, at a size suited to the dial.
 for(const src of new Set(arrivalScenes))add(src,compact(src),{width:1152,quality:82});
 // The prologue only samples this swatch from a full-size illustration.
 add('./assets/interface-v14/main-menu.png','./assets/compact/texture.webp',
     {extract:{left:200,top:845,width:240,height:65},quality:95});
 // Limit peak memory on small CI machines.
 const worker=async()=>{while(queue.length)await queue.pop()();};
 await Promise.all([worker(),worker(),worker()]);
 return {game:game.replace(png,webp),css:css.replace(png,webp),avif,mobileAvif:compact(avif),narrowMenu,crest:webp(crest)};
}
