import {isVkLaunch} from './vk-platform.js';

// Keep the source credit visible even where the host forbids external navigation.
// URL and caption come from the escaped historical catalogue, never from players.
export function sourceLink(url,caption,{className='',arrow=' ↗'}={},href=globalThis.location?.href){
 const vk=href&&isVkLaunch(new URL(href),{basePath:new URL('.',href).pathname});
 const attrs=className?' class="'+className+'"':'';
 if(vk)return '<span'+attrs+'>'+caption+'</span>';
 return '<a'+attrs+' href="'+url+'" target="_blank" rel="noopener noreferrer">'+caption+arrow+'</a>';
}
