const icons={
 back:'<path d="M21 12H3m8 8-8-8 8-8"/>',
 next:'<path d="m9 19 7-7-7-7"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 group:'<circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4a3.5 3.5 0 0 1 0 6.5m2 3a6 6 0 0 1 4 6V21"/>',
 person:'<circle cx="12" cy="7" r="4"/><path d="M4.5 21v-1a7.5 6.5 0 0 1 15 0v1"/>',
 cpu:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>',
 book:'<path d="M2 4q6-1.5 10 2 4-3.5 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15"/>',
 check:'<path d="m3.3 12.2 5.4 5.5L21 5" stroke-width="2.7"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M10.8 11H12v5m-1.6 0h3.2M12 7v.5" stroke-width="2"/>',
 arrow:'<path d="M2 12h19m-6-6 6 6-6 6"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5zM12 1v3m0 16v3M1 12h3m16 0h3"/>',
};
export const startIcon=(name)=>'<svg viewBox="0 0 24 24" class="i i-'+name+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[name]+'</svg>';
export const sprig='<svg class="sprig" aria-hidden="true" viewBox="0 0 61 24" fill="currentColor"><path d="M0 13Q36 9 60 19Q41 15 0 13M40 11Q29 5 24 0Q35 2 40 11M29 10Q18 7 9 2Q20 2 29 10M50 14Q41 7 39 1Q48 5 50 14M50 16Q38 16 28 21Q37 22 50 16M38 14Q28 13 17 17Q30 19 38 14M54 16Q57 11 52 6Q52 10 54 16M54 18Q44 19 41 23Q50 22 54 18"/></svg>';
export const startFrame='<span class="corners" aria-hidden="true">'+[0,1,2,3].map(n=>'<svg class="corner" viewBox="0 0 80 80" fill="none" stroke="currentColor"><path d="M0 80V0H80M5 70V24Q20 23 24 5H70M0 31Q25 30 31 0M0 6Q9 9 6 18Q19 11 17 5Z" /><path fill="currentColor" stroke="none" d="M0 0h7L0 7zm10 24q6-5 7-12q5-1 7-5q1 10-14 17M32 6l22 4H30L17 23zM6 32l4 22V30l13-13zM20 20l12-3-7 8-8 7z"/></svg>').join("")+'</span>';
