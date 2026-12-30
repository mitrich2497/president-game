// The cover is part of the HTML. All four of its resources are already
// requested for the menu. It must remain usable without those resources
// or the main stylesheet, and never delay mounting the game.
export function openingCover({avif,mobileAvif,narrowMenu,crest}){
 const fallback=url=>url.replace(/\.avif$/,'.webp');
 return `<div id="launch-status">
<style>
@font-face{font-family:Opening;src:url(./assets/fonts/CormorantGaramond-core.woff2);font-weight:300 700;font-display:swap}
@font-face{font-family:Intro;src:url(./assets/fonts/GolosText-core.woff2);font-weight:400 900;font-display:swap}
#launch-status{
 position:fixed;inset:0;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;
 text-align:center;color:#ffe8b1;background:radial-gradient(ellipse at center,#113f36,#031916);
 font:550 clamp(15px,2.4vmin,25px)/1.4 Intro,Arial,sans-serif;text-shadow:0 2px 6px #000
}
#launch-status:before{content:"";position:absolute;inset:max(6px,1.3vmin);border:1px solid #e8ba6f9c;outline:1px solid #f1c57b47;outline-offset:3px;pointer-events:none}
#launch-status picture,#launch-status picture:after{position:absolute;inset:0;z-index:-1}
#launch-status picture:after{content:"";z-index:1;background:radial-gradient(ellipse at 50% 40%,#031611f5,#041b18a8 53%,#06120f4a),linear-gradient(#00161183,transparent 85%,#020b0ada)}
#launch-status img{width:100%;height:100%;object-fit:cover;object-position:75% 60%}
@media(min-height:600px){
 #launch-status{box-sizing:border-box;padding-bottom:12vh}
 #launch-status[data-error]{padding-bottom:4vh}
}
@media(min-aspect-ratio:7/5){
 #launch-status picture{left:-17%}
}
#launch-seal{position:relative;width:min(53vw,33vh);aspect-ratio:2;background:url(${crest}) center/contain no-repeat;filter:drop-shadow(0 3px 4px #0008)}
#launch-seal:before{content:"";position:absolute;inset:-70% -52%;z-index:-1;background:repeating-conic-gradient(#eaba645c 0 .4deg,transparent .6deg 6deg);mask-image:radial-gradient(ellipse,#000 22%,transparent 68%)}
#launch-status strong{font:650 min(11.9vw,10vh)/1.15 Opening,Georgia,serif;letter-spacing:.055em;margin:.11em 0;white-space:nowrap;color:#ffe6a1}
#launch-status small{font-size:min(3.1vw,2.35vh);font-weight:600;letter-spacing:.22em;text-transform:uppercase}
@supports (-webkit-background-clip:text){
 #launch-status strong{background:linear-gradient(#ffc25b 6%,#fff5ce 40%,#ffe4a3 67%,#d99832 84%);-webkit-background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 6px #000)}
}
@media(forced-colors:active){#launch-status strong{color:CanvasText;filter:none}}
#launch-rule{margin:min(6vh,11vw) 0 min(4vh,8vw);width:min(72vw,57vh);position:relative;height:1px;background:linear-gradient(90deg,transparent,#d68d31 26%,#fff4c6,#d69a47 74%,transparent)}
#launch-rule:before{content:"";position:absolute;width:18%;left:0;top:-2px;height:5px;background:radial-gradient(ellipse,#fff9bd,transparent 69%);filter:drop-shadow(0 0 4px #ff9200)}
#launch-rule:after{content:"";position:absolute;inset:0;margin:auto;width:min(7vw,4.7vh);aspect-ratio:1;background:conic-gradient(#ffc663,#fff9c1,#aa5f1c,#ffe794,#ffbc48);clip-path:polygon(50% 0,64% 36%,98% 50%,64% 64%,50% 100%,36% 64%,2% 50%,36% 36%)}
@media(prefers-reduced-motion:no-preference){#launch-status:not([data-error]) #launch-rule:before{animation:dawn 1.65s ease-in-out infinite alternate}}
@keyframes dawn{from{transform:translateX(26%)}to{transform:translateX(425%)}}
#launch-message{max-width:min(86vw,30em);color:#fff0c8;text-wrap:balance}
#launch-retry[hidden]{display:none}
#launch-retry{margin:1em 0 0;padding:.77em 2em;font:650 1em/1.2 Intro,Arial,sans-serif;color:#14251c;background:linear-gradient(#ffedb9,#e5af60);border:1px solid #ffdb83;box-shadow:inset 0 0 0 3px #5023004d,0 6px 24px #0007;border-radius:6px;min-height:44px}
#launch-retry:focus-visible{outline:2px solid white;outline-offset:4px}
@media(max-height:400px){#launch-status[data-error] #launch-seal{display:none}#launch-status[data-error] #launch-rule{margin:5vh 0}}
</style>
<picture aria-hidden="true">
 <source media="${narrowMenu}" type="image/avif" srcset="${mobileAvif}">
 <source type="image/avif" srcset="${avif}">
 <source media="${narrowMenu}" srcset="${fallback(mobileAvif)}">
 <img src="${fallback(avif)}" alt="">
</picture>
<div id="launch-seal"></div><strong>ПРЕЗИДЕНТ</strong>
<small>Предвыборная гонка</small><div id="launch-rule"></div>
<span id="launch-message" role="status">Открываем игру…</span>
<button hidden id="launch-retry" type="button">Попробовать снова</button>
</div>`;
}
