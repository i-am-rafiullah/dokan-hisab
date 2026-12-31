const $=q=>document.querySelector(q),esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const dmy=d=>d.split('-').reverse().join('-'),P=v=>Math.round(Number(v)*100),R=v=>'₹'+(v/100).toLocaleString('en-IN',{maximumFractionDigits:2});
let db,S={app:'dokan',open:{cash:0,bank:0,wallet:0},products:[],tx:[],backup:''},tab='home',kind='sale',range=[today(),today()];
const store=m=>db.transaction('k',m).objectStore('k');
const save=n=>new Promise((ok,no)=>{const t=db.transaction('k','readwrite');t.objectStore('k').put(n,'S');t.oncomplete=()=>{S=n;ok()};t.onabort=t.onerror=()=>{alert('সংরক্ষণ হয়নি!');no(t.error)}});
async function change(fn){const n=structuredClone(S);fn(n);const e=compute(n).errors;if(e.length){alert(e[0]);return false}await save(n);return true}
const ACC={cash:'Cash',bank:'Bank/UPI',wallet:'Trade wallet'};
const NAMES={sale:'পণ্য বিক্রি',purchase:'মাল কেনা',service:'সার্ভিস (Xerox, Form ইত্যাদি)',recharge:'Recharge',commission:'Recharge commission জমা',transfer:'Money transfer',withdraw:'টাকা তোলা',bill:'বিদ্যুৎ বিল জমা',receive:'গ্রাহকের বাকি আদায়',pay:'Supplier-কে পরিশোধ',custold:'গ্রাহকের পুরনো বাকি',supold:'Supplier-এর পুরনো বাকি',expense:'দোকানের খরচ',drawing:'ঘরের জন্য টাকা নেওয়া',invest:'নিজের টাকা জমা',move:'Wallet/Bank/Cash transfer',adjust:'Stock সংশোধন (+/−)'};
// field: key,label,type(m=টাকা)
const amt=['amt','মোট টাকা','m'],party=['party','নাম ও mobile (বাকি থাকলে অবশ্যই)','t'],paid=['paid','এখন পেলেন/দিলেন (ফাঁকা = পুরো)','m'],acc=['acc','কোথায়/কোথা থেকে','a'],pid=['pid','পণ্য','p'],qty=['qty','পরিমাণ','n'],pr=['principal','মূল টাকা','m'],ch=['charge','আপনার charge','m'],src=['from','কোথা থেকে পাঠালেন','a'],note=['note','বিবরণ','t'];
const F={sale:[pid,qty,amt,paid,acc,party],purchase:[pid,qty,['amt','নিট মোট (discount বাদ, পরিবহন সহ)','m'],paid,acc,party,note],service:[note,amt,['fee','Online fee (না থাকলে 0)','m'],['feeAcc','Fee কোথা থেকে','a'],paid,acc,party],recharge:[pr,paid,acc,party],commission:[amt],transfer:[pr,ch,src,paid,acc,party],bill:[pr,ch,src,paid,acc,party],withdraw:[['mode','মাধ্যম','o',{aeps:'AePS',upi:'UPI'}],pr,ch,['chargeIn','UPI হলে charge কীভাবে পেলেন','o',{cash:'Cash / cash থেকে কেটে',bank:'UPI-র সঙ্গে'}],['commission','AePS commission','m'],note],receive:[party,amt,acc],pay:[party,amt,acc],custold:[party,amt],supold:[party,amt],expense:[note,amt,acc],drawing:[amt,acc],invest:[amt,acc],move:[['src','কোথা থেকে','a'],['dst','কোথায়','a'],['amt','পাঠানো টাকা','m'],['charge','Charge (IMPS হলে 5)','m'],['pending','জমা হয়েছে?','o',{'':'হ্যাঁ',1:'না, পথে আছে'}]],adjust:[pid,['qty','কম হলে − দিন','s'],note]};
function field([k,l,y,o]){let h;
 if(y==='a')o=ACC;if(y==='p')o=Object.fromEntries(S.products.map(p=>[p.id,p.name]));
 if(o)h=`<select name="${k}">${Object.entries(o).map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select>`;
 else h=`<input name="${k}" ${y==='t'?'':`type="number" step="${y==='m'?'.01':'any'}" ${y==='s'?'':'min="0"'}`}>`;
 return `<label>${l}${h}</label>`}
const table=(rows,head)=>`<div class="wrap"><table>${head?'<tr><th>'+head.join('<th>'):''}${rows.map(r=>'<tr><td>'+r.join('<td>')).join('')||'<tr><td>এখনও কিছু নেই'}</table></div>`;
function render(){
 $('#nav').innerHTML=Object.entries({home:'ড্যাশবোর্ড',entry:'নতুন entry',stock:'পণ্য ও Stock',due:'বাকি',hist:'ইতিহাস',set:'Backup ও Settings'}).map(([k,v])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${v}</button>`).join('');
 const r=compute(S,...range),all=compute(S);let h='';
 if(tab==='home'){const low=S.products.filter(p=>all.stock[p.id].q<=p.min).map(p=>[esc(p.name),all.stock[p.id].q]);
  h=(S.backup!==today()&&S.tx.length?'<p class="warn">আজকের backup নেওয়া হয়নি।</p>':'')+(r.incomplete?'<p class="warn">কিছু পণ্যের কেনা দাম নেই, তাই লাভ অসম্পূর্ণ।</p>':'')+
  `<input type="date" id="f" value="${range[0]}"> থেকে <input type="date" id="t" value="${range[1]}">`+
  table([['পণ্য বিক্রি',R(r.sales)],['মাল কেনা',R(r.buy)],['সার্ভিস আয়',R(r.service)],['Gross Profit',r.incomplete?'অসম্পূর্ণ':R(r.gross)],['খরচ',R(r.expense)],['Stock ক্ষতি',R(r.loss)],['Net Profit',r.incomplete?'অসম্পূর্ণ':R(r.net)]])+
  '<h3>এখনকার অবস্থা</h3>'+table([['Cash',R(all.cash)],['Bank/UPI',R(all.bank)],['Wallet',R(all.wallet)],['পথে থাকা টাকা',R(all.transit)],['Stock মূল্য',R(all.stockValue)],['গ্রাহকের বাকি',R(sum(all.cust))],['Supplier বাকি',R(sum(all.sup))]])+'<h3>কম stock</h3>'+table(low)}
 if(tab==='entry')h=`<select id="kind">${Object.entries(NAMES).map(([k,v])=>`<option value="${k}" ${k===kind?'selected':''}>${v}</option>`).join('')}</select><form id="tx"><label>তারিখ<input type="date" name="date" value="${today()}" required></label>${F[kind].map(field).join('')}<button class="go">সংরক্ষণ করুন</button></form>`;
 if(tab==='stock')h=table(S.products.map(p=>[esc(p.name),all.stock[p.id].q,'বিক্রি '+R(p.price),R(all.stock[p.id].v)+` <button data-price="${p.id}">দাম বদল</button>`]),['পণ্য','Stock','দাম','মূল্য'])+
  `<h3>নতুন পণ্য</h3><form id="prod">${[['name','নাম','t'],['qty','Opening stock','n'],['cost','কেনা দাম (না জানলে ফাঁকা)','m'],['price','বিক্রি দাম','m'],['min','Minimum stock','n']].map(field).join('')}<button class="go">পণ্য যোগ করুন</button></form>`;
 if(tab==='due')for(const[t,o]of[['গ্রাহক',all.cust],['Supplier',all.sup]])h+=`<h3>${t}</h3>`+table(Object.entries(o).filter(x=>x[1]).map(([n,v])=>[esc(n),v<0?'Advance '+R(-v):R(v)]));
 if(tab==='hist')h=table([...S.tx].sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts).map(t=>[dmy(t.date),NAMES[t.type]+'<br><small>'+esc([S.products.find(p=>p.id===t.pid)?.name,t.party,t.note].filter(Boolean).join(', '))+'</small>',R(t.amt??t.principal??0),t.void?'বাতিল':(t.type==='move'&&!t.done?`<button data-done="${t.id}">জমা হয়েছে</button> `:'')+`<button data-void="${t.id}">বাতিল</button>`]));
 if(tab==='set')h=`<form id="open"><h3>শুরুর balance</h3>${Object.entries(ACC).map(([k,v])=>`<label>${v}<input name="${k}" type="number" step=".01" value="${S.open[k]/100}"></label>`).join('')}<button class="go">Balance সংরক্ষণ</button></form><h3>Backup</h3><button id="bk" class="go">Backup নিন</button><label>Restore (backup file)<input type="file" id="rs" accept=".json"></label>`;
 $('#m').innerHTML=h}
const sum=o=>Object.values(o).reduce((a,v)=>a+Math.max(v,0),0);
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...S,savedAt:new Date().toISOString()})],{type:'application/json'}));a.download=`dokan-backup-${today()}-${Date.now()}.json`;a.click()}
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));for(const k in d)d[k]=d[k].trim();
 if(f.id==='open'){if(await change(n=>{for(const k in ACC)n.open[k]=P(d[k]||0)}))alert('সংরক্ষিত')}
 if(f.id==='prod'){if(!d.name||d.price===''||+d.qty<0)return alert('নাম ও বিক্রি দাম দিন');await change(n=>n.products.push({id:crypto.randomUUID(),name:d.name,qty:+d.qty,cost:d.cost===''?null:P(d.cost),price:P(d.price),min:+d.min}))}
 if(f.id==='tx'){const t={...d,type:kind,id:crypto.randomUUID(),ts:Date.now()};
  for(const[k,,y]of F[kind]){if(y==='m'&&k!=='paid')t[k]=P(d[k]||0);if(y==='n'||y==='s')t[k]=Number(d[k])}
  const p=S.products.find(p=>p.id===t.pid);
  if(F[kind].includes(pid)&&(!p||!t.qty))return alert('পণ্য ও পরিমাণ দিন');
  if(kind==='sale'&&!d.amt)t.amt=Math.round(p.price*t.qty);
  if(kind==='purchase'&&d.amt==='')return alert('কেনার মোট টাকা দিন');
  if(F[kind].includes(pr)&&!t.principal)return alert('মূল টাকা দিন');
  if(F[kind].includes(amt)&&!t.amt)return alert('টাকার অঙ্ক দিন');
  if(F[kind].includes(paid)){const total=t.principal!=null?t.principal+(t.charge||0):t.amt;t.paid=d.paid===''?total:P(d.paid);
   if(t.paid>total)return alert('মোটের বেশি দেওয়া যাবে না');if(t.paid<total&&!t.party)return alert('বাকি থাকলে নাম দিন')}
  if(['receive','pay','custold','supold'].includes(kind)&&!t.party)return alert('নাম দিন');
  if(kind==='move'){if(t.src===t.dst||t.charge>t.amt)return alert('account বা charge ঠিক করুন');t.done=d.pending?'':t.date}
  if(await change(n=>n.tx.push(t))){alert(compute(S).cash<0?'সংরক্ষিত। সতর্কতা: Cash ঋণাত্মক হয়েছে!':'সংরক্ষিত');render();return}return}
 render()});
document.addEventListener('input',e=>{const f=e.target.form;if(f?.id!=='tx'||e.target.name!=='principal')return;const v=+e.target.value;
 if(['withdraw','bill'].includes(kind))f.charge.value=Math.max(10,v/100).toFixed(2);if(kind==='withdraw')f.commission.value=(v/1000).toFixed(2)});
document.addEventListener('change',async e=>{const x=e.target;
 if(x.id==='kind'){kind=x.value;render()}if(x.id==='f'){range[0]=x.value;render()}if(x.id==='t'){range[1]=x.value;render()}
 if(x.id==='rs'&&x.files[0]){try{const n=JSON.parse(await x.files[0].text());
  if(n.app!=='dokan'||!Array.isArray(n.tx)||!Array.isArray(n.products)||compute(n).errors.length)throw 0;
  const when=new Date(n.savedAt).toLocaleString('en-GB'),old=Math.max(0,...S.tx.map(t=>t.ts))>Math.max(0,...n.tx.map(t=>t.ts));
  if(confirm(`${old?'সতর্কতা: এই file পুরনো!\n':''}Backup: ${when}\nবর্তমান data বদলে যাবে। এগোবেন?`)){download();await save(n);render()}}catch{alert('Backup file সঠিক নয়')}}});
document.addEventListener('click',async e=>{const d=e.target.dataset;
 if(d.tab){tab=d.tab;render()}
 if(e.target.id==='bk'){download();await change(n=>n.backup=today());render()}
 if(d.void&&confirm('এই entry বাতিল করবেন?')){await change(n=>{const t=n.tx.find(t=>t.id===d.void);t.void=true;t.voidAt=Date.now()});render()}
 if(d.done){await change(n=>n.tx.find(t=>t.id===d.done).done=today());render()}
 if(d.price){const v=prompt('নতুন বিক্রি দাম');if(v&&+v>=0){await change(n=>n.products.find(p=>p.id===d.price).price=P(v));render()}}});
const q=indexedDB.open('dokan',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');
q.onerror=()=>$('#m').textContent='Database খোলা যাচ্ছে না';
q.onsuccess=()=>{db=q.result;const g=store('readonly').get('S');g.onsuccess=()=>{if(g.result)S=g.result;render()}};
navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
