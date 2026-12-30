import test from 'node:test';
import assert from 'node:assert/strict';
import {createArrivalDirector} from '../web/arrival-motion.js';
import {snowPoint,accentDialog} from '../web/illumination.js';

test('Snow has depth and follows the painted wind without drawing a random number',()=>{
 const speeds=new Set();
 for(let i=0;i<126;i++){
  const a=snowPoint(i,1.15),b=snowPoint(i,1.2);
  assert.deepEqual(a,snowPoint(i,1.15));
  assert.ok(a.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert.ok((b[1]-a[1]+1)%1<.02);
  speeds.add(a[2]);
 }
 assert.ok(speeds.size>8);
 accentDialog(null,()=>assert.fail(),()=>false);
});

function trial(kind){
 let enabled=true;
 const log=[];
 const node={
  querySelector:key=>key==='.rail-receipt'?node:key,
  querySelectorAll:query=>({'.rail-stop b':['from','to'],'.aud-rounds b':['now','skip','back'],'.cs-backs img':['left','right']})[query]||[]
 };
 const panel={dataset:{arrivalKey:'3:2:42:'+kind},querySelector:selector=>selector===kind?node:null};
 const effect=createArrivalDirector({querySelector:()=>panel},{
  allowed:()=>enabled,play(target,frames,timing){if(target)log.push({target,frames,...timing})}
 });
 const frame=busy=>effect.rendered('game',{busy});
 frame(true);assert.deepEqual(log,[]);
 frame(false);assert.ok(log.length>0);
 const captured=log.slice();log.length=0;
 frame(false);frame(true);frame(false);
 assert.deepEqual(log,[],'no repeat after layout, remote polling or a busy action');
 panel.dataset.arrivalKey+=':move';enabled=false;frame(false);enabled=true;frame(false);
 assert.deepEqual(log,[],'do not replay a missed effect when motion is enabled later');
 panel.dataset.arrivalKey+=':next';frame(false);
 assert.deepEqual(log,captured);
 assert.ok(log.every(e=>!String(e.target).includes('button')&&(e.delay||0)+e.duration<=1000));
 return log;
}
test('Travel stamps go in order, and Start is credited outside the animation',()=>{
 const log=trial('.rail-pass');
 const delays=log.map(e=>e.delay||0);
 assert.deepEqual(log.map(e=>e.target),['.rail-hero strong','.rail-paper','from','.rail-line>svg:first-child','.rail-train','.rail-smoke','to','.rail-credit svg']);
 assert.ok(delays[2]<delays[4]&&delays[4]<delays[6]&&delays[6]<delays[7]);
});
test('Timeline and advice use only their own, non-interactive ornaments',()=>{
 const visit=trial('.audience');
 const stamps=visit.filter(e=>['now','skip','back'].includes(e.target));
 assert.deepEqual(stamps.map(e=>e.target),['now','skip','back']);
 assert.ok(stamps[0].delay<stamps[1].delay&&stamps[1].delay<stamps[2].delay);
 const counsel=trial('.counsel');
 assert.deepEqual(counsel.map(e=>e.target),['.cs-gavel','left','right','.cs-alert svg']);
});
