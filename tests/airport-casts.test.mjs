import test from 'node:test';
import assert from 'node:assert/strict';
import {castPosition,castFrame,createCasts} from '../web/airport-casts.js';
import {castImpacts,secondDieDelay} from '../web/airport-drive.js';

const offset=([x,y])=>[x-617,y-618];
const distance=(t,i)=>Math.hypot(...offset(castPosition(t,i)));

test('the dice descend from above the rim, land with the sound and rebound without overlapping',()=>{
 for(let i=0;i<2;i++){
  const delay=i*secondDieDelay;
  const impact=castImpacts[i][0];
  const frames=[0,.25,.5,.75,1].map(f=>castFrame(delay+impact*f,i));
  const y=frames.map(f=>f.position[1]-f.lift);
  assert.ok(y[0]<100&&y[4]>300);
  for(let n=1;n<5;n++){
   assert.ok(y[n]>y[n-1]&&frames[n].scale<frames[n-1].scale);
  }
  assert.ok(y[4]-y[3]>y[1]-y[0]);
  assert.ok(frames[0].scale>1.3);
  assert.equal(frames[4].scale,1);
  for(const time of castImpacts[i]){
   assert.ok(castFrame(delay+time,i).lift<1e-10);
   assert.ok(castFrame(delay+time+.025,i).lift>0);
  }
 }
 for(let step=0;step<=300;step++){
  const [a,b]=[0,1].map(i=>castFrame(step/300,i));
  const separation=Math.hypot(a.position[0]-b.position[0],a.position[1]-a.lift-b.position[1]+b.lift);
  const radius=f=>87*f.scale*(1+f.pose.height*.18);
  assert.ok(separation>radius(a)+radius(b));
 }
});

test('casts turn against the wheel, deflect from the padded rim and hub and finish on opposite sides',()=>{
 for(let i=0;i<2;i++){
  const delay=i*.038;
  for(const [t,reversal] of [[.16,1],[.365,-1],[.58,1],[i ? .73 : .74,-1]]){
   const impact=t+delay;
   assert.ok(castFrame(impact,i).pose.height<1e-12);
   for(const dt of [-.002,.002]){
    assert.ok((distance(impact,i)-distance(impact+dt,i))*reversal>0);
    assert.ok(castFrame(impact+dt,i).pose.height>0);
   }
  }
  let [x,y]=offset(castPosition(0,i));
  for(let n=1;n<=400;n++){
   const [u,v]=offset(castPosition(n/400,i));
   assert.ok(x*v-y*u<=1e-7,'counter-clockwise in screen coordinates');
   assert.ok(Math.hypot(u,v)<=400);
   if(n/400<=.8)assert.ok(Math.hypot(u,v)>240);
   x=u;y=v;
  }
  assert.ok(y>0&&(i?x>120:x< -120));
 }
});

test('both airport dice keep a rigid orientation, damp their hops and settle face up before the reveal',()=>{
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 for(let i=0;i<2;i++){
  for(let n=0;n<=200;n++){
   const {pose:{x,y,z,travel,height}}=castFrame(n/200,i);
   for(const axis of [x,y,z])assert.ok(Math.abs(dot(axis,axis)-1)<1e-8);
   assert.ok(Math.abs(dot(x,y))+Math.abs(dot(y,z))+Math.abs(dot(x,z))<1e-8);
   assert.equal(travel,0);
   assert.ok(height>=0&&height<1);
  }
  const heights=[.07,.26,.47,.65,.77,.864].map(t=>castFrame(t+i*.038,i).pose.height);
  assert.ok(heights.every((h,j)=>h>0&&(!j||h<heights[j-1])));
  const rest=castFrame(1,i);
  assert.deepEqual(rest,castFrame(.99,i));
  assert.equal(rest.pose.height,0);
  assert.ok(rest.pose.z[2]>.94);
 }
});

test('a late first paint or skipped reveal cannot change the dice or leave a special route showing a throw',()=>{
 const wheel={clientWidth:360,children:[],append(el){this.children.push(el);}};
 globalThis.document={createElement(){return {style:{},setAttribute(){},getContext(){return null;},remove(){this.removed=true;}};}};
 try{
  for(const pair of [[6,1],[3,3],null]){
   wheel.children=[];
   const casts=createCasts(wheel,pair);
   const opacity=()=>wheel.children.map(el=>Number(el.style.opacity));
   assert.deepEqual(opacity(),[0,0]);
   for(const t of [-.27,-.01,0]){
    for(const paint of casts)paint(t);
    assert.deepEqual(opacity(),[0,0]);
   }
   for(const paint of casts)paint(1/90);
   assert.ok(opacity()[0]>0&&opacity()[0]<.25&&opacity()[1]===0);
   for(const paint of casts)paint(.08);
   assert.deepEqual(opacity(),[1,1]);
   for(const t of [.43,.86,1])for(const paint of casts)paint(t);
   const visible=wheel.children.filter(el=>!el.removed);
   assert.deepEqual(visible.map(el=>el.textContent),pair||[]);
   const direct=createCasts(wheel,pair);
   for(const paint of direct)paint(1);
   assert.deepEqual(wheel.children.map(el=>!!el.removed),Array(4).fill(!pair));
   if(pair)assert.deepEqual(wheel.children.slice(2).map(el=>el.style),visible.map(el=>el.style));
  }
 }finally{delete globalThis.document;}
});

test('a backwards flick mirrors both lanes and keeps the first result on the left',()=>{
 for(let i=0;i<2;i++){
  for(let n=0;n<=100;n++){
   const [x,y]=offset(castFrame(n/100,i,true).position);
   const [u,v]=offset(castFrame(n/100,1-i,false).position);
   assert.ok(Math.abs(x+u)<1e-8&&Math.abs(y-v)<1e-8);
   if(n===100)assert.ok(i?x>0:x<0);
  }
 }
});
