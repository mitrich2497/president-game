import {campaignHistory,getVotes,viewerId,voteTarget} from './engine.js';
import {PORTRAIT_ASSETS} from './design-assets.js';
import {deckEscape as esc} from './deck-folio.js';
import {referenceCorners} from './reference-art.js';
import {mountHistory,resultBudget,victoryReason} from './round-chart.js';
import {coinOrVote,engravings} from './gilt-emblems.js';

// In a shared hot-seat game no single human owns the results screen.
export function electionResult(s){
 const winner=s.players[s.winner];
 const shared=!s.network&&s.players.filter(p=>!p.bot).length!==1;
 const player=shared?winner:s.players[viewerId(s)];
 const won=player.id===winner.id;
 const votes=getVotes(s,player.id);
 const place=won?1:2+s.players.filter(p=>p.id!==winner.id&&
  (getVotes(s,p.id)>votes||getVotes(s,p.id)===votes&&p.cash>player.cash)).length;
 return {player,winner,won,shared,place,votes,title:won?'Победа на выборах':'Поражение на выборах'};
}

function rounds(n){
 return n+' '+(n%100>=11&&n%100<=14?'раундов':n%10===1?'раунд':n%10>1&&n%10<5?'раунда':'раундов');
}
const emblems={
 podium:'M2 28h28M4 26V15h6v11m12 0V19h6v7m-16 0V6h8v20',
 clock:'M6 3h20M6 29h20M8 4c0 10 7 9 7 12s-7 2-7 12M24 4c0 10-7 9-7 12s7 2 7 12M12 9h8l-4 4zM11 26l5-6 5 6z',
 support:'M3 9l6 5 7-10 7 10 6-5-4 15H7zM8 28h16M16 14v4',
 chart:'M2 3v26h28M5 22l8-8 6 3 10-12M23 5h6v6'
};
const emblem=k=>'<svg aria-hidden="true" viewBox="0 0 32 32"><path d="'+emblems[k]+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function finaleMarkup(s,result=electionResult(s)){
 const {won,player,winner,place,votes,title}=result;
 const detail=victoryReason(getVotes(s,winner.id),winner.cash);
 const winningMetric=winner.cash>=15000?'coins':'support';
 const byBudget=winningMetric==='coins',goal=byBudget?'15 млрд ₽':voteTarget(s)+'%';
 const token=coinOrVote(byBudget?'bank':'votes');
 const leaf='<svg aria-hidden="true" class="score-branch" viewBox="0 0 40 100"><use href="#sw-laurel"/></svg>';
 const score=(k,v,label,speech)=>{
  const decisive=won&&k===winningMetric;
  const fit=v.length>=14?'long':v.length>=11?'medium':'';
  return `<span class="score-${k}${decisive?' winning-metric':''}" role="img"
    aria-label="${decisive?'Условие победы — ':''}${speech}" data-width="${fit}">
    ${k==='coins'?coinOrVote('bank'):emblem(k)}<strong>${v}</strong><small>${label}</small>
   </span>`;
 };
 return engravings+referenceCorners()+`<section class="election-scene ${won?'election-win':'election-loss'}">
  <h1>${title}</h1>
  ${won?`<div class="election-goal">${token}<div><b>${byBudget?'По бюджету':'По голосам'}</b><span>Цель ${goal}</span></div>${token}</div>`:''}
  <div class="election-portrait">
   <img alt="" class="election-face" src="${PORTRAIT_ASSETS[player.persona]}">
   ${won?'<img alt="" class="election-award" src="./assets/finale/laurel.webp">':''}
  </div>
  <div class="election-summary">
   <h2>${esc(player.name)}</h2>
   <div class="election-scores">
    ${leaf}
    ${!won?score('podium',String(place),'Место',place+'-е место'):''}
    ${score('support',votes+'%','Поддержка',votes+'% поддержки')}
    ${score('coins',resultBudget(player.cash),'Бюджет',resultBudget(player.cash))}
    ${won?score('clock',String(s.round),'Раунды',rounds(s.round)):''}
    ${leaf}
   </div>
   ${won?'':`<p>Победитель — <b>${esc(winner.name)}</b><span>${detail} при цели ${goal}</span></p>`}
  </div>
  <div class="election-links">
   <button class="election-chart" data-action="roundChart">${emblem('chart')}Статистика партии</button>
   <button class="election-new" data-action="${s.network?'roomBack':'new'}">${s.network?'Главное меню':'Новая кампания'}</button>
  </div>
 </section>`;
}
export function showResults(s,dialog,modal,chart=false){
 if(s.phase!=='finished')return;
 if(chart){
  modal('Статистика партии','<button class="election-back" data-action="results" aria-label="Назад к итогам">‹</button><div class="history-mount"></div>','','election-dialog election-stats');
  const host=dialog.querySelector('.history-mount');
  if(host){
   const {shared,player}=electionResult(s);
   mountHistory(host,s.players,campaignHistory(s),voteTarget(s),s.winner,shared?undefined:player.id);
  }
 }else{
  const result=electionResult(s);
  modal(result.title,finaleMarkup(s,result),'','election-dialog');
  dialog.querySelector('.election-chart')?.focus({preventScroll:true});
 }
}
