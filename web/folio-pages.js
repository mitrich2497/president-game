// Only the visible spread is interactive. The original buttons keep their
// existing data-action values, so server validation and card privacy are unchanged.
export function folioPages(body,label,kind='choices',start=0){
 return `<folio-pages class="fp-${kind}" data-first="${start}">${body}
  <nav class="fp-nav" aria-label="${label}">
   <button type="button" class="folio-utility" data-spread="-1" aria-label="Предыдущая страница">‹</button>
   <span role="status"></span>
   <button type="button" class="folio-utility" data-spread="1" aria-label="Следующая страница">›</button>
  </nav></folio-pages>`;
}

if(globalThis.customElements&&!customElements.get('folio-pages')){
 customElements.define('folio-pages',class extends HTMLElement{
  connectedCallback(){
   this.grid=this.firstElementChild;
   this.nav=this.lastElementChild;
   this.first=Number(this.dataset.first)||0;
   this.addEventListener('click',this);
   this.addEventListener('keydown',this);
   this.observer=new ResizeObserver(()=>this.layout());
   this.observer.observe(this);
   this.layout();
  }
  disconnectedCallback(){
   this.observer.disconnect();
   this.removeEventListener('click',this);
   this.removeEventListener('keydown',this);
  }
  handleEvent(e){
   let direction;
   if(e.type==='click')direction=Number(e.target.closest('[data-spread]')?.dataset.spread);
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')direction=e.key==='ArrowLeft'?-1:1;
   if(!direction||this.nav.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
   e.preventDefault();
   const page=Math.floor(this.first/this.capacity)+direction;
   if(page<0||page>=this.pages)return;
   this.first=page*this.capacity;
   this.layout(true);
   if(e.type==='keydown'){
    const active=this.grid.querySelector('button:not([hidden]):enabled')||this.nav.querySelector('button:enabled');
    active?.focus({preventScroll:true});
   }
  }
  layout(turningPage=false){
   const w=this.clientWidth,h=this.clientHeight;
   if(!w||!h)return;
   const focus=this.getRootNode().activeElement;
   const inNav=this.nav.contains(focus);
   // A rotation can turn a spread of three into one. Keep the candidate's
   // keyboard selection visible without ever activating an option.
   if(!turningPage&&this.grid.contains(focus)){
    const index=Array.prototype.indexOf.call(this.grid.children,focus);
    if(index>=0)this.first=index;
   }
   const library=this.classList.contains('fp-library');
   const total=this.grid.childElementCount;
   if(!total){this.nav.hidden=true;return;}
   const projects=this.classList.contains('fp-projects');
   const cols=projects?1:library?Math.min(5,Math.max(2,Math.floor(w/146))):Math.min(2,total);
   const itemHeight=projects?(w<320?107:w<485?102:118):library?126:74;
   const pagesNeeded=library||(projects&&total>3)||Math.ceil(total/cols)*itemHeight>h;
   this.nav.hidden=!pagesNeeded;
   const free=h-(pagesNeeded?this.nav.offsetHeight+6:0);
   const rows=Math.min(projects?3:total,Math.ceil(total/cols),Math.max(1,Math.floor(free/itemHeight)));
   this.capacity=rows*cols;
   this.pages=Math.ceil(total/this.capacity);
   const page=Math.floor(Math.min(Math.max(0,this.first),total-1)/this.capacity);
   const start=page*this.capacity,end=Math.min(total,start+this.capacity);
   this.grid.style.setProperty('--spread-cols',cols);
   this.grid.style.setProperty('--spread-rows',rows);
   for(const [i,el] of [...this.grid.children].entries()){
    const hidden=i<start||i>=end;
    if(hidden!==el.hidden)el.hidden=hidden;
   }
   this.nav.querySelector('[data-spread="-1"]').disabled=page===0;
   this.nav.querySelector('[data-spread="1"]').disabled=page===this.pages-1;
   if(inNav&&(this.nav.hidden||focus.disabled)){
    const next=this.nav.hidden?this.grid.querySelector('button:not([hidden]):enabled'):this.nav.querySelector('button:enabled');
    next?.focus({preventScroll:true});
   }
   const range=end===start+1?(library?'Карта ':'Вариант ')+end:(library?'Карты ':projects?'':'Варианты ')+(start+1)+'–'+end;
   const label=this.nav.querySelector('span'),text=range+' из '+total;
   if(label.textContent!==text)label.textContent=text;
  }
 });
}
