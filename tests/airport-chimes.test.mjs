import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAirportAudio} from '../web/airport-audio.js';
import {toothTimes,wheelBuffer} from '../web/airport-chimes.js';
import {flightMotion} from '../web/airport-drive.js';

const plan=flightMotion(72);
const createBuffer=(channels,length,rate)=>{
 assert.equal(channels,1);
 const samples=new Float32Array(length);
 return {duration:length/rate,getChannelData:()=>samples};
};

test('the pawl follows the rotor teeth, including a partial turn from a finger gesture',()=>{
 for(const firstTick of [undefined,.03,8.5,14.4]){
  const times=toothTimes({...plan,firstTick});
  assert.equal(times.length,firstTick===14.4?69:70);
  times.forEach((ms,i)=>{
   const angle=plan.progress(ms/plan.duration)*plan.turns;
   assert.ok(Math.abs(angle-(firstTick??7.2)-i*14.4)<.05);
  });
  assert.ok(times[1]-times[0]>times[35]-times[34]);
  assert.ok(times.at(-1)-times.at(-2)>times[35]-times[34]);
 }
});

test('the rotor peaks at release, then coasts down in either direction',()=>{
 for(const launch of [null,{angle:-41,speed:.46},{angle:83.2,speed:.84}]){
  for(const center of [0,72,144,216,266.4,288,302.4,316.8]){
   const motion=flightMotion(center,launch);
   const {castDelay,duration,progress,turns}=motion;
   assert.equal(castDelay,800);
   assert.equal(duration,3750);
   const speed=ms=>(progress((ms+1)/duration)-progress(ms/duration))*turns;
   assert.ok(speed(0)<speed(400)&&speed(400)<speed(799));
   assert.ok(Math.abs(speed(799)-speed(800))<.001);
   assert.ok(speed(800)>speed(1750)&&speed(1750)>speed(3000));
   assert.ok(speed(duration-1)<.0001);
   const late=toothTimes(motion).filter(t=>t>2000);
   // The double-width President sector stops exactly between its two marks.
   const remaining=turns*(1-progress(late.at(-1)/duration));
   assert.ok(Math.abs(remaining-(center===266.4?14.4:7.2))<.05);
   assert.ok(late.length>5&&late.at(-1)>duration-750);
   for(let i=2;i<late.length;i++)assert.ok(late[i]-late[i-1]>late[i-1]-late[i-2]);
  }
 }
});

test('ivory impacts decay and the wheel uses no gameplay randomness',t=>{
 t.mock.method(Math,'random',()=>assert.fail('game randomness used by the wheel sound'));
 const hits=[1272,1384.1,1876.75,1988.85,2511,2623.1,2983,3065.6];
 assert.deepEqual(plan.impacts.map(t=>+(t*plan.duration).toFixed(2)),hits);
 for(const sampleRate of [44100,48000]){
  const ctx={sampleRate,createBuffer};
  const mix=wheelBuffer(ctx,plan).getChannelData(0);
  const ticks=wheelBuffer(ctx,{...plan,impacts:[]}).getChannelData(0);
  assert.equal(mix.length,Math.ceil(plan.duration*sampleRate/1000));
  assert.ok(ticks.some(v=>Math.abs(v)>.04));
  assert.equal(mix.at(-1),0);
  const peaks=hits.map(()=>0);
  const starts=hits.map(ms=>Math.round(ms*sampleRate/1000));
  let impact=-1;
  for(let i=0;i<mix.length;i++){
   assert.ok(Math.abs(mix[i])<.36);
   if(i===starts[impact+1])impact++;
   if(mix[i]===ticks[i])continue;
   assert.ok(impact>=0&&i-starts[impact]<sampleRate*.115);
   peaks[impact]=Math.max(peaks[impact],Math.abs(mix[i]-ticks[i]));
  }
  assert.ok(peaks.at(-1)>.065);
  for(let i=1;i<peaks.length;i++)assert.ok(peaks[i]<peaks[i-1]);
 }
});

test('the spin is independent of takeoff decoding and shares the effects bus and stop signal',async t=>{
 let ready=true,enabled=true,finish;
 const started=[],bus={};
 const ctx={sampleRate:44100,createBuffer,currentTime:1,state:'running',
  createGain(){return {connect(dest){assert.equal(dest,bus);},disconnect(){},
   gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}};},
  createBufferSource(){return {start(){started.push(this);},stop(){this.stopped=true;},connect(){},disconnect(){}};},
  decodeAudioData(){return {duration:3.36};}
 };
 t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>{finish=()=>resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)});}));
 const audio=createAirportAudio({available:()=>enabled,ready:()=>ready,context:()=>ctx,destination:()=>bus,duck(){}});
 t.after(()=>audio.dispose());
 const takeoff=audio.play('takeoff');
 await audio.spin(plan);
 assert.equal(started.length,1);
 finish();await takeoff;
 assert.equal(started.length,2);
 assert.ok(started.every(source=>!source.stopped));
 audio.stop(0);
 assert.ok(started.every(source=>source.stopped));
 enabled=false;await audio.spin(plan);
 enabled=true;ready=false;await audio.spin(plan);
 ready=true;const pending=audio.spin(plan);
 audio.stop();await pending;
 assert.equal(started.length,2);
});
