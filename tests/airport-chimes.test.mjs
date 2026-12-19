import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAirportAudio} from '../web/airport-audio.js';
import {toothTimes,wheelBuffer} from '../web/airport-chimes.js';

const plan={duration:2950,turns:1008,progress:t=>t*t*(3-2*t),impacts:[.16,.365,.58]};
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

test('ivory impacts decay and the wheel uses no gameplay randomness',t=>{
 t.mock.method(Math,'random',()=>assert.fail('game randomness used by the wheel sound'));
 for(const sampleRate of [44100,48000]){
  const ctx={sampleRate,createBuffer};
  const mix=wheelBuffer(ctx,plan).getChannelData(0);
  const ticks=wheelBuffer(ctx,{...plan,impacts:[]}).getChannelData(0);
  assert.equal(mix.length,Math.ceil(plan.duration*sampleRate/1000));
  assert.ok(ticks.some(v=>Math.abs(v)>.04));
  assert.equal(mix.at(-1),0);
  const peaks=[0,0,0];
  for(let i=0;i<mix.length;i++){
   assert.ok(Math.abs(mix[i])<.36);
   if(mix[i]===ticks[i])continue;
   const impact=plan.impacts.findIndex(t=>{
    const offset=i-Math.round(t*plan.duration*sampleRate/1000);
    return offset>=0&&offset<sampleRate*.115;
   });
   assert.ok(impact>=0);
   peaks[impact]=Math.max(peaks[impact],Math.abs(mix[i]-ticks[i]));
  }
  assert.ok(peaks[0]>peaks[1]&&peaks[1]>peaks[2]&&peaks[2]>.065);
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
