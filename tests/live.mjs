// Orders food as a customer and handles it as staff, in a phone-sized browser.
// node tests/live.mjs practice  -> one browser, no server.   node tests/live.mjs  -> two phones and the Firebase emulator.
import{chromium}from'playwright';import http from'http';import fs from'fs';import path from'path';
const P=process.argv[2]=='practice',SHOTS=process.env.SHOTS,FB=JSON.stringify({apiKey:'x',projectId:'demo-zippick',authDomain:'localhost',emulator:true});
const srv=http.createServer((q,r)=>{let f=path.join('.',decodeURI(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);if(f.endsWith('.html')){b=String(b).replace(/window\.FB=\{.*?\};?/,'');if(!P)b=b.replace('</script>',';window.FB='+FB+'</script>')}
 r.writeHead(200,{'content-type':{'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'}[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(8123);
const at=new Date(new Date(Date.now()+330*6e4).toISOString().slice(0,10)+'T18:00:00+05:30'); // 6 PM in India today
if(!P&&at<Date.now())at.setTime(+at+864e5);
if(!P){const h={'content-type':'application/json',authorization:'Bearer owner'},base='http://127.0.0.1:8080/v1/projects/demo-zippick/databases/(default)/documents/';
 await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-zippick/databases/(default)/documents',{method:'DELETE'});
 const x=await fetch(base+'shops/bcd/staff?documentId=owner@example.com',{method:'POST',headers:h,body:'{"fields":{}}'});if(!x.ok)throw Error(await x.text())}
const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errs=[];let n=0,bad=0;
const ok=(name,v)=>{v?n++:bad++;console.log(v?'ok  ':'FAIL',name)};
const phone=async(tz)=>{const c=await br.newContext({viewport:{width:390,height:844},timezoneId:tz,locale:'en-IN'});await c.route(/fonts\.g/,r=>r.abort());return c};
const page=async(c,u,name)=>{const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(name+': '+e.message));if(P||Math.abs(at-Date.now())>0)await p.clock.setSystemTime(P?at:realNow());await p.goto('http://127.0.0.1:8123/bcd/'+u);return p};
// the emulator uses the real clock, so with Firebase only the shop hours are stretched instead of the time
function realNow(){return new Date()}
const allDay=p=>p.addInitScript(()=>{let v;Object.defineProperty(window,'SHOP',{get:()=>v,set:x=>{if(x.wa){x.wa.open=0;x.wa.close=1440;x.wa.notice=16}x.cap=2;v=x}})});
const ca=await phone('Asia/Kolkata'),cb=P?ca:await phone('America/New_York'),cc=P?ca:await phone('Asia/Kolkata');
for(const c of new Set([ca,cb,cc]))await allDay(c);
const cust=await page(ca,'','customer'),staff=await page(cb,'staff/','staff');
const see=async(p,t,ms=12000)=>{try{await p.getByText(t).first().waitFor({timeout:ms});return true}catch{return false}},tap=(p,name)=>p.getByRole('button',{name,exact:typeof name=='string'}).first().click();
const snap=async(p,f)=>{if(SHOTS){await p.screenshot({path:`${SHOTS}/${P?'p':'l'}-${f}.png`})}};
ok('customer is told the shop is not open',await see(cust,/not taking orders right now/));
if(!P){ok('staff page asks for sign-in',await see(staff,'Staff sign-in'));await staff.evaluate(()=>ZP.store.testSignIn('stranger@example.com'));ok('a stranger is refused',await see(staff,/not on the staff list/));
 await staff.evaluate(async()=>{await ZP.store.signOut();await ZP.store.testSignIn('owner@example.com')})}
ok('staff see the shop is not open yet',await see(staff,'Not open yet'));await snap(staff,'s0');
await tap(staff,'Start taking orders');ok('staff open the shop',await see(staff,'Taking orders'));
const playing=k=>staff.waitForFunction(k=>ZP.snd[k]&&!ZP.snd[k].paused,k,{timeout:8000}).then(()=>true,()=>false),silent=k=>staff.waitForFunction(k=>ZP.snd[k].paused,k,{timeout:8000}).then(()=>true,()=>false);
ok('the page keeps itself awake with a quiet sound',await playing('quiet'));ok('it does not ring yet',await silent('ring'));
ok('customer sees it open without reloading',await see(cust,/What would you like/));
const order=async(p,text,name,ph,k=0)=>{await p.fill('#msg',text);await p.press('#msg','Enter');await tap(p,"Yes, that's right");const s=p.locator('.slots button:not([disabled])').nth(k),t=await s.innerText();await s.click();if(name!=null)await p.fill('#cname',name);if(ph!=null)await p.fill('#cphone',ph);return t};
await order(cust,'2 mirchi bajji and 1 egg bajji','','');await tap(cust,'Place order');ok('name is required',await see(cust,/add your name/));
await cust.fill('#cname','<b>Asha</b>');await cust.fill('#cphone','12345');await tap(cust,'Place order');ok('a wrong number is refused',await see(cust,/10-digit mobile/));
await cust.fill('#cphone','+91 98765 43210');await snap(cust,'c1');await cust.evaluate(()=>{const b=document.querySelector('[data-a=lvplace]');b.click();b.click()});
ok('customer sees it was sent',await see(cust,'Sent to the shop'));ok('cart is empty afterwards',await see(cust,/anything else/));await snap(cust,'c2');
ok('staff see the new order without reloading',await see(staff,'New orders'));
ok('a double tap made one order',await staff.locator('.ord').count()==1);
const card=()=>staff.locator('.ord').first();const txt=await card().innerText();
ok('name is shown as plain text',txt.includes('<b>Asha</b>'));ok('items and total are right',/2 Mirchi Bajji/.test(txt)&&/1 Egg Bajji/.test(txt)&&/₹150/.test(txt));ok('no price warning',!/check before/.test(txt));ok('customer is marked new',/New customer/.test(txt));
ok('phone number is shown, with no call button',/Phone: 9876543210/.test(txt)&&await card().locator('a').count()==0);await snap(staff,'s1');
ok('the phone rings for a new order',await playing('ring'));await tap(staff,'Accept');ok('ringing stops after Accept',await silent('ring'));ok('and it keeps waiting for the next one',await playing('quiet'));ok('customer sees it accepted',await see(cust,/Accepted\. Collect/));await snap(cust,'c3');
ok('there is no arrived button',await cust.getByText(/arrived/i).count()==0);
await cust.reload();ok('order is still there after a reload',await see(cust,/Accepted\. Collect/));
await tap(staff,'Ready');ok('customer sees it is ready',await see(cust,/Ready now/));ok('a ready order has no Cancel button',await cust.getByRole('button',{name:'Cancel order'}).count()==0);await snap(cust,'c4');
await tap(staff,'Collected');ok('customer sees it collected',await see(cust,/Collected\. Thank you/));await tap(staff,'Undo');ok('staff can undo a wrong tap',await see(cust,/Ready now/));await tap(staff,'Collected');await see(cust,/Collected\. Thank you/);
await tap(cust,'OK');
await tap(staff,'Menu');await staff.getByRole('button',{name:'Sold out'}).nth(0).click();ok('sold out reaches the customer',await(async()=>{await tap(cust,'See menu');return see(cust,/sold out/)})());
const pr=staff.locator('[data-lp]').nth(1);await pr.fill('58');await pr.press('Tab');ok('new price reaches the customer',await see(cust,/₹58/));await snap(staff,'s2');
await pr.fill('-4');await pr.press('Tab');ok('a wrong price is refused',await see(staff,/not valid/));await staff.getByRole('button',{name:/^Orders/}).click();
if(await cust.locator('#sum').isVisible())await cust.click('#sum');
const slot1=await order(cust,'1 mirchi bajji',null,null);ok('name and number are remembered',await cust.inputValue('#cphone')=='9876543210');await tap(cust,'Place order');await see(cust,'Sent to the shop');
ok('staff see a returning customer',await see(staff,/1 collected before/));
await tap(cust,'Cancel order');ok('cancel asks first',await see(cust,/again to confirm/));await tap(cust,'Cancel order');ok('customer can cancel',await see(cust,/Cancelled/));ok('staff list drops it',await see(staff,'No orders waiting.'));await tap(cust,'OK');
if(!P){const c2=await page(cc,'','customer 2');await see(c2,/What would you like/);
 await order(cust,'1 egg bajji',null,null,1);await order(c2,'1 aloo bajji','Ravi','9123456780',1);
 await Promise.all([tap(cust,'Place order'),tap(c2,'Place order')]);ok('two orders at the same moment both arrive',await see(cust,'Sent to the shop')&&await see(c2,'Sent to the shop'));
 await staff.waitForFunction(()=>document.querySelectorAll('.ord').length==2);const nos=await staff.locator('.ord h3').allInnerTexts();ok('and get different tokens',new Set(nos.map(x=>x.match(/\d+/)[0])).size==2);
 ok('that time now shows Full',await(async()=>{await c2.fill('#msg','1 aloo bajji');await c2.press('#msg','Enter');await tap(c2,"Yes, that's right");return see(c2,'Full')})());
 await staff.getByRole('button',{name:"Can't make it"}).first().click();ok('customer hears when the shop declines',await see(cust,/cannot make this order/)||await see(c2,/cannot make this order/));
 await c2.locator('.slots button:not([disabled])').first().click();await cc.setOffline(true);await tap(c2,'Place order');ok('no internet: customer is told it is not confirmed',await see(c2,/could not confirm/,30000));
 await cc.setOffline(false);await c2.waitForTimeout(3000);await tap(c2,'Place order');await c2.waitForFunction(()=>document.querySelectorAll('.tick,.b .acts').length>=2,null,{timeout:30000});await staff.waitForTimeout(1500);
 const all=await staff.evaluate(()=>ZP.list.filter(o=>o.name=='Ravi').length);ok('trying again does not order twice',all==2);
 ok('customer 2 cannot read customer 1\'s order',await c2.evaluate(()=>new Promise(r=>{const un=ZP.store.watchOrder(ZP.shop.day+'-1',o=>r(o===null))})))}
// two finished days: yesterday, and one old enough to be deleted
const back=k=>new Date(Date.now()+330*6e4-k*864e5+(P?at-realNow():0)).toISOString().slice(0,10),Y=back(1),OLD=back(40);
const old=(day,no,st,total,mins)=>({id:day+'-'+no,no,day,st,total,slot:1140,name:'Old Customer',phone:'9000000001',l:JSON.stringify([{n:'Egg Bajji',q:2,p:50}]),key:'o'+no,uid:'z',here:true,made:Date.parse(day+'T12:00:00Z'),t:{ok:Date.parse(day+'T12:02:00Z'),here:Date.parse(day+'T13:00:00Z'),done:Date.parse(day+'T13:00:00Z')+mins*6e4}});
const olds=[old(Y,1,'done',100,3),old(Y,2,'done',200,5),old(Y,3,'missed',100,1),old(OLD,1,'done',70,1)];
if(P)await staff.evaluate(os=>{const K='zippick-practice-bcd',d=JSON.parse(localStorage.getItem(K));os.forEach(o=>d.orders[o.id]=o);localStorage.setItem(K,JSON.stringify(d))},olds);
else for(const o of olds){const v=x=>typeof x=='string'?{stringValue:x}:typeof x=='boolean'?{booleanValue:x}:{integerValue:x},ts=x=>({timestampValue:new Date(x).toISOString()}),{id,t,made,...r}=o;
 const q=await fetch('http://127.0.0.1:8080/v1/projects/demo-zippick/databases/(default)/documents/shops/bcd/orders?documentId='+id,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify({fields:{...Object.fromEntries(Object.entries(r).map(([k,x])=>[k,v(x)])),made:ts(made),t:{mapValue:{fields:Object.fromEntries(Object.entries(t).map(([k,x])=>[k,ts(x)]))}}}})});if(!q.ok)throw Error(await q.text())}
await staff.addInitScript(()=>{window.seen='';const o=new MutationObserver(()=>window.seen+=document.getElementById('main')?.innerText+'|');o.observe(document,{childList:true,subtree:true})});
await staff.reload();ok('after a reload it warns that sound is off',await see(staff,/Sound is off/));await tap(staff,'Turn on the sound');ok('a reload does not flash the sign-in or closed screen',await staff.evaluate(()=>/Opening the staff screen/.test(seen)&&!/Staff sign-in|Not open yet/.test(seen)));ok('sound works again after a reload',await playing('quiet'));
await tap(staff,'Summary');await see(staff,'Recent days');const sumT=()=>staff.locator('main').innerText();let tx=await sumT();
ok('today: sales count only collected orders',/₹150\s*sales/.test(tx)&&/1\s*collected/.test(tx));ok('today: time to accept is known',!/Not known yet/.test(tx)&&/accept/.test(tx));await snap(staff,'sum1');
await tap(staff,'Yesterday');tx=await sumT();ok('yesterday was summed up',/₹300\s*sales/.test(tx)&&/2\s*collected/.test(tx)&&/1\s*not collected/.test(tx));ok('its time to accept is right',/accept\s*2 minutes/.test(tx));ok('its top item is right',/Egg Bajji\s*6/.test(tx));await snap(staff,'sum2');
await staff.waitForTimeout(1500);const kept=await staff.evaluate(async()=>({s:await ZP.store.summaries('2000-01-01'),o:await ZP.store.ordersBetween('2000-01-01','2999-01-01')}));
ok('an old day is summed up before its orders are deleted',kept.s.some(x=>x.day==OLD&&x.sales==70)&&!kept.o.some(o=>o.day==OLD));ok('newer orders are kept',kept.o.filter(o=>o.day==Y).length==3);
ok('summaries hold no names or phone numbers',!/9000000001|Old Customer|98765/.test(JSON.stringify(kept.s)));
await staff.setViewportSize({width:320,height:800});ok('summary fits 320 px',await staff.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await staff.setViewportSize({width:390,height:844});
await staff.getByRole('button',{name:/^Orders/}).click();
// the staff phone goes quiet: seen from a customer phone five minutes later
await cust.clock.setSystemTime((P?+at:Date.now())+9*6e4);ok('customer cannot order when the staff phone goes quiet',await see(cust,/not connected right now/));
await cust.clock.setSystemTime(P?await staff.evaluate(()=>Date.now()):realNow());ok('and can again when it is back',await see(cust,/anything else|Same as last|What would you like/));
ok('the staff page keeps reporting in',await staff.waitForFunction(()=>ZP.beat>0,null,{timeout:9000}).then(()=>true,()=>false));
if(!P){await tap(staff,'Sign out');ok('signing out asks first',await see(staff,/Signing out stops new orders/));await tap(staff,'Sign out');ok('staff are signed out',await see(staff,'Staff sign-in'));ok('customer cannot order after staff sign out',await see(cust,/paused new orders/));
 await staff.evaluate(()=>ZP.store.testSignIn('owner@example.com'));await see(staff,'New orders paused');await tap(staff,'Start again');ok('staff can sign in and start again',await see(cust,/anything else|Same as last|What would you like/))}
await tap(staff,'Pause new orders');const cdp=await staff.context().newCDPSession(staff),mf=await cdp.send('Page.getAppManifest'),bad2=(await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map(x=>x.errorId).filter(x=>x!='in-incognito');
ok('staff page can be installed '+bad2+mf.errors.map(x=>x.message),!!mf.data&&!mf.errors.length&&!bad2.length&&JSON.parse(mf.data).start_url=='./');
ok('customer page does not ask to be installed',await cust.locator('link[rel=manifest]').count()==0);
await staff.evaluate(()=>{const v=new Event('beforeinstallprompt',{cancelable:true});v.prompt=async()=>{window.asked=1};dispatchEvent(v)});await tap(staff,'Install the staff app');ok('Install button opens the phone\'s install question',await staff.evaluate(()=>window.asked==1));
ok('customer sees the pause',await see(cust,/paused new orders/));
for(const w of[320,390]){for(const[p,m]of[[cust,'customer'],[staff,'staff']]){await p.setViewportSize({width:w,height:800});ok(`${m} page fits ${w} px`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}}
ok('no page errors '+errs.join(' | '),!errs.length);
console.log(n,'passed,',bad,'failed');await br.close();srv.close();process.exit(bad?1:0);
