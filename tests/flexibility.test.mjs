import test from 'node:test';
import assert from 'node:assert/strict';
import {cardChoice,newGame,reduce} from '../web/engine.js';
import {deckEventContent} from '../web/deck-ui.js';
import {parseCampaign} from '../web/storage.js';

const routes=[
  {value:'1',district:'Уральский',gate:6,first:'Тюмень',third:'Челябинск',sixth:'courtAccusation'},
  {value:'2',district:'Сибирский',gate:18,first:'Омск',third:'Новосибирск',sixth:'president'},
  {value:'3',district:'Северо-Кавказский',gate:30,first:'Махачкала',third:'Грозный',sixth:'infrastructure'},
  {value:'4',district:'Приволжский',gate:42,first:'Самара',third:'Казань',sixth:'end'}
];

test('Указатели «Гибкости» связаны с карточками выходов, выбор доступен только действующему игроку',()=>{
  const game=newGame({players:[{persona:'lenin',bot:false},{persona:'nicholas',bot:false}]});
  game.players[0].position=19;
  game.decks.travel=['flexibility'];
  const choice=reduce(reduce(game,{type:'ROLL',dice:[1,2]}),{type:'TRAVEL'});
  const view=(viewer,connected=true)=>deckEventContent({...choice,network:{viewer,connected}});
  const html=view(0);
  const tickets=[...html.matchAll(/<button [^>]*data-action="cardChoice"[^>]*>/g)].map(m=>m[0]);
  assert.equal(tickets.length,routes.length);
  for(const [i,{district,gate,first,value}] of routes.entries()){
    assert.ok(html.includes(`<label for="gate-${value}">`));
    assert.ok(tickets[i].includes(`id="gate-${value}"`));
    assert.ok(tickets[i].includes(`data-value="${value}"`));
    assert.ok(tickets[i].includes(`${district} федеральный округ, выход ${String(gate).padStart(2,'0')}. Первый шаг — ${first}`));
    assert.doesNotMatch(tickets[i],/disabled/);
  }
  for(const inactive of [view(1),view(0,false)]){
    assert.equal(inactive.match(/data-action="cardChoice"[^>]* disabled/g)?.length,4);
  }
});

for(const airportMode of ['classic','political']){
  test(`«Гибкость» №3 — выход задаёт начало пути, а остановку определяет новый бросок (${airportMode})`,()=>{
    const game=newGame({airportMode,mode:'manual',human:'nicholas'});
    game.players[0].position=44;
    game.decks.travel=['flexibility'];
    const card=reduce(game,{type:'ROLL',dice:[1,1]});
    assert.equal(card.decision.card.number,3);
    const choice=reduce(card,{type:'TRAVEL'});
    assert.deepEqual(choice.transition.path,[47,0,1,2,3,4,5,6]);
    assert.equal(choice.players[0].cash,3000);
    assert.equal(choice.extraRoll,false);
    assert.deepEqual(cardChoice(choice),routes.map(({value,district,first})=>({
      value,label:district+' федеральный округ',details:first,disabled:false
    })));

    for(const {value,gate,third,sixth} of routes){
      const selected=reduce(choice,{type:'CARD_CHOICE',value});
      const ready=parseCampaign(JSON.stringify(selected));
      assert.equal(ready.current,choice.current);
      assert.equal(ready.round,choice.round);
      assert.equal(ready.players[0].cash,3000);
      assert.equal(ready.players[0].airportPending,false);
      assert.equal(ready.lastRoll,null);
      assert.equal(ready.lastExit.position,gate);
      assert.throws(()=>reduce(ready,{type:'AIRPORT_MOVE'}));

      const city=reduce(ready,{type:'ROLL',dice:[1,2]});
      assert.deepEqual(city.transition.path,[gate+1,gate+2,gate+3]);
      assert.equal(city.decision.kind,'city');
      assert.equal(city.decision.title,third);

      const stop=reduce(ready,{type:'ROLL',dice:[1,5]});
      assert.equal(stop.players[0].position,(gate+6)%48);
      assert.equal(stop.decision.kind,sixth);
      assert.equal(stop.players[0].cash,gate===42?4000:3000);
    }
  });
}
