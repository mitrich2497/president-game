import {PERSONAS,PLAYER_COLORS,voteTarget,money,SWAN,CITY_BY_ID} from './engine.js';
import {FACTIONS,factionOf,factionEmblem} from './factions.js';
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
const SELECTION_THUMBNAILS={
 catherine:CANDIDATE_ART+'catherine-ii-thumb.webp',elizabeth:CANDIDATE_ART+'elizabeth-thumb.webp',
 catherine_i:CANDIDATE_ART+'catherine-i-thumb.webp',anna:CANDIDATE_ART+'anna-thumb.webp'
};
const loreEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function heroChoiceState(roster,seat,{faction=null,preview=null}={}){
 const assigned=roster[seat]?.persona||roster[0]?.persona||'catherine';
 const activeFaction=Object.hasOwn(FACTIONS,faction)?faction:factionOf(PERSONAS[assigned]);
 const ids=Object.keys(PERSONAS).filter(id=>factionOf(PERSONAS[id])===activeFaction);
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
export function heroDossier(id,footer=''){
 const h=PERSONAS[id],story=HERO_STORIES[id];
 const ability=id==='catherine_i'?'«Чёрный лебедь» даёт на выбор сумму штрафа или голоса, которые вы могли потерять.':h.ability;
 return `<div class="selection-dossier" data-dossier-persona="${id}">
  <button class="selection-history" data-action="heroHistory" data-persona="${id}" aria-label="Историческая справка о персонаже ${h.name}">
   <span class="selection-block-heading">${icon('book')}<strong>Историческая справка</strong><b class="brief-label">История</b><span aria-hidden="true">↗</span></span>
   <span class="selection-history-summary">${id==='catherine'?'1764 · Начало коллекции Эрмитажа':id==='catherine_i'?'1726 · Учреждён Верховный тайный совет':story.fact}</span>
  </button>
  <section class="selection-ability" aria-labelledby="selection-ability-title"><span class="selection-eyebrow">Игровая способность</span><h3 id="selection-ability-title">${h.style}</h3><p>${ability}${id==='nicholas'?' Стоимость постройки оплачивается полностью.':''}</p>${heroAbilityExample(id)}</section>
  <button class="selection-meaning" aria-label="Почему такая способность?" data-action="heroMeaning" data-persona="${id}"><span>Почему такая способность?</span><b class="brief-label">Замысел</b><span aria-hidden="true">›</span></button>
  ${footer}
 </div>`;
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
export function heroHistoryDetails(id){if(!PERSONAS[id]||!HERO_STORIES[id])return '';const h=PERSONAS[id],story=HERO_STORIES[id];return `<article class="selection-history-detail"><header>${portrait(id)}<div><span>ИСТОРИЧЕСКАЯ СПРАВКА</span><h2>${h.name}</h2><small>${story.date}</small></div></header><p>${story.fact}</p><p>${story.detail}</p><div class="selection-history-links"><a href="${loreEscape(story.url)}" target="_blank" rel="noopener noreferrer">${story.source} ↗</a><button type="button" class="selection-source" data-action="world" data-persona="${id}">Полное досье кандидата ↗</button></div></article>`;}
export function setupRosterContent(roster,seat){return `<div class="selection-roster-editor"><p>Выберите число игроков и настройте каждого участника.</p><div class="selection-player-count" role="group" aria-label="Количество игроков">${[2,3,4,5,6].map(n=>`<button data-action="playerCount" data-count="${n}" aria-pressed="${roster.length===n}">${n}</button>`).join('')}</div><div class="selection-roster-list">${roster.map((p,i)=>`<article style="--seat-color:${PLAYER_COLORS[i]}" class="${seat===i?'selected':''}"><button data-action="selectSeat" data-seat="${i}" aria-label="Настроить игрока ${i+1}: ${PERSONAS[p.persona].name}"><b>${i+1}</b>${portrait(p.persona)}<span>${PERSONAS[p.persona].name}<small>${p.bot?'Компьютер':'Человек'}</small></span></button><div role="group" aria-label="Кто играет за кандидата ${i+1}"><button data-action="seatRole" data-seat="${i}" data-bot="false" aria-pressed="${!p.bot}" aria-label="Человек, игрок ${i+1}"><span>Человек</span>${icon('people')}</button><button data-action="seatRole" data-seat="${i}" data-bot="true" aria-pressed="${p.bot}" ${i===0?'disabled':''} aria-label="Компьютер, игрок ${i+1}"><span>Компьютер</span><svg viewBox="0 0 24 24" class="ui-icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="3.5" width="19" height="13" rx="1.7"/><path d="M12 17v4M6 21h12"/></svg></button></div></article>`).join('')}</div><small>Первый игрок — человек. Передавайте устройство по очереди. Если герой уже занят, игроки обменяются персонажами.</small></div>`;}
export function characterSelectionScreen(roster,seat,options={}){
 const choice=heroChoiceState(roster,seat,options),h=PERSONAS[choice.persona],story=HERO_STORIES[choice.persona],owner=roster.findIndex(p=>p.persona===choice.persona),target=voteTarget(roster.length);
 const factions=Object.keys(FACTIONS),factionIndex=factions.indexOf(choice.faction);
 const previous=factions[(factionIndex+factions.length-1)%factions.length],next=factions[(factionIndex+1)%factions.length];
 const heroArt=`<img src="${SELECTION_ART[choice.persona]||PORTRAIT_ASSETS[choice.persona]}" alt="${h.name}" fetchpriority="high" draggable="false">`;
 const heroPicture=choice.persona==='catherine_i'?`<picture><source media="(max-width:740px) and (orientation:portrait)" srcset="${CANDIDATE_ART}catherine-i-portrait.webp">${heroArt}</picture>`:heroArt;
 const footer=`<footer class="selection-footer">${choice.pending?`<button class="selection-confirm primary" data-action="chooseHero" data-persona="${choice.persona}">${owner>=0?'Обменять персонажей':'Выбрать персонажа'}</button>`:`<button class="primary" data-action="startGame">Начать кампанию</button>`}<small>${choice.pending&&owner>=0?'Обмен с игроком '+(owner+1):target+'% голосов или 15 млрд ₽ · Старт: 2 млрд ₽'}</small></footer>`;
 return `<main class="character-selection selection-reference salon" data-faction="${choice.faction}" data-preview-persona="${choice.persona}">
  <header class="selection-header">
   <button class="selection-back" data-action="launch" aria-label="Назад">← Назад</button>
   <div class="selection-heading-text"><h1>Новая кампания</h1><p class="selection-subtitle">Выберите героя для игрока ${seat+1}</p></div>
   <nav class="selection-mobile-factions" aria-label="Исторические фракции">
    <button data-action="faction" data-faction="${previous}" aria-label="Предыдущая фракция: ${FACTIONS[previous].name}"><svg viewBox="0 0 16 24" aria-hidden="true"><path d="M13 2 3 12l10 10"/></svg></button>
    <span aria-live="polite">
     <strong>${FACTIONS[choice.faction].name}</strong>
     <span class="faction-position" aria-hidden="true">${factions.map(id=>`<i class="${id===choice.faction?'current':''}"></i>`).join('')}</span>
    </span>
    <button data-action="faction" data-faction="${next}" aria-label="Следующая фракция: ${FACTIONS[next].name}"><svg viewBox="0 0 16 24" aria-hidden="true"><path d="m3 2 10 10L3 22"/></svg></button>
   </nav>
   <button class="selection-players" data-action="setupRoster" aria-label="Участники, игрок ${seat+1} из ${roster.length}" ><em class="seat-index">${seat+1}/${roster.length}</em><span>Игрок ${seat+1} из ${roster.length}</span><b><span>Участники</span> ${icon('people')}</b></button>
  </header>
  <nav class="selection-factions" aria-label="Исторические фракции">${Object.entries(FACTIONS).map(([id,f])=>`<button data-action="faction" data-faction="${id}" aria-pressed="${choice.faction===id}">${factionEmblem(id)}<span>${f.name}</span></button>`).join('')}</nav>
  <div class="selection-content">
   <section class="selection-character" aria-label="Герои выбранной фракции">
    <div class="selection-thumbnails" role="group" aria-label="Персонажи фракции ${FACTIONS[choice.faction].name}">${choice.ids.map(id=>{
     const p=PERSONAS[id],taken=roster.findIndex(r=>r.persona===id);
     return `<button data-action="previewHero" data-persona="${id}" aria-pressed="${choice.persona===id}" aria-label="Посмотреть: ${p.name}${taken>=0&&taken!==seat?', игрок '+(taken+1):''}"><img src="${SELECTION_THUMBNAILS[id]||AVATAR_ASSETS[id]}" alt="" draggable="false"><span>${p.name}</span>${taken>=0&&taken!==seat?`<i title="Игрок ${taken+1}"><span>Игрок </span>${taken+1}</i>`:''}</button>`;
    }).join('')}</div>
    <div class="selection-portrait">${heroPicture}<div class="selection-portrait-caption" aria-live="polite"><span>${FACTIONS[choice.faction].motto}</span><h2>${h.name}</h2><p>${story.date}</p></div></div>
   </section>
   ${heroDossier(choice.persona,footer)}
  </div>
 </main>`;
}
