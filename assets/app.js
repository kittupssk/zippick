{
const $=i=>document.getElementById(i),MIN=6e4,Q=15*MIN,SHOP=window.SHOP||null,ROOT=new URL('..',document.currentScript.src).href,KEY='zippick-'+(SHOP?SHOP.code:'demo');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rs=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN'),tm=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});
// name, Telugu, price, minutes, picture, on sample menu
const CAT=[['Idli (4 pcs)','ఇడ్లీ',40,2,'idli',1],['Plain Dosa','ప్లెయిన్ దోశ',50,4,'dosa',1],['Masala Dosa','మసాలా దోశ',70,5,'masala',1],['Rawa Dosa','రవ్వ దోశ',75,7,'rawa',1],['Upma Dosa','ఉప్మా దోశ',80,6,'masala',1],['Puri (3 pcs)','పూరి',55,5,'puri',1],['Vada (2 pcs)','వడ',45,3,'vada',1],['Upma','ఉప్మా',40,2,'upma',1],['Pesarattu','పెసరట్టు',65,6,'pesar',1],['Filter Coffee','ఫిల్టర్ కాఫీ',25,2,'cup',1],['Tea','టీ',15,2,'cup',0],['Onion Dosa','ఉల్లి దోశ',65,5,'masala',0],['Set Dosa','సెట్ దోశ',60,5,'puri',0],['Uttapam','ఊతప్పం',70,7,'puri',0],['Pongal','పొంగల్',50,2,'upma',0],['Mysore Bonda','మైసూర్ బోండా',45,4,'puri',0]];
const like=n=>{n=n.toLowerCase();const m=[['rawa','rawa'],['pesar','pesar'],['masala|onion|upma dosa','masala'],['dosa','dosa'],['idli|idly','idli'],['puri|poori|bonda|uttapam','puri'],['vada','vada'],['upma|pongal','upma'],['bajji|bujji|pakod|punugu','bajji'],['tea|coffee|chai','cup']];return(m.find(x=>new RegExp(x[0]).test(n))||[0,'plate'])[1]};
const teOf=n=>(CAT.find(c=>c[0].toLowerCase()===n.toLowerCase())||[])[1]||'';
const food={
idli:'<g fill="#fffdf6" stroke="#dccfb4" stroke-width="1.5"><ellipse cx="38" cy="39" rx="13" ry="10"/><ellipse cx="60" cy="38" rx="13" ry="10"/><ellipse cx="40" cy="57" rx="13" ry="10"/><ellipse cx="62" cy="56" rx="13" ry="10"/></g>',
dosa:'<path d="M18 58 74 28q9 1 8 11L28 70q-10 0-10-12" fill="#dd9234"/><path d="M18 58 74 28q4 0 6 4L24 63" fill="#efb35a"/>',
masala:'<path d="M24 62 50 24 80 60Q52 74 24 62" fill="#d98a2b"/><path d="M50 24 80 60q-10 6-20 7" fill="#efb35a"/><ellipse cx="40" cy="62" rx="14" ry="6" fill="#f3cf3f"/><path d="m34 60 5 3m4-4 5 3" stroke="#3c8a3a" stroke-width="2.5"/>',
rawa:'<path d="M20 34 72 24 82 56 32 70Z" fill="#e6a74a"/><g fill="#fff0c9"><circle cx="34" cy="42" r="3"/><circle cx="48" cy="36" r="2"/><circle cx="62" cy="34" r="3"/><circle cx="44" cy="52" r="3"/><circle cx="58" cy="46" r="2"/><circle cx="70" cy="50" r="3"/><circle cx="56" cy="58" r="2"/></g>',
puri:'<g stroke="#b86a16" stroke-width="1.5"><circle cx="38" cy="42" r="15" fill="#eda63c"/><circle cx="62" cy="42" r="15" fill="#f4b850"/><circle cx="50" cy="58" r="15" fill="#f9c868"/></g>',
vada:'<g fill="none" stroke="#a75a1a" stroke-width="11"><circle cx="38" cy="44" r="9"/><circle cx="61" cy="54" r="9" stroke="#bd6d25"/></g>',
upma:'<path d="M26 60q0-30 24-30t24 30q-24 12-48 0" fill="#f4dc9a"/><path d="m38 46 5 3m8-9 4 4m6 8 5-2m-20 8 5 1" stroke="#3c8a3a" stroke-width="3"/>',
pesar:'<path d="M18 58 74 28q9 1 8 11L28 70q-10 0-10-12" fill="#789a35"/><path d="M18 58 74 28q4 0 6 4L24 63" fill="#a0bd55"/>',
cup:'<path d="M34 30h32l-4 36H38Z" fill="#dfe4e8" stroke="#98a3ab"/><ellipse cx="50" cy="31" rx="16" ry="5" fill="#8a4a22"/><path d="M44 20q4-5 0-9m10 9q4-5 0-9" fill="none" stroke="#b9a08f" stroke-width="2"/>',
bajji:'<g stroke="#a85a12" stroke-width="1.5"><path d="M22 44q22-20 50-10 6 8-4 12-26 10-46-2" fill="#e9a02f"/><path d="M28 60q22-18 50-8 6 8-4 12-26 10-46-4" fill="#f3b84a"/></g><path d="m22 44-7-5m13 21-7-4" stroke="#3c8a3a" stroke-width="3"/>',
plate:'<circle cx="50" cy="50" r="18" fill="#f3cf6a"/>'};
const pic=k=>`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="46" fill="#aeb7bd"/><circle cx="50" cy="49" r="46" fill="#dde3e7"/><circle cx="50" cy="49" r="37" fill="#f3f6f7"/>${food[k]||food.plate}</svg>`;

const mk=(id,n,p,m,st=null,te='',off=false)=>({id,n,te:te||teOf(n),p,m,st,off,k:like(n)});
// a real shop page starts from its own menu, with no sample orders
const fromShop=()=>({menu:SHOP.menu.map((r,i)=>mk(i+1,r.n,r.p,r.m,r.st,r.te,r.off)),name:SHOP.name,plates:SHOP.plates,cap:SHOP.cap,veg:SHOP.veg,rev:SHOP.rev,nid:SHOP.menu.length+1});
function seed(){if(SHOP)return{upi:'',open:true,extra:0,no:1,cart:{},last:[],orders:[],...fromShop()};const menu=CAT.filter(c=>c[5]).map((c,i)=>mk(i+1,c[0],c[2],c[3],c[0]=='Pesarattu'?6:null));const now=Date.now();
 const o=(no,name,code,l,at,st)=>({no,pay:'s'+no,name,code,at:now+at*MIN,st,mine:false,l:l.map(([id,q])=>{const x=menu.find(i=>i.id==id);return{id,n:x.n,q,p:x.p,m:x.m}})});
 return{veg:true,name:'Sri Balaji Tiffin Centre',upi:'',open:true,extra:0,plates:4,cap:5,menu,nid:50,no:14,cart:{},last:[[3,2],[10,1]],orders:[o(11,'Lakshmi','4821',[[1,2],[10,2]],2,'ready'),o(12,'Ravi','7306',[[3,2],[2,1]],8,'make'),o(13,'Farhan','1594',[[4,1],[6,2]],15,'make')]}}
let S,ui={tab:'buy',sub:'orders',slot:null,menu:false,review:false,ask:null,lang:'en',log:[],name:'',way:'pick',draft:null,sname:'',code:'',paste:'',msg:''},undo=null,pending=null,dl=null;
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
S=load()||seed();
if(SHOP&&S.rev!=SHOP.rev){Object.assign(S,fromShop(),{cart:{},last:[]});save()} // the Excel file changed
const veg=()=>S.veg?'<small>All vegetarian</small>':'';
const lib=()=>window.XLSX?Promise.resolve():new Promise((y,n)=>{const c=document.createElement('script');c.src=ROOT+'assets/xlsx.full.min.js';c.onload=y;c.onerror=n;document.head.append(c)});
const item=id=>S.menu.find(x=>x.id==id),can=x=>x&&!x.off&&x.st!==0;
const lines=()=>Object.entries(S.cart).map(([id,q])=>({x:item(id),q})).filter(l=>can(l.x)&&l.q>0).map(l=>({...l,q:l.x.st==null?l.q:Math.min(l.q,l.x.st)}));
const total=()=>lines().reduce((a,l)=>a+l.x.p*l.q,0),sum=o=>o.l.reduce((a,l)=>a+l.p*l.q,0);
function wait(){const soon=Date.now()+30*MIN;let w=0,mx=2;for(const o of S.orders)if(o.st=='make'&&o.at<soon)for(const l of o.l)w+=l.m*l.q;for(const l of lines()){w+=l.x.m*l.q;mx=Math.max(mx,l.x.m)}return Math.max(mx,Math.ceil(w/S.plates))+S.extra}
function slots(){const f=Math.ceil((Date.now()+wait()*MIN)/Q)*Q;return Array.from({length:6},(_,i)=>{const t=f+i*Q,n=S.orders.filter(o=>/make|ready/.test(o.st)&&Math.floor(o.at/Q)*Q==t).length;return{t,left:S.cap-n}})}
let tt;function toast(m,u,ms){clearTimeout(tt);$('toast').innerHTML=e(m)+(u?' <button data-a="undo">Undo</button>':'');$('toast').hidden=false;tt=setTimeout(()=>$('toast').hidden=true,ms||(u?9000:4000))}
function beep(){try{const a=new AudioContext();[0,.25].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.15)})}catch{}}

const NUM={a:1,an:1,one:1,won:1,two:2,to:2,too:2,three:3,tree:3,four:4,for:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,'ఒక':1,'ఒకటి':1,'రెండు':2,'మూడు':3,'నాలుగు':4,'ఐదు':5,'ఆరు':6,'ఏడు':7,'ఎనిమిది':8,'తొమ్మిది':9,'పది':10};
const NW='(\\d+|'+Object.keys(NUM).sort((a,b)=>b.length-a.length).join('|')+')',nq=w=>+w||NUM[w];
// speech recognisers often mishear food names, so both the menu and the message go through this
const FIX=[[/\b(idly|idlis|idle|italy|iddli|itli|idlies)\b/g,'idli'],[/\b(poori|pooris|puris|poories)\b/g,'puri'],[/\b(dosas|dosai|dose|doses|those|dosha|dhosa)\b/g,'dosa'],[/\b(rava|ravva|rawa|lava)\b/g,'rawa'],[/\b(vadas|wada|wadas|vade|bada)\b/g,'vada'],[/\b(upama|oopma|uppma|opma)\b/g,'upma'],[/\b(pesara attu|pesaratu|pesarattu)\b/g,'pesarattu'],[/\b(masal|massala|masla)\b/g,'masala'],[/\bcoffees|kaapi|kapi\b/g,'coffee'],[/\b(bujji|bajji|bajjis|bhaji|bajii)\b/g,'bajji'],[/\b(mirchi|mirch|mirchy)\b/g,'mirchi'],
 [/\b(punugula|punugu|punuglu)\b/g,'punugulu'],[/\b(pakora|pakoras|pakodi|pakodas|pakodis)\b/g,'pakoda'],[/\b(alu|aaloo|allu)\b/g,'aloo'],[/బజ్జీ/g,'బజ్జి'],[/ఇడ్లీ/g,'ఇడ్లి'],[/దోస|దోసె|దోశె/g,'దోశ'],[/పూరీ/g,'పూరి'],[/మసాల(?!ా)/g,'మసాలా'],[/ప్లేన్|ప్లైన్/g,'ప్లెయిన్'],[/రవ్వ|రవా|రవ(?=\s)/g,'రవ్వ']];
const norm=t=>FIX.reduce((s,[a,b])=>s.replace(a,b),String(t).toLowerCase().replace(/[,.&+!?;]/g,' ').replace(/\s+/g,' ')),short=n=>norm(n.replace(/\s*\(.*?\)/g,'')).trim(),esc=n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const words=l=>l.map(x=>x.q+' '+x.n.replace(/\s*\(.*?\)/g,'')).join(', ');
const me=t=>`<div class="b me">${e(t)}</div>`,bot=h=>`<div class="b">${h}</div>`;
const usual=()=>(S.last||[]).map(([id,q])=>({x:item(id),q})).filter(l=>can(l.x));
function read(t){ // turns a typed or spoken message into changes to the order
 let s=' '+norm(t)+' ';const names=[],got=[],tail=n=>n.split(' ').pop();
 const cut=/\b(remove|cancel|delete|without|no|don't)\b|వద్దు|తీసేయ|క్యాన్సిల్/.test(s),set=/\b(change|make|only|instead)\b|మాత్రమే/.test(s);
 for(const x of S.menu){const n=short(x.n);names.push([n,x]);if(x.te)names.push([norm(x.te),x]);if(tail(n)!=n&&S.menu.filter(y=>tail(short(y.n))==tail(n)).length==1)names.push([tail(n),x])}
 names.sort((a,b)=>b[0].length-a[0].length);
 for(const[n,x]of names){if(got.some(g=>g.x==x))continue;const m=s.match(new RegExp('(?:\\s'+NW+'\\s*(?:x|plates?|cups?|ప్లేట్లు|ప్లేట్)?\\s*(?:of\\s)?)?\\s?'+esc(n)+'(?:\\s(?:to|as)\\s(\\d+|\\w+))?'));
  if(m&&/\s/.test(s[m.index]+(s[s.indexOf(n,m.index)-1]||''))){const after=set&&m[2]&&nq(m[2]);s=s.slice(0,m.index)+' '+(m[2]&&!after?' '+m[2]:'')+' '+s.slice(m.index+m[0].length);got.push({x,q:after||(m[1]?nq(m[1]):1)})}}
 // a dish family on its own, such as just "dosa"
 let ask=null;for(const w of['dosa','దోశ','bajji','బజ్జి','idli']){const m=s.match(new RegExp('(?:\\s'+NW+'\\s*)?\\s?'+w));if(m&&!cut){const o=S.menu.filter(x=>can(x)&&(short(x.n)+' '+norm(x.te)).includes(w));if(o.length){ask={w,q:m[1]?nq(m[1]):1,ids:o.map(x=>x.id)};break}}}
 return{got,cut,set,ask,rest:s}}
function put(x,q,few){const mx=Math.min(20,x.st??20);if(q>mx)few.push(`${mx} ${x.n}`);S.cart[x.id]=Math.min(q,mx)}
function say(t,spoken){t=t.trim().slice(0,200);if(!t)return;const L=ui.log;L.push([1,t]);ui.ask=null;let back='';
 const r=m=>{L.push([0,m]);back+=m+' '};
 if(!S.open)r('Sorry, the shop is not taking orders right now.');
 else{const{got,cut,set,ask,rest}=read(t),n=lines().length,has=q=>q.test(rest);
  const at=n&&!ui.review&&t.match(/(\d{1,2})[:.\s]?(\d{2})\b/),sl=at&&slots().find(s=>s.left>0&&new Date(s.t).getHours()%12==at[1]%12&&new Date(s.t).getMinutes()==+at[2]);
  if(got.length||ask){const no=[],few=[];for(const g of got){if(cut)delete S.cart[g.x.id];else if(!can(g.x))no.push(g.x.n);else put(g.x,(set?0:S.cart[g.x.id]||0)+g.q,few)}
   ui.menu=false;ui.review=true;ui.slot=null;if(no.length)r(no.join(', ')+' is sold out today.');if(few.length)r('I can only do '+few.join(', ')+' in one order.');if(ask){ui.ask=ask;r(`Which ${ask.w} would you like?`)}}
  else if(sl){ui.slot=sl.t}
  else if(n&&!ui.review&&has(/\b(soonest|now|asap|soon)\b|ఇప్పుడు/))ui.slot=0;
  else if(n&&ui.review&&has(/\b(yes|yeah|yep|ok|okay|correct|confirm|right|done)\b|\b(avunu|sare)\b|అవును|సరే|కరెక్ట్/)){ui.review=false;back='Order confirmed. When will you collect it?'}
  else if(cut||has(/clear|start again/)){S.cart={};ui.slot=null;ui.review=false;r('Your order is cleared. Nothing has been paid.')}
  else if(has(/how long|time|wait|ready|ఎంత సేపు/))r(`About ${wait()} minutes if you order now.`);
  else if(has(/same|again|usual|last/)&&usual().length){usual().forEach(l=>S.cart[l.x.id]=l.q);ui.review=true}
  else{ui.menu=true;r(has(/menu|list|price|what|మెనూ/)?'Here is the menu.':'I did not find that on the menu. Please pick from the list.')}}
 ui.log=L.slice(-8);commit();down();
 if(spoken){const l=lines();if(ui.review&&l.length&&!ui.ask)back+=words(l.map(l=>({q:l.q,n:l.x.n})))+`. ${total()} rupees. Is that right?`;tell(back)}}
const down=()=>requestAnimationFrame(()=>scrollTo(0,document.documentElement.scrollHeight));
function tell(t){try{const y=window.speechSynthesis;if(!y||!t.trim())return;y.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-IN';y.speak(u)}catch{}}
// ---- voice ----
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
const NOVOICE='Voice does not work in this window. Allow the microphone for this page, or tap the box below and use the microphone on your keyboard, then press Send.';
const vbox=(h)=>{$('voice').innerHTML=h;$('voice').hidden=!h;$('compose').hidden=!!h};
function hush(){const r=rec;rec=null;if(r){r.onend=r.onerror=r.onresult=null;try{r.abort()}catch{}}vbox('')}
function listen(){try{window.speechSynthesis?.cancel()}catch{}
 if(!SR){vbox('');toast(NOVOICE,0,12000);$('msg').focus();return}
 hush();const r=rec=new SR();let heard='',err='';r.lang=ui.lang=='te'?'te-IN':'en-IN';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
 vbox(`<div class="lis"><span class="dot"></span><b id="vt" aria-live="polite">Listening. Say your order</b></div><div class="row sp"><div class="row" role="group" aria-label="Language">${[['en','English'],['te','తెలుగు']].map(([k,n])=>`<button type="button" data-a="lang" data-k="${k}" aria-pressed="${ui.lang==k}">${n}</button>`).join('')}</div><div class="row"><button type="button" data-a="hush">Cancel</button><button type="button" class="p" data-a="stopv">Done</button></div></div>`);
 r.onresult=v=>{heard=[...v.results].map(x=>x[0].transcript).join(' ').trim();if(heard&&$('vt'))$('vt').textContent=heard};
 r.onerror=v=>{err=v.error};
 r.onend=()=>{if(rec!=r)return;rec=null;vbox('');if(heard)return say(heard,true);
  if(/not-allowed|service-not-allowed/.test(err))toast(NOVOICE,0,12000);
  else if(err=='audio-capture')toast('No microphone was found on this device.');
  else if(err=='language-not-supported')toast('This browser cannot listen in that language. Try English.');
  else if(err=='network')toast('Voice needs an internet connection. Please type your order.');
  else if(err!='aborted')toast('I did not hear anything. Tap the microphone and try again.')};
 try{r.start()}catch{rec=null;vbox('');toast(NOVOICE,0,12000)}}

function vBuy(){
 const mine=S.orders.filter(o=>o.mine&&o.st!='done').slice(-3),L=lines(),U=usual(),H=[];
 const sl=slots();if(ui.slot&&!sl.some(s=>s.t==ui.slot&&s.left>0))ui.slot=null;
 for(const o of mine)H.push(me(words(o.l)),o.st=='refund'?`<div class="b"><b>Token ${o.no} is cancelled.</b> ${rs(sum(o))} goes back to your UPI account automatically (pretend refund).<div class="acts"><button data-a="hide" data-id="${o.no}">OK</button></div></div>`:
 `<div class="tick ${o.st=='ready'?'rdy':''}"><b>Token ${o.no}. ${o.st=='ready'?'Ready now, come and collect':'Paid. Being made for '+tm(o.at)}</b><span class="code">${o.code}</span><span>Show this pickup code at the counter</span>${o.st=='make'&&o.at-Date.now()>10*MIN?`<button data-a="cancel" data-id="${o.no}">Cancel and refund</button>`:''}</div>`);
 if(!S.open)return`<div class="chat">${H.join('')}${bot('Sorry, the shop is not taking orders right now. Please check again soon.')}</div>`;
 H.push(bot(mine.length?'Would you like anything else?':U.length?'Welcome! Same as last time?':'Welcome! What would you like today?'));
 if(U.length&&!mine.length)H.push(`<div class="b card"><div class="pics">${U.slice(0,3).map(l=>pic(l.x.k)).join('')}</div><div class="in"><b>${e(words(U.map(l=>({q:l.q,n:l.x.n}))))}</b><small>${rs(U.reduce((a,l)=>a+l.x.p*l.q,0))}</small></div><div class="acts"><button data-a="again">Order again</button><button data-a="menu">See menu</button></div></div>`);
 else H.push('<div class="chips"><button data-a="menu">See menu</button></div>');
 if(!ui.log.length&&!L.length)H.push('<div class="chips"><button class="p" data-a="mic">Speak your order</button></div>');
 ui.log.forEach(([m,t])=>H.push(m?me(t):bot(e(t))));
 if(ui.menu)H.push(`<div class="b card wide"><div class="in"><b>Menu</b> ${veg()}${S.menu.map(x=>{const q=S.cart[x.id]||0,ok=can(x);return`<div class="item ${ok?'':'off'}">${pic(x.k)}<div><b>${e(x.n)}</b>${x.te?`<div class="te" lang="te">${e(x.te)}</div>`:''}<small>${rs(x.p)}, ${!ok?'sold out':x.st!=null&&x.st<=10?`only ${x.st} left`:`about ${x.m} min`}</small></div>${!ok?'':q?`<div class="qty"><button data-a="q" data-id="${x.id}" data-d="-1" aria-label="One less ${e(x.n)}">−</button><b>${q}</b><button data-a="q" data-id="${x.id}" data-d="1" aria-label="One more ${e(x.n)}">+</button></div>`:`<button data-a="q" data-id="${x.id}" data-d="1" aria-label="Add ${e(x.n)}">Add</button>`}</div>`}).join('')}</div></div>`);
 if(ui.ask)H.push(`<div class="chips">${ui.ask.ids.map(i=>item(i)).filter(can).map(x=>`<button data-a="which" data-id="${x.id}">${e(x.n)}, ${rs(x.p)}</button>`).join('')}</div>`);
 if(L.length&&ui.review&&!ui.menu)H.push(`<div class="b card wide"><div class="in"><b>Is this right?</b>${L.map(l=>`<div class="rev"><span>${e(l.x.n)}<small>${rs(l.x.p*l.q)}</small></span><div class="qty"><button data-a="q" data-id="${l.x.id}" data-d="-1" aria-label="One less ${e(l.x.n)}">−</button><b>${l.q}</b><button data-a="q" data-id="${l.x.id}" data-d="1" aria-label="One more ${e(l.x.n)}">+</button></div></div>`).join('')}<div class="tot"><span>Total</span><span>${rs(total())}</span></div><button class="p" data-a="yes">Yes, that's right</button></div><div class="acts"><button data-a="mic">Speak a change</button><button data-a="menu">Pick from menu</button></div></div>`);
 if(L.length&&!ui.menu&&!ui.review){H.push(me(words(L.map(l=>({q:l.q,n:l.x.n})))),bot(`That is <b>${rs(total())}</b>. When will you collect it?`),
  `<div class="slots"><button data-a="slot" data-t="0" aria-pressed="${ui.slot===0}">${tm(Date.now()+wait()*MIN)}<small>Soonest</small></button>${sl.slice(0,5).map(s=>`<button data-a="slot" data-t="${s.t}" aria-pressed="${ui.slot==s.t}" ${s.left<1?'disabled':''}>${tm(s.t)}<small>${s.left<1?'Full':s.left+' places'}</small></button>`).join('')}</div>`,
  `<div class="chips"><button data-a="edit">Change my order</button></div>`);
  if(ui.slot!=null)H.push(me(ui.slot?tm(ui.slot):'As soon as possible'),`<div class="b card wide"><div class="in"><label for="cname">What name should I put on the token?<input id="cname" maxlength="40" autocomplete="given-name" value="${e(ui.name)}"></label><button class="p" data-a="pay">Pay ${rs(total())} with UPI</button><small>Paid now, so you only collect at the counter.</small></div></div>`)}
 return`<div class="chat">${H.join('')}</div>`}

function vShop(){const live=S.orders.filter(o=>o.st=='make').sort((a,b)=>a.at-b.at),rdy=S.orders.filter(o=>o.st=='ready'),paid=S.orders.filter(o=>o.st!='refund'),ck={};live.forEach(o=>o.l.forEach(l=>ck[l.n]=(ck[l.n]||0)+l.q));
 const sub=`<div class="sub">${[['orders','Orders'],['menu','Menu and prices'],['set','Shop settings']].map(([k,n])=>`<button data-a="sub" data-k="${k}" aria-pressed="${ui.sub==k}">${n}</button>`).join('')}</div>`;
 const ctl=`<div class="box" style="margin-bottom:22px"><div class="row sp"><h3>${S.open?'Taking orders':'Orders paused'}</h3><button class="${S.open?'':'p'}" data-a="open">${S.open?'Pause orders':'Start taking orders'}</button></div><div class="row"><span>Kitchen is busy? Add wait time:</span>${[0,5,10,20].map(n=>`<button data-a="extra" data-n="${n}" ${S.extra==n?'class="p"':''} aria-pressed="${S.extra==n}">${n?'+'+n+' min':'None'}</button>`).join('')}</div></div>`;
 if(ui.sub=='orders')return sub+ctl+`<div class="nums"><div><b>${live.length}</b>to make</div><div><b>${rdy.length}</b>waiting for pickup</div><div><b>${rs(paid.reduce((a,o)=>a+sum(o),0))}</b>paid in ${paid.length} orders</div></div>
 <div class="two"><section><h2>Cook now</h2><div class="cook">${Object.entries(ck).map(([n,q])=>`<span>${q} ${e(n)}</span>`).join('')||'<p>Nothing to cook. New orders appear here with a sound.</p>'}</div>${live.map(o=>`<div class="ord"><div class="row sp"><h3>Token ${o.no} · ${e(o.name)}</h3><b>${tm(o.at)}${o.at<Date.now()?' (late)':''}</b></div><ul>${o.l.map(l=>`<li><b>${l.q}</b> ${e(l.n)}</li>`).join('')}</ul><div class="row"><button class="p" data-a="ready" data-id="${o.no}">Ready</button><button data-a="refuse" data-id="${o.no}">Can't make it, refund</button></div></div>`).join('')}</section>
 <section class="side"><form class="box" id="cf"><h2>Hand over</h2><label for="code">Customer's pickup code<input id="code" inputmode="numeric" maxlength="4" autocomplete="off" style="font-size:28px;letter-spacing:.2em"></label><button class="p">Check code</button><p id="cm" class="err" role="alert"></p></form><h3 style="margin:18px 0 8px">Ready to collect</h3>${rdy.map(o=>`<div class="ord rdy"><div class="row sp"><b>Token ${o.no} · ${e(o.name)}</b><span>${o.l.reduce((a,l)=>a+l.q,0)} items</span></div></div>`).join('')||'<p class="s">Nothing waiting.</p>'}</section></div>`;
 if(ui.sub=='menu')return sub+`<div class="row sp"><h2>Menu and prices</h2><div class="row"><button data-a="file" data-m="upd">Update from Excel</button>${dl?'<button data-a="dlmenu">Download menu</button>':''}</div></div><p class="s" style="margin:6px 0">${SHOP?`In this test version, changes here stay in this browser only. To change the menu for everyone, edit shops/${SHOP.code}.xlsx on GitHub.`:'Changes save as you type. Paid orders keep their old price.'} Leave stock blank if you don't count it.</p><p class="err" role="alert">${e(ui.msg)}</p>${S.menu.map(x=>`<div class="ed"><label class="nm">Item<input id="n${x.id}" data-f="n" data-id="${x.id}" maxlength="60" value="${e(x.n)}"></label><label>Price ₹<input id="p${x.id}" data-f="p" data-id="${x.id}" inputmode="decimal" value="${x.p}"></label><label>Minutes<input id="m${x.id}" data-f="m" data-id="${x.id}" inputmode="numeric" value="${x.m}"></label><label>Stock<input id="s${x.id}" data-f="st" data-id="${x.id}" inputmode="numeric" value="${x.st??''}"></label><div class="ac"><button data-a="off" data-id="${x.id}" class="${x.off?'p':''}">${x.off?'Bring back':'Sold out'}</button><button data-a="del" data-id="${x.id}" aria-label="Remove ${e(x.n)}">Remove</button></div></div>`).join('')}<p style="margin-top:14px"><button class="p" data-a="add">Add an item</button></p>`;
 return sub+`<div class="sec" style="max-width:520px"><h2>Shop settings</h2><label>Shop name<input id="g-name" data-g="name" maxlength="50" value="${e(S.name)}"></label><label>Plates the kitchen makes at one time<input id="g-plates" data-g="plates" inputmode="numeric" value="${S.plates}"><small>Used to work out the wait. For dosas, this is how many fit on the tawa.</small></label><label>Most orders in each 15 minutes<input id="g-cap" data-g="cap" inputmode="numeric" value="${S.cap}"><small>When a time is full, customers must choose another.</small></label></div>`}

// SriBalajiBujjiCenter or Sri Balaji Bujji Center -> sbbc
function codeOf(n){n=String(n||'').trim();const w=n.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);return(w.length>1&&n!=ui.code?w.map(x=>x[0]).join(''):w.join('')).toLowerCase().slice(0,20)}
const TAKEN=['assets','shops','scripts'],okCode=c=>/^[a-z0-9]{2,20}$/.test(c)&&!TAKEN.includes(c);
function vNew(){const W=[['pick','Tick a ready menu'],['paste','Paste a list'],['excel','Use Excel']];
 let b='';if(ui.way=='pick')b=`<p>Tick what the shop sells and correct the prices.</p><div class="pick">${CAT.map((c,i)=>`<div><input type="checkbox" id="c${i}" ${(ui.ticks?.[i]?.on??c[5])?'checked':''}><label for="c${i}">${e(c[0])}</label><input id="r${i}" inputmode="decimal" aria-label="Price of ${e(c[0])}" value="${e(ui.ticks?.[i]?.p??c[2])}"></div>`).join('')}</div><button class="p" data-a="fromticks" style="justify-self:start">Check the menu</button>`;
 if(ui.way=='paste')b=`<label for="paste">One item on each line, with its price at the end. A list from WhatsApp works.</label><textarea id="paste" rows="7" placeholder="Idli 40&#10;Masala Dosa - 70&#10;Puri 55/-">${e(ui.paste)}</textarea><button class="p" data-a="frompaste" style="justify-self:start">Check the menu</button>`;
 if(ui.way=='excel')b=`<p>The sheet needs two columns: <b>Item</b> and <b>Price</b>. <b>Minutes</b> and <b>Stock</b> are optional.</p><div class="row"><button class="p" data-a="file" data-m="new">Choose Excel or CSV file</button>${dl?'<button data-a="dltpl">Download blank sheet</button>':''}</div>`;
 const D=ui.draft,c=codeOf(ui.code||ui.sname);
 return`<div class="sec"><h2>Set up a shop on ZipPick</h2><div class="pick" style="max-width:700px"><label for="sname">Shop name<input id="sname" maxlength="50" value="${e(ui.sname)}"></label><label for="scode">Short name for the web address<input id="scode" maxlength="20" autocapitalize="off" value="${e(ui.code)}" placeholder="${e(codeOf(ui.sname))}"></label></div><p class="s">The shop's address will be <b id="addr">${e(ROOT+c)}</b></p></div><div class="sec"><h2>Add the menu</h2><div class="sub" style="margin:0">${W.map(([k,n])=>`<button data-a="way" data-k="${k}" aria-pressed="${ui.way==k}">${n}</button>`).join('')}</div>${b}<p class="err" role="alert">${e(ui.msg)}</p></div>${D?`<div class="box" id="chk"><h2>${D.ok.length} items ready</h2>${D.bad.length?`<p class="err">Skipped, please fix: ${D.bad.map(e).join('; ')}</p>`:''}<div class="pick">${D.ok.map(x=>`<span class="row sp"><span>${e(x.n)}</span><b>${rs(x.p)}</b></span>`).join('')}</div><button class="p" data-a="shopfile" ${D.ok.length?'':'disabled'}>Download the shop file</button><small>Add this Excel file to the shops folder on GitHub. The shop opens at its address a few minutes later.</small><button data-a="launch" ${D.ok.length?'':'disabled'}>Try it here first</button></div>`:''}`}

function draw(){$('shop').textContent=S.name;$('state').textContent=S.open?`Open. Ready in about ${wait()} minutes`:'Not taking orders right now';
 for(const k of['buy','shop','new'])$('t-'+k).setAttribute('aria-current',ui.tab==k);
 const f=document.activeElement?.id,main=$('main');main.innerHTML=ui.tab=='buy'?vBuy():ui.tab=='shop'?vShop():vNew();if(f&&main.querySelector('#'+CSS.escape(f)))$(f).focus();
 const n=lines().reduce((a,l)=>a+l.q,0);ui.n=n;bar();$('sum').textContent=`${n} item${n>1?'s':''}, ${rs(total())}. Done choosing`}
const bar=()=>{$('bar').hidden=!(ui.tab=='buy'&&S.open);$('sum').hidden=!(ui.menu&&ui.n)};
const commit=()=>{save();draw()};
const num=v=>{v=String(v??'').replace(/[₹,\s]|rs\.?|\/-/gi,'');return v===''||isNaN(v)?NaN:+v};
const okP=p=>p>0&&p<=10000;
function check(rows){const ok=[],bad=[],seen=new Set;for(const r of rows){const n=String(r.n??'').trim().slice(0,60),k=n.toLowerCase(),p=num(r.p);if(!n&&isNaN(p))continue;if(!n)bad.push('a row with no name');else if(!okP(p))bad.push(n+' (no valid price)');else if(seen.has(k))bad.push(n+' (listed twice)');else{seen.add(k);const c=CAT.find(c=>c[0].toLowerCase()==k||c[0].toLowerCase().replace(/ \(.*/,'')==k),m=num(r.m),s=num(r.s);ok.push({n,p,m:m>0&&m<=120?Math.round(m):c?c[3]:5,st:s>=0?Math.floor(s):null})}}return{ok,bad}}
const parse=t=>check(t.split(/\n/).filter(l=>l.trim()).map(l=>{const m=l.trim().match(/^(.*?)[\s\-–:=.,]*(?:₹|rs\.?)?\s*(\d+(?:\.\d+)?)\s*(?:\/-|rs\.?|rupees)?$/i);return m&&m[1]?{n:m[1].replace(/[\s\-–:=]+$/,''),p:m[2]}:{n:l.trim()}}));
function sheet(buf){const wb=XLSX.read(buf),r=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''}).slice(0,1000);const h=r.findIndex(x=>x.some(c=>/item|name|product/i.test(c))&&x.some(c=>/price|rate|mrp|cost/i.test(c)));if(h<0)throw 0;const f=q=>r[h].findIndex(c=>q.test(c)),a=f(/item|name|product/i),p=f(/price|rate|mrp|cost/i),m=f(/min|time|wait/i),s=f(/stock|qty|quantity/i);return check(r.slice(h+1).map(x=>({n:x[a],p:x[p],m:x[m],s:x[s]})))}
async function out(name,rows,info){try{await lib()}catch{return toast('Could not load the Excel tool. Check your connection.')}const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=[{wch:26},{wch:10},{wch:10},{wch:10}];const wb=XLSX.utils.book_new();if(info){const i=XLSX.utils.aoa_to_sheet(info);i['!cols']=[{wch:28},{wch:34}];XLSX.utils.book_append_sheet(wb,i,'Shop')}XLSX.utils.book_append_sheet(wb,ws,'Menu');try{await dl.save({filename:name,data:new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})})}catch{toast('The file was not saved.')}}
function place(p){if(S.orders.some(o=>o.pay==p.id))return; // same payment never makes two orders
 let code;do code=String(1000+Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/2**32*9000));while(S.orders.some(o=>/make|ready/.test(o.st)&&o.code==code));
 S.orders.push({no:S.no++,pay:p.id,name:p.name,code,at:p.at,st:'make',mine:true,l:p.l});for(const l of p.l){const x=item(l.id);if(x&&x.st!=null)x.st=Math.max(0,x.st-l.q)}
 S.cart={};S.last=p.l.map(l=>[l.id,l.q]);ui.slot=null;ui.menu=false;ui.review=false;ui.ask=null;ui.log=[];pending=null;$('ov').hidden=true;commit();beep();down();toast(SHOP?'Paid. Show your pickup code at the counter.':'Paid. Open the Shop screen to see the order arrive.')}
function refund(o){o.st='refund';for(const l of o.l){const x=item(l.id);if(x&&x.st!=null)x.st+=l.q}commit()}
function payBox(m=''){$('ov').innerHTML=`<div><h2>Pay ${rs(pending.t)}</h2><p>${e(m)||'In the real app, PhonePe or GPay opens here. Choose what should happen:'}</p><button class="p" data-a="payok">Payment works</button><button data-a="payslow">Paid, but the network drops</button><button data-a="payfail">Payment fails</button><button data-a="payx" style="border:0">Go back</button></div>`;$('ov').hidden=false;$('ov').querySelector('button').focus()}
function still(){const l=lines(),same=S.open&&total()==pending.t&&l.length==pending.l.length&&l.every(a=>pending.l.some(b=>b.id==a.x.id&&b.q==a.q));if(!same){pending=null;$('ov').hidden=true;draw();toast('The price or stock just changed. Please check your order again.')}return same}
const fi=document.createElement('input');fi.type='file';fi.accept='.xlsx,.xls,.csv';let fm;
fi.onchange=async()=>{const f=fi.files[0];fi.value='';if(!f)return;ui.msg='';try{if(f.size>2e6)throw 0;await lib();const D=sheet(await f.arrayBuffer());if(fm=='new')ui.draft=D;else{undo=JSON.stringify(S);let a=0,u=0;for(const r of D.ok){const x=S.menu.find(x=>x.n.toLowerCase()==r.n.toLowerCase());if(x){x.p=r.p;x.m=r.m;x.st=r.st;u++}else{S.menu.push(mk(S.nid++,r.n,r.p,r.m,r.st));a++}}ui.msg=D.bad.length?'Skipped: '+D.bad.join('; '):'';save();toast(`${u} items updated, ${a} added.`,1)}}catch{ui.msg='Could not read that file. It needs a row with the headings Item and Price.'}draw()};
const A={
 q(d){const x=item(d.id),q=(S.cart[d.id]||0)+ +d.d;if(x.st!=null&&q>x.st)return toast(`Only ${x.st} left.`);if(q>20)return toast('For more than 20, please call the shop.');if(q<1)delete S.cart[d.id];else S.cart[d.id]=q;commit()},
 slot(d){ui.slot=+d.t;draw();down()},mic(){listen()},lang(d){ui.lang=d.k;listen()},hush(){hush()},stopv(){try{rec?.stop()}catch{hush()}},yes(){ui.review=false;ui.ask=null;draw();down()},edit(){ui.review=true;ui.slot=null;draw();down()},which(d){const f=[],x=item(d.id);put(x,(S.cart[x.id]||0)+(ui.ask?.q||1),f);ui.ask=null;ui.review=true;if(f.length)toast('I can only do '+f[0]+'.');commit();down()},again(){ui.review=false;usual().forEach(l=>S.cart[l.x.id]=l.q);ui.menu=false;commit();down()},menu(){ui.menu=true;draw();document.querySelector('.item')?.closest('.card').scrollIntoView({block:'start'})},done(){ui.menu=false;ui.review=false;draw();down()},
 pay(){const n=ui.name.trim();if(!n){$('cname').focus();return toast('Please add your name for the token.')}pending={id:String(Date.now())+Math.random(),t:total(),name:n,at:ui.slot||Date.now()+wait()*MIN,l:lines().map(l=>({id:l.x.id,n:l.x.n,q:l.q,p:l.x.p,m:l.x.m}))};payBox()},
 payok(){still()&&place(pending)},payfail(){payBox('Payment failed. No money was taken, and your order is still here. Try again:')},payx(){pending=null;$('ov').hidden=true},
 payslow(){if(!still())return;const p=pending;$('ov').innerHTML='<div><h2>Checking your payment</h2><p>Please don\'t pay again. The app is asking the bank whether the money arrived.</p></div>';setTimeout(()=>place(p),3000)},
 cancel(d){refund(S.orders.find(o=>o.no==d.id))},hide(d){S.orders.find(o=>o.no==d.id).mine=false;commit()},
 refuse(d){undo=JSON.stringify(S);refund(S.orders.find(o=>o.no==d.id));toast('Order cancelled and refunded.',1)},ready(d){S.orders.find(o=>o.no==d.id).st='ready';commit()},
 sub(d){ui.sub=d.k;ui.msg='';draw()},open(){S.open=!S.open;commit()},extra(d){S.extra=+d.n;commit()},off(d){const x=item(d.id);x.off=!x.off;commit()},
 del(d){undo=JSON.stringify(S);const x=item(d.id);S.menu=S.menu.filter(i=>i!=x);delete S.cart[x.id];commit();toast(x.n+' removed.',1)},
 add(){const x=mk(S.nid++,'New item',50,5);x.off=true;S.menu.push(x);commit();$('n'+x.id).focus();$('n'+x.id).select();toast('Type the name and price, then press Bring back to sell it.')},
 undo(){if(undo){S=JSON.parse(undo);undo=null;commit();toast('Undone.')}},way(d){ui.way=d.k;ui.msg='';ui.draft=null;draw()},file(d){fm=d.m;fi.click()},
 fromticks(){ui.draft=check(CAT.map((c,i)=>$('c'+i).checked?{n:c[0],p:$('r'+i).value,m:c[3]}:{}));draw();$('chk').scrollIntoView({block:'nearest'})},
 frompaste(){ui.draft=parse(ui.paste);draw();$('chk').scrollIntoView({block:'nearest'})},
 launch(){const n=ui.sname.trim();if(!n){ui.msg='';$('sname').focus();return toast('Please enter the shop name.')}undo=JSON.stringify(S);const D=ui.draft.ok;S={...seed(),name:n,veg:false,menu:D.map((r,i)=>mk(i+1,r.n,r.p,r.m,r.st)),nid:D.length+1,orders:[],last:[],no:1};ui.slot=null;ui.log=[];ui.menu=false;ui.review=false;ui.ask=null;ui.draft=null;ui.ticks=null;ui.tab='buy';commit();scrollTo(0,0);toast(n+' is open.',1)},
 shopfile(){const n=ui.sname.trim(),c=codeOf(ui.code||n);if(!n){$('sname').focus();return toast('Please enter the shop name.')}if(!okCode(c)){$('scode').focus();return toast('Use 2 to 20 letters or numbers for the short name.')}out(c+'.xlsx',[['Item','Telugu name','Price','Minutes','Stock','Available'],...ui.draft.ok.map(r=>[r.n,teOf(r.n),r.p,r.m,r.st??'','Yes'])],[['Shop name',n],['Short name for web address',c],['Area',''],['FSSAI number',''],['Vegetarian only (Yes or No)','No'],['Plates made at one time',4],['Most orders in 15 minutes',5]])},
 dltpl(){out('Tiffin menu.xlsx',[['Item','Price','Minutes','Stock'],['Idli',40,2,''],['Masala Dosa',70,5,'']])},dlmenu(){out('Menu.xlsx',[['Item','Price','Minutes','Stock'],...S.menu.map(x=>[x.n,x.p,x.m,x.st??''])])}};
document.addEventListener('click',v=>{const b=v.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset)});
for(const k of['buy','shop','new'])$('t-'+k).onclick=()=>{hush();ui.tab=k;ui.msg='';$('toast').hidden=true;draw();if(k=='buy'&&(ui.log.length||lines().length)&&!ui.menu)down();else scrollTo(0,0)};
if($('reset'))$('reset').onclick=()=>{undo=JSON.stringify(S);S=seed();ui.slot=null;ui.log=[];ui.menu=false;ui.review=false;ui.ask=null;commit();toast('Demo reset.',1)};
const typing=()=>{const t=!!$('msg').value.trim();$('send').hidden=!t;$('mic').hidden=t};
document.addEventListener('input',v=>{const t=v.target;if(t.id=='msg')typing();if(t.id=='cname')ui.name=t.value;if(t.id=='sname')ui.sname=t.value;if(t.id=='scode')ui.code=t.value.trim().toLowerCase();if(t.id=='sname'||t.id=='scode'){$('addr').textContent=ROOT+codeOf(ui.code||ui.sname);$('scode').placeholder=codeOf(ui.sname)}if(t.id=='paste')ui.paste=t.value;const m=t.id.match(/^([cr])(\d+)$/);if(m){ui.ticks=ui.ticks||{};const i=m[2];ui.ticks[i]={on:$('c'+i).checked,p:$('r'+i).value}}});
document.addEventListener('change',v=>{const t=v.target,{f,g,id}=t.dataset;if(f){const x=item(id),n=num(t.value);let ok=1;if(f=='n'){const s=t.value.trim();if(ok=!!s){x.n=s;x.te=teOf(s);x.k=like(s)}}else if(f=='p'){if(ok=okP(n))x.p=n}else if(f=='m'){if(ok=n>=1&&n<=120)x.m=Math.round(n)}else if(t.value.trim()==''){x.st=null}else if(ok=n>=0)x.st=Math.floor(n);if(ok){save();toast('Saved.')}else{t.value=x[f]??'';toast('That value is not valid, so nothing changed.')}}
 if(g){const n=num(t.value);if(g=='name'?t.value.trim():n>=1&&n<=100){S[g]=g=='name'?t.value.trim():Math.round(n);save();$('shop').textContent=S.name;toast('Saved.')}else{t.value=S[g];toast('That value is not valid, so nothing changed.')}}});
document.addEventListener('submit',v=>{v.preventDefault();if(v.target.id=='say'){const t=$('msg').value;$('msg').value='';typing();return say(t)}const c=$('code').value.trim(),o=S.orders.find(o=>o.code==c&&/make|ready/.test(o.st));if(!o)return $('cm').textContent='No waiting order has that code.';if(o.st=='make')return $('cm').textContent=`Token ${o.no} is still being made.`;o.st='done';commit();toast(`Token ${o.no}: give ${o.name} ${o.l.map(l=>l.q+' '+l.n).join(', ')}`)});
addEventListener('storage',v=>{if(v.key==KEY&&v.newValue){const n=S.orders.length;S=JSON.parse(v.newValue);if(S.orders.length>n)beep();draw()}});
let held=0;addEventListener('pointerdown',()=>held=Date.now(),true);for(const k of['pointerup','pointercancel'])addEventListener(k,()=>setTimeout(()=>held=0,400),true);
setInterval(()=>{if(Date.now()-held>5000&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)&&ui.tab!='new')draw()},30000);
if(SHOP){const s=!!window.STAFF; // customers and staff have separate pages; this is not a login
 document.querySelector('nav').hidden=true;document.documentElement.classList.add('one');ui.tab=s?'shop':'buy';
 $('demo').innerHTML=(s?'<b class="zp">Staff screen</b> ':'<b class="zp">Powered by ZipPick</b> ')+'Test page. No real orders or payments. '+(s?'<a href="../">Open the customer page</a>':SHOP.fssai?'FSSAI '+e(SHOP.fssai)+'.':'')}
addEventListener('pageshow',v=>{if(v.persisted){S=load()||S;draw()}}); // coming back with the Back button
const h=window.claude?.hot;h?.snapshot?.(()=>({ui}));
const start=d=>{if(d?.ui)ui={...ui,...d.ui};draw()};draw();h?.ready?h.ready(start):0;
(window.claude?.use?window.claude.use('downloads'):Promise.resolve({save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}})).then(d=>{if(d){dl=d;const go=()=>Date.now()-held<5000?setTimeout(go,500):draw();go()}});
}
