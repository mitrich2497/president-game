import { DEBATE_BEATS, PERSONAS, canControl, viewerId, getVotes } from './engine.js';
import { AVATAR_ASSETS } from './design-assets.js';

const symbols = `<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
<linearGradient id="db-foil" x1="0" x2="0.8" y1="0" y2="1"><stop stop-color="#aa6923"/><stop offset=".2" stop-color="#ffe4a0"/><stop offset=".47" stop-color="#d89c49"/><stop offset=".6" stop-color="#fff3c1"/><stop offset=".87" stop-color="#d49a46"/><stop offset="1" stop-color="#8f5018"/></linearGradient>
<symbol id="db-lock" viewBox="0 0 24 24"><g stroke="currentColor" fill="none" stroke-width="1.8"><path d="M7 10V7a5 5 0 1 1 10 0v3"/><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M12 14v4"/></g><circle cx="12" cy="14.5" r="1.5" fill="currentColor"/></symbol>
<symbol id="db-yes" viewBox="0 0 24 24"><path d="M5 12.5l4.8 4.8L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="db-people" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="7" r="3"/><path d="M7 20v-3a5 5 0 0 1 10 0v3m-14-2v-3a4 4 0 0 1 3-4m15 7v-3a4 4 0 0 0-3-4M5 4a2.5 2.5 90 0 0 0 5m14-5a2.5 2.5 90 0 1 0 5"/></g></symbol>
<symbol id="db-dice" viewBox="0 0 24 24"><g transform="rotate(-14,12,12)"><rect x="3" y="3" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" rx="4"/><g fill="currentColor"><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="16" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="16" cy="16" r="1.5"/><circle cx="16" cy="8" r="1.5"/></g></g></symbol>
<symbol id="db-right" viewBox="0 0 24 24"><path stroke="currentColor" stroke-width="1.8" fill="none" d="M2 12h19M14 5l7 7-7 7"/></symbol>
<symbol id="db-corner" viewBox="0 0 60 60"><g fill="url(#db-foil)"><path d="M0 56V0h56v2H11C5 2 2 5 2 12v44z"/><path d="M19 4Q13 15 4 19C4 10 10 4 19 4Z M29 5C19 10 24 20 7 24C31 23 23 13 40 6Q35 4 29 5 M4 50C4 24 9 29 28 20C19 33 8 25 4 50"/><path d="M11 12V6H6v5Z"/></g></symbol>
</defs></svg>`;

const strategies = {
  attack: {index:0, title:'Нападение', against:'убеждения'},
  defense: {index:1, title:'Защита', against:'нападения'},
  persuasion: {index:2, title:'Убеждение', against:'защиты'},
};

function icon(name){
  const size=name==='corner'?60:24;
  return `<svg aria-hidden="true" viewBox="0 0 ${size} ${size}"><use href="#db-${name}"/></svg>`;
}
const trim=`<div class="db-edges"></div><div class="db-frame" aria-hidden="true">${icon('corner').repeat(4)}</div>`;
const medal='<div class="db-medal"><div class="db-art"></div></div>';
const short=p=>['nicholas','catherine','catherine_i'].includes(p.persona)?PERSONAS[p.persona].name:PERSONAS[p.persona].short;
const full=p=>PERSONAS[p.persona].name;

function heading(text,note=''){
  return `<div class="db-head"><div class="db-orn"></div><h2>${text}</h2><div class="db-orn"></div></div>
    ${note?`<div class="db-note">${note}</div>`:''}`;
}
function action(key,text,busy){
  return `<button type="button" class="db-accept" data-action="debate${key}"${busy?' disabled':''}>${text}</button>`;
}
function rules(){
  return `<div class="db-veil"><section class="db-rules" role="dialog" aria-modal="true" aria-labelledby="debate-rules">
    <h2 id="debate-rules">Правила дебатов</h2>
    <p>Каждый тайно выбирает стратегию. До подтверждения её можно изменить.</p>
    <div class="db-cycle">${Object.values(strategies).map(c=>`<div class="db-panel db-a${c.index}">${medal}<span>${c.title} сильнее ${c.against}</span></div>`).join('')}</div>
    <p>У каждого свой кубик. Сильная стратегия даёт +2 к броску. Одинаковые стратегии бонуса не дают. При ничьей бросьте снова.</p>
    <p>Победитель забирает до 2% голосов соперника. Если у проигравшего 1%, перейдёт 1%. При 0% голоса не изменятся.</p>
    <button type="button" class="db-confirm" data-action="debateHelp">К дебатам</button>
  </section></div>`;
}

// This particular full scene depicts only these two candidates. In all
// other pairings the portraits are independent of the theatre backdrop.
function sceneKind(left,right){
  if(left.persona==='kolchak'&&right?.persona==='nicholas')return 'duel';
  if(left.persona==='nicholas'&&right?.persona==='kolchak')return 'mirror';
  return 'hall';
}
function scene(kind,players){
  const artwork=kind==='hall'?players.map(p=>p?
    `<img src="./assets/history/${p.persona}.webp" alt="" draggable="false">`:
    `<div class="db-unknown">${icon('people')}</div>`).join(''):'';
  return `<div class="db-scene" aria-hidden="true">${artwork}</div>`;
}

function stake(s,viewer){
  const d=s.decision;
  const amounts=(d.before??s.players.map(p=>getVotes(s,p.id))).map(value=>Math.min(value,2));
  const high=Math.max(...amounts),low=Math.min(...amounts);
  if(d.before&&low!==high&&(viewer===s.current||viewer===d.target)){
    const mine=viewer===s.current?0:1,win=amounts[1-mine],loss=amounts[mine];
    return `<span class="db-diff">Победа <strong class="db-up">${win?'+'+win:0}%</strong></span> <span class="db-diff">Проигрыш <strong class="db-down">${loss?'−'+loss:0}%</strong></span>`;
  }
  return `На кону <strong>${low===high?'':'<small>до</small> '}${high}%</strong> голосов`;
}

function nameplate(s,p,index,viewer){
  const d=s.decision;
  if(!p)return `<div class="db-name db-rival"><div class="db-owner">Соперник</div><h2>Выбор участника</h2></div>`;
  const won=d.stage==='result'&&d.winner===p.id;
  const votes=getVotes(s,p.id);
  const rating=d.stage==='result'&&d.transfer?`${d.before[index]}%${icon('right')}<strong>${votes}%</strong>`:`${votes}% голосов`;
  const owner=viewer===p.id?'Вы':p.bot?'Компьютер':index?'Соперник':'Инициатор';
  return `<div class="db-name${index?' db-rival':''}${won?' db-winner':''}">
    <div class="db-owner">${owner}</div>
    <h2><span>${full(p)}</span><b>${short(p)}</b></h2>
    <div class="db-rating">${icon('people')}${rating}</div>
  </div>`;
}

function opponents(s,busy){
  const rivals=s.players.filter(p=>p.id!==s.current);
  return heading('Выберите соперника','Кого вы пригласите на дебаты?')+
    `<div class="db-opponents" data-count="${rivals.length}">${rivals.map(p=>
      `<button type="button" class="db-contender" data-action="debateTarget" data-target="${p.id}" ${busy?'disabled':''}>
        <img src="${AVATAR_ASSETS[p.persona]}" alt="">
        <span><strong>${short(p)}</strong><small>${icon('people')}${getVotes(s,p.id)}% · ${p.bot?'Компьютер':'Игрок'}</small></span>
        ${icon('right')}
      </button>`).join('')}</div>`;
}
function pick(choice='defense',busy){
  return heading('Выберите стратегию',icon('lock')+'<span>Стратегии откроются одновременно</span>')+
    `<div class="db-cards" role="group" aria-label="Стратегии">${Object.entries(strategies).map(([id,c])=>
      `<button type="button" class="db-option db-panel db-a${c.index}" data-action="debateSelect" data-strategy="${id}" aria-pressed="${id===choice}" ${busy?'disabled':''}>
        ${trim}${medal}
        <div class="db-legend"><strong>${c.title}</strong><small><b>+2</b> против ${c.against}</small></div>
        <div class="db-picked">${icon('yes')}</div>
      </button>`).join('')}</div>`+
    action('Confirm',icon('lock')+'Подтвердить выбор',busy);
}
function waiting(actor,text,handoff,busy,offline){
  const status=offline?'Восстанавливаем соединение':actor.bot?'Ход компьютера':'Ждём решения игрока';
  return heading(text)+`<div class="db-locked">
    <div class="db-seal">${icon('lock')}</div>
    <strong>${full(actor)}</strong>
    <span>${handoff?'Стратегия соперника скрыта':status}</span>
  </div>`+(handoff?action('Handoff','Выбрать стратегию'+icon('right'),busy):'');
}

function die(value){
  const positions=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][value];
  return `<span class="db-die" role="img" aria-label="На кубике ${value}">${positions.map(i=>
    `<i style="grid-area:${Math.ceil(i/3)}/${1+(i-1)%3}"></i>`).join('')}</span>`;
}
function score([a,b]){
  return `<div class="db-score" aria-label="Счёт ${a} к ${b}"><div class="db-wreath"></div><strong>${a}</strong>
    <em></em><strong>${b}</strong><div class="db-wreath"></div></div>`;
}

function revealed(d,players,viewer,canAct,busy,notice,trial){
  const ids=players.map(p=>d.choices[p.id]);
  const cards=ids.map(id=>strategies[id]);
  const stronger=ids.findIndex((id,i)=>DEBATE_BEATS[id]===ids[1-i]);
  const tie=d.stage==='tie', result=d.stage==='result', scored=tie||result;
  const note=stronger<0?'Стратегии совпали':`${cards[stronger].title} сильнее ${cards[stronger].against}`;
  const title=!scored?'Стратегии раскрыты':tie?'Ничья. Ещё бросок':
    viewer===d.winner?'Вы выиграли дебаты':players.some(p=>p.id===viewer)?'Вы проиграли дебаты':
    'Победа · '+short(players.find(p=>p.id===d.winner));
  const played=cards.map((c,i)=>{
    const p=players[i],won=p.id===d.winner,bonus=i===stronger;
    const shift=d.transfer?`${won?'+':'−'}${d.transfer}% голосов`:'Без перемен';
    return `<div class="db-played db-panel db-a${c.index}${bonus?' db-edge':''}">
      ${trim}${medal}
      <div class="db-caption"><div class="db-who">${short(p)}</div><h3>${c.title}</h3>
        <div class="db-boost">${bonus?'<b>+2</b> к броску':'Без бонуса'}</div>
      </div>
      ${scored?`<div class="db-sum">${die(d.dice[i])}${bonus?'<b>+ 2</b>':''}<span>=</span><strong>${d.scores[i]}</strong></div>
        <div class="db-shift ${!d.transfer?'':won?'db-up':'db-down'}">${tie?'Ничья':shift}</div>`:''}
    </div>`;
  }).join('');
  const button=result?action('Continue',(trial?'К выбору кандидата':'Продолжить')+icon('right'),busy):
    action('Roll',icon('dice')+(tie?'Бросить снова':'Бросить кубик'),busy);
  return heading(title,note)+`<div class="db-duel">${played}<div class="db-versus">VS</div></div>`+
    (canAct?button:`<div class="db-observe" role="status">${notice}</div>`);
}

export function debateScreen(s,ui={}){
  const d=s.decision,actor=s.players[d.actor??s.current];
  const players=[s.players[s.current],s.players[d.target]],kind=sceneKind(...players);
  const control=canControl(s),offline=!!s.network&&!s.network.connected;
  const scored=d.stage==='tie'||d.stage==='result',step=scored?2:d.stage==='reveal'?1:0;
  const shared=step&&!s.network&&players.every(p=>!p.bot);
  const viewer=shared?null:viewerId(s);
  const handoff=ui.handoff&&control&&!s.network&&!step;
  const notice=offline?'Восстанавливаем соединение':`Ход · ${short(actor)}${actor.bot?' · компьютер':''}`;
  // Only render local choices when this device controls the current pick.
  // Never send the other candidate's strategy to markup before the reveal.
  let content;
  if(step)content=revealed(d,players,viewer,control,ui.busy,notice,ui.trial);
  else if(handoff)content=waiting(actor,'Передайте устройство',true,ui.busy);
  else if(!control)content=waiting(actor,offline?'Связь прервана':d.stage==='target'?'Выбор соперника':'Выбор стратегии',false,ui.busy,offline);
  else if(d.stage==='target')content=opponents(s,ui.busy);
  else content=pick(ui.choice||'defense',ui.busy);

  return `<section class="debate" data-seen="${!!ui.seen}" data-stage="${d.stage}" data-step="${step}" data-scene="${kind}" aria-label="Предвыборные дебаты">
    ${symbols}
    <div class="db-stage" ${ui.help?'inert':''}>
      <header class="db-bar">
        <button type="button" class="db-brand" ${handoff&&!ui.trial?'disabled aria-label="Передайте устройство"':`data-action="debateMenu" aria-label="${ui.trial?'Вернуться к выбору кандидата':'Меню партии'}"`}><b></b><i></i><strong>ПРЕЗИДЕНТ</strong><span>${ui.trial?'Пробные дебаты':'Раунд '+s.round}</span></button>
        <div class="db-phoneTitle">${offline?"НЕТ СВЯЗИ":ui.trial?"ПРОБА":"ДЕБАТЫ"}</div>
        <div class="db-tools"><span class="db-live"><i></i>${offline?'Нет связи':'В эфире'}</span>
          <button type="button" aria-label="Правила дебатов" class="db-help" data-action="debateHelp">?</button></div>
      </header>
      ${scene(kind,players)}
      <div class="db-middle">
        <div class="db-upper"><span class="db-line"></span><b>${scored?'СЧЁТ ДЕБАТОВ':'ПРЕДВЫБОРНЫЕ'}</b><span class="db-line"></span></div>
        <h1>ДЕБАТЫ</h1>
        ${scored?'':`<div class="db-stake">${stake(s,handoff?null:viewer)}</div>`}
      </div>
      <div class="db-sides">${players.map((p,i)=>nameplate(s,p,i,handoff?null:viewer)).join('')}</div>
      <div class="db-body" aria-live="polite">${content}</div>
      ${scored?score(d.scores):''}
    </div>
    ${ui.help?rules():''}
  </section>`;
}
