// Only the win/loss page owns this VK banner. Charts and the rest of the
// game share the same <dialog>, so listen for replacement as well as closing.
export function installVkResultsBanner(dialog,sdk,hidden=false){
 if(!sdk?.isEmbedded())return;
 const doc=dialog.ownerDocument,host=doc.defaultView;
 let leaving=false,dismissed=false,eligible=false,request=null;
 function hide(){
  try{sdk.send('VKWebAppHideBannerAd').catch(()=>{});}catch{}
 }
 async function show(token){
  let shown=false;
  try{
   const reply=await sdk.send('VKWebAppShowBannerAd',{
    banner_location:'bottom',layout_type:'resize',height_type:'compact'
   });
   shown=reply?.result===true;
  }catch{ /* No inventory or unsupported host. Results remain usable. */ }
  if(request!==token){
   // Leaving can precede the native view actually appearing.
   if(shown&&!request)hide();
  }else if(!shown){
   request=null;
   dialog.classList.remove('vk-results-banner');
  }
 }
 function sync(){
  const next=!hidden&&!leaving&&!dismissed&&!doc.hidden&&dialog.open&&!!dialog.querySelector('.election-scene');
  if(next===eligible)return;
  eligible=next;
  dialog.classList.toggle('vk-results-banner',next);
  if(next){
   request=Symbol();
   show(request);
  }else if(request){
   request=null;
   if(!dismissed)hide();
  }
 }
 sdk.subscribe(({detail})=>{
  if(detail?.type==='VKWebAppViewHide')hidden=true;
  else if(detail?.type==='VKWebAppViewRestore')hidden=false;
  else if(detail?.type==='VKWebAppBannerAdClosedByUser')dismissed=true;
  else return;
  sync();
 });
 new host.MutationObserver(sync).observe(dialog,{childList:true,attributes:true,attributeFilter:['open']});
 doc.addEventListener('visibilitychange',sync);
 host.addEventListener('pagehide',()=>{leaving=true;sync();});
 host.addEventListener('pageshow',()=>{leaving=false;sync();});
 sync();
}
