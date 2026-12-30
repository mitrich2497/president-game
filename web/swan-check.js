import {cardChoice,cardDieOutcome,cardDieCost,canControl,money,projectSupport,reduce} from './engine.js';
import {deckEscape} from './deck-folio.js';
import {divider,swanFrame} from './swan-scene.js';

const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
const face=value=>`<i class="ev-die" aria-hidden="true">${pips[value].map(pos=>`<b style="grid-area:${Math.ceil(pos/3)}/${(pos-1)%3+1}"></b>`).join('')}</i>`;
const cube=`<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-13 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1M12 12h.1M16 16h.1M16 8h.1M8 16h.1" stroke-width="2.8"/></g></svg>`;

// A card offers two groups of faces. Use the same rule as settlement, including
// the case where a nominal gain only partially offsets an earlier penalty.
function outcomes(s,player,card){
 const groups=[];
 for(let value=1;value<=6;value++){
  const {delta}=cardDieOutcome(player,card,value);
  if(groups.at(-1)?.delta!==delta)groups.push({delta,values:[]});
  groups.at(-1).values.push(value);
 }
 const {delta,values}=groups.find(g=>g.delta!==0);
 const range=values[0]+'–'+values.at(-1);
 const {before,after,adjusted}=projectSupport(s,player.id,delta);
 const tiles=groups.map(({delta,values})=>{
  const label=delta?(delta>0?'+':'−')+Math.abs(delta)+'% поддержки':'Без изменений';
  return `<div class="ev-outcome ${delta>0?'ev-bonus':delta<0?'ev-loss':''}" role="img" aria-label="${values[0]}–${values.at(-1)} · ${label}">
   <div class="ev-faces">${values.map(face).join('')}</div><strong>${label}</strong>${divider}
  </div>`;
 }).join('');
 const effect=delta<0?'Штраф':player.swanDebts?.length?'С учётом долга':'С учётом потерь';
 const note=adjusted?`<small class="ev-net">${effect} при ${range} · ${before}% → ${after}%</small>`:'';
 return {delta,range,tiles,note};
}

export function swanCheck(s){
 // Opening this particular card is deterministic. The preview never submits
 // a command, spends money or asks the engine to generate the die.
 const first=s.decision.kind==='swan';
 const preview=first?reduce(s,{type:'SWAN',accept:true}):s;
 const {actor,card}=preview.decision,player=preview.players[actor],active=canControl(s);
 const price=cardDieCost(player,card),award=card.effect==='vote-die';
 const options=cardChoice(preview),roll=options.find(o=>o.value==='roll'),other=options.find(o=>o!==roll);
 const {delta,range,tiles,note}=outcomes(preview,player,card);
 const description=award?`За ${range} получите +${delta}% поддержки и сохраните карту.`
  :delta>0?`За ${range} получите +${delta}% поддержки. Можно забрать деньги без броска.`
  :other.disabled?`За ${range} потеряете ${-delta}% поддержки. Для оплаты не хватает ${money(card.cash-player.cash)}.`
  :`За ${range} потеряете ${-delta}% поддержки. Можно заплатить и сохранить голоса.`;
 const title=award?'Один бросок':delta>0?'Поворот судьбы':'Риск потери голосов';
 function button(option,label,primary=false){
  return `<button type="button" class="sw-option${primary?' sw-primary':''}" data-action="cardChoice" data-value="${option.value}" ${first?'data-open-swan="true"':''} aria-label="${deckEscape(option.label)}" ${!active||option.disabled?'disabled':''}>${label}</button>`;
 }
 const wallet=price?`<div class="ev-budget" role="group" aria-label="${money(player.cash)} → ${roll.disabled?'Не хватает средств':money(player.cash-price)}">${roll.disabled?'Не хватает':'После броска'} <strong>${money(roll.disabled?price-player.cash:player.cash-price)}</strong></div>`:'';
 const summary=`${price?money(price)+' · ':''}${description}`;
 return swanFrame(s,options.length,`
  <div class="ev-lead" aria-label="${summary}" role="group">
   <h3>${title}</h3>
   <p class="sw-prompt">${description}</p>${note}
  </div>
  <div class="ev-outcomes">${tiles}</div>
  ${wallet}
  <div class="sw-options">
   ${button(roll,cube+'Бросить кубик'+(price?' <span>· '+money(price)+'</span>':''),true)}
   ${other?button(other,deckEscape(other.label)):''}
  </div>`,true);
}
