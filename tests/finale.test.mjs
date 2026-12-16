import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,campaignHistory,voteTarget} from '../web/engine.js';
import {electionResult,finaleMarkup} from '../web/finale.js';
import {chartScale,resultBudget} from '../web/round-chart.js';
import {parseCampaign} from '../web/storage.js';

const endByVotes=()=>{
 let s=newGame();
 s.players[0].bonusVotes=voteTarget(s)-1;
 return reduce(reduce(s,{type:'ROLL',dice:[1,2]}),{type:'BUY'});
};

test('The same win is reported according to the viewing seat, including after reload',()=>{
 const s=parseCampaign(JSON.stringify(endByVotes()));
 assert.equal(electionResult(s).title,'Победа на выборах');
 assert.match(finaleMarkup(s),/52% поддержки/);
 s.network={viewer:1,connected:true};
 assert.equal(electionResult(s).title,'Поражение на выборах');
 assert.equal(electionResult(s).place,2);
 assert.match(finaleMarkup(s),/data-action="roomBack"/);
 s.network.viewer=0;
 assert.equal(electionResult(s).won,true);
});

test('Hot seat shows the common winner, a single local player sees their own place',()=>{
 const s=endByVotes();
 s.players[0].bot=true;
 s.players[1].bot=false;
 assert.equal(electionResult(s).won,false);
 s.players[0].bot=false;
 s.current=1;
 assert.equal(electionResult(s).shared,true);
 assert.equal(electionResult(s).player.id,s.winner);
});

test('Financial winner has first place even if rent came in on another turn',()=>{
 let s=newGame({mode:'manual'});
 for(const a of [{type:'ROLL',dice:[1,2]},{type:'BUY'},{type:'END_TURN'}])s=reduce(s,a);
 s.players[0].cash=14999;
 s.players[1].bonusVotes=38;
 s=reduce(s,{type:'ROLL',dice:[1,2]});
 s.network={viewer:1};
 assert.equal(electionResult(s).place,2);
 assert.match(finaleMarkup(s),/бюджет 15,149 млрд ₽/);
 assert.equal(resultBudget(-10),'-10 млн ₽');
});

test('Chart scales cover deficits, the actual target and a single legacy snapshot',()=>{
 const s=endByVotes();
 delete s.history;
 const rows=campaignHistory(s);
 assert.equal(rows.length,1);
 assert.ok(chartScale(rows,'votes',voteTarget(s)).high>=52);
 rows[0].cash=[-3400,15850];
 const scale=chartScale(rows,'cash',51);
 assert.ok(scale.low<=-3400&&scale.high>=15850&&scale.step>0);
});
