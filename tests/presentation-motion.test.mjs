import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cardDiePose} from '../web/card-cube.js';
import {animateDice,settleDice,skipDice} from '../web/dice-motion.js';
import {airportInstrument,dialPlate,spinAirportNeedle} from '../web/airport-instrument.js';
import {EXITS} from '../web/engine.js';

test('airport leather stays upright and registered to the seven routes on both dials',()=>{
 // If the order or odds change, review the relief artwork before shipping.
 assert.deepEqual(EXITS.map(e=>[e.district||e.name,e.chance]),[
  ['УФО',20],['СФО',20],['СКФО',20],['ПФО',20],
  ['Президент',10],['Под следствием',5],['Остановка у суда',5]
 ]);
 for(const svg of [airportInstrument(EXITS),dialPlate(EXITS,true)]){
  const images=svg.match(/<image\b[^>]+>/g);
  assert.equal(images.length,1);
  assert.match(images[0],/route-leather\.webp/);
  assert.doesNotMatch(images[0],/transform/);
  assert.deepEqual([...svg.matchAll(/data-sector="(\d+)"/g)].map(m=>Number(m[1])),EXITS.map(e=>e.value));
 }
});

test('card die is a rigid body, bounces twice and rests face up',()=>{
 const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
 for(let i=0;i<=120;i++){
  const {x,y,z,height}=cardDiePose(i/120);
  for(const vector of [x,y,z])assert.ok(Math.abs(dot(vector,vector)-1)<1e-8);
  assert.ok(Math.abs(dot(x,y))+Math.abs(dot(y,z))+Math.abs(dot(z,x))<1e-8);
  assert.ok(height>=0);
 }
 for(const hit of [.39,.70,.87,1])assert.equal(cardDiePose(hit).height,0);
 assert.ok(cardDiePose(.545).height>cardDiePose(.785).height&&cardDiePose(.785).height>0);
 assert.ok(cardDiePose(1).z[2]>.93);
});

test('the card renderer is never started for a movement pair',async()=>{
 const stage={querySelectorAll:()=>[],classList:{add(){}},querySelector:()=>null};
 globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>stage});
 try{
  const result=animateDice([2,4],{reduced:false});
  settleDice();
  await result;
 }finally{delete globalThis.document;}
});

test('show result reveals the saved card roll once, continue closes it',async()=>{
 const button={textContent:'Показать результат'},states=[],sounds=[];
 const stage={querySelectorAll:()=>[],classList:{add:name=>states.push(name)},
  querySelector:sel=>sel==='.dice-skip'?button:null};
 globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>stage});
 try{
  let closed=false;
  const result=animateDice([4],{reduced:false,play:cue=>sounds.push(cue)}).then(()=>{closed=true;});
  skipDice();
  await Promise.resolve();
  assert.equal(closed,false);
  assert.deepEqual(states,['throwing','settled']);
  assert.equal(button.textContent,'Продолжить');
  skipDice();
  await result;
  assert.deepEqual(sounds,['diceLand']);
  assert.equal(closed,true);
 }finally{settleDice();delete globalThis.document;}
});

test('airport points to each resolved sector and keeps it through cancel and reduced motion',async()=>{
 globalThis.document=new EventTarget();
 try{
  const centers=[0,72,144,216,270,297,315];
  for(let i=1;i<=centers.length;i++){
   let frames,abort;
   const needle={style:{},animate(keyframes){
    frames=keyframes;
    const finished=new Promise((_,reject)=>{abort=reject;});
    return {finished,cancel:()=>abort(new Error('interrupted'))};
   }};
   const done=spinAirportNeedle(needle,i);
   assert.equal(frames[0].transform,'rotate(36deg)');
   assert.equal(needle.style.transform,'rotate('+centers[i-1]+'deg)');
   assert.equal(frames.at(-1).transform,'rotate('+(720+centers[i-1])+'deg)');
   document.dispatchEvent(new Event('visibilitychange'));
   await done;
   frames=null;
   const still={...needle,style:{}};
   await spinAirportNeedle(still,i,true);
   assert.equal(still.style.transform,needle.style.transform);
   assert.equal(frames,null);
  }
 }finally{delete globalThis.document;}
});
