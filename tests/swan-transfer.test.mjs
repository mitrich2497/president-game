import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,PERSONAS,SWAN,cardChoice,getVotes,money} from '../web/engine.js';
import {transferContent,transferTerms} from '../web/swan-transfer.js';

function setup(key,recipient='nicholas'){
 const s=newGame({players:['milyukov',recipient].map(persona=>({persona,bot:false}))});
 s.decks.swan=[key];
 s.players[1].bonusVotes=7;
 return reduce(s,{type:'ROLL',dice:[2,2]});
}
const pass=s=>reduce(s,{type:'SWAN_PASS',target:1});
const accept=s=>reduce(s,{type:'SWAN',accept:true});

test('All 30 public events can be previewed for any recipient, no hand or deck access, including remote spectators',()=>{
 let checked=0;
 for(const id of Object.keys(PERSONAS).filter(id=>id!=='milyukov')){
  for(const card of SWAN){
   const initial=setup(card.id,id),s=structuredClone(initial);
   s.network={connected:true,viewer:0};
   const forbid={get(){throw Error('Not part of public event terms')}};
   Object.defineProperty(s,'decks',forbid);
   for(const p of s.players)Object.defineProperty(p,'hand',forbid);
   const html=transferContent(s);
   assert.match(html,/data-action="swanTarget" data-target="1"/);
   assert.ok(html.includes(card.name));
   assert.ok(html.includes(PERSONAS[id].name));
   assert.doesNotMatch(html,/data-target="0"/);
   assert.equal(s.decision.recipient,undefined);
   s.network.viewer=1;
   assert.equal(transferContent(s),'');
   s.network.viewer=0;s.network.connected=false;
   assert.equal(transferContent(s),'');
   assert.equal(transferContent(pass(initial)),'');
   checked++;
  }
 }
 assert.equal(checked,450);
});

test('Investment offers match the recipient’s price and reward without blocking the transfer',()=>{
 for(const id of ['catherine','catherine_i','elizabeth']){
  const s=setup('debates',id),p=s.players[1],cost=id==='catherine'?1000:500;
  p.cash=cost-0.5;
  assert.equal(transferTerms(s,p).short,.5);
  assert.match(transferContent(s),/Не хватает/);
  const passed=pass(s);
  assert.equal(passed.decision.recipient,1);
  assert.equal(reduce(passed,{type:'SWAN',accept:false}).players[1].cash,p.cash);
  p.cash=cost;
  const term=transferTerms(s,p),result=accept(pass(s));
  assert.equal(term.a,money(p.cash-result.players[1].cash));
  assert.equal(term.b,'→ +'+(getVotes(result,1)-getVotes(s,1))+'%');
  assert.equal(term.short,0);
 }
});

test('Free events and bonuses never display a shortfall even with an outstanding balance',()=>{
 for(const [card,persona] of [['chance','nicholas'],['blizzard','catherine_i'],['fire','catherine_i']]){
  const s=setup(card,persona);
  s.players[1].cash=-100;
  assert.equal(transferTerms(s,s.players[1]).short,0);
  assert.doesNotMatch(transferContent(s),/Не хватает/);
 }
});

test('Милюков · заголовок и условия Екатерины I согласованы для штрафа, кубика и «Саботажа»',()=>{
 for(const id of ['blizzard','fire','sabotage']){
  const s=setup(id,'catherine_i'),html=transferContent(s);
  assert.match(html,/У Екатерины I штраф превращается в награду/);
  assert.doesNotMatch(html,/платить или терять|Штраф на выбор|Платёж или кубик/);
  const after=accept(pass(s)),result=id==='blizzard'?after:reduce(after,{type:'CARD_CHOICE',value:'pay'});
  assert.equal(result.players[1].cash-s.players[1].cash,s.decision.card.penalty?.cash??s.decision.card.cash);
 }
 const mixed=newGame({players:['milyukov','nicholas','catherine_i'].map(persona=>({persona,bot:false}))});
 mixed.decks.swan=['blizzard'];
 const start=reduce(mixed,{type:'ROLL',dice:[1,3]});
 assert.match(transferContent(start),/Штраф или бонус/);
 assert.equal(transferTerms(start,start.players[1]).a,'−500 млн ₽');
 assert.equal(transferTerms(start,start.players[2]).a,'+500 млн ₽');
 assert.match(transferContent(setup('blizzard')),/Штраф на выбор/);
});

test('The candidate’s powers and number of possible targets determine the caption',()=>{
 function terms(key,id,regions={}){
  const s=setup(key,id);
  s.regions=regions;
  return transferTerms(s,s.players[1]);
 }
 assert.deepEqual(terms('blizzard','catherine_i'),{a:'+500 млн ₽',b:'или +2%',tag:'Бонус',short:0});
 assert.deepEqual(terms('hotline','catherine'),{a:'1 млрд ₽',b:'4–6 → +8%',tag:'×2',short:0});
 assert.equal(terms('chance','nicholas').b,'4–6 → +1%');
 assert.equal(terms('construction','catherine').a,'Нет цели');
 assert.equal(terms('construction','catherine',{3:{owner:0,level:'base'}}).a,'2 объекта');
 assert.equal(terms('sabotage','nicholas').a,'Без потерь');
 assert.equal(terms('cleanup','catherine',{3:{owner:1,level:'base',infrastructure:{0:1}}}).b,'1 объект');
 assert.equal(terms('cleanup','catherine',{3:{owner:1,level:'base',infrastructure:{0:2}}}).b,'2 объекта');
 assert.equal(terms('hq-boom','catherine',{3:{owner:1,level:'base'}}).a,'1 штаб');
 assert.equal(terms('hq-boom','catherine',{3:{owner:1,level:'base'},5:{owner:1,level:'base'}}).a,'2 штаба');
 for(const id of ['catherine_i','nicholas']){
  const s=setup('fire',id);
  const p=s.players[1],text=transferTerms(s,p);
  assert.equal(text.b,id==='catherine_i'?'1–3 → +2%':'1–3 → −2%');
  assert.ok(text.a.includes(money(s.decision.card.cash)));
  const options=cardChoice(accept(pass(s)));
  assert.equal(options.find(o=>o.value==='pay').disabled,text.short>0);
 }
});
