// Include the shared definitions once per open dialog. No extra image request.
export const engravings=`<svg class="sw-dies" width="0" height="0" aria-hidden="true">
 <defs>
  <linearGradient id="sw-brass" x2="0.12" y2="1"><stop stop-color="#fffadf"/><stop offset=".35" stop-color="#ffdc78"/><stop offset=".7" stop-color="#dda043"/><stop offset="1" stop-color="#ffdf94"/></linearGradient>
  <g id="sw-coin" stroke="#653709" stroke-width="1.15" fill="url(#sw-brass)">
   <path d="M1 4v4a10 3.25 0 0 0 20 0V4"/><ellipse cx="11" cy="4" rx="10" ry="3.25"/>
   <ellipse cx="11" cy="4" rx="7.6" ry="2" fill="none" stroke="#b57f26" stroke-width=".75"/>
  </g>
  <g id="sw-bank">
   <use href="#sw-coin" x="17" y="13"/><use href="#sw-coin" x="17" y="8"/><use href="#sw-coin" x="17" y="3"/>
   <use href="#sw-coin" x="2" y="18"/><use href="#sw-coin" x="2" y="13"/>
  </g>
  <g id="sw-votes" fill="url(#sw-brass)" stroke="#643b13" stroke-width=".9">
   <circle cx="7" cy="12" r="4.3"/><circle cx="33" cy="12" r="4.3"/>
   <path d="M1 26v-4a6.3 6.3 0 0 1 11-4L10 26Zm38 0v-4a6.3 6.3 0 0 0-11-4l2 8Z"/>
   <circle cx="20" cy="8" r="6.1"/><path d="M11 29v-5a9 9 0 0 1 18 0v5Z"/>
  </g>
  <path id="sw-laurel" fill="url(#sw-brass)" stroke="#78400b" stroke-width=".8" d="M37 99Q0 73 11 19Q2 73 37 99ZM11 25Q9 9 23 0Q20 16 11 25ZM10 45Q0 32 5 17Q12 28 10 45ZM10 47Q11 29 24 22Q20 38 10 47ZM13 61Q1 55 0 39Q13 49 13 61ZM15 63Q13 46 23 39Q24 52 15 63ZM20 77Q5 73 2 58Q16 65 20 77ZM22 76Q16 65 25 54Q30 68 22 76ZM35 95Q17 94 9 77Q26 83 35 95ZM35 93Q23 82 32 70Q40 81 35 93Z"/>
 </defs>
</svg>`;
export const coinOrVote=type=>`<svg class="sw-engraving" viewBox="0 0 40 32" aria-hidden="true"><use href="#sw-${type}"/></svg>`;
