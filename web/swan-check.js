import {reviewButton} from './card-review.js';
import {cardChoice,cardDieOutcome,cardDieCost,canControl,money,reduce} from './engine.js';
import {deckEscape,deckAsset,deckFolio} from './deck-folio.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {compactArt} from './asset-variants.js';

const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
const face=value=>`<i class="ev-die" aria-hidden="true">${pips[value].map(pos=>`<b style="grid-area:${Math.ceil(pos/3)}/${(pos-1)%3+1}"></b>`).join('')}</i>`;
const cube=`<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-13 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1M12 12h.1M16 16h.1M16 8h.1M8 16h.1" stroke-width="2.8"/></g></svg>`;
const close=`<button data-action="close" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M6 18 18 6"/></svg></button>`;
const full=`<button class="ev-expand" data-action="toggleFull" aria-label="На весь экран"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/></svg></button>`;

// A card with one die has exactly two outcome groups. Derive every face
// from the engine so that both Catherine abilities and the real price apply.
function outcomes(player,card){
 const groups=[];
 for(let value=1;value<=6;value++){
  const {delta}=cardDieOutcome(player,card,value);
  if(groups.at(-1)?.delta!==delta)groups.push({delta,values:[]});
  groups.at(-1).values.push(value);
 }
 return groups.map(({delta,values})=>{
  const label=delta?(delta>0?'+':'−')+Math.abs(delta)+'% поддержки':'Без изменений';
  return `<div class="ev-outcome ${delta>0?'ev-bonus':delta<0?'ev-loss':''}" role="img" aria-label="${values[0]}–${values.at(-1)} · ${label}">
   <div class="ev-faces">${values.map(face).join('')}</div><strong>${label}</strong>
  </div>`;
 }).join('');
}
function describe(player,card){
 if(card.effect==='vote-die'){
  const {delta}=cardDieOutcome(player,card,6);
  const price=cardDieCost(player,card);
  return `${price?'Бросок стоит '+money(price)+'. ':''}Если выпадет ${card.threshold}–6, вы получите +${delta}% поддержки и сохраните карту.`;
 }
 const {delta}=cardDieOutcome(player,card,1);
 return delta>0?`За 1–3 на кубике вы получите ${delta}% поддержки. Можно забрать деньги без броска.`:
  `За 1–3 на кубике вы потеряете ${-delta}% поддержки. Можно заплатить и сохранить голоса.`;
}

export function swanCheck(s){
 // Opening this particular card is deterministic. The preview never submits
 // a command, spends money or asks the engine to generate the die.
 const first=s.decision.kind==='swan';
 const preview=first?reduce(s,{type:'SWAN',accept:true}):s;
 const {actor,card}=preview.decision,player=preview.players[actor],active=canControl(s);
 const price=cardDieCost(player,card),bonus=player.persona==='catherine_i'&&card.effect==='penalty-die';
 const options=cardChoice(preview),roll=options.find(o=>o.value==='roll'),other=options.find(o=>o!==roll);
 const transfer=first&&player.persona==='milyukov'&&s.decision.recipient===undefined;
 function button(option,label,primary=false){
  return `<button class="${primary?'ev-primary':'ev-secondary'}" data-action="cardChoice" data-value="${option.value}" ${first?'data-open-swan="true"':''} aria-label="${deckEscape(option.label)}" ${!active||option.disabled?'disabled':''}>${label}</button>`;
 }
 const budget=price?`<span>${roll.disabled?'Не хватает средств':'Бюджет после броска'}</span><strong>${money(player.cash)}${roll.disabled?'':` <i>→</i> ${money(player.cash-price)}`}</strong>`:
  `<span>Стоимость броска</span><strong>Бесплатно</strong>`;
 const ability=player.persona==='catherine'&&card.effect==='vote-die'?' · ×2':bonus?' · Поворот судьбы':'';
 return `<div class="ev-swan" data-card="${deckEscape(card.id)}">
  <article class="ev-spread">
   <div class="ev-illustration">
    <img src="${deckAsset('swan-'+String(card.number).padStart(2,'0'))}" alt="" draggable="false">
    <div class="ev-series">${reviewButton(s,'inline')}<img src="${compactArt('./assets/design/black-swan.png')}" alt="">Чёрный лебедь <span>${deckFolio('swan',card)}</span></div>
    <h2>${deckEscape(card.name)}</h2>
   </div>
   <header class="ev-toolbar">
    <div class="ev-player"><img src="${AVATAR_ASSETS[player.persona]}" alt=""><span><small>${active?'Ваш ход':'Ход игрока'}</small>${deckEscape(player.name)}</span></div>
    ${full}${close}
   </header>
   <section class="ev-content">
    <div class="ev-kicker">Один бросок${ability}</div>
    <h3>${card.effect==='vote-die'?'Поддержка избирателей':bonus?'Забрать бонус или рискнуть?':'Риск потери голосов'}</h3>
    <p>${describe(player,card)}</p>
    <div class="ev-outcomes">${outcomes(player,card)}</div>
    <div class="ev-budget">${budget}</div>
   </section>
   <div class="ev-controls">
    ${button(roll,cube+'Бросить кубик'+(price?' <span>'+money(price)+'</span>':''),true)}
    ${other?button(other,deckEscape(other.label)):''}
    ${transfer?`<button data-action="swanPass" ${!active?'disabled':''}>Передать событие</button>`:''}
   </div>
  </article>
 </div>`;
}
