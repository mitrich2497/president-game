import {randomBytes,randomInt,createHash} from 'node:crypto';
import {PERSONAS,newGame,reduce,actionPlayerId,RuleViolation,airportForTicket,airportAction,incomingCityOffer} from './web/engine.js';
import {withCampaignNews} from './web/campaign-news.js';
import {courtResult} from './web/deck-ui.js';

const digest=value=>createHash('sha256').update(value).digest('hex');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function entryToken(value){
 if(value===undefined)return randomBytes(24).toString('hex');
 if(typeof value!=='string'||!/^[a-f0-9]{48}$/.test(value))fail('Неверный ключ подключения.');
 return value;
}
function roomCode(token,attempt){
 const hash=createHash('sha256').update('room:'+token+':'+attempt).digest();
 return Array.from(hash.subarray(0,6),byte=>alphabet[byte%alphabet.length]).join('');
}
const fields={
 CITY_BANK:['position'],CITY_OFFER:['position','buyer','price'],CITY_CANCEL:['id'],CITY_REPLY:['id','accept'],
 DEBATE_TARGET:['target'],DEBATE_PICK:['strategy'],DEBATE_ROLL:[],DEBATE_CONTINUE:[],POLITICAL_SWAP:['index'],
 ROLL:[],AIRPORT:[],AIRPORT_MOVE:[],AIRPORT_CHOOSE:['position'],JAIL_TRY:[],BUY:[],HQ:['position'],OFFICE:['position'],INFRA_PLACE:['position'],INFRA_REMOVE:['position','target'],KOLCHAK_MOVE:['double'],SWAN:['accept'],SWAN_PASS:['target'],SWAN_SETTLE:['index'],TRAVEL:[],CARD_CHOICE:['value'],LAW_SWAP:['index'],LAW_SUE:['index','target'],COURT_RESPONSE:['accept','index'],KERENSKY_RESPONSE:['accept','index'],LENIN_CONTINUE:[],JAIL_PAY:[],JAIL_WAIT:[],END_TURN:[]};
const cleanName=value=>String(value||'Игрок').replace(/[\p{C}<>]/gu,'').trim().slice(0,28)||'Игрок';
const memberPublic=(m,now)=>({id:m.id,name:m.name,persona:m.persona,ready:m.ready,connected:now-m.seen<12000});
function checkedAirportMode(value){
 if(value!=='classic'&&value!=='political')fail('Неизвестный режим аэропорта.');
 return value;
}

// A verdict reveals the spent card only. Do not copy the two hands from the
// pre-verdict snapshot into the saved event, even for the clients involved.
function publicVerdict(court){
 if(!court)return null;
 const participant=({id,name,persona})=>({id,name,persona});
 return {...court,plaintiff:participant(court.plaintiff),defendant:participant(court.defendant)};
}

// Offers belong to the seller until the recipient actually starts a turn.
// Never expose a room-wide sequence number or another buyer's inbox.
function projectCityOffers(s,viewer){
 const visible=[],inbox=[];
 for(const offer of s.cityOffers||[]){
  if(offer.seller===viewer)visible.push(offer);
  else if(viewer===s.current&&offer.buyer===viewer&&s.cityInbox?.includes(offer.id)){
   visible.push(offer);inbox.push(offer.id);
  }
 }
 delete s.cityOfferSerial;
 if(visible.length)s.cityOffers=visible;else delete s.cityOffers;
 if(inbox.length)s.cityInbox=inbox;else delete s.cityInbox;
}

function eventForViewer(room,viewer){
 const {action,court,previousRevision,swapOwner}=room.event;
 // These actions keep the same current seat. Explicit null clears the
 // previous event on clients that merge incremental room updates.
 if(['CITY_OFFER','CITY_CANCEL','CITY_REPLY'].includes(action.type)&&viewer!==room.game.current&&viewer!==room.event.replySeller)return null;
 const visible=structuredClone(action);
 // Old rooms have no swapOwner. Both forms of exchange require the current
 // player, even when Kerensky becomes the next actor immediately afterwards.
 const isSwap=swapOwner!==undefined||action.type==='LAW_SWAP'||action.type==='POLITICAL_SWAP'||
  (action.type==='CARD_CHOICE'&&['0','1'].includes(action.value)&&room.game.cardChain?.used?.travel?.includes('justice'));
 if(isSwap&&viewer!==(swapOwner??room.game.current)){
  delete visible.index;
  delete visible.value;
 }
 if(court&&viewer!==court.plaintiff.id&&viewer!==court.defendant.id)delete visible.index;
 return {action:visible,court:structuredClone(publicVerdict(court)),previousRevision};
}

// The authoritative state and bearer-token hashes never enter the static directory.
export class RoomCore {
 constructor({now=()=>Date.now(),die=()=>randomInt(1,7),airportTicket=()=>randomInt(100)}={}){
  this.rooms=new Map();this.now=now;this.die=die;this.airportTicket=airportTicket;
 }
 save(room){this.rooms.set(room.code,room);}
 remove(code){this.rooms.delete(code);}
 get(code){const room=this.rooms.get(String(code).toUpperCase());if(!room||room.updated<this.now()-7*86400000)fail('Комната не найдена или срок её хранения истёк.',404);return room;}
 authenticate(room,token){if(typeof token!=='string'||token.length!==48)fail('Нужен ключ участника. Подключитесь к комнате.',401);const member=room.members.find(m=>m.key===digest(token));if(!member)fail('Это подключение больше не принадлежит комнате.',401);member.seen=this.now();return member;}
 create(name,seat,attempt=0){
  for(const [code,r] of this.rooms)if(!r.members.length||r.updated<this.now()-7*86400000){this.remove(code);}
  const token=entryToken(seat),key=digest(token);
  let code;
  do{code=roomCode(token,attempt++);}while(this.rooms.has(code)&&!this.rooms.get(code).members.some(m=>m.key===key));
  if(this.rooms.has(code))return {...this.poll(code,token),token};
  if(this.rooms.size>=100)fail('Сервер заполнен. Попробуйте позже.',503);
  const member={id:0,name:cleanName(name),persona:'catherine',ready:false,key,seen:this.now(),joinedRevision:1};
  const room={schema:1,code,host:0,airportMode:'classic',revision:1,rosterRevision:1,updated:this.now(),members:[member],game:null,event:null,receipts:[]};this.save(room);return {...this.snapshot(room,member),token};
 }
 join(code,name,seat){
  const original=this.get(code),token=entryToken(seat),key=digest(token);
  if(original.members.some(m=>m.key===key))return {...this.poll(code,token),token};
  if(!original.members.length)fail('Участники покинули комнату. Попросите новое приглашение.',404);
  if(original.game)fail('Партия уже началась. Вернитесь по ссылке комнаты в том браузере, где вы уже играли.',409);
  if(original.members.length>=6)fail('В комнате уже шесть участников.',409);
  const room=structuredClone(original),member={id:Math.max(...room.members.map(m=>m.id))+1,name:cleanName(name),persona:Object.keys(PERSONAS).find(id=>!room.members.some(m=>m.persona===id)),ready:false,key,seen:this.now()};
  member.joinedRevision=++room.revision;room.rosterRevision=room.revision;
  room.members.push(member);room.members.forEach(m=>m.ready=false);room.updated=this.now();this.save(room);return {...this.snapshot(room,member),token};
 }
 snapshot(room,member,after=-1){
  const members=room.members.map(m=>memberPublic(m,this.now())),result={code:room.code,revision:room.revision,rosterRevision:room.rosterRevision??room.revision,host:room.host,you:member.id,members,started:!!room.game};
  result.airportMode=room.game?.airportMode??room.airportMode??'classic';
  if(after===room.revision)return result;
  if(room.game){
   const s=structuredClone(room.game);delete s.decks;
   projectCityOffers(s,member.id);
   s.players.forEach(p=>{if(p.id!==member.id)p.hand=p.hand.map(()=>null);});
   // The next player and observers never receive a pending strategy, even on reconnect.
   const d=s.decision;
   if(d?.kind==='debate'&&d.stage==='pick'&&member.id!==s.current)d.choices={};
   // LAW_SWAP's private receipt names the new card. Other players see the action only.
   if(s.current!==member.id&&s.decision?.title==='Карта заменена'&&room.event?.action.type!=='KERENSKY_RESPONSE')s.decision.text='Кандидат заменил одну закрытую карту «Юрист».';
   s.network={code:room.code,viewer:member.id,connected:true,members};result.game=s;
   if(room.event)result.event=eventForViewer(room,member.id);
  }
  return result;
 }
 poll(code,token,after){const room=this.get(code),member=this.authenticate(room,token);return this.snapshot(room,member,after);}
 command(code,token,input){
  const original=this.get(code),identity=this.authenticate(original,token),request=input?.request;
  if(typeof request!=='string'||!/^[\w-]{8,80}$/.test(request))fail('Неверный номер запроса.');
  const receipt=identity.key+':'+request;
  if(original.receipts.includes(receipt)||original.receipts.includes(identity.id+':'+request))return this.snapshot(original,identity);
  const rosterRevision=original.rosterRevision??original.revision;
  const parallelReady=!original.game&&input.kind==='ready'&&Number.isInteger(input.revision)&&input.revision<original.revision
   &&input.rosterRevision===rosterRevision&&(identity.readyRevision??0)<=input.revision;
  // Leaving affects only the authenticated seat. Retry on the latest lobby,
  // but never remove a rejoined seat or a player in a started game.
  const parallelLeave=!original.game&&input.kind==='leave'&&Number.isInteger(input.revision)
   &&input.revision>=(identity.joinedRevision??1)&&input.revision<original.revision;
  if(input.revision!==original.revision&&!parallelReady&&!parallelLeave)fail('Партия обновилась. Проверьте текущий ход и повторите действие.',409);
  const room=structuredClone(original),member=room.members.find(m=>m.id===identity.id),kind=input.kind;
  room.rosterRevision=['hero','leave'].includes(kind)?room.revision+1:rosterRevision;
  if(kind==='leave'){
   if(room.game)fail('Место в начавшейся партии закреплено за вами. Можно закрыть вкладку и вернуться в этом браузере.');
   room.members=room.members.filter(m=>m.id!==member.id);
   if(!room.members.length){this.remove(room.code);return {left:true};}
   if(room.host===member.id)room.host=room.members[0].id;
   room.members.forEach(m=>m.ready=false);
  }else if(!room.game){
   if(kind==='hero'){if(!Object.hasOwn(PERSONAS,input.persona))fail('Неизвестный персонаж.');if(room.members.some(m=>m.id!==member.id&&m.persona===input.persona))fail('Этот персонаж уже выбран другим участником.',409);member.persona=input.persona;member.ready=false;}
   else if(kind==='ready'){if(typeof input.ready!=='boolean')fail('Укажите готовность.');member.ready=input.ready;member.readyRevision=room.revision+1;}
   else if(kind==='airportMode'){
    if(member.id!==room.host)fail('Рулетку выбирает создатель комнаты.',403);
    room.airportMode=checkedAirportMode(input.airportMode);
   }
   else if(kind==='start'){
    if(member.id!==room.host)fail('Кампанию запускает создатель комнаты.',403);
    if(room.members.length<2||!room.members.every(m=>m.ready&&this.now()-m.seen<12000))fail('Нужно от двух до шести подключённых и готовых участников.');
    room.members.forEach((m,id)=>m.id=id);room.host=room.members.find(m=>m.key===member.key).id;
    // Older clients send their selection with start. New clients use the shared lobby choice.
    if(input.airportMode!==undefined)room.airportMode=checkedAirportMode(input.airportMode);
    room.game=newGame({airportMode:room.airportMode,players:room.members.map(m=>({persona:m.persona,bot:false}))});room.event=null;
   }else fail('Это действие недоступно в комнате.');
  }else{
   if(kind!=='action')fail('Партия уже началась.');
   if(member.id!==actionPlayerId(room.game))fail('Сейчас решение принимает другой участник.',403);
   const source=input.action;if(!source||!Object.hasOwn(fields,source.type))fail('Неизвестное игровое действие.');
   const action={type:source.type};for(const key of fields[source.type])if(Object.hasOwn(source,key))action[key]=source[key];
   // A blocked roll or wheel spin must not even draw a random outcome.
   const incoming=incomingCityOffer(room.game);
   if(incoming&&action.type!=='CITY_REPLY')fail('Сначала ответьте на предложение о покупке города.',422);
   // Old clients confirm with ROLL. Never sample a second pair for that flight.
   if(action.type==='ROLL'&&room.game.airportDice)action.type='AIRPORT_MOVE';
   if(action.type==='ROLL'&&room.game.phase==='ready'||action.type==='JAIL_TRY'&&room.game.phase==='jailed')action.dice=[this.die(),this.die()];
   if(action.type==='AIRPORT'&&room.game.phase==='airport')Object.assign(action,airportAction(airportForTicket(this.airportTicket(),room.game.airportMode),()=>this.die()));
   if(action.type==='DEBATE_ROLL'&&room.game.decision?.kind==='debate'&&['reveal','tie'].includes(room.game.decision.stage))action.dice=[this.die(),this.die()];
   if(action.type==='CARD_CHOICE'&&action.value==='roll')action.die=this.die();
   const before=room.game;
   try{room.game=withCampaignNews(before,reduce(before,action),action);}
   catch(error){if(error instanceof RuleViolation)fail(error.message,422);throw error;}
   const court=publicVerdict(courtResult(before,room.game,action));
   // Revealed choices come exclusively from the sanitized game snapshot.
   if(action.type==='DEBATE_PICK')delete action.strategy;
   room.event={action,court,previousRevision:original.revision};
   if(action.type==='CITY_REPLY')room.event.replySeller=incoming.seller;
   if(action.type==='LAW_SWAP'||action.type==='POLITICAL_SWAP'||(action.type==='CARD_CHOICE'&&before.decision?.purpose==='swap'&&action.value!=='continue'))room.event.swapOwner=member.id;
  }
  room.revision++;room.updated=this.now();room.receipts.push(receipt);room.receipts=room.receipts.slice(-256);this.save(room);
  return kind==='leave'?{left:true}:this.snapshot(room,room.members.find(m=>m.key===member.key));
 }
}
