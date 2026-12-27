import test from 'node:test';
import assert from 'node:assert/strict';
import {installVkResultsBanner} from '../web/vk-results-banner.js';

const show='VKWebAppShowBannerAd',hide='VKWebAppHideBannerAd';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(response=()=>({result:true})){
 const calls=[],classes=new Set(),doc=new EventTarget(),host=new EventTarget();
 let changed,notify,scene;
 host.MutationObserver=class {
  constructor(fn){changed=fn;}
  observe(){}
 };
 doc.defaultView=host;
 const dialog={ownerDocument:doc,open:false,querySelector:selector=>scene&&selector==='.election-scene',
  classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k),remove:k=>classes.delete(k)}};
 installVkResultsBanner(dialog,{
  isEmbedded:()=>true,subscribe:fn=>{notify=fn;},
  send:async(method,params)=>{calls.push(method);
   if(method===show){
    assert.deepEqual(params,{banner_location:'bottom',layout_type:'resize',height_type:'compact'});
    return response();
   }
   return {result:true};
  }
 });
 return {calls,visible:()=>classes.has('vk-results-banner'),
  screen:name=>{dialog.open=name!=='closed';scene=name==='results';changed();},
  vk:type=>notify({detail:{type}}),page:type=>host.dispatchEvent(new Event(type)),
  background:hidden=>{doc.hidden=hidden;doc.dispatchEvent(new Event('visibilitychange'));}};
}

test('ordinary browsers and missing SDK never request banners',()=>{
 installVkResultsBanner(null,null);
 installVkResultsBanner(null,{isEmbedded:()=>false});
});
test('only final results can show a banner, never the chart or other overlays',async()=>{
 const app=setup();
 app.screen('settings');app.screen('closed');app.screen('history');
 assert.deepEqual(app.calls,[]);
 app.screen('results');app.screen('results');await flush();
 assert.ok(app.visible());
 app.screen('history');app.screen('results');await flush();
 app.screen('closed');app.screen('setup');
 assert.deepEqual(app.calls,[show,hide,show,hide]);
 assert.ok(!app.visible());
});
test('VK and browser lifecycle events do not double-show or restore a dismissed ad',async()=>{
 const app=setup();
 app.screen('results');await flush();
 app.vk('VKWebAppViewHide');app.background(true);app.vk('VKWebAppViewRestore');
 assert.deepEqual(app.calls,[show,hide]);
 app.background(false);await flush();
 app.page('pagehide');app.page('pageshow');await flush();
 app.vk('VKWebAppBannerAdClosedByUser');
 app.background(true);app.background(false);app.screen('history');app.screen('results');
 assert.deepEqual(app.calls,[show,hide,show,hide,show]);
 assert.ok(!app.visible());
});
test('late native show after leaving is hidden again, without cancelling a new request',async()=>{
 const pending=[];
 const app=setup(()=>new Promise(resolve=>pending.push(resolve)));
 app.screen('results');app.screen('closed');pending.shift()({result:true});await flush();
 assert.deepEqual(app.calls,[show,hide,hide]);
 app.screen('results');app.screen('history');app.screen('results');
 pending.shift()({result:true});pending.shift()({result:true});await flush();
 assert.deepEqual(app.calls,[show,hide,hide,show,hide,show]);
 assert.ok(app.visible());
});
test('failed or unavailable ads leave no gap and do not loop',async()=>{
 for(const response of [()=>({result:false}),()=>{throw Error('offline');}]){
  const app=setup(response);
  app.screen('results');await flush();app.screen('results');
  assert.ok(!app.visible());
  app.screen('closed');
  assert.deepEqual(app.calls,[show]);
 }
});
