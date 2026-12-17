// Three struck-brass marks at a common scale. Text and vote values remain
// live HTML. A single icon can also be used in the city atlas.
const dies={
 base:'M32 5l2 5 5 .4-4 3.2 1.4 5L32 16l-4.4 2.6 1.4-5-4-3.2 5-.4Z M27 26a5 5 0 1 0 10 0 5 5 0 1 0-10 0M14 30a4 4 0 1 0 8 0 4 4 0 1 0-8 0M42 30a4 4 0 1 0 8 0 4 4 0 1 0-8 0M22 44q0-10 10-10t10 10ZM10 44q0-8 8-8l3 1-2 7ZM54 44q0-8-8-8l-3 1 2 7Z',
 headquarters:'M11 45v-3h42v3ZM14 40v-2h36v2ZM13 20l19-9 19 9v2H13ZM16 24h6l-1 3v9h-4v-9ZM25 24h6l-1 3v9h-4v-9ZM34 24h6l-1 3v9h-4v-9ZM43 24h6l-1 3v9h-4v-9Z M31 11V2h2v1q4-2 9 0v5q-5-2-9 0v3Z',
 regional_office:'M5 45v-3h54v3ZM8 40V26h12v3h-2v11h-3V29h-3v11ZM56 40V26H44v3h2v11h3V29h3v11ZM21 25l11-6 11 6v2H21ZM24 20a8 8 0 0 1 16 0l-8-4ZM30 11l2-8 2 8ZM22 29h5l-1 11h-3ZM30 29h4v11h-4ZM37 29h5l-1 11h-3Z'
};
export function civicMark(id,prefix='city'){
 const code=prefix+'-'+id+'-metal';
 return `<svg class="civic-mark" viewBox="0 0 64 50" fill="none" aria-hidden="true">
 <defs><linearGradient id="${code}" x1=".2" x2=".6" y2="1">
 <stop stop-color="#ae6832"/><stop offset=".24" stop-color="#fff5c3"/><stop offset=".44" stop-color="#eabb72"/><stop offset=".65" stop-color="#fff5be"/><stop offset=".87" stop-color="#cb8540"/><stop offset="1" stop-color="#f8d383"/>
 </linearGradient></defs>
 <path d="${dies[id]}" fill="#120f09" transform="translate(0 1.6)" stroke="#07110d" stroke-width="1.25"/>
 <path d="${dies[id]}" fill="url(#${code})" stroke="#ffe4a0" stroke-width=".34" stroke-linejoin="round"/>
 </svg>`;
}
