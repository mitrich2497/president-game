// The original embossed leather plate is reused as artwork. The pointer, six
// numbers, sector states and labels are independently rendered and remain live.
export const AIRPORT_ART = './assets/collection-airport/';
const DIAL_SIZE = 640;
const DIAL_CENTER = [320, 315];
const SECTOR_RADIUS = 273;
const labelCenters = [[320,88], [480,248], [480,348], [320,543], [160,348], [170,240]];
const badgeCenters = [[319,40], [551,171], [553,449], [320,591], [81,449], [80,173]];
const labels = ['УФО', 'СФО', 'СКФО', 'ПФО', 'Президент', 'Следствие'];

function point(radius, degrees) {
 const radians = degrees * Math.PI / 180;
 return [DIAL_CENTER[0] + Math.sin(radians) * radius, DIAL_CENTER[1] - Math.cos(radians) * radius];
}

function sectorPath(index) {
 const angle = index * 60;
 const start = point(SECTOR_RADIUS, angle - 30);
 const end = point(SECTOR_RADIUS, angle + 30);
 return `M${DIAL_CENTER.join(' ')}L${start.join(' ')}A${SECTOR_RADIUS} ${SECTOR_RADIUS} 0 0 1 ${end.join(' ')}Z`;
}

const planeSilhouette = 'M320 146l5 35-1 104 4 27 32 23v5l-32-7-2 11 8 7v5l-14-4-14 4v-5l8-7-2-11-32 7v-5l32-23 4-27-1-104Z';

export function airportPlane(className = '') {
 return `<svg class="${className}" viewBox="271 141 98 223" aria-hidden="true"><path class="airport-plane-icon" d="${planeSilhouette}"/></svg>`;
}

export function airportCompass() {
 return '<svg class="airport-compass" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="24" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m40 4 6 26 20-16-16 20 26 6-26 6 16 20-20-16-6 26-6-26-20 16 16-20-26-6 26-6-16-20 20 16z" fill="currentColor" stroke="#ffe3a1" stroke-width=".8"/><path d="m40 6 1 34 33 0-33 1-1 33-1-33-33-1 33-1z" fill="#54320f"/><circle cx="40" cy="40" r="3.5" fill="#f6dd9c"/></svg>';
}

export function airportInstrument(exits) {
 return `<div class="wheel-wrap" role="img" aria-label="Колесо направлений. ${exits.map((exit, i)=>`${exit.value}. ${labels[i]}`).join(', ')}">
  <img class="airport-dial-art" src="${AIRPORT_ART}wheel-plate.webp" alt="" width="${DIAL_SIZE}" height="${DIAL_SIZE}" draggable="false">
  <div class="airport-dial-shine" aria-hidden="true"></div>
  <svg class="instrument-plate" viewBox="0 0 ${DIAL_SIZE} ${DIAL_SIZE}" aria-hidden="true">
   ${exits.map((exit, i)=>`<path class="instrument-sector" data-sector="${exit.value}" d="${sectorPath(i)}"/>`).join('')}
   ${exits.map((exit, i)=>`<text class="airport-dial-number" x="${badgeCenters[i][0]}" y="${badgeCenters[i][1]+9}" data-number="${exit.value}">${exit.value}</text>`).join('')}
  </svg>
  ${exits.map((exit, i)=>`<span class="wheel-label" aria-hidden="true" title="${exit.name}" style="left:${labelCenters[i][0]/6.4}%;top:${labelCenters[i][1]/6.4}%">${labels[i]}</span>`).join('')}
  <span class="wheel-hub" aria-hidden="true"></span>
  <span class="wheel-needle" aria-hidden="true"><svg viewBox="260 130 120 240"><defs>
   <linearGradient id="airport-needle-metal"><stop stop-color="#9e5e24"/><stop offset=".15" stop-color="#edb959"/><stop offset=".495" stop-color="#ffefbd"/><stop offset=".505" stop-color="#de9a48"/><stop offset=".88" stop-color="#a96927"/><stop offset="1" stop-color="#f9d587"/></linearGradient>
  </defs><path d="${planeSilhouette}" fill="#180d03" stroke="#180d03" stroke-width="3" opacity=".74" transform="translate(0 3)"/><path d="${planeSilhouette}" fill="url(#airport-needle-metal)" stroke="#ffe6a5" stroke-width="1.25" stroke-linejoin="round"/><path d="M320 148v199m-39-10 34-18m10 0 34 18" fill="none" stroke="#ffe9ad" stroke-opacity=".6" stroke-width="1.1"/></svg></span>
 </div>`;
}

// Two complete rotations at a readable speed. The inline angle is always the
// resolved route, including if playback is interrupted by the host WebView.
export async function spinAirportNeedle(needle,value,reduced=false){
 const degrees=(value-1)*60;
 needle.style.transform='rotate('+degrees+'deg)';
 if(reduced||document.hidden||!needle.animate)return;
 let motion,timeout;
 const stop=()=>motion?.cancel();
 try {
  motion=needle.animate([
   {transform:'rotate(0deg)'},
   {transform:'rotate('+(720+degrees)+'deg)'}
  ],{duration:2450,easing:'cubic-bezier(.16,.18,.28,1)'});
  document.addEventListener('visibilitychange',stop,{once:true});
  // An embedded browser may suspend the animation timeline without firing finish.
  await Promise.race([motion.finished,new Promise(done=>{timeout=setTimeout(done,2800);})]);
 } catch {
  // Cancellation or unavailable Web Animations support leaves the final angle.
 } finally {
  clearTimeout(timeout);
  document.removeEventListener('visibilitychange',stop);
  stop();
 }
}

export function airportDirection(exits, primary) {
 return `<div class="airport-navigation">
  ${airportInstrument(exits)}
  <div class="route-landscape"><img id="route-landscape-image" src="${AIRPORT_ART}terminal.webp" alt="" width="716" height="371" draggable="false"></div>
  <section class="airport-route-panel" aria-label="Маршрут кампании">
   <strong class="wheel-outcome" id="wheel-outcome" role="status" aria-live="polite"></strong>
   <p class="wheel-description" id="wheel-description">Колесо определит направление.</p>
   <p class="airport-route-note">Если выпадет округ, бросьте кубики.</p>
   <div id="wheel-action">${primary(airportCompass()+'<span>Определить маршрут</span>','spin')}</div>
  </section>
 </div>`;
}

export function airportArrival(primary) {
 return `<div class="airport-arrival-card">
  <picture class="airport-arrival-art">
   <source media="(max-width:700px) and (orientation:portrait)" srcset="${AIRPORT_ART}transfer-portrait.webp">
   <img src="${AIRPORT_ART}transfer-wide.webp" alt="" width="1012" height="344" draggable="false">
  </picture>
  <div class="airport-arrival-copy">
   <span class="airport-arrival-crest" aria-hidden="true">${airportPlane('airport-arrival-plane')}</span>
   <span class="airport-arrival-kicker">Аэропорт</span>
   <h2>Пересадка</h2>
   <p>В начале следующего хода колесо определит направление.</p>
   ${primary('Завершить ход','end')}
  </div>
 </div>`;
}
