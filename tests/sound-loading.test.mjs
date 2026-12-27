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
