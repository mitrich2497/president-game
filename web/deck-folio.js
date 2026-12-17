import {folioPages} from './folio-pages.js';
// Approved artwork is kept apart from the live typography and controls.
export const DECK_NAMES={lawyer:'Юрист',swan:'Чёрный лебедь',travel:'Командировка'};
const deckDefinitions=Object.entries(DECK_NAMES);
const sizes={lawyer:30,swan:30,travel:20};
const path='./assets/collection-decks/';
export const deckAsset=name=>name==='travel-14'?'./assets/finale/freedom.webp':path+name+'.webp';
export const deckEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function deckFolio(kind,card){
 return card?.number?String(card.number).padStart(2,'0')+' / '+sizes[kind]:'';
}
export function cardArt(kind,card,{scene=false,loading='eager'}={}){
 const art=card?.number?kind+'-'+String(card.number).padStart(2,'0'):'back-'+kind;
 const cropped=scene?({ 'lawyer-14':['verdict','verdict-wide'],'swan-11':['blizzard','blizzard-tall'],'travel-01':['station','station-wide'] })[art]:null;
 const image='<img src="'+deckAsset(cropped?.[0]||art)+'" alt="" decoding="async" loading="'+loading+'" draggable="false">';
 return cropped?'<picture><source media="(max-width:700px) and (orientation:portrait)" srcset="'+deckAsset(cropped[1])+'">'+image+'</picture>':image;
}
export function deckBack(kind){
 return '<img class="folio-back-picture" src="'+deckAsset('back-'+kind)+'" alt="" draggable="false">';
}
export function chapterDivider(){
 return '<span class="folio-divider" aria-hidden="true"><svg viewBox="0 0 90 34"><path d="M44 14c-6-3-4-10 1-12 5 2 7 9 1 12m-1 3c-7-10-26-17-27-6-1 7 10 5 9 0m18 6c7-10 26-17 27-6 1 7-10 5-9 0M5 18c11 7 27-1 40 1 13-2 29 6 40-1m-67 4c6 8 18-1 27-2 9 1 21 10 27 2M45 20l6 6-6 6-6-6Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
}
export function collectionLobby(){
 return '<div class="folio-collection-lobby"><header class="folio-library-top"><button class="folio-utility folio-back" data-action="close"><span aria-hidden="true">←</span> <span>В меню</span></button><h2>Колоды кампании</h2><button class="folio-utility" data-action="deckSearchOpen"><span aria-hidden="true">⌕</span> Поиск</button></header>'+chapterDivider()+
 '<div class="folio-shelves">'+deckDefinitions.map(([kind,name])=>'<button class="folio-shelf folio-shelf-'+kind+'" data-action="deckKind" data-deck="'+kind+'"><span class="folio-stack">'+deckBack(kind)+'</span><span class="folio-shelf-title"><strong>'+name+'</strong><small>'+sizes[kind]+' карт</small></span><i aria-hidden="true">›</i></button>').join('')+'</div>'+
 '<footer>'+chapterDivider()+'<button class="folio-all" data-action="deckKind" data-deck="all"><svg viewBox="0 0 30 30" width="25" height="25" fill="none" stroke="currentColor" aria-hidden="true"><rect x="7" y="4" width="16" height="22" rx="2" transform="rotate(-18 15 15)"/><rect x="11" y="4" width="16" height="22" rx="2" transform="rotate(12 19 15)" fill="#09271d"/><path d="m18 10 4 6-4 5-4-6z" /></svg> Все карты · 80</button></footer></div>';
}
const folded=value=>String(value??'').normalize('NFC').toLocaleLowerCase('ru-RU').replaceAll('ё','е');
export function catalogueSearch(catalogues,kind,filter=''){
 const terms=folded(filter).trim().split(/\s+/).filter(Boolean);
 return deckDefinitions.flatMap(([key,deck])=>{
  if(kind!=='all'&&kind!==key)return [];
  return catalogues[key].flatMap(card=>{
   const haystack=folded([deck,card.name,card.text,card.number].join(' '));
   return terms.every(term=>haystack.includes(term))?[{key,deck,card}]:[];
  });
 });
}
export function catalogueResults(catalogues,kind,filter='',start=0){
 const cards=catalogueSearch(catalogues,kind,filter);
 const text=cards.length===1?'1 карта':cards.length%10>=2&&cards.length%10<=4&&!(cards.length%100>=12&&cards.length%100<=14)?cards.length+' карты':cards.length+' карт';
 const header='<div class="folio-result-count" role="status">'+text+'</div>';
 if(!cards.length)return header+'<p class="folio-no-results">Карты не найдены. Попробуйте название или слово из описания.</p>';
 return folioPages('<div class="folio-card-grid">'+cards.map(({key,deck,card})=>
  '<button class="folio-index-card" data-action="deckCard" data-deck="'+key+'" data-card="'+card.id+'">'+
  '<span class="folio-index-image">'+cardArt(key,card,{loading:'lazy'})+'</span>'+
  '<small>'+deck+' · '+String(card.number).padStart(2,'0')+'</small><strong>'+deckEscape(card.name)+'</strong></button>').join('')+'</div>','Страницы каталога','library',start);
}
export function catalogueContent(catalogues,{kind='all',selected=null,filter='',side='face'}={}){
 const tabs='<nav class="folio-library-tabs" aria-label="Колоды карт">'+[['all','Все карты'],...deckDefinitions].map(([id,name])=>
  '<button class="folio-utility" data-action="deckKind" data-deck="'+id+'" aria-pressed="'+(kind===id)+'">'+name+'</button>').join('')+'</nav>';
 const header='<header class="folio-library-top"><button class="folio-utility" aria-label="Назад" data-action="'+(selected?'deckBackToList':'deckHome')+'">← <span>Назад</span></button><h2>'+(kind==='all'?'Все карты':DECK_NAMES[kind])+'</h2><button class="folio-utility folio-x" data-action="close" aria-label="Закрыть">×</button></header>';
 if(!selected){
  // Returning from a card reopens the spread that contains it.
  const start=Number(globalThis.document?.querySelector('#dialog[open] .folio-reading')?.dataset.index)||0;
  return '<div class="folio-index">'+header+tabs+'<label class="folio-search"><span aria-hidden="true">⌕</span><input type="search" data-deck-search aria-label="Поиск карт" placeholder="Найти карту" value="'+deckEscape(filter)+'"></label><div class="folio-index-results">'+catalogueResults(catalogues,kind,filter,start)+'</div></div>';
 }
 const {key,deck,card}=selected;
 const options=catalogueSearch(catalogues,kind,filter),i=options.findIndex(item=>item.key===key&&item.card.id===card.id);
 const step=(direction,label)=>'<button class="folio-utility" aria-label="'+(direction<0?'Предыдущая карта':'Следующая карта')+'" data-action="deckStep" data-direction="'+direction+'" '+(i<0||!options[i+direction]?'disabled':'')+'>'+label+'</button>';
 return '<div class="folio-reading" data-index="'+i+'">'+header+'<article class="folio-read-body folio-read-'+key+'"><span class="folio-read-image '+(side==='back'?'is-back':'')+'">'+(side==='back'?deckBack(key):cardArt(key,card,{scene:true}))+'</span><section class="folio-read-text"><div class="folio-number">'+deck+' · '+deckFolio(key,card)+'</div><h3>'+deckEscape(card.name)+'</h3>'+chapterDivider()+'<p>'+deckEscape(card.text)+'</p></section></article><nav class="folio-reading-controls" aria-label="Просмотр карты">'+step(-1,'←')+'<button class="folio-utility" data-action="deckFlip" aria-pressed="'+(side==='back')+'">'+(side==='back'?'Лицевая сторона':'Рубашка')+'</button>'+step(1,'→')+'</nav></div>';
}
