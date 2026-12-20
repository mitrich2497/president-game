import test from 'node:test';
import assert from 'node:assert/strict';
import {EXITS,POLITICAL_EXITS} from '../web/engine.js';
import {airportArrival,airportDirection,dialPlate,flightIcon,routeKey,spinAirportWheel} from '../web/airport-instrument.js';
import {toothTimes} from '../web/airport-chimes.js';

test('political dial and route key use the same four symbols, effects and probabilities',()=>{
 const panel=airportDirection(POLITICAL_EXITS,text=>text);
 const key=routeKey(POLITICAL_EXITS);
 assert.match(airportArrival(text=>text,'political'),/определит событие/);
 assert.match(airportArrival(text=>text),/определит направление/);
 assert.doesNotMatch(airportDirection(EXITS,text=>text),/political-dial|Политическая рулетка/);
 for(const view of [panel,dialPlate(POLITICAL_EXITS,true)]){
  assert.match(view,/political-dial\.webp/);
  assert.doesNotMatch(view,/undefined|flight-dial\.webp|flight-reliefs\.webp/);
  assert.deepEqual([...view.matchAll(/data-sector="(\d+)"/g)].map(m=>Number(m[1])),[9,10,11,12]);
 }
 for(const view of [panel,key]){
  assert.doesNotMatch(view,/Федеральный округ|Остановка у суда|Свободный выбор/);
  assert.equal((view.match(/class="flight-row /g)||[]).length,4);
  for(const exit of POLITICAL_EXITS){
   const row=view.split('class="flight-row flight-'+exit.value+'">')[1].split('</div>')[0];
   assert.ok(row.includes(flightIcon(exit.value)));
   assert.ok(row.includes(exit.name));
   assert.ok(row.replace(/<[^>]+>/g,'').includes('25%'));
  }
 }
 assert.match(routeKey(POLITICAL_EXITS,true),/Без пропуска/);
 assert.match(panel,/Пропуск хода/);
});

test('political results land upright and in sync with the pawl, without throwing or sounding dice',async t=>{
 const original=new Map(['document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]));
 t.after(()=>{for(const [k,v] of original)if(v===undefined)delete globalThis[k];else globalThis[k]=v;});
 globalThis.document=new EventTarget();
 globalThis.requestAnimationFrame=()=>1;
 globalThis.cancelAnimationFrame=()=>{};
 for(const [i,{value}] of POLITICAL_EXITS.entries()){
  const center=[315,45,135,225][i];
  for(const launch of [null,{angle:86,speed:.42},{angle:-32,speed:.72}]){
   const reduced=launch===null;
   let plan,frames;
   const marks={style:{}},pace={},title={};
   const panel={querySelector:s=>({'.flight-pace':pace,'.flight-title span':title}[s])};
   const rotor={style:{},animate(keyframes){
    frames=keyframes;
    return {currentTime:0,finished:Promise.resolve(),cancel(){}};
   }};
   const wheel={classList:{add(){},remove(){}},closest:()=>panel,
    querySelector:s=>({'.flight-rotor':rotor,'.landing-marks':marks}[s]),
    append(){assert.fail('political sectors do not launch dice');}};
   await spinAirportWheel(wheel,value,[6,6],reduced,{launch,onStart:p=>{plan=p;}});
   assert.equal(rotor.style.transform,'rotate(-'+center+'deg)');
   assert.equal(marks.style.transform,'rotate('+center+'deg)');
   assert.equal((marks.innerHTML.match(/data-mark=/g)||[]).length,4);
   assert.ok(marks.innerHTML.includes('data-mark="'+value+'" class="landing-mark landed-here"'));
   assert.equal(title.textContent,'СОБЫТИЕ');
   assert.equal(pace.hidden,true);
   if(reduced){assert.equal(frames,undefined);assert.equal(plan,undefined);continue;}
   assert.deepEqual(plan.impacts,[]);
   assert.equal(plan.pitch,15);
   assert.equal(Math.abs((plan.end+center)%360),0);
   assert.equal(frames.at(-1).transform,'rotate('+plan.end+'deg)');
   for(const time of toothTimes(plan)){
    const rotation=plan.from+plan.progress(time/plan.duration)*(plan.end-plan.from);
    assert.ok(Math.abs(Math.abs(rotation%15)-7.5)<.15);
   }
  }
 }
});
