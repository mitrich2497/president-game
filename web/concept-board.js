import {TILES} from './data.js';
import {DISTRICT_PANELS} from './board-design.js';
import {DISTRICT_STYLE} from './emblems.js';
import {routeDefs, routeDirections, airportTransits} from './board-route.js';

const districts = {
 cfo:'ЦФО', pfo:'ПФО', skfo:'СКФО', yufo:'ЮФО', szfo:'СЗФО', ufo:'УФО', sfo:'СФО', dfo:'ДФО'
};
// Each pair uses a small crop of the approved regional painting. The live
// labels sit inside the painted plaques, with district hit areas above them.
const regionalPaintings = [
 {quadrant:'tl',width:264,height:277,plaques:[[145,100,88,27,'#35170f'],[72,221,94,30,'#21152f']]},
 {quadrant:'tr',width:265,height:277,plaques:[[28,97,96,26,'#21172e'],[100,222,102,28,'#102b18']]},
 {quadrant:'bl',width:264,height:276,plaques:[[50,93,95,28,'#092635'],[117,228,90,28,'#2d1c0d']]},
 {quadrant:'br',width:273,height:276,plaques:[[138,93,100,28,'#0e2039'],[64,228,100,29,'#142d18']]}
];
const wrappedNames = {
 'ЧЁРНЫЙ ЛЕБЕДЬ':['ЧЁРНЫЙ','ЛЕБЕДЬ'],
 'СУДЕБНОЕ СЛЕДСТВИЕ':['СУДЕБНОЕ','СЛЕДСТВИЕ'],
 'НИЖНИЙ НОВГОРОД':['НИЖНИЙ','НОВГОРОД'],
 'САНКТ-ПЕТЕРБУРГ':['САНКТ-','ПЕТЕРБУРГ']
};
const airportLandscape = './assets/reference-v45/airport-terminal.jpg';
const airportShape = 'M541 524 656 642 541 762 426 642Z';

function boardPatina(){
 return `<defs>${routeDefs()}
 <linearGradient id="board-brass" x2=".95" y2="1"><stop stop-color="#f8de9d"/><stop offset=".35" stop-color="#96703f"/><stop offset=".61" stop-color="#dab877"/><stop offset="1" stop-color="#6f4a2d"/></linearGradient>
 <radialGradient id="board-table" cx=".49" cy=".45" r=".75"><stop stop-color="#153830"/><stop offset="1" stop-color="#081c19"/></radialGradient>
 <radialGradient id="board-parchment" cx=".42" cy=".34" r=".73"><stop stop-color="#f1ddb1"/><stop offset=".56" stop-color="#d5bb86"/><stop offset="1" stop-color="#957443"/></radialGradient>
 <linearGradient id="board-caption" x2="0" y2="1"><stop stop-color="#264639"/><stop offset="1" stop-color="#071e1b"/></linearGradient>
 <linearGradient id="board-illustration-shade" x2="0" y2="1"><stop stop-color="#061714" stop-opacity=".08"/><stop offset=".62" stop-color="#061714" stop-opacity="0"/><stop offset="1" stop-color="#061714" stop-opacity=".62"/></linearGradient>
 <clipPath id="board-airport-clip"><path d="${airportShape}"/></clipPath>
 <marker id="board-route-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M1 1 9 5 1 9Z" fill="#ffe1a0" stroke="#8e6a32" stroke-width=".35"/></marker>
 <marker id="board-route-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M1 1 9 5 1 9Z" fill="#60efda" stroke="#007e76" stroke-width=".35"/></marker></defs>`;
}

function premiumDistricts(){
 return DISTRICT_PANELS.map(({x,y,w,h,diagonal,a,b},index)=>{
  const {quadrant,width,height,plaques} = regionalPaintings[index];
  const ids = [districts[a],districts[b]];
  const points = diagonal === 'down'
   ? [`0,0 ${w},0 ${w},${h}`,`0,0 0,${h} ${w},${h}`]
   : [`0,0 ${w},0 0,${h}`,`${w},0 ${w},${h} 0,${h}`];
  return `<g class="painted-districts" transform="translate(${x} ${y})">
    <svg width="${w}" height="${h}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" pointer-events="none" aria-hidden="true">
     <image href="./assets/board-tiles/districts-${quadrant}.webp" width="${width}" height="${height}"/>
     ${plaques.map(([left,top,plateWidth,plateHeight,color],i)=>`<rect x="${left}" y="${top}" width="${plateWidth}" height="${plateHeight}" rx="5" fill="${color}" stroke="#e1bf6d33" stroke-width=".6"/><text class="map-district-name" x="${left+plateWidth/2}" y="${top+plateHeight-6}" text-anchor="middle">${ids[i]}</text>`).join('')}
    </svg>
    ${ids.map((district,i)=>`<polygon class="district-hit" data-district="${district}" points="${points[i]}" fill="transparent" role="button" tabindex="0" aria-label="${DISTRICT_STYLE[district].name}: города округа"><title>${DISTRICT_STYLE[district].name}</title></polygon>`).join('')}
   </g>`;
 }).join('');
}

function premiumTile(tile, rect, office){
 const {n,name,kind} = tile;
 const {w,h} = rect;
 const lines = wrappedNames[name] || [name];
 const captionSize = Math.min(16,(office ? 125 : 186)/Math.max(...lines.map(line=>line.length)));
 const city = kind === 'city';
 const art = city ? `city-${n}` : `tile-${kind}`;
 const artTop = city ? 3 : 28;
 const align = city ? 'xMidYMid' : 'xMidYMin';
 const labelX = office ? 74 : w/2;
 const captionY = lines.length===2 ? 12 : 20;
 const illustration = kind === 'start'
  ? `<path d="M20 60h48V47l35 25-35 25V84H20Z" fill="url(#board-brass)" stroke="#ffedba" stroke-width="1.8" filter="drop-shadow(0 3px 3px #201611aa)"/>`
  : `<image href="./assets/board-tiles/${art}.webp" x="2" y="${artTop}" width="${w-4}" height="${h-artTop-2}" preserveAspectRatio="${align} slice"/>`;
 return `<g class="painted-cell" data-art-kind="${kind}" transform="translate(${rect.x} ${rect.y})">
  <defs><clipPath id="board-tile-${n}"><rect x="2" y="2" width="${w-4}" height="${h-4}" rx="7"/></clipPath></defs>
  <g clip-path="url(#board-tile-${n})">
   <rect width="${w}" height="${h}" fill="url(#${kind==='start' ? 'board-parchment' : 'board-table'})"/>
   ${illustration}<rect width="${w}" height="${h}" fill="url(#board-illustration-shade)" opacity="${kind==='start' ? .3 : .8}"/>
   <rect x="2" y="2" width="${w-4}" height="26" fill="url(#board-caption)"/>
   <path d="M4 28h${w-8}" stroke="url(#board-brass)" stroke-width="1"/>
   <text class="map-cell-name" text-anchor="middle" font-size="${captionSize}">${lines.map((line,i)=>`<tspan x="${labelX}" y="${captionY+i*13}">${line}</tspan>`).join('')}</text>
  </g>
  <rect x="1.8" y="1.8" width="${w-3.6}" height="${h-3.6}" rx="7" stroke="url(#board-brass)" stroke-width="2.8" fill="none"/>
  <rect x="${w-32}" y="${h-24}" width="26" height="18" rx="8" fill="#0b211a" stroke="#d4ae6a" stroke-width="1.15"/>
  <text class="map-cell-number" x="${w-19}" y="${h-10}" text-anchor="middle">${String(n).padStart(2,'0')}</text>
 </g>`;
}

function premiumAirport(active){
 return `<g class="airport-art" pointer-events="none">
 <g clip-path="url(#board-airport-clip)">
  <image href="${airportLandscape}" x="426" y="524" width="230" height="238" preserveAspectRatio="xMidYMid slice"/>
  <rect x="426" y="524" width="230" height="238" fill="url(#board-illustration-shade)"/>
  <rect x="453" y="683" width="176" height="28" fill="url(#board-caption)" stroke="url(#board-brass)" stroke-width="1.4"/>
  <text x="541" y="702" text-anchor="middle" class="map-airport-name">АЭРОПОРТ</text>
 </g><path d="${airportShape}" fill="none" stroke="url(#board-brass)" stroke-width="5"/><path d="M541 533 647 642 541 753 435 642Z" fill="none" stroke="#ffe8b1" stroke-width="1.2" opacity=".77"/>
 <g fill="none" stroke-width="5"><path class="route-in" d="M465 502v36" stroke="#edc77e" marker-end="url(#board-route-in)"/><path class="route-out" d="M445 558h-32" stroke="#60efda" marker-end="url(#board-route-out)"/><path class="route-in" d="M680 558h-41" stroke="#edc77e" marker-end="url(#board-route-in)"/><path class="route-out" d="M618 537v-35" stroke="#60efda" marker-end="url(#board-route-out)"/><path class="route-in" d="M405 724h39" stroke="#edc77e" marker-end="url(#board-route-in)"/><path class="route-out" d="M465 745v33" stroke="#60efda" marker-end="url(#board-route-out)"/><path class="route-in" d="M618 778v-33" stroke="#edc77e" marker-end="url(#board-route-in)"/><path class="route-out" d="M639 724h40" stroke="#60efda" marker-end="url(#board-route-out)"/></g>
 ${[[465,558,6],[618,558,42],[465,724,18],[618,724,30]].map(([x,y,n])=>`<g transform="translate(${x} ${y})"><circle r="16" fill="#092721" stroke="#e8c073" stroke-width="1.8"/><text y="5" text-anchor="middle" class="map-cell-number">${n}</text></g>`).join('')}${airportTransits(active)}</g>`;
}

export function premiumBoard(rects,active=-1,regions={}){
 return `${boardPatina()}<rect x="25" y="117" width="1037" height="1047" fill="url(#board-table)"/>${premiumDistricts()}<g class="painted-cells" aria-hidden="true" pointer-events="none">${TILES.map(tile=>premiumTile(tile,rects[tile.n],regions[tile.n]?.level==='regional_office')).join('')}</g>${premiumAirport(active)}${routeDirections(rects,active)}<rect x="27" y="119" width="1033" height="1043" rx="8" fill="none" stroke="url(#board-brass)" stroke-width="3" pointer-events="none"/>`;
}
