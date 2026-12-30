import {compactArt} from './asset-variants.js';
import {sourceLink} from './source-link.js';
import {airportModeButton} from './airport-mode.js';
import {candidateEmblem} from './nomination-flyer.js';
import {CANDIDATE_ORDER,NOMINATION_COPY} from './nomination-copy.js';
import {PERSONAS,PLAYER_COLORS,money,SWAN,CITY_BY_ID,LAWYERS,cityVotes,lapIncome,infrastructureLimit} from './engine.js';
import {FACTIONS,factionOf} from './factions.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {HERO_STORIES} from './character-history.js';
import {portrait} from './view.js';
import {startIcon,startFrame,sprig} from './start-art.js';

const CANDIDATE_ART='./assets/collection-candidates/';
export const SELECTION_ART={
 catherine:'./assets/reference-v45/catherine-campaign.jpg?width=532',
 catherine_i:CANDIDATE_ART+'catherine-i-wide.webp',
 lenin:'./assets/selection-v27/lenin.png',
 nicholas:'./assets/selection-v27/nicholas.png'
};
// Static URLs let build-art convert these JPEGs to WebP. Keep the full
// source dimensions for high-DPI displays, even in the four smaller slots.
const empressThumbs={
 catherine:'./assets/reference-v45/catherine-choice.jpg?width=186',
 elizabeth:'./assets/reference-v45/elizabeth-choice.jpg?width=186',
 catherine_i:'./assets/reference-v45/catherine-i-choice.jpg?width=186',
 anna:'./assets/reference-v45/anna-choice.jpg?width=186'
};
export const firstBallotPortraits=[SELECTION_ART.catherine,...Object.values(empressThumbs)];
const loreEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function heroChoiceState(roster,seat,{faction=null,preview=null}={}){
 const assigned=roster[seat]?.persona||roster[0]?.persona||'catherine';
 const activeFaction=Object.hasOwn(FACTIONS,faction)?faction:factionOf(PERSONAS[assigned]);
 const ids=CANDIDATE_ORDER.filter(id=>factionOf(PERSONAS[id])===activeFaction);
 const persona=ids.includes(preview)?preview:ids.includes(assigned)?assigned:ids.find(id=>!roster.some(p=>p.persona===id))||ids[0];
 return {assigned,faction:activeFaction,ids,persona,pending:persona!==assigned};
}
export function heroAbilityExample(id){
 if(id==='catherine'){
  const c=SWAN.find(c=>c.id==='debates');
  return `<div class="selection-example selection-example-comparison"><span>Пример · Дебаты</span><dl aria-label="Стоимость и изменение поддержки"><div><dt>Обычно</dt><dd>${money(c.cost)} · +${c.votes}%</dd></div><div><dt>Екатерина II</dt><dd>${money(c.cost*2)} · +${c.votes*2}%</dd></div></dl></div>`;
 }
 if(id==='lenin')return '<div class="selection-example"><span>После встречи с президентом</span><div class="selection-turns"><span>Обычно <b>Пропуск хода</b></span><i aria-hidden="true">→</i><span class="empowered">Ленин <b>Без пропуска</b></span></div></div>';
 if(id==='nicholas')return `<div class="selection-example"><span>Пример · Москва</span><div class="selection-cities"><span class="owned"><i aria-hidden="true">⚑</i>Москва</span><span>Воронеж</span><span>Ярославль</span></div><p>Полный округ не нужен <b>${money(CITY_BY_ID[1].regional_office_cost_million_rub)}</b></p></div>`;
 if(id==='catherine_i'){
  const {penalty}=SWAN.find(card=>card.id==='blizzard');
  const debates=SWAN.find(card=>card.id==='debates');
  return `<div class="selection-example sovereign-fortune">
   <span>«Метель» · Один бонус на выбор</span>
   <div class="fortune-rewards">
    <div><img src="${CANDIDATE_ART}reward-budget.webp" alt="" draggable="false"><strong>+${money(penalty.cash)}</strong></div>
    <span class="fortune-or">или</span>
    <div><img src="${CANDIDATE_ART}reward-votes.webp" alt="" draggable="false"><strong title="+${penalty.votes} процентных пункта поддержки">+${penalty.votes}% голосов</strong></div>
   </div>
   <p class="fortune-note">«Дебаты» · +${debates.votes}% за ${money(debates.cost)}.</p>
  </div>`;
 }
 const examples={anna:"Уберите объект из Москвы, затем — из Воронежа. Дважды выбрать один город нельзя.",witte:"Уберите чужой объект из своей Москвы, затем поставьте свой в чужом Ярославле. Оба действия бесплатны.",stolypin:"Один объект в Ярославле и один в Воронеже за одну остановку. Второе действие необязательно.",kirov:"В вашем Санкт-Петербурге соперник не сможет поставить новый объект. В городах других округов правило обычное.",trotsky:"В Ярославле уже есть один ваш объект. Второй передаст вам город вместе со штабом; чужие объекты сохранятся.",elizabeth:'Омск: 1% → 2% поддержки без штаба. Другие округа без изменения.',brezhnev:'Проход «Старта»: 1 млрд ₽ + 500 млн ₽ = 1,5 млрд ₽.',stalin:'Выплата 200 млн ₽ превращается в 400 млн ₽. Ответчик отправляется под следствие.',kolchak:'На кубиках 2 + 3: можно пройти 5 или 10 клеток.',milyukov:'Передайте событие сопернику: решение об оплате примет получатель.',khrushchev:'Два разных ответчика. Издержки только по одному делу.',kerensky:'Соперник заменяет карту «Юрист» — можно предъявить ответный иск.'};
 return `<div class="selection-example"><span>В игровом решении</span><p>${examples[id]||PERSONAS[id].ability}</p></div>`;
}
const historyArt=id=>compactArt(`./assets/history/${id}.webp`);
const seal=id=>`<span class="seal">${candidateEmblem(id)}</span>`;

export function heroMeaningDetails(id){
 const story=HERO_STORIES[id],hero=PERSONAS[id],copy=NOMINATION_COPY[id];
 if(!story||!hero||!copy)return '';
 return `${startFrame}<article data-explanation-persona="${id}">
  <div class="art" style="--art:url('${historyArt(id)}')"><h2>${hero.name}</h2></div>
  <div class="story">
   <h3>${seal(id)}${hero.style}</h3>
   <p>${copy.rule}</p>
   <div><small title="${loreEscape(story.source)}">${sourceLink(loreEscape(story.url),'Из истории')}</small><p>${loreEscape(story.fact)}</p></div>
  </div>
 </article>`;
}
export function heroHistoryDetails(id,online=false){if(!PERSONAS[id]||!HERO_STORIES[id])return '';const h=PERSONAS[id],story=HERO_STORIES[id];return `<article class="selection-history-detail"><header>${portrait(id)}<div><span>ИСТОРИЧЕСКАЯ СПРАВКА</span><h2>${h.name}</h2><small>${story.date}</small></div></header><p>${story.fact}</p><p>${story.detail}</p><div class="selection-history-links">${sourceLink(loreEscape(story.url),loreEscape(story.source))}${online?'':`<button type="button" class="selection-source" data-action="world" data-persona="${id}">Полное досье кандидата ↗</button>`}</div></article>`;}
export function setupRosterContent(roster,seat){
 return `${startFrame}
  <div class="count" role="group" aria-label="Количество игроков">
   <b>Игроков</b>
   ${[2,3,4,5,6].map(n=>`<button data-action="playerCount" data-count="${n}" aria-pressed="${roster.length===n}">${n}</button>`).join('')}
  </div>
  <div class="entries">${roster.map((p,i)=>{
   const name=PERSONAS[p.persona].name;
   return `<article style="--clr:${PLAYER_COLORS[i]}" aria-current="${seat===i}">
    <button class="seat" data-action="selectSeat" data-seat="${i}" aria-label="Настроить игрока ${i+1}: ${name}">
     <span class="rnum">0${i+1}</span><img class="thumb" src="${AVATAR_ASSETS[p.persona]}" alt="">
     <span class="identity"><b>${name}</b><small>${p.bot?'Компьютер':i?'Игрок '+(i+1):'Вы · Игрок 1'}</small></span>
    </button>
    <div class="switch" role="group" aria-label="Кто играет за кандидата ${i+1}">
     <button data-action="seatRole" data-seat="${i}" data-bot="false" aria-pressed="${!p.bot}" aria-label="Человек, игрок ${i+1}">${startIcon('person')}<span>Игрок</span></button>
     <button data-action="seatRole" data-seat="${i}" data-bot="true" aria-pressed="${p.bot}" ${i===0?'disabled':''} aria-label="Компьютер, игрок ${i+1}">${startIcon('cpu')}<span>Компьютер</span></button>
    </div>
   </article>`;
  }).join('')}</div>
  <footer>${startIcon('group')}<span>${roster.filter(p=>!p.bot).length>1?'Передавайте устройство по очереди.':'Нажмите на портрет, чтобы выбрать героя.'} <br>Занятые герои меняются местами.</span></footer>`;
}

// The full illustrated diagrams are on the reverse. Keep the two sides of an
// example as text in the ballot so even a short landscape phone can read them.
function example(id){
 const game=persona=>({players:[{persona}],current:0});
 const value=(headline,caption)=>`<div><b>${headline}</b><em>${caption}</em></div>`;
 const compare=(left,right,join=startIcon('arrow'))=>`<div class="compare">${left}${join}${right}</div>`;
 const debate=()=>{
  const card=SWAN.find(c=>c.id==='debates');
  const v=n=>value(money(card.cost*n),`+${card.votes*n}% голосов`);
  return compare(v(1),v(2));
 };
 const siberia=()=>{
  const votes=(level,hero)=>cityVotes(game(hero),19,0,level)+'%';
  const row=(level,caption)=>value(votes(level,null)+' → '+votes(level,id),caption);
  return compare(row('base','Без штаба'),row('headquarters','Со штабом'),'');
 };
 const snow=()=>{
  const {cash,votes}=SWAN.find(c=>c.id==='blizzard').penalty;
  return compare(value('+'+money(cash),'В бюджет'),value('+'+votes+'%','Голосов'),'или');
 };
 const cityPair=n=>compare(value(n,'1-й город'),value(n,'2-й город'),'и');
 const payout=()=>{
  const amount=LAWYERS.find(c=>c.id==='clean').amount;
  return compare(value(money(amount),'Обычно'),value(money(amount*2),'Со Сталиным'));
 };
 const examples={
  catherine:debate,elizabeth:siberia,catherine_i:snow,anna:()=>cityPair('−1'),
  nicholas:()=>compare(value('Москва','Один город'),value('Отделение',money(CITY_BY_ID[1].regional_office_cost_million_rub))),
  milyukov:()=>compare(value('Карта','У вас'),value('Выбор','У соперника')),
  witte:()=>compare(value('−1','У себя'),value('+1','У соперника')),
  stolypin:()=>cityPair('+1'),
  lenin:()=>compare(value('Без паузы','Президент'),value('0 ₽','За выход'),''),
  kolchak:()=>compare(value('5 шагов','2 + 3'),value('10 шагов','Вдвое'),'или'),
  kerensky:()=>compare(value('Замена','У соперника'),value('Ваш иск','В ответ')),
  trotsky:()=>compare(value(infrastructureLimit(game(null)),'Обычно'),value(infrastructureLimit(game(id)),'С Троцким')),
  brezhnev:()=>compare(value(money(lapIncome(game(null))),'Обычно'),value(money(lapIncome(game(id))),'С Брежневым')),
  stalin:payout,
  khrushchev:()=>compare(value('2 иска','За ход'),value('2 игрока','Ответчики'),''),
  kirov:()=>compare(value('Омск','Без защиты'),value('Петербург','Защищён'),'')
 };
 const trigger=id==='catherine'?'Пример · Карта «Дебаты»':NOMINATION_COPY[id].trigger;
 return `<div class="example"><small>${trigger}</small>${examples[id]()}</div>`;
}

const point=`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 4-8 8 8 8"/></svg>`;
const turn=id=>`<svg class="i i-crown" viewBox="0 0 60 64" aria-hidden="true" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">${FACTIONS[id].symbol}</svg>`;
export function characterSelectionScreen(roster,seat,options={}){
 const choice=heroChoiceState(roster,seat,options),h=PERSONAS[choice.persona],owner=roster.findIndex(p=>p.persona===choice.persona);
 const factions=Object.keys(FACTIONS),ids=choice.ids;
 const hi=CANDIDATE_ORDER.indexOf(choice.persona),count=CANDIDATE_ORDER.length;
 const heroAt=i=>CANDIDATE_ORDER[(hi+i+count)%count];
 const stepButton=(delta,side,label)=>{
  const id=heroAt(delta);
  return `<button class="nom-${side}" data-action="stepHero" data-persona="${id}" data-faction="${factionOf(PERSONAS[id])}" aria-label="${label} · ${PERSONAS[id].name}">${point}</button>`;
 };
 const counter=`<span class="nom-count" aria-label="Кандидат ${hi+1} из ${count}"><b>${String(hi+1).padStart(2,'0')}</b> / ${count}</span>`;
 const {online=false,sheet=false,connected=true}=options;
 const print=NOMINATION_COPY[choice.persona];
 const occupied=online && owner>=0 && owner!==seat;
 const action=online?(choice.pending?'electRoomHero':'roomBallotBack'):'startGame';
 const label=online
  ?(!choice.pending?'В комнату':occupied?'Уже выбран':!connected?'Нет связи':'Утвердить выбор')
  :choice.pending&&owner>=0?'Обменять и начать':'Начать кампанию';
 const era=FACTIONS[choice.faction].name;
 const art=choice.persona==='catherine'?SELECTION_ART.catherine:historyArt(choice.persona);
 const fullArt=choice.persona==='catherine'?art:`./assets/history/${choice.persona}.webp`;
 const history=`<button class="nom-sheet-history" data-action="heroHistory" data-persona="${choice.persona}" aria-label="История кандидата · ${h.name}">${startIcon('book')}История<span> кандидата</span></button>`;
 return `<main class="nomination${sheet?' sheet':''}" data-seat="${seat}" data-preview-persona="${choice.persona}" data-faction="${choice.faction}">
  <header class="btop">
   <div>
    <button class="menu" data-action="${online?'roomBallotBack':'launch'}" aria-label="Назад">${startIcon('back')}<span>Назад</span></button>
    <label class="era">${turn(choice.faction)}<span>${era}</span>${startIcon('down')}
     <select aria-label="Историческая эпоха">${factions.map(id=>`<option value="${id}" ${id===choice.faction?'selected':''}>${FACTIONS[id].name}</option>`).join('')}</select>
    </label>
    ${online?'':airportModeButton(options.airportMode)}
   </div>
   <h1 class="nom-title">${sprig}Выдвижение${sprig}</h1>
   <div>
    <button class="players" data-action="${online?'roomBallotBack':'setupRoster'}" aria-label="${online?'В комнату':'Участники'} · Игрок ${seat+1} из ${roster.length}">
     ${startIcon('group')}<span>Игрок ${seat+1} из ${roster.length}</span><span class="nom-seat-short" aria-hidden="true">${seat+1}/${roster.length}</span>${startIcon('down')}
    </button>
   </div>
  </header>
  <nav class="nom-tabs" aria-label="Исторические эпохи">${factions.map(id=>`<button data-action="faction" data-faction="${id}" aria-pressed="${choice.faction===id}">${turn(id)}${FACTIONS[id].name}</button>`).join('')}</nav>
  <div class="ballot">
   <section class="list nom-paper" aria-label="Бюллетень">
    <div><h2>Бюллетень</h2><small>${counter}</small></div>
    <div class="nom-roll">${ids.map(id=>{
     const p=PERSONAS[id],taken=roster.findIndex(r=>r.persona===id),{summary,metric,transfer}=NOMINATION_COPY[id];
     const avatar=empressThumbs[id]||AVATAR_ASSETS[id];
     const reserved=taken>=0&&taken!==seat;
     return `<button data-action="previewHero" data-persona="${id}" aria-pressed="${choice.persona===id}" aria-label="Листовка · ${p.name} · ${p.style} · ${summary} ${metric}${reserved?', игрок '+(taken+1):''}">
       <img class="thumb" src="${avatar}" alt="" draggable="false">
       <div><b>${p.name}</b><span><small>${summary}</small><em>${transfer?'→ ':''}<strong>${metric}</strong></em></span></div>
       ${seal(id)}${reserved?`<i class="taken" title="Игрок ${taken+1}">${startIcon('person')}${taken+1}</i>`:''}
       <span class="nom-box">${choice.persona===id?startIcon('check'):''}</span>
      </button>`;
    }).join('')}</div>
    ${history}
   </section>
   <div class="nom-sheet" aria-live="polite">
    <article class="poster" style="--art:url('${art}');--print-art:url('${fullArt}');--tone:${print.bg};--shade:${print.paper}">
     ${startFrame}
     <details class="nom-art">
      <summary aria-label="Листовка · ${h.name}" title="Показать листовку"><small>${choice.faction==='empresses'?'Императрица':era}</small><h2>${h.name}</h2></summary>
      <candidate-flyer hero="${choice.persona}"></candidate-flyer>
     </details>
     <div class="ability">
      <div class="title">${seal(choice.persona)}<div><small>Способность</small><h3>${h.style}</h3></div></div>
      <p>${print.rule}</p>
      ${example(choice.persona)}
      <button class="info" aria-label="${h.name} · Подробнее о способности · ${h.style}" aria-description="${print.trigger}. ${print.summary} ${print.metric}. ${print.rule} ${print.why}" data-action="heroMeaning" data-persona="${choice.persona}">${startIcon('info')}О способности${startIcon('next')}</button>
     </div>
    </article>
   </div>
  </div>
  <footer class="select">
   <div>${stepButton(-1,'prev','Предыдущий кандидат')}${counter}${stepButton(1,'next','Следующий кандидат')}</div>
   ${history}
   <button class="nom-final" data-action="${action}" data-persona="${choice.persona}" ${occupied||online&&choice.pending&&!connected?'disabled':''}>${startIcon('check')}${label}</button>
  </footer>
 </main>`;
}
