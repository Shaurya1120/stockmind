import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {motion,AnimatePresence} from 'framer-motion';
import {ArrowRight,BarChart3,Boxes,Package,Warehouse,X} from 'lucide-react';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {describe,displayKey,stockState} from './Guide';
import {api,errorText} from './api';

export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,notation:Number(n)>=100000?'compact':'standard'}).format(Number(n)||0);
const num=n=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(Number(n)||0);
const title=s=>s==='PENDING_APPROVAL'?'Waiting for stock':String(s??'').replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const sum=(rows,key)=>rows.reduce((n,r)=>n+(Number(r[key])||0),0);
const pct=(a,b)=>b>0?Math.round(a/b*100):0;
const tooltip={border:'1px solid #dce5eb',borderRadius:10,boxShadow:'0 8px 25px #17324218',fontSize:12};
const shortMoney=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",notation:"compact",maximumFractionDigits:1});
const axis={fontSize:11,fill:'#64748b'};
function Counter({value,currency}){
  const [n,set]=useState(value);
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(value);return}
    const start=performance.now();let frame;
    function step(now){const t=Math.min(1,(now-start)/240);set(value*(1-(1-t)**3));if(t<1)frame=requestAnimationFrame(step)}
    frame=requestAnimationFrame(step);return()=>cancelAnimationFrame(frame);
  },[value]);
  return currency?money(n):num(n)
}
export function Metrics({items}){
  return <div className={"metrics count-"+items.length}>{items.map(([name,value,Icon,color,currency],i)=><motion.div key={name} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{delay:i*.045,duration:.2}}>
    <span style={{color,background:color+'12'}}><Icon size={19}/></span><div>{name}<strong title={String(value)}><Counter value={value} currency={currency}/></strong></div>
  </motion.div>)}</div>
}
function PanelHead({eyebrow,title:heading,children}){return <div className="sm-panel-head"><div><span className="sm-kicker">{eyebrow}</span><h3>{heading}</h3></div>{children}</div>;}
export function RevenueChart({data=[]}){
  return <div className="sm-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{top:12,right:12,left:0,bottom:0}}>
    <defs><linearGradient id="smRevenue" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#5488c7" stopOpacity=".28"/><stop offset="100%" stopColor="#5488c7" stopOpacity=".02"/></linearGradient></defs>
    <CartesianGrid vertical={false} stroke="#e3eaf0" strokeDasharray="3 4"/><XAxis minTickGap={22} dataKey="day" tickFormatter={v=>String(v).slice(5,10)} tick={axis} axisLine={false} tickLine={false}/><YAxis width={62} tickFormatter={v=>shortMoney.format(v)} tick={axis} axisLine={false} tickLine={false}/>
    <Tooltip contentStyle={tooltip} formatter={v=>money(v)}/><Area animationDuration={230} isAnimationActive={!matchMedia('(prefers-reduced-motion: reduce)').matches} type="linear" dataKey="revenue" stroke="#467bb9" strokeWidth={2.5} fill="url(#smRevenue)" name="Revenue"/>
  </AreaChart></ResponsiveContainer></div>;
}

export function DeskVisual({module,rows,open}){
  if(module!=='warehouses')return null;
  return <div className="locations">{rows.map(w=><button key={w.id} className="sm-panel" onClick={()=>open(w)}>
    <Warehouse/><span>{w.location}</span><h3>{w.name}</h3>
    <strong>{num(w.available)} units available</strong>
    <div className="sm-progress"><motion.i initial={{width:0}} animate={{width:Math.min(100,pct(w.used,w.capacity))+'%'}} transition={{duration:.24}}/></div>
    <p>{num(w.used)} of {num(w.capacity)} storage spaces used</p><b>View products →</b>
  </button>)}{!rows.length&&<p>Add a warehouse to store stock.</p>}</div>;
}

export function RecordDrawer({record,module,close,actions=[],locations=[]}){
  const [extra,setExtra]=useState([]);
  const [related,setRelated]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    let live=true;setRelated(null);setExtra([]);
    if(record&&['products','orders','suppliers'].includes(module))api.get('/details/'+module+'/'+record.id).then(r=>live&&setExtra(r.data)).catch(e=>live&&setError(errorText(e)));setError('');
    if(record&&['orders','customers'].includes(module)){
      const path=module==='orders'?'/orders/'+record.id+'/items':'/customers/'+record.id+'/orders';
      api.get(path,{timeout:90000}).then(r=>live&&setRelated(r.data)).catch(e=>live&&setError(errorText(e)));
    }
    return()=>{live=false;};
  },[record,module]);
  return <AnimatePresence>{record&&<motion.div className="sm-drawer-back" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={close}>
    <motion.aside role="dialog" aria-modal="true" aria-label="Record details" className="sm-drawer" initial={{x:30}} animate={{x:0}} onMouseDown={e=>e.stopPropagation()}>
      <div className="sm-panel-head"><div><span className="sm-kicker">Details</span><h3>{record.name||record.product||record.customer||title(module)}</h3></div><button className="sm-button" onClick={close} aria-label="Close details"><X size={18}/></button></div>
      <div className="sm-detail-list">{Object.entries(record).filter(([k])=>!['id','image_url','product_id','storageLocation'].includes(k)).map(([k,v])=><div key={k}><span>{displayKey(k)||title(k)}</span><strong>{k==='email'&&String(v).endsWith('@demo.invalid')?'Demo admin':k==='actor'&&String(v).endsWith('@demo.invalid')?'Demo admin':k==='action'?describe(v):k==='status'?title(v):k.endsWith('_at')&&v?String(v).slice(0,16).replace('T',' '):String(v??'—')}</strong></div>)}</div>
      {module==='orders'&&<div className="sm-detail-section"><span className="sm-kicker">Order progress</span><div className="sm-detail-timeline">{['CONFIRMED','PROCESSING','SHIPPED','DELIVERED'].map(s=><span className={record.status===s?'current':''} key={s}>{title(s)}</span>)}</div></div>}
      {['orders','customers'].includes(module)&&<div className="sm-detail-section"><span className="sm-kicker">{module==='orders'?'Order items':'Recent orders'}</span>
        {error?<p className="sm-error">{error}</p>:!related?<div className="sm-skeleton"/>:!related.length?<p className="sm-empty">No related records.</p>:related.map((r,i)=><div className="sm-related-row" key={r.id||r.sku||i}><Package size={16}/><div><strong>{r.name||'Order #'+r.id}</strong><small>{module==='orders'?r.quantity+' units · '+money(r.unit_price):title(r.status)+' · '+money(r.total)}</small></div></div>)}
      </div>}
      {module==='warehouses'&&<><h4>Products stored here</h4>{locations.filter(l=>l.warehouse_id===record.id&&l.quantity>0).map(l=><p key={l.product_id}>{l.product} · {l.available} available · {l.reserved} reserved</p>)}{!locations.some(l=>l.warehouse_id===record.id&&l.quantity>0)&&<Link to="/app/products">Check stock in Inventory →</Link>}</>}
      {module==='products'&&<><h4>Available by warehouse</h4>{locations.filter(l=>l.product_id===record.id).map(l=><p key={l.warehouse_id}>{l.warehouse} · {l.available} available · {l.reserved} reserved</p>)}</>}
      {error&&module!=='orders'&&<p>{error}</p>}
      {!!extra.length&&<><h4>{{orders:'Order history',products:'Recent movements',suppliers:'Product quotations'}[module]}</h4>{extra.map((r,i)=><p key={i}>{r.action?describe(r.action):r.name} · {r.reason?r.reason+' ('+r.delta_qty+') ':''}{r.created_at?String(r.created_at).slice(0,16).replace('T',' '):money(r.cost)+' · min '+r.min_qty}</p>)}</>}
      {actions.length>0&&<div className="sm-drawer-actions">{actions.map(a=><button className="sm-button" key={a.label} onClick={a.run}>{a.label}</button>)}</div>}
    </motion.aside></motion.div>}</AnimatePresence>;
}

export function InventoryCatalog({rows,Photo,open}){
  return rows.length?<div className="sm-catalog">{rows.map(p=><motion.button key={p.id} className="sm-product-card" whileHover={{y:-3}} onClick={()=>open(p)}>
    <div className="sm-product-image"><Photo name={p.name}/></div>
    <div className="sm-product-copy"><strong>{p.name}</strong><small>{p.storageLocation||'No stock location yet'}</small>
      <div><span className={'sm-badge '+(Number(p.available)<=Number(p.threshold_qty)?'amber':'')}>{stockState(p)} · {num(p.available)}</span><b>{money(p.price)}</b></div>
    </div>
  </motion.button>)}</div>:<p className="sm-empty">No products match these filters.</p>;
}
