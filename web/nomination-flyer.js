import {compactArt} from './asset-variants.js';
import {candidateDiagram} from './nomination-diagrams.js';
import {PERSONAS} from './engine.js';
import {CANDIDATE_ORDER,NOMINATION_COPY} from './nomination-copy.js';
import {HERO_STORIES} from './character-history.js';

// The paper, ink and surfaces are isolated from the game's global button styles.
const flyerCSS=`
:host{
 display:block;width:100%;height:100%;container:leaf / size;
 font:500 16px/1.26 Golos,sans-serif;word-break:normal;overflow-wrap:normal;hyphens:none;
 --serif:Corm,Cormorant,Georgia,serif;--sans:Golos,sans-serif;
 -webkit-text-size-adjust:100%;text-size-adjust:100%;
}
*{box-sizing:border-box}
h2,p{margin:0}
.poster{
 width:100%;height:100%;display:grid;grid-template-rows:minmax(0,1fr) min(55%,100cqw);
 position:relative;isolation:isolate;color:var(--ink);background:var(--bg);
 border:1px solid #dfb86c;text-rendering:optimizeLegibility;
 --key:color-mix(in srgb,var(--accent) 80%,transparent);--face:var(--serif)
}
.poster:after{
 content:'';position:absolute;inset:4px;pointer-events:none;border:1px solid #e9c57992;
 box-shadow:0 0 0 3px #041226b3,inset 0 0 0 1px #04122644
}
.corner{position:absolute;width:clamp(16px,3cqmin,28px);fill:#ffd489;z-index:1;filter:drop-shadow(0 1px 1px #281400)}
.corner:nth-of-type(1){top:7px;left:7px}
.corner:nth-of-type(2){top:7px;right:7px;transform:scaleX(-1)}
.corner:nth-of-type(3){bottom:7px;right:7px;transform:rotate(180deg)}
.corner:nth-of-type(4){bottom:7px;left:7px;transform:scaleY(-1)}
.picture,.copy{position:relative;isolation:isolate;min-width:0;min-height:0;display:grid}
.picture{
 container:portrait / size;place-items:center;overflow:hidden;
 background:repeating-linear-gradient(45deg,transparent 0 3px,#ffffff05 3px 4px),
  radial-gradient(ellipse at center,var(--bg),color-mix(in srgb,var(--bg) 75%,#000))
}
.picture:before{content:'';position:absolute;inset:4% 6%;border-block:3px double var(--key);opacity:.5}
.visual{
 position:relative;display:block;width:min(100cqh,100cqw);height:auto;aspect-ratio:1;
 box-shadow:0 0 0 1px var(--key),0 0 20px #0005
}
.signature,.series,.dateline{display:none}
.copy{
 container:print / size;grid-template-rows:minmax(0,1fr) auto;
 background:linear-gradient(120deg,#ffffff06,#00000008),var(--bg);
 border-top:1px solid var(--key);
}
.info,.story{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center}
.info{padding:1.5cqh 5.2cqw 1cqh;justify-content:space-evenly;gap:1.25cqh}
header{
 width:100%;display:flex;align-items:center;gap:3.4cqw;text-align:left;
 border-bottom:1px solid var(--key);padding-bottom:4cqh;
}
.headtype{flex:1;min-width:0}
.headtype small,.question{
 font:650 clamp(10px,min(3.35cqw,4cqh),16px)/1.15 var(--sans);
 color:var(--accent);letter-spacing:.13em;text-transform:uppercase
}
.headtype small{display:block;letter-spacing:.26em;margin:0 0 1.7cqh .35cqw}
h2{
 font:580 min(10.3cqw,7.5cqh)/.98 var(--face);letter-spacing:-.034em;
 color:var(--ink);text-wrap:balance
}
.mark{
 position:relative;display:grid;place-items:center;flex:none;aspect-ratio:1;
 width:min(23cqw,16cqh);border-radius:50%;overflow:hidden;
 background:var(--ink);color:var(--bg);box-shadow:0 0 0 1px var(--bg),0 0 0 2px var(--accent),0 1cqw 2cqw #10070075
}
.mark svg{width:77%;height:auto}
.mark i{position:absolute;inset:0;border-radius:50%;background-size:400% 400%;background-image:url('./assets/nomination/insignia.webp')}
.rule{
 font:560 clamp(14px,min(5.65cqw,5.28cqh),29px)/1.17 var(--face);
 letter-spacing:-.012em;text-align:center;text-wrap:balance;
}
.question{display:flex;width:100%;align-items:center;justify-content:center;gap:3cqw;text-align:center;text-wrap:balance}
.question:before,.question:after{
 content:'';flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--accent))
}
.question:after{transform:scaleX(-1)}
.graphic{
 display:block;width:min(100%,102cqh);height:auto;flex:none;
 font-family:var(--sans);letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums
}
.graphic text{white-space:pre}
.graphic .step{transform-box:fill-box;transform-origin:center}
.story{margin:0 5.2cqw;padding:4cqh 0 6cqh;gap:1.4cqh;border-top:1px solid var(--key)}
.story p{
 font:italic 560 clamp(13px,min(4.54cqw,4.97cqh),23px)/1.14 var(--serif);font-synthesis:style;
 letter-spacing:-.01em;text-align:center;text-wrap:balance;
}
.palace .story{padding-top:3cqh}
.palace .copy{
 background:repeating-linear-gradient(125deg,#d9e3ff02 0 1px,transparent 1px 3px),
  radial-gradient(ellipse at center,#0f234f,#071637 70%,#04102a)
}
.palace .graphic text{font:650 16px var(--sans)}
.palace .graphic text[y="32"]{font:700 21px var(--serif)}
.palace .graphic text[y="53"]{font-size:13px;fill:#d7e9bc}
.etch{width:98%;height:min(22cqw,16cqh);display:block;color:var(--accent)}
.palace .story p{font-size:clamp(13px,min(4.1cqw,5cqh),20px)}
:is(.rail,.field,.forward,.sprint,.mosaic,.docket,.radio,.bridge){--face:var(--sans)}
:is(.rail,.field,.forward,.sprint,.mosaic,.docket,.radio,.bridge) h2{
 font-size:min(7.3cqw,6.3cqh);font-weight:770;line-height:1.04
}
:is(.rail,.field,.forward,.sprint,.mosaic,.docket,.radio,.bridge) .rule{
 font-size:clamp(13px,min(4.45cqw,5cqh),24px);font-weight:510;line-height:1.22
}
:is(.forward,.sprint,.radio) h2{transform:skewX(-9deg);transform-origin:bottom;margin-inline-end:.35em}
:is(.forward,.sprint,.radio) .story{border-top:3px solid var(--accent)}
:is(.frost,.money) .copy{background:repeating-radial-gradient(ellipse at top right,transparent 0 8px,#165d6e0d 9px 10px),var(--bg)}
.lacquer .copy{background:radial-gradient(ellipse at 75% 22%,#12604154,transparent 70%),#00281c}
:is(.letter,.press) .copy{background:linear-gradient(137deg,transparent 80%,#8209210d 80% 83%,transparent 83%),var(--bg)}
:is(.marine,.mosaic) .copy{background-image:linear-gradient(#98c4da0b 1px,transparent 1px),linear-gradient(90deg,#98c4da0b 1px,transparent 1px);background-size:30px 30px}
.rail .story,.paper .story{border-top:3px double var(--accent)}
.docket .question{font-family:Courier,monospace}
@container leaf (orientation:landscape){
 .poster{grid-template-rows:100%;grid-template-columns:50.5% minmax(0,1fr)}
 .copy{border:0;border-left:1px solid var(--key)}
 .info{padding-top:var(--flyer-close-space,max(50px,7cqh))}
 .palace .story{padding-bottom:8cqh}
 .palace .etch{height:20cqw}
}
@container leaf (orientation:landscape) and (max-height:420px){
 .poster{grid-template-columns:min(44%,100cqh) minmax(0,1fr)}
 .info{padding-top:2.1cqh}
 header{padding-right:var(--flyer-close-space,40px);min-height:var(--flyer-close-space,46px)}
}
@container portrait (max-aspect-ratio:4/5){
 /* Extend the dark blue folds beneath the square print without stretching the face. */
 .palace .visual{
  position:absolute;top:5%;left:-17%;width:142%;box-shadow:none;
  mask-image:linear-gradient(transparent,#000 4% 61%,transparent 74%)
 }
 .palace .signature{
  display:block;position:absolute;inset:auto 0 10%;text-align:center;
  font:580 19cqw/1 var(--serif);letter-spacing:-.06em;
  color:#fff1cf;text-shadow:0 3px 8px #030918;white-space:nowrap;
 }
 .palace .picture:after{
  content:'';position:absolute;inset:43% 0 0;z-index:-1;
  background:linear-gradient(149deg,#081839 31%,#07142e 43%,#0b347c 54%,#081530 65%,#0c3780 76%,#05163f 89%);
 }
}
@container portrait (max-aspect-ratio:3/4) and (min-height:450px){
 .series,.dateline{
  position:absolute;display:flex;align-items:center;justify-content:center;
  left:6%;right:6%;height:calc(45cqh - 50cqw);gap:3cqw;color:var(--ink)
 }
 .series{top:5%;font:650 3.2cqw/1 var(--sans);text-transform:uppercase;letter-spacing:.13em}
 .series b{font:650 6cqw/1 var(--serif);color:var(--accent);letter-spacing:0;font-variant-numeric:lining-nums}
 .series:before,.series:after{content:'';flex:1;height:1px;background:var(--key)}
 .dateline{bottom:5%;font:610 4.65cqw/1.1 var(--serif);text-align:center;text-wrap:balance}
 .dateline:before,.dateline:after{content:'';width:1.6cqw;height:1.6cqw;transform:rotate(45deg);background:var(--accent)}
}
@container print (max-height:380px){
 .info{gap:1.15cqh}
 header{padding-bottom:2.5cqh}
 .headtype small{margin-bottom:1cqh;letter-spacing:.2em}
 .story,.palace .story{padding:2.5cqh 0 5.4cqh}
 .story p{font-size:clamp(13px,min(4.4cqw,4.95cqh),17px)}
 .palace .etch{height:14cqh}
}
@container print (max-height:286px){
 .info{padding-block:3px;gap:2px}
 header{padding-bottom:4px;gap:6px}
 .headtype small,.question{font-size:10px;letter-spacing:.1em}
 .question{gap:5px}
 .story,.palace .story{padding:5px 0 11px;gap:3px}
 .story p{font-size:13px;line-height:1.1}
 .graphic{width:min(97%,95cqh)}
 .palace .etch{height:12cqh}
}
@media (prefers-reduced-motion:no-preference){
 .graphic .step{animation:var(--flyer-motion,stamp .38s cubic-bezier(.16,.76,.17,1) backwards)}
 .graphic .step:nth-child(2){animation-delay:.11s}
 .graphic .step:nth-child(n+3){animation-delay:.21s}
 .mark:after{
  content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 32%,#ffedbc95 50%,transparent 68%);
  transform:translateX(120%);animation:var(--flyer-motion,glint .74s .08s backwards)
 }
}
@keyframes stamp{from{opacity:0;transform:translateY(4px)}}
@keyframes glint{from{transform:translateX(-120%)}}
`;

const flyerCorners='<svg aria-hidden="true" class="corner" viewBox="0 0 32 32"><path d="M1 31V1h30L7 3 3 7Zm5-25h10l-6 2-2 2-2 6Zm7 7-3-1 2-2Z"/></svg>'.repeat(4);

// A small line engraving on the Hermitage print, drawn in ink at any zoom level.
const winterPalace=`<svg class="etch" viewBox="0 0 372 77" fill="none" stroke="currentColor" aria-hidden="true">
 <defs>
  <linearGradient id="foil"><stop stop-color="#b18049"/><stop offset=".23" stop-color="#f2bc64"/><stop offset=".61" stop-color="#ffe2a0"/><stop offset="1" stop-color="#b38341"/></linearGradient>
  <pattern id="bays" width="12" height="44" patternUnits="userSpaceOnUse" y="29">
   <path stroke-width=".75" d="M1 4h10M1 6h10M2 9v32M10 9v32M1 9h3m4 0h3M3 19h6m-6 1h6m-6 10h6M1 32h10m-9 9h8M4 28v-6h4v6Zm0-11v-5q2-4 4 0v5Zm0 23v-5q2-4 4 0v5M6 22v6m0 7v5"/>
  </pattern>
  <g id="wing">
   <path stroke="none" fill="url(#bays)" d="M17 33h134v39H17z"/>
   <path stroke-width=".85" d="M14 33h37v-3h39v3h29v-4h30M19 29h27m10-4h29l4 4H52l4-4M122 25h24l3 3h-30Zm-104 9v36m36-37v37m38-38v38m-2-36v36m32-35v35M18 29v4m29-4v4m-26 2v37m25-37v37M17 70h132M28 34v-6l3-5 3 5v6m34-4v-5l3-6 3 6v5m54-1v-5l3-6 3 6v5M7 72h145M47 54h73M89 37h30"/>
  </g>
 </defs>
 <g stroke="url(#foil)">
  <use href="#wing"/><use href="#wing" transform="translate(372 0) scale(-1 1)"/>
  <path d="M2 73h368M27 75h319M143 72h86M148 70V27l3-5h11l3 5h42l3-5h11l3 5v43zm-1-42h78m-76 3h74m-76 3h78m-76 16h74m-74 3h74m-76-24 13-5 9-1 17-9 17 9 10 1 11 5m-61-4 23-8 23 8-46 .2ZM186 14V2l11 6-7 1-4-1"/>
  <path stroke-width=".9" d="M150 36h72m-70 2v30m4-30v30m4-30v30m4-30v30m4-30v30m36-30v30m4-30v30m4-30v30m4-30v30m4-30v30m-50 1V58q4-8 9 0v11m2 0V58q5-10 10 0v11m2 0V58q5-8 9 0v11m-32-21v-7q4-6 9 0v7zm11 0v-7q5-6 10 0v7zm12 0v-7q5-6 9 0v7z"/>
  <circle cx="186" cy="21" r="2.4"/>
 </g>
</svg>`;

const emblems={
arch:'<path d="M5 51V24a12 12 0 1 1 24 0v27m6 0V24a12 12 0 1 1 24 0v27M10 50V25a7 7 0 1 1 14 0v25m16 0V25a7 7 0 1 1 14 0v25M2 54h60M17 7v7M47 7v7M3 30h9m10 0h20m10 0h9"/>',
crystal:Array.from({length:6},(_,n)=>'<path transform="rotate('+60*n+' 32 32)" d="M32 3v29M25 9l7 7 7-7m-17 8 10 10 10-10M28 6l4-4 4 4"/>').join(''),
feather:'<path d="M5 59Q22 38 44 20M14 48Q13 7 59 5q-5 17-17 22l11-2q-6 10-19 10l9 1q-11 13-29 12Zm7-11-1-12m10 4 1-13m-7 25 12-2M5 53l4-3M44 9l-3 9"/>',
crown:'<path d="M8 9Q32 17 56 9v20q0 17-24 30Q8 46 8 29Z"/><path fill="currentColor" stroke="none" d="m15 22 9 5 8-11 8 11 9-5-5 15Q32 31 20 37Z"/><path d="M22 40q10-4 20 0"/>',
wheel:'<circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="3"/><path d="M3 23h13M5 29h9M8 35h6m-2 6h4m45-18H48m11 6h-9m6 6h-6m2 6h-4M32 19v26M19 32h26m-22-9 18 18m0-18L23 41"/>',
fold:'<path d="m4 14 55 17-55 19 8-18Z" fill="currentColor"/><path d="m12 32 43-1-32 6-7 13Z" stroke="var(--bg)" fill="var(--bg)"/><path d="M19 47v9l11-14"/>',
coin:'<circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="23" stroke-width="1"/><circle cx="32" cy="32" r="20" stroke-dasharray="1 3"/><path d="M28 46V19h8a7 7 0 1 1 0 14H23m0 6h15" stroke-width="3"/>',
ear:'<path stroke="none" fill="currentColor" d="m34 12 16-11v10L34 23Zm0 15 19-13v11L34 38Zm0 15 19-13v11L34 53Zm0 15 19-13v6L34 63ZM30 21 12 9v11l18 13Zm0 17L12 25v10l18 13Zm0 15L12 40v10l18 13Z"/>',
arrow:'<path d="m3 43 29-20-10-4L61 5 46 44l-5-11-32 22Z" stroke="none" fill="currentColor"/>',
compass:'<circle cx="32" cy="32" r="22"/><circle stroke-width=".8" cx="32" cy="32" r="26"/><path d="m32 1 5 26 26 5-26 5-5 26-5-26-26-5 26-5Z"/><path stroke="none" fill="currentColor" d="m32 1 5 26-5 5ZM1 32l26-5 5 5Zm31 31-5-26 5-5Zm31-31-26 5-5-5Z"/><path d="m15 15 7 7m27-7-7 7m-27 27 7-7m27 7-7-7"/>',
nib:'<path d="M6 57 16 24l23-7 9 9-7 23Z"/><path d="M6 57 26 37M35 14l16 16M41 14l10-10 10 10-10 10"/><circle cx="29" cy="34" r="4"/>',
two:'<path d="m7 29 16-20h35L42 29Zm0 26 16-20h35L42 55Z" fill="currentColor" stroke="none"/>',
orbit:'<g stroke-width="4.5"><circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="16"/><circle cx="32" cy="32" r="8"/></g>',
scales:'<path d="M32 7v43M10 17h44M6 56h52M22 50h20M6 36l8-19 8 19m20 0 8-19 8 19"/><path fill="currentColor" d="M5 36a9 9 0 0 0 18 0Zm36 0a9 9 0 0 0 18 0ZM32 4l4 4-4 4-4-4Z"/>',
waves:'<g stroke-width="4"><circle cx="32" cy="32" r="5" fill="currentColor"/><path d="M22 21q-10 11 0 22m20-22q10 11 0 22M16 14Q0 32 16 50m32-36q16 18 0 36M10 8q-19 24 0 48M54 8q19 24 0 48"/></g>',
span:'<path fill="currentColor" stroke="none" d="M4 39V28l20-12 2 4Zm56 0V28L40 16l-2 4Z"/><path d="M5 43h54M11 49h42m-35 6h28"/><circle cx="32" cy="32" r="7" stroke="none" fill="currentColor"/>'
};
export function candidateEmblem(hero){
 const index=CANDIDATE_ORDER.indexOf(hero);
 const x=(index%4)*100/3,y=Math.floor(index/4)*100/3;
 return '<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25">'+emblems[NOMINATION_COPY[hero].symbol]+'</svg><i aria-hidden="true" style="background-position:'+x+'% '+y+'%"></i>';
}

const NB='\u00a0';
function nice(s){
 return s.replace(/(^|\s)(в|и|а|к|ее|о|с|вы|за|на|при|по|не|из|под|для|у|он|ли|от|же|его|со|во|об|но|ваш|эти|как|два|или|до) /gi,'$1$2'+NB).replace(/(в|В) (\d{4}) году/g,'$1'+NB+'$2'+NB+'году').replace(/ (—|₽)/g,NB+'$1').replace(/(Чёрного|Чёрный) /g,'$1'+NB).replace(/(\d) (млн|млрд)/g,'$1'+NB+'$2').replace(/(Николае|Екатерины) II/g,'$1'+NB+'II');
}

export function flyerMarkup(id,lazy=false){
 if(!Object.hasOwn(NOMINATION_COPY,id))return '';
 const flyer=NOMINATION_COPY[id],hero=PERSONAS[id];
 const ink=['bg','ink','accent'].map(key=>'--'+key+':'+flyer[key]).join(';');
 const palace=id==='catherine';
 const issue=String(CANDIDATE_ORDER.indexOf(id)+1).padStart(2,'0');
 return `<article style="${ink}" class="poster ${flyer.theme}" data-id="${id}" aria-label="${hero.name}">
  <div class="picture" data-issue="№ ${issue}">
   <img class="visual" alt="${hero.name}" loading="${lazy?'lazy':'eager'}" decoding="async" draggable="false" src="${compactArt(`./assets/nomination/portraits/${id}.webp`)}">
   ${palace?'<span class="signature" aria-hidden="true">'+hero.name+'</span>':
    '<span class="series">Листовка <b>№ '+issue+'</b></span><span class="dateline">'+nice(HERO_STORIES[id].date.replace(': ',' · '))+'</span>'}
  </div>
  <div class="copy">
   <div class="info">
    <header>
     <div class="mark">${candidateEmblem(id)}</div>
     <div class="headtype"><small>Способность</small><h2>${hero.style}</h2></div>
    </header>
    <p class="rule">${nice(flyer.rule)}</p>
    <div class="question"><span>${flyer.trigger}</span></div>
    ${candidateDiagram(id)}
   </div>
   <div class="story" role="group" aria-label="Почему такая способность?">
    ${palace?winterPalace:''}
    <p>${nice(palace?flyer.why.replace(/\. .+$/,'.'):flyer.why)}</p>
   </div>
  </div>
  ${flyerCorners}
 </article>`;
}

// Only the folded collector’s print is lazy. A visible print must start
// decoding immediately, including when a player rapidly turns the page in WebKit.
// Keep this module importable by the game's server and headless rule tests.
if(typeof customElements!=='undefined'&&!customElements.get('candidate-flyer')){
 customElements.define('candidate-flyer',class extends HTMLElement{
  static get observedAttributes(){return ['hero'];}
  connectedCallback(){
   if(!this.shadowRoot)this.attachShadow({mode:'open'});
   this.render();
   this.sheet=this.closest('details.nom-art');
   if(this.sheet){
    this.sheet.addEventListener('toggle',this);
    this.sheet.addEventListener('keydown',this);
    this.syncFold();
   }
  }
  disconnectedCallback(){
   this.sheet?.removeEventListener('toggle',this);
   this.sheet?.removeEventListener('keydown',this);
  }
  handleEvent(event){
   if(event.type==='toggle')this.syncFold();
   // Only the close control remains visible while reading. Escape is handled by the ballot.
   if(this.sheet.open&&event.key==='Tab'&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
    event.preventDefault();
    this.sheet.querySelector('summary').focus({preventScroll:true});
   }
  }
  syncFold(){
   const summary=this.sheet.querySelector('summary'),hero=PERSONAS[this.getAttribute('hero')];
   if(!summary||!hero)return;
   summary.setAttribute('aria-label',(this.sheet.open?'Закрыть листовку · ':'Листовка · ')+hero.name);
   if(this.sheet.open){
    summary.removeAttribute('title');
    summary.focus({preventScroll:true});
   }else summary.title='Показать листовку';
  }
  attributeChangedCallback(name,previous,next){
   if(this.isConnected&&this.shadowRoot&&previous!==next)this.render();
  }
  render(){
   const hero=this.getAttribute('hero');
   if(this.shadowRoot.querySelector('.poster')?.dataset.id===hero)return;
   const lazy=!!this.closest('details:not([open])');
   this.shadowRoot.innerHTML='<style>'+flyerCSS+'</style>'+flyerMarkup(hero,lazy);
  }
 });
}
