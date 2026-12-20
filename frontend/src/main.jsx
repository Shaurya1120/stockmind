import React,{useEffect,useState,useRef} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import JsBarcode from 'jsbarcode';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,Navigate,useNavigate,useParams} from 'react-router-dom';
import {motion,AnimatePresence,useReducedMotion} from 'framer-motion';
import {Activity,ArrowDownRight,ArrowRight,BarChart3,Bell,Boxes,Check,ChevronDown,ChevronRight,ClipboardList,Command,Factory,Layers3,LayoutDashboard,LogOut,Menu,Package,PackageCheck,Plus,RefreshCw,Search,ShieldCheck,Sparkles,Truck,Warehouse,Waypoints,X, Zap} from 'lucide-react';
import {ResponsiveContainer,AreaChart,Area,CartesianGrid,XAxis,YAxis,Tooltip} from 'recharts';
import {api,setToken,getToken,errorText,backendConfigured} from './api';
import {WorkspaceFrame} from './WorkspaceFrame';
import {DashboardVisual,DeskVisual,RecordDrawer,InventoryCatalog} from './DeskVisuals';
import {DemandDesk,CopilotDesk} from './IntelligenceDesks';
import {WorkspaceEmpty} from './WorkspaceEmpty';
import './style.css';
import './desks.css';
import './editorial.css';
import './signature.css';
import './palette.css';

const modules=[
  ['overview','Command center',LayoutDashboard],['products','Inventory',Boxes],['warehouses','Warehouses',Warehouse],
  ['orders','Orders',ClipboardList],['suppliers','Suppliers',Factory],['procurement','Procurement',PackageCheck],
  ['transfers','Transfers',Truck],['customers','Customers',ClipboardList],['forecast','Demand outlook',BarChart3],['copilot','AI Copilot',Sparkles],['recommendations','AI recommendations',Zap],['automation','Automation',Command],['movements','Stock ledger',Activity],['users','Team',ShieldCheck],['audit','Audit trail',ShieldCheck]
];
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0,notation:Number(n)>=100000?'compact':'standard'}).format(Number(n)||0);
function Brand(){return <span className="brand"><span className="brandmark"><Layers3 size={23} strokeWidth={2.2}/></span>StockMind <b>AI</b></span>}
function IsoWarehouse({variant=0}){
  const colors=['#32654c','#45627b','#b96d3d'];
  return <svg viewBox="0 0 240 170" className="iso" aria-hidden="true">
    <path d="M14 111 114 61 226 113 123 165Z" fill="#d5d7c8"/><path d="M14 111 123 165 123 169 14 116Z" fill="#a9b1a3"/>
    <path d="M43 63 130 20 197 52 109 97Z" fill={colors[variant%3]}/>
    <path d="M43 63 109 97 109 136 43 103Z" fill="#869b88"/>
    <path d="M109 97 197 52 197 94 109 136Z" fill="#b4c3ae"/>
    <path d="M42 63 128 17 200 50 110 98Z" fill={colors[variant%3]} stroke="#234535" strokeWidth="2"/>
    {[0,1,2,3].map(i=><path key={i} d={`M${55+i*16} ${65+i*8} l86 -44`} stroke="#ffffff" opacity=".19" strokeWidth="2"/>)}
    {[0,1,2].map(i=><g key={i}><path d={`M${119+i*25} ${101-i*12} l18 -9 v28 l-18 9Z`} fill="#385444"/><path d={`M${122+i*25} ${104-i*12} l12 -6`} stroke="#a3b3a0"/></g>)}
    {[0,1].map(i=><g key={i} transform={`translate(${28+i*20} ${105+i*9})`}><path d="M0 0 10 -5 21 0 11 6Z" fill="#e1b278"/><path d="M0 0 11 6 11 17 0 11Z" fill="#b47c48"/><path d="M11 6 21 0 21 11 11 17Z" fill="#93633c"/></g>)}
  </svg>;
}
function Landing({open}){
  return <div className="landing">
    <header className="topbar"><Link to="/" className="plain"><Brand/></Link><nav><a href="#platform">Platform</a><a href="#network">Network</a><a href="#intelligence">Intelligence</a></nav><button className="outline" onClick={open}>Sign in <ArrowRight size={16}/></button></header>
    <section className="hero">
      <div className="hero-image"/>
      <motion.div className="hero-copy" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:.6}}>
        <div className="eyebrow light"><span className="pulse"/> SUPPLY CHAIN INTELLIGENCE</div>
        <h1>Clarity across<br/>the entire chain<span>.</span></h1>
        <p>One intelligent workspace for inventory, procurement and the decisions that keep your business moving.</p>
        <div className="hero-actions"><button className="lime" onClick={open}>Explore workspace <ArrowRight size={18}/></button><a className="hero-link" href="#platform">Discover platform <ArrowDownRight size={17}/></a></div>
      </motion.div>
      <motion.div className="hero-preview" initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:.3,duration:.5}}>
        <div className="preview-head"><span><Waypoints size={16}/> Workspace preview</span><span className="preview-dot"/></div>
        <div className="preview-network"><IsoWarehouse variant={0}/><IsoWarehouse variant={1}/><IsoWarehouse variant={2}/></div>
        <div className="preview-foot">Warehouse network <span>StockMind AI</span></div>
      </motion.div>
      <div className="hero-caption"><span className="pulse"/> STOCKMIND / LOGISTICS SERIES 01</div>
    </section>
    <section id="platform" className="intro section-wrap">
      <div><div className="eyebrow"><span className="rule"/> THE PLATFORM</div><h2>Operational depth.<br/><em>Decision clarity.</em></h2></div>
      <div className="intro-right"><p>Bring the moving parts of your supply chain together in a single, connected workspace.</p><div className="feature-list">
        {[[Boxes,'Inventory control','Track stock across locations'],[Waypoints,'Connected operations','Follow orders and procurement'],[Sparkles,'Intelligent guidance','Review data-driven recommendations']].map(([Icon,title,sub])=><div className="feature" key={title}><span><Icon size={20}/></span><div><strong>{title}</strong><small>{sub}</small></div><ChevronRight size={17}/></div>)}
      </div></div>
    </section>
    <section id="network" className="network"><div className="section-wrap network-inner"><div><div className="eyebrow light"><span className="rule"/> NETWORK VIEW</div><h2>Every location,<br/>in perspective.</h2><p>Explore warehouse capacity and stock distribution from your operational workspace.</p><button className="lime" onClick={open}>Open workspace <ArrowRight size={17}/></button></div><div className="network-art"><div className="network-lines"/>{[0,1,2].map(i=><div className={'node node'+i} key={i}><IsoWarehouse variant={i}/></div>)}</div></div></section>
    <section id="intelligence" className="section-wrap bottom-intro"><Sparkles/><div><div className="eyebrow">INTELLIGENCE</div><h2>From signals to action.</h2></div><button className="dark" onClick={open}>Sign in <ArrowRight size={17}/></button></section>
    <footer><Brand/><span>Supply chain intelligence workspace</span></footer>
  </div>
}
function Modal({title,children,close}){return <div className="overlay" onMouseDown={close}><motion.div role="dialog" aria-modal="true" aria-label={title} className="modal" onMouseDown={e=>e.stopPropagation()} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><div className="modal-head"><h2>{title}</h2><button className="iconbtn" onClick={close} aria-label="Close"><X size={19}/></button></div>{children}</motion.div></div>}
function Login({close,success}){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setError('');try{const {data}=await api.post('/auth/login',{email,password});setToken(data.token);success(data);}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  const [register,setRegister]=useState(false);
  if(!backendConfigured)return <Modal title="Workspace connection" close={close}><p>The public workspace is awaiting its backend connection. Sign-in will be available when the API is configured.</p><button className="dark full" onClick={close}>Close</button></Modal>;
  async function registerWorkspace(e){e.preventDefault();let f=Object.fromEntries(new FormData(e.target));try{await api.post('/auth/register',f);setEmail(f.email);setPassword('');setRegister(false);setError('Workspace created. Sign in to continue.');}catch(e){setError(errorText(e));}}
  if(register)return <Modal title="Create workspace" close={close}><form onSubmit={registerWorkspace}>{['organization','name','email','password'].map(k=><label key={k}>{label(k)}<input name={k} type={k==='password'?'password':k==='email'?'email':'text'} minLength={k==='password'?12:undefined} required/></label>)}{error&&<p className="error">{error}</p>}<button className="dark full">Create workspace</button><button type="button" className="textbtn" onClick={()=>{setRegister(false);setError('');}}>Back to sign in</button></form></Modal>;
  return <Modal title="Sign in to StockMind" close={close}><p className="muted">Access your supply chain workspace.</p><form onSubmit={submit}><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="username"/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password"/></label>{error&&<p className="notice">{error}</p>}<button className="dark full" disabled={busy}>{busy?'Signing in…':'Sign in'} <ArrowRight size={17}/></button><button type="button" className="textbtn" onClick={()=>{setRegister(true);setError('');}}>Create a workspace</button></form></Modal>
}
function Chart({data=[]}){return <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{top:12,right:12,left:0,bottom:0}}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#76a882" stopOpacity={.45}/><stop offset="100%" stopColor="#76a882" stopOpacity={.03}/></linearGradient></defs><CartesianGrid stroke="#e3e5db" vertical={false}/><XAxis dataKey="day" tickFormatter={v=>String(v).slice(5)} tick={{fontSize:11,fill:'#68746b'}}/><YAxis tickFormatter={v=>money(v)} width={65} tick={{fontSize:11,fill:'#68746b'}}/><Tooltip formatter={v=>money(v)}/><Area type="monotone" dataKey="revenue" stroke="#286343" strokeWidth={2.5} fill="url(#fill)"/></AreaChart></ResponsiveContainer></div>}
function NetworkView({warehouses=[]}){
  const [selected,setSelected]=useState(0); const w=warehouses[selected];
  return <div className="network-view"><div className="panel-title"><div><div className="eyebrow">LOCATION NETWORK</div><h3>Warehouse capacity</h3></div><Waypoints size={20}/></div>
    <div className="warehouse-art"><IsoWarehouse variant={selected}/></div>
    {w?<><select aria-label="Select warehouse" value={selected} onChange={e=>setSelected(Number(e.target.value))}>{warehouses.map((x,i)=><option value={i} key={x.id}>{x.name}</option>)}</select><div className="capacity"><strong>{Math.round(Number(w.used)/w.capacity*100)}%</strong><span>Capacity used</span></div><div className="track"><i style={{width:Math.min(100,Number(w.used)/w.capacity*100)+'%'}}/></div></>:<p>No warehouses available.</p>}
  </div>
}
function Dashboard(){
  const [data,setData]=useState(null),[error,setError]=useState(''),[version,setVersion]=useState(0),[slow,setSlow]=useState(false);
  useEffect(()=>{
    let live=true;
    const controller=new AbortController();
    setError('');setSlow(false);
    const timer=setTimeout(()=>{if(live)setSlow(true);},10000);
    api.get('/dashboard',{timeout:90000,signal:controller.signal})
      .then(r=>{if(live)setData(r.data);})
      .catch(e=>{if(live)setError(e.code==='ECONNABORTED'?'The server took too long to respond. Please retry.':errorText(e));})
      .finally(()=>clearTimeout(timer));
    return()=>{live=false;clearTimeout(timer);controller.abort();};
  },[version]);
  if(error)return <div className="error">{error} <button onClick={()=>setVersion(v=>v+1)}>Retry</button></div>;
  if(!data)return <div role="status"><p>Loading command center…</p>{slow&&<><p>The server may be waking up. This can take about a minute.</p><button className="outline" onClick={()=>setVersion(v=>v+1)}>Retry</button></>}</div>;
  return <DashboardVisual data={data} refresh={()=>setVersion(v=>v+1)}/>;
}
const columns={
  products:['name','sku','category','available','price'],warehouses:['name','location','used','capacity'],
  orders:['id','customer','warehouse','status','total','created_at'],suppliers:['name','email','lead_days','reliability','fulfillment'],
  procurement:['id','product','supplier','quantity','unit_cost','status'],transfers:['id','product','origin','destination','quantity','status'],
  recommendations:['product','quantity','status','created_at'],movements:['product','warehouse','delta_qty','reason','created_at'],audit:['actor','action','created_at'],customers:['name','email'],users:['name','email','role'],automation:['trigger_type','recommendations_created','created_at']
};
const nextOrder={CONFIRMED:['PROCESSING','CANCELLED'],PROCESSING:['SHIPPED','CANCELLED'],SHIPPED:['DELIVERED']};
const nextPurchase={PENDING_APPROVAL:['APPROVED','REJECTED'],APPROVED:['SENT'],SENT:['ACCEPTED'],ACCEPTED:['IN_TRANSIT'],IN_TRANSIT:['RECEIVED']};
const nextTransfer={REQUESTED:['APPROVED','CANCELLED'],APPROVED:['IN_TRANSIT','CANCELLED'],IN_TRANSIT:['RECEIVED']};
function ProductPhoto({name=''}) {
  const types=['Wireless Headphones','USB-C Dock','Mechanical Keyboard','Portable SSD','Studio Monitor','Power Bank','Wireless Mouse','HD Webcam'];
  const i=types.findIndex(t=>name.startsWith(t));
  return i<0?<span className="mini-icon"><Package size={18}/></span>:<span className="product-photo" role="img" aria-label={name} style={{backgroundPosition:`${(i%4)*100/3}% ${Math.floor(i/4)*100}%`}}/>;
}
function parseCsv(text){
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field='';}else field+=c;}
  if(quoted)throw new Error('Unclosed CSV quotation');
  row.push(field);if(row.some(Boolean))rows.push(row);
  return rows;
}
function label(s){return s.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());}
const deskLabels={products:'Inventory catalog',warehouses:'Location network',orders:'Fulfillment desk',suppliers:'Supplier intelligence',procurement:'Purchasing desk',transfers:'Distribution network',customers:'Customer directory',recommendations:'Decision support',movements:'Inventory ledger',automation:'Workflow control',users:'Access management',audit:'Workspace history'};
function ModulePage({module,user}){
  const [rows,setRows]=useState(null),[error,setError]=useState(''),[search,setSearch]=useState(''),[version,setVersion]=useState(0),[dialog,setDialog]=useState(''),[notice,setNotice]=useState(''),[actionError,setActionError]=useState('');
  const [importItems,setImportItems]=useState([]);
  const [detail,setDetail]=useState(null),[view,setView]=useState('grid'),[category,setCategory]=useState(''),[warehouse,setWarehouse]=useState(''),[locations,setLocations]=useState([]),[locationError,setLocationError]=useState('');
  const [ledgerProduct,setLedgerProduct]=useState(''),[ledgerWarehouse,setLedgerWarehouse]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState('');
  useEffect(()=>{
    if(module!=='products')return;
    let live=true;setLocationError('');
    api.get('/inventory/by-warehouse',{timeout:90000}).then(r=>live&&setLocations(r.data)).catch(e=>live&&setLocationError(errorText(e)));
    return()=>{live=false;};
  },[module,version]);
  const title=modules.find(m=>m[0]===module)?.[1] || label(module);
  useEffect(()=>{let live=true;setRows(null);setError('');setSearch('');api.get('/records/'+module).then(r=>live&&setRows(r.data)).catch(e=>live&&setError(errorText(e)));return()=>{live=false}},[module,version]);
  async function action(path,body,method='post'){setActionError('');try{await api[method](path,body);setNotice('Changes saved.');setVersion(v=>v+1);setDialog('');setDetail(null);}catch(e){setActionError(errorText(e));}}
  async function download(kind,id){try{const r=await api.get('/documents/'+kind+'/'+id,{responseType:'blob'});const url=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=url;a.download=kind+'-'+id+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setActionError(errorText(e));}}
  function exportCsv(){
    const quote=v=>'"'+String(v??'').replaceAll('"','""').replace(/^[=+@\t\r]/,"'$&")+'"';
    const csv=[['name','category','cost','price','threshold'],...(rows||[]).filter(r=>!r.archived).map(r=>[r.name,r.category,r.cost,r.price,r.threshold_qty])].map(r=>r.map(quote).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='stockmind-products.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function readCsv(file){
    if(!file)return;
    try{
      if(file.size>1000000)throw new Error('CSV must be under 1 MB');
      const [header,...data]=parseCsv((await file.text()).replace(/^\uFEFF/,''));
      const expected=['name','category','cost','price','threshold'];
      if(!header||header.join(',')!==expected.join(',')||!data.length||data.length>500)throw new Error('Use the exported CSV format with 1–500 rows.');
      const items=data.map(r=>({name:r[0],category:r[1],cost:Number(r[2]),price:Number(r[3]),threshold:Number(r[4])}));
      if(items.some(p=>!p.name||!p.category||!Number.isFinite(p.cost)||!Number.isFinite(p.price)||!Number.isInteger(p.threshold)||p.cost<0||p.price<0||p.threshold<0))throw new Error('CSV contains invalid product values.');
      setImportItems(items);setDialog('import');
    }catch(e){setActionError(e.message);}
  }
  const locationNames=[...new Set(locations.map(r=>r.warehouse))];
  const filtered=(rows||[]).filter(r=>Object.values(r).some(v=>String(v??'').toLowerCase().includes(search.toLowerCase())))
    .filter(r=>module!=='movements'||((!ledgerProduct||r.product===ledgerProduct)&&(!ledgerWarehouse||r.warehouse===ledgerWarehouse)&&(!from||String(r.created_at).slice(0,10)>=from)&&(!to||String(r.created_at).slice(0,10)<=to)))
    .filter(r=>module!=='products'||!category||r.category===category)
    .filter(r=>module!=='products'||!warehouse||locations.some(l=>String(l.product_id)===String(r.id)&&l.warehouse===warehouse))
    .map(r=>module==='products'&&warehouse?{...r,available:locations.filter(l=>String(l.product_id)===String(r.id)&&l.warehouse===warehouse).reduce((n,l)=>n+Number(l.available),0)}:r);
  const cols=columns[module]||[];
  const editorial=['products','suppliers','customers','warehouses','orders','procurement','transfers','recommendations','automation','movements'].includes(module);
  const curatedEmpty=['products','suppliers','customers'].includes(module)&&rows!==null&&rows.length===0&&!error;
  return <>
    <div className={editorial?'page-head sm-editorial-head sm-editorial-'+module:'page-head'}><div><div className="eyebrow"><span className="rule"/> {deskLabels[module]||'Operations desk'}</div><h1>{title}</h1><p>{({products:'Product catalog and available stock.',warehouses:'Capacity and distribution across locations.',orders:'Track customer orders from confirmation to delivery.',suppliers:'Supplier performance and delivery information.',customers:'Customer relationships and purchase history.',procurement:'Review and manage purchase approvals.',transfers:'Movement between distribution locations.',recommendations:'Review proposed stock actions.',movements:'A traceable history of inventory changes.',audit:'Workspace activity and decision history.'})[module]}</p></div>
    <div className="actions"><button className="outline" aria-label="Refresh records" onClick={()=>setVersion(v=>v+1)}><RefreshCw size={16}/></button>{module==='products'&&user.role==='ADMIN'&&<button className="dark" onClick={()=>setDialog('product')}><Plus size={17}/> Add product</button>}{module==='orders'&&['ADMIN','SALES'].includes(user.role)&&<button className="dark" onClick={()=>setDialog('order')}><Plus size={17}/> Create order</button>}
    {module==='procurement'&&user.role==='ADMIN'&&<button className="dark" onClick={()=>setDialog('procurement')}>New purchase</button>}
    {module==='transfers'&&['ADMIN','WAREHOUSE'].includes(user.role)&&<button className="dark" onClick={()=>setDialog('transfers')}>Request transfer</button>}
    {module==='movements'&&['ADMIN','WAREHOUSE'].includes(user.role)&&<button className="dark" onClick={()=>setDialog('adjust')}>Adjust stock</button>}
    {['warehouses','suppliers','customers','users'].includes(module)&&user.role==='ADMIN'&&<button className="dark" onClick={()=>setDialog('directory')}>Add {module==='users'?'user':module.slice(0,-1)}</button>}
    {module==='suppliers'&&user.role==='ADMIN'&&<button className="outline" onClick={()=>setDialog('quote')}>Set quotation</button>}
    {module==='products'&&<button className="outline" onClick={exportCsv}>Export CSV</button>}
    {module==='products'&&<button className="outline" onClick={()=>setDialog('scan')}>Scan SKU</button>}
    {module==='products'&&user.role==='ADMIN'&&<label className="outline csv-label">Import CSV<input type="file" accept=".csv,text/csv" onChange={e=>{readCsv(e.target.files[0]);e.target.value='';}}/></label>}
    {module==='recommendations'&&user.role==='ADMIN'&&<button className="dark" onClick={()=>action('/intelligence/scan')}>Run stock scan</button>}</div></div>
    {actionError&&<div className="action-error" role="alert">{actionError}<button onClick={()=>setActionError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
    {notice&&<div className="notice"><Check size={16}/> {notice}<button onClick={()=>setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}
    {module==='movements'&&<div className="sm-filter-row sm-ledger-filters">
      <label>Product<select value={ledgerProduct} onChange={e=>setLedgerProduct(e.target.value)}><option value="">All products</option>{[...new Set((rows||[]).map(r=>r.product))].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Warehouse<select value={ledgerWarehouse} onChange={e=>setLedgerWarehouse(e.target.value)}><option value="">All warehouses</option>{[...new Set((rows||[]).map(r=>r.warehouse))].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" min={from||undefined} value={to} onChange={e=>setTo(e.target.value)}/></label>
      <button className="sm-button" onClick={()=>{setLedgerProduct('');setLedgerWarehouse('');setFrom('');setTo('');}}>Clear filters</button>
    </div>}
    {curatedEmpty&&<WorkspaceEmpty module={module} canEdit={user.role==='ADMIN'} onAdd={()=>setDialog(module==='products'?'product':'directory')}/>}
    {rows&&!curatedEmpty&&<DeskVisual module={module} rows={module==='movements'?filtered:rows} user={user} open={setDetail}/>}
    {module==='suppliers'&&!curatedEmpty&&<SupplierComparison admin={user.role==='ADMIN'}/>}
    {module==='automation'&&<AutomationSettings run={()=>action('/intelligence/scan')}/>}

    {!curatedEmpty&&<section className="panel table-panel"><div className="table-head"><div><div className="eyebrow">RECORDS</div><h3>{module==='products'?'Product catalog':title+' records'}</h3></div><label className="search"><Search size={17}/><input placeholder="Search records" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
    {module==='products'&&<div className="sm-filter-row">
      <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{[...new Set((rows||[]).map(r=>r.category))].map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Warehouse<select value={warehouse} disabled={!!locationError} onChange={e=>setWarehouse(e.target.value)}><option value="">All warehouses</option>{locationNames.map(n=><option key={n}>{n}</option>)}</select></label>
      <div className="sm-view-toggle"><button className={view==='grid'?'active':''} onClick={()=>setView('grid')}>Grid</button><button className={view==='table'?'active':''} onClick={()=>setView('table')}>Table</button></div>
      {locationError&&<small>Warehouse filter unavailable: {locationError}</small>}
    </div>}
    {error?<p className="error">{error} <button onClick={()=>setVersion(v=>v+1)}>Retry</button></p>:!rows?<div className="sm-skeleton" role="status" aria-label="Loading records"/>:module==='products'&&view==='grid'?<InventoryCatalog rows={filtered} Photo={ProductPhoto} open={setDetail}/>:!filtered.length?<p>No matching records.</p>:<div className="table-scroll"><table><thead><tr>{cols.map(c=><th key={c}>{label(c)}</th>)}{['products','orders','procurement','transfers','recommendations'].includes(module)&&<th>Actions</th>}<th>Details</th></tr></thead><tbody>{filtered.map((r,i)=><tr key={r.id??i}>{cols.map(c=><td key={c}>{c==='status'?<span className={'status '+(['PENDING_APPROVAL','REJECTED','CANCELLED'].includes(r[c])?'orange':'')}>{label(r[c])}</span>:['price','total','unit_cost'].includes(c)?money(r[c]):String(r[c]??'—')}</td>)}
      {module==='products'&&<td><button className="textbtn" onClick={()=>setDialog('label:'+r.id)}>Label</button>{user.role==='ADMIN'&&!r.archived&&<><button className="textbtn" onClick={()=>setDialog('edit:'+r.id)}>Edit</button><button className="textbtn" onClick={()=>setDialog('archive:'+r.id)}>Archive</button></>}</td>}
      {module==='orders'&&<td><button className="textbtn" onClick={()=>download('invoice',r.id)}>Invoice PDF</button>{['ADMIN','SALES','WAREHOUSE'].includes(user.role)&&(nextOrder[r.status]||[]).map(s=><button className="textbtn" key={s} onClick={()=>action('/orders/'+r.id+'/status',{status:s})}>{label(s)}</button>)}</td>}
      {module==='procurement'&&<td>{user.role!=='SUPPLIER'&&<button className="textbtn" onClick={()=>download('purchase',r.id)}>PDF</button>}{['ADMIN','WAREHOUSE','SUPPLIER'].includes(user.role)&&(user.role==='SUPPLIER'?(r.status==='SENT'?['ACCEPTED','REJECTED']:r.status==='ACCEPTED'?['IN_TRANSIT']:[]):(nextPurchase[r.status]||[])).filter(s=>user.role==='ADMIN'||!['APPROVED','REJECTED'].includes(s)||user.role==='SUPPLIER').map(s=><button className="textbtn" key={s} onClick={()=>action('/procurement/'+r.id+'/status',{status:s})}>{label(s)}</button>)}</td>}
      {module==='transfers'&&<td>{['ADMIN','WAREHOUSE'].includes(user.role)&&(nextTransfer[r.status]||[]).filter(s=>user.role==='ADMIN'||s!=='APPROVED').map(s=><button className="textbtn" key={s} onClick={()=>action('/transfers/'+r.id+'/status',{status:s})}>{label(s)}</button>)}</td>}
      {module==='recommendations'&&<td>{user.role==='ADMIN'&&r.status==='PENDING'&&['APPROVED','REJECTED'].map(s=><button className="textbtn" key={s} onClick={()=>action('/recommendations/'+r.id+'/status',{status:s})}>{label(s)}</button>)}</td>}
      <td><button className="textbtn" onClick={()=>setDetail(r)}>Details</button></td>
    </tr>)}</tbody></table></div>}</section>}
    <RecordDrawer record={detail} module={module} close={()=>setDetail(null)} actions={
      detail&&module==='products'?[{label:'Barcode / QR',run:()=>{setDetail(null);setDialog('label:'+detail.id);}},...(user.role==='ADMIN'&&!detail.archived?[{label:'Edit product',run:()=>{setDetail(null);setDialog('edit:'+detail.id);}}]:[])]:
      detail&&module==='orders'?[{label:'Invoice PDF',run:()=>download('invoice',detail.id)},...(['ADMIN','SALES','WAREHOUSE'].includes(user.role)?(nextOrder[detail.status]||[]).map(s=>({label:label(s),run:()=>action('/orders/'+detail.id+'/status',{status:s})})):[])]:
      detail&&module==='procurement'&&user.role!=='SUPPLIER'?[{label:'Purchase PDF',run:()=>download('purchase',detail.id)},...(['ADMIN','WAREHOUSE'].includes(user.role)?(nextPurchase[detail.status]||[]).filter(s=>user.role==='ADMIN'||!['APPROVED','REJECTED'].includes(s)).map(s=>({label:label(s),run:()=>action('/procurement/'+detail.id+'/status',{status:s})})):[])]:
      detail&&module==='recommendations'&&user.role==='ADMIN'&&detail.status==='PENDING'?['APPROVED','REJECTED'].map(s=>({label:label(s),run:()=>action('/recommendations/'+detail.id+'/status',{status:s})})):
      detail&&module==='transfers'&&['ADMIN','WAREHOUSE'].includes(user.role)?(nextTransfer[detail.status]||[]).filter(s=>user.role==='ADMIN'||s!=='APPROVED').map(s=>({label:label(s),run:()=>action('/transfers/'+detail.id+'/status',{status:s})})):[]}/>
    {dialog==='product'&&<Modal title="Add product" close={()=>setDialog('')}><form onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));action('/products',{...f,cost:Number(f.cost),price:Number(f.price),threshold:Number(f.threshold)});}}>
      {['name','category','cost','price','threshold'].map(k=><label key={k}>{label(k)}<input name={k} required type={['cost','price','threshold'].includes(k)?'number':'text'} min="0" step={k==='threshold'?'1':'0.01'}/></label>)}<button className="dark full">Save product</button></form></Modal>}
    {dialog.startsWith('archive:')&&<Modal title="Archive product?" close={()=>setDialog('')}><p>Historical records will be retained.</p><button className="dark" onClick={()=>action('/products/'+dialog.split(':')[1]+'/archive')}>Archive product</button></Modal>}
    {dialog.startsWith('edit:')&&<Modal title="Edit product" close={()=>setDialog('')}><form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));action('/products/'+dialog.split(':')[1],{...f,cost:+f.cost,price:+f.price,threshold:+f.threshold},'put');}}>
      {['name','category','cost','price','threshold'].map(k=>{const p=rows.find(r=>String(r.id)===dialog.split(':')[1]);return <label key={k}>{label(k)}<input name={k} defaultValue={p?.[k==='threshold'?'threshold_qty':k]} type={['cost','price','threshold'].includes(k)?'number':'text'} min="0" step={k==='threshold'?'1':'0.01'} required/></label>})}<button className="dark full">Save changes</button></form></Modal>}
    {dialog==='order'&&<OrderForm close={()=>setDialog('')} save={body=>action('/orders',body)}/>}
    {['procurement','transfers'].includes(dialog)&&<RequestForm kind={dialog} close={()=>setDialog('')} save={body=>action('/'+dialog,body)}/>}
    {dialog==='adjust'&&<RequestForm kind="adjust" close={()=>setDialog('')} save={body=>action('/inventory/adjust',body)}/>}
    {dialog==='directory'&&<DirectoryForm kind={module} close={()=>setDialog('')} save={body=>action(module==='users'?'/users':'/directory/'+module,body)}/>}
    {dialog==='quote'&&<QuoteForm close={()=>setDialog('')} save={body=>action('/quotes',body)}/>}
    {dialog==='import'&&<Modal title="Import products" close={()=>setDialog('')}><p>Import {importItems.length} products with generated SKUs?</p><button className="dark full" onClick={()=>action('/products/import',{items:importItems})}>Confirm import</button></Modal>}
    {dialog.startsWith('label:')&&<ProductLabel product={rows.find(p=>String(p.id)===dialog.split(':')[1])} close={()=>setDialog('')}/>}
    {dialog==='scan'&&<ScanSku close={()=>setDialog('')} found={sku=>{setSearch(sku);setDialog('');}}/>}
  </>
}
function AutomationSettings({run}){
  const [enabled,setEnabled]=useState(null),[error,setError]=useState('');
  useEffect(()=>{api.get('/intelligence/schedule').then(r=>setEnabled(r.data.enabled)).catch(e=>setError(errorText(e)));},[]);
  async function toggle(){try{await api.post('/intelligence/schedule',{enabled:!enabled});setEnabled(!enabled);setError('');}catch(e){setError(errorText(e));}}
  return <section className="panel insight comparison"><div className="eyebrow light"><Zap size={15}/> STOCK MONITOR</div><h3>Scheduled stock scan</h3><p>Check inventory and demand estimates every hour. New recommendations require administrator approval.</p>{error&&<p className="error">{error}</p>}<div className="actions"><button className="outline" disabled={enabled===null} onClick={toggle}>{enabled?'Pause schedule':'Enable schedule'}</button><button className="lime" onClick={run}>Run scan now</button></div></section>
}
function ProductLabel({product,close}){
  const barcode=useRef(null),qr=useRef(null);
  useEffect(()=>{if(product&&barcode.current)JsBarcode(barcode.current.querySelector('svg'),product.sku,{format:'CODE128',height:50,displayValue:true,background:'#ffffff'});},[product]);
  function download(ref,name){if(!ref.current)return;const svg=ref.current.querySelector('svg');if(!svg)return;const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download=name+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  if(!product)return null;
  return <Modal title="Product label" close={close}><p>{product.name} · {product.sku}</p><div className="label-preview" ref={barcode}><svg/></div><div className="label-preview" ref={qr}><QRCodeSVG value={product.sku} size={120}/></div><div className="actions"><button className="outline" onClick={()=>download(barcode,product.sku+'-barcode')}>Barcode SVG</button><button className="outline" onClick={()=>download(qr,product.sku+'-qr')}>QR SVG</button></div></Modal>
}
function ScanSku({close,found}){
  const video=useRef(null),stream=useRef(null),timer=useRef(null),alive=useRef(true);
  const [value,setValue]=useState(''),[error,setError]=useState(''),[active,setActive]=useState(false);
  useEffect(()=>()=>{alive.current=false;clearTimeout(timer.current);stream.current?.getTracks().forEach(t=>t.stop());},[]);
  async function camera(){
    if(!('BarcodeDetector' in window)||!navigator.mediaDevices?.getUserMedia){setError('Camera scanning is unavailable in this browser. Enter a SKU or use a USB scanner.');return;}
    try{
      const detector=new window.BarcodeDetector({formats:['code_128','qr_code']});
      const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      if(!alive.current){s.getTracks().forEach(t=>t.stop());return;}
      stream.current=s;video.current.srcObject=s;await video.current.play();setActive(true);setError('');
      const detect=async()=>{if(!alive.current)return;try{const codes=await detector.detect(video.current);if(codes.length){found(codes[0].rawValue);return;}}catch(e){setError('Camera scanning failed. Enter the SKU manually.');s.getTracks().forEach(t=>t.stop());setActive(false);return;}timer.current=setTimeout(detect,300);};detect();
    }catch(e){setError('Camera access was unavailable. Enter the SKU manually.');}
  }
  return <Modal title="Scan product SKU" close={close}><p>Use a USB scanner, enter a SKU, or start the camera.</p><video ref={video} className={active?'scan-video':'hidden-video'} muted playsInline/><form onSubmit={e=>{e.preventDefault();found(value.trim());}}><label>SKU<input autoFocus value={value} onChange={e=>setValue(e.target.value)} required/></label>{error&&<p className="error">{error}</p>}<button className="dark">Find product</button><button type="button" className="outline" onClick={camera} disabled={active}>Start camera</button></form></Modal>
}
function StatusBoard({module,rows}){
  const stages=module==='orders'?['CONFIRMED','PROCESSING','SHIPPED','DELIVERED']:module==='procurement'?['PENDING_APPROVAL','APPROVED','SENT','ACCEPTED','IN_TRANSIT','RECEIVED']:['REQUESTED','APPROVED','IN_TRANSIT','RECEIVED'];
  return <section className="status-board"><div className="eyebrow">WORKFLOW STAGES</div><div className="stage-list">{stages.map((s,i)=><div className="stage" key={s}><span>{String(i+1).padStart(2,'0')}</span><strong>{label(s)}</strong><b>{rows.filter(r=>r.status===s).length}</b>{i<stages.length-1&&<ChevronRight size={15}/>}</div>)}</div></section>
}
function SupplierComparison({admin}){
  const [products,setProducts]=useState([]),[selected,setSelected]=useState(''),[scores,setScores]=useState([]),[weights,setWeights]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all([api.get('/records/products'),api.get('/intelligence/weights')]).then(([p,w])=>{setProducts(p.data);setWeights(w.data);if(p.data.length)setSelected(String(p.data[0].id));}).catch(e=>setError(errorText(e)));},[]);
  useEffect(()=>{if(selected)api.get('/intelligence/compare/'+selected).then(r=>setScores(r.data)).catch(e=>setError(errorText(e)));},[selected]);
  async function save(e){e.preventDefault();try{const f=Object.fromEntries(new FormData(e.target));await api.post('/intelligence/weights',Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));setWeights(f);setScores((await api.get('/intelligence/compare/'+selected)).data);setError('');}catch(e){setError(errorText(e));}}
  return <section className="panel comparison"><div className="panel-title"><div><div className="eyebrow">SUPPLIER INTELLIGENCE</div><h3>Quotation comparison</h3></div><select aria-label="Compare product" value={selected} onChange={e=>setSelected(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
    {error&&<p className="error">{error}</p>}{scores.length?scores.map(s=><div className="attention-row" key={s.name}><div><strong>{s.name}</strong><small>{money(s.cost)} · {s.lead_days} days</small></div><span className="status">{s.score} / 100</span></div>):<p>No quotations for this product.</p>}
    {admin&&weights&&<details><summary>Configure scoring weights</summary><form className="weight-form" onSubmit={save}>{Object.entries(weights).map(([k,v])=><label key={k}>{label(k)}<input type="number" name={k} min="0" max="1" step=".01" defaultValue={v} required/></label>)}<button className="dark">Save weights</button></form><small>Weights must add up to 1.</small></details>}</section>
}
function DirectoryForm({kind,close,save}){
  const [suppliers,setSuppliers]=useState([]);
  useEffect(()=>{if(kind==='users')api.get('/records/suppliers').then(r=>setSuppliers(r.data)).catch(()=>{});},[kind]);
  return <Modal title={'Add '+(kind==='users'?'user':kind.slice(0,-1))} close={close}><form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(kind==='users'){save({...f,supplierId:f.supplierId?+f.supplierId:null});}else save({name:f.name,detail:f.detail||'',number:+(f.number||1)});}}>
    <label>Name<input name="name" required/></label>{kind==='users'?<><label>Email<input name="email" type="email" required/></label><label>Initial password<input name="password" type="password" minLength={12} required/></label><label>Role<select name="role">{['SALES','WAREHOUSE','SUPPLIER','ADMIN'].map(r=><option key={r}>{r}</option>)}</select></label><label>Supplier assignment (for supplier role)<select name="supplierId"><option value="">None</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></>:<>
    <label>{kind==='warehouses'?'Location':'Email'}<input name="detail" type={kind==='warehouses'?'text':'email'} required/></label>{kind!=='customers'&&<label>{kind==='warehouses'?'Capacity':'Lead days'}<input name="number" type="number" min="1" required/></label>}</>}
    <button className="dark full">Save</button></form></Modal>
}
function QuoteForm({close,save}){
  const [lists,setLists]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all(['suppliers','products'].map(m=>api.get('/records/'+m))).then(r=>setLists(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  return <Modal title="Supplier quotation" close={close}>{error?<p className="error">{error}</p>:!lists?<p>Loading…</p>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));save(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));}}>
    {[['supplierId',lists[0]],['productId',lists[1]]].map(([k,items])=><label key={k}>{label(k)}<select name={k} required>{items.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>)}
    <label>Unit cost<input name="cost" type="number" min="0" step=".01" required/></label><label>Minimum quantity<input name="minimum" type="number" min="1" defaultValue="1" required/></label><button className="dark full">Save quotation</button></form>}</Modal>
}
function RequestForm({kind,close,save}){
  const [lists,setLists]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all(['suppliers','warehouses','products'].map(m=>api.get('/records/'+m))).then(r=>setLists(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  const fields=kind==='procurement'?[['supplierId',0],['warehouseId',1],['productId',2]]:kind==='adjust'?[['warehouseId',1],['productId',2]]:[['from',1],['to',1],['product',2]];
  return <Modal title={kind==='procurement'?'New purchase request':kind==='adjust'?'Adjust stock':'Request transfer'} close={close}>{error?<p className="error">{error}</p>:!lists?<p>Loading options…</p>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(kind==='adjust'){save({warehouseId:+f.warehouseId,productId:+f.productId,delta:+f.quantity,reason:f.reason});return;}save(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));}}>
    {fields.map(([name,index])=><label key={name}>{label(name)}<select name={name} required>{lists[index].filter(x=>!x.archived).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>)}
    <label>{kind==='adjust'?'Quantity change (+ or −)':'Quantity'}<input name="quantity" type="number" min={kind==='adjust'?undefined:1} defaultValue="1" required/></label>{kind==='adjust'&&<label>Reason<input name="reason" maxLength={100} required/></label>}<button className="dark full">Submit request</button></form>}</Modal>
}
function OrderForm({close,save}){
  const [options,setOptions]=useState(null),[error,setError]=useState(''),[lines,setLines]=useState([0]);
  useEffect(()=>{Promise.all(['customers','warehouses','products'].map(m=>api.get('/records/'+m))).then(r=>setOptions(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  return <Modal title="Create customer order" close={close}>{error?<p className="error">{error}</p>:!options?<p>Loading options…</p>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));save({customerId:+f.customer,warehouseId:+f.warehouse,items:lines.map(i=>({productId:+f['product'+i],quantity:+f['quantity'+i]}))});}}>
    {[['customer',options[0]],['warehouse',options[1]]].map(([name,list])=><label key={name}>{label(name)}<select name={name} required>{list.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>)}
    {lines.map(i=><div className="order-line" key={i}><label>Product<select name={'product'+i} required>{options[2].filter(p=>!p.archived).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Quantity<input name={'quantity'+i} type="number" min="1" defaultValue="1" required/></label>{lines.length>1&&<button type="button" onClick={()=>setLines(l=>l.filter(x=>x!==i))} aria-label="Remove line"><X size={16}/></button>}</div>)}
    <button type="button" className="outline" onClick={()=>setLines(l=>[...l,Math.max(...l)+1])}><Plus size={16}/> Add line</button><button className="dark full">Confirm order</button></form>}</Modal>
}
function Forecast(){
  const [rows,setRows]=useState(null),[error,setError]=useState('');
  useEffect(()=>{api.get('/intelligence/forecast').then(r=>setRows(r.data)).catch(e=>setError(errorText(e)));},[]);
  const sorted=(rows||[]).slice().sort((a,b)=>b.reorder-a.reorder);
  return <><div className="page-head"><div><div className="eyebrow"><span className="rule"/> PLANNING</div><h1>Demand outlook</h1><p>Estimates based on shipped and delivered orders.</p></div></div>
    <div className="panel insight"><div className="eyebrow light">METHODOLOGY</div><h3>Sales velocity estimates</h3><p>Daily sales use the last 30 days. Reorder estimates cover minimum supplier lead time plus the product threshold, less available and incoming stock. Coverage is unavailable when sales are zero.</p></div>
    <section className="panel lower"><div className="panel-title"><h3>Reorder priorities</h3><span className="pill">30-day history</span></div>{error?<p className="error">{error}</p>:!rows?<p>Loading estimates…</p>:<div className="table-scroll"><table><thead><tr>{['Product','Daily units','7-day average','Coverage','Reorder estimate'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{sorted.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.daily}</td><td>{r.average7}</td><td>{r.coverageDays==null?'No sales history':r.coverageDays+' days'}</td><td><span className="status">{r.reorder}</span></td></tr>)}</tbody></table></div>}</section></>
}
function Copilot(){
  const [configured,setConfigured]=useState(null),[question,setQuestion]=useState(''),[history,setHistory]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{api.get('/intelligence/config').then(r=>setConfigured(r.data.configured)).catch(e=>setError(errorText(e)));},[]);
  async function ask(q){if(!q.trim()||busy||!configured)return;setQuestion('');setBusy(true);setError('');try{const {data}=await api.post('/intelligence/ask',{question:q});setHistory(h=>[...h,{question:q,...data}]);}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  return <><div className="page-head"><div><div className="eyebrow"><span className="rule"/> INTELLIGENCE WORKSPACE</div><h1>AI Copilot</h1><p>Ask questions grounded in your business data.</p></div></div>
    <div className="copilot-layout"><section className="panel chat"><div className="copilot-banner"><Sparkles size={25}/><div><h3>StockMind Copilot</h3><p>Business data analysis</p></div></div>
    {!configured&&configured!==null&&<p className="error">Gemini configuration required. Set GEMINI_API_KEY on the backend.</p>}
    <div className="chat-history">{history.length?history.map((h,i)=><article key={i}><strong>{h.question}</strong><p>{h.answer}</p><small>Supporting evidence</small><ul>{h.evidence?.map((e,j)=><li key={j}>{e}</li>)}</ul></article>):<p>Ask about stock levels, supplier performance or recent sales.</p>}{busy&&<p>Analyzing business data…</p>}</div>
    {error&&<p className="error">{error}</p>}<form onSubmit={e=>{e.preventDefault();ask(question);}}><label>Your question<input value={question} maxLength={1000} onChange={e=>setQuestion(e.target.value)} placeholder="Which products need reordering?" required/></label><button className="dark" disabled={!configured||busy}>Ask Copilot <ArrowRight size={16}/></button></form></section>
    <aside className="panel"><div className="eyebrow">SUGGESTED QUESTIONS</div>{['Which products should I reorder?','How have sales performed recently?','Which suppliers have the strongest reliability?'].map(q=><button className="suggestion" disabled={!configured||busy} onClick={()=>ask(q)} key={q}>{q}<ArrowRight size={15}/></button>)}</aside></div></>
}
function NotificationBell(){
  const [items,setItems]=useState([]),[open,setOpen]=useState(false),[error,setError]=useState('');
  useEffect(()=>{
    let live=true;
    const load=()=>api.get('/notifications').then(r=>{if(live){setItems(r.data);setError('');}}).catch(e=>live&&setError(errorText(e)));
    load();
    const socketBase=import.meta.env.VITE_WS_URL || (import.meta.env.VITE_API_URL?new URL(import.meta.env.VITE_API_URL).origin.replace(/^http/,'ws'):(location.protocol==='https:'?'wss://':'ws://')+location.host);
    const ws=new WebSocket(socketBase+'/ws/notifications');
    ws.onopen=()=>ws.send(JSON.stringify({token:getToken()}));
    ws.onmessage=load;
    return()=>{live=false;ws.close();};
  },[]);
  return <div className="notification-wrap"><button className="iconbtn" aria-label="Notifications" aria-expanded={open} onClick={()=>setOpen(!open)}><Bell size={18}/></button>
    {open&&<div className="notification-pop"><strong>Notifications</strong>{error?<p>{error}</p>:items.length?items.map(n=><div key={n.id}><p>{n.message}</p><small>{String(n.created_at).slice(0,16)}</small></div>):<p>No notifications yet.</p>}</div>}</div>
}
function Workspace({user,logout}){
  const {module='overview'}=useParams();
  const visible=modules.filter(m=>user.role==='SUPPLIER'?m[0]==='procurement':!['audit','users','automation'].includes(m[0])||user.role==='ADMIN');
  if(user.role==='SUPPLIER'&&module!=='procurement')return <Navigate to="/app/procurement" replace/>;
  if(!modules.some(m=>m[0]===module))return <Navigate to="/app/overview" replace/>;
  return <WorkspaceFrame modules={modules} visible={visible} module={module} user={user} logout={logout} notifications={user.role!=='SUPPLIER'?<NotificationBell/>:null}>
    {module==='overview'?<Dashboard/>:module==='forecast'?<DemandDesk/>:module==='copilot'?<CopilotDesk/>:<ModulePage module={module} user={user}/>}
  </WorkspaceFrame>;
}
function App(){
  const [user,setUser]=useState(null),[login,setLogin]=useState(false),[checking,setChecking]=useState(!!getToken()); const navigate=useNavigate();
  useEffect(()=>{if(!getToken())return;api.get('/auth/me').then(({data})=>setUser(data)).catch(()=>setToken(null)).finally(()=>setChecking(false));},[]);
  useEffect(()=>{const expired=()=>{setUser(null);navigate('/');};window.addEventListener('stockmind-session-expired',expired);return()=>window.removeEventListener('stockmind-session-expired',expired);},[navigate]);
  function success(data){setUser(data);setLogin(false);navigate(data.role==='SUPPLIER'?'/app/procurement':'/app/overview');}
  function logout(){setToken(null);setUser(null);navigate('/');}
  if(checking)return <p>Checking session…</p>;
  return <><Routes><Route path="/" element={<Landing open={()=>user?navigate(user.role==='SUPPLIER'?'/app/procurement':'/app/overview'):setLogin(true)}/>}/><Route path="/app/:module" element={user?<Workspace user={user} logout={logout}/>:<Landing open={()=>setLogin(true)}/>}/><Route path="*" element={<Navigate to="/"/>}/></Routes>{login&&<Login close={()=>setLogin(false)} success={success}/>}</>
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
