// Opens a shop that registered itself: reads its page from the database, then starts the same app as every other shop.
(async()=>{
 const me=document.currentScript.src,ROOT=new URL('..',me).href,VER=new URL(me).search,$=i=>document.getElementById(i),FB=window.FB,{okCode}=ZPCommon;
 const say=(h,p)=>{$('wait')?.remove();document.title=h+' | ZipPick';document.querySelector('nav').hidden=true;$('demo').hidden=true;$('bar').hidden=true;$('shop').textContent='ZipPick';$('state').textContent='';$('main').innerHTML='<div class="load"><h2></h2><p></p></div>';$('main').querySelector('h2').textContent=h;$('main').querySelector('p').innerHTML=p};
 const gone=()=>say("We can't find that shop",window.STAFF?'Open the staff link that you were given, or see your shop on the <a href="'+ROOT+'join/">join page</a>.':"Please check the short name at the end of the address, or scan the shop's QR code again.");
 let code='';
 if(window.STAFF){code=new URLSearchParams(location.search).get('shop')||'';try{code=code||localStorage.getItem('zippick-staff-shop')||''}catch{}}
 else{const m=location.href.slice(ROOT.length).split(/[?#]/)[0].match(/^([^/]+)(\/staff)?\/?$/);if(m?.[2])return location.replace(ROOT+'staff/?shop='+encodeURIComponent(m[1]));code=m?.[1]||''}
 code=code.toLowerCase();if(!okCode(code)||!FB)return gone();
 if(window.STAFF&&(window.FILESHOPS||[]).includes(code))return location.replace(ROOT+code+'/staff/');
 let f;
 for(let i=0;;i++)try{const r=await fetch((FB.emulator?'http://127.0.0.1:8080':'https://firestore.googleapis.com')+`/v1/projects/${FB.projectId}/databases/(default)/documents/shopPages/${code}`);if(r.status==403||r.status==404)return gone();if(!r.ok)throw 0;f=(await r.json()).fields;break}
 catch{if(i>1)return say('Could not load','Please check the internet and reload this page.');await new Promise(r=>setTimeout(r,1500))}
 // Shop owners type these values, so every one is forced into the kind of value it should be before any page uses it.
 const s=(k,n)=>String(f[k]?.stringValue??'').slice(0,n),i=(k,lo,hi,d)=>{const v=Math.round(Number(f[k]?.integerValue??f[k]?.doubleValue));return v>=lo&&v<=hi?v:d},b=k=>f[k]?.booleanValue===true;
 let menu=[];try{menu=JSON.parse(s('menu',20000))}catch{}
 menu=(Array.isArray(menu)?menu:[]).slice(0,200).map(x=>({n:String(x?.n??'').trim().slice(0,60),te:'',p:Number(x?.p),m:5,st:null,off:false,sec:''})).filter(x=>x.n&&x.p>0&&x.p<=10000);
 const open=i('open',0,1425,1020),close=i('close',15,1440,1320),fssai=s('fssai',14);
 if(!menu.length||!s('name',50).trim())return gone();
 if(window.STAFF)try{localStorage.setItem('zippick-staff-shop',code)}catch{}
 const shop={self:true,live:b('live'),code,name:s('name',50).trim(),area:s('area',60),fssai:/^\d{14}$/.test(fssai)?fssai:'',veg:b('veg'),plates:4,cap:i('cap',1,100,5),menu,wa:{direct:true,number:'',open,close,window:15,notice:i('notice',0,240,20),pay:'Pay at the stall when you collect.'}};
 shop.rev=JSON.stringify([shop.name,menu,shop.cap]).split('').reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36);
 window.SHOP=shop;document.title=shop.name+(window.STAFF?' | Staff':' | Order ahead');$('wait')?.remove();
 const c=document.createElement('script');c.src=ROOT+'assets/app.js'+VER;document.body.append(c);
})();
