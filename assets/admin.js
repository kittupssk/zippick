// The ZipPick admin checks applications and switches shops on and off.
(()=>{
const{ROOT,e}=ZPCommon,$=i=>document.getElementById(i),main=$('main');
const time=m=>`${Math.floor(m/60)%12||12}:${String(m%60).padStart(2,'0')} ${Math.floor(m/60)%24<12?'AM':'PM'}`;
let db,user,list,pages={},tab='pending',un=[],note={},checked={},rejecting='',err=false;
let tt;const toast=m=>{clearTimeout(tt);$('toast').textContent=m;$('toast').hidden=false;tt=setTimeout(()=>$('toast').hidden=true,6000)};
const menuOf=v=>{try{const m=JSON.parse(v.menu);return Array.isArray(m)?m.slice(0,200):[]}catch{return[]}};
const links=v=>`<p>Customers: <a href="${e(ROOT+v.code)}">${e(ROOT+v.code)}</a><br>Staff: <a href="${e(ROOT+'staff/?shop='+v.code)}">${e(ROOT+'staff/?shop='+v.code)}</a></p>`;
function card(v){const p=pages[v.code],mine=p&&p.owner==v.id,taken=v.st=='pending'&&((p&&!mine)||(window.FILESHOPS||[]).includes(v.code)),twin=list.filter(x=>x.id!=v.id&&x.fssai==v.fssai),m=menuOf(mine?{menu:p.menu}:v),s=mine?p:v,id=e(v.id);
 return`<article class="box" data-id="${id}"><div class="row sp"><h3>${e(v.name)}</h3>${v.st=='approved'&&mine?`<b>${!p.on?'Switched off':p.live?'Live':'Test'}</b>`:''}</div>
 <dl class="facts"><div><dt>Address</dt><dd>${e(v.code)}</dd></div><div><dt>Area</dt><dd>${e(v.area)}</dd></div><div><dt>FSSAI number</dt><dd>${e(v.fssai)}</dd></div><div><dt>Contact</dt><dd>${e(v.person)}, ${e(v.phone)}</dd></div><div><dt>Google account</dt><dd>${e(v.email)}</dd></div><div><dt>Pickup</dt><dd>${time(s.open)} to ${time(s.close)}, ${+s.notice} minutes' notice, ${+s.cap} orders in 15 minutes</dd></div><div><dt>Food</dt><dd>${v.veg?'All vegetarian':'Not only vegetarian'}</dd></div></dl>
 <details><summary>Menu (${m.length} items)</summary><ul class="top">${m.map(x=>`<li><span>${e(String(x?.n).slice(0,60))}</span><b>₹${e(String(+x?.p))}</b></li>`).join('')}</ul></details>
 ${taken?'<p class="err">This short name is already used. Ask for another one.</p>':''}${twin.length?`<p class="err">The same FSSAI number is used by ${twin.map(x=>e(x.name)).join(', ')}.</p>`:''}
 ${v.st=='pending'?rejecting==v.id?`<label for="note-${id}">What should they change?<textarea id="note-${id}" data-note="${id}" rows="3" maxlength="300">${e(note[v.id]||'')}</textarea></label><div class="row"><button class="p" data-a="reject" data-id="${id}">Send back</button><button data-a="keep">Cancel</button></div>`
  :`<label class="tickbox" for="ok-${id}"><input type="checkbox" id="ok-${id}" data-check="${id}" ${checked[v.id]?'checked':''}>I checked this FSSAI number on foscos.fssai.gov.in, and it belongs to this shop</label><div class="row"><button class="p" data-a="approve" data-id="${id}" ${checked[v.id]&&!taken?'':'disabled'}>Approve</button><button data-a="ask" data-id="${id}">Ask for changes</button></div>`:''}
 ${v.st=='rejected'?`<p>You asked: ${e(v.note)}</p>`:''}
 ${v.st=='approved'&&mine?`${links(v)}<div class="row">${p.on?`<button class="${p.live?'':'p'}" data-a="live" data-id="${id}">${p.live?'Back to test':'Make it live'}</button>`:''}<button data-a="on" data-id="${id}">${p.on?'Switch off':'Switch on'}</button></div>`:''}</article>`}
function draw(){const open=[...document.querySelectorAll('article details[open]')].map(d=>d.closest('article').dataset.id),f=document.activeElement?.id;
 if(user===undefined)main.innerHTML='<div class="load" role="status"><span class="spin" aria-hidden="true"></span><p>Opening</p></div>';
 else if(!user)main.innerHTML='<div class="sec"><h2>Admin sign-in</h2><p>Only the ZipPick admin can see applications.</p><button class="p" data-a="in">Sign in with Google</button></div>';
 else if(user.offline||err)main.innerHTML='<div class="load"><h2>No connection</h2><p>Please check the internet and reload this page.</p></div>';
 else if(!user.admin)main.innerHTML=`<div class="sec"><h2>This account is not an admin</h2><p>${e(user.email)} cannot see applications.</p><button data-a="out">Use another account</button></div>`;
 else if(!list)main.innerHTML='<div class="load" role="status"><span class="spin" aria-hidden="true"></span><p>Getting applications</p></div>';
 else{const T=[['pending','To check'],['approved','Approved'],['rejected','Sent back']],by=k=>list.filter(v=>v.st==k).sort((a,b)=>(a.at?.toMillis()||0)-(b.at?.toMillis()||0));
  main.innerHTML=`<div class="sub">${T.map(([k,n])=>`<button data-a="tab" data-k="${k}" aria-pressed="${tab==k}">${n} (${by(k).length})</button>`).join('')}</div>${by(tab).map(card).join('')||'<p>Nothing here.</p>'}<p class="s">Signed in as ${e(user.email)} <button data-a="out">Sign out</button></p>`}
 open.forEach(id=>{const d=main.querySelector(`article[data-id="${CSS.escape(id)}"] details`);if(d)d.open=true});if(f&&$(f))$(f).focus()}
function start(u){un.forEach(f=>f());un=[];user=u;list=null;err=false;draw();if(!u?.admin)return;
 const quiet=()=>{if(document.activeElement?.tagName!='TEXTAREA')draw()};
 un.push(db.watchVendors(l=>{if(l)list=l;else err=true;quiet()}),db.watchPages(p=>{if(p)pages=p;else err=true;quiet()}))}
const get=id=>list.find(v=>v.id==id),oops=x=>toast(x.code=='taken'?'That short name was just taken. Ask for another one.':x.code=='changed'?'The vendor just changed this application. Please check it again.':'That did not go through. Please check the internet and try again.');
let sure='',st=0;const A={in(){db.signIn().catch(x=>/popup-closed|cancelled-popup/.test(x.code)||toast('Sign-in did not work. Please try again.'))},out(){db.signOut()},tab(d){tab=d.k;rejecting='';draw()},
 ask(d){rejecting=d.id;draw();$('note-'+d.id).focus()},keep(){rejecting='';document.activeElement.blur();draw()},
 reject(d){const n=(note[d.id]||'').trim();if(!n){$('note-'+d.id).focus();return toast('Please write what they should change.')}rejecting='';document.activeElement.blur();db.reject(d.id,n).then(()=>toast('Sent back. They see your message on the join page.'),oops)},
 approve(d,b){const v=get(d.id);b.disabled=true;db.approve(v).then(()=>{tab='approved';toast(`${v.name} is approved. Its page opens as a test page.`);draw()},x=>{checked[d.id]=false;oops(x);draw()})},
 live(d){const v=get(d.id),p=pages[v.code];db.setLive(v.code,!p.live).then(()=>toast(p.live?'Back to a test page.':`${v.name} is live.`),oops)},
 on(d){const v=get(d.id),p=pages[v.code];if(p.on&&(sure!=d.id||Date.now()-st>8000)){sure=d.id;st=Date.now();return toast(`This stops all orders for ${v.name} and signs its staff out. Press Switch off again to confirm.`)}sure='';db.setOn(v.code,v.email,!p.on).then(()=>toast(p.on?`${v.name} is switched off.`:`${v.name} is switched on.`),oops)}};
document.addEventListener('click',v=>{const b=v.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset,b)});
document.addEventListener('input',v=>{const t=v.target;if(t.dataset.note)note[t.dataset.note]=t.value;if(t.dataset.check){checked[t.dataset.check]=t.checked;draw()}});
draw();if(!window.ZPVendors||!window.FB)main.innerHTML='<div class="load"><h2>Not set up yet</h2></div>';else{db=ZPVendors({config:window.FB});window.ZP={db};db.onUser(start)}
})();
