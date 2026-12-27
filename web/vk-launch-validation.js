import {VK_APP_ID} from './vk-platform.js';
import {validVkUserId} from './multiplayer-client.js';

// Keep the room code, local options, URL fragment and any other unrelated
// data out of the signed launch request and the HTTP referrer.
export async function verifyVkLaunch(url,{apiOrigin=url.origin,fetcher=fetch,timeoutMs=5000}={}){
 const params=new URLSearchParams();
 for(const [key,value] of url.searchParams){
  if(key.startsWith('vk_')||key==='sign')params.append(key,value);
 }
 const [id,...duplicates]=params.getAll('vk_user_id');
 if(!validVkUserId(id)||duplicates.length||params.get('vk_app_id')!==VK_APP_ID||!params.has('sign'))return null;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await fetcher(new URL('/api/vk/launch',apiOrigin).href,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({launch:params.toString()}),
   signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
  });
  if(!response.ok)return null;
  const data=await response.json();
  return data?.userId===id?id:null;
 }catch{return null;}
 finally{clearTimeout(timeout);}
}
