import {CITY_BY_ID, newGame, reduce, getVotes, cityFee, money, voteTarget} from './engine.js';
import {icon} from './view.js';
import {compactArt} from './asset-variants.js';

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

const board=[['city-1','Москва'],['tile-lawyer','Юрист'],['city-3','Воронеж']];
export function lessonView({step,game},finish){
 const city=CITY_BY_ID[3],gain=city.levels.base.votes_percent;
 const [headline,copy,button]=[
  ['Бросьте кубики','Сложите числа на кубиках, чтобы узнать, сколько клеток пройти. В обучении бросок задан заранее.','Бросить кубики'],
  ['Воронеж свободен','Вы прошли три клетки. Откройте кампанию в Воронеже, чтобы получить '+gain+'% поддержки.','Открыть за '+money(city.acquisition_cost_million_rub)],
  ['Город за вас','За остановку в Воронеже соперник заплатит вам '+money(game.regions[3]?cityFee(game,3):city.levels.base.money_million_rub)+'. Передайте ход Николаю II.','Завершить ход'],
  ['Первый доход','Николай II заплатил вам '+money(game.regions[3]?.rentCollected||0)+'. Для победы вдвоём нужно '+voteTarget(game)+'% голосов или 15 млрд ₽.',finish]
 ][step];
 return `<div class="lesson-route" data-step="${step}">
  <div class="lesson-stops" aria-label="Маршрут от старта до Воронежа">${board.map(([asset,name],i)=>
   `<div style="--stop:${i}"><img src="${compactArt('./assets/board-tiles/'+asset+'.webp')}" alt=""><span>${name}</span></div>`).join('')}</div>
  <div class="lesson-roll">${step?'<span class="lesson-dice" aria-hidden="true"><i></i><i></i></span>1 + 2 = 3':'Старт · Екатерина II'}</div>
 </div>
 <div class="lesson-account"><span>Бюджет <b>${money(game.players[0].cash)}</b></span><span>Поддержка <b>${getVotes(game,0)}%</b></span></div>
 <div class="lesson-copy" aria-live="polite"><small>Шаг ${step+1} из 4<span aria-hidden="true" style="--progress:${25*(step+1)}%"></span></small><h3>${headline}</h3><p>${copy}</p></div>
 <button class="lesson-cta" data-action="lessonNext" data-step="${step}">${button}</button>`;
}
