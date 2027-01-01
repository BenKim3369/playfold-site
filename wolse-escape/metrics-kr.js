(() => {
  'use strict';
  if (window.__wolseMetricsLoaded) return;
  window.__wolseMetricsLoaded = true;
  const endpoint = 'https://wolse-landing-metrics.chununrok-kuc3369.workers.dev/collect';
  const params = new URLSearchParams(location.search);
  const campaign = params.get('utm_campaign');
  const medium = params.get('utm_medium');
  const content = params.get('utm_content');
  // KR campaign IDs only. Never forward arbitrary query data to a store.
  function isCreative(value) {
    if (typeof value !== 'string' || value.length > 30) return false;
    const m = /^wolse_(android|ios)_(bldg|court|wh|whplay|firstrent|invest|landlord)_((?:26|27)\d{4})$/.exec(value);
    if (!m) return false;
    const d = m[3];
    return new Date(Date.UTC(2000 + Number(d.slice(0,2)), Number(d.slice(2,4))-1, Number(d.slice(4)))).toISOString().slice(2,10).replaceAll('-', '') === d;
  }
  let source = 'kr_other';
  if (params.get('utm_source') === 'meta') {
    if (campaign === 'wolse_kr_android_1226' && medium === 'paid' &&
        ['bldg','court','wh','wh_play'].includes(content)) source = 'kr_' + content;
    if (campaign === 'wolse_kr_android_20261226' && medium === 'paid_social' &&
        ['first_rent_android','invest_android'].includes(content)) source = 'kr_' + content;
  }
  // Store the exact ad label in the new cohort, leaving the pre-link kr_* rows untouched.
  const keys = ['utm_source','utm_medium','utm_campaign','utm_content'];
  if (!keys.every(key => params.getAll(key).length === 1)) source = 'kr_other';
  else if (
      params.get('utm_source') === 'meta' && content) {
    const id = content.replace(/^wolse_android_first_rent_/, 'wolse_android_firstrent_');
    if (source !== 'kr_other' || (medium === 'paid_social' && isCreative(id) && campaign === 'wolse_' + id.split('_')[1] + '_' + id.slice(-6))) {
      source = id;
      const apple = new URL('https://apps.apple.com/kr/app/id6832831433');
      apple.search = new URLSearchParams({pt:'129480884',ct:id,mt:'8'});
      const play = new URL('https://play.google.com/store/apps/details');
      play.searchParams.set('id','com.playfold.wolseescape');
      play.searchParams.set('referrer',new URLSearchParams({
        utm_source:'meta',utm_medium:medium,utm_campaign:campaign,utm_content:id
      }).toString());
      for (const link of document.querySelectorAll('[data-store-cta]')) {
        if (link.dataset.storeCta === 'apple_kr') link.href = apple.href;
        if (link.dataset.storeCta === 'play_kr') link.href = play.href;
      }
    }
  }
  // Existing placements use different source names. Preserve exact campaign and referrer.
  const channel = params.get('utm_source');
  const network = new Map([['fb','fb'],['facebook','fb'],['ig','ig'],['instagram','ig'],['meta','meta']]).get(channel);
  if (network && medium === 'paid_social' && keys.every(key=>params.getAll(key).length<=1)) {
    if (campaign === 'wolse_kr_android_original' && content === 'first_rent_15s') source='kr_first15_'+network;
    if (campaign === 'wolse_kr_android_1230_p1' && network==='ig' && !content) source='kr_1230_ig';
    if (source.startsWith('kr_first15_') || source==='kr_1230_ig') {
      for (const link of document.querySelectorAll('[data-store-cta]')) {
        const dest=new URL(link.href);
        if(link.dataset.storeCta==='play_kr') dest.searchParams.set('referrer',new URLSearchParams({
          utm_source:channel,utm_medium:medium,utm_campaign:campaign,utm_content:content||'landlord'
        }).toString());
        if(link.dataset.storeCta==='apple_kr') dest.search=new URLSearchParams({pt:'129480884',ct:source,mt:'8'});
        link.href=dest.href;
      }
    }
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
    } catch { }
    try {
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
