import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AIRPORTS,PERSONAS,TILE_BY_ID,newGame,planMove,reduce} from '../web/engine.js';
import {piecePlacement,point,renderScreen,tileRect,candidateContent} from '../web/view.js';
import {CAMPAIGN_COLORS} from '../web/campaign-ui.js';
import {AVATAR_ASSETS} from '../web/design-assets.js';
import {boardChips,candidateMedal,chipDefs,getChipStyle,setChipStyle} from '../web/table-chips.js';
import {settingsContent} from '../web/settings-edition.js';
import {journeyStops,neighborMoves} from '../web/motion.js';

const fresh=(count=6)=>newGame({players:['nicholas','catherine','lenin','trotsky','kirov','brezhnev']
 .slice(0,count).map(persona=>({persona,bot:false}))});

test('Фишки от двух до шести участников разделены, в том числе у разных входов общего аэропорта',()=>{
 for(let n=2;n<=6;n++)for(const pos of [0,15,6]){
  const s=fresh(n);
  s.players.forEach((p,i)=>p.position=pos===6?AIRPORTS[i%4]:pos);
  if(pos===15)s.regions[pos]={owner:1,level:'regional_office',infrastructure:{0:1}};
  const pieces=s.players.map(p=>piecePlacement(p.position,p.id,s));
  for(const [i,a] of pieces.entries()){
   assert.equal(a.count,n);
   for(const b of pieces.slice(i+1))
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>(a.size+b.size)/2);
   if(pos!==6){
    const cell=tileRect(TILE_BY_ID[pos]);
    assert.ok(a.x-a.size/2>=cell.x+(pos===15?28:0));
    assert.ok(a.x+a.size/2<=cell.x+cell.w);
    assert.ok(a.y-a.size/2>=cell.y+22);
    assert.ok(a.y+a.size/2<=cell.y+cell.h-18);
   }
  }
 }
});

test('На поле один бронзовый портрет, у всех фишек остаются свои номера, в том числе в аэропорту',()=>{
 const s=fresh();
 for(const positions of [[0,0,0,0,0,0],[1,1,2,3,3,3],[6,18,30,42,3,1]]){
  s.players.forEach((p,i)=>p.position=positions[i]);
  const chips=boardChips(s,pos=>AIRPORTS.includes(pos)?null:tileRect(TILE_BY_ID[pos]),String);
  assert.match(chipDefs,/id="cameo-bronze"/);
  assert.equal(chips.match(/<image\b/g)?.length,1);
  assert.ok(chips.includes(`<image href="${AVATAR_ASSETS.nicholas}"`));
  assert.match(chips,/filter="url\(#cameo-bronze\)"/);
  const numbers=[...chips.matchAll(/class="chip-index"[^>]*>(\d+)<\/text>/g)].map(m=>+m[1]);
  assert.deepEqual(numbers.sort(),[1,2,3,4,5,6]);
  assert.equal(chips.match(/class="chip-turn"/g)?.length,1);
 }
});

test('Все портреты в карточке игрока используют свою эмаль и работают без поля',()=>{
 const paints=new Set();
 for(const [i,persona] of Object.keys(PERSONAS).entries()){
  const id=i%6,svg=candidateMedal({persona,id});
  const defs=new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  assert.ok(svg.includes(`<image href="${AVATAR_ASSETS[persona]}"`));
  assert.ok(svg.includes(`>${id+1}</text>`));
  paints.add(svg.match(/style="color:(#[a-f0-9]{6})"/i)[1]);
  assert.ok(defs.size>0);
  for(const name of defs)assert.ok(!chipDefs.includes(`id="${name}"`));
  for(const [,name] of svg.matchAll(/(?:href="|url\()#([\w-]+)/g))
   assert.ok(defs.has(name),name);
 }
 assert.equal(paints.size,6);
 assert.ok(candidateContent(fresh(3),2).includes('ledger-chip-seat'));
});

test('Персонаж в панели хода, на развёрнутом поле и на фишке меняется вместе с правом решения',()=>{
 const s=fresh(4);
 const verify=(actor,heading,expanded=false)=>{
  const html=renderScreen(s,0,1,false,null,{boardExpanded:expanded});
  const src=AVATAR_ASSETS[s.players[actor].persona];
  const header=html.split(expanded?'class="map-turn"':'class="turnhead"')[1].split('</strong>')[0];
  assert.ok(header.includes(`data-actor="${actor}"`));
  assert.ok(header.includes(`src="${src}"`));
  assert.ok(header.includes(heading));
  assert.ok(html.includes(`id="pawn-${actor}" class="pawn active"`));
  assert.ok(html.includes(`--turn-tint:${CAMPAIGN_COLORS[actor]}`));
  assert.ok(html.includes(`<image href="${src}"`));
 };
 verify(0,'Ход игрока 1');
 s.current=1;
 verify(1,'Ход игрока 2');
 s.network={viewer:0,connected:true};
 verify(1,'Ход соперника',true);
 Object.assign(s,{phase:'decision',decision:{kind:'end',recipient:0,title:'Ответ',text:'Готово'}});
 verify(0,'Ваше решение');
 s.network.viewer=1;
 verify(0,'Решение соперника',true);
 Object.assign(s,{phase:'finished',decision:null,winner:2});
 verify(2,'Кампания завершена');
});

test('Оформление на этом устройстве не меняет позицию, право хода и данные комнаты',t=>{
 t.after(()=>setChipStyle('cameo'));
 const s=fresh(6);
 s.current=2;
 s.network={viewer:5,connected:true};
 s.phase='decision';
 s.decision={kind:'end',recipient:1,title:'Ответ',text:'Готово'};
 const old=structuredClone(s);
 setChipStyle('unknown');
 assert.equal(getChipStyle(),'cameo');
 const render=()=>renderScreen(s,0,1,false,null);
 const initial=render();
 assert.doesNotMatch(initial,/assets\/mint\//);
 setChipStyle('mint');
 const minted=render();
 assert.match(minted,/id="pawn-1" class="pawn active"/);
 assert.match(minted,/data-detail="compact" data-chip-persona="catherine" data-chip-style="mint"/);
 assert.deepEqual(minted.match(/assets\/mint\/[\w-]+\.webp/g),['assets/mint/catherine.webp']);
 const placement=html=>html.match(/<g id="pawn-[^>]+>/g);
 assert.deepEqual(placement(minted),placement(initial));
 const modal=settingsContent('chips',{chipPlayer:s.players[1]});
 assert.match(modal,/data-style="mint" aria-pressed="true"/);
 assert.match(modal,/data-style="cameo" aria-pressed="false"/);
 assert.match(modal,/preview-mint-mint-window/);
 assert.match(modal,/preview-cameo-cameo-bronze/);
 const names=[...(minted+modal+candidateContent(s,1)).matchAll(/\bid="([\w-]*(?:chip-|mint-|cameo-)[\w-]*)"/g)].map(m=>m[1]);
 assert.equal(new Set(names).size,names.length);
 assert.deepEqual(s,old);
 setChipStyle('cameo');
 assert.ok(render().includes(AVATAR_ASSETS.catherine));
 assert.doesNotMatch(render(),/assets\/mint\//);
});

test('У всех кандидатов есть своя монета с цветным номером игрока',t=>{
 t.after(()=>setChipStyle('cameo'));
 setChipStyle('mint');
 for(const [i,persona] of Object.keys(PERSONAS).entries()){
  const id=i%6,html=candidateMedal({id,persona});
  const url=`./assets/mint/${persona}.webp`;
  assert.ok(html.includes(`href="${url}"`));
  assert.match(html,/clip-path="url\(#ledger-mint-window\)"/);
  assert.ok(html.includes(`>${id+1}</text>`));
  const file=readFileSync(new URL('../web/'+url,import.meta.url));
  assert.equal(file.toString('ascii',8,12),'WEBP');
 }
});

test('При передаче решения подсвечивается клетка отвечающего, выбор прежней клетки сохраняется',()=>{
 const s=fresh(2);
 s.players[0].position=12;
 s.players[1].position=2;
 s.phase='decision';
 s.decision={kind:'end',recipient:1,title:'Ответ',text:'Готово'};
 const html=renderScreen(s,12,1,false,null);
 assert.match(html,/class="tile-hotspot selected" data-tile="12" tabindex/);
 assert.match(html,/data-tile="2" data-turn-space=/);
 assert.equal(html.match(/data-turn-space=/g).length,1);
});

test('Одиночная фишка шестого игрока занимает центр и сохраняет номер и цвет',()=>{
 const s=fresh(),grouped=piecePlacement(0,5,s);
 s.players[5].position=3;
 const alone=piecePlacement(3,5,s);
 assert.equal(alone.count,1);
 assert.ok(alone.size>grouped.size*1.8);
 assert.deepEqual(point(3,5,s),point(3,0));
 const copy=structuredClone(s);
 const html=renderScreen(s,3,1,false,null);
 assert.deepEqual(s,copy);
 assert.equal((html.match(/class="chip-index"/g)||[]).length,s.players.length);
 assert.equal((html.match(/class="pawn active"/g)||[]).length,1);
 for(const p of s.players){
  const tag=html.match(new RegExp('<g id="pawn-'+p.id+'"[^>]*>'))?.[0];
  assert.ok(tag?.includes('фишка '+(p.id+1)));
  assert.ok(tag.includes(CAMPAIGN_COLORS[p.id]));
  assert.ok(tag.includes('role="button" tabindex="0"'));
 }
});

test('Путь начинается в прежней группе и заканчивается точно на новом месте фишки',()=>{
 const before=fresh();
 before.players[0].position=5;
 const after=structuredClone(before);
 after.players[5].position=5;
 const stops=journeyStops({from:0,player:5,path:planMove(0,5).path},before,after);
 assert.deepEqual(stops[0],{...point(0,5,before),position:0});
 assert.deepEqual(stops.at(-1),{...point(5,5,after),position:5});
 assert.equal(stops.length,6);
});

test('Соседи занимают свои места при отрыве и при посадке, включая общий аэропорт',()=>{
 for(const [start,end] of [[0,5],[5,6],[6,19]]){
  const before=fresh(4);
  before.players[0].position=start;
  before.players[1].position=start===6?30:start;
  before.players[2].position=end===6?18:end;
  before.players[3].position=1;
  const after=structuredClone(before);
  after.players[0].position=end;
  const moves=neighborMoves(0,before,after);
  assert.deepEqual(moves.map(m=>[m.id,m.leaving]),[[1,true],[2,false]]);
  for(const {id,from,to} of moves){
   const position=before.players[id].position;
   assert.deepEqual(from,piecePlacement(position,id,before));
   assert.deepEqual(to,piecePlacement(position,id,after));
  }
 }
});

test('Старт и бросок используют отдельное оформление, у одиночного кубика карты нет обода',()=>{
 const s=fresh(2);
 assert.ok(renderScreen(s,0,1,false,null).includes('salon/itinerary.webp'));
 const roll=renderScreen(s,0,1,true,[2,3]);
 assert.ok(roll.includes('class="casting-tray"'));
 assert.ok(roll.includes('<strong>5</strong>'));
 s.players[0].position=35;
 s.decks.swan=['chance'];
 const swan=reduce(s,{type:'ROLL',dice:[4,1]});
 const rollOne=renderScreen(reduce(swan,{type:'SWAN',accept:true}),40,1,true,[1]);
 assert.ok(rollOne.includes('class="dice-theatre card-toss"'));
 assert.ok(!rollOne.includes('class="casting-tray"'));
});

test('Доход города отличается от платы, учтены способности строителей и неполная история',()=>{
 const s=fresh(4);
 const city=s.regions[15]={owner:0,level:'base',infrastructure:{1:1,3:1}};
 let html=candidateContent(s,0);
 assert.ok(html.includes('Троцкий · 1/2 до перехвата'));
 assert.ok(html.includes('Нет данных'));
 city.rentCollected=750;city.rentPartial=true;
 html=candidateContent(s,0);
 assert.ok(html.includes('Доход с обновления'));
 assert.ok(html.includes('750 млн ₽'));
 city.rentCollected=0;delete city.rentPartial;
 assert.ok(candidateContent(s,0).includes('Получено <em>0 ₽'));
});
