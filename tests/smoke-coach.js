const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)fails++};
 const S=(id,date,min,sec,km,pain,note,sv)=>({id,u:1,date,kind:'run',min:+min,sec:+sec,km:+km,pain:String(pain),note,survey:sv||null});
 async function mk(date,sess){
  const ctx=await b.newContext({viewport:{width:390,height:800}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.route('**/supabase.js',r=>r.abort());
  await p.clock.setFixedTime(new Date(date));
  await p.addInitScript(d=>{localStorage.setItem('entreno-skip','1');localStorage.setItem('entreno-toledo-v2',JSON.stringify(d))},{sessions:sess,done:{},cfg:{w:240,r:60,n:4,wu:0,cd:0},del:{},su:0});
  await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(700);return p}
 const tab=(p,t)=>p.evaluate(t=>document.querySelector('[data-tab='+t+']').click(),t);
 /* 1: alertas, resumen, gráficas */
 let p=await mk('2026-12-02T10:00:00',[
  S('a','2026-11-27','19','18','2.86',0,"3'/1' ×5",{rpe:5,time:'20:00'}),
  S('b','2026-12-01','19','31','3.09',2,"4'/1' ×4",{rpe:6,zones:['Gemelo']}),
  S('c','2026-12-02','20','00','3.0',4,"5'/1' ×3",{rpe:9,zones:['Gemelo']})]);
 await tab(p,'log');await p.waitForTimeout(300);
 const al=await p.evaluate(()=>[...document.querySelectorAll('#alert-l .warn')].map(e=>e.className+'|'+e.textContent.slice(0,60)));
 ok(al.length===2&&/red/.test(al[0])&&/Dolor 4/.test(al[0]),'alerta roja de dolor 4 + ámbar de esfuerzo 9: '+JSON.stringify(al));
 ok((await p.evaluate(()=>document.getElementById('chart2').innerHTML.includes('<polyline'))),'gráfica esfuerzo/dolor dibujada');
 ok((await p.evaluate(()=>document.getElementById('chart2').textContent)).includes('Ritmo corriendo estimado'),'ritmo corriendo estimado');
 await p.evaluate(()=>document.getElementById('b-sum').click());await p.waitForTimeout(300);
 const sm=await p.evaluate(()=>document.getElementById('backup').value+'|'+document.getElementById('toast').textContent);
 ok(/Resumen|Últimas sesiones/.test(sm),'resumen generado: '+sm.slice(0,160).replace(/\n/g,' / '));
 await tab(p,'plan');await p.waitForTimeout(300);
 ok((await p.evaluate(()=>document.getElementById('alert-p').children.length))===2,'alertas también en el plan');
 ok(p.errs.length===0,'sin errores: '+p.errs);
 /* 2: control */
 p=await mk('2026-12-21T10:00:00',[S('x','2026-12-20','15','30','2.2',0,"15' seguidos",{rpe:5})]);
 await tab(p,'plan');await p.waitForTimeout(300);
 let ct=await p.evaluate(()=>document.getElementById('coach').textContent);
 ok(/Control del 20/.test(ct)&&/50–53/.test(ct),'veredicto 50–53 con 7:03/km, rpe5, sin dolor');
 ok(/Llevas 1 días|Llevas/.test(ct)===false,'sin aviso de hueco (1 día)');
 p=await mk('2026-12-21T10:00:00',[S('x','2026-12-20','15','30','2.0',0,"15' seguidos",{rpe:6})]);
 await tab(p,'plan');await p.waitForTimeout(300);ct=await p.evaluate(()=>document.getElementById('coach').textContent);
 ok(/53–58/.test(ct),'veredicto 53–58 con 7:45/km');
 p=await mk('2026-12-21T10:00:00',[S('x','2026-12-20','15','30','2.0',4,"15' seguidos",{rpe:8})]);
 await tab(p,'plan');await p.waitForTimeout(300);ct=await p.evaluate(()=>document.getElementById('coach').textContent);
 ok(/58–65/.test(ct),'veredicto 58–65 con dolor');
 /* 3: carrera, ics, circuito, hueco */
 p=await mk('2026-12-30T10:00:00',[S('x','2026-12-20','15','30','2.2',0,"15' seguidos",{rpe:5})]);
 await tab(p,'plan');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.getElementById('racebox').open),'caja de carrera abierta el 30 dic');
 ct=await p.evaluate(()=>document.getElementById('racebox').textContent);
 ok(/Faltan 1 días y 8 h/.test(ct)&&/Zocodover/.test(ct)&&/55:00/.test(ct),'cuenta atrás y parciales: '+ct.slice(0,120));
 ok(/Llevas 10 días sin correr/.test(await p.evaluate(()=>document.getElementById('coach').textContent)),'aviso de hueco (10 días)');
 await p.evaluate(()=>{const i=document.getElementById('goal');i.value='52';i.dispatchEvent(new Event('change'))});await p.waitForTimeout(200);
 ok((await p.evaluate(()=>document.getElementById('racebox').textContent)).includes('52:00'),'objetivo editable → meta 52:00');
 const dl=p.waitForEvent('download');await p.evaluate(()=>document.getElementById('b-ics').click());
 const d=await dl;const path=await d.path();const ics=require('fs').readFileSync(path,'utf8');
 ok(/BEGIN:VCALENDAR/.test(ics)&&(ics.match(/BEGIN:VEVENT/g)||[]).length>=10&&/DTSTART:20261231T180000/.test(ics),'.ics con '+(ics.match(/BEGIN:VEVENT/g)||[]).length+' eventos');
 await b.close();console.log(fails?fails+' FALLOS':'TODO OK');process.exit(fails?1:0);
})();
