import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import {createAirportAudio} from '../web/airport-audio.js';
import {airportDirection} from '../web/airport-instrument.js';
import {EXITS} from '../web/engine.js';

function setup(t){
 const calls=[],started=[],bus={};
 let allowed=true,unlocked=true;
 const ctx={
  currentTime:10,state:'running',
  async decodeAudioData(bytes){return {name:bytes[0],duration:3.3}},
  createBufferSource(){
   return {connect(){},disconnect(){},start(at,offset){started.push({source:this,at,offset})},stop(time){this.stopAt=time}};
  },
  createGain(){
   return {connect(dest){assert.equal(dest,bus)},disconnect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}};
  }
 };
 t.mock.method(globalThis,'fetch',async url=>{
  calls.push(url);
  return {ok:true,arrayBuffer:async()=>new Uint8Array([url.endsWith('mp3')?1:2])};
 });
 const audio=createAirportAudio({available:()=>allowed,context:()=>ctx,destination:()=>bus,ready:()=>unlocked,duck:()=>{}});
 t.after(()=>audio.dispose());
 return {audio,calls,started,ctx,mute(){allowed=false;audio.stop(0)},lock(){unlocked=false}};
}

test('airport recordings are optional and loaded only for the board, reusing each decode',async t=>{
 const {audio,calls,started}=setup(t);
 assert.equal(calls.length,0);
 audio.prepare();audio.prepare();
 await audio.play('signal');
 await audio.play('takeoff');
 await audio.play('signal');
 assert.deepEqual(calls,['./assets/audio/airport-signal.mp3','./assets/audio/airport-takeoff.m4a']);
 for(const path of calls){
  const file=await readFile(new URL('../web/'+path,import.meta.url));
  assert(file.length>40000&&file.length<70000);
 }
 assert.deepEqual(started.map(v=>v.source.buffer.name),[1,2,1]);
 assert.ok(started[0].source.stopAt>10&&started[0].source.stopAt<10.2);
});
test('a late signal cannot interrupt the flight, a closed board or muted effects',async t=>{
 const {audio,ctx,started,mute}=setup(t);
 const wait=[];
 ctx.decodeAudioData=bytes=>bytes[0]===1?new Promise(r=>wait.push(r)):{duration:3.36,name:2};
 const announcement=audio.play('signal');
 await setImmediate();
 await audio.play('takeoff');
 wait[0]({duration:3.3,name:1});await announcement;
 assert.deepEqual(started.map(v=>v.source.buffer.name),[2]);
 const closing=audio.play('signal');
 audio.stop();await closing;
 const muted=audio.play('takeoff');
 mute();await muted;
 assert.equal(started.length,1);
});
test('no audio plays before activation or when muted, unavailable audio does not block the flight',async t=>{
 const {audio,ctx,calls,started,mute,lock}=setup(t);
 ctx.decodeAudioData=async()=>{throw Error('codec unavailable')};
 await audio.play('takeoff');
 assert.equal(started.length,0);
 lock();await audio.play('signal');
 mute();audio.prepare();await audio.play('takeoff');
 assert.equal(calls.length,1);
 assert.equal(started.length,0);
});
test('the departure board keeps a local clock, replay control, five rows and the exact sector weights',()=>{
 const panel=airportDirection(EXITS,s=>s);
 assert.match(panel,/class="departures-clock"/);
 assert.match(panel,/data-action="airportSignal"/);
 const weights=[...panel.matchAll(/<strong>(.*?)<\/strong>/g)].map(m=>m[1].replace(/<[^>]+>/g,''));
 assert.deepEqual(weights,['4 × 20%','8%','4%','4%','4%']);
 assert.equal((panel.match(/class="flight-row /g)||[]).length,5);
});
