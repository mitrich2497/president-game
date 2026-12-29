import {sourceLink} from './source-link.js';
import {PERSONAS} from './engine.js';
import {CANDIDATE_ORDER,NOMINATION_COPY} from './nomination-copy.js';
import {visualMotionAllowed} from './visual-director.js';

const paths={
 back:'M14 5l-7 7 7 7M7 12h14',next:'M9 4l8 8-8 8',expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
 book:'M12 6C9 4 5 4 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',link:'M5 19 18 6M6 6h12v12',
 dossier:'M3 5h8l2 3h8v12H3zM6 11h12M6 15h8',
 archive:'M3 9 12 3l9 6ZM5 12v5m4-5v5m6-5v5m4-5v5M3 20h18',
 quill:'M3 21 16 8m-9 9 2-9Q13 1 22 2l-4 10-4 .5L13 16Z',
};
const icon=s=>'<svg aria-hidden="true" class="icon i-'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[s]+'"/></svg>';
const rule='<i class="rule"></i>';
const curl='<svg viewBox="0 0 86 22" fill="currentColor" class="curl"><path d="M84 9C64 8 55 18 26 12L2 10l24-1C58 12 59 3 84 9ZM68 7C61-1 48 9 40 7c9 5 21-1 28 0ZM76 12C62 20 52 15 44 14c22 9 31 5 32-2Zm7-3C77 6 76 1 70 1c8 2 3 9 13 8Z"/><circle cx="40" cy="5" r="1.7"/></svg>';
const corner='<svg viewBox="0 0 100 100" class="corner" aria-hidden="true"><g fill="currentColor"><path d="M1 83V30Q29 28 30 1h53L34 4Q31 31 4 34ZM5 29V6h23Q26 26 5 29zm3-3Q21 23 25 9H8Z"/><path  d="M10 44C5 32 41 39 40 6c4 11 1 17-4 22C58 6 46 7 70 10c-21 0-19 15-35 22 11-2 17 2 25-6q-8 13-27 11Q18 36 10 44m18-1C44 58 57 37 43 40c8 2 3 9-15 3Z"/><circle cx="12" cy="13" r="2"/><path d="m43 43 24 24-19-24z"/></g></svg>';

function rosette(polar){
const bar=(n,body)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+')">'+body+'</g>').join('');
const circle=(r,w=.5)=>'<circle r="'+r+'" stroke-width="'+w+'"/>';
return '<svg class="rosette" viewBox="-101 -101 202 202" stroke="currentColor" fill="none" stroke-width=".58">'+circle(97)+circle(94)+circle(80,1.3)+circle(76)+circle(63)+bar(120,'<path d="M0 -93V-89"/>')+bar(24,'<path d="M0 -94V-81"/>')+(polar?bar(8,'<path d="M-10 -25 0 -89 10 -25 0 -4Z M0 -25 0 -86 M-10 -25 0 -25 10 -25"/><path fill="currentColor" d="M0 -25V-89L-10 -25Z"/>')+bar(8,'<path d="M-4 -28 0 -54 4 -28Z" transform="rotate(22.5)"/>')+circle(21)+circle(17):bar(18,'<ellipse rx="11" ry="33" cy="-41"/><path d="M0 -10Q-36 -34 0 -76Q22 -28 0 -12Z"/>')+bar(45,'<path d="M0 -95C-18 -89 -15 -73 0 -67"/>')+circle(43))+'</svg>';
}

// These files are deliberately outside the launch bundle. A failed request can
// be retried on the next visit without reloading or abandoning a network room.
const edition='3';
let bookFiles;
async function loadBook(){
 const read=async(file)=>{
  const response=await fetch('./history-'+file+'?v='+edition,{signal:globalThis.AbortSignal?.timeout?.(10000)});
  if(!response.ok)throw new Error('History unavailable');
  return file.endsWith('json')?response.json():response.text();
 };
 bookFiles??=Promise.all([read('chapters.json'),read('book.css')]).catch(error=>{bookFiles=null;throw error;});
 return bookFiles;
}
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const effects={
 catherine:'В колоде «Чёрный лебедь» цена и награда удваиваются. Штрафы остаются прежними.',
 kolchak:'Если сумма на кубиках меньше шести, можно удвоить число шагов.',
 anna:'На «Инфраструктуре» уберите по чужому объекту в одном или двух своих городах.',
 lenin:'Встреча с президентом не отнимает ход. Из-под следствия можно выйти бесплатно.',
 khrushchev:'Два иска к разным соперникам. Издержки только за первый проигрыш. Следствие прерывает серию.',
 milyukov:'Передайте «Чёрного лебедя» сопернику. Вкладывать ли деньги, решает он.',
 witte:'Уберите чужой объект у себя, затем можете бесплатно поставить свой у соперника.'
};
const art=(id,chapter)=>'./assets/history/'+id+(chapter==null?'.webp':'-'+chapter+'.webp?v='+edition);
const num=n=>String(n).padStart(2,'0');
const years=(profile,index)=>profile.entries.map(({year,caption},i)=>
 `<button class="date${i===index?' active':''}" data-date="${i}" aria-pressed="${i===index}" aria-controls="episode"><strong>${year}</strong><span class="pin"></span><span class="what">${safe(caption)}</span></button>`
).join('');
function leaf(id,profile,index,online){
 const item=profile.entries[index],n=CANDIDATE_ORDER.indexOf(id);
 return `<div class="paper"></div><div class="contents">
  <nav aria-label="Главы истории">${years(profile,index)}</nav>
  <h3 id="episode" aria-live="polite">${safe(item.headline)}</h3>
  <div class="etch"><img src="${art(id,index)}" alt=""></div>
  <p class="paragraph">${safe(item.story)}</p>
  <div class="skill">${rosette(['kolchak','nicholas','trotsky','kirov'].includes(id))}
    <div class="circle"><i style="background-position:${(n%4)*100/3}% ${Math.floor(n/4)*100/3}%"></i></div>
    <div class="skill-text"><div class="label">Игровая способность</div>
     <h4>${PERSONAS[id].style}</h4><p>${safe(effects[id]||NOMINATION_COPY[id].rule)}</p>
    </div>
  </div>
  <div class="source">${sourceLink(safe(item.url),icon(id==='kolchak'?'book':'archive')+safe(item.source),{arrow:icon('link')})}
    ${online?'':'<b></b><button data-dossier>'+icon('dossier')+'Досье'+icon('link')+'</button>'}
  </div></div>`;
}
function portrait(id,profile){
 return `<img class="cover" src="${art(id)}" alt="">${visualMotionAllowed()?'<div class="weather" aria-hidden="true"></div>':''}
  <div class="metal">${corner.repeat(4)}</div>
  <div class="caption"><div class="eyebrow">${rule}${safe(profile.office)}${rule}</div>
  <h1>${PERSONAS[id].name}</h1><div class="lifespan">${safe(profile.life)}</div></div>`;
}

// Animate the paper only. Never let the previous page take focus or swallow
// another click while the new page is already usable.
function turn(page,direction){
 if(!visualMotionAllowed()||!page.animate)return;
 const fold=document.createElement('div');
 fold.className='fold';fold.ariaHidden='true';
 page.append(fold);
 const stop=direction>0?-1:1;
 const anim=fold.animate([0,.2,.6,.9,1].map((t,i)=>({
  offset:t,opacity:[0,.88,.95,.63,0][i],
  transform:'translateX('+stop*(t-.5)*110+'%) skewX('+stop*[0,3,5,2,0][i]+'deg) scaleX('+stop+')'
 })),{duration:460,easing:'cubic-bezier(.24,.04,.18,1)'});
 anim.oncancel=anim.onfinish=()=>fold.remove();
 page.querySelector('.contents').animate([{opacity:.15,transform:'translateX('+(-stop*3)+'%)'},{opacity:1,transform:'none'}],{duration:335,easing:'ease-out'});
}

export function showHistory(dialog,initial,{online,preview,play,fullscreen,dossier,fallback}){
 const host=document.createElement('div');
 host.className='history-volume';
 host.toggleAttribute('data-vk',document.body.classList.contains('vk-launch'));
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<button autofocus style="font:600 18px Golos,sans-serif;border:none;background:#05251e;color:#fff1bc;cursor:pointer;width:100%;height:100%" data-back>Открываем книгу…<br><br>К бюллетеню</button>';
 dialog.replaceChildren(host);
 dialog.setAttribute('aria-label','История кандидата');
 dialog.showModal();
 let id=initial,index,records,start;
 const controller=new AbortController(),options={signal:controller.signal};
 const alive=()=>dialog.open&&host.isConnected;
 const close=()=>{
  if(dialog.open&&host.isConnected)return;
  controller.abort();host.remove();
 };
 dialog.addEventListener('close',close,options);
 const select=selector=>root.querySelector(selector);
 const back=()=>{
  dialog.close();
  [...document.querySelectorAll('.nomination .nom-sheet-history')].find(button=>button.getClientRects().length)?.focus({preventScroll:true});
 };
 function sync(){
  const control=select('.full');
  if(!control)return;
  const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
  control.setAttribute('aria-pressed',String(active));
  control.setAttribute('aria-label',active?'Выйти из полноэкранного режима':'На весь экран');
 }
 function render(changed,direction=0){
  const profile=records[id],pos=CANDIDATE_ORDER.indexOf(id);
  if(changed){
   const reader=select('.reader');
   // Two ballot themes use class names reserved by the book controls.
   reader.className="reader "+id+" "+(['kerensky','lenin'].includes(id)?'':NOMINATION_COPY[id].theme);
   reader.dataset.persona=id;
   select('.art').innerHTML=portrait(id,profile);
   select('.side strong').textContent=num(pos+1);
   dialog.setAttribute('aria-label','История кандидата · '+PERSONAS[id].name);
  }
  const page=select('article');
  page.dataset.chapter=index;
  page.innerHTML=leaf(id,profile,index,online);
  if(direction)turn(page,direction);
  play();
 }
 function step(delta){
  const order=CANDIDATE_ORDER;
  id=order[(order.indexOf(id)+delta+order.length)%order.length];
  index=records[id].chapter;
  render(true,delta);
  preview(id);
 }
 function chapter(n,direction=n-index){
  if(!records[id].entries[n]||n===index)return;
  index=n;render(false,direction);
  select('.active').focus({preventScroll:true});
 }
 root.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||!alive())return;
  if(button.hasAttribute('data-back'))return back();
  if(button.dataset.date!=null)chapter(Number(button.dataset.date));
  else if(button.dataset.step)step(Number(button.dataset.step));
  else if(button.hasAttribute('data-dossier')&&!online)dossier(id);
  else if(button.classList.contains('full'))fullscreen.toggle();
 });
 root.addEventListener('keydown',e=>{
  if(!records||e.altKey||e.metaKey||e.ctrlKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();
  const delta=e.key==='ArrowRight'?1:-1;
  if(e.target.closest('nav'))chapter((index+delta+3)%3,delta);
  else step(delta);
 });
 root.addEventListener('touchstart',e=>{
  const touch=e.touches[0];
  start=records&&e.touches.length===1&&e.target.closest('.book')?{touch,page:!!e.target.closest('article')}:null;
 },{passive:true});
 root.addEventListener('touchcancel',()=>{start=null;});
 root.addEventListener('touchend',e=>{
  if(!start)return;
  const {touch,page}=start,end=e.changedTouches[0];start=null;
  if(!end||end.identifier!==touch.identifier)return;
  const dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY;
  if(Math.abs(dx)<44||Math.abs(dx)<Math.abs(dy)*1.5)return;
  e.preventDefault();
  const delta=dx<0?1:-1;
  if(page)chapter((index+delta+3)%3,delta);else step(delta);
 },{passive:false});
 for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync,options);
 loadBook().then(([data,css])=>{
  if(!alive())return;
  records=data;index=data[id].chapter;
  root.innerHTML=`<style>${css}</style><div class="reader" tabindex="-1">
   <header><button class="back" data-back aria-label="К бюллетеню">${icon('back')}<span>К бюллетеню</span></button>
    <h2>${curl}История кандидата${curl}</h2>
    <span class="side"><strong></strong> / ${CANDIDATE_ORDER.length}<i></i><button class="full">${icon('expand')}</button></span>
   </header>
   <main><div class="book"><div class="art"></div><article></article></div>
   <button class="prev arrow" data-step="-1" aria-label="Предыдущий кандидат">${icon('next')}</button>
   <button class="forward arrow" data-step="1" aria-label="Следующий кандидат">${icon('next')}</button>
   </main></div>`;
  render(true);sync();select('.reader').focus({preventScroll:true});
 }).catch(()=>{if(alive())fallback();});
}
