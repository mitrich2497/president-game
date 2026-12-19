import test from 'node:test';
import assert from 'node:assert/strict';
import {castPosition,castFrame,createCasts} from '../web/airport-casts.js';

const offset=([x,y])=>[x-617,y-618];
const distance=(t,i)=>Math.hypot(...offset(castPosition(t,i)));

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
