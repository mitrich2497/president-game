import {validCampaignNews} from './campaign-news.js';
import {isDefenceWin,CITY_BY_ID,TILE_BY_ID,AIRPORTS,EXITS,airportExits,restorePoliticalDecision,airportNotice,airportChoiceDecision,PERSONAS,SWAN,TRAVEL,LAWYERS,getVotes,voteTarget,infrastructureLimit,catalogueCard,restoreCardChoice,isDieCard,HISTORY_LIMIT,validCityPrice} from './engine.js';

// Only validated gameplay data crosses the persistence boundary. Display names and
// card effects come from the catalogue, not from editable browser storage.
export function parseCampaign(raw){
 try{
  if(typeof raw!=='string'||raw.length>250000)return null;
  const s=JSON.parse(raw),valid=(ok)=>{if(!ok)throw Error('Invalid campaign');};
  const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  // Half of an odd rent total can leave a balance ending in 0.5 million.
  const cash=n=>typeof n==='number'&&integer(n*2,-2e12,2e12);
  const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  valid(record(s)&&s.version===1&&['bot','manual'].includes(s.mode));
  const exits=airportExits(s.airportMode);
  valid(Array.isArray(s.players)&&integer(s.players.length,2,6)&&integer(s.current,0,s.players.length-1));
  const last=s.players.length-1;valid(new Set(s.players.map(p=>p?.persona)).size===s.players.length);
  valid(integer(s.round,1)&&integer(s.serial,0)&&typeof s.extraRoll==='boolean');
  valid(['ready','airport','jailed','decision','finished'].includes(s.phase));
  valid(s.scenario===null||['airport','debate','yaroslavl','rent','multiplayer','infrastructure','catherine_i','anna','witte','stolypin','kirov','trotsky','lawyer-deck','swan-deck','swan-blizzard','travel-deck','kolchak','milyukov','khrushchev','kerensky','court-visit'].includes(s.scenario));
  valid(Array.isArray(s.lastDice)&&s.lastDice.length===2&&s.lastDice.every(n=>integer(n,1,6)));
  s.players=s.players.map((p,id)=>{
   valid(record(p)&&p.id===id&&Object.hasOwn(PERSONAS,p.persona)&&typeof p.bot==='boolean');
   valid(cash(p.cash)&&integer(p.bonusVotes,-1e6,1e6)&&integer(p.position,0,47));
   valid(integer(p.jail,0,3)&&integer(p.skip,0,1)&&typeof p.airportPending==='boolean');
   valid(!p.jail||p.position===12);
   valid(!p.airportPending||AIRPORTS.includes(p.position));
   valid(Array.isArray(p.hand)&&p.hand.length===2&&p.hand.every(id=>LAWYERS.some(c=>c.id===id)));
   if(p.swanDebts!==undefined)valid(Array.isArray(p.swanDebts)&&p.swanDebts.length<=1000&&p.swanDebts.every(key=>SWAN.some(c=>c.id===key&&c.penalty)));
   const retainedSwan={};
   if(p.retainedSwan!==undefined){
    valid(record(p.retainedSwan));
    for(const [key,value] of Object.entries(p.retainedSwan)){
     const card=catalogueCard('swan',key);
     valid(card&&integer(value,-8,8)&&value!==0&&(card.effect==='factory'&&value>0&&value<=2||card.effect==='penalty-die'&&value===-card.votes||!card.penalty&&card.votes>0&&[card.votes,card.votes*2].includes(value)));
     retainedSwan[key]=value;
    }
   }
   if(p.extraPersonas!==undefined)valid(Array.isArray(p.extraPersonas)&&p.extraPersonas.length<=Object.keys(PERSONAS).length&&p.extraPersonas.every(persona=>Object.hasOwn(PERSONAS,persona)));
   return {id,persona:p.persona,name:PERSONAS[p.persona].name,cash:p.cash,bonusVotes:p.bonusVotes,position:p.position,jail:p.jail,skip:p.skip,airportPending:p.airportPending,hand:p.hand,bot:p.bot,...(p.swanDebts?{swanDebts:[...p.swanDebts]}:{}),...(p.retainedSwan?{retainedSwan}:{}),...(p.extraPersonas?{extraPersonas:[...p.extraPersonas]}:{})};
  });
  valid(s.players.some(p=>!p.bot)&&s.mode===(s.players.some(p=>p.bot)?'bot':'manual'));
  const personas=[...s.players.map(p=>p.persona),...s.players.flatMap(p=>p.extraPersonas||[])];
  valid(new Set(personas).size===personas.length);

  valid(record(s.regions));const regions={};
  for(const [pos,r] of Object.entries(s.regions)){
   valid(Object.hasOwn(CITY_BY_ID,pos)&&record(r)&&integer(r.owner,0,last)&&Object.hasOwn(CITY_BY_ID[pos].levels,r.level));
   regions[pos]={owner:r.owner,level:r.level};
   if(r.rentCollected!==undefined){
    valid(integer(r.rentCollected,0));
    regions[pos].rentCollected=r.rentCollected;
   }
   if(r.rentPartial!==undefined){
    valid(r.rentPartial===true&&r.rentCollected!==undefined);
    regions[pos].rentPartial=true;
   }
   if(r.infrastructure!==undefined){
    valid(record(r.infrastructure));const objects={};
    for(const [id,count] of Object.entries(r.infrastructure)){
     valid(String(Number(id))===id&&integer(Number(id),0,last)&&Number(id)!==r.owner&&integer(count,1,infrastructureLimit(s,Number(id))-1));objects[id]=count;
    }
    if(Object.keys(objects).length)regions[pos].infrastructure=objects;
   }
  }
  s.regions=regions;valid(record(s.decks));
  const checkCards=(deck,items)=>valid(Array.isArray(deck)&&deck.length<=items.length&&new Set(deck).size===deck.length&&deck.every(id=>items.some(c=>c.id===id)));
  checkCards(s.decks.swan,SWAN);
  checkCards(s.decks.travel,TRAVEL);
  valid(s.decks.edition===undefined||s.decks.edition===2);
  if(s.decks.edition===2)checkCards(s.decks.lawyer,LAWYERS);
  let cardChain;
  if(s.cardChain!==undefined){
   const chain=s.cardChain;
   valid(record(chain)&&record(chain.used)&&Array.isArray(chain.queue)&&chain.queue.length<=80);
   checkCards(chain.used.swan,SWAN);
   checkCards(chain.used.travel,TRAVEL);
   cardChain={used:{swan:[...chain.used.swan],travel:[...chain.used.travel]},queue:chain.queue.map(entry=>{
    valid(record(entry)&&['swan','travel'].includes(entry.deck)&&integer(entry.actor,0,last));
    return {deck:entry.deck,actor:entry.actor};
   })};
   // Older saves only recorded the order within each deck.
   if(Array.isArray(chain.order)&&chain.order.length===chain.used.swan.length+chain.used.travel.length&&
      chain.order.every(item=>record(item)&&integer(item.actor,0,last))&&
      ['swan','travel'].every(deck=>chain.order.filter(item=>item.deck===deck).length===chain.used[deck].length)){
    cardChain.order=chain.order.map(({deck,actor,income})=>({
     deck,actor,...(deck==='travel'&&integer(income,1,1e6)?{income}:{})
    }));
   }
   if(chain.borrowed!==undefined){
    const loan=chain.borrowed;
    valid(record(loan)&&integer(loan.current,0,last)&&typeof loan.extraRoll==='boolean');
    cardChain.borrowed={current:loan.current,extraRoll:loan.extraRoll};
   }
  }
  function caseResult(c){
   valid(record(c)&&typeof c.title==='string'&&c.title.length<300&&typeof c.text==='string'&&c.text.length<3000&&typeof c.verdict==='string'&&c.verdict.length<300&&typeof c.paid==='boolean');
   const result={title:c.title,text:c.text,verdict:c.verdict,paid:c.paid};
   if(c.cardId!==undefined){
    valid(!!catalogueCard('lawyer',c.cardId)&&integer(c.plaintiff,0,last)&&integer(c.defendant,0,last)&&c.plaintiff!==c.defendant&&Array.isArray(c.jail)&&c.jail.length<=2&&c.jail.every(id=>id===c.plaintiff||id===c.defendant));
    Object.assign(result,{cardId:c.cardId,plaintiff:c.plaintiff,defendant:c.defendant,jail:[...c.jail]});
   }
   return result;
  }
  function playableCourtDecision(d){
   valid(record(d)&&['end','lawyerSecond','courtAccusation'].includes(d.kind)&&typeof d.title==='string'&&d.title.length<300&&typeof d.text==='string'&&d.text.length<3000);
   const result={kind:d.kind,title:d.title,text:d.text};
   if(d.kind==='lawyerSecond'){
    valid(p.persona==='khrushchev'&&TILE_BY_ID[p.position]?.kind==='lawyer'&&!p.jail&&last>=2&&Array.isArray(d.accused)&&d.accused.length===1&&integer(d.accused[0],0,last)&&d.accused[0]!==p.id&&typeof d.costsPaid==='boolean');
    result.accused=[...d.accused];result.costsPaid=d.costsPaid;
   }
   if(d.kind==='courtAccusation'){
    const order=Array.from({length:last},(_,i)=>(p.id+i+1)%s.players.length),start=order.indexOf(d.actor);
    valid(p.position===12&&!p.jail&&d.target===p.id&&integer(d.actor,0,last)&&start>=0&&Array.isArray(d.queue)&&JSON.stringify(d.queue)===JSON.stringify(order.slice(start)));
    Object.assign(result,{actor:d.actor,target:d.target,queue:[...d.queue]});
   }
   if(d.courtWin!==undefined){
    valid(p.position===12&&!p.jail&&['end','courtAccusation'].includes(d.kind)&&isDefenceWin(d.courtWin));
    result.courtWin=d.courtWin;
   }
   if(d.caseResult!==undefined)result.caseResult=caseResult(d.caseResult);
   if(d.verdict!==undefined){valid(typeof d.verdict==='string'&&d.verdict.length<300);result.verdict=d.verdict;}
   return result;
  }

  valid(Array.isArray(s.log)&&s.log.length<=60);
  s.log=s.log.map(l=>{valid(record(l)&&integer(l.id,0,s.serial)&&integer(l.turn,1,s.round)&&integer(l.player,0,last)&&typeof l.text==='string'&&l.text.length<3000);return {id:l.id,turn:l.turn,player:l.player,text:l.text};});
  const p=s.players[s.current],d=s.decision;
  if(s.phase==='decision'){
   valid(record(d)&&['city','owncity','swan','travel','lawyer','hq','infrastructure','president','end','moveChoice','lawyerSecond','reaction','courtAccusation','cardChoice','airportChoice','debate','politicalSwap'].includes(d.kind));
   if(['debate','politicalSwap'].includes(d.kind)){
    s.decision=restorePoliticalDecision(s);
   }else if(d.kind==='airportChoice'){
    valid(s.airportMode!=='political');
    valid(s.lastExit?.value===8&&AIRPORTS.includes(p.position)&&!p.airportPending&&!p.jail&&!p.skip);
    valid(!s.extraRoll&&!s.lastRoll&&!s.cardRoll&&!cardChain&&d.actor===undefined&&d.recipient===undefined);
    s.decision=airportChoiceDecision();
   }else if(['swan','travel'].includes(d.kind)){
    const card=(d.kind==='swan'?SWAN:TRAVEL).find(c=>c.id===d.card?.id);
    const actor=d.actor??p.id;
    valid(!!card&&integer(actor,0,last)&&(cardChain?.used[d.kind].includes(card.id)||actor===p.id&&TILE_BY_ID[p.position]?.kind===d.kind));
    s.decision={kind:d.kind,card:{...card},...(actor!==p.id?{actor}:{})};
    if(d.recipient!==undefined){valid(d.kind==='swan'&&s.players[actor].persona==='milyukov'&&integer(d.recipient,0,last)&&d.recipient!==actor);s.decision.recipient=d.recipient;}
   }else if(d.kind==='cardChoice'){
    const context=d.context===undefined?undefined:{};
    if(context){
     valid(record(d.context));
     if(d.context.remaining!==undefined){valid(integer(d.context.remaining,1,2));context.remaining=d.context.remaining;}
     if(d.context.target!==undefined){valid(integer(d.context.target,0,last));context.target=d.context.target;}
     if(d.context.builders!==undefined){valid(Array.isArray(d.context.builders)&&d.context.builders.length<=1&&d.context.builders.every(id=>integer(id,0,last)&&id!==d.actor));context.builders=[...d.context.builders];}
     if(d.context.resume!==undefined)context.resume=playableCourtDecision(d.context.resume);
    }
    const event=d.caseResult===undefined?undefined:caseResult(d.caseResult);
    valid(integer(d.actor,0,last)&&typeof d.prompt==='string'&&d.prompt.length<300);
    valid(d.deck==='lawyer'?record(event)&&event.cardId===d.card?.id&&[event.plaintiff,event.defendant].includes(d.actor):cardChain?.used[d.deck]?.includes(d.card?.id));
    valid(restoreCardChoice(s,{kind:d.kind,deck:d.deck,card:d.card,actor:d.actor,purpose:d.purpose,prompt:d.prompt,context,caseResult:event}));
   }else{
    valid(typeof d.title==='string'&&d.title.length<300&&typeof d.text==='string'&&d.text.length<3000);
    s.decision={kind:d.kind,title:d.title,text:d.text};
    if(['city','owncity'].includes(d.kind)){
     valid(d.position===p.position&&Object.hasOwn(CITY_BY_ID,d.position));
     valid(d.kind==='city'?!regions[d.position]:regions[d.position]?.owner===p.id);
     s.decision.position=d.position;
    }
    if(['lawyer','hq','infrastructure','president'].includes(d.kind))valid(TILE_BY_ID[p.position]?.kind===({hq:'infra',infrastructure:'infra'}[d.kind]||d.kind));
    if(d.kind==='hq')s.decision={kind:'infrastructure',title:'Инфраструктура',text:'Бесплатно разместите или уберите один объект либо постройте платный штаб.'};
    if(d.followup!==undefined){
     const mode={stolypin:'place',anna:'remove',witte:'place'}[p.persona];
     valid(d.kind==='infrastructure'&&record(d.followup)&&!!mode&&d.followup.mode===mode&&Object.hasOwn(CITY_BY_ID,d.followup.used)&&integer(d.followup.used,1,47));
     valid(p.persona==='stolypin'||regions[d.followup.used]?.owner===p.id);
     s.decision.followup={mode,used:d.followup.used};
    }
    if(d.kind==='moveChoice'){
     valid(p.persona==='kolchak'&&!p.jail&&!p.airportPending&&integer(d.steps,2,5));
     valid(s.lastRoll?.purpose==='move'&&s.lastRoll.player===p.id&&s.lastRoll.round===s.round&&Array.isArray(s.lastRoll.dice)&&s.lastRoll.dice.length===2&&s.lastRoll.dice.every(n=>integer(n,1,6))&&s.lastRoll.dice[0]+s.lastRoll.dice[1]===d.steps);
     s.decision.steps=d.steps;
    }
    if(['end','lawyerSecond','courtAccusation'].includes(d.kind))s.decision=playableCourtDecision(d);
    if(d.kind==='reaction'){
     valid(integer(d.actor,0,last)&&d.actor!==p.id&&s.players[d.actor].persona==='kerensky'&&!s.players[d.actor].jail&&d.target===p.id&&TILE_BY_ID[p.position]?.kind==='lawyer');
     s.decision.actor=d.actor;s.decision.target=d.target;
    }
    if(d.verdict!==undefined){valid(typeof d.verdict==='string'&&d.verdict.length<300);s.decision.verdict=d.verdict;}
   }
  }else s.decision=null;
  // Upgrade the previous release's unhandled normal court visit only.
  // Resolved verdicts and forced detention must never restart an accusation.
  if(s.phase==='decision'&&s.decision?.kind==='end'&&p.position===12&&!p.jail&&s.decision.title==='Судебное следствие'&&s.decision.text==='Обычная остановка не отправляет кандидата под следствие. Можно продолжить кампанию.'){
   const queue=Array.from({length:last},(_,i)=>(p.id+i+1)%s.players.length);
   s.decision={kind:'courtAccusation',actor:queue[0],target:p.id,queue,title:'Возможность обвинить',text:p.name+' на клетке «Судебное следствие». Выберите закрытую карту этого кандидата или откажитесь от иска.'};
  }
  if(s.phase==='airport')valid(p.airportPending&&!p.jail&&!p.skip);
  if(s.phase==='jailed')valid(p.jail>0);
  if(s.phase==='ready')valid(!p.airportPending&&!p.jail);
  if(s.phase==='finished')valid(integer(s.winner,0,last)&&(s.players[s.winner].cash>=15000||getVotes(s,s.winner)>=voteTarget(s)));
  else valid(s.winner===null);
  const result={version:1,players:s.players,current:s.current,round:s.round,phase:s.phase,decision:s.decision,lastDice:s.lastDice,extraRoll:s.extraRoll,regions:s.regions,log:s.log,serial:s.serial,winner:s.winner,mode:s.mode,scenario:s.scenario,decks:{swan:s.decks.swan,travel:s.decks.travel,...(s.decks.edition===2?{edition:2,lawyer:s.decks.lawyer}:{})},...(cardChain?{cardChain}:{}),transition:null};
  result.airportMode=s.airportMode??'classic';
  result.lastRoll=null;
  const check=s.cardRoll;
  if(record(check)&&integer(check.player,0,last)&&integer(check.value,1,6)&&isDieCard(catalogueCard('swan',check.cardId))){
   result.cardRoll={player:check.player,cardId:check.cardId,value:check.value};
  }
  if(s.lastRoll){const r=s.lastRoll;if(record(r)&&integer(r.player,0,last)&&integer(r.round,1,s.round)&&['move','jail'].includes(r.purpose)&&Array.isArray(r.dice)&&r.dice.length===2&&r.dice.every(n=>integer(n,1,6)))result.lastRoll={player:r.player,round:r.round,purpose:r.purpose,dice:[...r.dice]};}
  if(s.lastRoll?.steps!==undefined){
   const r=result.lastRoll,n=s.lastRoll.steps,total=r?.dice[0]+r?.dice[1];
   valid(r?.purpose==='move'&&s.players[r.player].persona==='kolchak'&&total<6&&(n===total||n===2*total));result.lastRoll.steps=n;
  }
  if(typeof s.notice==='string'&&s.notice.length<1000)result.notice=s.notice;
  if(s.lastExit){
   // The travel card «Гибкость» can select a district with either wheel.
   const exit=exits.find(x=>x.value===s.lastExit.value)??EXITS.find(x=>x.district&&x.value===s.lastExit.value);
   if(exit)result.lastExit={...exit};
  }
  const atExit=result.phase==='ready'&&result.lastExit?.district&&p.position===result.lastExit.position;
  // A second or delegated trip can choose a district while the next normal
  // turn is already forfeited. The roll from «Гибкость» is still due now.
  if(result.phase==='ready'&&p.skip)valid(atExit&&cardChain?.used.travel.includes('flexibility')&&!s.extraRoll&&!s.lastRoll&&!s.cardRoll);
  if(s.airportDice!==undefined){
   valid(result.airportMode==='classic'&&atExit&&!s.extraRoll&&!s.lastRoll&&!s.cardRoll&&!cardChain);
   valid(Array.isArray(s.airportDice)&&s.airportDice.length===2&&s.airportDice.every((die,i)=>die===s.lastDice[i]));
   result.airportDice=[...s.airportDice];
   result.notice=airportNotice(result.lastExit,result.airportDice);
  }else if(atExit&&result.notice){
   // Saves from the two-stage wheel and the «Гибкость» card still need a roll.
   result.notice='Идите через '+result.lastExit.name+'. Бросьте кубики.';
  }
  // Retain the last issued ID after a decline or cancellation. A stale
  // reply must never match another offer issued after a reload.
  if(s.cityOfferSerial!==undefined){
   valid(s.phase!=='finished'&&integer(s.cityOfferSerial,1));
   result.cityOfferSerial=s.cityOfferSerial;
  }
  if(s.cityOffers!==undefined){
   valid(result.cityOfferSerial!==undefined&&Array.isArray(s.cityOffers)&&integer(s.cityOffers.length,1,Object.keys(regions).length));
   const offered=new Set();
   result.cityOffers=s.cityOffers.map((offer,i)=>{
    valid(record(offer));
    const {id,seller,buyer,position,price}=offer;
    valid(integer(id,i?s.cityOffers[i-1].id+1:1,s.cityOfferSerial)&&validCityPrice(price));
    valid(integer(seller,0,last)&&integer(buyer,0,last)&&seller!==buyer);
    valid(integer(position,1,47)&&regions[position]?.owner===seller&&!regions[position].infrastructure&&!offered.has(position));
    offered.add(position);
    return {id,seller,buyer,position,price};
   });
  }
  // A travel card may temporarily move a different player. Only the owner
  // of the current turn must already have answered all offers before play.
  const turnOwner=cardChain?.borrowed?.current??s.current;
  const due=(result.cityOffers||[]).filter(o=>o.buyer===turnOwner).map(o=>o.id);
  if(due.length){
   valid(['ready','airport','jailed'].includes(s.phase)&&!cardChain&&!s.airportDice&&!s.extraRoll&&!s.lastRoll&&!s.cardRoll);
   valid(Array.isArray(s.cityInbox)&&s.cityInbox.length===due.length&&due.every((id,i)=>s.cityInbox[i]===id));
   result.cityInbox=due;
  }else valid(s.cityInbox===undefined);
  result.news=validCampaignNews(s.news,result);
  // Missing or damaged optional statistics must not invalidate a playable save.
  const count=result.players.length;
  result.history=Array.isArray(s.history)&&s.history.length<=HISTORY_LIMIT&&s.history.every((row,i)=>
   Array.isArray(row)&&row.length===1+count*2&&
   integer(row[0],i?s.history[i-1][0]+1:0,s.round-1)&&
   row.slice(1,1+count).every(n=>integer(n,0,2e6))&&
   row.slice(1+count).every(cash)
  )?s.history:[];
  return result;
 }catch{return null;}
}

export function campaignForArchive(active,backup){
 if(!active.scenario)return active;
 const campaign=parseCampaign(backup);
 return campaign&&!campaign.scenario?campaign:null;
}

// A denied/quota-limited storage API must not prevent play or erase the party
// when opening a demonstration. The in-memory copy also supports scenario return.
export function createCampaignStorage(getStorage,onFailure=()=>{}){
 const memory=new Map();let notified=false;
 const fail=()=>{if(!notified){notified=true;onFailure();}};
 return {
  read(key){if(memory.has(key))return memory.get(key);try{const value=getStorage().getItem(key);memory.set(key,value);return value;}catch{fail();return null;}},
  write(key,value){memory.set(key,value);try{getStorage().setItem(key,value);return true;}catch{fail();return false;}},
  remove(key){memory.set(key,null);try{getStorage().removeItem(key);return true;}catch{fail();return false;}}
 };
}
