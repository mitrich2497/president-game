import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,SWAN,TRAVEL,reduce} from '../web/engine.js';
import {publicArrivalArt} from '../web/arrival-art.js';
import {deckEventContent} from '../web/deck-ui.js';
import {railPass} from '../web/rail-pass.js';
import {counselPanel} from '../web/counsel.js';
import {parseCampaign} from '../web/storage.js';

const start=()=>newGame({players:['catherine','nicholas','anna'].map(persona=>({persona,bot:false}))});
const forbid=(o,keys)=>keys.forEach(k=>Object.defineProperty(o,k,{get:()=>assert.fail(k+' is private')}));
const icon=()=>'';
test('The arrival request matches the visible scene and never consults a hidden pile, hand or future draw',()=>{
 const s=start();
 assert.deepEqual(publicArrivalArt(s),[]);
 s.phase='decision';
 for(const [kind,cards] of [['swan',SWAN],['travel',TRAVEL]]){
  for(const card of cards){
   s.decision={kind,actor:0,card};
   const html=kind==='travel'?railPass(s,{icon}):deckEventContent(s);
   const preview=structuredClone(s);
   forbid(preview,['decks','discard']);
   preview.players.forEach(p=>forbid(p,['hand']));
   const urls=publicArrivalArt(preview);
   assert.ok(urls.length);
   assert.ok(html.includes(urls[0]),card.id+' '+urls[0]);
   assert.equal(urls.length>1,html.includes('rail-paper'));
   if(kind==='swan'){
    preview.network={viewer:1,connected:true};
    assert.deepEqual(publicArrivalArt(preview),[]);
   }
  }
 }
 s.phase='finished';
 assert.deepEqual(publicArrivalArt(s),[]);
});
test('Only public backs and props are warmed on the lawyer square',()=>{
 const s=reduce(start(),{type:'ROLL',dice:[1,1]});
 const panel=counselPanel(s,{icon});
 forbid(s,['decks']);s.players.forEach(p=>forbid(p,['hand']));
 const urls=publicArrivalArt(s);
 assert.ok(urls.some(src=>src.endsWith('back-lawyer.webp')&&panel.includes(src)));
 assert.equal(urls.some(src=>/lawyer-\d/.test(src)),false);
});
test('An optional court reward may be declined without paging through a large city list',()=>{
 const s=start();
 const cards=['clean','common-victory'];
 const rest=s.decks.lawyer.concat(...s.players.map(p=>p.hand)).filter(c=>!cards.includes(c));
 for(const p of s.players)p.hand=p.id===0?cards:rest.splice(0,2);
 s.decks.lawyer=rest;s.players[0].position=9;
 for(const n of [1,3,5,7,9,11,13,15])s.regions[n]={owner:2,level:'base'};
 const visit=reduce(s,{type:'ROLL',dice:[1,2]});
 const pick=[0,1].reduce((state,index)=>reduce(state,{type:'COURT_RESPONSE',accept:true,index}),visit);
 assert.ok(parseCampaign(JSON.stringify(pick)));
 assert.equal(pick.decision.purpose,'legal-hq');
 const html=deckEventContent(pick);
 assert.equal(html.match(/data-action="cardChoice"/g).length,9);
 assert.equal(html.match(/data-value="continue"/g).length,1);
 assert.ok(html.indexOf('data-value="continue"')<html.indexOf('pr-tickets'));
 const next=reduce(pick,{type:'CARD_CHOICE',value:'continue'});
 assert.deepEqual(next.regions,pick.regions);
});
