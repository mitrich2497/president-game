import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {boardSheet,side,border,slots,sheetWidth,sheetHeight} from './web/board-sheet.js';

export async function buildBoardArt(dir){
 const output=path.join(dir,boardSheet);
 await fs.mkdir(path.dirname(output),{recursive:true});
 const layers=[];
 for(const [name,position] of slots){
  const {data,info}=await sharp(path.join(dir,'assets/board-tiles',name+'.webp'))
   .resize(side,side).extend({top:border,right:border,bottom:border,left:border,extendWith:'copy'})
   .raw().toBuffer({resolveWithObject:true});
  layers.push({input:data,raw:info,...position});
 }
 await sharp({create:{width:sheetWidth,height:sheetHeight,channels:3,background:'#062e2c'}})
  .composite(layers).webp({quality:78,smartSubsample:true}).toFile(output);
}
