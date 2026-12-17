import {CITIES} from './data.js';
import {CITY_BY_ID,cityVotes,money,infrastructureEntries,infrastructureLimit,infrastructureTurn,infrastructureProtected,canPlaceInfrastructure,canRemoveInfrastructure,canHQ} from './engine.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {CITY_ICON_ASSETS,PORTRAIT_ASSETS} from './design-assets.js';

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
 // The left column of the two-row pawn grid belongs to seats one and four.
 const crowded=s.players.some(p=>p.position===pos&&p.id%3===0);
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
 return `<section class="city-infrastructure"><div class="infra-section-heading"><h4>Инфраструктура соперников</h4><span>${entries.length?entries.length+' '+(entries.length===1?'кандидат':entries.length===5?'кандидатов':'кандидата'):'Нет объектов'}</span></div><p>Владелец: <strong>${infraEscape(p.name)}</strong>. Три объекта одного кандидата передают ему город; Троцкому достаточно двух.${infrastructureProtected(s,pos)?' Защита Кирова: новые чужие объекты здесь запрещены.':''}</p>${entries.map(x=>{const b=s.players[x.player],color=CAMPAIGN_COLORS[b.id];return `<div class="infra-builder" style="--builder-color:${color}"><span class="builder-monogram">${heroMonogram(b.persona)}</span><span class="builder-name">${infraEscape(b.name)}</span><span class="infra-projects">${Array.from({length:infrastructureLimit(s,x.player)},(_,i)=>infrastructurePavilion(color,i<x.count)).join('')}</span><strong>${x.count}/${infrastructureLimit(s,x.player)}</strong></div>`;}).join('')}${entries.length?'<small>Голоса и плата принадлежат владельцу до перехвата. Счётчики соперников не складываются.</small>':''}${infrastructureTurn(s)&&!s.players[s.current].bot?'<button class="secondary" data-action="infraOpen">Управление инфраструктурой →</button>':''}</section>`;
}
function projectProgress(s,mode,target,count){
 if(mode==='headquarters')return '';
 const player=mode==='remove'?target:s.current;
 const limit=infrastructureLimit(s,player),change=mode==='remove'?count-1:count;
 return `<span class="infra-progress" aria-hidden="true">${Array.from({length:limit},(_,i)=>
  `<span class="${i===change?'infra-project-'+mode:''}">${infrastructurePavilion(CAMPAIGN_COLORS[player],i<count||i===change)}</span>`).join('')}</span>`;
}
function cityView(city){
 return `<div class="infra-city-hero">
   <img src="./assets/board-tiles/city-${city.position}.webp" alt="" draggable="false">
   <span>${city.district_on_board} · Клетка ${String(city.position).padStart(2,'0')}</span>
   <h3>${city.city}</h3>
  </div>`;
}
export function infrastructurePanel(s,mode=null,position=null,target=null){
 const p=s.players[s.current],labels={place:'Разместить объект',remove:'Убрать чужой объект',headquarters:'Построить штаб'};
 const followup=s.decision?.followup;
 const choices={
  place:CITIES.filter(c=>canPlaceInfrastructure(s,c.position)).map(c=>({c})),
  remove:CITIES.flatMap(c=>infrastructureEntries(s,c.position).filter(x=>canRemoveInfrastructure(s,c.position,x.player)).map(x=>({c,target:x.player}))),
  headquarters:CITIES.filter(c=>canHQ(s,c.position)).map(c=>({c}))
 };
 // A trip can reach this tile before any opponent has opened a campaign.
 if(followup)mode=followup.mode;
 if(!Object.hasOwn(choices,mode)||!choices[mode].length)mode=Object.keys(choices).find(id=>choices[id].length);
 const endLabel=s.extraRoll&&!p.airportPending&&!p.jail&&!p.skip?'Бросить ещё раз':'Завершить ход';
 if(!mode){
  const reason=Object.keys(s.regions).length?'Нет доступных городов для размещения объекта, снятия чужого объекта или строительства штаба.':'Пока никто не открыл кампанию в городе. Размещать объекты и строить штабы ещё негде.';
  return `<div class="infra-unavailable"><div class="infra-intro"><div>${infrastructurePavilion(CAMPAIGN_COLORS[p.id])}</div><div><span class="eyebrow">Нет доступных действий</span><p>${reason}</p></div></div><button class="primary gilded" data-action="end">${endLabel}</button></div>`;
 }
 const ability=['stolypin','anna','witte'].includes(p.persona)?({stolypin:'По объекту в двух разных городах соперников.',anna:'По одному чужому объекту из двух разных своих городов.',witte:'После удаления — свой объект в городе соперника.'})[p.persona]:'';
 const trips=s.cardChain?.used?.travel;
 const instruction=followup?'Выберите другой город или завершите ход.':
  trips?.[trips.length-1]==='skepticism'?'У вас нет чужих объектов. Выберите другое действие клетки.':
  trips?.length?'Вы прибыли по «Командировке». Выберите действие и город.':
  'Выберите действие и город.';
 const options=choices[mode];
 const chosen=options.find(x=>x.c.position===position&&(mode!=='remove'||x.target===target));
 const city=chosen?.c,r=city?s.regions[city.position]:null,oldCount=city?(r.infrastructure?.[mode==='remove'?target:p.id]||0):0,capture=mode==='place'&&oldCount+1===infrastructureLimit(s);
 const buttonAttrs=city?`data-position="${city.position}"${mode==='remove'?` data-target="${target}"`:''} data-city-command="true"`:'';
 return `<div class="infrastructure-workshop"><div class="infra-intro"><div>${infrastructurePavilion(CAMPAIGN_COLORS[p.id])}</div><div><span class="eyebrow">${followup?'ДОПОЛНИТЕЛЬНОЕ ДЕЙСТВИЕ':ability?'СПОСОБНОСТЬ КАНДИДАТА':'ОДНО ДЕЙСТВИЕ НА КЛЕТКЕ'}</span><p>${instruction}</p></div></div><div class="infra-tabs" role="group" aria-label="Действие инфраструктуры">${Object.entries(labels).map(([id,label])=>`<button data-action="infraMode" data-mode="${id}" ${!choices[id].length?'disabled':''} aria-pressed="${id===mode}"><span>${label}</span><small>${!choices[id].length?'Недоступно':id==='headquarters'?'По цене города':'Бесплатно'}</small></button>`).join('')}</div><div class="infra-workspace"><section class="infra-targets"><h3>${mode==='place'?'Города соперников':mode==='remove'?'Защита своих городов':'Города для штаба'}</h3>${options.map(x=>`<button class="infra-target ${chosen===x?'selected':''}" aria-pressed="${chosen===x}" data-action="infraTarget" data-mode="${mode}" data-position="${x.c.position}" ${x.target!==undefined?`data-target="${x.target}"`:''}><img src="${CITY_ICON_ASSETS[x.c.position]}" alt=""><span><strong>${x.c.city}</strong><small>${mode==='remove'?'Объекты: '+s.players[x.target].name:s.players[s.regions[x.c.position].owner].name}</small></span><b>${mode==='headquarters'?money(x.c.headquarters_cost_million_rub):(s.regions[x.c.position].infrastructure?.[mode==='remove'?x.target:p.id]||0)+'/'+infrastructureLimit(s,mode==='remove'?x.target:p.id)}</b></button>`).join('')}</section><section class="infra-preview" aria-live="polite">${city?`${cityView(city)}<div class="infra-preview-body"><div class="infra-owner"><img src="${PORTRAIT_ASSETS[s.players[r.owner].persona]}" alt=""><span>Сейчас город контролирует<strong>${s.players[r.owner].name}</strong></span></div><div class="infra-outcome ${capture?'capture':''}">${projectProgress(s,mode,target,oldCount)}<span>${mode==='headquarters'?'Развитие города':mode==='remove'?'Защита города':capture?'ПЕРЕХВАТ ГОРОДА':'Ваша инфраструктура'}</span><strong>${mode==='headquarters'?cityVotes(s,city.position)+'% → '+cityVotes(s,city.position,p.id,'headquarters')+'%':oldCount+'/'+infrastructureLimit(s,mode==='remove'?target:p.id)+' → '+(oldCount+(mode==='remove'?-1:1))+'/'+infrastructureLimit(s,mode==='remove'?target:p.id)}</strong><p>${mode==='headquarters'?'Штаб обозначается флагом под названием города.':mode==='remove'?'Будет удалён один объект. Застройщик: '+s.players[target].name+'.':capture?'Новый владелец: '+p.name+'. Голоса и платежи за остановку будут принадлежать новой кампании.':'Владелец города: '+s.players[r.owner].name+'. Для перехвата нужно '+infrastructureLimit(s)+' ваших объекта.'}</p></div>${capture?'<p class="infra-retention">Штаб или отделение сохранятся. Ваши объекты будут убраны, инфраструктура остальных кандидатов останется.</p>':''}</div><div class="infra-confirm"><div class="infra-price"><span>${mode==='headquarters'?'Стоимость штаба':'Стоимость действия'}</span><strong>${mode==='headquarters'?money(city.headquarters_cost_million_rub):'Бесплатно'}</strong></div><button class="primary gilded" data-action="${mode==='place'?'infraPlace':mode==='remove'?'infraRemove':'buildHQ'}" ${buttonAttrs}>${capture?'Перехватить город':labels[mode]}</button></div>`:`<div class="infra-select-prompt">${infrastructurePavilion(CAMPAIGN_COLORS[p.id])}<h3>Выберите город</h3><p>Здесь появятся изменения до подтверждения действия.</p></div>`}</section></div><p class="infra-footnote">${followup?'Дополнительное действие можно пропустить.':ability||'За остановку можно выполнить одно действие.'} Штаб и отделение не считаются объектами инфраструктуры.${followup?'<button class="secondary" data-action="end">'+endLabel+'</button>':''}</p></div>`;
}
