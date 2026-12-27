import {compactArt} from './asset-variants.js';
import {canControl, money} from './engine.js';
import {deckEscape} from './deck-folio.js';
import {referenceCorners} from './reference-art.js';

const COURT_CELL=12;
const RELEASE_COST=250;
const WAIT_TURNS=3;
const paths={
 info:'M12 2a10 10 0 1 1-.001 0M12 16V11M11 11H12M11 16H13M12 7V7.5',
 wallet:'M3 7H21V21H3ZM3 7V5L16 2V7M21 11H15Q12 11 12 14T15 17H21M16 14H16.1',
 dice:'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM7.5 7.5H7.55M16.5 16.5H16.55M12 12H12.05M7.5 16.5H7.55M16.5 7.5H16.55',
 hourglass:'M5 2H19M5 22H19M7 2V6Q7 9 12 12Q17 15 17 18V22M17 2V6Q17 9 12 12Q7 15 7 18V22M9 19L12 17L15 19Z',
 scales:'M12 3V20M6 21H18M5 6H19M2 14L5 6L8 14Q5 18 2 14H8M16 14L19 6L22 14Q19 18 16 14H22',
 right:'M8 5L15 12L8 19'
};

function glyph(name){
 return `<svg class="court-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

function option(action,icon,title,detail,disabled,style='gold'){
 return `<button type="button" class="court-choice-option court-choice-option--${style}" data-action="${action}" ${disabled?'disabled':''}>
  ${glyph(icon)}
  <span><strong>${deckEscape(title)}</strong>${detail?`<small>${deckEscape(detail)}</small>`:''}</span>
  ${style==='quiet'?'':glyph('right')}
 </button>`;
}

function progress(remaining){
 const served=WAIT_TURNS-remaining;
 return `<div class="court-choice-progress">
  <span>Ожидание</span>
  <span class="court-choice-track" aria-hidden="true">${Array.from({length:WAIT_TURNS},(_,i)=>`<i class="${i<served?'filled':''}"></i>`).join('')}</span>
  <strong>${served} из ${WAIT_TURNS} ходов</strong>
 </div>`;
}

function detention(p,blocked,locked){
 const free=p.persona==='lenin';
 const canPay=p.cash>=RELEASE_COST;
 const main=free
  ?option('leninContinue','scales','Выйти бесплатно','Способность Ленина',blocked)
  :option('jailPay','wallet',`Выйти за ${money(RELEASE_COST)}`,canPay?`Останется ${money(p.cash-RELEASE_COST)}`:'Недостаточно средств',blocked||!canPay);
 return progress(p.jail)+main+
  `<p class="court-choice-intro">${locked?`Под следствием · ${deckEscape(p.name)}`:free?'После выхода можно сразу бросить кубики.':'После оплаты можно сразу бросить кубики.'}</p>`+
  option('jailTry','dice','Попробовать дубль','Бесплатно · шанс 1 из 6',blocked,'dark')+
  '<p class="court-choice-hint">Без дубля пройдёт один ход ожидания.</p>'+
  option('jailWait','hourglass','Пропустить ход',null,blocked,'quiet');
}

export function courtChoicePanel(s,{disabled=false}={}){
 if(s.phase!=='jailed')return '';
 const locked=!canControl(s);
 return `<section class="court-choice" data-arrival-key="court-${s.round}-${s.current}-${s.players[s.current].jail}" aria-labelledby="court-choice-title">
  ${referenceCorners()}
  <button type="button" class="court-choice-scene" data-action="courtHelp" aria-label="Судебное следствие. Правила клетки ${COURT_CELL}" aria-haspopup="dialog">
   <img src="./assets/turn-scenes/justice.webp" alt="" draggable="false">
   <span class="court-choice-heading">
    <span class="court-choice-tile">Клетка ${COURT_CELL}</span>
    <strong id="court-choice-title">Судебное следствие</strong>
   </span>
   <span class="court-help-tag">${glyph('info')} Правила</span>
  </button>
  <div class="court-choice-body">${detention(s.players[s.current],disabled||locked,locked)}</div>
 </section>`;
}

export function courtHelp(s){
 const free=s.players[s.current].persona==='lenin';
 const exit=free?'Ленин может выйти бесплатно и сразу бросить кубики.':`Заплатите ${money(RELEASE_COST)}, чтобы сразу продолжить ход.`;
 return `<article class="court-help-copy">
  <img src="${compactArt('./assets/design/court.png')}" alt="" draggable="false">
  <h2>Судебное следствие</h2>
  <p>${exit} Или попробуйте выбросить дубль. У вас одна попытка за ход.</p>
  <p>Каждый пропуск или неудачный бросок засчитывается как ход ожидания. После трёх таких ходов следствие заканчивается.</p>
  <button data-action="close">К решению</button>
 </article>`;
}
