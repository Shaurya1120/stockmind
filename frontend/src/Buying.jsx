import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Award,ArrowRight} from 'lucide-react';
import {api,errorText} from './api';

const format=n=>Number(n).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const defaults={cost:40,lead:25,reliability:20,fulfillment:15};
const preferences={
  cost:['Price importance','Prefer lower unit prices.'],
  lead:['Delivery speed','Favor shorter delivery times.'],
  reliability:['Reliability','Favor a higher recorded reliability rating.'],
  fulfillment:['Successful supply rate','Favor suppliers with more successful deliveries.']
};
export function SupplierComparison({admin}){
  const [products,setProducts]=useState([]),[selected,select]=useState(new URLSearchParams(location.search).get('product')||'');
  const [weights,setWeights]=useState(null),[scores,setScores]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[version,reload]=useState(0);
  useEffect(()=>{
    let live=true;
    Promise.all([api.get('/records/products'),api.get('/intelligence/weights')]).then(([p,w])=>{
      if(!live)return;
      setProducts(p.data.filter(x=>!x.archived));
      setWeights(Object.fromEntries(Object.keys(defaults).map(k=>[k,Math.round(w.data[k]*10000)/100])));
    }).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false}
  },[version]);
  useEffect(()=>{
    let live=true;
    if(selected)api.get('/intelligence/compare/'+selected).then(r=>live&&setScores(r.data)).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false}
  },[selected,version]);
  const total=weights?Math.round(Object.values(weights).reduce((a,b)=>a+b,0)*100)/100:0;
  async function save(){
    if(busy||total!==100)return;
    setBusy(true);setError('');
    try{
      await api.post('/intelligence/weights',Object.fromEntries(Object.entries(weights).map(([k,v])=>[k,v/100])));
      setSaved(true);setScores(null);reload(v=>v+1)
    }catch(e){setError(errorText(e))}finally{setBusy(false)}
  }
  const best=scores?.[0];
  const reasons=best&&!scores.some((s,i)=>i>0&&s.score===best.score)?Object.keys(defaults).filter(k=>weights?.[k]>0).map(k=>{
    const field=k==='lead'?'lead_days':k;
    const values=scores.map(s=>+s[field]);
    if(Math.min(...values)===Math.max(...values))return '';
    if(['lead','cost'].includes(k)?best[field]!=Math.min(...values):best[field]!=Math.max(...values))return '';
    return {cost:'lowest price',lead:'fastest delivery',reliability:'highest reliability',fulfillment:'best successful supply rate'}[k];
  }).filter(Boolean):[];
  return <section className="sm-panel buying">
    <div className="sm-panel-head"><div><h3>Compare Supplier Prices</h3><p>Choose a product to see prices and delivery times.</p></div>
      <select aria-label="Compare product" value={selected} onChange={e=>{select(e.target.value);setScores(null);setError('')}}>
        <option value="">Choose a product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </div>
    {error&&<p role="alert" className="sm-error">{error} <button onClick={()=>{setError('');reload(v=>v+1)}}>Retry</button></p>}
    {selected&&!scores&&!error&&<div className="sm-skeleton"/>}
    {selected&&scores&&!best&&<p>No prices saved for this product. Add a quotation to compare suppliers.</p>}
    {best&&<>
      <div className="winner"><Award/><div><strong>{best.name} · {best.score}/100</strong><p>{scores.length===1?'Only available quote':scores[1].score===best.score?'Tied for the highest score':'Highest weighted score'}{reasons.length?' · '+reasons.join(' and '):''}. Minimum order {best.min_qty} units.</p></div>
      {admin&&<Link className="dark" to={'/app/procurement?new=procurement&product='+selected+'&supplier='+best.id}>Start purchase <ArrowRight size={15}/></Link>}</div>
      <div className="table-scroll"><table><thead><tr>{['Supplier','Price per unit','Delivery time','Reliability','Successful supply rate','Score'].map(t=><th key={t}>{t}</th>)}</tr></thead>
      <tbody>{scores.map(s=><tr key={s.id||s.name}><td>{s.name}</td><td>{format(s.cost)}</td><td>{s.lead_days} days</td><td>{s.reliability}%</td><td>{s.fulfillment}%</td><td><b>{s.score}/100</b></td></tr>)}</tbody></table></div>
    </>}
    {admin&&weights&&<details className="preferences"><summary>Supplier Selection Preferences</summary>
      <p>These settings rank quotes. Restock drafts still use the lowest price. Save to update the comparison.</p>
      <div>{Object.entries(preferences).map(([k,[name,hint]])=><label key={k}>{name} · {weights[k]}%<input type="range" min="0" max="100" step="1" value={weights[k]} onChange={e=>{setSaved(false);setWeights({...weights,[k]:+e.target.value})}}/><small>{hint}</small></label>)}</div>
      <div className="actions"><strong aria-live="polite">Total {total}% {total!==100&&' · Must equal 100%'}</strong><button className="outline" onClick={()=>{setWeights(defaults);setSaved(false)}}>Reset to Default</button>
      <button className="dark" disabled={busy||total!==100} onClick={save}>{saved?'Saved':'Save preferences'}</button></div>
    </details>}
  </section>
}

export function OrderForm({close,save,Modal}){
  const [options,setOptions]=useState(null),[error,setError]=useState(''),[version,retry]=useState(0);
  const [warehouse,place]=useState(''),[customer,choose]=useState(''),[lines,setLines]=useState([{id:'',qty:1}]),[review,show]=useState(false),[busy,setBusy]=useState(false);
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
    if(!review){show(true);return}
    setBusy(true);
    const failure=await save({customerId:+customer,warehouseId:+warehouse,items:lines.map(l=>({productId:+l.id,quantity:+l.qty}))});
    if(failure){show(false);retry(n=>n+1)}
    setBusy(false)
  }
  return <Modal title={review?'Review order':'Create order'} close={close}>
    {error?<p>{error} <button onClick={()=>{setError('');retry(n=>n+1)}}>Retry</button></p>:!options?<div className="sm-skeleton"/>:
      !customers.length||!warehouses.length||!products.some(p=>!p.archived)?<p>First add a <Link to="/app/customers">customer</Link>, a <Link to="/app/warehouses">warehouse</Link> and <Link to="/app/products">products</Link>.</p>:
      <form onSubmit={submit}>
        <label>1 · Customer<select required disabled={review} value={customer} onChange={e=>choose(e.target.value)}><option value="">Choose customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>2 · Ship from<select required disabled={review} value={warehouse} onChange={e=>place(e.target.value)}><option value="">Choose warehouse</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
        <strong>3 · Products and quantities</strong>
        {lines.map((l,i)=><div key={i} className="order-entry"><label>Product<select disabled={!warehouse||review} value={l.id} required onChange={e=>change(i,{id:e.target.value})}><option value="">Choose product</option>{products.filter(p=>!p.archived).map(p=><option key={p.id} disabled={lines.some((x,j)=>j!==i&&x.id==p.id)} value={p.id}>{p.name} · {available(p.id)} available</option>)}</select></label>
          <label>Quantity<input disabled={review} type="number" min="1" step="1" required value={l.qty} onChange={e=>change(i,{qty:e.target.value})}/></label>
          {l.id&&<small>{l.qty>available(l.id)?'Only '+available(l.id)+' units are available. Please reduce the quantity.':available(l.id)+' available · '+format(price(l.id))+' each'}</small>}
          {!review&&lines.length>1&&<button type="button" onClick={()=>setLines(lines.filter((_,j)=>j!==i))}>Remove</button>}</div>)}
        {!review&&<button className="outline" type="button" onClick={()=>setLines([...lines,{id:'',qty:1}])}>Add line</button>}
        <h3>Total {format(total)}</h3>
        {review&&<><p>Confirming reserves these units. Physical stock changes when you ship.</p><button type="button" onClick={()=>show(false)}>Edit order</button></>}
        <button type="submit" className="dark full" disabled={!valid||busy}>{busy?'Saving…':review?'Confirm order':'Review order'}</button>
      </form>}
  </Modal>
}