// The tray height is the space left by the title, player summary and commands.
// Measure complete rows, including wrapped names, rather than clipping the list.
const compact='(max-width:760px), (max-width:1100px) and (max-height:560px)';
const paged={
 'candidate-dialog':'.holdings','overview-dialog':'.standings','news-journal-dialog':'.news-journal-records',
 'chronicle-dialog':'.chronicle-list','infrastructure-dialog':'.infra-targets',
 'collection-dialog':'.token-collection','scenarios-dialog':'.demo-list'
};
let active;
function actionButton(label,action){
 const button=document.createElement('button');
 button.type='button';button.className='ledger-button';button.dataset.action=action;button.textContent=label;
 return button;
}
function makePager(){
 const nav=document.createElement('nav');
 nav.className='ledger-nav';nav.setAttribute('aria-label','Страницы списка');
 nav.innerHTML='<button type="button" aria-label="Предыдущая страница" data-step="-1">‹ <span>Назад</span></button><output aria-live="polite"></output><button type="button" aria-label="Следующая страница" data-step="1"><span>Далее</span> ›</button>';
 return nav;
}
export function fitTablePanel(dialog){
 active?.disconnect();active=null;
 const panel=dialog.querySelector('.modal-body'),id=Object.keys(paged).find(x=>panel?.classList.contains(x));
 if(!id)return;
 const list=panel.querySelector(paged[id]);
 if(!list)return;
 panel.classList.add('ledger');
 if(id==='collection-dialog'){
  const group=document.createElement('section');group.className='heraldry';
  group.append(panel.querySelector('.collection-caption'),panel.querySelector('.emblem-collection'));list.append(group);
 }
 if(id==='infrastructure-dialog'){
  const preview=panel.querySelector('.infra-preview');
  const mode=panel.querySelector('.infra-tabs [aria-pressed=true]').dataset.mode;
  // A separate confirmation step keeps the price and the action together.
  if(preview.querySelector('.infra-confirm')){
   panel.classList.add('infra-review');
   const back=actionButton('‹ Выбрать другой город','infraMode');back.dataset.mode=mode;back.classList.add('infra-back');
   preview.prepend(back);
  }
  list.before(list.querySelector('h3'));
 }
 const rows=[...list.children],tray=document.createElement('div'),nav=makePager();
 tray.className='ledger-tray';list.before(tray);tray.append(list,nav);
 const [prev,next]=nav.querySelectorAll('button'),counter=nav.querySelector('output');
 let pages=[],index=0,anchor=rows.find(x=>x.classList.contains('selected'))||rows[0];
 function show(page,animate=false){
  index=Math.max(0,Math.min(pages.length-1,page));
  const visible=pages[index]||[];anchor=visible[0];
  rows.forEach(el=>{el.hidden=!visible.includes(el)});
  prev.disabled=index===0;next.disabled=index>=pages.length-1;
  nav.hidden=pages.length<2;
  counter.textContent=(index+1)+' / '+pages.length;
  if(animate&&list.animate&&!document.body.classList.contains('reduce-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   list.animate([{opacity:.55,transform:'translateX(5px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'});
 }
 function measure(){
  if(!dialog.open||!panel.isConnected)return;
  rows.forEach(el=>{el.hidden=false});
  nav.hidden=true;
  // A desktop tray participates in pagination only when its CSS assigns a real box.
  if(!tray.clientHeight||(!matchMedia(compact).matches&&!panel.matches('.overview-dialog,.candidate-dialog,.chronicle-dialog,.news-journal-dialog,.infrastructure-dialog')))return;
  const gap=parseFloat(getComputedStyle(list).rowGap)||0;
  const total=list.getBoundingClientRect().height;
  if(total<=tray.clientHeight+1)return;
  nav.hidden=false;
  const available=tray.clientHeight-nav.offsetHeight-6;
  pages=[];let used=0,group=[];
  const sizes=rows.map(el=>el.offsetHeight);
  for(let i=0;i<rows.length;i++){
   const height=sizes[i];
   if(used+height>available&&group.length){pages.push(group);group=[];used=0}
   group.push(rows[i]);used+=height+gap;
  }
  if(group.length)pages.push(group);
  show(pages.findIndex(page=>page.includes(anchor)));
 }
 nav.addEventListener('click',event=>{
  const button=event.target.closest('button[data-step]');
  if(button&&!button.disabled)show(index+Number(button.dataset.step),true);
 });
 const observer=new ResizeObserver(measure);observer.observe(tray);
 active=observer;
 measure();
 document.fonts?.ready.then(()=>{if(active===observer)measure()});
}
