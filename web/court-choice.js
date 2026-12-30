import {compactArt} from './asset-variants.js';
import {canControl, money} from './engine.js';
import {deckEscape} from './deck-folio.js';
import {referenceCorners} from './reference-art.js';

const COURT_CELL=12;
const RELEASE_COST=250;
const WAIT_TURNS=3;
const paths={
 info:'M12 2a10 10 0 1 1-.001 0M12 16V11M11 11H12M11 16H13M12 7V7.5',
 hourglass:'M5 2H19M5 22H19M7 2V6Q7 9 12 12Q17 15 17 18V22M17 2V6Q17 9 12 12Q7 15 7 18V22M9 19L12 17L15 19Z',
 scales:'M12 3V20M6 21H18M5 6H19M2 14L5 6L8 14Q5 18 2 14H8M16 14L19 6L22 14Q19 18 16 14H22',
 right:'M8 5L15 12L8 19'
};

function glyph(name){
 if(name==='wallet'||name==='dice'){
  const src=name==='wallet'?'leather-wallet':'dice-pair';
  return `<img class="court-glyph court-${name}" src="./assets/turn-scenes/${src}.webp" alt="" draggable="false">`;
 }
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
  <span class="court-choice-track" aria-hidden="true">${Array.from({length:WAIT_TURNS},(_,i)=>`<i class="${i<served?'filled':''}">${i+1}</i>`).join('')}</span>
  <strong aria-label="${served} из ${WAIT_TURNS} ходов">${served} из ${WAIT_TURNS}</strong>
 </div>`;
}

function detention(p,blocked,locked){
 const free=p.persona==='lenin';
 const canPay=p.cash>=RELEASE_COST;
 const main=free
  ?option('leninContinue','scales','Выйти бесплатно','Способность Ленина',blocked)
  :option('jailPay','wallet',`Выйти за ${money(RELEASE_COST)}`,canPay?`Останется ${money(p.cash-RELEASE_COST)}`:`Не хватает ${money(RELEASE_COST-p.cash)}`,blocked||!canPay);
 const caption=locked?`Под следствием · ${deckEscape(p.name)}`:free?'После выхода можно сразу бросить кубики.':
  canPay?'После оплаты можно сразу бросить кубики.':'Дубль позволит выйти бесплатно.';
 const hint=p.jail===1?'Без дубля движение в следующий ход.':'Без дубля пройдёт один ход ожидания.';
 const brief=locked?deckEscape(p.name):free?'Сразу к броску':canPay?'После оплаты бросьте кубики':'Бросок на дубль бесплатный';
 return `<div class="court-balance"><img src="./assets/collection-settings/coins.webp" alt="" draggable="false"><span>Бюджет</span> <b>${money(p.cash)}</b></div>`+
  progress(p.jail)+main+
  `<p class="court-choice-intro"><span>${caption}</span><span>${brief}</span></p>`+
  option('jailTry','dice','Попробовать дубль','Бесплатно · шанс 1 из 6',blocked,'dark')+
  `<p class="court-choice-hint"><span>${hint}</span><span>${p.jail===1?'Без дубля ход закончится':'Без дубля пройдёт ход'}</span></p>`+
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
  <p>${exit} Можно попытаться выбросить дубль раз за ход. При успехе бросьте кубики ещё раз для движения.</p>
  <p>Каждый пропуск или неудачный бросок засчитывается как ход ожидания. После трёх таких ходов следствие заканчивается.</p>
  <button data-action="close">К решению</button>
 </article>`;
}
