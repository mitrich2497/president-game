import {getVotes,money,PERSONAS,voteTarget} from './engine.js';
import {CAMPAIGN_COLORS,localSeatLabel,presentationPlayerId} from './campaign-ui.js';
import {PORTRAIT_ASSETS} from './design-assets.js';
import {heroMonogram} from './infrastructure-ui.js';
import {newsCopy} from './news-ui.js';

const escapeText=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const crest='./assets/interface-v24/president-crest.png';
const divider='<div class="hr" aria-hidden="true"><svg viewBox="0 0 56 12"><path d="M1 6h13l5-3 5 3-5 3-5-3M55 6H42l-5-3-5 3 5 3 5-3M22 6l6-5 6 5-6 5Z" stroke="currentColor" fill="none"/><circle cx="28" cy="6" r="1.7" fill="currentColor"/></svg></div>';
const compactNames={catherine:'Екат. II',catherine_i:'Екат. I',nicholas:'Ник. II'};

const soundLabel=on=>on?'Выключить звук':'Включить звук';
const soundIcon=on=>on?'sound':'muted';

export function updateTurnMast(mast,s,ui,{icon}){
 mast.querySelector('.round b').textContent=s.round;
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
 const tool=(action,image,label,extra='')=>`<button type="button" class="mast-tool mast-${action}" data-action="${action}" aria-label="${label}" title="${label}" ${extra}>${icon(image)}${action==='menu'?'<span>Меню</span>':''}</button>`;
 return `<header class="mast" aria-label="Кампания">
  <div class="wordmark"><img src="${crest}" alt="" draggable="false"><b>Президент</b></div>
  <div class="round">Раунд <b>${s.round}</b></div>
  <div class="goal">${icon('crown')}<span>Для победы</span><b>${voteTarget(s)}%</b> голосов <i>или</i><b>${money(15000)}</b></div>
  <nav class="tools" aria-label="Управление игрой">
   ${tool('rules','book','Правила игры')}
   ${tool('sound',soundIcon(soundOn),soundLabel(soundOn),`aria-pressed="${soundOn}"`)}
   ${tool('toggleFull','fit','Полноэкранный режим','aria-pressed="false"')}
   ${tool('cards','cards','Мои карты')}
   ${tool('menu','menu','Меню партии')}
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
  <span class="face" aria-hidden="true"><img src="${PORTRAIT_ASSETS[player.persona]}" alt="" draggable="false"><span class="seat-number">${player.id+1}</span></span>
  <span class="candidate-data" aria-hidden="true"><strong class="seat-name"${!compactNames[player.persona]&&shortName.length>6?' data-long':''}><span class="seat-full">${escapeText(fullName)}</span><span class="seat-short">${escapeText(shortName)}</span><span class="seat-mark">${heroMonogram(player.persona)}</span></strong>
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

export function turnRoster(s,{icon}){
 const news=(s.news||[]).slice(0,2);
 return `<aside class="score" aria-label="Участники и сводка" data-seats="${s.players.length}" style="--seat-count:${s.players.length}">
  <div class="cap" aria-hidden="true">Участники ${divider}</div>
  <div class="roster">${s.players.map(player=>candidate(s,player,icon)).join('')}</div>
  <section class="report" aria-label="Сводка кампании">
   <div class="kicker">${icon('list')} Сводка</div>
   ${news.length?'<ul class="report-lines">'+news.map(event=>reportLine(event,s)).join('')+'</ul>':'<p class="report-empty">Событий пока нет.</p>'}
   <button type="button" class="journal-button" data-action="log">Весь журнал ${icon('book')}</button>
  </section>
 </aside>`;
}
