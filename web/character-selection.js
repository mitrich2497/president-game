import {PERSONAS,PLAYER_COLORS,voteTarget,money,SWAN,CITY_BY_ID} from './engine.js';
import {FACTIONS,factionOf,factionEmblem} from './factions.js';
import {PORTRAIT_ASSETS} from './design-assets.js';
import {HERO_STORIES} from './character-history.js';
import {portrait,icon,primary} from './view.js';
export const SELECTION_ART={catherine:'./assets/reference-v45/catherine-campaign.jpg',lenin:'./assets/selection-v27/lenin.png',nicholas:'./assets/selection-v27/nicholas.png'};
const SELECTION_THUMBNAILS={
 catherine:'./assets/reference-v45/catherine-choice.jpg',elizabeth:'./assets/reference-v45/elizabeth-choice.jpg',
 catherine_i:'./assets/reference-v45/catherine-i-choice.jpg',anna:'./assets/reference-v45/anna-choice.jpg'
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
 const examples={catherine_i:"«Метель»: получить 500 млн ₽ или +2% поддержки — один бонус на выбор. Вложение в «Дебаты» по-прежнему платное.",anna:"Уберите объект из Москвы, затем — из Воронежа. Дважды выбрать один город нельзя.",witte:"Уберите чужой объект из своей Москвы, затем поставьте свой в чужом Ярославле. Оба действия бесплатны.",stolypin:"Один объект в Ярославле и один в Воронеже за одну остановку. Второе действие необязательно.",kirov:"В вашем Санкт-Петербурге соперник не сможет поставить новый объект. В городах других округов правило обычное.",trotsky:"В Ярославле уже есть один ваш объект. Второй передаст вам город вместе со штабом; чужие объекты сохранятся.",elizabeth:'Омск: 1% → 2% поддержки без штаба. Другие округа без изменения.',brezhnev:'Проход «Старта»: 1 млрд ₽ + 500 млн ₽ = 1,5 млрд ₽.',stalin:'Выплата 200 млн ₽ превращается в 400 млн ₽. Ответчик отправляется под следствие.',kolchak:'На кубиках 2 + 3: можно пройти 5 или 10 клеток.',milyukov:'Передайте событие сопернику: решение об оплате примет получатель.',khrushchev:'Два разных ответчика. Издержки — только по первому проигранному делу.',kerensky:'Соперник заменяет карту «Юрист» — можно предъявить ответный иск.'};
 return `<div class="selection-example"><span>В игровом решении</span><p>${examples[id]||PERSONAS[id].ability}</p></div>`;
}
export function heroDossier(id,footer=''){
 const h=PERSONAS[id],story=HERO_STORIES[id];
 return `<div class="selection-dossier" data-dossier-persona="${id}">
  <button class="selection-history" data-action="heroHistory" data-persona="${id}" aria-label="Историческая справка о персонаже ${h.name}">
   <span class="selection-block-heading">${icon('book')}<strong>Историческая справка</strong><span aria-hidden="true">↗</span></span>
   <span class="selection-history-summary">${id==='catherine'?'1764 · Начало коллекции Эрмитажа':story.fact}</span>
  </button>
  <section class="selection-ability" aria-labelledby="selection-ability-title"><span class="selection-eyebrow">Игровая способность</span><h3 id="selection-ability-title">${h.style}</h3><p>${h.ability}${id==='nicholas'?' Стоимость постройки оплачивается полностью.':''}</p>${heroAbilityExample(id)}</section>
  <button class="selection-meaning" data-action="heroMeaning" data-persona="${id}"><span>Почему такая способность</span><span aria-hidden="true">›</span></button>
  ${footer}
 </div>`;
}
export function heroMeaningDetails(id){
 const story=HERO_STORIES[id];
 return `<article class="selection-history-detail"><header>${portrait(id)}<div><span>Авторская интерпретация</span><h2>${PERSONAS[id].name}</h2><small>${PERSONAS[id].style}</small></div></header><p>${story.why}</p></article>`;
}
export function heroHistoryDetails(id){if(!PERSONAS[id]||!HERO_STORIES[id])return '';const h=PERSONAS[id],story=HERO_STORIES[id];return `<article class="selection-history-detail"><header>${portrait(id)}<div><span>ИСТОРИЧЕСКАЯ СПРАВКА</span><h2>${h.name}</h2><small>${story.date}</small></div></header><p>${story.fact}</p><p>${story.detail}</p><div class="selection-history-links"><a href="${loreEscape(story.url)}" target="_blank" rel="noopener noreferrer">${story.source} ↗</a><button type="button" class="selection-source" data-action="world" data-persona="${id}">Полное досье кандидата ↗</button></div></article>`;}
export function setupRosterContent(roster,seat){return `<div class="selection-roster-editor"><p>Выберите участника, затем его фракцию и персонажа.</p><div class="selection-player-count" role="group" aria-label="Количество игроков">${[2,3,4,5,6].map(n=>`<button data-action="playerCount" data-count="${n}" aria-pressed="${roster.length===n}">${n}</button>`).join('')}</div><div class="selection-roster-list">${roster.map((p,i)=>`<article style="--seat-color:${PLAYER_COLORS[i]}" class="${seat===i?'selected':''}"><button data-action="selectSeat" data-seat="${i}" aria-label="Настроить игрока ${i+1}: ${PERSONAS[p.persona].name}"><b>${i+1}</b>${portrait(p.persona)}<span>${PERSONAS[p.persona].name}<small>${p.bot?'Компьютер':'Человек'}</small></span></button><div role="group" aria-label="Кто играет за кандидата ${i+1}"><button data-action="seatRole" data-seat="${i}" data-bot="false" aria-pressed="${!p.bot}">Человек</button><button data-action="seatRole" data-seat="${i}" data-bot="true" aria-pressed="${p.bot}" ${i===0?'disabled':''}>Компьютер</button></div></article>`).join('')}</div><small>Люди передают устройство друг другу. Первый участник — человек. Выбор занятого героя меняет персонажей местами.</small></div>`;}
export function characterSelectionScreen(roster,seat,options={}){
 const choice=heroChoiceState(roster,seat,options),h=PERSONAS[choice.persona],story=HERO_STORIES[choice.persona],owner=roster.findIndex(p=>p.persona===choice.persona),target=voteTarget(roster.length);
 const footer=`<footer class="selection-footer">${choice.pending?`<button class="selection-confirm primary" data-action="chooseHero" data-persona="${choice.persona}">${owner>=0?'Обменять персонажей':'Выбрать персонажа'}</button>`:primary('Начать кампанию','startGame')}<small>${choice.pending&&owner>=0?'Обмен с игроком '+(owner+1):target+'% голосов или 15 млрд ₽ · Старт: 2 млрд ₽'}</small></footer>`;
 return `<main class="character-selection selection-reference" data-faction="${choice.faction}" data-preview-persona="${choice.persona}">
  <header class="selection-header"><button class="selection-back" data-action="launch" aria-label="Назад">← Назад</button><div><small>ПРЕЗИДЕНТ</small><h1>Новая кампания</h1><p class="selection-subtitle">Выберите героя для участника ${seat+1}</p></div><button class="selection-players" data-action="setupRoster"><span>Игрок ${seat+1} из ${roster.length}</span><b>Участники ${icon('people')}</b></button></header>
  <nav class="selection-factions" aria-label="Исторические фракции">${Object.entries(FACTIONS).map(([id,f])=>`<button data-action="faction" data-faction="${id}" aria-pressed="${choice.faction===id}">${factionEmblem(id)}<span>${f.name}</span></button>`).join('')}</nav>
  <div class="selection-content">
   <section class="selection-character" aria-label="Герои выбранной фракции">
    <div class="selection-thumbnails" role="group" aria-label="Персонажи фракции ${FACTIONS[choice.faction].name}">${choice.ids.map(id=>{
     const p=PERSONAS[id],taken=roster.findIndex(r=>r.persona===id);
     return `<button data-action="previewHero" data-persona="${id}" aria-pressed="${choice.persona===id}" aria-label="Посмотреть: ${p.name}"><img src="${SELECTION_THUMBNAILS[id]||PORTRAIT_ASSETS[id]}" alt="" draggable="false"><span>${p.name}</span>${taken>=0&&taken!==seat?`<i>Игрок ${taken+1}</i>`:''}</button>`;
    }).join('')}</div>
    <div class="selection-portrait"><img src="${SELECTION_ART[choice.persona]||PORTRAIT_ASSETS[choice.persona]}" alt="${h.name}" fetchpriority="high" draggable="false"><div class="selection-portrait-caption"><span>${h.era}</span><h2>${h.name}</h2><p>${story.date}</p></div></div>
   </section>
   ${heroDossier(choice.persona,footer)}
  </div>
 </main>`;
}
