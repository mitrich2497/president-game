import test from 'node:test';
import assert from 'node:assert/strict';
import {reduce,scenario} from '../web/engine.js';
import {infrastructurePanel,infrastructureSummary} from '../web/infrastructure-ui.js';

// Only the command payload matters, not the layout, attribute order or wording.
function buttons(html,action){
 return (html.match(/<button\b[^>]*>/g)||[]).map(tag=>
  Object.fromEntries([...tag.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]))
 ).filter(b=>b.action===action);
}
function confirm(s,mode,pos,target=null){
 const html=infrastructurePanel(s,mode,pos,target);
 const action={place:'infraPlace',remove:'infraRemove',headquarters:'buildHQ'}[mode];
 const commands=buttons(html,action);
 assert.match(html,/\binfra-confirm\b/);
 assert.equal(commands.length,1);
 const command=commands[0];
 assert.equal(command['city-command'],'true');
 assert.equal(Number(command.position),pos);
 if(mode==='remove')assert.equal(Number(command.target),target);
 const type={infraPlace:'INFRA_PLACE',infraRemove:'INFRA_REMOVE',buildHQ:'HQ'}[action];
 return reduce(s,{type,position:Number(command.position),...(mode==='remove'?{target:Number(command.target)}:{})});
}

test('Выбор режима не подтверждает действие, перехват сохраняет штаб и объекты других игроков',()=>{
 const s=scenario('infrastructure'),before=structuredClone(s);
 for(const mode of ['place','remove','headquarters']){
  const html=infrastructurePanel(s,mode);
  assert.doesNotMatch(html,/\binfra-confirm\b|data-city-command="true"/);
 }
 const after=confirm(s,'place',5);
 assert.deepEqual(s,before);
 assert.deepEqual(after.regions[5],{owner:0,level:'headquarters',rentCollected:0,infrastructure:{2:1}});
 assert.equal(after.players[0].cash,s.players[0].cash);
});

test('Предпросмотр различает текущую плату, накопленные поступления и неизвестную историю',()=>{
 const s=scenario('infrastructure');
 const selected=(pos)=>infrastructurePanel(s,'place',pos).split('class="infra-city-hero"')[1];
 const yaroslavl=selected(5);
 assert.match(yaroslavl,/>Штаб</);
 assert.match(yaroslavl,/Плата за остановку<\/dt><dd>500 млн ₽/);
 assert.match(yaroslavl,/Получено владельцем<\/dt><dd>750 млн ₽/);
 assert.match(selected(1),/>Региональное отделение</);
 assert.match(selected(1),/Плата за остановку<\/dt><dd>2 млрд ₽/);
 assert.match(selected(19),/Получено владельцем<\/dt><dd>0 ₽/);
 s.regions[5]={owner:1,level:'base'};
 assert.match(selected(5),/>Без штаба</);
 assert.match(selected(5),/Получено владельцем<\/dt><dd>Нет данных/);
 Object.assign(s.regions[5],{rentCollected:250,rentPartial:true});
 assert.match(selected(5),/Доход с обновления<\/dt><dd>250 млн ₽/);
});

test('В одном городе можно убрать объект только выбранного соперника',()=>{
 const s=scenario('infrastructure');
 const rows=buttons(infrastructurePanel(s,'remove'),'infraTarget').filter(b=>b.position==='15');
 assert.deepEqual(rows.map(b=>Number(b.target)).sort(),[1,3,4]);
 assert.doesNotMatch(infrastructurePanel(s,'remove',15),/\binfra-confirm\b/);
 assert.deepEqual(confirm(s,'remove',15,3).regions[15].infrastructure,{1:2,4:1});
 s.current=1;
 s.players[1].position=16;
 assert.deepEqual(confirm(s,'remove',5,0).regions[5].infrastructure,{0:1,2:1});
});

test('Штаб доступен только в свободном от чужих объектов городе и при достаточном бюджете',()=>{
 const s=scenario('infrastructure');
 assert.deepEqual(buttons(infrastructurePanel(s,'headquarters'),'infraTarget').map(b=>b.position),['17']);
 const result=confirm(s,'headquarters',17);
 assert.equal(result.regions[17].level,'headquarters');
 assert.equal(s.players[0].cash-result.players[0].cash,250);
 s.players[0].cash=249;
 assert.equal(buttons(infrastructurePanel(s,'headquarters',17),'buildHQ').length,0);
});

test('На пустом поле или при защите Кирова можно завершить ход',()=>{
 const s=scenario('infrastructure');
 s.players[1].persona='kirov';
 for(const regions of [{},{15:{owner:1,level:'base'}}]){
  s.regions=regions;
  const html=infrastructurePanel(s,'place',15);
  assert.equal(buttons(html,'infraTarget').length,0);
  assert.equal(buttons(html,'end').length,1);
  assert.doesNotMatch(html,/\binfra-confirm\b/);
 }
});

test('В карточке города управление доступно только активному игроку с подключением',()=>{
 const s=scenario('infrastructure');
 for(const [viewer,connected,expected] of [[0,true,1],[1,true,0],[0,false,0]]){
  s.network={viewer,connected};
  assert.equal(buttons(infrastructureSummary(s,15),'infraOpen').length,expected);
 }
});
