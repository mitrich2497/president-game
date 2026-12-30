import {money,actionPlayerId,sabotagePrompt,swanTravelBlock} from './engine.js';

// The recipient, including the player chosen by Milyukov, determines the
// actual terms. Keep the catalogue copy unchanged for the deck library.
export function swanTerms(s){
 const card=s.decision.card,actor=actionPlayerId(s);
 const blocked=swanTravelBlock(card,s.players[actor]);
 if(blocked)return {description:blocked};
 const terms=swanTermsFor(card,s.players[actor]);
 return card.effect==='sabotage'?{...terms,description:sabotagePrompt(s,actor,card)}:terms;
}
export function swanTermsFor(c,p){
 const bonus=p.persona==='catherine_i';
 if(c.penalty){
  const {cash,votes}=c.penalty;
  if(bonus)return {reverse:true,description:'Выберите бонус вместо штрафа',board:'+'+money(cash)+' или +'+votes+'% поддержки'};
  return {description:'Заплатите '+money(cash)+' или потеряйте '+votes+'% голосов до уплаты.',note:'Поздняя оплата · '+money(cash*2)};
 }
 if(c.effect==='penalty-die'||c.effect==='sabotage'){
  if(!bonus)return {description:c.text};
  const alternative=c.effect==='sabotage'?'постройте бесплатный штаб.':'бросьте кубик. За 1–3 получите +'+c.votes+'% поддержки.';
  return {description:'Получите '+money(c.cash)+' или '+alternative,note:'Поворот судьбы · Екатерина I'};
 }
 if(p.persona!=='catherine')return {description:c.text};
 const cost=c.cost?money(c.cost*2):'',votes=c.votes?'+'+c.votes*2+'% поддержки':'';
 let description;
 switch(c.effect){
 case 'vote-die':description=(cost?'Бросок за '+cost:'Бесплатный бросок')+'. За '+c.threshold+'–6 на кубике получите '+votes+'.';break;
 case 'free-hq':description='Можно бесплатно открыть до двух штабов в своих городах.';break;
 case 'free-infra':description='Бесплатно разместите '+c.objects*2+' объекта в городе соперника.';break;
 case 'cleanup':description='Уберите до двух чужих объектов в своих городах. Их застройщики попадут под следствие.';break;
 case 'factory':description='Получайте ещё '+money(c.cashPerLap*2)+' за каждый круг.';break;
 case 'travel':description='Возьмите две карты «Командировка» по очереди.';break;
 default:description=cost?cost+' за '+votes+'.':'Получите '+(c.cash?money(c.cash*2):votes)+'.';
 }
 return {description,note:'×2 · Способность Екатерины II'};
}
