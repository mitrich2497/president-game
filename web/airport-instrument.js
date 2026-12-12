// The instrument and its six equal sectors remain live, aligned with the game's outcomes.
export const INSTRUMENT_LABELS=[[50,19],[76,35],[76,66],[50,80],[24,66],[24,35]];

export function airportInstrument(){
 const point=(r,a)=>[250+Math.sin(a*Math.PI/180)*r,250-Math.cos(a*Math.PI/180)*r];
 const colors=['#8b6035','#245459','#73383b','#355944','#2b4662','#483751'];
 return `<svg class="instrument-plate" viewBox="0 0 500 500" aria-hidden="true"><defs>
 <linearGradient id="instrument-gold" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff5c3"/><stop offset=".22" stop-color="#a3773a"/><stop offset=".45" stop-color="#ffe2a1"/><stop offset=".7" stop-color="#a67239"/><stop offset="1" stop-color="#eac98c"/></linearGradient>
 <radialGradient id="instrument-shade"><stop stop-color="#0a1c17" stop-opacity=".85"/><stop offset=".58" stop-color="#0a1c17" stop-opacity="0"/><stop offset="1" stop-color="#080907" stop-opacity=".36"/></radialGradient>
 </defs><circle cx="250" cy="250" r="247" fill="#141d16" stroke="#997447" stroke-width="4"/><circle cx="250" cy="250" r="240" fill="none" stroke="url(#instrument-gold)" stroke-width="10"/>
 ${colors.map((color,i)=>{const a=point(227,i*60-30),b=point(227,i*60+30);return `<path class="instrument-sector" data-sector="${i+1}" d="M250 250L${a}A227 227 0 0 1 ${b}Z" fill="${color}" stroke="#cda568" stroke-width="1.5"/>`;}).join('')}
 <circle cx="250" cy="250" r="226" fill="url(#instrument-shade)" pointer-events="none"/>
 <circle cx="250" cy="250" r="234" fill="none" stroke="#e9c27b" stroke-width="1"/>
 ${Array.from({length:120},(_,i)=>{const a=point(i%5===0?227:230,i*3),b=point(234,i*3);return `<path d="M${a}L${b}" stroke="#fae3a6" stroke-width="${i%5===0?1.4:.6}" opacity=".72"/>`;}).join('')}
 ${colors.map((_,i)=>{const [x,y]=point(229,i*60);return `<g transform="translate(${x} ${y})"><circle r="19" fill="#09231d" stroke="url(#instrument-gold)" stroke-width="2.5"/><circle r="16" fill="none" stroke="#e8c48466"/><text text-anchor="middle" y="7" font-family="Georgia,serif" font-size="24" font-weight="600" fill="#ffebba">${i+1}</text></g>`;}).join('')}
 <circle cx="250" cy="250" r="55" fill="#071d17" stroke="url(#instrument-gold)" stroke-width="6"/><circle cx="250" cy="250" r="48" fill="none" stroke="#c69951" stroke-width="1"/>
 </svg>`;
}
