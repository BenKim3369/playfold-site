import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
const script = await readFile(new URL('../../wolse-escape/metrics-kr.js',import.meta.url),'utf8');
const base='http://127.0.0.1:18796';
const cases=[];
for(const name of ['bldg','court','wh','wh_play','first_rent_android','invest_android']){
 const old=name.endsWith('android');
 cases.push([old?'wolse_kr_android_20261226':'wolse_kr_android_1226',name,name,old?'paid_social':'paid']);
}
for(const os of ['android','ios']) for(const name of ['bldg','court','wh','whplay','firstrent','invest','landlord']){
 const id='wolse_'+os+'_'+name+'_261229';
 cases.push(['wolse_'+os+'_261229',id,id]);
}
cases.push(['wolse_android_261226','wolse_android_first_rent_261226','wolse_android_firstrent_261226'],
 ['wolse_ios_261229','wolse_android_invest_261229','kr_other'],
 ['wolse_ios_270229','wolse_ios_invest_270229','kr_other'],
 ['wolse_ios_261229','wolse_ios_other_261229','kr_other'],
 ['wolse_ios_261229','wolse_ios_invest_261229&utm_source=other','kr_other'],['','','kr_other']);
for(const [campaign,name,expected,medium='paid_social'] of cases){
 const events=[],clicks=[],links=['apple_kr','play_kr'].map(storeCta=>({dataset:{storeCta},href:'unchanged',addEventListener:(k,f)=>{if(k==='click')clicks.push(f)}}));
 const search='?metrics_test=1&utm_source=meta&utm_medium='+medium+'&utm_campaign='+campaign+'&utm_content='+name+'&pt=private&ct=private&fbclid=private';
 vm.runInNewContext(script,{window:{},location:{search,hostname:'play-fold.net'},document:{visibilityState:'visible',querySelectorAll:()=>links,addEventListener(){}},crypto:webcrypto,navigator:{sendBeacon:(url,b)=>{events.push(b.text());return true}},URL,URLSearchParams,Blob});
 clicks.forEach(f=>{f();f()});
 assert.equal(events.length,3);
 for(const body of await Promise.all(events)){
   assert.equal(JSON.parse(body).source,expected);assert(!body.includes('private'));
   const response=await fetch(base+'/collect',{method:'POST',headers:{Origin:'https://play-fold.net','Content-Type':'text/plain'},body});
   assert.equal(response.status,204,expected);
 }
 if(expected.startsWith('kr_')){assert(links.every(x=>x.href==='unchanged'));continue}
 const apple=new URL(links[0].href),play=new URL(links[1].href);
 assert.equal(apple.searchParams.get('ct'),expected);assert.equal(apple.searchParams.get('pt'),'129480884');
 assert.equal(play.searchParams.get('id'),'com.playfold.wolseescape');
 assert.equal(new URLSearchParams(play.searchParams.get('referrer')).get('utm_content'),expected);
 assert(!links.some(x=>x.href.includes('private')));
}
console.log('KR cases passed',cases.length);
const js=(await readFile(new URL('../../jungso/index.html',import.meta.url),'utf8')).split('<script>')[1].split('</script>')[0];
for(const name of ['money_a','endings_c','jungso_ios_money_a_261228','unknown','money_a&utm_content=ends']){
 const clicks={},events=[],store={textContent:'',href:'https://apps.apple.com/kr/app/id6845872540',addEventListener:(n,f)=>clicks[n]=f};
 const hook={querySelector:()=>({textContent:'2'}),firstChild:{textContent:'1'}};
 vm.runInNewContext(js,{window:{addEventListener(){}},navigator:{},URL,location:{search:'?metrics_test=1&utm_content='+name,hostname:'play-fold.net'},URLSearchParams,crypto:webcrypto,document:{visibilityState:'visible',querySelector:x=>x==='#store'?store:x==='#bottom'?{...store,addEventListener(){}}:hook,addEventListener(){}},fetch:async(u,o)=>events.push(o.body)});
 if(name==='unknown'||name.includes('&')){assert(!store.href.includes('?'));continue}
 assert.equal(new URL(store.href).searchParams.get('ct'),name);
 clicks.click({});clicks.click({});assert.equal(events.length,2);
 for(const body of events){
  const send=path=>fetch(base+path,{method:'POST',headers:{Origin:'https://play-fold.net'},body});
  assert.equal((await send('/jungso/events')).status,204);
  assert.equal((await send('/collect')).status,400);
 }
}
console.log('Jungso 5 cases passed');
