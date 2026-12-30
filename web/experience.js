import {CITY_BY_ID,getVotes,money,cityVotes,actionPlayerId} from './engine.js';
import {actorHeading} from './campaign-ui.js';

// Visible feedback lives in the actor ribbon, the balance and the decision
// itself. The live region gives the same information without hiding controls.
export function momentFor(before,after,action){
 if(after.phase==='finished')return null;
 const id=actionPlayerId(before),player=after.players[id];
 if(before.current!==after.current||actionPlayerId(after)!==id){
  const next=after.players[actionPlayerId(after)];
  return {kind:'turn',text:`Раунд ${after.round}. ${actorHeading(after)}. ${next.name}.`,cue:'turn'};
 }
 if(['INFRA_PLACE','INFRA_REMOVE','BUY','HQ','OFFICE'].includes(action.type)){
  const pos=action.position??player.position;
  const captured=before.regions[pos]&&before.regions[pos].owner!==after.regions[pos]?.owner;
  const message=captured?'Город перешёл к вам':
   ({INFRA_PLACE:'Объект размещён',INFRA_REMOVE:'Объект снят',BUY:'Кампания открыта',HQ:'Штаб открыт',OFFICE:'Отделение открыто'})[action.type];
  return {kind:'development',text:`${CITY_BY_ID[pos].city}. ${message}. Поддержка города ${cityVotes(after,pos)}%.`,cue:'build'};
 }
 const decision=after.decision;
 if(['swan','travel'].includes(decision?.kind)&&before.decision?.card?.id!==decision.card.id){
  const trip=decision.kind==='travel';
  return {kind:'event',text:(trip?'Командировка. ':'Чёрный лебедь. ')+decision.card.name,cue:trip?'travel':'event'};
 }
 if(action.type==='SWAN'&&decision?.kind==='end'&&(action.accept!==false||before.decision.card.penalty)){
  const cash=player.cash-before.players[id].cash,votes=getVotes(after,id)-getVotes(before,id);
  const details=[cash?(cash>0?'+':'−')+money(Math.abs(cash)):'',votes?(votes>0?'+':'−')+Math.abs(votes)+'% поддержки':''].filter(Boolean).join(' · ');
  return {kind:'reward',text:`${player.name}. ${before.decision.card.name}. ${details||decision.text}`,cue:cash<0?'payment':cash>0?'coin':'arrival'};
 }
 return null;
}
export function showMoment(moment){
 const host=document.querySelector('#cinematic-notices');
 if(host&&!document.hidden&&!document.querySelector('dialog[open]'))host.textContent=moment.text;
}
export function clearMoments(){document.querySelector('#cinematic-notices')?.replaceChildren();}
export function revealDecision(){document.querySelector('.action-context')?.classList.add('new-decision');}
export function floatIncome(at,position,text){
 const board=document.querySelector('.board-svg');if(!board||document.hidden)return;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','g');svg.setAttribute('class','map-income');svg.setAttribute('transform',`translate(${at.x} ${at.y-30})`);svg.setAttribute('pointer-events','none');
 const label=document.createElementNS(svg.namespaceURI,'text');label.setAttribute('text-anchor','middle');label.textContent=text;svg.append(label);board.append(svg);setTimeout(()=>svg.remove(),1800);
}
