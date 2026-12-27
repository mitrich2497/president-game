import {CITY_BY_ID, newGame, reduce, getVotes, cityFee, money, voteTarget} from './engine.js';
import {icon} from './view.js';

export const SUPPORT_URL='https://vk.ru/game_vlast';

export function helpDesk(inVk=false){
 return `<div class="lesson-desk">
  <button data-action="learn"><i aria-hidden="true">${icon('dice')}</i><strong>Первый ход</strong><span>4 шага за Екатерину II</span></button>
  <button data-action="rules"><i aria-hidden="true">${icon('book')}</i><strong>Правила игры</strong><span>Города, карты и победа</span></button>
  <a href="${SUPPORT_URL}" target="_blank" rel="noopener noreferrer"><i aria-hidden="true">${icon('people')}</i><strong>Поддержка ↗</strong><span>vk.ru/game_vlast</span></a>
 </div><p class="desk-note">Укажите устройство и опишите проблему. Не сообщайте код комнаты и личные данные.</p>
 ${inVk?'<p class="desk-note">Сервер проверяет данные запуска ВК, чтобы сохранить ваше место. В комнате виден ваш псевдоним. Срок хранения комнаты — семь дней после последнего хода.</p>':''}`;
}

// A scripted practice round uses the same transactions as a real game.
// Its state never enters the live dispatcher, storage or a network room.
export function firstTurn(){
 return {step:0,game:newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))})};
}
export function advanceLesson({step,game}){
 const roll={type:'ROLL',dice:[1,2]};
 if(step===0)return {step:1,game:reduce(game,roll)};
 if(step===1)return {step:2,game:reduce(game,{type:'BUY'})};
 if(step===2)return {step:3,game:reduce(reduce(game,{type:'END_TURN'}),roll)};
 return {step,game};
}

const route=['Старт','Москва','Юрист','Воронеж'];

function lessonStatement({step,game},rent){
 const player=game.players[0],votes=getVotes(game,0);
 // Preview the transaction on a copy so the game still requires the learner's click.
 const preview=step===1?advanceLesson({step,game}).game:null;
 const heading=['На старте','После открытия','Ваша кампания','После выплаты'][step];
 function row(mark,label,amount,result){
  return `<div>${icon(mark)}<span>${label}</span>
   ${result?`<span>${amount}</span><span aria-hidden="true">→</span><span class="sr-only">${preview?'станет':'стало'}</span>`:''}
   <b>${result||amount}</b></div>`;
 }
 return `<div class="lesson-statement">
  <strong>${heading}</strong>
  ${row('coins','Бюджет',money(step===3?player.cash-rent:player.cash),
   preview?money(preview.players[0].cash):step===3?money(player.cash):null)}
  ${row('people','Поддержка',votes+'%',preview?getVotes(preview,0)+'%':null)}
 </div>`;
}
export function lessonView({step,game},finish='Готово'){
 const city=CITY_BY_ID[3],player=game.players[0],rival=game.players[1],rent=game.regions[3]?.rentCollected??0;
 const steps=[
  ['Бросьте кубики','Сумма очков покажет, сколько клеток пройти. В обучении бросок задан заранее.','Бросить кубики','dice'],
  ['Воронеж свободен','Откройте кампанию в Воронеже. Вы получите поддержку и плату за каждую остановку соперника.','Открыть за '+money(city.acquisition_cost_million_rub),'flag'],
  ['Город за вас','Передайте ход Николаю II. Если он остановится в Воронеже, вы получите <b>'+money(game.regions[3]?cityFee(game,3):0)+'</b>.','Завершить ход','people'],
  ['Первый доход',rival.name.replace(/ /g,' ')+' заплатил вам <b>'+money(rent)+'</b>. Для победы вдвоём нужно <b>'+voteTarget(game)+'% голосов</b> или <b>15 млрд ₽</b>.',finish,'crown']
 ];
 const [headline,copy,button,mark]=steps[step];
 const caption=[icon('compass')+'Ваш маршрут',
  '<span class="lesson-pips" aria-hidden="true"><i></i><i></i></span>1 + 2 = 3 клетки',
  icon('flag')+'Кампания открыта',icon('coins')+'+'+money(rent)][step];
 return `<div class="lesson-journey" data-step="${step}">
  <img class="lesson-city" src="./assets/board-tiles/city-3.webp" alt="">
  <div class="lesson-player"><img src="./assets/mint/catherine.webp" alt=""><span><small>Ваш кандидат</small><b>${player.name}</b></span></div>
  <div class="lesson-caption" id="lesson-outcome">${caption}</div>
  <ol aria-label="Маршрут">
   ${route.map((name,i)=>`<li${player.position===i?' aria-current="location"':''} style="--stop:${i}">${name}</li>`).join('')}
  </ol>
 </div>
 <div class="lesson-instructions">
  <div class="lesson-detail" role="status" id="lesson-description">
   <small>Шаг ${step+1} из ${steps.length}<span aria-hidden="true">${steps.map((_,i)=>`<i class="${i<=step?'done':''}"></i>`).join('')}</span></small>
   <h3>${headline}</h3><p>${copy}</p>
   ${lessonStatement({step,game},rent)}
  </div>
  <button class="lesson-cta" aria-describedby="lesson-outcome lesson-description" data-action="lessonNext" data-step="${step}">${icon(mark)}${button}</button>
 </div>`;
}
