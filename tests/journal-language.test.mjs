import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_BY_ID,newGame,reduce,money} from '../web/engine.js';
import {cityAt} from '../web/city-cases.js';
import {journalContent} from '../web/salon-pages.js';
import {newsCopy,newsStoryCard,newsEventOwner,NEWS_SAMPLE} from '../web/news-ui.js';
import {withCampaignNews,validCampaignNews} from '../web/campaign-news.js';

const party=(...ids)=>newGame({players:ids.map(persona=>({persona,bot:false}))});
const journal=s=>journalContent(s).replaceAll('‑','-');

test('Журнал открывает старые записи, сохраняя исходный текст, суммы и роли',()=>{
 const s=party('lenin','nicholas');
 const texts=['закрепляет Москва: 2 млрд ₽.','строит штаб в Владивосток: 200 млн ₽.',
  '→ Николай II: 500 млн ₽ за остановку в Москва.','перехватывает Москва у Николай II.',
  'бесплатно убирает один объект Николай II из Москва.',': обычный ход, 2 шагов.'];
 s.log=texts.map(text=>({turn:1,text:'Владимир Ленин '+text}));
 const before=structuredClone(s.log),html=journal(s);
 assert.deepEqual(s.log,before);
 for(const label of ['Открывает кампанию в Москве','Строит штаб во Владивостоке','Плата за остановку в Москве',
  'Перехватывает лидерство в Москве. Прежний лидер — Николай II.',
  'Убирает объект в Москве. Владелец объекта — Николай II.','Обычный ход, 2 шага.']){
  assert.ok(html.toLowerCase().includes(label.toLowerCase()),label);
 }
 assert.match(html,/class="debit">−2 млрд ₽</);
 assert.match(html,/class="debit">−200 млн ₽</);
 assert.match(html,/Владимир Ленин → Николай II/);
 assert.match(html,/class="neutral">500 млн ₽</);
});

test('Покупка и развитие во всех городах сохраняют цену и падеж',()=>{
 for(const city of Object.values(CITY_BY_ID)){
  const position=city.position,place=cityAt(position);
  const s=party('nicholas','lenin');
  Object.assign(s.players[0],{cash:10000,position});
  s.phase='decision';s.decision={kind:'city',position};
  const bought=reduce(s,{type:'BUY'});
  const verify=(state,verb,cost)=>{
   const row=journal(state).split('<article')[1];
   assert.ok(row.includes(verb+' '+place),row);
   assert.ok(row.includes('class="debit">−'+money(cost)+'<'));
  };
  verify(bought,'Открывает кампанию',city.acquisition_cost_million_rub);
  bought.decision={kind:'owncity',position};
  verify(reduce(bought,{type:'HQ',position}),'Строит штаб',city.headquarters_cost_million_rub);
  if(city.regional_office_cost_million_rub){
   verify(reduce(bought,{type:'OFFICE',position}),'Открывает региональное отделение',city.regional_office_cost_million_rub);
  }
 }
});

test('У Колчака согласованы шаги и получатель перевода во Владивостоке',()=>{
 for(const [steps,doubled,text] of [[2,false,'2 шага'],[3,false,'3 шага'],[2,true,'4 шага'],[5,false,'5 шагов'],[5,true,'10 шагов']]){
  let s=party('kolchak','nicholas');
  s.players[0].position=29-steps*(doubled?2:1);
  s.regions[29]={owner:1,level:'base'};
  s=reduce(s,{type:'ROLL',dice:[1,steps-1]});
  s=reduce(s,{type:'KOLCHAK_MOVE',double:doubled});
  assert.match(s.decision.text,/Получатель — Николай II/);
  const html=journal(s);
  assert.ok(html.includes(', '+text+'.'));
  assert.match(html,/Плата за остановку во Владивостоке/);
  assert.match(html,/Александр Колчак → Николай II/);
 }
});

test('Сводка старого события сохраняет ставку, героя и уровень после следующей смены владельца',()=>{
 const s=party('elizabeth','nicholas');
 s.players[0].position=19;
 s.regions[19]={owner:0,level:'base'};
 s.phase='decision';s.decision={kind:'owncity',position:19};
 const action={type:'HQ',position:19};
 const t=withCampaignNews(s,reduce(s,action),action);
 const [e]=validCampaignNews(t.news,t);
 t.regions[19]={owner:1,level:'base'};
 const html=newsStoryCard(e,t);
 assert.match(html,/>6%<\/b><span>Поддержка</);
 assert.match(html,/>500 млн ₽<\/b><span>Плата за визит</);
 assert.match(html,/>Вложения<\/span><b>250 млн ₽</);
 assert.match(html,/>Открыт штаб</);
 assert.doesNotMatch(html,/Николай II/);
 assert.match(newsCopy({...e,position:29},t).title,/во Владивостоке/);
 assert.equal((html.match(/>Елизавета Петровна</g)||[]).length,1);
 assert.match(journalContent(t,true),/Елизавета Петровна открывает штаб в Омске/);
});

test('Полная сводка показывает цену, голоса и ставку каждого доступного уровня города',()=>{
 const s=party('lenin','nicholas');
 for(const city of Object.values(CITY_BY_ID)){
  for(const [level,rates] of Object.entries(city.levels)){
   const [kind,cost]={
    base:['acquire',city.acquisition_cost_million_rub],headquarters:['hq',city.headquarters_cost_million_rub],
    regional_office:['office',city.regional_office_cost_million_rub]
   }[level];
   const event={kind,actor:0,persona:'lenin',round:7,position:city.position,cost};
   const html=newsStoryCard(event,s);
   assert.ok(html.includes('>'+city.city+'</strong>'));
   assert.ok(html.includes('>Вложения</span><b>'+money(cost)+'</b>'));
   assert.ok(html.includes('>'+rates.votes_percent+'%</b><span>Поддержка</span>'));
   assert.ok(html.includes('>'+money(rates.money_million_rub)+'</b><span>Плата за визит</span>'));
   assert.equal(newsEventOwner(event),0);
  }
 }
});

test('Пример в настройках не зависит от партии. Бесплатный штаб и старая запись без суммы различаются',()=>{
 const s=party('nicholas','catherine');
 const before=structuredClone(s);
 const html=newsStoryCard(NEWS_SAMPLE,s,{preview:true});
 for(const text of ['Владимир Ленин','Воронеж','Открыта кампания','500 млн ₽','2%','150 млн ₽','data-action="close"'])assert.ok(html.includes(text));
 assert.deepEqual(s,before);
 const event={...NEWS_SAMPLE,kind:'hq',cost:null};
 assert.match(newsStoryCard(event,s),/>Без вложений</);
 delete event.cost;
 assert.match(newsStoryCard(event,s),/>Вложения<\/span><b>—</);
});

test('При перехвате видны прежний лидер и сохранённая постройка, при победе — цель и бюджет',()=>{
 const s=party('nicholas','catherine');
 const event={...NEWS_SAMPLE,kind:'capture',position:1,persona:'catherine',previousOwner:0,level:'regional_office',count:3,limit:3};
 const html=newsStoryCard(event,s);
 assert.match(html,/>Прежний лидер<\/span><b>Николай II</);
 assert.match(html,/>3-й объект · Отделение сохранено</);
 assert.doesNotMatch(html,/Вложения/);
 const win={...NEWS_SAMPLE,kind:'victory',position:null,persona:'catherine'};
 s.players[1].cash=15000.5;
 const budget=newsStoryCard(win,s);
 assert.match(budget,/>Цель<\/span><b>15 млрд ₽</);
 assert.match(budget,/>15,0005 млрд ₽<\/b><span>Бюджет</);
 assert.doesNotMatch(budget,/Плата за визит/);
 s.players[1].cash=900;
 s.players[1].bonusVotes=52;
 const votes=newsStoryCard(win,s);
 assert.match(votes,/>Цель<\/span><b>51% голосов</);
 assert.match(votes,/>52%<\/b><span>Поддержка</);
});
