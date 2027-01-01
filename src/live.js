// Live orders on Firebase. Build with: npm run build (writes assets/live.js)
import{initializeApp}from'firebase/app';
import{getAuth,connectAuthEmulator,signInAnonymously,signInWithPopup,signInWithCredential,GoogleAuthProvider,onAuthStateChanged,signOut}from'firebase/auth';
import{getFirestore,connectFirestoreEmulator,doc,collection,getDoc,getDocs,onSnapshot,query,where,limit,runTransaction,updateDoc,deleteDoc,deleteField,setDoc,writeBatch,serverTimestamp}from'firebase/firestore';
const fail=c=>Object.assign(Error(c),{code:c});
function connect({emulator,...cfg}){const app=initializeApp(cfg),auth=getAuth(app),db=getFirestore(app);
 if(emulator){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}
 return{auth,db,signIn:()=>signInWithPopup(auth,new GoogleAuthProvider),signOut:()=>signOut(auth),
  ...(emulator?{testSignIn:email=>signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:email,email,name:'Test Person',email_verified:true})))}:{})}}
window.ZPStore=({code,config})=>{
 const{auth,db,...login}=connect(config);
 const shop=doc(db,'shops',code),orders=collection(shop,'orders'),day=d=>doc(shop,'days',d);
 const me=async()=>{await auth.authStateReady();return(auth.currentUser||(await signInAnonymously(auth)).user).uid};
 // When two people order in the same moment, the rules refuse the second because its token number was just taken.
 // Reading again and retrying gives it the next number.
 const again=async f=>{for(let i=0;;i++)try{return await f()}catch(e){if(i>7||!/permission-denied|aborted|failed-precondition/.test(e.code))throw e;await new Promise(r=>setTimeout(r,100+Math.random()*300*(i+1)))}};
 const send=async o=>{const uid=await me(),seen=await getDocs(query(orders,where('uid','==',uid),where('key','==',o.key),limit(1)));
  if(!seen.empty)return seen.docs[0].id; // the first try did arrive, so do not order twice
  return again(()=>runTransaction(db,async t=>{const s=(await t.get(shop)).data(),ds=await t.get(day(o.day)),y=ds.data()||{n:0,s:{}},k=String(o.slot);
   if(!s||s.day!=o.day||s.paused)throw fail('closed');if((y.s[k]||0)>=s.cap)throw fail('full');
   const no=y.n+1,id=o.day+'-'+no;t.set(day(o.day),{n:no,s:{...y.s,[k]:(y.s[k]||0)+1},last:id});
   t.set(doc(orders,id),{...o,uid,no,st:'new',here:false,made:serverTimestamp()});return id}))};
 const going={},row=x=>{const o=x.data({serverTimestamps:'estimate'});return{...o,id:x.id,made:o.made?.toMillis(),t:Object.fromEntries(Object.entries(o.t||{}).map(([k,v])=>[k,v?.toMillis?.()]))}}; // times as plain numbers

 return{
  watchShop(cb){let s=null,un=()=>{},d='';return onSnapshot(shop,x=>{s=x.data()?.day?x.data({serverTimestamps:'estimate'}):null;if(s)s.seen=s.seen?.toMillis();if(s&&s.day!=d){d=s.day;un();un=onSnapshot(day(d),y=>cb(s,y.data()||null),()=>cb(s,null))}else if(!s)cb(null,null);else getDoc(day(d)).then(y=>cb(s,y.data()||null),()=>cb(s,null))},e=>cb(null,null,e))},
  place(o){const p=going[o.key]=going[o.key]||send(o).finally(()=>delete going[o.key]);return Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(fail('slow')),20000))])},
  watchOrder(id,cb){let un=()=>{};me().then(()=>{un=onSnapshot(doc(orders,id),x=>cb(x.exists()?row(x):null),()=>cb(null))});return()=>un()},
  cancel:id=>again(()=>runTransaction(db,async t=>{const r=doc(orders,id),o=(await t.get(r)).data(),y=(await t.get(day(o.day))).data();if(!/^(new|ok)$/.test(o.st))throw fail('late');
   t.update(r,{st:'cancelled'});t.set(day(o.day),{n:y.n,s:{...y.s,[o.slot]:y.s[o.slot]-1},last:id})})),
  onStaff:cb=>onAuthStateChanged(auth,async u=>{if(!u||u.isAnonymous||!u.email)return cb(null);const email=u.email.toLowerCase();
   try{cb({ok:(await getDoc(doc(shop,'staff',email))).exists(),email})}catch(e){cb({ok:false,email,offline:e.code=='unavailable'})}}),
  ...login,
  watchOrders:(d,cb)=>onSnapshot(query(orders,where('day','>=',d)),{includeMetadataChanges:true},x=>cb(x.docs.map(row),x.metadata.fromCache),e=>cb(null,true,e)),
  setShop:p=>setDoc(shop,{...p,seen:serverTimestamp()},{mergeFields:[...Object.keys(p),'seen']}),
  beat:()=>updateDoc(shop,{seen:serverTimestamp()}),
  setStatus:(id,st,undone)=>updateDoc(doc(orders,id),undone?{st,['t.'+undone]:deleteField()}:{st,['t.'+st]:serverTimestamp()}),
  summaries:async from=>(await getDocs(query(collection(shop,'summary'),where('day','>=',from)))).docs.map(d=>d.data()),
  ordersBetween:async(after,before)=>(await getDocs(query(orders,where('day','>',after),where('day','<',before)))).docs.map(row),
  saveSummary:s=>setDoc(doc(shop,'summary',s.day),s),
  history:async phone=>(await getDocs(query(orders,where('phone','==',phone),limit(30)))).docs.map(d=>({id:d.id,st:d.data().st})),
  async tidy(before){const x=await getDocs(query(orders,where('day','<',before),limit(300)));if(x.empty)return;const b=writeBatch(db);x.docs.forEach(d=>b.delete(d.ref));await b.commit()}}};

// Shops that register themselves. vendors/(uid) is the application, seen only by that vendor and the ZipPick admin.
// shopPages/(code) is what customers see; it exists only after the admin approves.
window.ZPVendors=({config})=>{
 const{auth,db,...login}=connect(config),vendor=u=>doc(db,'vendors',u),page=c=>doc(db,'shopPages',c),staff=(c,m)=>doc(db,'shops',c,'staff',m);
 const pageOf=v=>({name:v.name,area:v.area,fssai:v.fssai,veg:v.veg,menu:v.menu,open:v.open,close:v.close,notice:v.notice,cap:v.cap,owner:v.uid});
 const data=x=>({...x.data({serverTimestamps:'estimate'}),id:x.id});
 return{...login,
  onUser:cb=>onAuthStateChanged(auth,async u=>{if(!u||u.isAnonymous||!u.email)return cb(null);const email=u.email.toLowerCase();let admin=false,offline=false;
   try{admin=(await getDoc(doc(db,'admins',email))).exists()}catch(x){offline=x.code=='unavailable'}cb({uid:u.uid,email,name:u.displayName||'',admin,offline})}),
  watchMine:(uid,cb)=>onSnapshot(vendor(uid),x=>cb(x.exists()?data(x):null),()=>cb(null,true)),
  watchPage:(code,cb)=>onSnapshot(page(code),x=>cb(x.exists()?data(x):null),()=>cb(null)),
  async taken(code,uid){try{const x=await getDoc(page(code));return x.exists()&&x.data().owner!=uid}catch(x){if(x.code=='permission-denied')return true;throw x}},
  apply:(u,v)=>setDoc(vendor(u.uid),{...v,uid:u.uid,email:u.email,st:'pending',note:'',at:serverTimestamp()}),
  withdraw:uid=>deleteDoc(vendor(uid)),
  // the owner changes the menu, hours or limits; today's sold-out list and prices start fresh
  async savePage(code,p){const b=writeBatch(db),s=doc(db,'shops',code);b.update(page(code),p);if((await getDoc(s)).exists())b.set(s,{cap:p.cap,from:p.open,to:p.close,out:[],prices:{}},{mergeFields:['cap','from','to','out','prices']});await b.commit()},
  watchVendors:cb=>onSnapshot(collection(db,'vendors'),x=>cb(x.docs.map(data)),()=>cb(null)),
  watchPages:cb=>onSnapshot(collection(db,'shopPages'),x=>cb(Object.fromEntries(x.docs.map(d=>[d.id,data(d)]))),()=>cb(null)),
  approve:v=>runTransaction(db,async t=>{const now=(await t.get(vendor(v.id))).data(),p=await t.get(page(v.code));
   if(!now||now.st!='pending'||now.at?.toMillis()!=v.at?.toMillis())throw fail('changed');if(p.exists())throw fail('taken');
   t.set(page(v.code),{...pageOf(now),on:true,live:false});t.set(staff(v.code,now.email),{ok:true});t.update(vendor(v.id),{st:'approved',note:''})}),
  reject:(id,note)=>updateDoc(vendor(id),{st:'rejected',note}),
  setLive:(code,live)=>updateDoc(page(code),{live}),
  // a stopped shop has no page and no staff, so it cannot take orders
  setOn(code,email,on){const b=writeBatch(db);b.update(page(code),{on});if(on)b.set(staff(code,email),{ok:true});else b.delete(staff(code,email));return b.commit()}}};
