import {canControl,travelRoute} from './engine.js';
import {cityOfferArt} from './city-offer.js';
import {deckAsset,railPainting,swanPainting} from './deck-folio.js';
import {compactArt} from './asset-variants.js';

// Work only with the public decision already committed by the engine.
// In particular, even a speculative request for a lawyer face could give a
// private hand away. The lawyer panel only displays the back of the cards.
const scene=name=>'./assets/turn-scenes/'+name+'.webp';
export function publicArrivalArt(s){
 if(s.phase!=='decision'||!s.decision)return [];
 const {kind,card}=s.decision;
 switch(kind){
 case 'city':case 'owncity':case 'end':
  return cityOfferArt(s.players[s.current].position);
 case 'reaction':return [scene('law-library'),scene('gavel')];
 case 'lawyer':
  return [scene('law-library'),scene('gavel'),compactArt(deckAsset('back-lawyer')),scene('rail-paper')];
 case 'president':return [scene('kremlin-desk')];
 case 'travel':return card?.number?[railPainting(card),...(travelRoute(s)?[scene('rail-paper')]:[])]:[];
 case 'swan':return card?.number&&canControl(s)?[swanPainting(card)]:[];
 default:return [];
 }
}
