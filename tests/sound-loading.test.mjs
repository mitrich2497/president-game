import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import {createSoundscape,loadStudioRecording} from '../web/sound.js';
import {STUDIO_FOLEY} from '../web/studio-foley.js';

test('studio effects request the small AAC file at low priority, with WAV only if needed',async t=>{
 const originalFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=originalFetch;});
 const requests=[];
 globalThis.fetch=async (url,options)=>{
  requests.push(url);
  assert.equal(options.priority,'low');
  return new Response(await readFile(new URL('../web/'+url,import.meta.url)));
 };
 const aac='./assets/audio/foley-studio.m4a';
 const context={decodeAudioData:async data=>data.byteLength};
 const size=await loadStudioRecording(context);
 assert.deepEqual(requests,[aac]);
 assert.ok(size>0&&size<1_100_000);
 requests.length=0;
 const fallback=await loadStudioRecording({async decodeAudioData(data){
  if(data.byteLength===size)throw new Error('Unsupported codec');
  return data.byteLength;
 }});
 assert.deepEqual(requests,[aac,STUDIO_FOLEY.src]);
 assert.ok(fallback>size);
});

test('a failed connection does not trigger an 8 MB recording download',async t=>{
 const originalFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=originalFetch;});
 const requests=[];
 globalThis.fetch=async url=>{
  requests.push(url);
  return new Response('',{status:503});
 };
 await assert.rejects(loadStudioRecording({decodeAudioData:async()=>null}),/unavailable/);
 assert.deepEqual(requests,['./assets/audio/foley-studio.m4a']);
});

test('muted effects defer the recording until unmuted and fetch only once',async t=>{
 const old=globalThis.AudioContext;
 globalThis.AudioContext=class{
  state='running';
  createGain(){return {gain:{},connect(){}};}
  async close(){}
 };
 let loads=0;
 const sound=createSoundscape({enabled:true,effectsVolume:0,recordingLoader:()=>{loads++;}});
 t.after(()=>{sound.dispose();globalThis.AudioContext=old;});
 assert.equal(await sound.unlock(),true);
 assert.equal(loads,0);
 sound.setEffectsVolume(.5);
 sound.setEffectsVolume(0);
 sound.setEffectsVolume(.8);
 await sound.unlock();
 assert.equal(loads,1);
});

test('a pending studio download does not block cues or music',async t=>{
 let recordingLoads=0,musicStarts=0,resolveRecording;
 const recording=new Promise(resolve=>{resolveRecording=resolve;});
 const started=[];
 const parameter=()=>({
  value:1,cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},
  linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}
 });
 const node=()=>({connect(){},disconnect(){}});
 const voice=()=>({...node(),start(){started.push(this);},stop(){}});
 const oldAudio=globalThis.Audio,oldContext=globalThis.AudioContext;
 globalThis.AudioContext=class {
  currentTime=0;
  state='suspended';
  destination={};
  async resume(){this.state='running';}
  async suspend(){this.state='suspended';}
  async close(){this.state='closed';}
  createGain(){return {...node(),gain:parameter()};}
  createOscillator(){return {...voice(),frequency:parameter()};}
  createMediaElementSource(){return node();}
  createBufferSource(){return voice();}
 };
 globalThis.Audio=class {
  paused=true;
  setAttribute(){}
  addEventListener(){}
  load(){}
  async play(){this.paused=false;musicStarts++;}
  pause(){this.paused=true;}
 };
 const sound=createSoundscape({
  enabled:true,musicEnabled:true,
  recordingLoader:()=>{recordingLoads++;return recording;}
 });
 t.after(()=>{
  resolveRecording(null);
  sound.dispose();
  globalThis.Audio=oldAudio;
  globalThis.AudioContext=oldContext;
 });

 const unlock=sound.unlock();
 sound.play('campaign');
 assert.equal(await Promise.race([unlock,setImmediate(false)]),true);
 assert(started.some(source=>source.frequency),'the first cue uses synthesized audio');
 assert.equal(musicStarts,1);
 assert.equal(recordingLoads,1);

 const studioBuffer={duration:60};
 resolveRecording(studioBuffer);
 await setImmediate();
 sound.play('court');
 assert.equal(started.at(-1).buffer,studioBuffer);
 assert.equal(await sound.unlock(),true);
 assert.equal(recordingLoads,1);

 // VK hides its webview independently of document.visibilityState.
 sound.suspend();sound.suspend();
 assert.equal(sound.musicState,'paused');
 assert.equal(await sound.unlock(),false);
 assert.equal(await sound.restore(),true);
 await setImmediate();
 assert.equal(sound.musicState,'playing');
 await sound.restore();
 assert.equal(musicStarts,2);
 assert.equal(recordingLoads,1);
 sound.setMusicEnabled(false);
 sound.suspend();await sound.restore();
 assert.equal(musicStarts,2);
});

test('returning to VK does not initialise audio before interaction or when muted',async t=>{
 const old=globalThis.AudioContext;
 let created=0;
 globalThis.AudioContext=class{constructor(){created++;}};
 t.after(()=>{globalThis.AudioContext=old;});
 for(const enabled of [false,true]){
  const sound=createSoundscape({enabled,musicEnabled:true});
  sound.suspend();
  assert.equal(await sound.restore(),false);
  assert.equal(created,0);
  sound.dispose();
 }
});

function firstMenuTap(t){
 const frames=[],starts=[],saved=[];
 const install=(key,value)=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key]);
 };
 let contexts=0;
 const nav={userActivation:{isActive:true},maxTouchPoints:0};
 install('navigator',nav);
 install('requestAnimationFrame',fn=>frames.push(fn));
 const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 install('AudioContext',class{
  constructor(){contexts++;}
  state='running';currentTime=1;
  createGain(){return {gain:param(),connect(){},disconnect(){}};}
  createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){starts.push('click');},stop(){}};}
  async close(){}
 });
 t.mock.timers.enable({apis:['Date'],now:1000});
 const sound=createSoundscape({enabled:true,recordingLoader:()=>null,onChange:value=>saved.push(value)});
 t.after(()=>sound.dispose());
 const tap=()=>{const ready=sound.unlock({afterPaint:true});sound.play('click');return ready;};
 return {sound,nav,frames,tap,starts,saved,contexts:()=>contexts,paint:()=>{frames.shift()();frames.shift()();}};
}

test('menu opens before audio while preserving the first click and one context',async t=>{
 const q=firstMenuTap(t);
 const ready=q.tap();
 q.frames.shift()();
 assert.equal(q.contexts(),0);
 q.frames.shift()();
 assert.equal(await ready,true);
 assert.deepEqual(q.starts,['click']);
 assert.equal(await q.tap(),true);
 assert.equal(q.frames.length,0);
 assert.equal(q.contexts(),1);
});

test('a later tap supersedes the queued click without opening two devices',async t=>{
 const q=firstMenuTap(t);
 const old=q.tap();
 assert.equal(await q.tap(),true);
 q.paint();
 assert.equal(await old,false);
 assert.equal(q.contexts(),1);
 assert.deepEqual(q.starts,['click']);
});

test('muting or hiding during the first frame cancels startup and stale effects',async t=>{
 const q=firstMenuTap(t);
 const first=q.tap();
 q.sound.suspend();
 q.paint();
 assert.equal(await first,false);
 await q.sound.restore();
 const second=q.tap();
 assert.equal(await q.sound.toggle(),false);
 q.paint();
 assert.equal(await second,false);
 assert.equal(q.contexts(),0);
 assert.deepEqual(q.starts,[]);
 assert.deepEqual(q.saved,[false]);
});

test('expired activation releases the next gesture, slow frames drop late clicks',async t=>{
 const q=firstMenuTap(t);
 const first=q.tap();
 q.nav.userActivation.isActive=false;
 q.paint();
 assert.equal(await first,false);
 assert.equal(q.contexts(),0);
 q.nav.userActivation.isActive=true;
 const next=q.tap();
 t.mock.timers.tick(400);
 q.paint();
 assert.equal(await next,true);
 assert.deepEqual(q.starts,[]);
});

test('mobile WebKit keeps audio in the original tap',async t=>{
 const q=firstMenuTap(t);
 q.nav.maxTouchPoints=1;
 const ready=q.tap();
 assert.equal(q.contexts(),1);
 assert.equal(q.frames.length,0);
 assert.equal(await ready,true);
 assert.deepEqual(q.starts,['click']);
});
