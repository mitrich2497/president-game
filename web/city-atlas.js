import {civicMark} from './engraving.js';
import { CITIES } from './data.js';
import { CITY_BY_ID, money } from './engine.js';
import { CITY_ART } from './city-catalog.js';
import { CITY_ICON_ASSETS } from './design-assets.js';
import { compactArt } from './asset-variants.js';
import { districts } from './district-text.js';
import { DISTRICT_STYLE, emblem } from './emblems.js';
import { referenceCorners } from './reference-art.js';
import { icon } from './view.js';

const DISTRICTS=[...new Set(CITIES.map(city=>city.district_on_board))];
const ASSETS='./assets/collection-atlas/';
const HOME_THUMBNAILS={1:'moscow-thumb',3:'voronezh-thumb',5:'yaroslavl-thumb'};
const STAGES=[
 {id:'base',name:'Влияние',note:'Показатели кампании без построек.'},
 {id:'headquarters',name:'Штаб',change:'прирост к влиянию',note:'Для штаба нужен город без чужой инфраструктуры.'},
 {id:'regional_office',name:'Отделение',change:'прирост к штабу',note:'Нужны штабы во всех городах округа.'}
];
const PANORAMAS={1:ASSETS+'moscow-atlas.jpg',5:'./assets/reference-v30/yaroslavl-panorama.png',17:'./assets/turn-scenes/kaliningrad.webp'};
const SEARCH_SIZE=3;

const normalize=value=>String(value??'').trim().toLocaleLowerCase('ru').replaceAll('ё','е');
const shortDistrict=id=>DISTRICT_STYLE[id].name.replace(' федеральный','');
const painting=position=>`./assets/board-tiles/city-${position}.webp`;
const thumb=position=>HOME_THUMBNAILS[position]?ASSETS+HOME_THUMBNAILS[position]+'.jpg':compactArt(painting(position));

export function newAtlasView(){return {district:'ЦФО',position:1,level:'regional_office',query:'',page:0,history:false};}
export function atlasCities(view){
 const query=normalize(view.query);
 return query?CITIES.filter(city=>normalize(city.city).includes(query)):CITIES.filter(city=>city.district_on_board===view.district);
}
export function selectAtlasCity(view,position){
 const city=CITY_BY_ID[position];
 if(!city)return view;
 const level=atlasLevel(position,view.level).level;
 return {...view,position,district:city.district_on_board,level,query:'',page:0,history:false};
}
export function stepAtlasDistrict(view,direction){
 const index=DISTRICTS.indexOf(view.district);
 const district=DISTRICTS[(index+direction+DISTRICTS.length)%DISTRICTS.length];
 const first=CITIES.find(city=>city.district_on_board===district);
 return selectAtlasCity(view,first.position);
}
export function atlasLevel(position,requested){
 const city=CITY_BY_ID[position];
 const level=Object.hasOwn(city.levels,requested)?requested:'base';
 const stats=city.levels[level];
 const cost={base:city.acquisition_cost_million_rub,headquarters:city.headquarters_cost_million_rub,regional_office:city.regional_office_cost_million_rub}[level];
 return {level,votes:stats.votes_percent,payment:stats.money_million_rub,cost};
}
function arrow(direction,action,label){
 return `<button type="button" data-action="${action}" data-direction="${direction}" aria-label="${label}"><span aria-hidden="true">${direction<0?'‹':'›'}</span></button>`;
}
function townButton(city,selected){
 const badge=Object.hasOwn(city.levels,'regional_office')
  ?`<span class="atlas-center" role="img" aria-label="Центр округа" title="Центр округа">${icon('crown')}</span>`:'';
 return `<button type="button" class="atlas-town${city.city.length>13?' long-title':''}" data-action="atlasCity" data-position="${city.position}" aria-pressed="${city.position===selected}">
   <img src="${thumb(city.position)}" alt="" draggable="false">${badge}<strong>${city.city}</strong>
   <span class="atlas-from">Влияние · ${money(city.acquisition_cost_million_rub)}</span>
  </button>`;
}
export function atlasNavigation(view){
 const results=atlasCities(view),searching=!!normalize(view.query),pageCount=Math.max(1,Math.ceil(results.length/SEARCH_SIZE)),page=Math.min(view.page,pageCount-1);
 const options=results.slice(page*SEARCH_SIZE,(page+1)*SEARCH_SIZE);
 const heading=searching
  ? `<strong class="atlas-count" role="status">${pageCount>1?'Найдено: '+results.length+' · '+(page+1)+'/'+pageCount:'Найдено: '+results.length}</strong>`
  : `<button class="atlas-guide-link" type="button" data-action="atlasGuide" aria-label="История округа. ${DISTRICT_STYLE[view.district].name}" title="Открыть справку об округе">
    ${icon('book')}<strong><span class="atlas-district-full">${shortDistrict(view.district)}</span><span class="atlas-district-short">${view.district}</span></strong>
   </button>`;
 return `<div class="atlas-district" role="group" aria-label="${searching?'Страницы поиска':'Выбор округа'}">${searching&&pageCount<2?'':arrow(-1,searching?'atlasPage':'atlasDistrict',searching?'Предыдущая страница':'Предыдущий округ')}${heading}${searching&&pageCount<2?'':arrow(1,searching?'atlasPage':'atlasDistrict',searching?'Следующая страница':'Следующий округ')}</div>
 <div class="atlas-thumbnails" role="group" aria-label="${searching?'Результаты поиска':'Города округа'}">${options.map(city=>townButton(city,view.position)).join('')||'<p class="atlas-no-results">Город не найден. Попробуйте другое название.</p>'}</div>`;
}
function cityHistory(city){
 const details=CITY_ART[city.position];
 return `<aside class="atlas-history" aria-labelledby="atlas-history-heading">
  <img src="${CITY_ICON_ASSETS[city.position]}" alt="" draggable="false">
  <div><span>${city.city} · ${city.district_on_board}</span><h3 id="atlas-history-heading">${details.motif}</h3>
   <p>${districts[city.district_on_board].cities[city.city]}</p>
   <button type="button" class="atlas-secondary" data-action="atlasHistory">Вернуться к панораме</button>
  </div></aside>`;
}
export function atlasCity(view){
 const c=CITY_BY_ID[view.position],preview=atlasLevel(c.position,view.level);
 const ok=Object.hasOwn(c.levels,'regional_office');
 const index=STAGES.findIndex(stage=>stage.id===preview.level),stage=STAGES[index];
 const previous=index?atlasLevel(c.position,STAGES[index-1].id):null;
 const hint=preview.level==='regional_office'?'<small>Николай II может открыть отделение раньше за ту же цену.</small>':'';
 const header=`<header class="atlas-city-name${c.city.length>10?' long-title':''}">${c.position===1?'<img class="atlas-moscow-shield" src="'+ASSETS+'moscow-shield.jpg" alt="">':emblem(c.district_on_board)}
  <div><p>Клетка ${String(c.position).padStart(2,'0')} <i aria-hidden="true">◆</i> ${ok?'Центр округа':c.district_on_board}</p><h3>${c.city}</h3></div></header>`;
 const tabs=STAGES.map(({id,name})=>{
  const enabled=Object.hasOwn(c.levels,id);
  const cost=enabled?money(atlasLevel(c.position,id).cost):'Только в центре';
  return `<button type="button" role="tab" data-action="atlasLevel" data-level="${id}" data-position="${c.position}" aria-controls="atlas-city-economy" aria-selected="${preview.level===id}" ${enabled?'':'disabled title="Региональное отделение доступно в центре округа"'}>${civicMark(id,'atlas')}<span>${name}</span><small>${cost}</small></button>`;
 }).join('');
 const stat=(art,label,value,gain)=>`<div><img src="${ASSETS}${art}.jpg" alt="" draggable="false"><dt>${label}</dt><dd>${value}${previous?`<small>+${gain}</small>`:''}</dd></div>`;
 const panorama=PANORAMAS[c.position];
 return `<section class="atlas-city-frame" data-atlas-selected="${c.position}">${referenceCorners()}
 <div class="atlas-landscape${panorama?'':' atlas-vignette'}"><img src="${panorama||painting(c.position)}" alt="" draggable="false">
 ${view.history?cityHistory(c):header+`<button type="button" class="atlas-history-trigger" data-action="atlasHistory">${icon('book')} Архитектура</button>`}</div>
 <section class="atlas-metrics">
 <h4>Цена этапа${stage.change?' · '+stage.change:''}</h4>
 <div class="atlas-levels" role="tablist" aria-label="Уровень развития города">${tabs}</div>
 <div id="atlas-city-economy" class="atlas-economy" role="tabpanel" aria-label="Правила и показатели города" aria-live="polite" data-level="${preview.level}">
  <dl>${stat('support','Голоса города',preview.votes+'%',previous&&(preview.votes-previous.votes)+' п. п.')}${stat('payment','Плата за остановку',money(preview.payment),previous&&money(preview.payment-previous.payment))}</dl>
  <p class="atlas-level-hint"><b>${stage.note}</b>${hint}</p>
 </div>
 </section></section>`;
}
export function atlasContent(view,inGame=false){
 return `<div class="atlas-screen">
 <header class="atlas-heading"><button type="button" data-action="close" class="atlas-secondary" aria-label="${inGame?'Вернуться к партии':'Вернуться в меню'}"><span aria-hidden="true">←</span> <span class="atlas-subtitle">${inGame?'К партии':'В меню'}</span></button><h2>Атлас городов</h2><span class="atlas-compass" aria-hidden="true">${icon('compass')}</span></header>
 <div class="atlas-layout"><aside class="atlas-sidebar" aria-label="Найти и выбрать город">
  <label class="atlas-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input type="search" maxlength="48" data-atlas-search aria-label="Найти город" placeholder="Найти город" autocomplete="off"></label>
  <div class="atlas-navigation" data-atlas-navigation>${atlasNavigation(view)}</div>
 </aside><main class="atlas-detail" data-atlas-detail>${atlasCity(view)}</main></div></div>`;
}
