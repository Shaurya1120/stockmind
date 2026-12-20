import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {motion,AnimatePresence} from 'framer-motion';
import {Activity,ArrowDownLeft,ArrowRight,ArrowUpRight,BarChart3,Box,Boxes,Check,ChevronRight,ClipboardCheck,Clock,Factory,Layers3,Package,Route,ShieldCheck,Sparkles,Truck,Warehouse,Zap,X} from 'lucide-react';
import {Area,AreaChart,Bar,BarChart,CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {api,errorText} from './api';

export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0,notation:Number(n)>=100000?'compact':'standard'}).format(Number(n)||0);
const num=n=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(Number(n)||0);
const title=s=>String(s??'').replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const sum=(rows,key)=>rows.reduce((n,r)=>n+(Number(r[key])||0),0);
const pct=(a,b)=>b>0?Math.round(a/b*100):0;
const tooltip={border:'1px solid #dce5eb',borderRadius:10,boxShadow:'0 8px 25px #17324218',fontSize:12};
const axis={fontSize:11,fill:'#64748b'};
const stages={
  orders:['CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'],
  procurement:['PENDING_APPROVAL','APPROVED','SENT','ACCEPTED','IN_TRANSIT','RECEIVED','REJECTED'],
  transfers:['REQUESTED','APPROVED','IN_TRANSIT','RECEIVED','CANCELLED']
};
function Stat({icon:Icon,label,value,foot,tone='green'}){
  return <motion.div className={'sm-stat sm-tone-'+tone} whileHover={{y:-2}} transition={{duration:.15}}>
    <span className="sm-stat-icon"><Icon size={18}/></span><div><small>{label}</small><strong>{value}</strong>{foot&&<span>{foot}</span>}</div>
  </motion.div>;
}
function PanelHead({eyebrow,title:heading,children}){return <div className="sm-panel-head"><div><span className="sm-kicker">{eyebrow}</span><h3>{heading}</h3></div>{children}</div>;}
function Projection({x,y,z=0}){return [240+(x-y)*22,52+(x+y)*11-z*20];}
const point=(x,y,z)=>Projection({x,y,z}).join(',');
function Prism({x,y,z=0,w=1,d=1,h=1,colors=['#628a81','#426b60','#9db9a6']}){
  const a=point(x,y,z),b=point(x+w,y,z),c=point(x+w,y+d,z),e=point(x,y+d,z);
  const A=point(x,y,z+h),B=point(x+w,y,z+h),C=point(x+w,y+d,z+h),E=point(x,y+d,z+h);
  return <g stroke="#25483f" strokeWidth=".7" strokeLinejoin="round">
    <polygon points={e+' '+c+' '+C+' '+E} fill={colors[0]}/>
    <polygon points={b+' '+c+' '+C+' '+B} fill={colors[1]}/>
    <polygon points={A+' '+B+' '+C+' '+E} fill={colors[2]}/>
  </g>;
}
function Rack({x,y,active}){
  const steel=active?['#267c6b','#195b50','#5ab49c']:['#50766c','#365c54','#86a79a'];
  const box=['#bd8954','#916239','#e3b87d'];
  return <g>
    <Prism x={x} y={y} w={1.65} d={.65} h={.1} colors={steel}/>
    {[0,1,2].map(z=><g key={z}>
      <Prism x={x+.09} y={y+.08} z={.15+z*.78} w={.68} d={.49} h={.49} colors={box}/>
      <Prism x={x+.85} y={y+.08} z={.15+z*.78} w={.65} d={.49} h={.49} colors={box}/>
      <Prism x={x} y={y} z={.68+z*.78} w={1.65} d={.65} h={.07} colors={steel}/>
    </g>)}
    {[0,1.6].map(dx=><Prism key={dx} x={x+dx} y={y+.58} w={.06} d={.07} h={2.6} colors={steel}/>)}
  </g>;
}
export function WarehouseSchematic({warehouses=[],large=false,onSelect}){
  const [selected,setSelected]=useState(''),[zone,setZone]=useState(0);
  const w=warehouses.find(x=>String(x.id)===selected)||warehouses[0];
  const used=w?pct(w.used,w.capacity):0;
  return <section className={'sm-panel sm-warehouse '+(large?'large':'')}>
    <PanelHead eyebrow="Location network" title="Warehouse view"><span className="sm-chip"><Warehouse size={13}/> Schematic</span></PanelHead>
    <div className="sm-iso-stage">
      <svg viewBox="45 0 435 265" role="img" aria-label="Illustrative isometric warehouse storage schematic">
        <polygon points={[point(0,0),point(9,0),point(9,7),point(0,7)].join(' ')} fill="#dae8e5" stroke="#a9c3bd"/>
        <polygon points={[point(0,7),point(9,7),point(9,7,-.22),point(0,7,-.22)].join(' ')} fill="#a6c0b9"/>
        <polygon points={[point(9,0),point(9,7),point(9,7,-.22),point(9,0,-.22)].join(' ')} fill="#8eaca4"/>
        {Array.from({length:8},(_,i)=><polyline key={i} points={[point(0,i),point(9,i)].join(' ')} stroke="#b9cfca" strokeWidth=".8"/>)}
        {[0,1,2].map((z)=><polygon key={z} points={[point(.55,.5+z*2),point(8.2,.5+z*2),point(8.2,1.65+z*2),point(.55,1.65+z*2)].join(' ')} fill={zone===z?'#b3dbba':'#c8d9d4'} stroke={zone===z?'#468a71':'#b5cbc4'}/>)}
        {[0,1,2].flatMap(z=>[0,1,2,3].map(i=>({z,i}))).sort((a,b)=>(a.z*2+a.i*1.8)-(b.z*2+b.i*1.8)).map(({z,i})=><Rack key={z+'-'+i} x={.7+i*1.85} y={.65+z*2} active={zone===z}/>)}
        {[0,1,2].map(i=><Prism key={i} x={7.2} y={4.6+i*.7} w={.65} d={.55} h={.55} colors={['#bd8954','#916239','#e3b87d']}/>)}
      </svg>
    </div>
    <div className="sm-warehouse-controls">
      {w?<><label>Warehouse<select value={String(w.id)} onChange={e=>{setSelected(e.target.value);onSelect?.(warehouses.find(x=>String(x.id)===e.target.value));}}>{warehouses.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
        <div className="sm-util"><strong>{used}%</strong><span>capacity used · {num(w.used)} / {num(w.capacity)}</span></div>
        <div className="sm-progress"><i style={{width:Math.min(100,used)+'%'}}/></div></>:<p className="sm-empty">No warehouses in this workspace.</p>}
      <div className="sm-zone"><span>Illustrative zones</span>{['A','B','C'].map((z,i)=><button key={z} className={i===zone?'active':''} aria-pressed={i===zone} onClick={()=>setZone(i)}>{z}</button>)}</div>
    </div>
  </section>;
}
export function RevenueChart({data=[]}){
  return <div className="sm-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{top:12,right:12,left:0,bottom:0}}>
    <defs><linearGradient id="smRevenue" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#269b7c" stopOpacity=".28"/><stop offset="100%" stopColor="#269b7c" stopOpacity=".02"/></linearGradient></defs>
    <CartesianGrid vertical={false} stroke="#e3eaf0" strokeDasharray="3 4"/><XAxis dataKey="day" tickFormatter={v=>String(v).slice(5,10)} tick={axis} axisLine={false} tickLine={false}/><YAxis width={62} tickFormatter={money} tick={axis} axisLine={false} tickLine={false}/>
    <Tooltip contentStyle={tooltip} formatter={v=>money(v)}/><Area type="monotone" dataKey="revenue" stroke="#18866c" strokeWidth={2.5} fill="url(#smRevenue)" name="Revenue"/>
  </AreaChart></ResponsiveContainer></div>;
}
function TrendLine({values=[],color='#18866c'}){
  if(values.length<2)return null;
  const max=Math.max(...values),min=Math.min(...values),range=max-min||1;
  const points=values.map((v,i)=>[3+i*88/(values.length-1),27-(v-min)*23/range].join(',')).join(' ');
  return <svg className="sm-trend-line" viewBox="0 0 94 32" aria-hidden="true"><polyline points={points} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function CommandNetwork({warehouses}){
  const [selected,setSelected]=useState(null);
  const locations=warehouses.slice(0,5);
  const current=locations.find(w=>w.id===selected)||locations[0];
  const positions=[[235,112],[105,165],[355,161],[168,55],[377,58]];
  const contours=[...Array.from({length:13},(_,i)=>[118,142,12+i*10,7+i*5.8,i]),
    ...Array.from({length:9},(_,i)=>[365,34,14+i*11,7+i*5.1,i+4])].map(([cx,cy,rx,ry,i])=>{
    return Array.from({length:81},(_,j)=>{
      const a=j*Math.PI/40,wave=1+.16*Math.sin(a*3+i*.09)+.08*Math.cos(a*5+i*.12);
      return `${j?'L':'M'} ${cx+Math.cos(a)*rx*wave} ${cy+Math.sin(a)*ry*wave}`;
    }).join(' ')+' Z';
  });
  return <div className="sm-command-network">
    <div className="sm-map-heading"><span><i/> Location network</span><small>Schematic</small></div>
    <svg viewBox="0 0 480 215" role="group" aria-label="Warehouse locations, shown schematically">
      <defs><pattern id="command-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#6d9989" strokeWidth=".6" opacity=".35"/></pattern></defs>
      <rect width="480" height="215" fill="url(#command-grid)"/>
      <g fill="none" stroke="#79aa94" strokeWidth=".85" opacity=".32">{contours.map((d,i)=><path key={i} d={d}/>)}</g>
      <path d="M 12 18 h 16 M 20 10 v 16 M 452 190 h 16 M 460 182 v 16" stroke="#a0c6a6" opacity=".65"/>
      {locations.map((w,i)=>{
        const [x,y]=positions[i],active=current?.id===w.id;
        return <g key={w.id} role="button" tabIndex={0} aria-label={`Select ${w.name}`} aria-pressed={active}
          onClick={()=>setSelected(w.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(w.id);}}} className="sm-map-node">
          <circle cx={x} cy={y} r="16" fill="#b6ee72" opacity={active ? .18 : .08}/>
          <circle cx={x} cy={y} r="10" fill="#173d35" stroke={active?'#c8f169':'#8bbda5'} strokeWidth="1.5"/>
          <path d={`M ${x-5} ${y+3} v -6 l 5 -3 5 3 v 6 h -10 m 3 0 v -4 h 4 v 4`} fill="none" stroke={active?'#d5f582':'#b5d8c0'} strokeWidth="1.2"/>
        </g>;
      })}
      {!locations.length&&<g transform="translate(242 116)" fill="none" stroke="#b6e589"><circle r="13" opacity=".7"/><path d="M-5 0 H5 M0 -5 V5"/></g>}
    </svg>
    <div className="sm-map-footer">
      {current?<><div><strong>{current.name}</strong><small>{num(current.used)} / {num(current.capacity)} units</small></div><b>{pct(current.used,current.capacity)}%</b></>:
        <><div><strong>No locations yet</strong><small>Add a warehouse to map your network</small></div><Link to="/app/warehouses" aria-label="Open warehouses"><ArrowRight size={17}/></Link></>}
    </div>
  </div>;
}
export function DashboardVisual({data,refresh}){
  const sales=data.sales||[],warehouses=data.warehouses||[],attention=data.attention||[],activity=data.activity||[];
  const orderStages=data.orderStages||[];
  return <div className="sm-desk">
    <div className="sm-title-row sm-executive-title"><div><span className="sm-kicker">Executive workspace</span><h1>Command center</h1></div><button className="sm-button" onClick={refresh}><Activity size={16}/> Refresh data</button></div>
    <section className="sm-command-hero sm-command-feature">
      <div className="sm-hero-copy"><span className="sm-hero-tag"><span/> Supply chain intelligence</span><h2>Supply chain command</h2><p>Your operational network, inventory signals and fulfillment activity in one view.</p>
        <div className="sm-hero-actions"><Link to="/app/forecast" className="sm-hero-link">Explore demand outlook <ArrowRight size={16}/></Link>
        <Link to="/app/warehouses" className="sm-hero-secondary"><Warehouse size={16}/> {num(warehouses.length)} locations</Link></div>
      </div>
      <CommandNetwork warehouses={warehouses}/>
    </section>
    <div className="sm-section-heading"><div><span className="sm-kicker">Workspace metrics</span><h3>Operational overview</h3></div><span>Current workspace</span></div>
    <div className="sm-stats">
      <Stat icon={Boxes} label="Inventory value" value={money(data.inventoryValue)} foot={warehouses.length+' warehouse locations'}/>
      <div className="sm-metric-with-trend"><Stat icon={BarChart3} label="Revenue" value={money(data.revenue)} foot="Shipped and delivered" tone="blue"/><TrendLine values={sales.map(s=>Number(s.revenue)||0)} color="#3975e8"/></div>
      <Stat icon={Activity} label="Gross profit" value={money(data.profit)} foot="Shipped and delivered" tone="teal"/>
      <Stat icon={Truck} label="Active orders" value={num(data.activeOrders)} foot="In fulfillment" tone="amber"/>
    </div>
    <section className="sm-fulfillment-strip">
      <div><span className="sm-kicker">Fulfillment pulse</span><h3>Order lifecycle</h3><small>All recorded orders</small></div>
      <div className="sm-lifecycle-steps">{['CONFIRMED','PROCESSING','SHIPPED','DELIVERED'].map((s,i)=><div key={s}><span>{String(i+1).padStart(2,'0')}</span><strong>{title(s)}</strong><b>{num(orderStages.find(r=>r.status===s)?.count)}</b></div>)}</div>
      <Link className="sm-inline" to="/app/orders">View orders <ArrowRight size={14}/></Link>
    </section>
    <div className="sm-dashboard-grid">
      <section className="sm-panel"><PanelHead eyebrow="Performance" title="Revenue trend"><span className="sm-chip">Last 30 days</span></PanelHead>
        {sales.length?<RevenueChart data={sales}/>:<div className="sm-chart-empty"><BarChart3 size={25}/><strong>No sales history yet</strong><span>Shipped and delivered orders will appear here.</span><Link className="sm-inline" to="/app/orders">View orders <ArrowRight size={14}/></Link></div>}
      </section>
      <WarehouseSchematic warehouses={warehouses}/>
    </div>
    <div className="sm-bottom-grid">
      <section className="sm-panel"><PanelHead eyebrow="Inventory signals" title="Stock attention"><Link to="/app/products" className="sm-inline">View inventory <ArrowRight size={14}/></Link></PanelHead>
        {attention.length?attention.map(p=><div className="sm-list-row" key={p.id}><span className="sm-row-icon"><Package size={16}/></span><div><strong>{p.name}</strong><small>{p.sku}</small></div><span className="sm-badge amber">{p.available} available</span></div>):<p className="sm-empty">No low-stock products.</p>}
      </section>
      <section className="sm-panel sm-dark"><PanelHead eyebrow="Intelligence" title="Next actions"/><p>{num(data.lowStock)} products are at or below their reorder threshold.</p><Link to="/app/procurement" className="sm-dark-link">Review {num(data.pending)} pending purchases <ArrowRight size={15}/></Link></section>
      <section className="sm-panel"><PanelHead eyebrow="Workspace history" title="Recent activity"/>
        {activity.length?activity.slice(0,5).map((a,i)=><div className="sm-activity" key={i}><i/><div><strong>{a.action}</strong><small>{String(a.created_at).replace('T',' ').slice(0,16)}</small></div></div>):<p className="sm-empty">No recent activity.</p>}
      </section>
    </div>
  </div>;
}

export function DeskVisual({module,rows=[],user,run,open}){
  const [movements,setMovements]=useState(null),[movementError,setMovementError]=useState(''),[movementVersion,setMovementVersion]=useState(0);
  const [selectedWarehouse,setSelectedWarehouse]=useState('');
  useEffect(()=>{
    let live=true;
    if(['products','warehouses'].includes(module)){
      setMovementError('');
      api.get('/records/movements',{timeout:90000}).then(r=>live&&setMovements(r.data)).catch(e=>live&&setMovementError(errorText(e)));
    }
    return()=>{live=false;};
  },[module,rows,movementVersion]);
  const total=sum(rows,'quantity'),count=rows.length;
  if(module==='warehouses')return <><div className="sm-warehouse-layout"><WarehouseSchematic warehouses={rows} large onSelect={w=>setSelectedWarehouse(w?.name||'')}/>
    <section className="sm-panel"><PanelHead eyebrow="Network comparison" title="Capacity by location"/>
      <div className="sm-network-total"><small>Network capacity used</small><strong>{pct(sum(rows,'used'),sum(rows,'capacity'))}%</strong><span>{num(sum(rows,'used'))} of {num(sum(rows,'capacity'))} units</span></div>
      {rows.length?rows.map(w=><div className="sm-cap-row" key={w.id}><div><strong>{w.name}</strong><small>{w.location}</small></div><b>{pct(w.used,w.capacity)}%</b><div className="sm-progress"><i style={{width:Math.min(100,pct(w.used,w.capacity))+'%'}}/></div></div>):<p className="sm-empty">Add a warehouse to compare capacity.</p>}
    </section></div>
    <section className="sm-panel"><PanelHead eyebrow="Warehouse activity" title="Recent stock movement"/>
      {movementError?<p className="sm-error">{movementError} <button onClick={()=>setMovementVersion(v=>v+1)}>Retry</button></p>:movements===null?<div className="sm-skeleton"/>:<div className="sm-mini-stats">
        <Stat icon={ArrowDownLeft} label="Incoming units" value={num(movements.filter(m=>m.warehouse===(selectedWarehouse||rows[0]?.name)).reduce((n,m)=>n+Math.max(0,+m.delta_qty||0),0))} foot="Recent ledger entries"/>
        <Stat icon={ArrowUpRight} label="Outgoing units" value={num(movements.filter(m=>m.warehouse===(selectedWarehouse||rows[0]?.name)).reduce((n,m)=>n+Math.max(0,-m.delta_qty||0),0))} foot="Recent ledger entries" tone="amber"/>
      </div>}
    </section></>;
  if(module==='transfers')return <TransferNetwork rows={rows} open={open}/>;
  if(module==='users')return <section className="sm-panel"><PanelHead eyebrow="Access directory" title="Workspace team"><span className="sm-chip">{count} members</span></PanelHead>
    <div className="sm-rec-grid">{rows.map(r=><button className="sm-rec-card" key={r.id} onClick={()=>open(r)}><span className="sm-customer-avatar">{r.name?.[0]}</span><span className="sm-badge">{title(r.role)}</span><strong>{r.name}</strong><small>{r.email}</small><span className="sm-inline">View profile <ArrowRight size={14}/></span></button>)}</div>
  </section>;
  if(module==='audit')return <section className="sm-panel"><PanelHead eyebrow="Decision history" title="Activity timeline"/>
    {rows.length?rows.slice(0,12).map((r,i)=><button className="sm-audit-event" key={r.id??i} onClick={()=>open(r)}><span className="sm-row-icon"><Activity size={16}/></span><span><strong>{r.action}</strong><small>{r.actor||'Workspace'} · {String(r.created_at).replace('T',' ').slice(0,16)}</small></span><ChevronRight size={15}/></button>):<p className="sm-empty">No activity recorded yet.</p>}
  </section>;
  if(['orders','procurement','transfers'].includes(module)){
    const order=module==='orders',transfer=module==='transfers';
    const Icon=order?Truck:transfer?Route:ClipboardCheck;
    return <div className="sm-flow-panel">
      <section className={'sm-panel '+(order?'sm-photo-panel':'')}><PanelHead eyebrow={order?'Fulfillment pipeline':transfer?'Stock movement':'Purchase lifecycle'} title={order?'Order fulfillment':transfer?'Transfer network':'Procurement pipeline'}><span className="sm-chip">{num(count)} records</span></PanelHead>
        <div className="sm-stage-track">{stages[module].map((s,i)=><div className="sm-stage-item" key={s}><span>{i+1}</span><strong>{title(s)}</strong><b>{rows.filter(r=>r.status===s).length}</b></div>)}</div>
        {order&&<div className="sm-purchase-breakdown"><h4>Order value by status</h4>
          {stages.orders.map(s=>({status:s,value:sum(rows.filter(r=>r.status===s),'total')})).filter(s=>s.value>0).map(s=><div className="sm-cap-row" key={s.status}><strong>{title(s.status)}</strong><b>{money(s.value)}</b><div className="sm-progress"><i style={{width:pct(s.value,sum(rows,'total'))+'%'}}/></div></div>)}
        </div>}
        {transfer&&rows.slice(0,3).map(r=><div className="sm-transfer-route" key={r.id}><span><Warehouse size={15}/>{r.origin}</span><ArrowRight size={17}/><span><Warehouse size={15}/>{r.destination}</span><small>{r.quantity} units</small></div>)}
        {!order&&!transfer&&<div className="sm-purchase-breakdown"><h4>Spend by supplier</h4>
          {Object.entries(rows.reduce((a,r)=>{a[r.supplier]=(a[r.supplier]||0)+(+r.quantity||0)*(+r.unit_cost||0);return a;},{})).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,value])=><div className="sm-cap-row" key={name}><strong>{name}</strong><b>{money(value)}</b><div className="sm-progress"><i style={{width:pct(value,rows.reduce((n,r)=>n+(+r.quantity||0)*(+r.unit_cost||0),0))+'%'}}/></div></div>)}
          {rows.filter(r=>r.status==='PENDING_APPROVAL').slice(0,3).map(r=><button className="sm-audit-event" key={r.id} onClick={()=>open(r)}><span className="sm-row-icon"><ClipboardCheck size={16}/></span><span><strong>{r.product}</strong><small>Pending approval · {num(r.quantity)} units</small></span><ChevronRight size={15}/></button>)}
        </div>}
      </section>
      <section className="sm-panel sm-dark"><PanelHead eyebrow="Operational summary" title={order?'Order value':transfer?'Units in transfers':'Purchase value'}><Icon size={20}/></PanelHead>
        <div className="sm-big-number">{order?money(sum(rows,'total')):transfer?num(total):money(rows.reduce((n,r)=>n+(+r.quantity||0)*(+r.unit_cost||0),0))}</div>
        <p>{order?'Total value in the current order register':transfer?'Total units in the current transfer register':'Value of purchases in the current register'}</p>
      </section>
    </div>;
  }
  if(module==='suppliers')return <><section className="sm-supplier-showcase"><PanelHead eyebrow="Supply partner directory" title="Supplier profiles"><span className="sm-chip">{count} suppliers</span></PanelHead>
    <div className="sm-supplier-profiles">{rows.slice().sort((a,b)=>Number(b.reliability)-Number(a.reliability)).slice(0,6).map((r,i)=><button className="sm-supplier-profile" key={r.id} onClick={()=>open(r)}>
      <span className="sm-supplier-profile-top"><span className="sm-supplier-mark"><Factory size={20}/></span><small>Rank {i+1}</small></span>
      <strong>{r.name}</strong><span className="sm-supplier-profile-meta"><span><b>{num(r.lead_days)}</b> lead days</span><span><b>{num(r.fulfillment)}%</b> fulfillment</span></span>
      <span className="sm-supplier-reliability"><span>Reliability</span><b>{num(r.reliability)}%</b><i><em style={{width:Math.min(100,Number(r.reliability)||0)+'%'}}/></i></span>
      <span className="sm-inline">View supplier <ArrowRight size={14}/></span>
    </button>)}</div>{!count&&<p className="sm-empty">No suppliers yet.</p>}
  </section><section className="sm-panel"><PanelHead eyebrow="Supplier performance" title="Reliability comparison"><span className="sm-chip">{count} suppliers</span></PanelHead>
    {rows.length?<div className="sm-supplier-bars">{rows.slice().sort((a,b)=>b.reliability-a.reliability).slice(0,8).map(r=><button key={r.id} onClick={()=>open(r)}><strong>{r.name}</strong><div className="sm-progress"><i style={{width:Math.min(100,Number(r.reliability))+'%'}}/></div><b>{r.reliability}%</b><ChevronRight size={15}/></button>)}</div>:<p className="sm-empty">No suppliers yet.</p>}</section></>;
  if(module==='products')return <><div className="sm-inventory-summary">
    <Stat icon={Package} label="Products" value={num(count)} foot="Catalog records"/>
    <Stat icon={Boxes} label="Available units" value={num(sum(rows,'available'))} tone="teal"/>
    <Stat icon={Activity} label="Low stock" value={num(rows.filter(r=>!r.archived&&Number(r.available)<=Number(r.threshold_qty)).length)} tone="amber"/>
    <Stat icon={Layers3} label="Available stock value" value={money(rows.reduce((n,r)=>n+(+r.available||0)*(+r.cost||0),0))} tone="blue"/>
  </div><div className="sm-flow-panel"><section className="sm-panel"><PanelHead eyebrow="Catalog mix" title="Category distribution"/>
    {rows.length?Object.entries(rows.reduce((a,r)=>{a[r.category]=(a[r.category]||0)+1;return a;},{})).sort((a,b)=>b[1]-a[1]).map(([name,n])=><div className="sm-cap-row" key={name}><strong>{name}</strong><b>{n}</b><div className="sm-progress"><i style={{width:pct(n,rows.length)+'%'}}/></div></div>):<p className="sm-empty">No categories yet.</p>}
  </section><section className="sm-panel"><PanelHead eyebrow="Recent ledger" title="Stock movement"/>
    {movementError?<p className="sm-error">{movementError} <button onClick={()=>setMovementVersion(v=>v+1)}>Retry</button></p>:movements===null?<div className="sm-skeleton"/>:movements.length?<div className="sm-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={movements.slice(0,12).reverse()}><CartesianGrid vertical={false} stroke="#e3eaf0"/><XAxis dataKey="product" hide/><YAxis tick={axis}/><Tooltip contentStyle={tooltip}/><Bar dataKey="delta_qty" name="Unit change" fill="#269b7c" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div>:<p className="sm-empty">No stock movements yet.</p>}
  </section></div></>;
  if(module==='movements')return <section className="sm-panel"><PanelHead eyebrow="Stock ledger" title="Movement balance"/>
    <div className="sm-mini-stats"><Stat icon={ArrowDownLeft} label="Incoming units" value={num(rows.reduce((n,r)=>n+Math.max(0,+r.delta_qty||0),0))}/><Stat icon={ArrowUpRight} label="Outgoing units" value={num(rows.reduce((n,r)=>n+Math.max(0,-r.delta_qty||0),0))} tone="amber"/></div>
    {rows.length>0&&<div className="sm-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={rows.slice(0,30).reverse()}><CartesianGrid vertical={false} stroke="#e3eaf0"/><XAxis dataKey="product" tick={axis}/><YAxis tick={axis}/><Tooltip contentStyle={tooltip}/><Bar dataKey="delta_qty" name="Unit change" fill="#269b7c" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>}
  </section>;
  if(module==='recommendations')return <div className="sm-rec-grid">{rows.slice(0,6).map(r=><button className="sm-rec-card" key={r.id} onClick={()=>open(r)}><span className="sm-row-icon"><Zap size={18}/></span><span className="sm-badge">{title(r.status)}</span><strong>{r.product}</strong><small>Recommended quantity · {num(r.quantity)} units</small><span className="sm-inline">Review recommendation <ArrowRight size={14}/></span></button>)}</div>;
  if(module==='automation')return <section className="sm-panel"><PanelHead eyebrow="Workflow configuration" title="Stock scan workflow"/>
    <div className="sm-workflow">{[[Clock,'Schedule'],[Boxes,'Read inventory'],[BarChart3,'Estimate demand'],[ShieldCheck,'Human approval']].map(([Icon,t],i)=><React.Fragment key={t}>{i>0&&<ArrowRight size={17}/>}<div><Icon size={19}/><strong>{t}</strong></div></React.Fragment>)}</div>
    <p className="sm-empty">Scheduled and manual scans create recommendations for review. Execution history appears below.</p></section>;
  if(module==='customers')return <>
    <div className="sm-mini-stats"><Stat icon={ShieldCheck} label="Customer profiles" value={num(count)} foot="Workspace directory"/><Stat icon={ClipboardCheck} label="Shipped and delivered value" value={money(sum(rows,'purchase_value'))} tone="blue"/></div>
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
    {visible.length?<><div className="sm-route-map"><svg viewBox="0 0 550 260" role="img" aria-label="Diagram of locations linked by recorded transfers">
      {routes.map(r=>{const a=position(r.origin),b=position(r.destination);return <path key={r.id} d={`M ${a.x} ${a.y} Q 275 ${Math.min(a.y,b.y)-18} ${b.x} ${b.y}`} fill="none" stroke="#279476" strokeWidth="2" strokeDasharray={r.status==='IN_TRANSIT'?'5 4':undefined}/>;})}
      {visible.map(n=>{const p=position(n);return <g key={n}><rect x={p.x-95} y={p.y-16} width="190" height="32" rx="9" fill="#fff" stroke="#9bbcb1"/><text x={p.x} y={p.y+4} textAnchor="middle" fontSize="11" fill="#24483b">{n.length>26?n.slice(0,24)+'…':n}</text></g>;})}
    </svg></div><p className="sm-empty">Locations and links from the transfer register.</p></>:<p className="sm-empty">No transfer routes recorded yet.</p>}
    </section><section className="sm-panel"><PanelHead eyebrow="Transfer register" title="Recent routes"/>
      {rows.slice(0,8).map(r=><button className="sm-audit-event" key={r.id} onClick={()=>open(r)}><span className="sm-row-icon"><Route size={16}/></span><span><strong>{r.origin} → {r.destination}</strong><small>{num(r.quantity)} units · {title(r.status)}</small></span><ChevronRight size={15}/></button>)}
    </section></div>;
}

export function RecordDrawer({record,module,close,actions=[]}){
  const [related,setRelated]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    let live=true;setRelated(null);setError('');
    if(record&&['orders','customers'].includes(module)){
      const path=module==='orders'?'/orders/'+record.id+'/items':'/customers/'+record.id+'/orders';
      api.get(path,{timeout:90000}).then(r=>live&&setRelated(r.data)).catch(e=>live&&setError(errorText(e)));
    }
    return()=>{live=false;};
  },[record,module]);
  return <AnimatePresence>{record&&<motion.div className="sm-drawer-back" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={close}>
    <motion.aside role="dialog" aria-modal="true" aria-label="Record details" className="sm-drawer" initial={{x:30}} animate={{x:0}} onMouseDown={e=>e.stopPropagation()}>
      <div className="sm-panel-head"><div><span className="sm-kicker">Record details</span><h3>{record.name||record.product||record.customer||title(module)}</h3></div><button className="sm-button" onClick={close} aria-label="Close details"><X size={18}/></button></div>
      <div className="sm-detail-list">{Object.entries(record).filter(([k])=>k!=='id').map(([k,v])=><div key={k}><span>{title(k)}</span><strong>{String(v??'—')}</strong></div>)}</div>
      {module==='orders'&&<div className="sm-detail-section"><span className="sm-kicker">Fulfillment</span><div className="sm-detail-timeline">{['CONFIRMED','PROCESSING','SHIPPED','DELIVERED'].map(s=><span className={record.status===s?'current':''} key={s}>{title(s)}</span>)}</div></div>}
      {['orders','customers'].includes(module)&&<div className="sm-detail-section"><span className="sm-kicker">{module==='orders'?'Order items':'Recent orders'}</span>
        {error?<p className="sm-error">{error}</p>:!related?<div className="sm-skeleton"/>:!related.length?<p className="sm-empty">No related records.</p>:related.map((r,i)=><div className="sm-related-row" key={r.id||r.sku||i}><Package size={16}/><div><strong>{r.name||'Order #'+r.id}</strong><small>{module==='orders'?r.quantity+' units · '+money(r.unit_price):title(r.status)+' · '+money(r.total)}</small></div></div>)}
      </div>}
      {actions.length>0&&<div className="sm-drawer-actions">{actions.map(a=><button className="sm-button" key={a.label} onClick={a.run}>{a.label}</button>)}</div>}
    </motion.aside></motion.div>}</AnimatePresence>;
}

export function InventoryCatalog({rows,Photo,open}){
  return rows.length?<div className="sm-catalog">{rows.map(p=><motion.button key={p.id} className="sm-product-card" whileHover={{y:-3}} onClick={()=>open(p)}>
    <div className="sm-product-image"><Photo name={p.name}/></div>
    <div className="sm-product-copy"><span className="sm-kicker">{p.category}</span><strong>{p.name}</strong><small>{p.sku}</small>
      <div><span className={'sm-badge '+(Number(p.available)<=Number(p.threshold_qty)?'amber':'')}>{p.archived?'Archived':num(p.available)+' available'}</span><b>{money(p.price)}</b></div>
    </div>
  </motion.button>)}</div>:<p className="sm-empty">No products match these filters.</p>;
}
