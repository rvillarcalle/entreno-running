const {chromium}=require('playwright');
const FAKE=`window.supabase={createClient:()=>({
 auth:{getSession:async()=>({data:{session:{user:{id:'U'}}}}),onAuthStateChange(){},signOut(){}},
 from(t){const q={t,op:'select'};const api={select(){q.op='select';return api},order(){return api},
  upsert(rows){q.op='upsert';q.rows=rows;return api},delete(){q.op='delete';return api},in(c,v){q.in=v;return api},
  maybeSingle(){q.single=true;return api},then(res,rej){return window.rdb(JSON.stringify(q)).then(r=>res(JSON.parse(r)),rej)}};return api}})};`;
const TS=Date.now();let remote={sessions:{},settings:null};
const rdb=async s=>{const q=JSON.parse(s);
 if(q.t==='sessions'){
  if(q.op==='select')return JSON.stringify({data:Object.values(remote.sessions),error:null});
  if(q.op==='upsert'){q.rows.forEach(r=>remote.sessions[r.id]=r);return JSON.stringify({error:null})}
  if(q.op==='delete'){q.in.forEach(i=>delete remote.sessions[i]);return JSON.stringify({error:null})}
 }else{
  if(q.op==='select')return JSON.stringify({data:remote.settings,error:null});
  if(q.op==='upsert'){remote.settings=q.rows||null;return JSON.stringify({error:null})}
 }
 return JSON.stringify({error:null})};
(async()=>{
 const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)fails++};
 async function page(){const ctx=await b.newContext({viewport:{width:390,height:800}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.route('**/supabase.js',r=>r.fulfill({body:FAKE,contentType:'application/javascript'}));
  await p.exposeFunction('rdb',rdb);return p}
 /* --- 1 usuario nuevo, SW, errores --- */
 let p=await page();
 await p.addInitScript(()=>{try{if(!sessionStorage.getItem('i'))localStorage.clear();sessionStorage.setItem('i','1');localStorage.setItem('entreno-skip','1')}catch(e){}});
 await p.route('**/supabase.js',r=>r.abort());
 await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1200);
 await p.evaluate(()=>document.querySelector('[data-tab=log]').click());
 ok(await p.evaluate(()=>document.querySelectorAll('#list .row').length)===0,'usuario nuevo sin sesiones sembradas');
 ok(await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r}),'service worker registrado');
 await p.waitForTimeout(800);
 ok(await p.evaluate(async()=>(await caches.keys()).length>0&&(await (await caches.open((await caches.keys())[0])).keys()).length>=10),'caché precargada');
 ok(p.errs.length===0,'sin errores JS: '+p.errs.join('|'));
 /* offline reload */
 await p.context().setOffline(true);await p.reload();await p.waitForTimeout(800);
 ok(await p.evaluate(()=>!!document.getElementById('play')||!!document.querySelector('.app')),'carga sin conexión');
 await p.context().setOffline(false);
 /* --- 2 temporizador persistente --- */
 await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('entreno-opts')||'{}');o.sound=false;localStorage.setItem('entreno-opts',JSON.stringify(o))});
 await p.reload();await p.waitForTimeout(600);
 await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(5600);
 const t1=await p.evaluate(()=>document.getElementById('clock')?document.getElementById('clock').textContent:'?');
 await p.reload();await p.waitForTimeout(900);
 const st=await p.evaluate(()=>({run:window.__T.running,acc:window.__T.acc,plan:window.__T.plan.length}));
 ok(st.run&&st.plan>0&&st.acc>=5000,'tras recargar el cronómetro sigue corriendo (acc='+Math.round(st.acc)+' ms)');
 await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(200);
 await p.reload();await p.waitForTimeout(700);
 ok(await p.evaluate(()=>window.__T.paused&&!window.__T.running),'pausa también se recupera');
 await p.evaluate(()=>document.getElementById('b-discard')&&0);
 /* --- 3 migración ids del plan --- */
 await p.evaluate(()=>{localStorage.removeItem('entreno-timer');const d=JSON.parse(localStorage.getItem('entreno-toledo-v2')||'{"sessions":[],"cfg":{"w":240,"r":60,"n":4}}');d.done={p0_1:true};localStorage.setItem('entreno-toledo-v2',JSON.stringify(d))});
 await p.reload();await p.waitForTimeout(700);
 const dn=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('entreno-toledo-v2')).done));
 ok(dn.length===1&&/^d2026-\d\d-\d\d_/.test(dn[0]),'ids migrados: '+dn);
 /* --- 4 fusión con la nube --- */
 const S=(id,u,note,date)=>({id,u,date:date||'2026-12-01',kind:'run',min:20,sec:0,km:3,pain:'',note,survey:null});
 remote={sessions:{R1:{...S('R1',100,'remote'),user_id:'U'},D3:{...S('D3',100,'x'),user_id:'U'}},
         settings:{user_id:'U',done:{},cfg:{},del:{R2:TS-5000},updated_at:new Date(0).toISOString()}};
 const q=await page();
 await q.addInitScript(TS=>{if(!localStorage.getItem('entreno-toledo-v2')){localStorage.setItem('entreno-skip','1');
  localStorage.setItem('entreno-toledo-v2',JSON.stringify({sessions:[
   {id:'R1',u:50,date:'2026-12-01',kind:'run',min:20,sec:0,km:3,pain:'',note:'old',survey:null},
   {id:'L1',u:200,date:'2026-12-02',kind:'run',min:21,sec:0,km:3,pain:'',note:'local',survey:null},
   {id:'R2',u:100,date:'2026-12-03',kind:'run',min:22,sec:0,km:3,pain:'',note:'borrada en otro móvil',survey:null}],
   done:{},cfg:{w:240,r:60,n:4,wu:0,cd:0},del:{D3:TS-1000},su:0}))}},TS);
 await q.goto('http://localhost:8765/index.html');await q.waitForTimeout(1800);
 const loc=await q.evaluate(()=>JSON.parse(localStorage.getItem('entreno-toledo-v2')));
 const ids=loc.sessions.map(s=>s.id+':'+s.note).sort();
 ok(JSON.stringify(ids)===JSON.stringify(['L1:local','R1:remote']),'fusión local: '+ids);
 ok(!!remote.sessions.L1&&!remote.sessions.D3&&!remote.sessions.R2,'nube: L1 subida, D3 y R2 borradas: '+Object.keys(remote.sessions));
 ok(remote.settings&&remote.settings.del&&remote.settings.del.D3===TS-1000&&remote.settings.del.R2===TS-5000,'tombstones en la nube');
 ok(q.errs.length===0,'sin errores JS en sync: '+q.errs.join('|'));
 await b.close();console.log(fails?fails+' FALLOS':'TODO OK');process.exit(fails?1:0);
})();
