import {CITIES} from './data.js';
import {DISTRICT_STYLE,emblem} from './emblems.js';
import {DESIGN_ASSETS,DISTRICT_IDS} from './design-assets.js';
import {referenceCorners} from './reference-art.js';
import {icon} from './view.js';
import {money} from './engine.js';

// Geography is editorial. The cities on each board segment, their prices,
// ownership and capital status always come from the campaign.
const districts={
 'ЦФО':{story:'В 1612 году ополчение вышло из Ярославля освобождать Москву. Позднее в Воронеже строили флот Петра I.',cities:{'Москва':'Железные дороги', 'Воронеж':'Авиастроение', 'Ярославль':'Моторостроение'}},
 'СЗФО':{story:'При Петре I главным портом России для торговли с Европой вместо Архангельска стал Петербург.',cities:{'Архангельск':'Порт на Белом море', 'Санкт-Петербург':'Судостроение', 'Калининград':'Балтийский порт'}},
 'ПФО':{story:'В 1820 году на ярмарку в Нижнем Новгороде везли товары из Казани, Москвы, Астрахани и Бухары.',cities:{'Самара':'Космическая техника', 'Казань':'Авиастроение', 'Нижний Новгород':'Автопром'}},
 'ЮФО':{story:'В 1952 году Волго-Донской канал открыл речной путь от нынешнего Волгограда до Ростова-на-Дону.',cities:{'Севастополь':'Морская гавань', 'Ростов-на-Дону':'Порт на Дону', 'Волгоград':'Волго-Донской канал'}},
 'СКФО':{story:'В XIX веке в Пятигорск ехали на воды, а на берегу Каспия открылся порт нынешней Махачкалы.',cities:{'Махачкала':'Каспийский порт', 'Грозный':'Крепость Грозная · 1818', 'Пятигорск':'Минеральные воды'}},
 'УФО':{story:'В 1885 году железная дорога из Екатеринбурга в Тюмень связала Урал с Западной Сибирью.',cities:{'Тюмень':'Нефтегазовый сервис', 'Челябинск':'Металлургия', 'Екатеринбург':'Машиностроение'}},
 'СФО':{story:'Мосты через Обь у Новосибирска и Енисей у Красноярска связали города Сибири Транссибом.',cities:{'Омск':'Нефтепереработка', 'Новосибирск':'Академгородок', 'Красноярск':'Гидроэнергетика'}},
 'ДФО':{story:'Владивосток и Хабаровск выросли из военных постов России на Тихом океане и Амуре.',cities:{'Улан-Удэ':'Авиастроение', 'Хабаровск':'Переправа через Амур', 'Владивосток':'Тихоокеанский порт'}}
};
const escapeName = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function districtGuide(id,state){
 if(!Object.hasOwn(districts,id))return '';
 const d=DISTRICT_STYLE[id],fact=districts[id];
 const places=CITIES.filter(c=>c.district_on_board===id).map(c=>{
  const center=Object.hasOwn(c.levels,'regional_office');
  const owner=state.players[state.regions[c.position]?.owner];
  const status=owner?escapeName(owner.name):'Свободен';
  return `<button class="guide-place${center?' is-capital':''}" data-action="cityDetails" data-position="${c.position}">
   <img alt="" src="./assets/board-tiles/city-${c.position}.webp" draggable="false">
   <span class="guide-name">${center?`<small class="guide-center">${icon('crown')} Центр округа</small>`:''}<b>${c.city}</b><span>${fact.cities[c.city]}</span></span>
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
