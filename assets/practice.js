// Practice orders: kept in this browser only. Same functions as the live version in src/live.js.
window.ZPStore=({code})=>{
 const K='zippick-practice-'+code,fail=c=>Object.assign(Error(c),{code:c}),subs=new Set;
 const get=()=>{try{return JSON.parse(localStorage.getItem(K))||{shop:null,days:{},orders:{}}}catch{return{shop:null,days:{},orders:{}}}};
 const put=d=>{localStorage.setItem(K,JSON.stringify(d));subs.forEach(f=>f())};
 addEventListener('storage',v=>{if(v.key==K)subs.forEach(f=>f())});
 const on=f=>{subs.add(f);f();return()=>subs.delete(f)};
 return{practice:true,
  watchShop:cb=>on(()=>{const d=get();cb(d.shop,d.shop?d.days[d.shop.day]||null:null)}),
  async place(o){const d=get(),old=Object.values(d.orders).find(x=>x.key==o.key);if(old)return old.id;
   if(!d.shop||d.shop.day!=o.day||d.shop.paused)throw fail('closed');
   const y=d.days[o.day]||{n:0,s:{}};if((y.s[o.slot]||0)>=d.shop.cap)throw fail('full');
   y.n++;y.s[o.slot]=(y.s[o.slot]||0)+1;d.days[o.day]=y;const id=o.day+'-'+y.n;d.orders[id]={...o,id,no:y.n,st:'new',here:false,made:Date.now()};put(d);return id},
  watchOrder:(id,cb)=>on(()=>cb(get().orders[id]||null)),
  async cancel(id){const d=get(),o=d.orders[id];if(!/^(new|ok)$/.test(o.st))throw fail('late');o.st='cancelled';d.days[o.day].s[o.slot]--;put(d)},
  async here(id){const d=get();const o=d.orders[id];o.here=true;o.t={...o.t,here:Date.now()};put(d)},
  onStaff:cb=>cb({ok:true}),
  watchOrders:(day,cb)=>on(()=>cb(Object.values(get().orders).filter(o=>o.day>=day),false)),
  async setShop(p){const d=get();d.shop={...d.shop,...p};put(d)},
  async setStatus(id,st,undone){const d=get(),o=d.orders[id];o.st=st;o.t={...o.t};if(undone)delete o.t[undone];else o.t[st]=Date.now();put(d)},
  async summaries(from){return Object.values(get().summary||{}).filter(s=>s.day>=from)},
  async ordersBetween(a,b){return Object.values(get().orders).filter(o=>o.day>a&&o.day<b)},
  async saveSummary(s){const d=get();d.summary={...d.summary,[s.day]:s};put(d)},
  async history(phone){return Object.values(get().orders).filter(o=>o.phone==phone).map(o=>({id:o.id,st:o.st}))},
  async tidy(before){const d=get();for(const k in d.orders)if(d.orders[k].day<before)delete d.orders[k];put(d)}}};
