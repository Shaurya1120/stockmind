import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Award,ArrowRight} from 'lucide-react';
import {api,errorText} from './api';

const format=n=>Number(n).toLocaleString('en-IN',{style:'currency',currency:'INR'});
export function SupplierComparison({admin}){
  const [products,setProducts]=useState(null),[selected,select]=useState(new URLSearchParams(location.search).get('product')||''),[scores,setScores]=useState(null),[error,setError]=useState(''),[version,retry]=useState(0);
  useEffect(()=>{
    let live=true;
    api.get('/records/products').then(r=>live&&setProducts(r.data.filter(p=>!p.archived))).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false};
  },[version]);
  useEffect(()=>{
    let live=true;setScores(null);setError('');
    if(selected)api.get('/intelligence/compare/'+selected).then(r=>live&&setScores(r.data)).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false};
  },[selected,version]);
  const best=scores?.[0];
  const tied=best&&scores.length>1&&scores[1].score===best.score;
  const reasons=best&&!tied?[
    ['cost','lower price',true],['lead_days','faster delivery',true],['reliability','higher reliability',false]
  ].filter(([key,,lower])=>{
    const values=scores.map(s=>Number(s[key]));
    return Math.min(...values)!==Math.max(...values)&&Number(best[key])===(lower?Math.min(...values):Math.max(...values));
  }).map(([,text])=>text):[];
  return <section className="sm-panel buying simple-buying">
    <div className="sm-panel-head"><div><h3>Compare suppliers</h3><p>Choose a product to see who can supply it.</p></div>
      <select aria-label="Compare product" value={selected} onChange={e=>select(e.target.value)}><option value="">Choose a product</option>{products?.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
    </div>
    {error&&<p role="alert">{error} <button onClick={()=>retry(v=>v+1)}>Retry</button></p>}
    {selected&&!scores&&!error&&<div className="sm-skeleton"/>}
    {selected&&scores&&!best&&<p>No supplier prices saved for this product yet.</p>}
    {best&&<>
      <div className="winner"><Award/><div><strong>{tied?'Top rated suppliers':best.name+' · Recommended'}</strong><p>{tied?'These suppliers share the top score.':reasons.length?'Recommended for '+reasons.join(' and ')+'.':'Highest overall supplier rating.'}</p></div>
      {admin&&<Link className="dark" to={'/app/suppliers?tab=procurement&new=procurement&product='+selected+'&supplier='+best.id}>Buy stock <ArrowRight size={15}/></Link>}</div>
      <div className="simple-supplier-list">{scores.map(s=><div key={s.id||s.name}><strong>{s.name}</strong><span>{format(s.cost)} / unit</span><span>{s.lead_days} days</span><span>{s.reliability}% reliable</span></div>)}</div>
    </>}
  </section>;
}

export function OrderForm({close,save,Modal,saveError}){
  const [options,setOptions]=useState(null),[error,setError]=useState(''),[version,retry]=useState(0);
  const [warehouse,place]=useState(''),[customer,choose]=useState(''),[lines,setLines]=useState([{id:'',qty:1}]),[busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    Promise.all(['records/customers','records/warehouses','records/products','inventory/by-warehouse'].map(m=>api.get('/'+m))).then(r=>{
      if(live)setOptions(r.map(x=>x.data))
    }).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false}
  },[version]);
  const [customers,warehouses,products,balances]=options||[[],[],[],[]];
  const available=id=>Number(balances.find(b=>b.product_id==id&&b.warehouse_id==warehouse)?.available||0);
  const change=(i,values)=>setLines(lines.map((l,j)=>i===j?{...l,...values}:l));
  const price=id=>products.find(p=>p.id==id)?.price||0;
  const total=lines.reduce((s,l)=>s+price(l.id)*l.qty,0);
  const valid=customer&&warehouse&&lines.every(l=>l.id&&Number.isInteger(+l.qty)&&l.qty>0&&l.qty<=available(l.id));
  async function submit(e){
    e.preventDefault();
    if(!valid||busy)return;
    setBusy(true);
    const failure=await save({customerId:+customer,warehouseId:+warehouse,items:lines.map(l=>({productId:+l.id,quantity:+l.qty}))});
    if(failure)retry(n=>n+1);
    setBusy(false)
  }
  return <Modal title="Create order" close={close} error={saveError}>
    {error?<p>{error} <button onClick={()=>{setError('');retry(n=>n+1)}}>Retry</button></p>:!options?<div className="sm-skeleton"/>:
      !customers.length||!warehouses.length||!products.some(p=>!p.archived)?<p>First add a <Link to="/app/customers">customer</Link>, a <Link to="/app/warehouses">warehouse</Link> and <Link to="/app/products">products</Link>.</p>:
      <form onSubmit={submit}>
        <label>1 · Customer<select required value={customer} onChange={e=>choose(e.target.value)}><option value="">Choose customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>2 · Ship from<select required value={warehouse} onChange={e=>place(e.target.value)}><option value="">Choose warehouse</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
        <strong>3 · Products and quantities</strong>
        {lines.map((l,i)=><div key={i} className="order-entry"><label>Product<select disabled={!warehouse} value={l.id} required onChange={e=>change(i,{id:e.target.value})}><option value="">Choose product</option>{products.filter(p=>!p.archived).map(p=><option key={p.id} disabled={lines.some((x,j)=>j!==i&&x.id==p.id)} value={p.id}>{p.name} · {available(p.id)} available</option>)}</select></label>
          <label>Quantity<input type="number" min="1" step="1" required value={l.qty} onChange={e=>change(i,{qty:e.target.value})}/></label>
          {l.id&&<small>{l.qty>available(l.id)?'Only '+available(l.id)+' units are available. Please reduce the quantity.':available(l.id)+' available · '+format(price(l.id))+' each'}</small>}
          {lines.length>1&&<button type="button" onClick={()=>setLines(lines.filter((_,j)=>j!==i))}>Remove</button>}</div>)}
        <button className="outline" type="button" onClick={()=>setLines([...lines,{id:'',qty:1}])}>Add product</button>
        <h3>Total {format(total)}</h3>
        <p>Confirming reserves these units for the order.</p>
        <button type="submit" className="dark full" disabled={!valid||busy}>{busy?'Saving…':'Confirm order'}</button>
      </form>}
  </Modal>
}
