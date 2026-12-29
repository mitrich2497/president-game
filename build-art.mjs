import fs from 'node:fs/promises';
import path from 'node:path';
import {CANDIDATE_ORDER} from './web/nomination-copy.js';
import sharp from 'sharp';
import {buildBoardArt} from './build-board-art.mjs';
import {narrowMenu,menuImage as menu,arrivalScenes} from './web/asset-variants.js';

// Only process illustrations used by the bundled client. The original masters
// remain available to the development server and previously cached clients.
const png=/\.\/assets\/[\w/-]+\.png\b/g;
const webp=url=>url.replace(/\.png$/,'.webp');
const compact=url=>url.replace('./assets/','./assets/compact/');
const crest='./assets/interface-v24/president-crest.png';
export function createDecorations(){
 // Keep full-size artwork for the album and generate smaller UI decorations on demand.
 const decorations=new Map();
 function decoration(src,width){
  const dest=compact(src.replace(/\.[^.]+$/,'.webp'));
  // Several screens share the same icons. Encode once, for the largest slot.
  const previous=decorations.get(dest);
  if(!previous||previous.width<width)decorations.set(dest,{src,width});
  return dest;
 }
 // These compactArt calls assemble the URL at runtime. Keep the full
 // paintings for the atlas, and emit the variants used in decision dialogs.
 for(const [file,width] of [
  ['design/black-swan.png',128],['design/court.png',448],
  ['design/infrastructure.png',384],['works/bridge.webp',1440],
  ['collection-decks/back-lawyer.webp',380]
 ])decoration('./assets/'+file,width);
 const sizes=new Map([
  ['nomination/ballot.jpg',864],['nomination/desk.jpg',1152],
  ['board-tiles/emerald-hide.webp',512],['board-tiles/golden-hour.webp',448],
  ['salon/itinerary.webp',768],['federal/crests.webp',896],
  ['edition/pause.webp',1152],['edition/pause-icons.webp',800],['edition/special-icons.webp',800],
  ['turn-scenes/kaliningrad.webp',1152],['turn-scenes/compass.webp',640]
 ]);
 const optimize=source=>source.replace(/\.\/assets\/([\w/-]+\.(?:png|webp|jpg))(?:\?(?:room|width)=(\d+))?/g,(original,file,width)=>{
  const size=width?Number(width):sizes.get(file);
  return size?decoration('./assets/'+file,size):original;
 });
 return {decorations,optimize};
}

export async function buildArt(dir,game,css,{decorations,optimize}=createDecorations()){
 const images=new Set([...(game+css).matchAll(png)].map(m=>m[0]));
 if(!images.has(menu)||!images.has(crest))throw Error('Missing start screen illustrations');
 const queue=[()=>buildBoardArt(dir)];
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
 const paintings={
  './assets/world-v40/objects.png':{width:768,quality:84},
  './assets/world-v40/prologue-mobile.png':{width:960,quality:80},
  './assets/world-v40/prologue-desktop.png':{quality:80},
  './assets/reference-v16/moscow-panorama.png':{width:1440,quality:83},
  './assets/reference-v30/yaroslavl-panorama.png':{width:1440,quality:83}
 };
 for(const src of images){
  const output=webp(src);
  if(src===crest)add(src,output,{width:368,quality:86});
  else if(src.startsWith('./assets/city-icons/')){
   add(src,output,{width:640});
   add(src,compact(output),{width:168,quality:84});
  }
  else add(src,output,paintings[src]);
  if(src.startsWith('./assets/portraits'))add(src,compact(output),{width:240,quality:92});
 }
 const mobileMenu=compact(webp(menu));
 add(menu,mobileMenu,{width:1152,quality:83});
 const avif=webp(menu).replace('.webp','.avif');
 add(menu,avif,{quality:61});
 add(menu,compact(avif),{width:1152,quality:57});
 css+='\n@media '+narrowMenu+'{:root{--menu-background:url("'+mobileMenu+'")}}';
 // Reuse the painting selected by <picture> on the following screens.
 const imageSet=(first,fallback)=>`image-set(url("${first}") type("image/avif"),url("${fallback}") type("image/webp"))`;
 css+=`\n@supports (background-image:image-set(url("a") type("image/avif"))){
   :root{--menu-background:${imageSet(avif,webp(menu))}}
   @media ${narrowMenu}{:root{--menu-background:${imageSet(compact(avif),mobileMenu)}}}
 }`;
 game=optimize(game);
 css=optimize(css);
 const book=path.join(dir,'history-book.css');
 await fs.writeFile(book,optimize(await fs.readFile(book,'utf8')));
 for(const [dest,{src,width}] of decorations)add(src,dest,{width,quality:84});
 for(const id of CANDIDATE_ORDER){
  const src='./assets/history/'+id+'.webp';
  add(src,compact(src),{width:420,quality:84});
  const flyer='./assets/nomination/portraits/'+id+'.webp';
  add(flyer,compact(flyer),{width:800,quality:85});
 }
 // Differentiate the small painted cells from the detailed atlas views.
 for(const name of await fs.readdir(path.join(dir,'assets/board-tiles'))){
  if(!/^(city|tile)-[\w-]+\.webp$/.test(name))continue;
  const src='./assets/board-tiles/'+name;
  add(src,compact(src),{width:256,quality:87});
 }
 // Share these panoramas between guides, city actions and airport arrivals.
 const panoramas=new Set(arrivalScenes);
 for(const folder of ['federal','edition']){
  for(const file of await fs.readdir(path.join(dir,'assets',folder))){
   if(file.endsWith('.webp')&&!/^(crests|pause|.*-icons)\./.test(file))panoramas.add('./assets/'+folder+'/'+file);
  }
 }
 for(const src of panoramas)add(src,compact(src),{width:1152,quality:82});
 // The prologue only samples this swatch from a full-size illustration.
 add('./assets/interface-v14/main-menu.png','./assets/compact/texture.webp',
     {extract:{left:200,top:845,width:240,height:65},quality:95});
 // Limit peak memory on small CI machines.
 const worker=async()=>{while(queue.length)await queue.pop()();};
 await Promise.all([worker(),worker(),worker()]);
 return {game:game.replace(png,webp),css:css.replace(png,webp),avif,mobileAvif:compact(avif),narrowMenu,crest:webp(crest)};
}
