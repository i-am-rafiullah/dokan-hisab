// সব হিসাব লেনদেন থেকে হয়। টাকা পয়সায় (integer) রাখা।
function compute(s,from='0000',to='9999'){
 const r={cash:s.open.cash,bank:s.open.bank,wallet:s.open.wallet,transit:0,stock:{},cust:{},sup:{},
  sales:0,cogs:0,service:0,expense:0,loss:0,buy:0,incomplete:false,errors:[]};
 for(const p of s.products) r.stock[p.id]={q:p.qty,v:p.cost==null?0:Math.round(p.qty*p.cost),unk:p.cost==null&&p.qty>0};
 const add=(o,k,v)=>{if(k&&v)o[k]=(o[k]||0)+v};
 const list=s.tx.filter(t=>!t.void&&t.date<=to).sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);
 for(const t of list){
  const In=t.date>=from, money=(a,v)=>r[a]+=v, inc=v=>{if(In)r.service+=v};
  const take=q=>{const k=r.stock[t.pid];if(q>k.q+1e-9){r.errors.push('stock যথেষ্ট নেই ('+t.date+')');}
   const c=k.q>0?Math.round(k.v*q/k.q):0,u=k.unk;k.q=+(k.q-q).toFixed(3);k.v-=c;if(k.q<=0){k.v=0;k.unk=false}return[c,u]};
  const due=total=>{add(r.cust,t.party,total-t.paid);money(t.acc,t.paid)};
  switch(t.type){
   case 'sale':{const[c,u]=take(t.qty);if(In){r.sales+=t.amt;r.cogs+=c;if(u)r.incomplete=true}due(t.amt);break}
   case 'purchase':{const k=r.stock[t.pid];k.q+=t.qty;k.v+=t.amt;if(In)r.buy+=t.amt;money(t.acc,-t.paid);add(r.sup,t.party,t.amt-t.paid);break}
   case 'adjust':{if(t.qty<0){const[c]=take(-t.qty);if(In)r.loss+=c}else{const k=r.stock[t.pid],c=k.q>0?Math.round(k.v/k.q*t.qty):0;if(!c)k.unk=true;k.q+=t.qty;k.v+=c;if(In)r.loss-=c}break}
   case 'service':inc(t.amt-t.fee);money(t.feeAcc,-t.fee);due(t.amt);break;
   case 'recharge':r.wallet-=t.principal;due(t.principal);break;
   case 'commission':r.wallet+=t.amt;inc(t.amt);break;
   case 'transfer':case 'bill':money(t.from,-t.principal);inc(t.charge);due(t.principal+t.charge);break;
   case 'withdraw':r.cash-=t.principal;
    if(t.mode==='aeps'){r.wallet+=t.principal+t.commission;r.cash+=t.charge;inc(t.charge+t.commission)}
    else{r.bank+=t.principal;money(t.chargeIn,t.charge);inc(t.charge)}break;
   case 'receive':add(r.cust,t.party,-t.amt);money(t.acc,t.amt);break;
   case 'pay':add(r.sup,t.party,-t.amt);money(t.acc,-t.amt);break;
   case 'custold':add(r.cust,t.party,t.amt);break;
   case 'supold':add(r.sup,t.party,t.amt);break;
   case 'expense':money(t.acc,-t.amt);if(In)r.expense+=t.amt;break;
   case 'drawing':money(t.acc,-t.amt);break;
   case 'invest':money(t.acc,t.amt);break;
   case 'move':money(t.src,-t.amt);
    if(t.done&&t.done<=to){money(t.dst,t.amt-t.charge);if(t.done>=from)r.expense+=t.charge}else r.transit+=t.amt;break;
  }
 }
 r.gross=r.sales-r.cogs+r.service;r.net=r.gross-r.expense-r.loss;
 r.stockValue=Object.values(r.stock).reduce((a,k)=>a+k.v,0);
 return r;
}
if(typeof module!=='undefined')module.exports=compute;
