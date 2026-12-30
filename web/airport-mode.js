const plane='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.8 2.4a1.2 1.2 0 0 1 2.4 0l.6 6.1 8.3 5.2v2.2l-8.3-2.7-.5 5.6 2.6 2v1.7L12 21.3l-3.9 1.2v-1.7l2.6-2-.5-5.6-8.3 2.7v-2.2l8.3-5.2z"/></svg>';

export function airportModeButton(mode){
 const political=mode==='political';
 const name=political?'Политическая':'Классическая';
 return `<button class="airport-mode" data-action="airportMode" data-mode="${political?'political':'classic'}" aria-haspopup="dialog" aria-label="Аэропорт · ${name} рулетка. Выбрать режим">${plane}<span>${political?'С дебатами':'Аэропорт'}</span><i aria-hidden="true"></i></button>`;
}

export function airportModeContent(mode,online){
 function option(value,title,subtitle,description){
  return `<button data-action="chooseAirportMode" data-mode="${value}" aria-pressed="${mode===value}">
   <span class="mode-wheel" aria-hidden="true"></span>
   <span><small>${subtitle}</small><strong>${title}</strong><span>${description}</span></span>
   <i aria-hidden="true">${mode===value?'✓':''}</i>
  </button>`;
 }
 return `<section class="mode-picker" aria-label="Рулетка на всю партию">
  ${option('classic','Классическая','8 секторов','Четыре округа, Президент, два исхода суда и свободный выбор клетки.')}
  ${option('political','Политическая','4 сектора по 25%','Дебаты (до 2% голосов), выборы, Президент и обмен карты «Юрист».')}
  ${online?'<p>Выбранная рулетка действует для всех участников партии.</p>':'<button class="mode-trial" data-action="tryDebate">Попробовать дебаты <span>→</span></button>'}
 </section>`;
}
