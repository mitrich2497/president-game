import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cardDiePose} from '../web/card-cube.js';
import {animateDice,settleDice,skipDice} from '../web/dice-motion.js';
import {airportDirection,airportInstrument,dialPlate,flightIcon,routeKey,spinAirportWheel,castPosition} from '../web/airport-instrument.js';
import {EXITS} from '../web/engine.js';

test('airport leather stays upright and registered to the eight routes on both dials',()=>{
 // If the order or odds change, review the relief artwork before shipping.
 assert.deepEqual(EXITS.map(e=>[e.district||e.name,e.chance]),[
  ['УФО',20],['СФО',20],['СКФО',20],['ПФО',20],
  ['Президент',8],['Под следствием',4],['Остановка у суда',4],['Свободный выбор',4]
 ]);
 for(const svg of [airportInstrument(EXITS),dialPlate(EXITS,true)]){
  const images=svg.match(/<image\b[^>]+>/g);
  assert.equal(images.length,1);
  assert.match(images[0],/href="[^"]+"/);
  assert.doesNotMatch(images[0],/transform/);
  assert.deepEqual([...svg.matchAll(/data-sector="(\d+)"/g)].map(m=>Number(m[1])),EXITS.map(e=>e.value));
 }
});

test('airport legend and rule key use the same unique emblems for the two court outcomes and free choice',()=>{
 const panel=airportDirection(EXITS,label=>label);
 const key=routeKey(EXITS);
 assert.match(panel,/Любая из 44 клеток/);
 const emblems=new Set();
 for(const {value,chance,name} of EXITS.slice(4)){
  const icon=flightIcon(value);
  emblems.add(icon);
  for(const view of [panel,key]){
   const row=view.split('class="flight-row flight-'+value+'">')[1].split('</div>')[0];
   assert.ok(row.includes(icon));
   assert.ok(row.includes(name));
   assert.ok(row.replace(/<[^>]+>/g,'').includes(chance+'%'));
  }
 }
 assert.equal(emblems.size,4);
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

test('the two airport dice rebound in the ring without crossing each other',()=>{
 for(let step=0;step<=100;step++){
  const [a,b]=[0,1].map(i=>castPosition(step/100,i));
  for(const [x,y] of [a,b])assert.ok(Math.hypot(x-617,y-618)<=400);
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>160);
 }
});

test('the rotor brings each sector to north through interruption or reduced motion',async()=>{
 globalThis.document=Object.assign(new EventTarget(),{createElement(){
  return {style:{},setAttribute(){},getContext(){return null;},remove(){this.removed=true;}};
 }});
 try{
  const dial=airportInstrument(EXITS);
  assert.match(dial,/class="wheel-needle" aria-hidden/);
  assert.match(dial,/class="flight-rotor"/);
  const centers=[0,72,144,216,266.4,288,302.4,316.8];
  for(let i=1;i<=centers.length;i++){
   let frames,abort;
   function mock(){
    const rotor={style:{},animate(keyframes){
     frames=keyframes;
     const finished=new Promise((_,reject)=>{abort=reject;});
     return {finished,cancel:()=>abort(new Error('interrupted'))};
    }};
    const casts=[],marks={style:{}},pace={};
    const wheel={classList:{add(){}},clientWidth:320,
     querySelector:key=>key==='.flight-rotor'?rotor:marks,
     closest:()=>({querySelector:()=>pace}),append:cast=>casts.push(cast)};
    return {wheel,rotor,casts,marks,pace};
   }
   for(const reduced of [false,true]){
    const {wheel,rotor,casts,marks,pace}=mock();
    frames=null;
    const done=spinAirportWheel(wheel,i,[1,3],reduced);
    assert.equal(rotor.style.transform,'rotate('+(-centers[i-1])+'deg)');
    if(reduced)assert.equal(frames,null);
    else{
     assert.equal(frames[0].transform,'rotate(0deg)');
     assert.equal(frames.at(-1).transform,'rotate('+(1080-centers[i-1])+'deg)');
     assert.equal(casts.length,2);
     document.dispatchEvent(new Event('visibilitychange'));
    }
    await done;
    assert.equal((marks.innerHTML.match(/data-mark=/g)||[]).length,8);
    assert.deepEqual(casts.filter(c=>!c.removed).map(c=>c.textContent),i<=4?[1,3]:[]);
    assert.equal(pace.hidden,i>4);
    if(i<=4)assert.match(pace.innerHTML,/4 шага/);
   }
  }
 }finally{delete globalThis.document;}
});

test('the wheel accelerates alone, then the dice fall in sequence and the saved outcome survives interruption',async t=>{
 let onFrame,finish;
 const original=new Map(['document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]));
 t.after(()=>{for(const [k,v] of original)if(v===undefined)delete globalThis[k];else globalThis[k]=v;});
 globalThis.document=Object.assign(new EventTarget(),{createElement(){
  return {style:{},setAttribute(){},getContext(){return null;},remove(){this.removed=true;}};
 }});
 globalThis.requestAnimationFrame=fn=>{onFrame=fn;return 1;};
 globalThis.cancelAnimationFrame=()=>{};
 for(const value of [2,7]){
  const bodies=[],marks={style:{}},pace={},title={};
  const motion={currentTime:0,finished:new Promise(done=>{finish=done;}),cancel:()=>finish()};
  const rotor={style:{},animate:()=>motion};
  const panel={querySelector:s=>({'.flight-pace':pace,'.flight-title span':title}[s])};
  const wheel={isConnected:true,clientWidth:320,classList:{add(){},remove(){}},
   querySelector:s=>({'.flight-rotor':rotor,'.landing-marks':marks}[s]),
   closest:()=>panel,append:el=>bodies.push(el)};
  const done=spinAirportWheel(wheel,value,[6,3]);
  const visibleAt=ms=>{
   motion.currentTime=ms;onFrame();
   return bodies.filter(el=>!el.removed&&Number(el.style.opacity)>0).length;
  };
  assert.equal(visibleAt(600),0);
  assert.equal(visibleAt(800),0);
  assert.equal(visibleAt(880),1);
  assert.equal(visibleAt(1070),2);
  document.dispatchEvent(new Event('visibilitychange'));
  await done;
  assert.equal(title.textContent,'МАРШРУТ');
  assert.match(marks.innerHTML,new RegExp('data-mark="'+value+'" class="landing-mark landed-here"'));
  assert.deepEqual(bodies.filter(el=>!el.removed).map(el=>el.textContent),value===2?[6,3]:[]);
  assert.equal(pace.hidden,value!==2);
 }
});
