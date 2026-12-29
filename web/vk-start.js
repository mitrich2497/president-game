// Runs in the head of the published page, before any game code or artwork.
// The full game attaches to this same session once its UI is ready.
import './vendor/vk-bridge-3.0.2.min.js';
import {isLocalTest,isVkLaunch,readRoomInvitation,startVkBridge} from './vk-platform.js';

const url=new URL(location.href);
const options={basePath:new URL('.',url).pathname};
if(!isLocalTest(url)&&isVkLaunch(url,options)){
 startVkBridge(window.vkBridge,window);
 // On Pages the room service is on a different origin. Warm that connection
 // for a direct lobby launch or a signed profile check. The preconnect
 // carries no launch parameters, invitation, or seat key.
 const backend=document.querySelector('meta[name="president-room-server"]')?.content;
 const profile=url.searchParams.has('vk_user_id')&&url.searchParams.has('sign')&&url.searchParams.has('vk_app_id');
 if(backend&&(profile||url.searchParams.has('multiplayer')||readRoomInvitation(url,options))){
  const link=document.createElement('link');
  link.rel='preconnect';
  link.crossOrigin='anonymous';
  link.href=backend;
  document.head.append(link);
 }
}
