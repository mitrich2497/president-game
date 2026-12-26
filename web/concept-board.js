import {builtArt,compactArt} from './asset-variants.js';
import {boardSheet,tileArt,slots,side,border,sheetWidth,sheetHeight} from './board-sheet.js';
import {airportHub} from './airport-hub.js';
import {TILES} from './data.js';
import {DISTRICT_PANELS} from './board-design.js';
import {DISTRICT_STYLE} from './emblems.js';
import {routeDefs, routeDirections, airportTransits} from './board-route.js';

const districts = {
 cfo:'ЦФО', pfo:'ПФО', skfo:'СКФО', yufo:'ЮФО', szfo:'СЗФО', ufo:'УФО', sfo:'СФО', dfo:'ДФО'
};
// Each painting includes a hand-painted border and divider. Crop the two
// halves independently inside those lines, then use a shared brass inlay
// for the visible seam and the boundary of both interactive triangles.
// Crops and plaques use source-image units, before scaling to board size.
const regionalPaintings = [
 {quadrant:'tl',width:264,height:277,crops:[[7,4,251,265],[4,8,245,262]],plaques:[[145,100,88,28,'#35170f'],[74,221,94,30,'#21152f']]},
 {quadrant:'tr',width:265,height:277,crops:[[1,4,253,263],[10,10,247,258]],plaques:[[28,97,96,29,'#21172e'],[94,222,102,28,'#102b18']]},
 {quadrant:'bl',width:264,height:276,crops:[[4,2,251,270],[15,10,244,262]],plaques:[[44,93,90,28,'#092635'],[117,228,90,28,'#2d1c0d']]},
 {quadrant:'br',width:273,height:276,crops:[[8,0,247,271],[10,11,239,261]],plaques:[[138,93,100,28,'#0e2039'],[60,228,100,30,'#142d18']]}
];
const wrappedNames = {
 'ЧЁРНЫЙ ЛЕБЕДЬ':['ЧЁРНЫЙ','ЛЕБЕДЬ'],
 'СУДЕБНОЕ СЛЕДСТВИЕ':['СУДЕБНОЕ','СЛЕДСТВИЕ'],
 'НИЖНИЙ НОВГОРОД':['НИЖНИЙ','НОВГОРОД']
};
// If the combined image is unavailable, fall back to the same small pictures
// used by the city and travel menus. Keep this choice across board redraws.
let useSheet=builtArt;
export function installBoardArtRecovery(root){
 if(!useSheet)return;
 root.addEventListener('error',({target})=>{
  if(target.id!=='board-cell-sheet')return;
  useSheet=false;
  for(const frame of root.querySelectorAll('svg[data-cell-art]')){
   const image=document.createElementNS(frame.namespaceURI,'image');
   for(const name of ['x','y','width','height','preserveAspectRatio'])image.setAttribute(name,frame.getAttribute(name));
   image.setAttribute('href',compactArt(`./assets/board-tiles/${frame.dataset.cellArt}.webp`));
   frame.replaceWith(image);
  }
 },true);
}
function boardPatina(){
 return `<defs>${routeDefs()}
 ${useSheet?`<image id="board-cell-sheet" href="${boardSheet}" width="${sheetWidth}" height="${sheetHeight}"/>`:''}
 <linearGradient id="board-brass" x2=".95" y2="1"><stop stop-color="#f8de9d"/><stop offset=".35" stop-color="#96703f"/><stop offset=".61" stop-color="#dab877"/><stop offset="1" stop-color="#6f4a2d"/></linearGradient>
 <linearGradient id="district-gold" x2="0" y2="1"><stop stop-color="#f8de9d"/><stop offset=".25" stop-color="#b07f45"/><stop offset=".55" stop-color="#ffeba8"/><stop offset=".86" stop-color="#a67132"/><stop offset="1" stop-color="#e1bf76"/></linearGradient>
 <radialGradient id="board-table" cx=".49" cy=".45" r=".75"><stop stop-color="#153830"/><stop offset="1" stop-color="#081c19"/></radialGradient>
 <radialGradient id="board-parchment" cx=".42" cy=".34" r=".73"><stop stop-color="#f1ddb1"/><stop offset=".56" stop-color="#d5bb86"/><stop offset="1" stop-color="#957443"/></radialGradient>
 <linearGradient id="board-caption" x2="0" y2="1"><stop stop-color="#264639"/><stop offset="1" stop-color="#071e1b"/></linearGradient>
 <linearGradient id="standard-silk" x2="1" y2=".05">
  <stop stop-color="#020e17" stop-opacity=".45"/><stop offset=".18" stop-color="#fffadf" stop-opacity=".16"/>
  <stop offset=".48" stop-color="#fff" stop-opacity=".32"/><stop offset=".8" stop-color="#fffadf" stop-opacity=".05"/>
  <stop offset="1" stop-color="#120c17" stop-opacity=".37"/>
 </linearGradient>
 <linearGradient id="board-illustration-shade" x2="0" y2="1"><stop stop-color="#061714" stop-opacity=".08"/><stop offset=".62" stop-color="#061714" stop-opacity="0"/><stop offset="1" stop-color="#061714" stop-opacity=".62"/></linearGradient>
</defs>`;
}

// In the original painting the right end of the anchor plaque merged with
// the diagonal. Refinish that tip in the same source coordinates as the art.
const anchorTip=`<defs>
 <linearGradient id="anchor-shadow" x2="0" y2="1">
  <stop stop-color="#061b2b" stop-opacity="0"/><stop offset=".09" stop-color="#061b2b"/>
  <stop offset=".91" stop-color="#092b46"/><stop offset="1" stop-color="#092b46" stop-opacity="0"/>
 </linearGradient>
</defs>
<path d="M118 84H153L163 97V134H118Z" fill="url(#anchor-shadow)"/>
<path d="M115 90H124Q138 90 138 104V112Q138 126 124 126H115" fill="#092635" stroke="url(#district-gold)" stroke-width="2.1"/>`;

function premiumDistricts(){
 return DISTRICT_PANELS.map(({x,y,w,h,diagonal,a,b},index)=>{
  const {quadrant,width,height,crops,plaques}=regionalPaintings[index];
  const ids=[districts[a],districts[b]];
  const down=diagonal==='down';
  const start=`${down?0:w},0`, end=`${down?w:0},${h}`;
  const points=[`${start} ${down?w:0},0 ${end}`,`${start} ${down?0:w},${h} ${end}`];
  const rim=`x="1.8" y="1.8" width="${w-3.6}" height="${h-3.6}" rx="7"`;
  const frame='district-'+quadrant;
  const art=ids.map((label,i)=>{
   const [left,top,pw,ph,color]=plaques[i];
   return `<g clip-path="url(#${frame}-${i})">
    <svg width="${w}" height="${h}" viewBox="${crops[i].join(' ')}" preserveAspectRatio="none">
     <image href="./assets/board-tiles/districts-${quadrant}.webp" width="${width}" height="${height}"/>
     ${label==='СЗФО'?anchorTip:''}
     <rect x="${left}" y="${top}" width="${pw}" height="${ph}" rx="5" fill="${color}"/>
     <text class="map-district-name" x="${left+pw/2}" y="${top+ph/2+7}" text-anchor="middle">${label}</text>
    </svg>
   </g>`;
  }).join('');
  return `<g class="painted-districts" transform="translate(${x} ${y})">
   <defs>
    <clipPath id="${frame}"><rect ${rim}/></clipPath>
    ${points.map((p,i)=>`<clipPath id="${frame}-${i}"><polygon points="${p}"/></clipPath>`).join('')}
   </defs>
   <g clip-path="url(#${frame})">
    <g pointer-events="none" aria-hidden="true">${art}</g>
    ${ids.map((district,i)=>`<polygon class="district-hit" data-district="${district}" points="${points[i]}" fill="transparent" pointer-events="fill" role="button" tabindex="0" aria-label="${DISTRICT_STYLE[district].name}: города округа"><title>${DISTRICT_STYLE[district].name}</title></polygon>`).join('')}
    <g pointer-events="none" aria-hidden="true">
     <path d="M${start} L${end}" stroke="#2a170b" stroke-opacity=".85" stroke-width="6"/>
     <path d="M${start} L${end}" stroke="url(#district-gold)" stroke-width="3.3"/>
    </g>
   </g>
   <rect ${rim} stroke="url(#board-brass)" stroke-width="2.8" fill="none" pointer-events="none"/>
  </g>`;
 }).join('');
}

function tilePainting(tile,w,h){
 const art=tileArt(tile);
 const city=tile.kind==='city',top=city?3:28,align=city?'xMidYMid':'xMidYMin';
 const frame=`x="2" y="${top}" width="${w-4}" height="${h-top-2}" preserveAspectRatio="${align} slice"`;
 if(!useSheet)return `<image href="${compactArt(`./assets/board-tiles/${art}.webp`)}" ${frame}/>`;
 const {left,top:y}=slots.get(art);
 return `<svg data-cell-art="${art}" ${frame} viewBox="${left+border} ${y+border} ${side} ${side}" overflow="hidden"><use href="#board-cell-sheet"/></svg>`;
}

function premiumTile(tile, rect, office){
 const {n,name,kind} = tile;
 const {w,h} = rect;
 const lines = wrappedNames[name] || [name];
 // Keep complete words inside the brass lip. A raised flag uses the first 30 units.
 const longLabel = lines.length === 1 && name.length >= (office ? 8 : 10);
 const captionSize = lines.length === 2 ? 13.5 : longLabel ? (office ? 13 : 14.5) : 16;
 const fit = longLabel ? ` textLength="${w-(office ? 40 : 12)}" lengthAdjust="spacingAndGlyphs"` : '';
 const labelX = office ? 76 : w/2;
 const labelText = lines.length===1 ? name : lines.map((line,i)=>`<tspan x="${labelX}" y="${13.25+i*12}"${office&&line.length>=8?' textLength="84" lengthAdjust="spacingAndGlyphs"':''}>${line}</tspan>`).join('');
 const illustration = kind === 'start'
  ? `<path d="M20 60h48V47l35 25-35 25V84H20Z" fill="url(#board-brass)" stroke="#ffedba" stroke-width="1.8" filter="drop-shadow(0 3px 3px #201611aa)"/>`
  : tilePainting(tile,w,h);
 return `<g class="painted-cell" data-art-kind="${kind}" transform="translate(${rect.x} ${rect.y})">
  <defs><clipPath id="board-tile-${n}"><rect x="2" y="2" width="${w-4}" height="${h-4}" rx="7"/></clipPath></defs>
  <g clip-path="url(#board-tile-${n})">
   <rect width="${w}" height="${h}" fill="url(#${kind==='start' ? 'board-parchment' : 'board-table'})"/>
   ${illustration}<rect width="${w}" height="${h}" fill="url(#board-illustration-shade)" opacity="${kind==='start' ? .3 : .8}"/>
   <rect x="2" y="2" width="${w-4}" height="26" fill="url(#board-caption)"/>
   <path d="M4 28h${w-8}" stroke="url(#board-brass)" stroke-width="1"/>
   <text class="map-cell-name" text-anchor="middle" x="${labelX}" y="20" font-size="${captionSize}"${fit}>${labelText}</text>
  </g>
  <rect x="1.8" y="1.8" width="${w-3.6}" height="${h-3.6}" rx="7" stroke="url(#board-brass)" stroke-width="2.8" fill="none"/>
  <rect x="${w-32}" y="${h-24}" width="26" height="18" rx="8" fill="#0b211a" stroke="#d4ae6a" stroke-width="1.15"/>
  <text class="map-cell-number" x="${w-19}" y="${h-10}" text-anchor="middle">${String(n).padStart(2,'0')}</text>
 </g>`;
}

function premiumAirport(active){
 return `<g class="airport-art" pointer-events="none">${airportHub}${airportTransits(active)}</g>`;
}

export function premiumBoard(rects,active=-1,regions={}){
 return `${boardPatina()}<rect x="25" y="117" width="1037" height="1047" fill="url(#board-table)" fill-opacity=".34"/>${premiumDistricts()}<g class="painted-cells" aria-hidden="true" pointer-events="none">${TILES.map(tile=>premiumTile(tile,rects[tile.n],regions[tile.n]?.level==='regional_office')).join('')}</g>${premiumAirport(active)}${routeDirections(rects,active)}<rect x="27" y="119" width="1033" height="1043" rx="8" fill="none" stroke="url(#board-brass)" stroke-width="3" pointer-events="none"/>`;
}
