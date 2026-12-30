import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {roomApi} from '../worker/index.js';
import {RoomCore} from '../multiplayer-core.mjs';
import {actionPlayerId} from '../web/engine.js';
import {createRoomClient,createRoomStorage} from '../web/multiplayer-client.js';
import {verifyVkLaunch} from '../web/vk-launch-validation.js';
import {VK_APP_ID} from '../web/vk-platform.js';

// Execute the actual migration and SQL against SQLite, matching D1's API.
function database(){
 const raw=new DatabaseSync(':memory:');raw.exec(fs.readFileSync(new URL('../drizzle/0000_rooms.sql',import.meta.url),'utf8'));
 const db={raw,withSession(){return this;},prepare(sql){let values=[];return {bind(...args){values=args;return this;},async first(){return raw.prepare(sql).get(...values)??null;},async all(){return {results:raw.prepare(sql).all(...values)};},async run(){const out=raw.prepare(sql).run(...values);return {success:true,meta:{changes:Number(out.changes)}};}};},async batch(statements){raw.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());raw.exec('COMMIT');return out;}catch(e){raw.exec('ROLLBACK');throw e;}}};return db;
}
let sequence=0;
function api(db,{time=1800000000000,die=()=>2}={}){let now=time;return {advance(ms){now+=ms;},async request(path,{body,token,origin,ip='1.2.3.4'}={}){const response=await roomApi(new Request('https://game.example'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{}),...(origin?{Origin:origin}:{}),'cf-connecting-ip':ip},body:body?JSON.stringify(body):undefined}),{DB:db},{now,coreOptions:{die}});return {status:response.status,data:await response.json()};}};}
async function create(a,name='Хозяин'){const out=await a.request('/api/rooms',{body:{name}});assert.equal(out.status,200);return out.data;}
async function join(a,c,name='Друг'){const out=await a.request('/api/rooms/'+c.code+'/join',{body:{name}});assert.equal(out.status,200);return out.data;}
async function poll(a,c){return a.request('/api/rooms/'+c.code,{token:c.token});}
async function cmd(a,c,kind,extra={},revision,request){revision??=(await poll(a,c)).data.revision;return a.request('/api/rooms/'+c.code+'/command',{token:c.token,body:{kind,...extra,revision,request:request||'hosted-test-'+(++sequence)}});}

test('cloud rooms survive a new Worker instance and hide keys and cards',async()=>{
 const db=database(),a=api(db),host=await create(a),guest=await join(a,host);
 await cmd(a,host,'ready',{ready:true});await cmd(a,guest,'ready',{ready:true});assert.equal((await cmd(a,host,'start')).status,200);
 const b=api(db),view=(await poll(b,guest)).data;assert.equal(view.you,1);assert.deepEqual(view.game.players[0].hand,[null,null]);assert(!view.game.decks);assert(!JSON.stringify(view).includes(host.token));assert(!db.raw.prepare('SELECT data FROM rooms').get().data.includes(host.token));
 assert.equal((await poll(b,{...host,token:'a'.repeat(48)})).status,401);
 db.raw.close();
});
function memoryStorage(){
 const records=new Map();
 return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
}

for(const shared of [false,true])test(`two verified VK users reload together with ${shared?'shared':'separate'} localStorage`,async t=>{
 const env={DB:database(),VK_APP_SECRET:randomUUID()};
 const origin='https://mitrich2497.github.io',apiOrigin='https://game.example';
 const ids=['101','202'],heroes=['elizabeth','stolypin'],clients=[],errors=[];
 const local=ids.map(memoryStorage),tabs=ids.map(memoryStorage);
 if(shared)local[1]=local[0];
 t.after(()=>{clients.forEach(c=>c.stop());env.DB.raw.close();});
 let now=1800000000000,creates=0,joins=0,rolls=0;
 const coreOptions={die:()=>1+rolls++%2};
 function fetcher(url,options){
  const u=new URL(url);
  assert.equal(u.origin,apiOrigin);
  if(u.pathname==='/api/rooms')creates++;
  if(u.pathname.endsWith('/join'))joins++;
  return roomApi(new Request(u,{...options,headers:{...options.headers,Origin:origin}}),env,{now,coreOptions});
 }
 async function open(i,roomCode=null){
  const query=`vk_app_id=${VK_APP_ID}&vk_ts=${now/1000}&vk_user_id=${ids[i]}`;
  const sign=createHmac('sha256',env.VK_APP_SECRET).update(query).digest('base64url');
  const launch=new URL('/president-game/vk.html?'+query+'&sign='+sign,origin);
  const id=await verifyVkLaunch(launch,{apiOrigin,fetcher});
  assert.equal(id,ids[i]);
  clients[i]=createRoomClient({apiOrigin,fetcher,roomCode,onError:e=>errors.push(e),
   storage:createRoomStorage(()=>local[i],id,{inVk:true}),legacyStorage:createRoomStorage(()=>tabs[i],id,{inVk:true})});
  return clients[i];
 }
 const sync=()=>Promise.all(clients.map(c=>c.reconnect()));
 const host=await open(0);
 await host.create('Первый');
 const code=host.code,guest=await open(1,code);
 assert(!guest.active,'another VK user must not inherit the host seat');
 await guest.join(code,'Второй');
 await sync();
 for(const [i,persona] of heroes.entries()){
  assert(await clients[i].command('hero',{persona}));
  await sync();
 }
 assert.deepEqual(await Promise.all(clients.map(c=>c.command('ready',{ready:true}))),[true,true]);
 await sync();

 async function reload(newTabs=false){
  const before=clients.map(c=>c.snapshot);
  clients.forEach(c=>c.stop());
  now+=16000; // Both seats go offline before their next heartbeat.
  await Promise.all(ids.map(async(_,i)=>{
   if(newTabs)tabs[i]=memoryStorage();
   const client=await open(i); // Restore without the invitation or another join.
   assert(client.active);
   await client.resume();
  }));
  await sync();
  for(const [i,client] of clients.entries()){
   const s=client.snapshot;
   assert(client.connected);
   assert.deepEqual([s.code,s.you,s.host,s.revision],[code,i,0,before[i].revision]);
   assert.deepEqual(s.members.map(m=>m.persona),heroes);
   assert(s.members.every(m=>m.ready&&m.connected));
   assert.equal(s.started,before[i].started);
   if(!s.game)continue;
   assert.deepEqual(s.game.players,before[i].game.players);
   assert.equal(s.game.network.viewer,i);
   assert.equal(s.game.current,before[i].game.current);
   assert.equal(s.game.phase,before[i].game.phase);
   assert.equal(s.game.players[i].hand.length,2);
   assert(s.game.players[i].hand.every(Boolean));
   assert.deepEqual(s.game.players[1-i].hand,[null,null]);
   assert(!s.game.decks);
  }
  assert.deepEqual([creates,joins],[1,1]);
  assert.deepEqual(errors,[]);
 }
 await reload();
 assert(await clients[0].command('start'));
 for(const type of ['ROLL','END_TURN']){
  assert(await clients[0].play({type}));
  await sync();
  await reload();
 }
 await reload(true);
 assert.equal(rolls,2);
 for(const client of clients){
  assert.equal(client.snapshot.game.current,1);
  assert.equal(client.snapshot.game.players[0].position,3);
 }
});

test('hosted guests and a reconnected host see the saved lobby wheel before the campaign starts',async t=>{
 const db=database(),a=api(db),host=await create(a),guest=await join(a,host);
 t.after(()=>db.raw.close());
 const revision=guest.revision,request='airport-mode-retry';
 const choice={airportMode:'political'};
 assert.equal((await cmd(a,guest,'airportMode',choice)).status,403);
 const selected=await cmd(a,host,'airportMode',choice,revision,request);
 assert.equal(selected.status,200);
 const b=api(db);
 assert.equal((await poll(b,guest)).data.airportMode,'political');
 assert.equal((await poll(b,host)).data.airportMode,'political');
 assert.equal((await cmd(b,host,'airportMode',choice,revision,request)).data.revision,selected.data.revision);
 for(const c of [host,guest])await cmd(b,c,'ready',{ready:true});
 assert.equal((await cmd(b,host,'start')).data.game.airportMode,'political');
 assert.equal((await poll(b,guest)).data.game.airportMode,'political');
});
test('simultaneous room joins preserve both participants',async()=>{
 const db=database(),a=api(db),host=await create(a);
 const results=await Promise.all(['Один','Два','Три','Четыре','Пять'].map(name=>a.request('/api/rooms/'+host.code+'/join',{body:{name}})));
 // Conflicting fifth writer may need another attempt after four compare-and-swaps.
 for(let i=0;i<results.length;i++)if(results[i].status===409)results[i]=await a.request('/api/rooms/'+host.code+'/join',{body:{name:['Один','Два','Три','Четыре','Пять'][i]}});
 assert(results.every(x=>x.status===200));const view=(await poll(a,host)).data;assert.equal(view.members.length,6);assert.equal(new Set(view.members.map(m=>m.persona)).size,6);db.raw.close();
});
test('concurrent commands and retries cannot charge or roll twice',async()=>{
 const db=database(),a=api(db),h=await create(a),g=await join(a,h);
 await cmd(a,h,'ready',{ready:true});await cmd(a,g,'ready',{ready:true});const start=await cmd(a,h,'start');
 const revision=start.data.revision,request='same-roll-request';const results=await Promise.all([cmd(a,h,'action',{action:{type:'ROLL',dice:[6,6]}},revision,request),cmd(a,h,'action',{action:{type:'ROLL'}},revision,request)]);
 assert(results.every(x=>x.status===200));const view=(await poll(a,h)).data;assert.equal(view.revision,revision+1);assert.deepEqual(view.game.lastDice,[2,2]);assert.equal(view.game.players[0].position,4);
 assert.equal((await cmd(a,g,'action',{action:{type:'END_TURN'}})).status,403);db.raw.close();
});
test('stale distinct commands are rejected without overwriting a committed choice',async()=>{
 const db=database(),a=api(db),h=await create(a),revision=h.revision;
 const r=await Promise.all([cmd(a,h,'hero',{persona:'lenin'},revision),cmd(a,h,'hero',{persona:'stalin'},revision)]);assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);assert.equal((await poll(a,h)).data.revision,revision+1);db.raw.close();
});
test('presence changes do not erase game state and expired rooms stop accepting keys',async()=>{
 const db=database(),a=api(db),h=await create(a),g=await join(a,h);a.advance(15000);const v=await poll(a,h);assert(v.data.members[0].connected);assert(!v.data.members[1].connected);await poll(a,g);assert((await poll(a,h)).data.members.every(m=>m.connected));
 a.advance(8*86400000);assert.equal((await poll(a,h)).status,404);await create(a);assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM rooms').get().n,1);assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence WHERE code=?').get(h.code).n,0);db.raw.close();
});
test('public endpoints reject foreign origins, oversized bodies and creation abuse',async()=>{
 const db=database(),a=api(db);assert.equal((await a.request('/api/rooms',{body:{},origin:'https://other.example'})).status,403);assert.equal((await a.request('/api/rooms',{body:{name:'x'.repeat(9000)}})).status,413);
 for(let i=0;i<20;i++)await create(a);assert.equal((await a.request('/api/rooms',{body:{name:'Excess'}})).status,429);assert.equal((await a.request('/api/info')).data.hosted,true);db.raw.close();
});
test('the GitHub Pages frontend can preflight room requests without accessing room storage',async()=>{
 const origin='https://mitrich2497.github.io';
 for(const [method,headers] of [['GET','authorization'],['POST','Content-Type, Authorization']]){
  const response=await roomApi(new Request('https://game.example/api/rooms/ABC234/command',{
   method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':headers}
  }),{});
  assert.equal(response.status,204);
  assert.equal(await response.text(),'');
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin);
  assert.equal(response.headers.get('Access-Control-Allow-Credentials'),null);
  assert.match(response.headers.get('Access-Control-Allow-Methods'),/GET/);
  assert.match(response.headers.get('Access-Control-Allow-Methods'),/POST/);
  assert.match(response.headers.get('Access-Control-Allow-Headers'),/Authorization/i);
  assert.match(response.headers.get('Access-Control-Allow-Headers'),/Content-Type/i);
  assert.match(response.headers.get('Vary'),/Origin/i);
 }
});
test('Pages CORS is restricted to its exact HTTPS origin and the supported API request fields',async()=>{
 for(const origin of ['https://other.example','https://attacker.github.io','https://mitrich2497.github.io.attacker.example','http://mitrich2497.github.io','null']){
  const request=new Request('https://game.example/api/info',{headers:{Origin:origin}});
  const response=await roomApi(request,{});
  assert.equal(response.status,403,origin);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),null);
  const preflight=await roomApi(new Request(request,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST'}}),{});
  assert.equal(preflight.status,403,origin);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),null);
 }
 for(const [method,headers] of [['DELETE','authorization'],['POST','authorization,x-unapproved-header']]){
  const response=await roomApi(new Request('https://game.example/api/rooms',{
   method:'OPTIONS',headers:{Origin:'https://mitrich2497.github.io','Access-Control-Request-Method':method,'Access-Control-Request-Headers':headers}
  }),{});
  assert.equal(response.status,403);
 }
});
test('Pages participants use the same rooms and bearer authentication, while API errors stay readable',async t=>{
 const db=database();t.after(()=>db.raw.close());const origin='https://mitrich2497.github.io',a=api(db),host=await create(a);
 const send=request=>roomApi(request,{DB:db},{now:1800000000000});
 const joinRequest=new Request('https://game.example/api/rooms/'+host.code+'/join',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name:'Друг на Pages',seat:'b'.repeat(48)})
 });
 const joined=await send(joinRequest);
 assert.equal(joined.status,200);
 assert.equal(joined.headers.get('Access-Control-Allow-Origin'),origin);
 const guest=await joined.json();
 assert.equal(guest.code,host.code);
 assert.equal(guest.you,1);
 assert.equal((await poll(a,host)).data.members.length,2);
 const path='https://game.example/api/rooms/'+host.code;
 const resumed=await send(new Request(path,{headers:{Origin:origin,Authorization:'Bearer '+guest.token}}));
 assert.equal(resumed.status,200);
 assert.equal((await resumed.json()).you,guest.you);
 const cookieOnly=await send(new Request(path,{headers:{Origin:origin,Cookie:'token='+guest.token}}));
 assert.equal(cookieOnly.status,401);
 assert.equal(cookieOnly.headers.get('Access-Control-Allow-Origin'),origin);
 assert.equal(cookieOnly.headers.get('Access-Control-Allow-Credentials'),null);
 const absent=await send(new Request('https://game.example/api/rooms/ABC234',{headers:{Origin:origin}}));
 assert.equal(absent.status,404);
 assert.equal(absent.headers.get('Access-Control-Allow-Origin'),origin);
 const sameOrigin=await roomApi(new Request('https://game.example/api/info',{headers:{Origin:'https://game.example'}}),{});
 assert.equal(sameOrigin.status,200);
 assert.equal(sameOrigin.headers.get('Access-Control-Allow-Origin'),null);
});
test('a departure transfers ownership and no old key can read the room',async()=>{
 const db=database(),a=api(db),h=await create(a),g=await join(a,h);assert.equal((await cmd(a,h,'leave')).data.left,true);assert.equal((await poll(a,h)).status,401);assert.equal((await poll(a,g)).data.host,g.you);db.raw.close();
});
test('hosted and local reducers use exactly the same rules and hero roster',async()=>{
 const db=database(),a=api(db),h=await create(a),g=await join(a,h);await cmd(a,h,'hero',{persona:'anna'});await cmd(a,g,'hero',{persona:'witte'});await cmd(a,h,'ready',{ready:true});await cmd(a,g,'ready',{ready:true});await cmd(a,h,'start');
 const room=JSON.parse(db.raw.prepare('SELECT data FROM rooms').get().data),local=new RoomCore({die:()=>2});local.rooms.set(room.code,room);const action={type:'ROLL'};
 const expected=local.command(h.code,h.token,{kind:'action',action,revision:room.revision,request:'local-equivalence'});
 const actual=await cmd(a,h,'action',{action});delete expected.game.network;delete actual.data.game.network;assert.deepEqual(actual.data.game,expected.game);db.raw.close();
});
test('retries of create and invite join keep the same room and seat, including after start',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),owner='a'.repeat(48),guest='b'.repeat(48);
 const first=await a.request('/api/rooms',{body:{name:'Хозяин',seat:owner}});
 const second=await a.request('/api/rooms',{body:{name:'Хозяин',seat:owner}});
 assert.equal(first.status,200);assert.equal(second.status,200);assert.equal(first.data.code,second.data.code);
 const path='/api/rooms/'+first.data.code+'/join';
 const pair=await Promise.all([a.request(path,{body:{name:'Друг',seat:guest}}),a.request(path,{body:{name:'Друг',seat:guest}})]);
 assert(pair.every(result=>result.status===200&&result.data.you===1&&result.data.members.length===2));
 await cmd(a,first.data,'ready',{ready:true});await cmd(a,pair[0].data,'ready',{ready:true});await cmd(a,first.data,'start');
 const restored=await a.request(path,{body:{name:'Друг',seat:guest}});
 assert.equal(restored.status,200);assert.equal(restored.data.you,1);assert(restored.data.started);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM rooms').get().n,1);
 assert.equal((await a.request(path,{body:{name:'Опоздавший',seat:'c'.repeat(48)}})).status,409);
});
test('all six independent ready clicks commit against a common roster revision',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),host=await create(a),seats=[host];
 for(let i=1;i<6;i++)seats.push(await join(a,host,'Игрок '+i));
 const {revision,rosterRevision}=(await poll(a,host)).data;
 const results=await Promise.all(seats.map(c=>cmd(a,c,'ready',{ready:true,rosterRevision},revision)));
 assert(results.every(r=>r.status===200));assert((await poll(a,host)).data.members.every(m=>m.ready));
 assert.equal((await cmd(a,host,'ready',{ready:false,rosterRevision},revision)).status,409);
 assert.equal((await cmd(a,host,'start')).status,200);
});
test('a stale ready click cannot confirm a changed hero roster',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),h=await create(a),g=await join(a,h);
 const {revision,rosterRevision}=(await poll(a,h)).data;
 assert.equal((await cmd(a,g,'hero',{persona:'lenin'})).status,200);
 assert.equal((await cmd(a,h,'ready',{ready:true,rosterRevision},revision)).status,409);
});
test('a room left by its final member cannot be rejoined without a host',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),h=await create(a);
 assert.equal((await cmd(a,h,'leave')).status,200);
 assert.equal((await a.request('/api/rooms/'+h.code+'/join',{body:{name:'Друг'}})).status,404);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM rooms').get().n,0);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence').get().n,0);
});
test('a late poll cannot recreate the presence row of a guest who left',async t=>{
 const db=database(),a=api(db),host=await create(a),guest=await join(a,host);
 t.after(()=>db.raw.close());
 a.advance(5000);
 const prepare=db.prepare.bind(db),started=Promise.withResolvers(),release=Promise.withResolvers();
 db.prepare=sql=>{
  const statement=prepare(sql);
  if(sql.startsWith('INSERT INTO room_presence')){
   db.prepare=prepare;
   const run=statement.run.bind(statement);
   statement.run=async()=>{started.resolve();await release.promise;return run();};
  }
  return statement;
 };
 const pending=poll(a,guest);await started.promise;
 const left=await cmd(a,guest,'leave',{},guest.revision);
 release.resolve();await pending;
 assert.equal(left.status,200);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence WHERE code=?').get(host.code).n,1);
 assert.equal((await poll(a,guest)).status,401);
});
test('simultaneous departures at the same revision remove all seats and presence records',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db);
 for(const count of [2,6]){
  const host=await create(a),seats=[host];
  while(seats.length<count)seats.push(await join(a,host));
  const revision=seats.at(-1).revision;
  const results=await Promise.all(seats.map(seat=>cmd(a,seat,'leave',{},revision)));
  for(const result of results)assert.deepEqual(result,{status:200,data:{left:true}});
  assert.equal((await poll(a,host)).status,404);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM rooms').get().n,0);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence').get().n,0);
 }
});
test('simultaneous host and guest departures preserve remaining players and invalidate both keys',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),host=await create(a),first=await join(a,host),next=await join(a,host),last=await join(a,host);
 await cmd(a,next,'ready',{ready:true});
 const {revision}=(await poll(a,host)).data;
 const results=await Promise.all([host,first].map(seat=>cmd(a,seat,'leave',{},revision)));
 assert(results.every(r=>r.status===200&&r.data.left));
 const room=(await poll(a,next)).data;
 assert.equal(room.host,next.you);
 assert.equal(room.revision,revision+2);
 assert.deepEqual(room.members.map(m=>[m.id,m.ready]),[[next.you,false],[last.you,false]]);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence').get().n,2);
 for(const seat of [host,first])assert.equal((await cmd(a,seat,'leave',{},revision)).status,401);
 for(const seat of [next,last])await cmd(a,seat,'ready',{ready:true});
 const start=await cmd(a,next,'start');
 assert.equal(start.status,200);
 for(const seat of [host,first])assert.equal((await poll(a,seat)).status,401);
 assert.equal((await cmd(a,last,'leave',{},revision)).status,409);
 assert.equal((await cmd(a,last,'leave',{},start.data.revision)).status,400);
 assert.equal((await poll(a,last)).data.game.players.length,2);
});
test('a final departure transfers ownership to a concurrently joined guest',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),host=await create(a);
 const batch=db.batch.bind(db);let guest;
 db.batch=async statements=>{db.batch=batch;guest=await join(a,host);return batch(statements);};
 assert.deepEqual(await cmd(a,host,'leave'),{status:200,data:{left:true}});
 const room=(await poll(a,guest)).data;
 assert.deepEqual(room.members.map(m=>m.id),[guest.you]);
 assert.equal(room.host,guest.you);
 assert.equal((await poll(a,host)).status,401);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence').get().n,1);
});
test('cloud capacity excludes abandoned lobbies retained by older versions',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),active=await create(a);
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',expires=1800000000000+86400000;
 const prefix=active.code.startsWith('ZXZ')?'VQY':'ZXZ';
 const insert=db.raw.prepare('INSERT INTO rooms (code,revision,data,expires) VALUES (?,1,?,?)');
 for(let i=0;i<1999;i++){
  const code=prefix+alphabet[i>>10]+alphabet[(i>>5)&31]+alphabet[i&31];
  insert.run(code,'{"members":[]}',expires);
 }
 db.raw.prepare('INSERT INTO room_presence (code,member_key,seen) VALUES (?,?,?)').run(prefix+'AAA','old-key',1800000000000);
 const next=await create(a,'Новый хозяин');
 assert.notEqual(next.code,active.code);
 assert.equal((await poll(a,active)).status,200);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM rooms').get().n,2);
 assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM room_presence WHERE code=?').get(prefix+'AAA').n,0);
});
test('a start retry survives renumbering after a host leaves the lobby',async t=>{
 const db=database();t.after(()=>db.raw.close());const a=api(db),original=await create(a),h=await join(a,original),g=await join(a,h,'Ещё друг');
 await cmd(a,original,'leave');await cmd(a,h,'ready',{ready:true});await cmd(a,g,'ready',{ready:true});
 const revision=(await poll(a,h)).data.revision;
 const initial=await cmd(a,h,'start',{},revision,'retry-start-renumber');
 const retry=await cmd(a,h,'start',{},revision,'retry-start-renumber');
 assert.equal(initial.status,200);assert.equal(retry.status,200);assert.equal(retry.data.you,0);
 assert.deepEqual(retry.data.game.players,initial.data.game.players);
});
test('six players resume a saved court queue, then continue the same turn and purchase',async t=>{
 const db=database();t.after(()=>db.raw.close());
 const dice=[6,6,1,2],a=api(db,{die:()=>dice.shift()}),h=await create(a),seats=[h];
 for(let i=1;i<6;i++)seats.push(await join(a,h,'Игрок '+i));
 for(const c of seats)await cmd(a,c,'ready',{ready:true});
 const started=await cmd(a,h,'start');
 assert.equal(started.status,200);
 assert.equal((await cmd(a,h,'action',{action:{type:'BUY'}})).status,422);
 const court=await cmd(a,h,'action',{action:{type:'ROLL'}});
 assert.equal(court.status,200);assert.equal(court.data.game.decision.kind,'courtAccusation');
 const restarted=api(db,{time:1800000015000,die:()=>dice.shift()});
 for(let i=1;i<6;i++){
  const view=(await poll(restarted,seats[i])).data;
  assert.equal(actionPlayerId(view.game),i);
  assert.equal((await cmd(restarted,h,'action',{action:{type:'END_TURN'}})).status,403);
  assert.equal((await cmd(restarted,seats[i],'action',{action:{type:'COURT_RESPONSE',accept:false}})).status,200);
 }
 assert.equal((await cmd(restarted,h,'action',{action:{type:'END_TURN'}})).status,200);
 assert.equal((await cmd(restarted,h,'action',{action:{type:'ROLL'}})).status,200);
 const buy=await cmd(restarted,h,'action',{action:{type:'BUY'}});
 assert.equal(buy.status,200);assert.equal(buy.data.game.regions[15].owner,0);
 const turn=await cmd(restarted,h,'action',{action:{type:'END_TURN'}});
 assert.equal(turn.status,200);assert.equal(turn.data.game.current,1);
 const views=await Promise.all(seats.map(c=>poll(restarted,c)));
 for(const [i,{data}] of views.entries()){
  assert.equal(data.you,i);assert.equal(data.revision,turn.data.revision);
  assert.equal(data.game.current,1);assert.deepEqual(data.game.regions,turn.data.game.regions);
  assert.deepEqual(data.game.players.map(p=>p.cash),turn.data.game.players.map(p=>p.cash));
  assert(data.game.players[i].hand.every(Boolean));
  assert(data.game.players.filter(p=>p.id!==i).every(p=>p.hand.every(card=>card===null)));
 }
});
