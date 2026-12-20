import {airportModeButton} from './airport-mode.js';
import {candidateEmblem} from './nomination-flyer.js';
import {CANDIDATE_ORDER,NOMINATION_COPY} from './nomination-copy.js';
import {PERSONAS,PLAYER_COLORS,money,SWAN,CITY_BY_ID} from './engine.js';
import {FACTIONS,factionOf} from './factions.js';
import {PORTRAIT_ASSETS,AVATAR_ASSETS} from './design-assets.js';
import {HERO_STORIES} from './character-history.js';
import {portrait,icon} from './view.js';
import {referenceCorners} from './reference-art.js';

const CANDIDATE_ART='./assets/collection-candidates/';
export const SELECTION_ART={
 catherine:'./assets/reference-v45/catherine-campaign.jpg',
 catherine_i:CANDIDATE_ART+'catherine-i-wide.webp',
 lenin:'./assets/selection-v27/lenin.png',
 nicholas:'./assets/selection-v27/nicholas.png'
};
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
 const examples={anna:"Уберите объект из Москвы, затем — из Воронежа. Дважды выбрать один город нельзя.",witte:"Уберите чужой объект из своей Москвы, затем поставьте свой в чужом Ярославле. Оба действия бесплатны.",stolypin:"Один объект в Ярославле и один в Воронеже за одну остановку. Второе действие необязательно.",kirov:"В вашем Санкт-Петербурге соперник не сможет поставить новый объект. В городах других округов правило обычное.",trotsky:"В Ярославле уже есть один ваш объект. Второй передаст вам город вместе со штабом; чужие объекты сохранятся.",elizabeth:'Омск: 1% → 2% поддержки без штаба. Другие округа без изменения.',brezhnev:'Проход «Старта»: 1 млрд ₽ + 500 млн ₽ = 1,5 млрд ₽.',stalin:'Выплата 200 млн ₽ превращается в 400 млн ₽. Ответчик отправляется под следствие.',kolchak:'На кубиках 2 + 3: можно пройти 5 или 10 клеток.',milyukov:'Передайте событие сопернику: решение об оплате примет получатель.',khrushchev:'Два разных ответчика. Издержки — только по первому проигранному делу.',kerensky:'Соперник заменяет карту «Юрист» — можно предъявить ответный иск.'};
 return `<div class="selection-example"><span>В игровом решении</span><p>${examples[id]||PERSONAS[id].ability}</p></div>`;
}
export function heroMeaningDetails(id){
 const story=HERO_STORIES[id],hero=PERSONAS[id];
 if(!story||!hero)return '';
 const isCatherine=id==='catherine_i';
 const art=isCatherine?`<picture class="explanation-painting">
  <source media="(max-width:700px) and (orientation:portrait)" srcset="${CANDIDATE_ART}catherine-i-why-mobile.webp">
  <img src="${CANDIDATE_ART}catherine-i-why.webp" alt="" draggable="false">
 </picture>`:`<div class="explanation-painting"><img src="${SELECTION_ART[id]||PORTRAIT_ASSETS[id]}" alt="" draggable="false"></div>`;
 const fact=isCatherine?'В 1726 году Екатерина I учредила Верховный тайный совет.':story.fact;
 const interpretation=isCatherine?'При дворе вчерашняя неудача могла стать преимуществом. В игре Екатерина обращает штраф в награду.':story.why;
 return `<article class="hero-explanation" data-explanation-persona="${id}">
  ${art}${referenceCorners()}
  <div class="explanation-copy">
   <header><h2>Почему такая способность?</h2><p>${loreEscape(hero.name)} · ${loreEscape(hero.style)}</p></header>
   <section class="explanation-history">
    <h3>${icon('book')} Из истории</h3>
    <p>${loreEscape(fact)}</p>
    <a href="${loreEscape(story.url)}" target="_blank" rel="noopener noreferrer">${loreEscape(story.source)} ↗</a>
   </section>
   <section class="explanation-intent"><h3><span aria-hidden="true">✦</span> Замысел авторов</h3><p>${loreEscape(interpretation)}</p></section>
   <button class="primary explanation-confirm" data-action="close">Понятно</button>
  </div>
 </article>`;
}
export function heroHistoryDetails(id,online=false){if(!PERSONAS[id]||!HERO_STORIES[id])return '';const h=PERSONAS[id],story=HERO_STORIES[id];return `<article class="selection-history-detail"><header>${portrait(id)}<div><span>ИСТОРИЧЕСКАЯ СПРАВКА</span><h2>${h.name}</h2><small>${story.date}</small></div></header><p>${story.fact}</p><p>${story.detail}</p><div class="selection-history-links"><a href="${loreEscape(story.url)}" target="_blank" rel="noopener noreferrer">${story.source} ↗</a>${online?'':`<button type="button" class="selection-source" data-action="world" data-persona="${id}">Полное досье кандидата ↗</button>`}</div></article>`;}
export function setupRosterContent(roster,seat){return `<div class="selection-roster-editor"><p>Выберите число игроков и настройте каждого участника.</p><div class="selection-player-count" role="group" aria-label="Количество игроков">${[2,3,4,5,6].map(n=>`<button data-action="playerCount" data-count="${n}" aria-pressed="${roster.length===n}">${n}</button>`).join('')}</div><div class="selection-roster-list">${roster.map((p,i)=>`<article style="--seat-color:${PLAYER_COLORS[i]}" class="${seat===i?'selected':''}"><button data-action="selectSeat" data-seat="${i}" aria-label="Настроить игрока ${i+1}: ${PERSONAS[p.persona].name}"><b>${i+1}</b>${portrait(p.persona)}<span>${PERSONAS[p.persona].name}<small>${p.bot?'Компьютер':'Человек'}</small></span></button><div role="group" aria-label="Кто играет за кандидата ${i+1}"><button data-action="seatRole" data-seat="${i}" data-bot="false" aria-pressed="${!p.bot}" aria-label="Человек, игрок ${i+1}"><span>Человек</span>${icon('people')}</button><button data-action="seatRole" data-seat="${i}" data-bot="true" aria-pressed="${p.bot}" ${i===0?'disabled':''} aria-label="Компьютер, игрок ${i+1}"><span>Компьютер</span><svg viewBox="0 0 24 24" class="ui-icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="3.5" width="19" height="13" rx="1.7"/><path d="M12 17v4M6 21h12"/></svg></button></div></article>`).join('')}</div><small>Первый игрок — человек. Передавайте устройство по очереди. Если герой уже занят, игроки обменяются персонажами.</small></div>`;}

const point=`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 4-8 8 8 8"/></svg>`;
const feather=`<svg viewBox="0 0 110 37" aria-hidden="true" fill="currentColor"><path d="M0 18C31 18 73 14 92 25L105 35C95 24 84 19 75 18L0 17ZM91 23C83 9 77 9 73 2Q85 6 91 23ZM80 19C69 16 63 8 61 4Q73 8 80 19ZM70 17Q58 16 47 7Q63 10 70 17ZM95 25Q93 13 85 6Q96 9 95 25ZM91 25Q74 26 65 21Q79 19 91 25ZM98 30Q83 32 77 26Q90 26 98 30Z"/></svg>`;
const tick=`<svg aria-hidden="true" viewBox="0 0 60 60" fill="currentColor"><path d="M3 31Q4 29 11 27Q17 32 20 40Q30 24 58 2L60 4Q40 25 24 54L18 56Z"/></svg>`;
const approve=`<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M30 15v16H4V6h20" stroke-width="2"/><path d="m10 17 7 7L33 4" stroke-width="3"/></svg>`;
const turn=id=>`<svg viewBox="0 0 60 64" aria-hidden="true" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">${FACTIONS[id].symbol}</svg>`;
export function characterSelectionScreen(roster,seat,options={}){
 const choice=heroChoiceState(roster,seat,options),h=PERSONAS[choice.persona],owner=roster.findIndex(p=>p.persona===choice.persona);
 const factions=Object.keys(FACTIONS),fi=factions.indexOf(choice.faction),ids=choice.ids;
 const hi=CANDIDATE_ORDER.indexOf(choice.persona),count=CANDIDATE_ORDER.length;
 const factionAt=i=>factions[(fi+i+factions.length)%factions.length],heroAt=i=>CANDIDATE_ORDER[(hi+i+count)%count];
 const stepButton=(delta,side,label)=>{
  const id=heroAt(delta);
  return `<button class="nom-${side}" data-action="stepHero" data-persona="${id}" data-faction="${factionOf(PERSONAS[id])}" aria-label="${label} · ${PERSONAS[id].name}">${point}</button>`;
 };
 const counter=`<span class="nom-count" aria-label="Кандидат ${hi+1} из ${count}"><b>${String(hi+1).padStart(2,'0')}</b> / ${count}</span>`;
 const {online=false,sheet=false,connected=true}=options;
 const print=NOMINATION_COPY[choice.persona];
 const occupied=online && owner>=0 && owner!==seat;
 const action=online?(choice.pending?'electRoomHero':'roomBallotBack'):choice.pending?'chooseHero':'startGame';
 const label=online?(!choice.pending?'В комнату':occupied?'Уже выбран':!connected?'Нет связи':'Утвердить выбор'):choice.pending?(owner>=0?'Обменять персонажей':'Утвердить выбор'):'Начать кампанию';
 return `<main class="nomination${sheet?' sheet':''}" data-seat="${seat}" data-preview-persona="${choice.persona}" data-faction="${choice.faction}">
 <div class="nom-top">
   <div class="nom-topline">
    <button class="nom-exit" data-action="${online?'roomBallotBack':'launch'}">${point}Назад</button>
    ${online?'':airportModeButton(options.airportMode)}
    <button class="nom-list" data-back-sheet data-action="backSheet">${point}Бюллетень</button>
    ${counter}
    <button class="nom-sheet-history" data-action="heroHistory" data-persona="${choice.persona}" aria-label="История кандидата · ${h.name}">${icon('book')} История</button>
    <div class="nom-title"><div>${feather}<h1>Выдвижение</h1>${feather}</div><span>Кого вы поведёте к победе?</span></div>
    <button class="nom-players" data-action="${online?'roomBallotBack':'setupRoster'}" aria-label="${online?'В комнату':'Участники'} · Игрок ${seat+1} из ${roster.length}">${icon('people')}<span>Игрок ${seat+1} из ${roster.length}</span></button>
   </div>
   <nav class="nom-tabs" aria-label="Исторические эпохи">${factions.map(id=>`<button data-action="faction" data-faction="${id}" aria-pressed="${choice.faction===id}">${turn(id)}${FACTIONS[id].name}</button>`).join('')}</nav>
   <nav class="nom-factions" aria-label="Исторические эпохи">
    <button data-action="faction" data-faction="${factionAt(-1)}" aria-label="${FACTIONS[factionAt(-1)].name}">${point}</button>
    <strong>${turn(choice.faction)}${FACTIONS[choice.faction].name}</strong>
    <button class="nom-next-faction" data-action="faction" data-faction="${factionAt(1)}" aria-label="${FACTIONS[factionAt(1)].name}">${point}</button>
   </nav>
 </div>
 <div class="nom-stage">
  <section class="nom-paper" aria-label="Бюллетень">
   <div class="nom-print">
    <h2>Избирательный<br>бюллетень</h2>
    <div class="nom-rule"><i></i>${counter}<i></i></div>
    <div class="nom-roll">${ids.map(id=>{
     const p=PERSONAS[id],taken=roster.findIndex(r=>r.persona===id),{summary,metric,transfer}=NOMINATION_COPY[id];
     const reservation=taken>=0&&taken!==seat?'Игрок '+(taken+1):'';
     return `<button data-action="previewHero" data-persona="${id}" aria-pressed="${choice.persona===id}" aria-label="Листовка · ${p.name} · ${p.style} · ${summary} ${metric}${reservation?', '+reservation:''}">
       <span class="nom-avatar"><img src="${AVATAR_ASSETS[id]}" alt="" draggable="false"></span>
       <span class="nom-name"><b>${p.name}</b><span class="nom-effect"><small>${summary}</small><i aria-hidden="true" class="${transfer?'transfer':''}"></i><strong>${metric}</strong></span></span>
       <span class="nom-emblem">${candidateEmblem(id)}</span>
       <i class="nom-box">${choice.persona===id?tick:''}${reservation?`<small>${reservation}</small>`:''}</i>
      </button>`;
    }).join('')}</div>
    <button class="nom-history" data-action="heroHistory" data-persona="${choice.persona}">${icon('book')} История кандидата ${point}</button>
   </div>
  </section>
  <div class="nom-sheet" aria-live="polite">
   <button class="nom-front" aria-label="${h.name} · Подробнее о способности · ${h.style}" aria-description="${print.trigger}. ${print.summary} ${print.metric}. ${print.rule} ${print.why}" data-action="heroMeaning" data-persona="${choice.persona}"><candidate-flyer hero="${choice.persona}"></candidate-flyer></button>
  </div>
  <div class="nom-confirm">
    ${stepButton(-1,'prev','Предыдущий кандидат')}
    <button class="nom-final" data-action="${action}" data-persona="${choice.persona}" ${occupied||online&&choice.pending&&!connected?'disabled':''}><i></i>${approve}${label}<i></i></button>
    ${stepButton(1,'next','Следующий кандидат')}
    <button class="nom-read" data-open-sheet data-action="openSheet"><i></i>${icon('book')}Открыть листовку<i></i></button>
  </div>
 </div>
 </main>`;
}
