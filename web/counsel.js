import {canControl,PERSONAS,swapResponder} from './engine.js';
import {deckEscape as esc,deckAsset} from './deck-folio.js';
import {endTurnLabel} from './arrival-ui.js';
import {compactArt} from './asset-variants.js';
import {referenceCorners} from './reference-art.js';

const bell=`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
 <path d="M10.5 4a1.8 1.8 0 1 1 3 0c5.4 1.6 4.7 5.2 5.4 9.1.3 2 3.2 3.9 1.5 4.9H3.6c-1.7-1 1.2-2.9 1.5-4.9C5.8 9.2 5.1 5.6 10.5 4M9 19.5h6c-.7 3.1-5.3 3.1-6 0"/>
</svg>`;
const backs=compactArt(deckAsset('back-lawyer'));
const cards=`<i class="cs-backs" aria-hidden="true"><img src="${backs}" alt=""><img src="${backs}" alt=""></i>`;
const gavel='<i aria-hidden="true"><img class="cs-gavel" src="./assets/turn-scenes/gavel.webp" alt=""></i>';

// The consultation is public. Hand contents stay in the private exchange
// dialog and only public turn rules are reflected in these hints.
export function counselPanel(s,{icon,busy}){
 const player=s.players[s.current],reaction=s.decision.kind==='reaction';
 const inactive=(busy||!canControl(s))?'disabled':'';
 const warning=swapResponder(s);
 const two=player.persona==='khrushchev'&&s.players.length>2;
 const note=warning?'После обмена Керенский может подать иск.':'';
 const title=reaction?'Ответный иск':'Юрист';
 const claim=reaction?'Предъявить ответный иск':'Предъявить иск';
 const detail=reaction?'Открыть карту соперника':two?'Возможен иск к двум соперникам':'Открыть карту соперника';
 const button=(action,art,name,caption)=>`<button type="button" class="cs-option cs-${action}" data-action="${action}" ${inactive}>
   ${art}<span><b>${name}</b><small>${caption}</small></span><i class="cs-next" aria-hidden="true"></i>
  </button>`;
 return `<section class="counsel" aria-label="${title}" data-note="${!!note}" data-counter="${reaction}">
  ${referenceCorners()}
  <button class="cs-banner" type="button" data-action="cityDetails" data-position="${player.position}" ${busy?'disabled':''} aria-label="Правила клетки «Юрист»">
   <small>${reaction?'Керенский':'Клетка '+String(player.position).padStart(2,'0')}</small>
   <span class="aud-signet" aria-hidden="true"></span><strong>${title}</strong>${icon('info')}
  </button>
  <div class="cs-options">
   ${reaction?`<p class="cs-reaction">${esc(PERSONAS[player.persona].short)} заменяет карту «Юрист». После ответа ход продолжится.</p>`:''}
   ${button('sue',gavel,claim,detail)}
   ${reaction?'':button('swap',cards,'Заменить карту','Взять случайную взамен своей')}
   ${note?`<p class="cs-alert">${bell}<span>${note}</span></p>`:''}
   <button class="cs-end" data-action="${reaction?'reactionNo':'end'}" type="button" ${inactive}>
    <span>${reaction?'Отказаться от иска':esc(endTurnLabel(s))}</span><svg viewBox="0 0 19 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 8h16m-7-7 7 7-7 7"/></svg>
   </button>
  </div>
 </section>`;
}
