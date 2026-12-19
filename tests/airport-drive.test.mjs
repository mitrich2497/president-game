import test from 'node:test';
import assert from 'node:assert/strict';
import {EXITS} from '../web/engine.js';
import {flightMotion,sectorAt,bindAirportDrag,airportClickGuard} from '../web/airport-drive.js';
import {toothTimes} from '../web/airport-chimes.js';

const centers=[0,72,144,216,266.4,288,302.4,316.8];
const sectors=EXITS.map(({value,chance},i)=>({value,start:centers[i]-chance*1.8,end:centers[i]+chance*1.8}));

test('the 25 detents cover the eight destinations in exactly the published proportions',()=>{
 const counts=EXITS.map(()=>0);
 for(let i=0;i<25;i++)counts[sectorAt(14.4*i,sectors)-1]+=4;
 assert.deepEqual(counts,EXITS.map(x=>x.chance));
});

test('button and either flick land on the assigned centre regardless of release speed or angle',()=>{
 for(const [i,center] of centers.entries()){
  for(const angle of [0,-179.93,-24,24,90,90.01,318,720,-1121]){
   const plan=flightMotion(center,angle?{angle,speed:Math.abs(angle)%1}:null);
   assert.equal(plan.from,angle);
   assert.ok(plan.turns>720&&plan.turns<=1080);
   assert.equal(Math.sign(plan.end-plan.from),angle<0?-1:1);
   assert.equal(sectorAt(plan.end,sectors),i+1);
   assert.ok(Math.abs((plan.end+center)/360-Math.round((plan.end+center)/360))<1e-10);
   assert.equal(plan.progress(0),0);
   assert.equal(plan.progress(1),1);
   for(let j=1;j<=120;j++)assert.ok(plan.progress(j/120)>plan.progress((j-1)/120));
   for(const time of toothTimes(plan)){
    const rotation=plan.from+plan.progress(time/plan.duration)*(plan.end-plan.from);
    assert.ok(Math.abs(Math.abs(rotation%14.4)-7.2)<.15);
   }
  }
 }
});

function instrument(reduced=false){
 const rotor={style:{}},shots=[],classes=new Set();
 const wheel=Object.assign(new EventTarget(),{
  querySelector:()=>rotor,
  classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)},
  getBoundingClientRect:()=>({x:0,y:0,width:1254,height:1254}),
  setPointerCapture(id){this.id=id;},hasPointerCapture(id){return this.id===id;},releasePointerCapture(){this.id=null;}
 });
 bindAirportDrag(wheel,{launch:x=>shots.push(x),allowed:()=>!shots.length,reduced:()=>reduced});
 const fire=(type,angle,r=400,id=1)=>{
  const a=angle*Math.PI/180;
  wheel.dispatchEvent(Object.assign(new Event('pointer'+type),{isPrimary:id===1,pointerId:id,button:0,clientX:617+r*Math.cos(a),clientY:618+r*Math.sin(a)}));
 };
 return {shots,classes,rotor,fire};
}

test('tap, tiny drag, hub, pull through centre, cancel and multitouch consume no turn',()=>{
 const {shots,classes,fire}=instrument();
 fire('down',0);fire('up',0);
 fire('down',0);fire('up',18);
 fire('down',0,110);fire('up',84);
 fire('down',0);fire('move',42,60);fire('up',77);
 fire('down',0);fire('move',56);fire('cancel',56);fire('up',56);
 fire('down',0);fire('move',56);fire('down',60,400,2);fire('up',56);
 assert.deepEqual(shots,[]);
 assert.equal(classes.size,0);
});

test('one continuous flick across the angle seam launches once, even in reduced motion',()=>{
 for(const sign of [-1,1])for(const reduced of [false,true]){
  const {shots,rotor,fire}=instrument(reduced);
  fire('down',sign*167);
  fire('move',-sign*146);
  assert.equal(!!rotor.style.transform,!reduced);
  fire('up',-sign*146);
  fire('up',-sign*146);
  fire('down',30);fire('up',90);
  assert.equal(shots.length,1);
  assert.ok(Math.abs(shots[0].angle-sign*47)<1e-5);
 }
});

test('a double tap cannot confirm a launch or immediately play a card underneath the confirmation',()=>{
 const guard=airportClickGuard();
 const press=(timeStamp,airport,clientX=180,detail=1)=>guard({timeStamp,detail,clientX,clientY:589,target:{closest:()=>airport}});
 assert.equal(press(10,true),false);
 assert.equal(press(90,true,186),true);
 assert.equal(press(410,true),false);
 assert.equal(press(1134,false,180,2),true);
 assert.equal(press(1148,false,180,0),false);
 assert.equal(press(1160,false,130),false);
 assert.equal(press(1200,false,130),false);
});
