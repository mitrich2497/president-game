import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {PERSONAS} from '../web/engine.js';
import {HERO_STORIES} from '../web/character-history.js';
import {CANDIDATE_ORDER} from '../web/nomination-copy.js';

const book=JSON.parse(readFileSync(new URL('../web/history-chapters.json',import.meta.url),'utf8'));
const art=new URL('../web/assets/history/',import.meta.url);

test('Every playable candidate has three dated chapters and a valid opening spread',()=>{
 assert.deepEqual(Object.keys(book).sort(),Object.keys(PERSONAS).sort());
 assert.deepEqual(new Set(CANDIDATE_ORDER),new Set(Object.keys(book)));
 for(const [id,profile] of Object.entries(book)){
  const {entries,chapter,office,life}=profile;
  assert.ok(office&&life,id);
  assert.equal(entries.length,3,id);
  assert.ok(Number.isInteger(chapter)&&entries[chapter],id);
  let previous=0;
  for(const {year,caption,headline,story,source,url} of entries){
   assert.ok(Number.isInteger(year)&&year>previous,id);
   previous=year;
   for(const text of [caption,headline,story,source])assert.ok(text.trim(),id);
   assert.equal(new URL(url).protocol,'https:',id);
  }
  assert.equal(new URL(HERO_STORIES[id].url).protocol,'https:',id);
 }
});

test('Book artwork covers every spread, with an individual portrait and one plate per chapter',()=>{
 const assets=['paper.webp'];
 for(const id of CANDIDATE_ORDER){
  assets.push(id+'.webp',...book[id].entries.map((_,i)=>id+'-'+i+'.webp'));
 }
 assert.deepEqual(readdirSync(art).filter(name=>name.endsWith('.webp')).sort(),assets.sort());
 for(const name of assets){
  const image=readFileSync(new URL(name,art));
  assert.equal(image.toString('ascii',0,4),'RIFF',name);
  assert.equal(image.toString('ascii',8,12),'WEBP',name);
  assert.equal(image.readUInt32LE(4)+8,image.length,name);
 }
});
