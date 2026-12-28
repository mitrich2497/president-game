import {reviewButton} from './card-review.js';
import {compactArt} from './asset-variants.js';
import {AIRPORTS, CITY_BY_ID, TILE_BY_ID, canControl, cardChoice, lapIncome, money, planMove, tileName} from './engine.js';
import {deckEscape as esc, deckFolio, cardArt} from './deck-folio.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {routeBudget} from './city-budget.js';
import {arrivalHint} from './route-tickets.js';
import {referenceCorners} from './reference-art.js';

const pageSize = 6;
const board = Array.from({length:48}, (_,n)=>n);
const number = n=>String(n).padStart(2,'0');
const label = n=>CITY_BY_ID[n]?.city||tileName(n)[0]+tileName(n).slice(1).toLowerCase();
const normalized = str=>str.toLowerCase().replaceAll('ё','е').replace(/[\s№-]/g,'');

export function freedomDestinations(query=''){
 const term=normalized(query);
 if(!term)return board;
 return board.filter(n=>/^\d+$/.test(term)?n===Number(term):normalized(label(n)).includes(term));
}

// Each preview uses the same legal options and lap payment as the action in the engine.
export function freedomRoutes(s,to){
 const actor=s.decision.actor, from=s.players[actor].position;
 if(to===from||!board.includes(to))return [];
 const forward=planMove(from,(to-from+48)%48);
 return cardChoice(s).filter(option=>!option.disabled&&option.value.startsWith(to+':')).map(({value})=>{
  const direction=value.split(':')[1], ahead=direction==='forward';
  return {value,direction,steps:ahead?forward.path.length:48-forward.path.length,
   income:ahead?forward.startPasses*lapIncome(s,actor):0};
 });
}

function thumbnail(n){
 if(!n)return '<img src="./assets/collection-decks/travel-start.webp" alt="" draggable="false">';
 const key=AIRPORTS.includes(n)?'golden-hour':TILE_BY_ID[n].kind==='city'?'city-'+n:'tile-'+TILE_BY_ID[n].kind;
 const src='./assets/board-tiles/'+key+'.webp';
 return '<img src="'+compactArt(src)+'" alt="" draggable="false">';
}
function destinations(s,items,page){
 const from=s.players[s.decision.actor].position;
 if(!items.length)return '<p class="fr-empty" role="status">Такой клетки нет. Введите название или номер от 00 до 47.</p>';
 return items.slice(page*pageSize,(page+1)*pageSize).map(n=>`
  <button class="fr-tile" data-fr-cell="${n}" aria-pressed="false" ${n===from?'disabled':''}>
   ${thumbnail(n)}<span>${number(n)}${n===from?' · Вы здесь':''}</span><strong>${esc(label(n))}</strong>
  </button>`).join('');
}
function steps(n){
 const word=n%10===1&&n!==11?'шаг':n%10>=2&&n%10<=4&&(n<12||n>14)?'шага':'шагов';
 return n+' '+word;
}
function directions(s,to,direction){
 const routes=freedomRoutes(s,to);
 const selected=routes.find(item=>item.direction===direction);
 const buttons=['backward','forward'].map(key=>{
  const route=routes.find(item=>item.direction===key);
  return `<button data-fr-way="${key}" aria-pressed="${!!route&&selected===route}" ${route?'':'disabled'}>
   <strong>${key==='backward'?'← Назад':'Вперёд →'}</strong>
   <span>${route?steps(route.steps):'—'}${route?.income?'<b>Старт +'+money(route.income)+'</b>':''}</span>
  </button>`;
 }).join('');
 const caption=routes.length?'№ '+number(to)+' · '+esc(label(to)):'Выберите клетку';
 const forecast=routes.length?routeBudget(s,to,selected?.income,s.decision.actor):null;
 const hasCost=forecast?.kind==='open'||forecast?.kind==='fee';
 const price=hasCost?' · '+(forecast.kind==='open'?'Цена ':'Плата ')+money(forecast.cost):'';
 const detail=hasCost?(selected?forecast.label:'Выберите направление'):
  routes.length?arrivalHint(s,to,selected?.income):'Затем укажите направление';
 return `<div class="fr-caption" role="status">${caption}
   <small>Бюджет ${money(s.players[s.decision.actor].cash)}${price}</small>
   <small class="fr-result${selected&&forecast?.short?' is-short':''}">${esc(detail)}</small>
  </div>
  <div class="fr-directions">${buttons}</div>
  <button class="fr-go" ${selected&&canControl(s)?'data-action="cardChoice" data-value="'+selected.value+'"':'disabled'}>
   ${!canControl(s)?'Ход соперника':'Подтвердить маршрут'}
  </button>`;
}

export function freedomContent(s){
 const {card,actor}=s.decision,player=s.players[actor];
 return `<article class="fr-picker" data-card="freedom" data-page="0">${referenceCorners()}
  <header class="fr-head">
   <div class="fr-owner"><img src="${AVATAR_ASSETS[player.persona]}" alt=""><span><b>${esc(player.name)}</b><small aria-label="Вы на клетке ${number(player.position)}"><span>Клетка </span>№ ${number(player.position)}</small></span></div>
   <div class="fr-title">${reviewButton(s,'inline')}<small>Командировка · ${deckFolio('travel',card)}</small><h2>${esc(card.name)}</h2></div>
   <div class="edition-head-actions"><button data-action="close" aria-label="Закрыть">×</button></div>
  </header>
  <div class="fr-hero">${cardArt('travel',card)}</div>
  <div class="fr-browser">
   <div class="fr-tools">
    <label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
     <input type="search" enterkeyhint="search" autocomplete="off" placeholder="Название или №" aria-label="Номер или название клетки">
    </label>
    <button data-fr-page="-1" aria-label="Предыдущие клетки">‹</button>
    <span class="fr-page" aria-live="polite">1 / ${board.length/pageSize}</span>
    <button data-fr-page="1" aria-label="Следующие клетки">›</button>
   </div>
   <div class="fr-grid">${destinations(s,board,0)}</div>
  </div>
  <div class="fr-route">${directions(s)}</div>
 </article>`;
}

// Search, pagination and direction belong to this particular open dialog.
// Only the confirmed button emits the ordinary cardChoice action.
export function installFreedom(dialog,getState){
 function update(event){
  const picker=event.target.closest('.fr-picker');
  if(!picker)return;
  const input=picker.querySelector('input'),button=event.target.closest('button');
  const s=getState();
  if(s?.decision?.purpose!=='freedom')return;
  const grid=picker.querySelector('.fr-grid'),route=picker.querySelector('.fr-route');
  const {frPage,frWay,frCell}=button?.dataset||{};
  if(event.type==='input'||frPage){
   const items=freedomDestinations(input.value);
   const count=Math.ceil(items.length/pageSize);
   const page=frPage&&count?(Number(picker.dataset.page)+Number(frPage)+count)%count:0;
   picker.dataset.page=page;
   picker.querySelector('.fr-page').textContent=count?(page+1)+' / '+count:'0 / 0';
   for(const b of picker.querySelectorAll('[data-fr-page]'))b.disabled=count<2;
   grid.innerHTML=destinations(s,items,page);
   route.innerHTML=directions(s);
  }else if(frCell){
   for(const b of grid.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
   route.innerHTML=directions(s,Number(frCell));
  }else if(frWay){
   const to=grid.querySelector('[aria-pressed="true"]');
   if(!to)return;
   route.innerHTML=directions(s,Number(to.dataset.frCell),frWay);
   if(!event.detail)route.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
 }
 dialog.addEventListener('input',update);
 dialog.addEventListener('click',update);
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.isComposing||!event.target.matches('.fr-tools input'))return;
  const first=event.target.closest('.fr-browser').querySelector('.fr-tile:enabled');
  if(first){
   event.preventDefault();
   first.focus({preventScroll:true});
  }
 });
}
