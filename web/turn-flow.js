// Use the resolved state for a card, including a server-resolved or bot roll.
export function turnDice(action,next){
 if(action.type==='ROLL'||action.type==='JAIL_TRY')return action.dice;
 if(action.type==='CARD_CHOICE'&&action.value==='roll'&&next.cardRoll)return [next.cardRoll.value];
 return null;
}

// The result is committed before presentation. Animation failure cannot undo a
// payment, reroll dice on reload, or leave the turn locked.
export async function presentTurn(next,{save,animate,finish,onError=()=>{}}){
 try{save(next);await animate();}
 catch(error){onError(error);}
 finally{finish(next);}
}
