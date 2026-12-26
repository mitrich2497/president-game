import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PERSONAS} from '../web/engine.js';
import {FACTIONS,factionOf} from '../web/factions.js';
import {heroChoiceState,heroHistoryDetails,heroMeaningDetails} from '../web/character-selection.js';
import {defaultRoster,chooseHero,resizeRoster,setupScreen} from '../web/lobby.js';
import {flyerMarkup} from '../web/nomination-flyer.js';
import {CANDIDATE_ORDER,NOMINATION_COPY} from '../web/nomination-copy.js';
import {roomScreen} from '../web/multiplayer-ui.js';

test('each of the sixteen ballot entries opens its own print, reason and history',async()=>{
 const roster=resizeRoster(defaultRoster(),4);
 const subjects=Object.keys(PERSONAS);
 assert.equal(subjects.length,16);
 assert.deepEqual(Object.keys(NOMINATION_COPY).sort(),subjects.sort());
 assert.equal(new Set(Object.values(NOMINATION_COPY).map(c=>c.theme)).size,16);
 for(const faction of Object.keys(FACTIONS)){
  const {ids}=heroChoiceState(roster,0,{faction});
  assert.equal(ids.length,4);
  for(const id of ids){
   const hero=PERSONAS[id];
   assert.equal(factionOf(hero),faction);
   const html=setupScreen(roster,0,{faction,preview:id,sheet:true});
   const print=flyerMarkup(id);
   assert.match(html,/class="nomination sheet"/);
   assert.ok(html.includes('class="nom-final" data-action="startGame" data-persona="'+id+'"'));
   assert.doesNotMatch(html,/data-action="chooseHero"|Утвердить выбор/);
   assert.equal(html.match(/data-action="previewHero"/g).length,4);
   assert.ok(html.includes('candidate-flyer hero="'+id+'"'));
   assert.ok(html.includes('data-action="heroHistory" data-persona="'+id+'"'));
   assert.ok(html.includes('data-action="heroMeaning" data-persona="'+id+'"'));
   assert.ok(print.includes('<h2>'+hero.style+'</h2>'));
   assert.ok(print.includes('Почему такая способность?'));
   assert.ok(print.includes('src="./assets/nomination/portraits/'+id+'.webp"'));
   assert.equal(print.match(/<img /g).length,1);
   const artwork=await readFile(new URL('../web/assets/nomination/portraits/'+id+'.webp',import.meta.url));
   assert.equal(artwork.toString('ascii',8,12),'WEBP');
   assert.ok(heroHistoryDetails(id).includes(hero.name));
   assert.ok(heroMeaningDetails(id).includes(hero.style));
  }
 }
 assert.equal(flyerMarkup('constructor'),'');
 assert.match(flyerMarkup('anna',true),/loading="lazy"/);
 assert.match(flyerMarkup('anna'),/loading="eager"/);
});
test('browsing prints is provisional, local swaps preserve each player and their role',()=>{
 const roster=resizeRoster(defaultRoster(),6),snapshot=structuredClone(roster);
 const options={faction:'revolution',preview:'lenin'};
 assert.match(setupScreen(roster,0,options),/data-action="startGame" data-persona="lenin"[^>]*>.*Обменять и начать/);
 assert.deepEqual(roster,snapshot);
 const next=chooseHero(roster,0,'lenin');
 assert.deepEqual(next[0],{persona:'lenin',bot:false});
 assert.deepEqual(next[2],{persona:'catherine',bot:true});
 assert.match(setupScreen(next,0,options),/data-action="startGame" data-persona="lenin"[^>]*>.*Начать кампанию/);
 assert.equal(new Set(next.map(p=>p.persona)).size,6);
});
test('both arrows cycle through every candidate and keep ballot, flyer, era and history aligned',()=>{
 const roster=resizeRoster(defaultRoster(),6),snapshot=structuredClone(roster);
 const order=Object.keys(FACTIONS).flatMap(faction=>Object.keys(PERSONAS).filter(id=>factionOf(PERSONAS[id])===faction));
 assert.deepEqual(CANDIDATE_ORDER,order);
 assert.equal(new Set(order.map(id=>NOMINATION_COPY[id].symbol)).size,order.length);
 for(const online of [false,true])for(const direction of [1,-1]){
  let choice={preview:order[0],faction:factionOf(PERSONAS[order[0]])};
  for(let n=0;n<order.length;n++){
   const index=(n*direction+order.length)%order.length;
   const id=order[index],side=direction===1?'next':'prev';
   const html=setupScreen(roster,0,{...choice,sheet:true,online});
   assert.ok(html.includes('data-preview-persona="'+id+'" data-faction="'+choice.faction+'"'));
   assert.ok(html.includes('candidate-flyer hero="'+id+'"'));
   assert.ok(html.includes('class="nom-sheet-history" data-action="heroHistory" data-persona="'+id+'"'));
   assert.ok(html.includes('aria-label="Кандидат '+(index+1)+' из '+order.length+'"'));
   assert.ok(html.includes('<small>'+NOMINATION_COPY[id].summary+'</small>'));
   const step=html.match(new RegExp('class="nom-'+side+'" data-action="stepHero" data-persona="([^"]+)" data-faction="([^"]+)"'));
   assert.ok(step);
   choice={preview:step[1],faction:step[2]};
   assert.equal(choice.faction,factionOf(PERSONAS[choice.preview]));
  }
  assert.equal(choice.preview,order[0]);
 }
 assert.deepEqual(roster,snapshot);
});
test('online ballot can inspect occupied cards without taking them or offering local controls',()=>{
 const members=defaultRoster().map((p,id)=>({...p,id,name:'Игрок '+(id+1)}));
 assert.match(roomScreen({code:'ABC234',members,host:0,you:0}),/data-action="roomBallot"/);
 const render=(preview,connected=true)=>setupScreen(members,1,{online:true,faction:'empresses',preview,connected});
 const occupied=render('catherine');
 assert.match(occupied,/data-action="electRoomHero"[^>]*disabled/);
 assert.doesNotMatch(occupied,/data-action="(chooseHero|setupRoster|startGame)"/);
 assert.doesNotMatch(heroHistoryDetails('anna',true),/data-action="world"/);
 assert.match(render('anna'),/data-action="electRoomHero" data-persona="anna"\s*>/);
 assert.match(render('anna',false),/data-action="electRoomHero"[^>]*disabled/);
 assert.match(setupScreen(members,1,{online:true}),/class="nom-final" data-action="roomBallotBack"/);
});

test('ballot measures, engraved signs and diagram examples stay paired for each player',async()=>{
 const roster=defaultRoster(),stamps=new Set();
 const {candidateDiagram}=await import('../web/nomination-diagrams.js');
 for(const id of CANDIDATE_ORDER){
  const copy=NOMINATION_COPY[id],faction=factionOf(PERSONAS[id]);
  const diagram=candidateDiagram(id),leaflet=flyerMarkup(id);
  assert.ok(leaflet.includes(diagram)&&leaflet.includes('data-diagram="'+id+'"'));
  assert.ok(leaflet.includes(copy.trigger)&&!diagram.includes('undefined'));
  const position=leaflet.match(/background-position:([^"]+)/)[1];
  stamps.add(position);
  for(const online of [true,false]){
   const html=setupScreen(roster,0,{faction,preview:id,sheet:true,online});
   const row=html.split('data-action="previewHero" data-persona="'+id+'"')[1].split('</button>')[0];
   assert.ok(row.includes('<strong>'+copy.metric+'</strong>'));
   assert.ok(row.includes('background-position:'+position+'"'));
   assert.ok(html.includes('aria-description="'+copy.trigger));
  }
 }
 assert.equal(stamps.size,CANDIDATE_ORDER.length);
 assert.equal(candidateDiagram('__proto__'),'');
 for(const asset of ['insignia','miniatures']){
  const image=await readFile(new URL('../web/assets/nomination/'+asset+'.webp',import.meta.url));
  assert.equal(image.toString('ascii',8,12),'WEBP');
 }
});
test('leaflet examples distinguish alternatives, payments, support and movement',async()=>{
 const {candidateDiagram}=await import('../web/nomination-diagrams.js');
 const metrics=id=>Array.from(candidateDiagram(id).matchAll(/<text [^>]+>([^<]+)<\/text>/g),m=>m[1]);
 assert.deepEqual(metrics('catherine'),['500 млн ₽','+2% голосов','1 млрд ₽','+4% голосов']);
 assert.deepEqual(metrics('catherine_i'),['+500 млн ₽','В бюджет','или','+2%','Голосов']);
 assert.deepEqual(metrics('elizabeth'),['Без штаба','1%','2%','Со штабом','3%','6%']);
 assert.deepEqual(metrics('kolchak'),['или','5 шагов','10 шагов']);
 assert.deepEqual(metrics('brezhnev'),['1 млрд ₽','За круг','+500 млн','Бонус','1,5 млрд ₽','Итого']);
 assert.deepEqual(metrics('witte'),['−1','У себя','+1','У соперника']);
 assert.deepEqual(metrics('trotsky'),['Обычно','3','Троцкий','2']);
});
