import {CAMPAIGN_COLORS,presentationPlayerId} from './campaign-ui.js';
import {AIRPORTS,actionPlayerId,tileName} from './engine.js';
import {AVATAR_ASSETS} from './design-assets.js';

// All four runway numbers lead to one physical circle. Positions are computed
// from neighbouring pieces, never the absolute seat or total number of players.
// A tile has a title above, a flag to the left and counters along the bottom.
const atAirport=pos=>AIRPORTS.includes(pos);
const sameSpace=(a,b)=>a===b||(atAirport(a)&&atAirport(b));
// Deep versions of the six seat colours under the clear enamel.
const enamel=['#00b69f','#2388ed','#e8483a','#ed9709','#9a5bef','#a8c747'];
// This is a local display preference. It never travels in a room snapshot.
let chipStyle='cameo';
export const getChipStyle=()=>chipStyle;
export function setChipStyle(value){
 chipStyle=value==='mint'?'mint':'cameo';
 // Keep the SVG root and all controls in place, including any zoom and focus.
 if(typeof document==='undefined')return;
 for(const face of document.querySelectorAll('.board-svg .pawn.active .chip-face[data-chip-style]')){
  if(face.dataset.chipStyle===chipStyle)continue;
  const player={id:Number(face.closest('.pawn').dataset.player),persona:face.dataset.chipPersona};
  face.innerHTML=faceArt(player,true,face.dataset.detail==='compact',chipStyle);
  face.dataset.chipStyle=chipStyle;
 }
}
export function chipLayout(s,pos,id,rect){
 const ids=s?s.players.filter(p=>p.id===id||sameSpace(p.position,pos)).map(p=>p.id):[id];
 const count=ids.length,index=ids.indexOf(id),airport=atAirport(pos),owned=!!s?.regions[pos];
 const cols=count>=5?3:Math.min(2,count);
 const rows=Math.ceil(count/cols),row=Math.floor(index/cols);
 const across=Math.min(cols,count-row*cols);
 // Leave a clear title band and the bottom-right cell number even on
 // short tiles. Occupied cities also have a flag and income markers.
 const cx=airport?541:rect.x+(owned?(count===1?74:71):62);
 const cy=airport?642:rect.y+(owned?(count===1?64:63):count>=5?63:count>=3?64:66);
 const space=airport?[0,89,70,62,60,53,53]:owned?[0,61,38,28,28,25,25]:[0,68,48,31,31,29,29];
 const size=space[count],dx=size+(airport?4:3),dy=size+(owned?3:4);
 return {x:cx+(index%cols-(across-1)/2)*dx,y:cy+(row-(rows-1)/2)*dy,size,count};
}

// Engraved outer band. The reeding, enamel and lettering share a single
// set of dies across the board, even with six players on one space.
const facets=Array.from({length:4},(_,i)=>`<use href="#chip-cut" transform="rotate(${90*i})"/>`).join('');
const rays=Array.from({length:12},(_,i)=>`<use href="#chip-flute" transform="rotate(${30*i})"/>`).join('');
export const chipDefs=`<defs>
 <linearGradient id="chip-gold" x1=".07" y1=".16" x2=".93" y2=".84">
  <stop stop-color="#623311"/><stop offset=".09" stop-color="#ffe995"/><stop offset=".15" stop-color="#fffbe0"/>
  <stop offset=".22" stop-color="#e8ab4f"/><stop offset=".34" stop-color="#7a3d12"/><stop offset=".42" stop-color="#cd8538"/>
  <stop offset=".59" stop-color="#fff5c1"/><stop offset=".66" stop-color="#e5ae56"/><stop offset=".85" stop-color="#8b470f"/>
  <stop offset=".96" stop-color="#ffe398"/><stop offset="1" stop-color="#a15d28"/>
 </linearGradient>
 <linearGradient id="chip-lip" x2=".3" y2="1">
  <stop stop-color="#fffbd9"/><stop offset=".16" stop-color="#ffd176"/><stop offset=".37" stop-color="#98521f"/>
  <stop offset=".58" stop-color="#4b260c"/><stop offset=".83" stop-color="#ffcd74"/><stop offset=".94" stop-color="#824712"/><stop offset="1" stop-color="#ffce75"/>
 </linearGradient>
 <linearGradient id="chip-type" x1=".18" y1="0" x2=".44" y2="1">
  <stop stop-color="#ffffee"/><stop offset=".33" stop-color="#ffefaf"/><stop offset=".53" stop-color="#e7a850"/>
  <stop offset=".72" stop-color="#ffdf83"/><stop offset=".94" stop-color="#fff9c9"/><stop offset="1" stop-color="#e3a655"/>
 </linearGradient>
 <radialGradient id="chip-dome" cx=".42" cy=".24" r=".77" fx=".28" fy=".14">
  <stop stop-color="#fffdec" stop-opacity=".42"/><stop offset=".22" stop-color="#ffffff" stop-opacity="0"/>
  <stop offset=".57" stop-color="#010714" stop-opacity=".42"/><stop offset=".85" stop-color="#000416" stop-opacity=".62"/>
  <stop offset=".95" stop-color="#04040a" stop-opacity=".24"/><stop offset="1" stop-color="#040611" stop-opacity=".64"/>
 </radialGradient>
 <linearGradient id="chip-glass" x1=".22" y1="0" x2=".61" y2=".9">
  <stop stop-color="#fffeee" stop-opacity=".54"/><stop offset=".26" stop-color="#fff" stop-opacity=".06"/>
  <stop offset=".42" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#c8ffff" stop-opacity=".14"/>
 </linearGradient>
 <radialGradient id="chip-well">
  <stop offset=".58" stop-color="#081012" stop-opacity="0"/><stop offset=".93" stop-color="#241306" stop-opacity=".43"/>
  <stop offset="1" stop-color="#120805" stop-opacity=".92"/>
 </radialGradient>
 <radialGradient id="chip-glow">
  <stop offset=".52" stop-color="#fff0bc" stop-opacity=".86"/><stop offset=".7" stop-color="#ffc065" stop-opacity=".53"/>
  <stop offset="1" stop-color="#f9b746" stop-opacity="0"/>
 </radialGradient>
 <clipPath id="cameo-window"><circle r="38"/></clipPath>
 <clipPath id="mint-window"><circle r="47.4"/></clipPath>
 <filter id="cameo-bronze" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
  <feColorMatrix type="saturate" values="0"/>
  <feComponentTransfer>
   <feFuncR type="table" tableValues=".025 .115 .29 .51 .70 .88 1 1 1"/>
   <feFuncG type="table" tableValues=".058 .079 .155 .286 .453 .63 .808 .925 .988"/>
   <feFuncB type="table" tableValues=".06 .043 .065 .122 .20 .337 .494 .7 .87"/>
  </feComponentTransfer>
 </filter>
 <g id="chip-rim">
  <circle r="48.5" cy="2.5" fill="#41240f" stroke="#1b0d05" stroke-width="2"/>
  <circle r="48" cy="2" fill="none" stroke="url(#chip-gold)" stroke-width="2.4"/>
  <circle r="48.7" cy="-1" fill="url(#chip-gold)" stroke="url(#chip-lip)" stroke-width="1.6"/>
  <circle r="46.4" fill="#21180e" stroke="#461d08" stroke-width="1.3"/>
  <circle r="44.5" fill="currentColor"/>
  <circle r="44.5" fill="url(#chip-dome)"/>
  <circle r="41" fill="#001118" fill-opacity=".34" stroke="url(#chip-lip)" stroke-width="1.9"/>
 </g>
 <g id="chip-cut">
  <path d="M-4-42 0-47 4-42 0-36Z" fill="url(#chip-gold)" stroke="#331909" stroke-width=".6"/>
  <path d="M0-46 0-41 -3-42Z" fill="#fffee9"/>
  <path d="M0-41 3-42 0-37Z" fill="#a86224"/>
 </g>
 <g id="chip-flute" fill="none" stroke-width=".48">
  <path d="M0 0Q-6-25 0-38Q6-25 0 0M0 0Q1-26 10-36.5Q9-20 0 0" stroke="#080812" opacity=".48"/>
  <path d="M0 0Q-5.2-25 .65-37.4M0 0Q2-26 10.6-35.8" stroke="#fff6c6" opacity=".56"/>
 </g>
 <g id="chip-knurl">
  <circle r="43.1" fill="none" stroke="#0d0703" stroke-width="2.9" stroke-dasharray=".8 2.02" opacity=".82"/>
  <circle r="43.1" fill="none" stroke="url(#chip-gold)" stroke-width="2.7" stroke-dasharray="1.3 1.52" stroke-dashoffset="1.3"/>
  <circle r="40.2" stroke="url(#chip-lip)" fill="none" stroke-width="1.35"/>
  ${facets}
 </g>
 <g id="chip-enamel">
  <circle r="39.4" fill="currentColor"/>
  <circle r="39.4" fill="url(#chip-dome)"/>
  ${rays}
  <circle r="38" fill="none" stroke="url(#chip-gold)" stroke-width=".65"/>
  <circle r="33" fill="#000916" fill-opacity=".27" stroke="#ffeda1" stroke-opacity=".57" stroke-width=".48"/>
  <path d="M-35 0l5-3 4 3-4 3zm70 0-5-3-4 3 4 3z" fill="url(#chip-type)"/>
  <path d="M-36-8A37 37 0 0 1 28-24Q-6-32-36 4Z" fill="url(#chip-glass)"/>
 </g>
 <g id="chip-marker">
 <path d="M-12-47 0-52 12-47 0-36Z" stroke="#361e0f" stroke-width="2" stroke-linejoin="round" fill="url(#chip-gold)"/>
  <path d="M-10-47H0V-38Z" fill="#fffad0"/><path d="M10-47H0V-38Z" fill="#c07c26"/>
  <path d="M-8-47 0-51 8-47Z" fill="currentColor"/>
 </g>
 <g id="chip-sprig" stroke="#4c260c" stroke-width=".75" stroke-linejoin="round">
  <path d="M-11 42Q-39 34-42 7Q-35 32-11 39Z" fill="url(#chip-gold)"/>
  <path d="M-40 18Q-49 14-44 2Q-38 9-40 18M-35 26Q-46 24-46 15Q-39 15-35 26M-28 34Q-40 34-42 25Q-35 24-28 34M-17 40Q-28 46-36 35Q-23 34-17 40" fill="url(#chip-type)"/>
  <path d="M-39 20Q-39 13-33 10Q-32 17-39 20M-34 27Q-36 18-29 16Q-27 21-34 27M-28 33Q-32 26-24 21Q-22 28-28 33" fill="url(#chip-gold)"/>
 </g>
 <path id="chip-cartouche" d="M-25 25Q0 18 25 25L25 39 17 47 0 51-17 47-25 39Z"/>
 <g id="chip-seat">
  <use href="#chip-cartouche" fill="currentColor" stroke="#221307" stroke-width="4.5" stroke-linejoin="round"/>
  <use href="#chip-cartouche" fill="url(#chip-dome)" stroke="url(#chip-gold)" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M-22 27Q0 21 22 27L22 38 16 44 0 48-16 44-22 38Z" fill="#000d15" fill-opacity=".32" stroke="url(#chip-type)" stroke-width=".6"/>
  <path d="M-20 34l3-3 3 3-3 3zM20 34l-3-3-3 3 3 3z" fill="url(#chip-type)"/>
 </g>
</defs>`;

// [left, size, top] in the 76-unit aperture. Protect crowns and leave
// space in front of a turned face. Reuse the roster's cached artwork.
const framing={
 catherine_i:[-50,96],anna:[-49,98],kolchak:[-45,94],kerensky:[-44,94],khrushchev:[-47,94,-40],
 catherine:[-52,106],nicholas:[-48,105],lenin:[-51,103],elizabeth:[-52,104],brezhnev:[-51,100],stalin:[-50,100]
};

// Place the enamel number on the shoulder, away from the nose and chin.
const leftFacing=new Set(['nicholas','stalin','anna','stolypin','kerensky','witte','khrushchev','trotsky']);
function coin(p,compact,number){
 const offset=compact?22:24.4,side=leftFacing.has(p.persona)?offset:-offset;
 const badge=`translate(${side} ${offset})`;
 return `<g class="chip-cameo chip-mint" aria-hidden="true">
  <circle r="47.9" fill="#593509" stroke="url(#chip-lip)" stroke-width="1.4"/>
  <image href="./assets/mint/${p.persona}.webp" x="-47.6" y="-47.6" width="95.2" height="95.2" clip-path="url(#mint-window)"/>
  ${rimFlash}
 </g>
 <g class="badge-rim" transform="${badge} scale(${compact?1.22:1})">
  <circle r="15" fill="#200f06" stroke="#281402" stroke-width="1.4"/>
  <circle r="14.2" fill="currentColor" stroke="url(#chip-type)" stroke-width="1.75"/>
  <circle r="13" fill="url(#chip-dome)" stroke="#312311" stroke-width=".75"/>
 </g>
 <g class="chip-badge" transform="${badge} scale(${compact ? .44 : .37})">${number}</g>`;
}

const rimFlash=`<g class="chip-flash" fill="none" stroke-linecap="round">
 <path d="M-42-24A48 48 0 0 1 -8-47" stroke="#fffeda" stroke-width="1.7"/>
 <path d="M-39-28A48 48 0 0 1 -23-42" stroke="#fff" stroke-width="2.5"/>
</g>`;

function chipFace(p,current,compact,style){
 const number=`<text class="chip-index" text-anchor="middle" y="${compact?23:20}" font-size="${compact?65:59}">${p.id+1}</text>`;
 if(!current)return '<g class="chip-engraving"><use href="#chip-enamel"/><use href="#chip-knurl"/></g>'+number;
 if(style==='mint'&&Object.hasOwn(AVATAR_ASSETS,p.persona))return coin(p,compact,number);
 const [x,size,y=-38]=framing[p.persona]||[-47,94];
 return `<g class="chip-cameo" aria-hidden="true">
  <image href="${AVATAR_ASSETS[p.persona]}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMin slice" clip-path="url(#cameo-window)" filter="url(#cameo-bronze)"/>
  <circle r="38" fill="url(#chip-well)" stroke="url(#chip-type)" stroke-width="1.5"/>
  <g class="chip-engraving"><use href="#chip-knurl"/><use href="#chip-sprig"/><use href="#chip-sprig" transform="scale(-1 1)"/></g>
  <use class="chip-turn" href="#chip-marker"/>
  ${rimFlash}
 </g>
 <use class="badge-rim" href="#chip-seat" ${compact?'transform="translate(0 -11) scale(1.14 1.2)"':''}/>
 <g class="chip-badge" transform="translate(0 ${compact?31:35}) scale(${compact ? .5 : .427})">
  ${number}
 </g>`;
}

// The ledger can be opened from a saved campaign without any board in
// the page. Keep its paint servers independent of the live board's IDs.
function standaloneMedal(player,style,prefix){
 const art=chipDefs+'<use href="#chip-rim"/>'+chipFace(player,true,false,style);
 const local=art.replaceAll('id="','id="'+prefix).replaceAll('href="#','href="#'+prefix).replaceAll('url(#','url(#'+prefix);
 return `<svg aria-hidden="true" viewBox="-55 -55 110 110" style="color:${enamel[player.id]}">${local}</svg>`;
}
export function candidateMedal(player){
 return `<span class="portrait medal-portrait" aria-hidden="true">${standaloneMedal(player,chipStyle,'ledger-')}</span>`;
}
export function chipPreview(style,player={persona:'catherine',id:1}){
 const kind=style==='mint'?'mint':'cameo';
 return standaloneMedal(player,kind,'preview-'+kind+'-');
}
function faceArt(player,current,compact,style){
 const glow=current?'<circle class="chip-halo" r="69" fill="url(#chip-glow)"/>':'';
 return glow+'<use href="#chip-rim"/>'+chipFace(player,current,compact,style);
}

export function boardChips(s,rectFor,escape){
 const active=presentationPlayerId(s);
 // Paint the current seat last so its light stays visible during a crossing.
 return s.players.slice().sort((a,b)=>Number(a.id===active)-Number(b.id===active)).map(p=>{
  const at=chipLayout(s,p.position,p.id,rectFor(p.position)),color=CAMPAIGN_COLORS[p.id],current=p.id===active;
  const note=current?(s.phase==='finished'?', победитель':actionPlayerId(s)!==s.current?', принимает решение':', сейчас ходит'):'';
  const label=escape(p.name+' · '+tileName(p.position)+', фишка '+(p.id+1)+note);
  return `<g id="pawn-${p.id}" class="pawn ${current?'active':''}" data-action="candidate" data-player="${p.id}" role="button" tabindex="0" aria-label="${label}" style="transform:translate(${at.x}px,${at.y}px);--pawn-color:${color};color:${enamel[p.id]}" data-diameter="${at.size}">
   <g class="chip-scale" transform="scale(${at.size/100})">
    <circle class="chip-hit" r="${at.count===1?55:50}" fill="transparent"/>
    <g pointer-events="none" class="chip-face" data-detail="${at.count>=3?'compact':'full'}"${current?` data-chip-persona="${escape(p.persona)}" data-chip-style="${chipStyle}"`:''}>
     ${faceArt(p,current,at.count>=3,chipStyle)}
    </g>
   </g>
  </g>`;
 }).join('');
}

export const tableLights=`<g class="table-lights" fill="none" stroke-linecap="round" pointer-events="none" aria-hidden="true">
 <defs><rect id="lamp-rail" x="30.5" y="122.5" width="1026" height="1036" rx="15"/></defs>
 <use href="#lamp-rail" stroke="#201302" stroke-width="9"/>
 <use href="#lamp-rail" style="stroke:#955022;stroke-width:5.5;stroke-dasharray:.1 20.36"/>
 <use href="#lamp-rail" style="stroke:#ffdd8e;stroke-width:3.7;stroke-dasharray:.1 20.36"/>
 <use href="#lamp-rail" style="stroke:#ffffcf;stroke-width:2;stroke-dasharray:.1 20.36"/>
</g>`;

// Elliptical brass surround, inlaid wheel and a short chase of the footlights.
// The wheel here is trim only. The game still resolves the dice before drawing.
export const castingTray=`<svg class="casting-tray" aria-hidden="true" viewBox="0 0 600 300" preserveAspectRatio="none">
 <defs>
  <linearGradient id="tray-brass" x1="0" y1="0" x2=".94" y2=".37">${['66380f','ffa849','fff6b4','b05f26','ffdd84','fffac3','9e5519','edaf52','fff2bf','9b581e'].map((color,i)=>`<stop offset="${i/9}" stop-color="#${color}"/>`).join('')}</linearGradient>
  <radialGradient id="tray-pool"><stop stop-color="#2aa481" stop-opacity=".55"/><stop offset=".76" stop-color="#053a2b" stop-opacity=".45"/><stop offset=".94" stop-color="#04261e" stop-opacity=".85"/><stop offset="1" stop-color="#010c0c"/></radialGradient>
  <radialGradient id="tray-bulb"><stop stop-color="#ffd383"/><stop offset=".4" stop-color="#ffab37" stop-opacity=".5"/><stop offset="1" stop-color="#f4930c" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="300" cy="160" rx="284" ry="130" fill="#451d0a" stroke="url(#tray-brass)" stroke-width="5"/>
 <ellipse cx="300" cy="150" rx="285" ry="130" fill="#1d1208" stroke="url(#tray-brass)" stroke-width="9"/>
 <g transform="translate(300 150) scale(1 .458)">
  <g class="tray-rotor" fill="none" stroke-width="30">
   <circle r="261" stroke="#07171b"/>
   <circle r="261" stroke="#882c23" stroke-dasharray="39.05 39.05"/>
   <circle r="261" stroke="#0e8771" stroke-dasharray="39.05 371"/>
   <circle r="261" stroke="url(#tray-brass)" stroke-dasharray="3 36.05"/>
  </g>
 </g>
 <ellipse cx="300" cy="150" rx="246" ry="112" fill="url(#tray-pool)" stroke="url(#tray-brass)" stroke-width="4"/>
 <ellipse cx="300" cy="151" rx="229" ry="102" fill="none" stroke="#f6d780" stroke-dasharray="1 6" stroke-width="2" opacity=".58"/>
 ${Array.from({length:48},(_,i)=>{const angle=i*Math.PI/24;return `<g transform="translate(${(300+285*Math.cos(angle)).toFixed(1)} ${(150+130*Math.sin(angle)).toFixed(1)})">
  <circle r="3.5" fill="#65330e"/><circle class="tray-lamp" r="13" fill="url(#tray-bulb)" style="--lamp:${(i%8)*70}ms"/><circle r="2.5" fill="#fff4ba"/></g>`;}).join('')}
</svg>`;
