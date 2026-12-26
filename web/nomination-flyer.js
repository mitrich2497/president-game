import {compactArt} from './asset-variants.js';
import {candidateDiagram} from './nomination-diagrams.js';
import {PERSONAS} from './engine.js';
import {CANDIDATE_ORDER,NOMINATION_COPY} from './nomination-copy.js';

// The paper, ink and surfaces are isolated from the game's global button styles.
const flyerCSS=`
:host{display:block;width:100%;height:100%;font:16px/1.26 Golos,sans-serif;--noise:url('data:image/svg+xml,%3Csvg viewBox="0 0 170 170" width="170" height="170" xmlns="http://www.w3.org/2000/svg"%3E%3Cfilter id="f"%3E%3CfeTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" stitchTiles="stitch"/%3E%3C/filter%3E%3Cpath d="M0 0h170v170H0z" fill="white" filter="url(%23f)"/%3E%3C/svg%3E')}
*{box-sizing:border-box}
h2,p{margin:0}
.picture{width:100%;position:relative;display:grid;place-items:center;min-height:0;min-width:0}
.poster{width:100%;display:grid;grid-template-rows:auto minmax(0,1fr);aspect-ratio:100/177;container-type:inline-size;color:var(--ink);background:var(--bg);isolation:isolate;text-rendering:optimizeLegibility}
.visual{display:block;width:100%;aspect-ratio:1;object-fit:contain}
.copy{position:relative;display:grid;grid-template-rows:66% 34%;container-type:inline-size;isolation:isolate;min-width:0;min-height:0;border-top:.42cqw solid var(--accent);--space:5.5cqw;--size:7.8cqw;--ff:Corm,Georgia,serif;--wt:700;background:radial-gradient(ellipse at 68% 0%,#fff5b610,transparent 65%)}
.copy:after{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;background:var(--noise);opacity:.16;mix-blend-mode:overlay}
.info,.story{min-width:0;position:relative;display:flex;flex-direction:column;justify-content:center;padding-inline:var(--space);gap:1.55cqw}
.info{padding-block:2.1cqw;justify-content:space-evenly}
.story{gap:1.2cqw;justify-content:center;padding-block:1.9cqw 2.7cqw;background:var(--paper);color:var(--text);border-top:1px solid color-mix(in srgb,var(--accent) 45%,transparent)}
header{display:flex;align-items:center;gap:2.4cqw}
.headtype{min-width:0;flex:1}
.copy small,.question{font:700 2.84cqw/1.12 Golos,sans-serif;letter-spacing:.14em;text-transform:uppercase}
.copy small{display:block;color:var(--accent);margin-bottom:1.04cqw}
.copy h2{color:var(--ink);font:var(--wt) var(--size)/1.07 var(--ff);letter-spacing:-.03em;white-space:nowrap;display:block}
.mark{position:relative;display:grid;place-items:center;flex:none;width:13.6cqw;aspect-ratio:1;border-radius:50%;background:var(--ink);color:var(--bg);box-shadow:0 0 0 .22cqw var(--bg),0 0 0 .45cqw var(--accent),0 1cqw 1.5cqw #1007005e}
.mark svg{width:77%;height:auto}
.mark i{position:absolute;inset:0;border-radius:50%;background-size:400% 400%;background-image:url('./assets/nomination/insignia.webp')}
.mark .nom-glint{position:absolute;inset:0;overflow:hidden;border-radius:50%;pointer-events:none}
.mark .nom-light{position:absolute;inset:0;background:linear-gradient(90deg,transparent 34%,#fffcdd99 50%,transparent 66%)}
.graphic{display:block;width:100%;height:auto;flex:none;font-family:Golos,sans-serif;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums;background:linear-gradient(90deg,transparent 0%,var(--tone) 40% 60%,transparent 100%);border-block:1px solid var(--hairline)}
.info{--tone:color-mix(in srgb,var(--accent) 10%,transparent);--hairline:color-mix(in srgb,var(--accent) 48%,transparent)}
.graphic text{white-space:pre}
.graphic .step{transform-box:fill-box;transform-origin:center}

.copy p{font:450 3.99cqw/1.23 Golos,sans-serif;letter-spacing:-.012em;word-break:normal;overflow-wrap:normal;hyphens:none;text-wrap:pretty}
.question{display:flex;align-items:center;gap:2.6cqw;letter-spacing:.093em}
.question i{flex:1;height:1px;opacity:.65;background:currentColor}
.story p{font-weight:430;font-size:3.76cqw;line-height:1.21}
.band{position:absolute;height:1.15cqw;bottom:0;inset-inline:0;z-index:2;pointer-events:none;background:var(--accent)}
.palace .copy,.frost .copy,.lacquer .copy,.money .copy,.marine .copy{--space:6.25cqw}
:is(.palace,.frost,.lacquer,.money,.marine) .story{background:linear-gradient(140deg,#ffffff06,#00000008),var(--paper)}
:is(.palace,.frost,.lacquer,.money,.marine) .story:before{content:'';position:absolute;inset:0 2cqw 2cqw;opacity:.55;border:1px solid currentColor;border-top:none;pointer-events:none}
:is(.palace,.frost,.lacquer,.money,.marine) .info:before{content:'';position:absolute;inset:0 2cqw;opacity:.43;border-inline:1px solid var(--accent);pointer-events:none}
:is(.palace,.frost,.lacquer,.money,.marine) .question i{background:linear-gradient(90deg,currentColor,transparent);position:relative}
:is(.palace,.frost,.lacquer,.money,.marine) .question i:before{content:'';position:absolute;width:1.25cqw;height:1.25cqw;top:50%;transform:translateY(-50%) rotate(45deg);background:currentColor}
.lacquer .copy{background:radial-gradient(ellipse at 70% 22%,#12604154,transparent 60%),#00281c}
.lacquer .copy h2,.palace .copy h2{color:#ffdc99}
.lacquer .band,.palace .band,.marine .band,.letter .band{background:linear-gradient(110deg,#8f6428,#ffc26b,#fff3c1,#e8b264,#9b6435);height:.7cqw}
.frost .story{background:#f9f4e3}.frost .info{background:repeating-radial-gradient(ellipse at top right,transparent 0 10px,#0b73880c 10.5px 11px),linear-gradient(165deg,#e1f4ec,#bddce8)}
.letter .story{background:radial-gradient(ellipse at 75% 30%,#7d2024,#470711)}
.letter .info{background:linear-gradient(132deg,transparent 87%,#95342319 87% 90%,transparent 90%)}
.rail .copy,.field .copy,.forward .copy,.sprint .copy,.mosaic .copy,.docket .copy,.radio .copy,.bridge .copy{--size:6.34cqw;--ff:Golos,sans-serif;--wt:770}
.rail .copy h2,.forward .copy h2,.sprint .copy h2,.bridge .copy h2,.docket .copy h2,.radio .copy h2,.mosaic .copy h2{text-transform:uppercase;letter-spacing:-.045em}
.rail .copy{border-top:1.1cqw double var(--accent)}
.rail .story{border-top:.55cqw dashed #0d254599}
.rail .band{height:1.2cqw;background:linear-gradient(0deg,#0d2545 0 25%,#edd5a1 25% 60%,#0d2545 60%)}
.press .story{background:radial-gradient(ellipse at bottom left,#6e1d3b,transparent),#331024}
.press .info{background:radial-gradient(circle at 118% 100%,#c81a3617 0 23%,transparent 23%)}.press .band{height:1.4cqw;background:#c21833}
.money .info{background:repeating-radial-gradient(ellipse at -30% 120%,transparent 0 .9cqw,#3f86481c 1cqw 1.2cqw)}
.money .band{background:#365832}
.field .copy,.mosaic .copy,.bridge .copy{border-top:0}
.field .band{background:repeating-linear-gradient(-30deg,#f9ac24 0 5cqw,#123321 5cqw 10cqw,#ffe2a1 10cqw 11cqw)}
.forward .copy,.sprint .copy,.radio .copy{border:0}.forward h2,.sprint h2,.radio h2{transform:skewX(-11deg);transform-origin:bottom;max-width:99%}
.forward .question{color:#ff6644}
.forward .info{background:linear-gradient(155deg,#f3d9af 0 83%,#af180713 83%)}
.forward .band{background:linear-gradient(-34deg,#cf1f0c 0 31%,#f4debd 31% 33%,#cf1f0c 33% 35%,transparent 35%);height:2.5cqw}
.marine .info{background-image:linear-gradient(#98c4da0d 1px,transparent 1px),linear-gradient(90deg,#98c4da0d 1px,transparent 1px);background-size:7.5cqw 7.5cqw}
.paper .copy{border-top:1.2cqw double #211c15}.paper .info{background:linear-gradient(110deg,#2c1f1314,transparent)}.paper .band{height:1cqw;background:#1a110c}.paper .question{font-family:Golos,sans-serif}
.sprint .band{height:2cqw;background:repeating-linear-gradient(130deg,#ff5300 0 7cqw,#fff6e5 7cqw 8cqw)}
.sprint .copy small{color:#ffa35f}

.mosaic .info{background-image:linear-gradient(#ffe49e0a 1px,transparent 1px),linear-gradient(90deg,#ffe49e0a 1px,transparent 1px);background-size:3.5cqw 3.5cqw}
.mosaic .band{height:1.8cqw;background:linear-gradient(90deg,#003d3d 30%,#cc5118 30% 55%,#fcb620 55%)}
.docket .copy{--space:6.5cqw;border-top:0;border-left:1.8cqw solid #811d18}.docket .story{border-top:.4cqw solid #b23929}
.docket .band{background:#8c241a}.docket .copy small,.docket .question{font-family:Courier,monospace;font-size:3.36cqw}
.radio .band{background:repeating-radial-gradient(circle at 95% 0,#e13323 0 2cqw,#ffedcf 2cqw 4cqw);height:1cqw}
.bridge .info{background:radial-gradient(circle at 5% 110%,#ff74531f 0 18%,transparent 18%)}.bridge .band{background:linear-gradient(#e45239 35%,transparent 35% 60%,#003e40 60%)}
.palace .copy{--size:7.03cqw}
.forward .copy,.bridge .copy{--size:5.25cqw}
.docket .copy{--size:5.97cqw}
@media (orientation:portrait) and (max-height:740px) {
 .poster{height:100%;aspect-ratio:auto;grid-template-rows:minmax(0,1fr) 73cqw}
 .poster .picture{container-type:size;background:linear-gradient(90deg,#00000013,transparent 50%,#00000013),var(--bg)}
 .picture:before,.picture:after{position:absolute;content:'';top:3%;bottom:3%;width:1.2cqw;border-inline:1px solid var(--accent);opacity:.5}
 .picture:before{left:2cqw}.picture:after{right:2cqw}
 .poster .visual{height:min(100cqh,100cqw);width:min(100cqh,100cqw);z-index:1;box-shadow:0 0 0 1px var(--accent),0 0 16px #0005}
 .poster .copy{--space:5cqw}
 .poster .info{gap:1cqw;padding-block:1.6cqw}.poster .story{gap:1cqw;padding-block:1.5cqw 2.5cqw}
 .poster .copy p{line-height:1.19}
}
@media (orientation:portrait) and (max-height:640px) {
 .poster .copy{--space:4.6cqw}
 .poster .copy .story p{font-size:3.81cqw}
}
@media (orientation:landscape) and (max-height:610px) and (min-aspect-ratio:3/2){
 .poster{height:100%;aspect-ratio:auto;grid-template-rows:100%;grid-template-columns:46% 54%}
 .picture{background:linear-gradient(120deg,#00000008,#00000022);border-inline-end:1px solid var(--accent)}
 .picture:before,.picture:after{content:'';position:absolute;inset:2% 5% auto;height:1.1cqw;border-block:1px solid var(--accent);opacity:.58}
 .picture:after{inset:auto 5% 2%}
 .poster .copy{--space:5cqw;grid-template-rows:64% 36%;border-top:0}
 .poster .copy p{font-size:4.4cqw;line-height:1.24}
 .poster .story p{font-size:4.1cqw}
 .poster .story{gap:1.8cqw}
 .poster .copy small,.poster .question{font-size:3cqw}
}
/* At 16:9 there is slightly more room for text than for a wide portrait. */
@media (orientation:landscape) and (max-height:610px) and (min-aspect-ratio:3/2) and (max-aspect-ratio:2/1){
 .poster{grid-template-columns:40% 60%}
 .poster .copy p{font-size:4.19cqw}
 .poster .story p{font-size:3.98cqw}
}
`;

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
 return s.replace(/(^|\s)(в|и|а|к|ее|о|с|вы|за|на|при|по|не|из|под|для|у|он|ли|от|же|его|со|во|об|но|ваш|эти|как|два|или|до) /gi,'$1$2'+NB).replace(/(в|В) (\d{4}) году/g,'$1'+NB+'$2'+NB+'году').replace(/ (—|₽)/g,NB+'$1').replace(/(Чёрного|Чёрный) /g,'$1'+NB).replace(/(\d) (млн|млрд)/g,'$1'+NB+'$2').replace(/Николае II/g,'Николае'+NB+'II');
}

export function flyerMarkup(id,lazy=false){
 if(!Object.hasOwn(NOMINATION_COPY,id))return '';
 const flyer=NOMINATION_COPY[id],hero=PERSONAS[id];
 const ink=['bg','ink','paper','text','accent'].map(key=>'--'+key+':'+flyer[key]).join(';');
 const issue=String(CANDIDATE_ORDER.indexOf(id)+1).padStart(2,'0');
 return `<article style="${ink}" class="poster ${flyer.theme}" data-id="${id}" aria-label="${hero.name}">
  <div class="picture" data-issue="№ ${issue}">
   <img class="visual" alt="${hero.name}" loading="${lazy?'lazy':'eager'}" decoding="async" draggable="false" src="${compactArt(`./assets/nomination/portraits/${id}.webp`)}">
  </div>
  <div class="copy">
   <div class="band"></div>
   <div class="info">
    <header>
     <div class="mark">${candidateEmblem(id)}</div>
     <div class="headtype"><small>${flyer.trigger}</small><h2>${hero.style}</h2></div>
    </header>
    ${candidateDiagram(id)}
    <p class="rule">${nice(flyer.rule)}</p>
   </div>
   <div class="story">
    <div class="question"><span>Почему такая способность?</span><i></i></div>
    <p>${nice(flyer.why)}</p>
   </div>
  </div>
 </article>`;
}

// Only the hidden portrait-mode sheet is lazy. A visible print must start
// decoding immediately, including when a player rapidly turns the page in WebKit.
// Keep this module importable by the game's server and headless rule tests.
if(typeof customElements!=='undefined'&&!customElements.get('candidate-flyer')){
 customElements.define('candidate-flyer',class extends HTMLElement{
  static get observedAttributes(){return ['hero'];}
  connectedCallback(){
   if(!this.shadowRoot)this.attachShadow({mode:'open'});
   this.render();
  }
  attributeChangedCallback(name,previous,next){
   if(this.isConnected&&this.shadowRoot&&previous!==next)this.render();
  }
  render(){
   const hero=this.getAttribute('hero');
   if(this.shadowRoot.querySelector('.poster')?.dataset.id===hero)return;
   const lazy=matchMedia('(orientation:portrait)').matches&&!this.closest('.nomination.sheet');
   this.shadowRoot.innerHTML='<style>'+flyerCSS+'</style>'+flyerMarkup(hero,lazy);
  }
 });
}
