import {canControl,PERSONAS,viewerId} from './engine.js';
import {deckEscape as esc} from './deck-folio.js';
import {endTurnLabel} from './arrival-ui.js';
import {referenceCorners} from './reference-art.js';

const leaf=`<svg viewBox="0 0 42 17" fill="none" stroke="currentColor" aria-hidden="true">
 <path d="M1 9h37M13 9q-7-8-12-5 5 1 7 5m11 0Q15 3 10 2q2 5 9 7Zm8 0q-4 5-10 5 3-5 10-5ZM31 9l4-4 4 4-4 4Z"/>
</svg>`;
const tick=(style,n,label)=>`<li class="aud-${style}">
 <b data-digits="${String(n).length}">${n}</b><span>${label}</span>
</li>`;

// A borrowed move doesn't always advance the round, and a pending card may
// change this very effect. Only show exact dates at a normal turn boundary.
export function appointment(s){
 const p=s.players[s.current],skip=!!p.skip,next=endTurnLabel(s);
 const own=viewerId(s)===p.id;
 const result=skip?(own?'Вы пропустите один ход.':PERSONAS[p.persona].short+' пропустит один ход.'):
  p.persona==='lenin'?'Ленин сохраняет следующий ход.':'Следующий ход сохранён.';
 const later=s.cardChain?.borrowed||s.cardChain?.queue?.some(({actor})=>!s.players[actor].jail);
 const rounds=later?[]:[['now',s.round,'Сейчас'],
  ...(skip?[['skip',s.round+1,'Пропуск']]:[]),
  ['back',s.round+(skip?2:1),skip?'Возвращение':'Ваш ход']];
 if(!skip&&!own&&rounds.length)rounds[1][2]='Следующий';
 // Charisma records its public result in the decision, also in old saves.
 // The player can own a previous gift, so don't infer it from their hand.
 const gift=s.decision.text?.match(/(Получена карта личности «[^»]+»\.|Свободных карт личности нет\.)$/u)?.[0]||'';
 return {rounds,result,next,gift,own};
}

export function audiencePanel(s,{icon,busy}){
 const {rounds,result,next,gift,own}=appointment(s);
 return `<section class="audience" aria-label="Встреча с президентом" data-gift="${!!gift}">
  ${referenceCorners()}
  <button type="button" class="aud-mural" data-action="cityDetails" data-position="24"
    aria-label="Правила клетки «Президент»" ${busy?'disabled':''}>
   <small>Клетка 24</small><span class="aud-signet" aria-hidden="true"></span>
   <strong>У президента</strong>${icon('info')}
  </button>
  <div class="aud-body">
   ${rounds.length?`<div class="aud-label" aria-hidden="true">${leaf}Раунд${leaf}</div>
    <ol class="aud-rounds" aria-label="Раунды">${rounds.map(args=>tick(...args)).join('')}</ol>`:''}
   <p role="status">${esc(result)}${gift?`<strong>${esc(gift)}</strong>`:''}</p>
  </div>
  <div class="aud-cta main-command"><button type="button" data-action="end" ${busy||!canControl(s)?'disabled':''}>
   ${leaf}<span>${own?next:'Решение соперника'}</span>${leaf}
  </button></div>
 </section>`;
}
