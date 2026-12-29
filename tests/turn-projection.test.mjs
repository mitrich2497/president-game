import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,planMove} from '../web/engine.js';
import {rollForecast} from '../web/tactics.js';
import {renderScreen} from '../web/view.js';

function fromOmsk(){
 const state=newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))});
 state.players[0].position=19;
 return state;
}

test('turn panel defaults to one roll action and suppresses a stale preview after opt-out',()=>{
 const state=fromOmsk();
 for(const ui of [{},{forecast:true},{forecastEnabled:false,forecast:true}]){
  const html=renderScreen(state,19,1,false,null,ui);
  assert.equal(html.match(/data-action="roll"/g)?.length,1);
  assert(html.includes('class="rp-home"'));
  assert(!/data-action="forecast"|class="rp-route"|class="forecast-board"/.test(html));
 }
 const enabled=renderScreen(state,19,1,false,null,{forecastEnabled:true});
 assert(enabled.includes('data-action="forecast"'));
 assert(!enabled.includes('class="rp-route"'));
});

test('the preview in the turn panel uses the actual move destinations without modifying the game',()=>{
 const state=fromOmsk(),before=structuredClone(state);
 const forecast=rollForecast(state);
 assert.deepEqual(forecast.map(f=>f.ways),[1,2,3,4,5,6,5,4,3,2,1]);
 for(const f of forecast)assert.equal(f.position,planMove(19,f.sum).to);
 const html=renderScreen(state,19,1,false,null,{forecastEnabled:true,forecast:true,forecastSum:7});
 const route=html.match(/<section class="rp-route".*?<\/section>/s)?.[0];
 assert(route&&html.indexOf(route)>html.indexOf('<aside class="order '));
 assert.equal(route.match(/data-action="forecastSum"/g)?.length,11);
 assert.match(route,/Клетка 26/);
 assert.match(route,/Юрист/);
 assert.match(route,/16,7%/);
 assert.equal(html.match(/data-action="roll"/g)?.length,1);
 assert.deepEqual(state,before);
});

test('starting a roll keeps the same turn panel and locks both controls while the dice move',()=>{
 const html=renderScreen(fromOmsk(),19,1,true,[3,4],{forecastEnabled:true,forecast:true,forecastSum:7});
 assert(html.includes('class="rp-home"'));
 assert(!/class="rp-route"|class="forecast-board"/.test(html));
 assert.match(html,/data-action="roll" disabled/);
 assert.match(html,/data-action="forecast" disabled[^>]*aria-pressed="false"/);
});

test('compact routes show the start award and constrain the preview to the two-dice range',()=>{
 const state=fromOmsk();
 state.players[0].position=45;
 const preview=forecastSum=>renderScreen(state,45,1,false,null,{forecastEnabled:true,forecast:true,forecastSum});
 const phone=preview(7);
 assert.match(phone,/class="rp-compact">.*За старт \+1 млрд ₽/);
 assert.match(phone,/class="rp-stepper"[\s\S]*Прогноз · 7 шагов/);
 assert.match(preview(2),/data-action="forecastStep" data-sum="1"[^>]+disabled/);
 assert.match(preview(12),/data-action="forecastStep" data-sum="13"[^>]+disabled/);
});
