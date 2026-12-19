// The development server uses the source art. Release builds also include
// smaller versions for the board and avatar slots, created by build-art.mjs.
export const builtArt=typeof __COMPACT_ART__!=='undefined'&&__COMPACT_ART__;
export const narrowMenu='(max-width: 700px)';
export const menuImage='./assets/reference-v30/menu-panorama.png';
export const arrivalScenes=['federal/ufo','federal/sfo','federal/skfo','federal/pfo',
 'edition/president','edition/court','edition/court','edition/travel'].map(scene=>'./assets/'+scene+'.webp');
export function compactArt(url){
 return builtArt?url.replace('./assets/','./assets/compact/'):url;
}
