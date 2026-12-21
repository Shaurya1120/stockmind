import React,{useEffect,useState} from 'react';
import {QuickStart,describe,displayKey,stockState} from './Guide';
import {Link} from 'react-router-dom';
import {motion,AnimatePresence} from 'framer-motion';
import {Activity,ArrowDownLeft,ArrowRight,ArrowUpRight,BarChart3,Box,Boxes,Check,ChevronRight,ClipboardCheck,Clock,Factory,Layers3,Package,Route,ShieldCheck,Sparkles,Truck,Warehouse,Zap,X} from 'lucide-react';
import {Area,AreaChart,Bar,BarChart,CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {api,errorText} from './api';

export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,notation:Number(n)>=100000?'compact':'standard'}).format(Number(n)||0);
const num=n=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(Number(n)||0);
const title=s=>String(s??'').replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const sum=(rows,key)=>rows.reduce((n,r)=>n+(Number(r[key])||0),0);
const pct=(a,b)=>b>0?Math.round(a/b*100):0;
const tooltip={border:'1px solid #dce5eb',borderRadius:10,boxShadow:'0 8px 25px #17324218',fontSize:12};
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
    <CartesianGrid vertical={false} stroke="#e3eaf0" strokeDasharray="3 4"/><XAxis minTickGap={22} dataKey="day" tickFormatter={v=>String(v).slice(5,10)} tick={axis} axisLine={false} tickLine={false}/><YAxis width={62} tickFormatter={money} tick={axis} axisLine={false} tickLine={false}/>
    <Tooltip contentStyle={tooltip} formatter={v=>money(v)}/><Area animationDuration={230} isAnimationActive={!matchMedia('(prefers-reduced-motion: reduce)').matches} type="monotone" dataKey="revenue" stroke="#467bb9" strokeWidth={2.5} fill="url(#smRevenue)" name="Revenue"/>
  </AreaChart></ResponsiveContainer></div>;
}

function Capacity({rows,select}){
  const used=sum(rows,'used'),capacity=sum(rows,'capacity');
  return <section className="sm-panel storage-levels"><PanelHead eyebrow="Warehouses" title="Warehouse space used"><Link to="/app/warehouses"><ArrowUpRight size={18}/></Link></PanelHead>
    <strong>{pct(used,capacity)}% <small>{num(used)} of {num(capacity)} units</small></strong>
    {rows.map((r,i)=><button key={r.id} onClick={()=>select(r)}><span>{r.name}</span><b>{pct(r.used,r.capacity)}%</b>
      <i><i style={{background:['#2563eb','#10b981','#f59e0b'][i%3],width:Math.min(100,pct(r.used,r.capacity))+'%'}}/></i></button>)}
    {!rows.length&&<p>Add a warehouse to track capacity.</p>}
  </section>
}
function ListPanel({name,to,children}){
  return <section className="sm-panel list-panel"><PanelHead title={name}><Link className="sm-inline" to={'/app/'+to}>View all <ArrowRight size={14}/></Link></PanelHead>
    {children?.length?children:<p>No records yet.</p>}</section>
}
export function DashboardVisual({user,Photo,data:d,refresh}){
  const [selected,set]=useState(null),[locations,update]=useState([]);
  useEffect(()=>{if(selected&&!locations.length)api.get('/inventory/by-warehouse').then(r=>update(r.data)).catch(()=>update([]))},[selected]);
  const pending=d.orderStages.filter(x=>['CONFIRMED','PROCESSING'].includes(x.status)).reduce((n,x)=>n+Number(x.count),0);
  return <>
    <section className="welcome dashboard-welcome">
      <div className="welcome-copy"><small>{user.demo?'FICTIONAL DEMO WORKSPACE':'WORKSPACE OVERVIEW'}</small>
        <h1>Dashboard</h1>
        <p>Welcome back, {user.name.split(' ')[0]}. Here’s what’s happening in your business.</p>
        <div className="welcome-actions">
          {user.role==='ADMIN'&&<Link className="welcome-primary" to="/app/products?new=product">Add product <ArrowRight size={15}/></Link>}
          {['ADMIN','SALES'].includes(user.role)&&<Link className="welcome-secondary" to="/app/orders?new=order">Create order</Link>}
        </div>
      </div>
      <div className="welcome-signal" aria-label="Warehouse space summary">
        <span>WAREHOUSE SPACE</span>
        <strong>{pct(sum(d.warehouses,'used'),sum(d.warehouses,'capacity'))}%</strong>
        <div className="signal-track"><i style={{width:Math.min(100,pct(sum(d.warehouses,'used'),sum(d.warehouses,'capacity')))+'%'}}/></div>
        <small>{num(d.warehouses.length)} locations</small>
      </div>
      <button className="welcome-refresh" aria-label="Refresh dashboard" onClick={refresh}><Activity size={17}/></button>
    </section>
    <div className="dashboard-section-title"><h2>Business at a glance</h2><span>Current workspace</span></div>
    <Metrics items={[[ 'Total products',d.productCount,Boxes,'#2563eb'],['Inventory value',d.inventoryValue,Layers3,'#087f70',true],['Pending orders',pending,Truck,'#7651ca'],['Low stock products',d.lowStock,Activity,'#d97706']]}/>
    <div className="overview-grid dashboard-grid">
      <section className="sm-panel"><PanelHead eyebrow="Shipped & delivered" title="Sales performance"><span className="sm-chip">Past 30 days</span></PanelHead>
        {d.sales.length?<RevenueChart data={d.sales}/>:<div className="chart-empty"><BarChart3 size={24}/><strong>No sales yet</strong><span>Revenue appears when an order ships.</span></div>}
        <small>All-time revenue {money(d.revenue)} · Gross profit {money(d.profit)}</small></section>
      <Capacity rows={d.warehouses} select={set}/>
      <ListPanel name="Low stock" to="products?stock=Restock">{d.attention.map(p=><div key={p.id}><Photo name={p.name}/><strong>{p.name}</strong><span className="pill warn">{p.available} left</span></div>)}</ListPanel>
      <ListPanel name="Recent orders" to="orders">{d.recent.map(o=><div key={o.id}><strong>#{o.id} · {o.name}</strong><small>{title(o.status)}</small><b>{money(o.total)}</b></div>)}</ListPanel>
    </div>
    <details className="dashboard-more"><summary>More workspace details</summary>
      <div className="overview-grid"><ListPanel name="Recent activity" to={user.role==='ADMIN'?'audit':'movements'}>{d.activity.slice(0,5).map((a,i)=><div key={i}><Activity size={15}/>{describe(a.action)}<small>{String(a.created_at).slice(0,10)}</small></div>)}</ListPanel>
        <section className="sm-panel"><PanelHead title="Next actions"/>
          {d.lowStock>0&&<Link className="notice" to="/app/recommendations">Review restock suggestions →</Link>}
          {d.pending>0&&<Link className="notice" to="/app/procurement">Review pending purchases →</Link>}
          <Link className="notice" to={d.activeOrders?'/app/orders':'/app/products'}>{d.activeOrders?'Check active orders':'Review inventory'} →</Link>
        </section></div>
    </details>
    {!user.demo&&user.role==='ADMIN'&&(!d.productCount||!d.warehouses.length||!d.suppliers||!d.recent.length)&&<QuickStart data={d} user={user}/>}
    <RecordDrawer locations={locations} module="warehouses" record={selected} close={()=>set(null)}/>
  </>
}
export function DeskVisual({module,rows,user,open}){
  const [forecast,load]=useState([]);
  useEffect(()=>{if(module==='recommendations')api.get('/intelligence/forecast').then(r=>load(r.data)).catch(()=>load([]))},[module,rows]);
  const count=rows.length;
  if(module==='warehouses'){
    return <><div className="locations">{rows.map(w=><button key={w.id} className="sm-panel" onClick={()=>open(w)}>
      <Warehouse/><span>{w.location}</span><h3>{w.name}</h3>
      <strong>{pct(w.used,w.capacity)}% used</strong>
      <div className="sm-progress"><motion.i initial={{width:0}} animate={{width:Math.min(100,pct(w.used,w.capacity))+'%'}} transition={{duration:.24}}/></div>
      <p>{num(w.used)} of {num(w.capacity)} units · {num(w.capacity-w.used)} free</p>
      <span>{w.products} products · {w.available} available</span><p>{w.incoming} in · {w.outgoing} out</p>
      <b>View inventory →</b></button>)}</div>
      <details className="sm-panel illustration"><summary>Illustrative warehouse layout</summary><img className="cutaway" src="/assets/cutaway.webp" loading="lazy" alt="Example storage racks and loading doors"/></details></>
  }
  if(module==='transfers')return <TransferNetwork rows={rows} open={open}/>;
  if(module==='users')return <section className="sm-panel"><PanelHead eyebrow="Access directory" title="Workspace team"><span className="sm-chip">{count} members</span></PanelHead>
    <div className="sm-rec-grid">{rows.map(r=><button className="sm-rec-card" key={r.id} onClick={()=>open(r)}><span className="sm-customer-avatar">{r.name?.[0]}</span><span className="sm-badge">{title(r.role)}</span><strong>{r.name}</strong><small>{r.email?.endsWith("@demo.invalid")?"Demo admin":r.email}</small><span className="sm-inline">View profile <ArrowRight size={14}/></span></button>)}</div>
  </section>;
  if(module==='audit')return <section className="sm-panel"><PanelHead eyebrow="Recent changes" title="Activity timeline"/>
    {rows.length?rows.slice(0,5).map((r,i)=><button className="sm-audit-event" key={r.id??i} onClick={()=>open(r)}><span className="sm-row-icon"><Activity size={16}/></span><span><strong>{describe(r.action)}</strong><small>{r.actor?.endsWith('@demo.invalid')?'Demo admin':r.actor||'Workspace'} · {String(r.created_at).replace('T',' ').slice(0,16)}</small></span><ChevronRight size={15}/></button>):<p className="sm-empty">No activity recorded yet.</p>}
  </section>;
  if(module==='orders'||module==='procurement'){
    const order=module==='orders';
    const stages=order?['Confirmed','Processing','Shipped','Delivered']:['Draft','Approved','Ordered','Received'];
    const stage=r=>({PENDING_APPROVAL:'Draft',SENT:'Ordered',ACCEPTED:'Ordered',IN_TRANSIT:'Ordered'}[r.status]||title(r.status));
    return <section className="sm-panel"><PanelHead title={order?'Order fulfillment':'Purchase lifecycle'}><small>{count} {count===200?"shown":"total"} · {rows.filter(r=>!stages.includes(stage(r))).length} {order?'cancelled':'rejected'}</small></PanelHead>
      <div className="steps">{stages.map((s,i)=><motion.div key={s} initial={{opacity:0,x:-4}} animate={{opacity:1,x:0}} transition={{delay:i*.05}}>{s}<b>{rows.filter(r=>stage(r)===s).length}</b>{i<3&&<ArrowRight size={15}/>}</motion.div>)}</div></section>
  }
  if(module==='products'){
    const active=rows.filter(p=>!p.archived);
    return <Metrics items={[['Total products',active.length,Boxes,'#2563eb'],['Available units',sum(active,'available'),Package,'#087f70'],['Out of stock',active.filter(p=>!Number(p.available)).length,Box,'#dc2626'],['Low stock',active.filter(p=>p.available>0&&p.available<=p.threshold_qty).length,Activity,'#d97706'],['Available value',active.reduce((n,p)=>n+p.available*p.cost,0),Layers3,'#7651ca',true]]}/>
  }
  if(module==='movements')return <section className="sm-panel"><PanelHead eyebrow="Stock History" title="Units added and removed"/>
    <div className="sm-mini-stats"><strong>Incoming · {num(sum(rows.filter(r=>r.delta_qty>0),"delta_qty"))}</strong><strong>Outgoing · {num(-sum(rows.filter(r=>r.delta_qty<0),"delta_qty"))}</strong></div>
    {rows.length>0&&<div className="sm-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={rows.slice(0,30).reverse()}><CartesianGrid vertical={false} stroke="#e3eaf0"/><XAxis dataKey="product" tick={axis}/><YAxis tick={axis}/><Tooltip contentStyle={tooltip}/><Bar dataKey="delta_qty" name="Unit change" fill="#269b7c" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>}
  </section>;
  if(module==='recommendations')return <section className="sm-panel"><PanelHead eyebrow="Rule-based · Current stock" title="Why restock?"/>
    {rows.filter(r=>r.status==='PENDING').map(r=>{
      const p=forecast.find(p=>p.id===r.product_id);
      return <button className="notice" onClick={()=>open(r)} key={r.id}><strong>{r.product}</strong> {p?p.available+' available · '+p.threshold_qty+' minimum · '+p.incoming+' on the way · '+p.reorder+' needed now':'See forecast'} · Suggested purchase {r.quantity} →</button>
    })}<Link className="sm-inline" to="/app/forecast">How is this calculated? →</Link></section>
  if(module==='automation')return <section className="sm-panel"><PanelHead title="Restock reminders"/>
    <div className="sm-workflow">{[[Clock,'Check stock'],[Boxes,'Detect shortage'],[BarChart3,'Suggest restock'],[ShieldCheck,'Human approval']].map(([Icon,t],i)=><React.Fragment key={t}>{i>0&&<ArrowRight size={17}/>}<div><Icon size={19}/><strong>{t}</strong></div></React.Fragment>)}</div>
    <p className="sm-empty">When demand and your minimum stock exceed available and incoming units, suggest a purchase for review.</p></section>;
  if(module==='customers')return <>
    <p>{count} customers · {money(sum(rows,'purchase_value'))} shipped and delivered</p>
    <div className="sm-rec-grid">{rows.slice(0,6).map(r=><button className="sm-rec-card" key={r.id} onClick={()=>open(r)}><span className="sm-customer-avatar">{r.name?.[0]}</span><strong>{r.name}</strong><small>{r.email||'No email recorded'}</small><div className="sm-card-separator">{num(r.order_count)} orders · {money(r.purchase_value)}</div><span className="sm-inline">Customer details <ArrowRight size={14}/></span></button>)}</div>
  </>;
  return null;
}

function TransferNetwork({rows,open}){
  const locations=[...new Set(rows.flatMap(r=>[r.origin,r.destination]).filter(Boolean))];
  const visible=locations.slice(0,8);
  const position=name=>{const i=visible.indexOf(name);return i<0?null:{x:i%2?420:130,y:42+Math.floor(i/2)*65};};
  const routes=rows.filter(r=>position(r.origin)&&position(r.destination)).slice(0,12);
  return <div className="sm-flow-panel"><section className="sm-panel"><PanelHead eyebrow="Distribution links" title="Transfer network"><span className="sm-chip">{locations.length} locations</span></PanelHead>
    {visible.length?<><div className="sm-route-map"><svg viewBox={"0 0 550 "+(30+65*Math.ceil(visible.length/2))} role="img" aria-label="Diagram of locations linked by recorded transfers">
      {routes.map(r=>{const a=position(r.origin),b=position(r.destination);return <motion.path initial={{pathLength:0}} animate={{pathLength:1}} transition={{duration:.3}} key={r.id} d={`M ${a.x} ${a.y} Q 275 ${Math.min(a.y,b.y)-18} ${b.x} ${b.y}`} fill="none" stroke="#279476" strokeWidth="2" strokeDasharray={r.status==='IN_TRANSIT'?'5 4':undefined}/>;})}
      {visible.map(n=>{const p=position(n);return <g key={n}><rect x={p.x-95} y={p.y-16} width="190" height="32" rx="9" fill="#fff" stroke="#9bbcb1"/><text x={p.x} y={p.y+4} textAnchor="middle" fontSize="11" fill="#24483b">{n.length>26?n.slice(0,24)+'…':n}</text></g>;})}
    </svg></div><p className="sm-empty">Locations and links from the transfer register.</p></>:<p className="sm-empty">No transfer routes recorded yet.</p>}
    </section><section className="sm-panel"><PanelHead eyebrow="Transfer register" title="Recent routes"/>
      {rows.slice(0,5).map(r=><button className="sm-audit-event" key={r.id} onClick={()=>open(r)}><span className="sm-row-icon"><Route size={16}/></span><span><strong>{r.origin} → {r.destination}</strong><small>{num(r.quantity)} units · {title(r.status)}</small></span><ChevronRight size={15}/></button>)}
    </section></div>;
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
      <div className="sm-detail-list">{Object.entries(record).filter(([k])=>!['id','image_url','product_id'].includes(k)).map(([k,v])=><div key={k}><span>{displayKey(k)||title(k)}</span><strong>{k==='email'&&String(v).endsWith('@demo.invalid')?'Demo admin':k==='actor'&&String(v).endsWith('@demo.invalid')?'Demo admin':k==='action'?describe(v):k==='status'?title(v):k.endsWith('_at')&&v?String(v).slice(0,16).replace('T',' '):String(v??'—')}</strong></div>)}</div>
      {module==='orders'&&<div className="sm-detail-section"><span className="sm-kicker">Order progress</span><div className="sm-detail-timeline">{['CONFIRMED','PROCESSING','SHIPPED','DELIVERED'].map(s=><span className={record.status===s?'current':''} key={s}>{title(s)}</span>)}</div></div>}
      {['orders','customers'].includes(module)&&<div className="sm-detail-section"><span className="sm-kicker">{module==='orders'?'Order items':'Recent orders'}</span>
        {error?<p className="sm-error">{error}</p>:!related?<div className="sm-skeleton"/>:!related.length?<p className="sm-empty">No related records.</p>:related.map((r,i)=><div className="sm-related-row" key={r.id||r.sku||i}><Package size={16}/><div><strong>{r.name||'Order #'+r.id}</strong><small>{module==='orders'?r.quantity+' units · '+money(r.unit_price):title(r.status)+' · '+money(r.total)}</small></div></div>)}
      </div>}
      {module==='warehouses'&&<><h4>Products stored here</h4>{locations.filter(l=>l.warehouse_id===record.id&&l.quantity>0).map(l=><p key={l.product_id}>{l.product} · {l.available} available · {l.reserved} reserved</p>)}{!locations.some(l=>l.warehouse_id===record.id&&l.quantity>0)&&<Link to="/app/products">Check stock in Inventory →</Link>}</>}
      {module==='products'&&<><Link className="sm-inline" to={'/app/movements?name='+encodeURIComponent(record.name)}>View stock history →</Link><h4>Available by warehouse</h4>{locations.filter(l=>l.product_id===record.id).map(l=><p key={l.warehouse_id}>{l.warehouse} · {l.available} available · {l.reserved} reserved</p>)}</>}
      {error&&module!=='orders'&&<p>{error}</p>}
      {!!extra.length&&<><h4>{{orders:'Order history',products:'Recent movements',suppliers:'Product quotations'}[module]}</h4>{extra.map((r,i)=><p key={i}>{r.action?describe(r.action):r.name} · {r.reason?r.reason+' ('+r.delta_qty+') ':''}{r.created_at?String(r.created_at).slice(0,16).replace('T',' '):money(r.cost)+' · min '+r.min_qty}</p>)}</>}
      {actions.length>0&&<div className="sm-drawer-actions">{actions.map(a=><button className="sm-button" key={a.label} onClick={a.run}>{a.label}</button>)}</div>}
    </motion.aside></motion.div>}</AnimatePresence>;
}

export function InventoryCatalog({rows,Photo,open}){
  return rows.length?<div className="sm-catalog">{rows.map(p=><motion.button key={p.id} className="sm-product-card" whileHover={{y:-3}} onClick={()=>open(p)}>
    <div className="sm-product-image"><Photo name={p.name}/></div>
    <div className="sm-product-copy"><span className="sm-kicker">{p.category}</span><strong>{p.name}</strong><small>{p.sku}</small>
      <div><span className={'sm-badge '+(Number(p.available)<=Number(p.threshold_qty)?'amber':'')}>{stockState(p)} · {num(p.available)}</span><b>{money(p.price)}</b></div>
    </div>
  </motion.button>)}</div>:<p className="sm-empty">No products match these filters.</p>;
}
