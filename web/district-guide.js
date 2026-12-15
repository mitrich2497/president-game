import {CITIES} from './data.js';
import {DISTRICT_STYLE,emblem} from './emblems.js';
import {DESIGN_ASSETS,DISTRICT_IDS} from './design-assets.js';
import {referenceCorners} from './reference-art.js';
import {money} from './engine.js';

// Geography is editorial. The cities on each board segment, their prices,
// ownership and capital status always come from the campaign.
const districts={
 'ЦФО':{story:'В Москве сходятся железные дороги со всей России. Здесь товары из регионов перегружают и отправляют дальше.',cities:{'Москва':'Железные дороги', 'Воронеж':'Авиастроение', 'Ярославль':'Моторостроение'}},
 'СЗФО':{story:'Порты Балтики и Белого моря связывают российские города с морскими путями Европы и Арктики.',cities:{'Архангельск':'Порт на Белом море', 'Санкт-Петербург':'Судостроение', 'Калининград':'Балтийский порт'}},
 'ПФО':{story:'Волга соединяет промышленные города с портами юга. По реке везут зерно, металл и лес.',cities:{'Самара':'Космическая техника', 'Казань':'Авиастроение', 'Нижний Новгород':'Автопром'}},
 'ЮФО':{story:'С юга страны зерно идёт к портам Азовского и Чёрного морей. Оттуда его везут за рубеж.',cities:{'Севастополь':'Морская гавань', 'Ростов-на-Дону':'Порт на Дону', 'Волгоград':'Волго-Донской канал'}},
 'СКФО':{story:'К минеральным источникам у подножия Кавказа приезжают на лечение и отдых со всей России.',cities:{'Махачкала':'Каспийский порт', 'Грозный':'Нефтяная история', 'Пятигорск':'Минеральные воды'}},
 'УФО':{story:'Заводы Урала дают стране сталь и трубы, а месторождения Западной Сибири — нефть и газ.',cities:{'Тюмень':'Нефтегазовый сервис', 'Челябинск':'Металлургия', 'Екатеринбург':'Машиностроение'}},
 'СФО':{story:'На Енисее работают мощные ГЭС. Они дают электричество городам и заводам Сибири.',cities:{'Омск':'Нефтепереработка', 'Новосибирск':'Академгородок', 'Красноярск':'Гидроэнергетика'}},
 'ДФО':{story:'У Тихого океана Транссиб встречается с морскими маршрутами. Через порты идут грузы между Россией и Азией.',cities:{'Улан-Удэ':'Авиастроение', 'Хабаровск':'Переправа через Амур', 'Владивосток':'Тихоокеанский порт'}}
};
const escapeName = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function districtGuide(id,state){
 if(!Object.hasOwn(districts,id))return '';
 const d=DISTRICT_STYLE[id],fact=districts[id];
 const places=CITIES.filter(c=>c.district_on_board===id).map(c=>{
  const owner=state.players[state.regions[c.position]?.owner];
  const status=owner?escapeName(owner.name):'Свободен';
  return `<button class="guide-place" data-action="cityDetails" data-position="${c.position}">
   <img alt="" src="./assets/board-tiles/city-${c.position}.webp" draggable="false">
   <span class="guide-name"><b>${c.city}</b><span>${fact.cities[c.city]}</span></span>
   <span class="guide-price"><b>${money(c.acquisition_cost_million_rub)}</b><span${owner?' class="has-owner"':''}>${status}</span></span>
  </button>`;
 }).join('');
 const title=d.name.replace(' федеральный округ','');
 return `${referenceCorners()}<section class="guide-view">
   <div class="guide-art" style="background-image:url('${DESIGN_ASSETS[DISTRICT_IDS[id]]}')">
     <div class="guide-heading">${emblem(id)}<div><h3>${title}</h3><span>Федеральный округ</span></div></div>
   </div>
   <div class="guide-copy"><p>${fact.story}</p>
   <h4>Города на поле</h4>
   <div class="guide-list">${places}</div></div>
  </section>`;
}
