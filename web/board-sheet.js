import {TILES} from './data.js';

// Keep the coordinates shared by the SVG and its production artwork.
// Four pixels of repeated edge protect neighbouring cells at small zooms.
export const boardSheet='./assets/compact/board-tiles/cells-v1.webp';
export const pitch=256, border=4, side=pitch-2*border;
export const tileArt=tile=>tile.kind==='city'?'city-'+tile.n:'tile-'+tile.kind;
const columns=6;
const names=[...new Set(TILES.filter(tile=>tile.kind!=='start').map(tileArt))].sort();
export const sheetWidth=columns*pitch, sheetHeight=Math.ceil(names.length/columns)*pitch;
export const slots=new Map(names.map((name,i)=>[name,{
 left:(i%columns)*pitch,top:Math.floor(i/columns)*pitch
}]));
