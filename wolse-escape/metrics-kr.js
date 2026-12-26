(() => {
  'use strict';
  if (window.__wolseMetricsLoaded) return;
  window.__wolseMetricsLoaded = true;
  const endpoint = 'https://wolse-landing-metrics.chununrok-kuc3369.workers.dev/collect';
  const params = new URLSearchParams(location.search);
  const campaign = params.get('utm_campaign');
  const medium = params.get('utm_medium');
  const content = params.get('utm_content');
  let source = 'kr_other';
  if (params.get('utm_source') === 'meta') {
    if (campaign === 'wolse_kr_android_1226' && medium === 'paid' &&
        ['bldg','court','wh','wh_play'].includes(content)) source = 'kr_' + content;
    if (campaign === 'wolse_kr_android_20261226' && medium === 'paid_social' &&
        ['first_rent_android','invest_android'].includes(content)) source = 'kr_' + content;
  }
  // Random for this page only: never placed in cookies or browser storage.
  const page=typeof crypto.randomUUID==='function' ? crypto.randomUUID() : (()=>{
    const bytes=crypto.getRandomValues(new Uint8Array(16)); bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
    const hex=[...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  })();
  const qa=params.get('metrics_test')==='1' || !['play-fold.net'].includes(location.hostname);
  const sent=new Set();
  function send(event,cta) {
    const key=event+':'+(cta||'');
    if (sent.has(key)) return;
    const body=JSON.stringify({v:1,page,source,event,...(cta ? {cta} : {}),qa});
    sent.add(key);
    try {
      if (navigator.sendBeacon?.(endpoint,new Blob([body],{type:'text/plain;charset=UTF-8'}))) return;
      fetch(endpoint,{method:'POST',body,headers:{'Content-Type':'text/plain;charset=UTF-8'},mode:'cors',credentials:'omit',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{});
    } catch { }
  }
  function visit() { if (document.visibilityState!=='hidden') send('visit'); }
  visit();
  document.addEventListener('visibilitychange',visit);
  document.querySelectorAll('[data-store-cta]').forEach(link=> {
    link.addEventListener('click',()=>send('store_click',link.dataset.storeCta));
    link.addEventListener('auxclick',event=>{ if (event.button===1) send('store_click',link.dataset.storeCta); });
  });
})();
