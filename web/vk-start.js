// Runs in the head of the published page, before any game code or artwork.
// The full game attaches to this same session once its UI is ready.
import './vendor/vk-bridge-3.0.2.min.js';
import {isVkLaunch,startVkBridge} from './vk-platform.js';

const url=new URL(location.href);
if(url.searchParams.get('test')!=='1'&&isVkLaunch(url,{basePath:new URL('.',url).pathname})){
 startVkBridge(window.vkBridge,window);
}
