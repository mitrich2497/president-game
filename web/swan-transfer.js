import {actionPlayerId,canControl,cardChoice,cardDieCost,cardDieOutcome,cardInfrastructureCount,getVotes,money,swanTravelBlock} from './engine.js';
import {deckEscape as esc,chapterDivider} from './deck-folio.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {eventMast} from './swan-scene.js';
import {coinOrVote,engravings} from './gilt-emblems.js';

const laurels='<svg viewBox="0 0 40 100" aria-hidden="true"><use href="#sw-laurel"/></svg>';
const arrow='<svg viewBox="0 0 18 28" class="st-arrow" aria-hidden="true"><path d="M4 3l10 11-10 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// These are terms of the offer, not literal changes on the scoreboard. A
// recipient can decline an investment or choose how to settle a penalty.
// Read the public city options only. Never simulate a draw or consume a die.
export function transferTerms(s,p){
 const {card}=s.decision;
 const reverse=p.persona==='catherine_i',twice=p.persona==='catherine';
 const f=twice?2:1;
 const cash=card.cost?cardDieCost(p,card):0;
 const offer=(a,b='',tag='',price=0)=>({a,b,tag,short:price>0?Math.max(0,price-p.cash):0});
 const multi=twice?'×2':'';
 if(card.penalty){
  const {cash,votes}=card.penalty;
  return reverse?offer('+'+money(cash),'или +'+votes+'%','Бонус'):
    offer('−'+money(cash),'или −'+votes+'%','',cash);
 }
 const cities=purpose=>cardChoice({phase:'decision',players:s.players,regions:s.regions,
  decision:{kind:'cardChoice',purpose,card,actor:p.id}});
 switch(card.effect){
 case 'vote-die':{
  const {delta}=cardDieOutcome(p,card,6);
  return offer(cash?money(cash):'Бесплатно',card.threshold+'–6 → +'+delta+'%',multi,cash);
 }
 case 'penalty-die':{
  const {delta}=cardDieOutcome(p,card,1);
  return offer((reverse?'+':'−')+money(card.cash),'1–3 → '+(delta>0?'+':'−')+Math.abs(delta)+'%',reverse?'Бонус':'',reverse?0:card.cash);
 }
 case 'sabotage':{
  const city=cities('sabotage').some(o=>/^\d+$/.test(o.value));
  if(!city&&!reverse)return offer('Без потерь');
  return offer((reverse?'+':'−')+money(card.cash),city?(reverse?'или штаб':'или снос'):'',reverse?'Бонус':'',reverse?0:card.cash);
 }
 case 'travel':return swanTravelBlock(card,p)?offer('Следствие','Без поездки'):offer(f===1?'1 карта':'2 карты','поездки',multi);
 case 'factory':return offer('+'+money(card.cashPerLap*f),'за круг',multi);
 case 'free-infra':{
  if(!cities('infra').length)return offer('Нет цели');
  const n=cardInfrastructureCount(s,{purpose:'infra',actor:p.id,card});
  return offer(n+(n===1?' объект':' объекта'),'бесплатно',multi);
 }
 case 'free-hq':{
  const count=Math.min(f,cities('hq').length);
  return count?offer(count===1?'1 штаб':'2 штаба','бесплатно',count===2?multi:''):offer('Нет цели');
 }
 case 'cleanup':{
  const options=cities('remove');
  if(!options.length)return offer('Нет цели');
  const count=Math.min(f,options.reduce((total,o)=>{
   const [pos,id]=o.value.split(':');
   return total+s.regions[pos].infrastructure[id];
  },0));
  return offer('Убрать',count===1?'1 объект':'2 объекта',count===2?multi:'');
 }
 default:{
  if(cash)return offer(money(cash),'→ +'+card.votes*f+'%',multi,cash);
  return offer(card.cash?'+'+money(card.cash*f):'+'+card.votes*f+'%',card.cash?'из казны':'голосов',multi);
 }
 }
}

function describe(c,targets){
 if((c.penalty||c.effect==='penalty-die'||c.effect==='sabotage')&&targets.some(p=>p.persona==='catherine_i')){
  const caption=c.effect==='penalty-die'?'Деньги или кубик':c.effect==='sabotage'?'Судьба штаба':targets.length===1?'Бонус на выбор':'Штраф или бонус';
  return [caption,'У Екатерины I штраф превращается в награду.'];
 }
 if(c.penalty)return ['Штраф на выбор','Получатель решит, платить или терять поддержку.'];
 switch(c.effect){
 case 'sabotage':return ['Судьба штаба','При отсутствии штабов платить не нужно.'];
 case 'vote-die':return ['Проверка удачи','Награда зависит от броска получателя.'];
 case 'penalty-die':return ['Платёж или кубик','Можно выбрать деньги или бросок. При 4–6 голоса сохранятся.'];
 case 'free-hq':return ['Бесплатный штаб','Нужен свой город без построек и чужих объектов.'];
 case 'free-infra':return ['Инфраструктура','Получатель может перехватить город соперника.'];
 case 'travel':return ['Командировка','Получатель отправится в командировку.'];
 case 'factory':return ['Доход за круг','Получатель будет зарабатывать на каждом круге.'];
 case 'cleanup':return ['Чужие объекты','Застройщик попадёт под следствие.'];
 default:return c.cost?['Инвестиция за голоса','Решение о вложении примет получатель.']:
    c.cash?['Пополнение бюджета','Деньги получит выбранный кандидат.']:['Рост поддержки','Голоса получит выбранный кандидат.'];
 }
}

export function canTransferEvent(s){
 return s.phase==='decision'&&s.decision?.kind==='swan'&&s.decision.recipient===undefined&&
  s.players[actionPlayerId(s)].persona==='milyukov'&&canControl(s);
}
export function transferContent(s){
 if(!canTransferEvent(s))return '';
 const {card}=s.decision;
 const targets=s.players.filter(p=>p.id!==s.current);
 const [caption,description]=describe(card,targets);
 const help=targets.some(p=>swanTravelBlock(card,p))?'Под следствием поездка не состоится.':description;
 const list=targets.map(p=>{
  const {a,b,tag,short}=transferTerms(s,p);
  const badge=short?'Не хватает':tag;
  const votes=getVotes(s,p.id);
  const title=[p.name,money(p.cash),votes+'% поддержки',tag,a,b,short?'Не хватает '+money(short):''].filter(Boolean).join(' · ');
  return `<button type="button" class="st-ticket${short?' st-short':tag?' st-bonus':''}" data-action="swanTarget" data-target="${p.id}" aria-label="${esc(title)}">
    <img alt="" src="${AVATAR_ASSETS[p.persona]}" draggable="false">
    <span class="st-name"><strong>${esc(p.name)}</strong>
     <span><span>${coinOrVote('bank')}${money(p.cash)}</span><span>${coinOrVote('votes')}${votes}%</span></span>
    </span>
    <span class="st-terms">
     ${badge?`<span class="st-stamp">${laurels}<span>${badge}</span>${laurels}</span>`:''}
     <span class="st-offer"><b>${a}</b>${b?`<b>${b}</b>`:''}</span>
    </span>
    ${arrow}
   </button>`;
 }).join('');
 return `<article class="swan-scene transfer-scene" data-targets="${targets.length}" data-card="${esc(card.id)}">
   ${engravings}${eventMast('swan',card,s.players[s.current])}
   <div class="st-picture">
    <img src="./assets/collection-decks/swan-letter.webp" alt="" draggable="false">
    <div><h3>${esc(card.name)}</h3>${chapterDivider()}<p>${caption}</p></div>
   </div>
   <div class="st-body">
    <div class="st-heading"><h3>Кому передать событие?</h3>${chapterDivider()}<p>${help}</p></div>
    <div class="st-list" style="--recipients:${targets.length}">${list}</div>
    <div class="st-return"><button type="button" data-action="eventCard">${arrow}Вернуться к карте</button></div>
   </div>
  </article>`;
}
