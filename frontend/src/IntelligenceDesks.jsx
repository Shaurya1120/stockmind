import React,{useEffect,useMemo,useState} from 'react';
import {ArrowRight,BarChart3,Boxes,Info,MessageSquarePlus,Send,ShieldCheck,Sparkles,TrendingUp,Warehouse} from 'lucide-react';
import {Link} from 'react-router-dom';
import {motion} from 'framer-motion';
import {Bar,BarChart,CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {api,errorText} from './api';
import {Metrics} from './DeskVisuals';
import {Waves} from './Guide';

const iso=d=>d.toISOString().slice(0,10);
export function DemandDesk(){
  const [products,setProducts]=useState(null),[warehouses,setWarehouses]=useState([]),[product,setProduct]=useState(''),[warehouse,setWarehouse]=useState('');
  const [balances,setBalances]=useState([]);
  const [history,setHistory]=useState(null),[error,setError]=useState(''),[version,setVersion]=useState(0);
  useEffect(()=>{
    let live=true;setError('');setProducts(null);
    Promise.all([api.get('/intelligence/forecast',{timeout:90000}),api.get('/records/warehouses',{timeout:90000}),api.get('/inventory/by-warehouse')])
      .then(([p,w,b])=>{if(live){setBalances(b.data);setProducts(p.data);setWarehouses(w.data);}}).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false;};
  },[version]);
  useEffect(()=>{
    let live=true;setHistory(null);setError('');
    api.get('/intelligence/history',{params:{product:product||undefined,warehouse:warehouse||undefined},timeout:90000})
      .then(r=>live&&setHistory(r.data)).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false;};
  },[product,warehouse,version]);
  const series=useMemo(()=>{
    if(!history)return [];
    const values=new Map(history.map(r=>[String(r.day).slice(0,10),Number(r.units)]));
    const now=new Date(),base=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
    const daily=history.reduce((n,r)=>n+Number(r.units),0)/30;
    return Array.from({length:44},(_,i)=>{
      const day=iso(new Date(base+(i-29)*86400000));
      const actual=values.get(day)||0;
      return {day,actual:i<=29?actual:null,estimate:i===29?actual:i>29?Math.round(daily*100)/100:null};
    });
  },[history]);
  const daily=history?history.reduce((n,r)=>n+Number(r.units),0)/30:0;
  const available=balances.filter(b=>String(b.product_id)===product&&(!warehouse||String(b.warehouse_id)===warehouse)).reduce((n,b)=>n+Number(b.available),0);
  const priorities=(products||[]).filter(p=>!product||String(p.id)===product).slice().sort((a,b)=>b.reorder-a.reorder);
  return <div className="sm-desk">
    <div className="sm-title-row"><div><h1>Stock Forecast</h1><p>See what may run out and when to buy more.</p></div><Waves kind="forecast"/><button className="sm-button" onClick={()=>setVersion(v=>v+1)}>Refresh</button></div>

    {error&&<div className="sm-error" role="alert">{error} <button onClick={()=>setVersion(v=>v+1)}>Retry</button></div>}
    {products&&<Metrics items={[
      ['May run out in 14 days',priorities.filter(p=>p.available<p.sold30/30*14).length,TrendingUp,'#dc2626'],
      ['Products to restock',priorities.filter(p=>p.reorder>0).length,Boxes,'#d97706'],
      ['Expected units · 14 days',Math.ceil(priorities.reduce((n,p)=>n+Number(p.sold30),0)/30*14),BarChart3,'#6366f1']
    ]}/>}
    <section className="sm-panel">
      <div className="sm-panel-head"><div><span className="sm-kicker">Average daily sales</span><h3>Demand trend</h3></div><span className="sm-chip">30 days + 14 day estimate</span></div>
      <div className="sm-filter-row"><label>Product<select value={product} onChange={e=>setProduct(e.target.value)}><option value="">All products</option>{products?.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Warehouse<select value={warehouse} onChange={e=>setWarehouse(e.target.value)}><option value="">All warehouses</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label></div>
      <div className="sm-chart-legend"><span><i/> Actual units</span><span><i className="dashed"/> Estimated daily units</span></div>
      {!history?(error?<p className="sm-empty">Demand history is unavailable.</p>:<div className="sm-skeleton" role="status"/>):<div className="sm-chart tall"><ResponsiveContainer width="100%" height="100%"><LineChart data={series} margin={{top:10,right:20,left:0,bottom:0}}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} strokeDasharray="3 4"/><XAxis dataKey="day" tickFormatter={v=>v.slice(5)} interval={6} tick={{fontSize:11,fill:'#64748b'}} axisLine={false}/><YAxis tick={{fontSize:11,fill:'#64748b'}} axisLine={false}/>
        <Tooltip contentStyle={{borderRadius:10,fontSize:12}}/><Line animationDuration={210} isAnimationActive={!matchMedia('(prefers-reduced-motion: reduce)').matches} dataKey="actual" name="Actual units" stroke="#16836d" strokeWidth={2.5} dot={false} connectNulls={false}/><Line animationDuration={210} isAnimationActive={!matchMedia('(prefers-reduced-motion: reduce)').matches} dataKey="estimate" name="Estimated units" stroke="#3975e8" strokeDasharray="5 5" strokeWidth={2.5} dot={false}/>
      </LineChart></ResponsiveContainer></div>}
      <div className="sm-inline-note"><TrendingUp size={17}/> Average daily units in selection <strong>{daily.toFixed(2)}</strong></div>
      {product&&history&&<p className="notice">{available} available · {daily?(available/daily).toFixed(1)+' days of cover':'No recent sales'} · {Math.max(0,Math.ceil(daily*14)-available)} units short over 14 days before incoming stock</p>}
      <details className="sm-method"><summary><Info size={15}/> How is this calculated?</summary><p>The projection uses the last 30 days of shipped and delivered order units divided by 30. Summary cards and restock quantities cover all warehouses. We round up sales expected during the shortest supplier delivery time, add your minimum stock and subtract available and incoming units. Negative results become zero.</p></details>
    </section>
    <section className="sm-panel"><div className="sm-panel-head"><div><span className="sm-kicker">Across all warehouses</span><h3>Products to restock</h3></div><Link className="sm-inline" to="/app/recommendations">Recommendations <ArrowRight size={14}/></Link></div>
      {!products?(error?<p className="sm-empty">Reorder priorities are unavailable.</p>:<div className="sm-skeleton"/>):!priorities.length?<p className="sm-empty">Add products to calculate reorder priorities.</p>:<div className="table-scroll"><table><thead><tr><th>Product</th><th>Daily sales</th><th>Available</th><th>Stock left</th><th>Priority</th><th>Buy</th><th>Next step</th></tr></thead><tbody>{priorities.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.daily}</td><td>{p.available}</td><td>{p.coverageDays==null?'No sales history':p.coverageDays+' days'}</td><td>{!p.reorder?'Covered':p.available<p.sold30/30*p.lead_days||!p.available?'High':'Normal'}</td><td><span className={'sm-badge '+(p.reorder>0?'amber':'')}>{p.reorder} units</span></td><td>{p.reorder>0?<Link className="sm-inline" to={'/app/suppliers?product='+p.id}>Compare prices →</Link>:'—'}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}

const suggestions=['Which products are running low?','Which warehouse has available space?','Which products are selling fastest?','Which supplier has the lowest quote?','Which products should I restock?','How have sales performed recently?'];
export function CopilotDesk(){
  const [configured,setConfigured]=useState(null),[question,setQuestion]=useState(''),[history,setHistory]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[context,setContext]=useState(null),[version,setVersion]=useState(0);
  useEffect(()=>{
    let live=true;
    api.get('/intelligence/config',{timeout:90000}).then(r=>live&&setConfigured(r.data.configured)).catch(e=>live&&setError(errorText(e)));
    api.get('/intelligence/forecast',{timeout:90000}).then(r=>live&&setContext(r.data)).catch(()=>{});
    return()=>{live=false;};
  },[version]);
  async function ask(q){
    if(!q.trim()||busy||configured===null)return;
    setQuestion('');setBusy(true);setError('');
    try{const {data}=await api.post(configured?'/intelligence/ask':'/intelligence/facts',{question:q},{timeout:60000});setHistory(h=>[...h,{question:q,...data}]);}
    catch(e){setError(errorText(e));setQuestion(q);}finally{setBusy(false);}
  }
  const low=context?.filter(p=>p.reorder>0)||[];
  return <div className="sm-desk">
    <div className="sm-title-row"><div><h1>AI Assistant</h1><p>Ask about stock, sales or suppliers. Only you can make changes.</p></div><button className="sm-button" disabled={busy} onClick={()=>{setHistory([]);setError('');setQuestion('');}}><MessageSquarePlus size={16}/> New conversation</button></div>
    <div className="sm-copilot-layout assistant">
      <section className="sm-panel sm-chat">
        <div className="sm-chat-header"><span><Sparkles size={21}/></span><div><strong>StockMind Assistant</strong><small>{configured===null?'Checking connection':configured?'Gemini enabled':'Database answers'}</small></div></div>
        {configured===false&&<div className="notice">Gemini is off. These answers use your records directly.</div>}
        {error&&<div className="sm-error" role="alert">{error} <button onClick={()=>{setError('');setVersion(v=>v+1);}}>Retry</button></div>}
        <div className="sm-chat-content" ref={el=>{if(el)el.scrollTop=el.scrollHeight}}>
          {!history.length?<div className="sm-chat-welcome"><Waves kind="ai"/><h3>What would you like to check?</h3><div className="prompts">{suggestions.slice(0,4).map(q=><button key={q} disabled={configured===null||busy} onClick={()=>ask(q)}>{q}<ArrowRight size={15}/></button>)}</div></div>:
            history.map((h,i)=><motion.article key={i} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}><div className="sm-question">{h.question}</div><div className="sm-answer"><Sparkles size={16}/><div><strong>{configured?'Gemini · Workspace evidence':'Database result · No AI'}</strong><p>{h.answer}</p>{h.evidence?.length>0&&<><small>From your records</small><ul>{h.evidence.map((e,j)=><li key={j}>{e.split(' · ').map((cell,n)=><span key={n}>{cell}</span>)}</li>)}</ul><Link className="sm-inline" to={'/app/'+(/supplier|quot/i.test(h.question)?'suppliers':/warehouse|space/i.test(h.question)?'warehouses':/stock|reorder/i.test(h.question)?'recommendations':'forecast')}>Explore these records →</Link></>}
              {context?.some(p=>p.reorder>0)&&/reorder|stock|inventory/i.test(h.question)&&<details className="sm-method"><summary><BarChart3 size={15}/> Workspace reorder data</summary>
                <div className="sm-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={context.filter(p=>p.reorder>0).slice(0,5)} layout="vertical"><XAxis type="number" tick={{fontSize:10}}/><YAxis type="category" dataKey="name" width={100} tick={{fontSize:10}}/><Tooltip/><Bar dataKey="reorder" name="Reorder units" fill="#269b7c" radius={[0,4,4,0]}/></BarChart></ResponsiveContainer></div>
                <table><thead><tr><th>Product</th><th>Reorder estimate</th></tr></thead><tbody>{context.filter(p=>p.reorder>0).slice(0,5).map(p=><tr key={p.id}><td>{p.name}</td><td>{p.reorder} units</td></tr>)}</tbody></table></details>}
            </div></div></motion.article>)}
          {busy&&<p className="thinking" role="status">Checking your records…</p>}
        </div>
        <form className="sm-compose" onSubmit={e=>{e.preventDefault();ask(question);}}><input aria-label="Your question" placeholder="Ask about your stock…" value={question} maxLength={1000} onChange={e=>setQuestion(e.target.value)}/><button disabled={configured===null||busy||!question.trim()} aria-label="Send question"><Send size={18}/></button></form>
      </section>
      <aside className="sm-panel"><div className="sm-panel-head"><div><span className="sm-kicker">Quick checks</span><h3>More questions</h3></div></div>
        {suggestions.slice(4).map(q=><button className="sm-suggest" disabled={configured===null||busy} key={q} onClick={()=>ask(q)}>{q}<ArrowRight size={15}/></button>)}
        <div className="sm-context"><span className="sm-kicker">Your inventory</span><div><Boxes size={17}/><strong>{context?context.length:'—'}</strong> products tracked</div><div><BarChart3 size={17}/><strong>{context?low.length:'—'}</strong> products to restock</div><Link className="sm-inline" to="/app/forecast">View forecast <ArrowRight size={14}/></Link></div>
      </aside>
    </div>
  </div>;
}
