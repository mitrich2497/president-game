import {CITIES} from './data.js';
import {cityFee,cityVotes,getVotes,money,canControl,infrastructureEntries,infrastructureLimit,infrastructureTurn,infrastructureProtected,canPlaceInfrastructure,canRemoveInfrastructure,canHQ} from './engine.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {compactArt} from './asset-variants.js';

const infraEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const HERO_MONOGRAMS={catherine_i:'ЕI',anna:'АИ',witte:'СВ',stolypin:'ПС',kirov:'СК',trotsky:'ЛТ',catherine:'ЕII',nicholas:'НII',elizabeth:'ЕП',lenin:'ВЛ',brezhnev:'ЛБ',stalin:'ИС',kolchak:'АК',milyukov:'ПМ',khrushchev:'НХ',kerensky:'КЕР'};
export function heroMonogram(persona){return HERO_MONOGRAMS[persona]||'—';}
export function campaignFlag(persona,color,office=false){
 return `<svg class="campaign-flag ${office?'office-flag':'hq-flag'}" viewBox="0 0 42 65" aria-hidden="true"><path d="M6 8v55" stroke="#42331a" stroke-width="4"/><path d="M6 7v56" stroke="#edcd87" stroke-width="1.8"/><path d="m6 1 3 4-3 4-3-4Z" fill="#ffe9b4"/><g class="flag-cloth"><path d="M8 10Q23 4 38 10v36l-15-6-15 6Z" fill="${color}" stroke="#ebc982" stroke-width="1.2"/><path d="M10 13Q23 8 35 12v29l-12-5-13 5Z" fill="#082b2b" fill-opacity=".6" stroke="#f6dfac" stroke-width=".6"/><path d="M9 12Q22 7 37 11v6Q22 12 9 17Z" fill="#fff0bf" opacity=".2"/><text x="23" y="29" text-anchor="middle" fill="#fff1ca" font-family="Georgia,serif" font-weight="700" font-size="${persona==='kerensky'?9:11}">${heroMonogram(persona)}</text>${office?'<path d="m17 34 2 3 4-4 4 4 2-3-1 6H18Z" fill="#ffdc8b"/>':'<path d="M18 34h10" stroke="#f6db98"/>'}</g><path d="M2 63h9" stroke="#e2bd75" stroke-width="1.5"/></svg>`;
}
export function infrastructurePavilion(color='#b2d5bd',filled=true){return `<svg class="infrastructure-pavilion" viewBox="0 0 32 30" aria-hidden="true" opacity="${filled?1:.24}"><path d="M3 28h26l-1-3H4Z" fill="#d9b570"/><path d="M7 13h18v12H7Z" fill="#f3deb2" stroke="#90743f"/><path d="m3 13 13-9 13 9Z" fill="${color}" stroke="#ebd59a" stroke-width="1"/><path d="m7 12 9-6 9 6Z" fill="#123a35" opacity=".55"/><path d="M9 15v9m5-9v9m5-9v9m4-9v9" stroke="#bc924b" stroke-width="2"/><path d="M6 26h20M5 14h22" stroke="#fff0c9"/><path d="M16 4V1h8v4Z" fill="${color}" stroke="#e8c681" stroke-width=".5"/></svg>`;}
// A hanging, colour-coded standard leaves the city art and route arrows visible.
// A raised crown occupies the left of the caption only for a regional office.
function boardFlag(owner,color,office,crowded,r){
 const w=crowded?18:40,top=office?25:3,h=crowded?29:38;
 const monogram=heroMonogram(owner.persona),bottom=top+h;
 const tail=office?bottom:bottom-8,edge=office?bottom-9:bottom;
 const shape=`M1.5 ${top}H${w-1.5}V${edge}L${w/2} ${tail} 1.5 ${edge}Z`;
 return `<g class="map-campaign-flag ${office?'raised office-flag':'hq-flag'}" transform="translate(${r.x+10} ${r.y+(office?4:34)})">
  <svg width="${w}" height="${bottom+2}" viewBox="0 0 ${w} ${bottom+2}" aria-hidden="true">
   ${office?`<g class="flag-crown" fill="url(#district-gold)" stroke="#442408" stroke-width="1" stroke-linejoin="round">
    <path d="M1 6 6 11 9 2 13 11 18 6 16 17H3Z M3 18H16V21H3Z"/>
    <path d="M9.5 21V25" stroke="#fddc8d" stroke-width="2.5"/>
   </g>`:''}
   <g class="flag-cloth">
    <path d="${shape}" fill="${color}" stroke="#211408" stroke-width="3.3" stroke-linejoin="round"/>
    <path d="${shape}" fill="url(#standard-silk)" stroke="url(#district-gold)" stroke-width="1.8"/>
    <path d="M0 ${top}H${w}" stroke="#ffe2a0" stroke-width="3"/>
    <text class="flag-initials" x="${w/2}" y="${top+(crowded?18:23)}" font-size="${crowded?17:22}" textLength="${w-(crowded?5:8)}" lengthAdjust="spacingAndGlyphs" text-anchor="middle">${monogram}</text>
   </g>
  </svg>
 </g>`;
}
function rivalMarkers(s,entries,r){
 if(!entries.length)return '';
 // Keep each counter in the lower left, clear of the route, number and pawns.
 const rows=entries.slice(0,2),more=entries.length-rows.length;
 const labels=entries.map(({player,count})=>infraEscape(s.players[player].name)+' · '+count+'/'+infrastructureLimit(s,player));
 return rows.map(({player,count},i)=>{
  const builder=s.players[player],tone=CAMPAIGN_COLORS[player],limit=infrastructureLimit(s,player);
  const x=r.x+5,y=r.y+r.h-(rows.length-i)*11-3;
  return `<g class="map-infrastructure-row" data-builder="${player}" aria-label="${labels[i]}" transform="translate(${x} ${y})">
   <title>${labels[i]} объектов</title>
   <rect width="44" height="10.5" rx="3" fill="#062a29" stroke="${tone}" stroke-width=".8"/>
   <text x="9.5" y="8.5" text-anchor="middle" fill="${tone}" font-size="9" font-weight="700" textLength="14" lengthAdjust="spacingAndGlyphs">${heroMonogram(builder.persona)}</text>
   <svg x="17" y=".5" width="10" height="9.5" viewBox="0 0 32 30">${infrastructurePavilion(tone).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</svg>
   <text x="35" y="8.5" text-anchor="middle" fill="#ffedbd" font-size="9">${count}/${limit}</text>
  </g>`;
 }).join('')+(more?`<g class="map-infrastructure-more" transform="translate(${r.x+73} ${r.y+r.h-21})">
   <title>${labels.slice(2).join(', ')}</title>
   <rect width="16" height="14" rx="4" fill="#062a29" stroke="#d4ae6a"/>
   <text x="8" y="10.5" text-anchor="middle" fill="#ffdc8b" font-size="9">+${more}</text>
  </g>`:'');
}
export function regionMarkers(s,pos,r){
 const region=s.regions[pos];if(!region)return '';
 const owner=s.players[region.owner],color=CAMPAIGN_COLORS[owner.id],office=region.level==='regional_office',hq=region.level==='headquarters';
 const entries=infrastructureEntries(s,pos);
 const summary=`${owner.name}. ${office?'Региональное отделение':hq?'Предвыборный штаб':'Влияние'}. ${cityVotes(s,pos)}% поддержки.`;
 // Reserve a clear lane for the flag whenever a chip occupies this city.
 const crowded=s.players.some(p=>p.position===pos);
 const marker=hq||office?boardFlag(owner,color,office,crowded,r):
  `<rect x="${r.x+6}" y="${r.y+33}" width="21" height="17" rx="5" fill="#082c2b" stroke="${color}"/>
   <text x="${r.x+16.5}" y="${r.y+45}" text-anchor="middle" fill="#ffe9b0" font-size="10" textLength="16" lengthAdjust="spacingAndGlyphs">${heroMonogram(owner.persona)}</text>`;
 return `<g class="region-markers" pointer-events="none" aria-label="${infraEscape(summary)}">
  <title>${infraEscape(summary)}</title>
  <path d="M${r.x+6} ${r.y+29}H${r.x+118}" stroke="${color}" stroke-width="2"/>
  ${marker}${rivalMarkers(s,entries,r)}
 </g>`;
}
export function infrastructureSummary(s,pos){
 const r=s.regions[pos];if(!r)return '';
 const entries=infrastructureEntries(s,pos),p=s.players[r.owner];
 return `<section class="city-infrastructure"><div class="infra-section-heading"><h4>Инфраструктура соперников</h4><span>${entries.length?entries.length+' '+(entries.length===1?'кандидат':entries.length===5?'кандидатов':'кандидата'):'Нет объектов'}</span></div><p>Владелец: <strong>${infraEscape(p.name)}</strong>. Три объекта одного кандидата передают ему город; Троцкому достаточно двух.${infrastructureProtected(s,pos)?' Защита Кирова: новые чужие объекты здесь запрещены.':''}</p>${entries.map(x=>{const b=s.players[x.player],color=CAMPAIGN_COLORS[b.id];return `<div class="infra-builder" style="--builder-color:${color}"><span class="builder-monogram">${heroMonogram(b.persona)}</span><span class="builder-name">${infraEscape(b.name)}</span><span class="infra-projects">${Array.from({length:infrastructureLimit(s,x.player)},(_,i)=>infrastructurePavilion(color,i<x.count)).join('')}</span><strong>${x.count}/${infrastructureLimit(s,x.player)}</strong></div>`;}).join('')}${entries.length?'<small>Голоса и плата принадлежат владельцу до перехвата. Счётчики соперников не складываются.</small>':''}${infrastructureTurn(s)&&canControl(s)?'<button class="secondary" data-action="infraOpen">Управление инфраструктурой →</button>':''}</section>`;
}

const projects={
 place:{tab:'Разместить',icon:'pavilion',heading:'Города соперников',action:'infraPlace',label:'Разместить объект'},
 remove:{tab:'Защитить',icon:'shield',heading:'Чужие объекты',action:'infraRemove',label:'Убрать объект'},
 headquarters:{tab:'Штаб',icon:'standard',heading:'Города для штаба',action:'buildHQ',label:'Построить штаб'}
};
export function infrastructureEmblem(mode){
 return `<img class="works-emblem" src="./assets/works/${projects[mode].icon}.webp" draggable="false" alt="">`;
}
function optionsFor(s){
 return {
  place:CITIES.filter(c=>canPlaceInfrastructure(s,c.position)).map(c=>({c})),
  remove:CITIES.flatMap(c=>infrastructureEntries(s,c.position)
   .filter(x=>canRemoveInfrastructure(s,c.position,x.player)).map(x=>({c,target:x.player}))),
  headquarters:CITIES.filter(c=>canHQ(s,c.position)).map(c=>({c}))
 };
}
function tabs(choices,mode){
 return `<div class="infra-tabs" role="group" aria-label="Действие инфраструктуры">${Object.entries(projects).map(([id,project])=>
  `<button type="button" class="works-bevel" data-action="infraMode" data-mode="${id}" aria-pressed="${id===mode}" ${choices[id].length?'':'disabled'} aria-label="${project.label}${choices[id].length?'':' · недоступно'}">
   <i>${infrastructureEmblem(id)}</i><span>${project.tab}</span>
  </button>`).join('')}</div>`;
}
function cityImage(c,thumbnail=false){
 const panorama={1:'./assets/reference-v16/moscow-panorama.png',5:'./assets/reference-v30/yaroslavl-panorama.png'}[c.position];
 if(panorama&&!thumbnail)return `<img class="works-panorama" src="${panorama}" alt="" draggable="false">`;
 const url='./assets/board-tiles/city-'+c.position+'.webp';
 return `<img src="${thumbnail?compactArt(url):url}" alt="" draggable="false" ${thumbnail?'loading="lazy"':''}>`;
}
const cityTiers={base:'Без штаба',headquarters:'Штаб',regional_office:'Региональное отделение'};
export function cityTierShort(region){
 return region.level==='regional_office'?'Отделение':cityTiers[region.level];
}
export function ownerReceipts(region){
 const label=region.rentPartial?'Доход с обновления':'Получено владельцем';
 const total=region.rentCollected;
 return {label,amount:total===undefined?'Нет данных':total===0?'0 ₽':money(total)};
}
function cityEconomy(s,pos){
 const {label,amount}=ownerReceipts(s.regions[pos]);
 return `<dl class="works-income" aria-label="Платежи соперников за остановки в городе">
  <div><dt>Плата за остановку</dt><dd>${money(cityFee(s,pos))}</dd></div>
  <div><dt>${label}</dt><dd>${amount}</dd></div>
 </dl>`;
}
function cityOption(s,mode,option,selected){
 const {c,target}=option,r=s.regions[c.position],builder=target??s.current;
 const hq=mode==='headquarters';
 const count=r.infrastructure?.[builder]||0,limit=infrastructureLimit(s,builder);
 const detail=hq?'Поддержка · '+cityVotes(s,c.position)+'%':mode==='remove'?infraEscape(s.players[target].name):
  cityTierShort(r)+' · '+money(cityFee(s,c.position));
 const metric=hq?money(c.headquarters_cost_million_rub):count+'/'+limit;
 const info=hq?'Стоимость штаба':mode==='remove'?'Объекты соперника':'Ваши объекты';
 return `<button class="infra-target works-bevel${selected?' selected':''}" aria-pressed="${selected}" data-action="infraTarget" data-mode="${mode}" data-position="${c.position}"${target!=null?` data-target="${target}"`:''}>
  ${mode==='remove'?`<img class="works-rival" src="${AVATAR_ASSETS[s.players[target].persona]}" style="--rival:${CAMPAIGN_COLORS[target]}" draggable="false" alt="">`:cityImage(c,true)}
  <span><strong>${c.city}</strong><small>${detail}</small></span>
  <b aria-label="${info} · ${metric}">${metric}</b>
 </button>`;
}
function campaignSummary(s){
 const p=s.players[s.current];
 return `<aside class="works-campaign">
  <img src="${AVATAR_ASSETS[p.persona]}" alt="" loading="lazy">
  <div><small>Ваша кампания</small><strong>${infraEscape(p.name)}</strong>
   <span>${money(p.cash)} · ${getVotes(s,p.id)}% поддержки</span>
  </div>
 </aside>`;
}
function progress(mode,count,limit){
 if(mode==='headquarters')return `<div class="infra-progress" aria-hidden="true">${infrastructureEmblem('headquarters')}</div>`;
 const changing=mode==='place'?count:count-1;
 return `<div class="infra-progress" aria-hidden="true">${Array.from({length:limit},(_,i)=>
  `<i class="${i===changing?'works-'+mode:i<count?'':'works-vacant'}">${infrastructureEmblem('place')}</i>`).join('<b></b>')}</div>`;
}
function projectNotes(s,mode){
 const hero=s.players[s.current].persona;
 if(s.decision.followup)return 'Выберите другой город для дополнительного действия.';
 if(s.cardChain?.used?.travel?.at(-1)==='skepticism')return 'В ваших городах нет чужих объектов. Выберите другое действие.';
 if(mode==='place'){
  if(hero==='stolypin')return 'Разместите бесплатно по одному объекту в двух разных городах соперников.';
  return 'Выберите город соперника. '+(infrastructureLimit(s)===2?'Второй':'Третий')+' ваш объект даст вам контроль над городом.';
 }
 if(mode==='remove'){
  if(hero==='anna')return 'Уберите бесплатно по одному чужому объекту из двух разных своих городов.';
  if(hero==='witte')return 'Уберите чужой объект бесплатно, затем поставьте свой в городе соперника.';
  return 'Выберите, чей объект убрать из своего города. Объекты других соперников останутся на месте.';
 }
 return 'Штаб повышает поддержку и плату за остановку. Выберите свой город без чужих объектов.';
}
function overview(s,mode){
 const budget=mode==='headquarters'?'Бюджет · '+money(s.players[s.current].cash):'Бесплатно';
 return `<div class="infra-select-prompt">
  <div class="works-plan"><img src="${compactArt('./assets/edition/infra.webp')}" alt=""></div>
  <div class="works-instruction">
   ${infrastructureEmblem(mode)}
   <div><small>${budget}</small><h3>${projects[mode].label}</h3><p>${projectNotes(s,mode)}</p></div>
  </div>
 </div>`;
}
function proposal(s,mode,{c,target}){
 const r=s.regions[c.position],pos=c.position,builder=target??s.current;
 const count=r.infrastructure?.[builder]||0,limit=infrastructureLimit(s,builder);
 const after=count+(mode==='remove'?-1:1),capture=mode==='place'&&after===limit;
 const hq=mode==='headquarters',owner=infraEscape(s.players[r.owner].name);
 const heading=hq?'Поддержка города':mode==='remove'?'Защита города':capture?'Перехват города':'Ваши объекты';
 const metric=hq?cityVotes(s,pos)+'% → '+cityVotes(s,pos,s.current,'headquarters')+'%':count+'/'+limit+' → '+after+'/'+limit;
 const budget=s.players[s.current].cash;
 const subject=hq?'Бюджет · '+money(budget)+' → '+money(budget-c.headquarters_cost_million_rub):
  mode==='remove'?'Застройщик · '+infraEscape(s.players[target].name):'Владелец · '+owner;
 let note;
 if(hq)note='За остановку соперника вы получите '+money(c.levels.headquarters.money_million_rub)+'.';
 else if(mode==='remove')note=after?'У соперника останется один объект.':'У соперника не останется объектов в городе.';
 else if(capture)note=({regional_office:'Город и отделение перейдут к вам.',headquarters:'Город и штаб перейдут к вам.',base:'Город перейдёт к вам.'})[r.level];
 else note='До перехвата '+(limit-after===1?'останется один объект.':'останутся два объекта.');
 return `<div class="infra-city-hero">
  ${cityImage(c)}
  <span>${c.district_on_board} · ${String(pos).padStart(2,'0')} <b>${cityTiers[r.level]}</b></span>
  <h3>${c.city}</h3>
  <small>${subject}</small>
 </div>
 ${cityEconomy(s,pos)}
 <div class="infra-outcome${capture?' capture':''}">
  ${progress(mode,count,limit)}
  <div><h4>${heading}</h4><strong>${metric}</strong><p>${note}</p></div>
 </div>
 <div class="infra-confirm">
  <button type="button" class="works-plaque" data-action="${projects[mode].action}" data-position="${pos}"${target!=null?` data-target="${target}"`:''} data-city-command="true">
   <strong>${capture?'Перехватить город':projects[mode].label}</strong>
   <small>${hq?money(c.headquarters_cost_million_rub):'Бесплатно'}</small>
  </button>
 </div>`;
}
export function infrastructurePanel(s,mode=null,position=null,target=null){
 const choices=optionsFor(s),p=s.players[s.current],followup=s.decision?.followup;
 if(followup)mode=followup.mode;
 if(!Object.hasOwn(choices,mode)||!choices[mode].length)mode=Object.keys(choices).find(id=>choices[id].length);
 const endLabel=s.extraRoll&&!p.airportPending&&!p.jail&&!p.skip?'Бросить ещё раз':'Завершить ход';
 if(!mode){
  const reason=Object.keys(s.regions).length?'Сейчас нет городов, где можно разместить объект, убрать чужой или построить штаб.':'Пока никто не открыл кампанию в городе. Объекты и штабы станут доступны позже.';
  return `<div class="infra-unavailable">
   ${infrastructureEmblem('place')}<h3>Нет доступных действий</h3><p>${reason}</p>
   <button class="works-plaque" data-action="end"><strong>${endLabel}</strong></button>
  </div>`;
 }
 const options=choices[mode];
 const chosen=options.find(x=>x.c.position===position&&(mode!=='remove'||x.target===target));
 return `<div class="infrastructure-workshop" data-mode="${mode}">
  ${tabs(choices,mode)}
  <div class="infra-workspace">
   <section class="works-cities works-bevel">
    <h3>${projects[mode].heading}</h3>
    <div class="infra-targets">${options.map(x=>cityOption(s,mode,x,x===chosen)).join('')}</div>
    ${options.length<=3?campaignSummary(s):''}
   </section>
   <section class="infra-preview works-bevel" aria-live="polite" aria-atomic="true">${chosen?proposal(s,mode,chosen):overview(s,mode)}</section>
  </div>
  ${followup?`<div class="works-followup"><span>Дополнительное действие</span><button data-action="end">${endLabel}</button></div>`:''}
 </div>`;
}
