// The terminal is silent until the first visit. Share one decode per audio
// context and keep the airport on the game's normal effects bus.
const cues={
 signal:{file:'airport-signal.mp3',gain:.21},
 takeoff:{file:'airport-takeoff.m4a',gain:.60}
};
export function createAirportAudio({available,context,destination,ready,duck}){
 const files=new Map(),buffers=new Map();
 let active=null,sequence=0;
 function load(name){
  if(!files.has(name)){
   const task=fetch('./assets/audio/'+cues[name].file)
    .then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
   files.set(name,task);
   task.then(bytes=>{if(!bytes&&files.get(name)===task)files.delete(name);});
  }
  return files.get(name);
 }
 function decode(name,ctx){
  if(!buffers.has(name)){
   // decodeAudioData detaches its input. Preserve the compressed file for a
   // second attempt if the browser suspends the audio context mid-decode.
   const task=load(name).then(bytes=>bytes?ctx.decodeAudioData(bytes.slice(0)):null).catch(()=>null);
   buffers.set(name,task);
   task.then(data=>{
    if(buffers.get(name)!==task)return;
    if(!data)buffers.delete(name);
    files.delete(name);
   });
  }
  return buffers.get(name);
 }
 function prepare(){
  if(!available())return;
  for(const name of Object.keys(cues)){
   if(context())decode(name,context());
   else load(name);
  }
 }
 // Invalidate pending fetches as well as fading the current sound. A delayed
 // announcement must never fire over a takeoff or after leaving the dialog.
 function stop(fade=.14){
  sequence++;
  if(!active)return;
  const {source,volume}=active,now=context().currentTime;
  active=null;
  if(volume.gain.cancelAndHoldAtTime)volume.gain.cancelAndHoldAtTime(now);
  else{
   const level=volume.gain.value;
   volume.gain.cancelScheduledValues(now);
   volume.gain.setValueAtTime(level,now);
  }
  volume.gain.linearRampToValueAtTime(0,now+fade);
  source.stop(now+fade+.005);
 }
 async function play(name){
  if(!available()||!Object.hasOwn(cues,name))return;
  stop();
  const id=sequence,started=performance.now();
  try{
   if(!await ready()||id!==sequence||!available())return;
   const ctx=context(),buffer=await decode(name,ctx);
   if(!buffer||id!==sequence||!available()||ctx.state!=='running')return;
   // Seek into the flyby on a slow connection to keep it aligned with the rotor.
   const elapsed=(performance.now()-started)/1000;
   if(name==='takeoff'&&elapsed>1.75)return;
   const offset=name==='takeoff'?elapsed:0;
   const source=ctx.createBufferSource(),volume=ctx.createGain(),now=ctx.currentTime;
   source.buffer=buffer;source.connect(volume);volume.connect(destination());
   const end=now+buffer.duration-offset;
   volume.gain.setValueAtTime(0,now);
   volume.gain.linearRampToValueAtTime(cues[name].gain,now+.025);
   volume.gain.setValueAtTime(cues[name].gain,end-.32);
   volume.gain.linearRampToValueAtTime(0,end);
   source.onended=()=>{
    if(active?.source===source)active=null;
    source.disconnect();volume.disconnect();
   };
   source.start(now,offset);
   active={source,volume};
   duck();
  }catch{ /* Missing decoder or blocked audio must never stall a turn. */ }
 }
 return {prepare,play,stop,dispose(){stop(0);buffers.clear();files.clear();}};
}
