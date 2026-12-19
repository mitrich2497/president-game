import {SWAN, LAWYERS, CITY_BY_ID, money, cityVotes, lapIncome, infrastructureLimit} from './engine.js';

// The ballot is a print, not a game state. Draw labelled examples directly from
// the catalogue. Never roll dice or inspect a participant's real hand here.
const debates=SWAN.find(card=>card.id==='debates');
const blizzard=SWAN.find(card=>card.id==='blizzard').penalty;
const example=persona=>({players:[{persona}],current:0});
const gold='var(--accent)',ink='var(--ink)',paper='var(--bg)';
const line=(d,color=gold,width=1.5,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${extra}/>`;
const dot=(x,y,r=2,color=gold)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const group=(x,y,body,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const stage=body=>`<g class="step">${body}</g>`;
const type=(x,y,value,size=14,color=ink,weight=580)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${value}</text>`;
const number=(x,y,value,size=23,color=gold)=>type(x,y,value,size,color,740);
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const arrow=(x,y,w=42)=>group(x,y,line('M0 0H'+w,gold,1.6)+`<path d="M${w-10} -4.8l14 4.8-14 4.8 3-4.8Z" fill="${gold}"/>`+dot(0,0,2.4));
const divide=()=>line('M160 5v21m0 18v21',gold,1,'opacity=".55"')+'<path d="M160 30l4 5-4 5-4-5Z" fill="var(--accent)"/>';
// Same sheet across eras. Keep the numbers as type so scale, contrast and
// arithmetic never depend on the resolution of the miniature paintings.
const pieces=['purse','fortune','support','scales','office','red','blue','swan',
 'moscow','train','letter','legal','north','bridge','castle','shield'];
function piece(name,x,y,size){
 const slot=pieces.indexOf(name);
 return `<svg class="mini" overflow="hidden" x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" viewBox="${slot%4*112} ${Math.floor(slot/4)*112} 112 112"><image width="448" height="448" href="./assets/nomination/miniatures.webp"/></svg>`;
}
function die(x,y,n,angle){
 const face='<rect x="-16" y="-16" width="32" height="32" rx="6"';
 return group(x,y,`<g transform="rotate(${angle})">`
  +face+' fill="#84613a" transform="translate(0 3)"/>'+face+' fill="url(#ivory)" stroke="#ffedbc"/>'
  +'<rect x="-13.8" y="-13.8" width="27.6" height="27.6" rx="4" fill="none" stroke="#ad8955" opacity=".6"/>'
  +dot(-7,-7,3,paper)+dot(7,7,3,paper)+(n===3?dot(0,0,3,paper):'')+'</g>');
}
function budgetComparison(base,extra=false){
 const half=(x,factor)=>group(x,0,piece(factor===1?'purse':'fortune',-51,factor===1?41:35,factor===1?32:44)
  +number(14,32,money(base*factor),17.8,factor===1?ink:gold)
  +type(14,53,extra?'+'+debates.votes*factor+'% голосов':factor===1?'Обычно':'Со Сталиным',13.5));
 return stage(half(74,1))+stage(arrow(145,35,27))+stage(half(244,2));
}
function infrastructure(first,second){
 const mixed=first!==second;
 const result=(x,sign,where)=>stage(piece('office',x-48,34,41)
  +piece(sign==='−'?'red':'blue',x-30,44,25)
  +number(x+22,32,sign+'1',25)+type(x+22,52,where,13.2));
 return result(74,first,mixed?'У себя':'1-й город')
  +stage(mixed?arrow(143,35,30):divide())
  +result(244,second,mixed?'У соперника':'2-й город');
}
function route(){
 const path='M83 35H113C140 35 132 16 153 16H198M113 35C140 35 132 54 153 54H198';
 return '<defs><linearGradient id="ivory" x2=".7" y2="1"><stop stop-color="#fffadf"/><stop stop-color="#edcf91" offset="1"/></linearGradient></defs>'
  +stage(die(22,33,2,-9)+die(60,33,3,8))
  +stage(line(path,gold,1.8,'stroke-dasharray="4 4"')+dot(113,35,4)+dot(198,16,3.8)+dot(198,54,3.8)+type(162,40,'или',14))
  +stage(number(259,23,'5 шагов',20,ink)+number(259,61,'10 шагов',20));
}
function siberia(){
 const value=(level,hero)=>cityVotes(example(hero),19,0,level);
 const row=(y,label,level)=>{
  const base=value(level,null),v=value(level,'elizabeth');
  return stage(type(53,y+5,label,14)+number(129,y+6,base+'%',17,ink)+arrow(157,y,24)
    +repeat(v,i=>`<rect x="${197+i*12}" y="${y-8}" width="9" height="16" rx="1" fill="${gold}" opacity="${i>=base?1:.5}"/>`)+number(295,y+7,v+'%',19));
 };
 return row(18,'Без штаба','base')+row(52,'Со штабом','headquarters');
}
function railway(){
 const cost=CITY_BY_ID[1].regional_office_cost_million_rub;
 return stage(piece('moscow',49,24,43)+type(49,62,'Москва'))
  +stage(line('M83 31H232M83 35H232',gold,1.3)+line('M85 33H231',gold,9,'stroke-dasharray="2 6" opacity=".58"')+number(158,62,money(cost),16)+piece('train',159,17.4,47))
  +stage(piece('office',274,24,43)+type(274,62,'Отделение'));
}
function handoff(lawsuit){
 return stage(piece(lawsuit?'legal':'swan',45,24,42)+type(46,62,lawsuit?'Замена':'Ваша карта'))
  +stage(arrow(90,25,42)+arrow(188,25,42)+piece(lawsuit?'scales':'letter',160,24,42)+type(160,62,lawsuit?'Ваш иск':'Передача',14,gold))
  +stage(piece('red',273,24,42)+type(273,62,'Соперник'));
}
function capture(){
 const row=(y,title,hero)=>{
  const n=infrastructureLimit(example(hero));
  return stage(type(48,y+5,title)+repeat(n,i=>piece('office',119+i*30,y,25))+number(224,y+6,n,18,hero?gold:ink));
 };
 return row(18,'Обычно',null)+row(52,'Троцкий','trotsky')+stage(arrow(243,51,20)+piece('moscow',294,34,50));
}
function lap(){
 const income=persona=>lapIncome(example(persona));
 const base=income(null),total=income('brezhnev');
 return stage(piece('fortune',20,35,48)+number(84,36,money(base),17,ink)+type(85,55,'За круг',13.4))
 +stage(number(178,36,'+'+(total-base)+' млн',17)+type(176,55,'Бонус',13.4))
 +stage(number(275,36,money(total),17.4)+type(275,55,'Итого',13.4)
  +line('M48 13H298',ink,5,'opacity=".28"')+line('M48 13H214',ink,5)+line('M219 13H298',gold,5));
}
function northWest(){
 const city=(x,name,landmark)=>stage(piece(landmark,x,24,42)+piece('shield',x+20,34,19)
  +type(x,62,name,name.length>12?12.4:12.8));
 return city(45,'Архангельск','north')+city(158,'Санкт-Петербург','bridge')+city(274,'Калининград','castle');
}
function doubleLawsuit(){
 return stage(piece('red',48,24,42)+type(48,62,'Соперник 1'))
  +stage(arrow(86,24,39)+piece('scales',160,24,43)+number(160,63,'2 иска',17)
   +group(320,0,'<g transform="scale(-1 1)">'+arrow(86,24,39)+'</g>'))
  +stage(piece('blue',272,24,42)+type(272,62,'Соперник 2'));
}
const designs={
 catherine:()=>budgetComparison(debates.cost,true),
 elizabeth:siberia,
 catherine_i:()=>stage(piece('fortune',19,35,46)+number(91,34,'+'+money(blizzard.cash),17.2)+type(90,53,'В бюджет',13.5))
  +stage(type(164,40,'или',14.5,ink,600))
  +stage(piece('support',216,35,43)+number(277,34,'+'+blizzard.votes+'%',23)+type(277,53,'Голосов',13.5)),
 anna:()=>infrastructure('−','−'),
 nicholas:railway,
 milyukov:()=>handoff(false),
 witte:()=>infrastructure('−','+'),
 stolypin:()=>infrastructure('+','+'),
 lenin:()=>stage(piece('moscow',25,34,43)+number(102,32,'Без паузы',18)+type(102,52,'Президент',13.5))
  +divide()+stage(piece('scales',191,34,44)+number(268,32,'0 ₽',24)+type(268,52,'За выход',13.5)),
 kolchak:route,
 kerensky:()=>handoff(true),
 trotsky:capture,
 brezhnev:lap,
 stalin:()=>budgetComparison(LAWYERS.find(c=>c.id==='clean').amount),
 khrushchev:doubleLawsuit,
 kirov:northWest
};
export function candidateDiagram(id){
 if(!Object.hasOwn(designs,id))return '';
 return `<svg class="graphic" data-diagram="${id}" viewBox="0 0 320 70" text-anchor="middle" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${designs[id]()}</svg>`;
}
