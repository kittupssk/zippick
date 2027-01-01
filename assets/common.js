// Shared by the shop pages, the join page and the admin page
window.ZPCommon=(()=>{
const ROOT=new URL('..',document.currentScript.src).href;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CAT=[['Idli (4 pcs)','ఇడ్లీ',40,2,'idli',1],['Plain Dosa','ప్లెయిన్ దోశ',50,4,'dosa',1],['Masala Dosa','మసాలా దోశ',70,5,'masala',1],['Rawa Dosa','రవ్వ దోశ',75,7,'rawa',1],['Upma Dosa','ఉప్మా దోశ',80,6,'masala',1],['Puri (3 pcs)','పూరి',55,5,'puri',1],['Vada (2 pcs)','వడ',45,3,'vada',1],['Upma','ఉప్మా',40,2,'upma',1],['Pesarattu','పెసరట్టు',65,6,'pesar',1],['Filter Coffee','ఫిల్టర్ కాఫీ',25,2,'cup',1],['Tea','టీ',15,2,'cup',0],['Onion Dosa','ఉల్లి దోశ',65,5,'masala',0],['Set Dosa','సెట్ దోశ',60,5,'puri',0],['Uttapam','ఊతప్పం',70,7,'puri',0],['Pongal','పొంగల్',50,2,'upma',0],['Mysore Bonda','మైసూర్ బోండా',45,4,'puri',0]];
const lib=()=>window.XLSX?Promise.resolve():new Promise((y,n)=>{const c=document.createElement('script');c.src=ROOT+'assets/xlsx.full.min.js';c.onload=y;c.onerror=n;document.head.append(c)});
const num=v=>{v=String(v??'').replace(/[₹,\s]|rs\.?|\/-/gi,'');return v===''||isNaN(v)?NaN:+v};
const okP=p=>p>0&&p<=10000;
function check(rows){const ok=[],bad=[],seen=new Set;for(const r of rows){const n=String(r.n??'').trim().slice(0,60),k=n.toLowerCase(),p=num(r.p);if(!n&&isNaN(p))continue;if(!n)bad.push('a row with no name');else if(!okP(p))bad.push(n+' (no valid price)');else if(seen.has(k))bad.push(n+' (listed twice)');else{seen.add(k);const c=CAT.find(c=>c[0].toLowerCase()==k||c[0].toLowerCase().replace(/ \(.*/,'')==k),m=num(r.m),s=num(r.s);ok.push({n,p,m:m>0&&m<=120?Math.round(m):c?c[3]:5,st:s>=0?Math.floor(s):null})}}return{ok,bad}}
const parse=t=>check(t.split(/\n/).filter(l=>l.trim()).map(l=>{const m=l.trim().match(/^(.*?)[\s\-–:=.,]*(?:₹|rs\.?)?\s*(\d+(?:\.\d+)?)\s*(?:\/-|rs\.?|rupees)?$/i);return m&&m[1]?{n:m[1].replace(/[\s\-–:=]+$/,''),p:m[2]}:{n:l.trim()}}));
function sheet(buf){const wb=XLSX.read(buf),r=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''}).slice(0,1000);const h=r.findIndex(x=>x.some(c=>/item|name|product/i.test(c))&&x.some(c=>/price|rate|mrp|cost/i.test(c)));if(h<0)throw 0;const f=q=>r[h].findIndex(c=>q.test(c)),a=f(/item|name|product/i),p=f(/price|rate|mrp|cost/i),m=f(/min|time|wait/i),s=f(/stock|qty|quantity/i);return check(r.slice(h+1).map(x=>({n:x[a],p:x[p],m:x[m],s:x[s]})))}
// SriBalajiBujjiCenter or Sri Balaji Bujji Center -> sbbc
function codeOf(n,asTyped){n=String(n||'').trim();const w=n.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);return(w.length>1&&!asTyped?w.map(x=>x[0]).join(''):w.join('')).toLowerCase().slice(0,20)}
const TAKEN=['assets','shops','scripts','src','tests','config','join','admin','staff'],okCode=c=>/^[a-z0-9]{2,20}$/.test(c)&&!TAKEN.includes(c);
// light is the default on every phone; the choice is kept on this phone for all ZipPick pages
const $=i=>document.getElementById(i);
const isDark=()=>document.documentElement.dataset.theme=='dark';
function setMode(d){if(d)document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;$('mode').setAttribute('aria-label',`Switch to ${d?'light':'dark'} colours`);document.querySelector('meta[name=theme-color]').content=d?'#193535':'#0b6b6b'}
setMode(isDark());addEventListener('storage',v=>{if(v.key=='zippick-mode')setMode(v.newValue=='dark')});
$('mode').onclick=()=>{const d=!isDark();setMode(d);try{localStorage.setItem('zippick-mode',d?'dark':'light')}catch{}};
return{ROOT,e,CAT,lib,num,okP,check,parse,sheet,codeOf,okCode}})();
