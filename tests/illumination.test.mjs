import test from 'node:test';
import assert from 'node:assert/strict';
import {fireworkPoint,accentDialog} from '../web/illumination.js';
import {cardDiePose,movementFaces} from '../web/card-cube.js';
import {civicMark} from '../web/engraving.js';
import {newGame} from '../web/engine.js';
import {cityDetails,overviewContent} from '../web/view.js';

test('movement cubes expose the saved face and each opposite pair sums to seven',()=>{
 for(let n=1;n<=6;n++){
  const faces=movementFaces(n);
  assert.equal(faces[0],n);
  assert.equal(new Set(faces).size,6);
  assert.deepEqual([faces[0]+faces[5],faces[1]+faces[2],faces[3]+faces[4]],[7,7,7]);
 }
 for(let frame=0;frame<=60;frame++){
  const left=cardDiePose(frame/60),right=cardDiePose(frame/60,1);
  assert.ok(Math.abs(left.travel+right.travel)<1e-8);
  assert.ok(left.height>=0&&right.height>=0);
  assert.equal(left.z[2],right.z[2]);
 }
});
test('chart and development marks have independent SVG paints',()=>{
 for(const level of ['base','headquarters','regional_office']){
  assert.ok(civicMark(level).includes('url(#city-'+level+'-metal)'));
  assert.ok(civicMark(level,'atlas').includes('url(#atlas-'+level+'-metal)'));
 }
});
test('the overview and preview panels only read the campaign',()=>{
 const state=newGame({players:['catherine_i','nicholas'].map(persona=>({persona,bot:false}))});
 const copy=structuredClone(state);
 assert.equal(overviewContent(state).match(/class="race-meter"/g).length,2);
 assert.equal(cityDetails(state,19).match(/class="civic-mark"/g).length,3);
 assert.deepEqual(state,copy);
});
test('no effect surface is created with motion disabled',()=>{
 accentDialog(null,()=>assert.fail(),()=>false);
 for(const age of [0,.15,.4,.7,1.3]){
  const xy=fireworkPoint(age,2,35,90);
  assert.ok(xy.every(Number.isFinite));
  assert.deepEqual(fireworkPoint(age,2,35,90),xy);
 }
});
