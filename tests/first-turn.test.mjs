import test from 'node:test';
import assert from 'node:assert/strict';
import {firstTurn,advanceLesson,lessonView} from '../web/first-turn.js';
import {getVotes,money} from '../web/engine.js';

test('practice previews the real purchase without spending, then reports the actual rent',()=>{
 const start=firstTurn();
 assert.match(lessonView(start),/aria-current="location"[^>]*>Старт</);
 const landed=advanceLesson(start),prior=structuredClone(landed);
 const preview=lessonView(landed);
 assert.deepEqual(landed,prior);
 assert.match(preview,/aria-current="location"[^>]*>Воронеж</);
 assert.match(preview,/1 \+ 2 = 3 клетки/);
 const owned=advanceLesson(landed);
 assert.ok(preview.includes(money(landed.game.players[0].cash)));
 assert.ok(preview.includes(money(owned.game.players[0].cash)));
 assert.ok(preview.includes(getVotes(owned.game,0)+'%'));
 assert.doesNotMatch(lessonView(owned),/lesson-pips/);
 const paid=advanceLesson(owned),result=lessonView(paid,'Выбрать кандидата');
 assert.ok(result.includes(money(owned.game.players[0].cash)));
 assert.ok(result.includes(money(paid.game.players[0].cash)));
 assert.ok(result.includes('+'+money(paid.game.regions[3].rentCollected)));
 assert.match(result,/Выбрать кандидата/);
});
