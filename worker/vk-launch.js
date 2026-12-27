import {createHmac,timingSafeEqual} from 'node:crypto';
import {VK_APP_ID} from '../web/vk-platform.js';

// Only the server receives the protected key. Never persist or log the launch
// query, and only return an account ID after checking VK's signed fields.
// https://dev.vk.ru/ru/development/launch/launch-params-sign
export function authorizeVkLaunch({launch},secret,now=Date.now()){
 if(typeof secret!=='string'||!secret.trim()){
  throw Object.assign(new Error('Проверка профиля ВКонтакте временно недоступна.'),{status:503});
 }
 function reject(){
  throw Object.assign(new Error('Откройте игру заново из ВКонтакте.'),{status:401});
 }
 if(typeof launch!=='string'||launch.length>8192)reject();
 const query=new URLSearchParams(launch);
 const signed=new Map();
 for(const [key,value] of query){
  if(!key.startsWith('vk_'))continue;
  if(!/^vk_[a-zA-Z0-9_]+$/.test(key)||signed.has(key))reject();
  signed.set(key,value);
 }
 const [sign,...extra]=query.getAll('sign');
 if(extra.length||!sign||!/^[A-Za-z0-9_-]{43}$/.test(sign))reject();
 const userId=signed.get('vk_user_id'),ts=signed.get('vk_ts');
 if(signed.get('vk_app_id')!==VK_APP_ID||!/^[1-9][0-9]{0,19}$/.test(userId)||!/^\d{10}$/.test(ts))reject();
 // Only a new launch is time-limited, never a game or an active connection.
 const age=now/1000-Number(ts);
 if(age < -300||age>3600)reject();
 const payload=[...signed.keys()].sort().map(key=>key+'='+encodeURIComponent(signed.get(key))).join('&');
 const expected=createHmac('sha256',secret).update(payload).digest('base64url');
 const encoder=new TextEncoder();
 if(!timingSafeEqual(encoder.encode(expected),encoder.encode(sign)))reject();
 return {userId};
}
