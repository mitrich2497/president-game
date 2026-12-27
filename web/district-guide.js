import {compactArt} from './asset-variants.js';
import {CITIES} from './data.js';
import {DISTRICT_STYLE} from './emblems.js';
import {DISTRICT_IDS} from './design-assets.js';
import {referenceCorners} from './reference-art.js';
import {money} from './engine.js';
import {districts,districtLabels} from './district-text.js';

const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

// Only the reliefs are in the sprite. Titles, campaign state and dates are live text.
const crests=['cfo','szfo','pfo','yufo','skfo','ufo','sfo','dfo'];
function crest(key){
 const n=crests.indexOf(key);
 return `<i class="guide-crest" aria-hidden="true" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100}%"></i>`;
}

const flourish=`<svg class="guide-leaf" aria-hidden="true" viewBox="0 0 94 32" fill="url(#guide-gold)">
 <path d="M92 18Q82 22 70 13C59 5 54 3 49 10C46 16 53 18 55 15C50 16 51 9 57 11C66 14 69 29 92 18M47 13C31 0 13 3 4 22Q18 7 28 16C34 20 30 26 25 21C24 29 40 27 37 17Q35 11 26 11Q46 13 58 26C65 32 75 29 77 25Q66 29 55 18L47 13M76 13Q75 5 63 1Q68 11 76 13M45 18Q35 23 43 30Q44 26 53 24Z"/>
</svg>`;
const crown=`<svg class="guide-crown" aria-hidden="true" viewBox="0 0 48 32" fill="url(#guide-gold)">
 <defs><linearGradient id="guide-gold" x2="0" y2="1">
 <stop stop-color="#fff5be"/><stop offset=".33" stop-color="#ffce6d"/><stop offset=".63" stop-color="#b2671a"/><stop offset=".83" stop-color="#ffdb7c"/><stop offset="1" stop-color="#9d510e"/>
 </linearGradient></defs>
 <path d="M3 9Q13 23 12 6Q22 26 24 2Q26 26 36 6Q35 23 45 9L40 25Q24 20 8 25ZM8 27Q24 22 40 27V31Q24 26 8 31Z"/>
 <circle cx="3" cy="8" r="2.6"/><circle cx="12" cy="6" r="2.5"/><circle cx="24" cy="3" r="3"/><circle cx="36" cy="6" r="2.5"/><circle cx="45" cy="8" r="2.6"/>
</svg>`;

function cityRow(city,state,note){
 const center=Object.hasOwn(city.levels,'regional_office');
 const region=state?.regions[city.position],owner=state?.players[region?.owner];
 const charge=region?city.levels[region.level].money_million_rub:city.acquisition_cost_million_rub;
 const development=region?.level==='regional_office'?'Региональное отделение':region?.level==='headquarters'?'Штаб':'';
 const status=state?`<span${owner?' class="has-owner"':''}>${owner?escapeText(owner.name):districtLabels.free}</span>`:'';
 const label=center?`<small class="guide-center">${crown}${districtLabels.center}</small>`:'';
 return `<button type="button" class="guide-place${center?' is-capital':''}" data-action="cityDetails" data-position="${city.position}" title="Открытие кампании · ${money(city.acquisition_cost_million_rub)}">
   <img alt="" src="${compactArt(`./assets/board-tiles/city-${city.position}.webp`)}" draggable="false">
   ${development?`<small class="guide-development ${region.level}">${development}</small>`:''}
   <span class="guide-name">${label}<b>${city.city}</b><span>${escapeText(note)}</span></span>
   <span class="guide-price"><small class="guide-charge">${region?'За остановку':'Открытие'}</small><b>${money(charge)}</b>${status}</span>
  </button>`;
}

export function districtGuide(id,state){
 if(!Object.hasOwn(districts,id))return '';
 const key=DISTRICT_IDS[id],fact=districts[id];
 const title=DISTRICT_STYLE[id].name.replace(' федеральный округ','');
 const places=CITIES.filter(c=>c.district_on_board===id).map(c=>cityRow(c,state,fact.cities[c.city])).join('');
 return `${referenceCorners()}<section class="guide-view">
  <div class="guide-art">
   <img class="guide-panorama" alt="" src="${compactArt(`./assets/federal/${key}.webp`)}" draggable="false">
   <div class="guide-heading">
    ${crest(key)}
    <h3>${title} <span>${districtLabels.suffix}</span></h3>
    <div class="guide-ornament" aria-hidden="true">${flourish}${flourish}</div>
   </div>
  </div>
  <div class="guide-copy">
   <p>${escapeText(fact.story)}</p>
   <h4>${flourish}<span>${districtLabels.list}</span>${flourish}</h4>
   <div class="guide-list">${places}</div>
  </div>
 </section>`;
}
