import {CITY_BY_ID,getVotes,money,PERSONAS,viewerId,voteTarget} from './engine.js';
import {actorHeading,CAMPAIGN_COLORS,localSeatLabel,presentationPlayerId} from './campaign-ui.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {heroMonogram} from './infrastructure-ui.js';
import {campaignCardCount} from './deck-ui.js';
import {reviewButton,reviewCards} from './card-review.js';
import {newsCopy} from './news-ui.js';

const escapeText=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const crest='./assets/interface-v24/president-crest.png';
const divider='<div class="hr" aria-hidden="true"><svg viewBox="0 0 56 12"><path d="M1 6h13l5-3 5 3-5 3-5-3M55 6H42l-5-3-5 3 5 3 5-3M22 6l6-5 6 5-6 5Z" stroke="currentColor" fill="none"/><circle cx="28" cy="6" r="1.7" fill="currentColor"/></svg></div>';
const compactNames={catherine:'Екат. II',catherine_i:'Екат. I',nicholas:'Ник. II'};
const skyline=`<svg class="desk-skyline" viewBox="0 0 300 92" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <path d="M2 80h296M17 84h88m90 0h88M58 88h38m108 0h38M117 84h24l9 5 9-5h24M150 81l5 3-5 3-5-3Z"/>
 <path d="M6 80V65h18V54l7-7 7 7v26M28 52v-9h6v9m-3-9V31M13 68v5m6-5v5m9-14v10m6-10v10M38 61h14v19m0-14h28m-25 6h21M220 80V63h16v-7l10-8 9 8v24m-12-29v-8h6v8m-3-8V28m-5 34v12m10-12v12m4-8h11v-7l10-5 9 5v21m-15-16v8m6-8v8m5-8v8m4-5h12"/>
 <path d="M61 65V51h10v14m-12-14 7-20 7 20m-7-21V19m-4 26h8m-5 11h2v4h-2zM80 80V52h140v28M78 52l9-10h35m56 0h35l9 10M90 42v-6m119 6v-6M81 56h138M77 80h146m-140-4h134"/>
 <path d="M119 77V50l31-13 31 13v27M115 50l35-17 35 17Zm4 4h62M133 41V31h34v10M131 31h38m-35-1c0-17 32-17 32 0m-24 0q1-12 8-12t8 12m-8-12V3l9 3-9 4M126 58v13m8-13v13m8-13v13m16-13v13m8-13v13m8-13v13m-28 4V64a4 4 0 0 1 8 0v11M114 77h72m-78 3h83"/>
 <path d="M87 61v9m7-9v9m7-9v9m7-9v9m7-9v9m70-9v9m7-9v9m7-9v9m7-9v9m7-9v9"/>
 <path d="M22 37h18m12-16h28m-5 5h16m16-14h13m64 10h38m-13-5h10m3 17h15m17 9h29" opacity=".58"/>
</svg>`;

const soundLabel=on=>on?'Выключить звук':'Включить звук';
const soundIcon=on=>on?'sound':'muted';

// Use the decision maker everywhere, including another player's response
// during the current turn. All three views reuse the roster's portrait.
export function turnIdentity(s,full=false){
 const actor=s.players[presentationPlayerId(s)],hero=PERSONAS[actor.persona];
 const name=full||compactNames[actor.persona]?hero.name:hero.short;
 const heading=actorHeading(s);
 return `<span class="turn-identity" data-actor="${actor.id}" style="--seat-color:${CAMPAIGN_COLORS[actor.id]}">
  <span class="turn-likeness" aria-hidden="true"><img src="${AVATAR_ASSETS[actor.persona]}" alt="" draggable="false"><span>${actor.id+1}</span></span>
  <span class="turn-byline" data-long="${heading.length>11}"><span class="kicker">${heading}</span><strong>${escapeText(name)}</strong></span>
 </span>`;
}

function reviewKey(s){
 const last=reviewCards(s).at(-1);
 return last?last.deck+':'+last.card.number:'';
}

export function updateTurnMast(mast,s,ui,{icon}){
 mast.querySelector('.round b').textContent=s.round;
 // Keep focus and the original pointer target across connection updates.
 const review=mast.querySelector('.mast-review'),key=reviewKey(s);
 if(review.dataset.cardKey!==key){
  review.innerHTML=reviewButton(s,'board');
  review.dataset.cardKey=key;
 }
 mast.querySelector('.scene-actor').innerHTML=turnIdentity(s);
 const cards=mast.querySelector('.mast-cards');
 const count=campaignCardCount(s.players[viewerId(s)]);
 cards.querySelector('b').textContent=count;
 cards.setAttribute('aria-label','Мои карты · '+count);
 cards.title='Мои карты · '+count;
 const sound=mast.querySelector('.mast-sound'),on=ui.sound!==false;
 if(sound.getAttribute('aria-pressed')!==String(on)){
  sound.setAttribute('aria-pressed',String(on));
  sound.setAttribute('aria-label',soundLabel(on));
  sound.title=soundLabel(on);
  sound.innerHTML=icon(soundIcon(on));
 }
}

export function turnMast(s,ui,{icon}){
 const soundOn=ui.sound!==false;
 const count=campaignCardCount(s.players[viewerId(s)]);
 const tool=(action,image,label,extra='',body='')=>`<button type="button" class="mast-tool mast-${action}" data-action="${action}" aria-label="${label}" title="${label}" ${extra}>${icon(image)}${body}</button>`;
 return `<header class="mast" aria-label="Кампания">
  <button type="button" class="wordmark mast-office" data-action="office" aria-label="Кабинет" title="Кабинет"><img src="${crest}" alt="" draggable="false"><b>Кабинет</b></button>
  <div class="round">Раунд <b>${s.round}</b></div>
  <div class="mast-review" data-card-key="${reviewKey(s)}">${reviewButton(s,'board')}</div>
  <span class="scene-actor">${turnIdentity(s)}</span>
  <div class="goal">${icon('crown')}<span>Для победы</span><b>${voteTarget(s)}%</b> голосов <i>или</i><b>${money(15000)}</b></div>
  ${s.network?'<div class="arrival-goal" role="status" aria-live="polite"></div>':''}
  <nav class="tools" aria-label="Управление игрой">
   ${tool('log','book','Журнал','','<span>Журнал</span>')}
   ${tool('holdings','flag','Мои регионы','','<span>Мои регионы</span>')}
   ${tool('cards','cards','Мои карты · '+count,'','<span>Мои карты</span><b>'+count+'</b>')}
   ${tool('sound',soundIcon(soundOn),soundLabel(soundOn),`aria-pressed="${soundOn}"`)}
   ${tool('toggleFull','fit','Полноэкранный режим','aria-pressed="false"')}
   ${tool('menu','menu','Меню партии','','<span>Меню</span>')}
  </nav>
 </header>`;
}

function candidate(s,player,icon){
 const hero=PERSONAS[player.persona];
 const name=hero.name;
 const fullName=compactNames[player.persona]?name:hero.short;
 const shortName=compactNames[player.persona]||hero.short;
 const votes=getVotes(s,player.id);
 const budget=money(player.cash);
 const active=presentationPlayerId(s)===player.id;
 const activeStatus=active?(s.phase==='finished'?', победитель':', действует сейчас'):'';
 const status=s.network&&s.network.viewer!==player.id?'Игрок '+(player.id+1):localSeatLabel(s,player.id);
 const label=`${name}, ${status.toLocaleLowerCase('ru')}${activeStatus}, бюджет ${budget}, поддержка ${votes}%`;
 const color=CAMPAIGN_COLORS[player.id];
 const progress=Math.min(100,votes/voteTarget(s)*100);
 return `<button type="button" class="candidate${active?' current':''}" data-action="candidate" data-player="${player.id}" aria-label="${escapeText(label)}" title="${escapeText(label)}"${active?' aria-current="true"':''} style="--accent:${color}">
  <span class="face" aria-hidden="true"><img src="${AVATAR_ASSETS[player.persona]}" alt="" draggable="false"><span class="seat-number">${player.id+1}</span></span>
  <span class="candidate-data" aria-hidden="true"><strong class="seat-name"${!compactNames[player.persona]&&shortName.length>6?' data-long':''}><span class="seat-full">${escapeText(fullName)}</span><span class="seat-short">${escapeText(shortName)}</span><span class="seat-mark">${heroMonogram(player.persona)}</span>${status==='ВЫ'?'<small>Вы</small>':''}</strong>
   <span class="stats"><span class="seat-budget">${icon('coins')}${budget}</span><span class="seat-votes">${icon('people')}${votes}%</span></span>
   <span class="gauge"><span style="width:${progress}%"></span></span>
  </span>
 </button>`;
}

function reportLine(event,s){
 const {title}=newsCopy(event,s);
 const name=PERSONAS[event.persona]?.name;
 const leading=name&&title.startsWith(name)?name:'';
 const action=leading?title.slice(leading.length):title;
 const progress=event.kind==='infrastructure'?' ('+event.count+'/'+event.limit+')':'';
 const color=CAMPAIGN_COLORS[event.actor]||CAMPAIGN_COLORS[0];
 return `<li class="bullet" style="--news-accent:${color}">${leading?'<b>'+escapeText(leading)+'</b>':''}${escapeText(action)}${escapeText(progress)}.</li>`;
}

// Show the remaining distance to either victory, always from the viewer's seat.
function milestones(s,icon){
 if(s.phase==='finished')return '';
 const me=s.players[viewerId(s)],votes=getVotes(s,me.id);
 function dial(symbol,remaining,unit){
  return `<div class="milestone"><span class="dial" aria-hidden="true">${icon(symbol)}
    <svg viewBox="0 0 80 80" fill="none" stroke="currentColor">
     <circle cx="40" cy="40" r="37" stroke-dasharray=".8 3.075" stroke-width="3"/>
     <circle cx="40" cy="40" r="32" stroke-opacity=".27"/>
     <circle cx="40" cy="40" r="32" pathLength="100" stroke-width="3" stroke-dasharray="${Math.max(0,Math.min(100,remaining/unit*100))} 100" transform="rotate(-90 40 40)"/>
     <path d="M40 1l4 7-4 5-4-5Z" fill="currentColor" stroke="none"/>
    </svg>
   </span><b>${symbol==='people'?Math.max(0,remaining)+'%':money(Math.max(0,remaining))}</b>${symbol==='people'?' голосов':''}</div>`;
 }
 return `<div class="milestones"><div class="kicker">${icon('crown')} До победы</div>
  <div class="dials">${dial('people',voteTarget(s)-votes,voteTarget(s))}<i>или</i>${dial('coins',15000-me.cash,15000)}</div>
 </div>`;
}

function cityTally(s,showOwned=false){
 const places=Object.keys(CITY_BY_ID);
 const owned=places.filter(pos=>s.regions[pos]);
 const bars=places.map(pos=>{
  const region=s.regions[pos];
  return region?`<i style="background:${CAMPAIGN_COLORS[region.owner]}"></i>`:'<i></i>';
 }).join('');
 return `<div class="city-tally"><span>Свободные города</span><b>${places.length-owned.length} из ${places.length}</b><span class="city-strip" aria-hidden="true">${bars}</span>${showOwned?'<span>Ваши города</span><b>'+owned.filter(pos=>s.regions[pos].owner===viewerId(s)).length+'</b>':''}</div>`;
}

function campaignTargets(s,icon){
 const me=s.players[viewerId(s)],votes=getVotes(s,me.id);
 const meter=(symbol,label,current,target,value,goal)=>`<div class="scene-meter">
  <span>${icon(symbol)}${label}</span><b>${value} <small>/ ${goal}</small></b>
  <meter min="0" max="${target}" value="${Math.max(0,Math.min(current,target))}" aria-label="${label}"></meter>
 </div>`;
 const budget=money(me.cash).replace(' млрд ₽','');
 return `<div class="scene-targets"><div class="kicker">Для победы</div>
  ${meter('people','Голоса',votes,voteTarget(s),votes,voteTarget(s)+'%')}<i>или</i>
  ${meter('coins','Бюджет',me.cash,15000,budget,money(15000))}
 </div>`;
}

export function turnRoster(s,{icon,focus}){
 const news=(s.news||[]).slice(0,2);
 const overview=!focus&&(s.phase==='ready'||s.decision?.kind==='city');
 return `<aside class="score" aria-label="Участники и сводка" data-seats="${s.players.length}" style="--seat-count:${s.players.length}">
  <div class="cap" aria-hidden="true">Кандидаты ${divider}</div>
  <div class="roster">${s.players.map(player=>candidate(s,player,icon)).join('')}</div>
  ${overview?`<section class="report report-regions" aria-label="Сводка по городам">
   <div class="cap" aria-hidden="true">Регионы ${divider}</div>
   ${cityTally(s,true)}${skyline}
  </section>`:`<section class="report" aria-label="Сводка кампании">
   ${focus?campaignTargets(s,icon):milestones(s,icon)}
   <div class="kicker">${icon('list')} Сводка</div>
   ${news.length?'<ul class="report-lines">'+news.map(event=>reportLine(event,s)).join('')+'</ul>':cityTally(s)+skyline}
  </section>`}
 </aside>`;
}
