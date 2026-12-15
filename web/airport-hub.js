// The same gate anchors are used when drawing, previewing and moving a pawn.
export const GATES={6:{x:465,y:558},42:{x:618,y:558},18:{x:465,y:724},30:{x:618,y:724}};
export const EXIT_GATES={7:18,19:30,31:42,43:6};

const metal = (name,colors,axis='x2="0" y2="1"') =>
 `<linearGradient id="hub-${name}" ${axis}>${colors.split(' ').map((color,i,row)=>
  `<stop offset="${i/(row.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;

function runway(kind,light,base){
 return `<g id="hub-${kind}-strip">
  <path d="M-39 4V97L0 131 39 97V4" fill="#041d18" stroke="#010d0b" stroke-width="10"/>
  <path d="M-39 4V97L0 131 39 97V4" fill="none" stroke="url(#hub-gold)" stroke-width="3"/>
  <path d="M-32 6V94L0 123 32 94V6" fill="${base}" fill-opacity=".29" stroke="#aa8848" stroke-width="1.7"/>
  ${[13,33].map(y=>[-22,22].map(x=>`<circle cx="${x}" cy="${y}" r="8" fill="${base}" opacity=".6"/><circle cx="${x}" cy="${y}" r="4" fill="#fffee6"/>`).join('')).join('')}
  <path d="M0 2V35" stroke="${light}" stroke-width="5.5" stroke-dasharray="11 8"/>
 </g>`;
}
const elements=`<defs>
 <clipPath id="hub-aperture"><circle cx="494" cy="480" r="407"/></clipPath>
 ${metal('gold','87460d fff3bc eab164 ffe9aa a35c1c 70350e f2af50 fff9cc b66b27','x1=".15" y1="0" x2=".85" y2="1"')}
 ${metal('ring','fff4b1 d79235 724318 ffe6a3 8c480e')}
 ${metal('face','245147 123731 02201b 02130f 092a25')}
 ${metal('type','ffffff fff0c7 fce8bb f1c06e')}
 ${metal('in','ffcb60 fff5bb fffff2 ffd367 e4821d')}
 ${metal('out','00ab99 bffff7 efffff 5dffde 079a8c')}
 ${runway('in','#ffe18e','#b77421')}
 ${runway('out','#82ffdd','#008d82')}
 <g id="hub-chevron">
  <path d="M-30 -2 0 18 30 -2 30 19 0 44 -30 19Z" stroke="#fff9d8" stroke-width="1.6"/>
  <path d="M-29 18 0 33 29 18 0 44Z" fill="#061613" opacity=".38"/>
  <path d="M-29 -1 0 19 29 -1 0 24Z" fill="#fffce0"/>
 </g>
 <radialGradient id="hub-halo"><stop stop-color="#fffae5"/><stop offset=".18" stop-color="#fff3bb" stop-opacity=".85"/><stop offset="1" stop-color="#ffa333" stop-opacity="0"/></radialGradient>
 <g id="hub-spark"><ellipse rx="36" ry="27" fill="url(#hub-halo)" opacity=".68"/><path d="M0 -18 2 -2 32 0 2 2 0 17 -2 2 -32 0 -2 -2Z" fill="#ffffdc"/></g>
 <g id="hub-medal">
  <circle r="71" fill="#051411"/><circle r="66" fill="url(#hub-gold)" stroke="url(#hub-ring)" stroke-width="2"/>
  <circle r="56" fill="url(#hub-face)" stroke="#442505" stroke-width="6"/><circle r="53" fill="none" stroke="url(#hub-ring)" stroke-width="4"/>
  <circle r="47" fill="none" stroke="#b6884b"/><use href="#hub-spark" transform="translate(-29 -57) scale(.6)"/>
 </g>
 <path id="hub-plaque" d="M-230 -52H230 Q230 -30 253 -30V30Q230 30 230 52H-230Q-230 30 -253 30V-30Q-230 -30 -230 -52Z"/>
</defs>`;

function strip(direction,transform){
 return `<g class="route-${direction}" transform="${transform}">
  <use href="#hub-${direction}-strip"/>
  <use class="runway-first" href="#hub-chevron" y="38" fill="url(#hub-${direction})"/>
  <use class="runway-last" href="#hub-chevron" y="77" fill="url(#hub-${direction})"/>
 </g>`;
}

function gate(number,index){
 const {x,y}=GATES[number];
 return `<g data-gate="${number}" transform="translate(${x} ${y}) scale(.278)">
  <g transform="rotate(${index*90})">
   ${strip('in','translate(0 -198) scale(1 .94)')}
   ${strip('out','translate(-78 0) rotate(90) scale(1 .94)')}
  </g>
  <use href="#hub-medal"/>
  <text y="21" font-size="65" text-anchor="middle" fill="url(#hub-type)">${number}</text>
 </g>`;
}

export const airportHub=`<g class="airport-hub" font-family="Times New Roman, serif" font-weight="700" aria-hidden="true">
 ${elements}
 <g transform="translate(404 498) scale(.278 .284)">
  <circle cx="494" cy="483" r="408" fill="#00100c"/>
  <image href="./assets/board-tiles/golden-hour.webp" clip-path="url(#hub-aperture)" x="20" y="10" width="960" height="960"/>
  <g class="hub-plaque" transform="translate(500 907) scale(.808 .95)">
   <use href="#hub-plaque" fill="url(#hub-gold)" stroke="#100f08" stroke-width="10"/>
   <use href="#hub-plaque" transform="scale(.97 .88)" fill="url(#hub-face)" stroke="url(#hub-ring)" stroke-width="4"/>
   <use href="#hub-plaque" transform="scale(.94 .77)" fill="none" stroke="url(#hub-gold)" stroke-width="1.6"/>
   <text y="21" font-size="62" text-anchor="middle" textLength="405" lengthAdjust="spacingAndGlyphs" fill="url(#hub-type)">АЭРОПОРТ</text>
   <use href="#hub-spark" transform="translate(-141 -50)"/>
  </g>
 </g>
 ${[6,42,30,18].map(gate).join('')}
</g>`;
