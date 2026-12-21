import React,{useEffect,useState,useRef} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import JsBarcode from 'jsbarcode';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,Navigate,useNavigate,useParams} from 'react-router-dom';
import {MotionConfig,motion,AnimatePresence,useReducedMotion} from 'framer-motion';
import {Settings,Activity,ArrowDownRight,ArrowRight,BarChart3,Bell,Boxes,Check,ChevronDown,ChevronRight,ClipboardList,Command,Factory,Layers3,LayoutDashboard,LogOut,Menu,Package,PackageCheck,Plus,RefreshCw,Search,ShieldCheck,Sparkles,Truck,Warehouse,Waypoints,X, Zap} from 'lucide-react';
import {api,setToken,getToken,errorText,backendConfigured} from './api';
import {WorkspaceFrame} from './WorkspaceFrame';
const loadVisual=key=>React.lazy(()=>import('./DeskVisuals').then(m=>({default:m[key]})));
const DashboardVisual=loadVisual('DashboardVisual'),DeskVisual=loadVisual('DeskVisual'),RecordDrawer=loadVisual('RecordDrawer'),InventoryCatalog=loadVisual('InventoryCatalog');
const loadDesk=key=>React.lazy(()=>import('./IntelligenceDesks').then(m=>({default:m[key]})));
const DemandDesk=loadDesk('DemandDesk'),CopilotDesk=loadDesk('CopilotDesk');
import './style.css';
import './desks.css';


import '@fontsource-variable/inter';
import './workspace.css';
import './experience.css';
import './clarity.css';
import {OrderForm,SupplierComparison} from './Buying';
import {Waves,stockState,describe,displayKey} from './Guide';

const modules=[
  ['overview','Dashboard',LayoutDashboard],['products','Inventory',Boxes],['warehouses','Warehouses',Warehouse],
  ['orders','Orders',PackageCheck],['suppliers','Suppliers & Purchases',Factory],['procurement','Purchase Orders',PackageCheck],
  ['transfers','Transfers',Truck],['customers','Customers',ClipboardList],['forecast','Demand & Insights',BarChart3],['copilot','AI Assistant',Sparkles],['recommendations','Restock Recommendations',Zap],['automation','Automation',Command],['movements','Stock History',Activity],['users','Team',ShieldCheck],['audit','Activity History',ClipboardList],['settings','Team & Settings',Settings]
];
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n)||0);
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
        <p>One intelligent workspace for inventory, purchasing and the decisions that keep your business moving.</p>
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
        {[[Boxes,'Inventory','Track stock across locations'],[Waypoints,'Connected operations','Follow orders and purchases'],[Sparkles,'Intelligent guidance','Review data-driven recommendations']].map(([Icon,title,sub])=><div className="feature" key={title}><span><Icon size={20}/></span><div><strong>{title}</strong><small>{sub}</small></div><ChevronRight size={17}/></div>)}
      </div></div>
    </section>
    <section id="network" className="network"><div className="section-wrap network-inner"><div><div className="eyebrow light"><span className="rule"/> NETWORK VIEW</div><h2>Every location,<br/>in perspective.</h2><p>Explore warehouse capacity and stock distribution from your operational workspace.</p><button className="lime" onClick={open}>Open workspace <ArrowRight size={17}/></button></div><div className="network-art"><div className="network-lines"/>{[0,1,2].map(i=><div className={'node node'+i} key={i}><IsoWarehouse variant={i}/></div>)}</div></div></section>
    <section id="intelligence" className="section-wrap bottom-intro"><Sparkles/><div><div className="eyebrow">INTELLIGENCE</div><h2>From signals to action.</h2></div><button className="dark" onClick={open}>Sign in <ArrowRight size={17}/></button></section>
    <footer><Brand/><span>Inventory and supply management</span></footer>
  </div>
}
function Modal({title,children,close}){return <div className={'overlay '+(['Add product','Edit product','Create order','Review order'].includes(title)?'form-drawer':'')} onMouseDown={close}><motion.div role="dialog" aria-modal="true" aria-label={title} className="modal" onMouseDown={e=>e.stopPropagation()} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><div className="modal-head"><h2>{title}</h2><button className="iconbtn" onClick={close} aria-label="Close"><X size={19}/></button></div>{children}</motion.div></div>}
function Login({close,success}){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setError('');try{const {data}=await api.post('/auth/login',{email,password});setToken(data.token);success(data);}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  const [register,setRegister]=useState(false);
  if(!backendConfigured)return <Modal title="Workspace connection" close={close}><p>The public workspace is awaiting its backend connection. Sign-in will be available when the API is configured.</p><button className="dark full" onClick={close}>Close</button></Modal>;
  async function registerWorkspace(e){e.preventDefault();let f=Object.fromEntries(new FormData(e.target));try{await api.post('/auth/register',f);setEmail(f.email);setPassword('');setRegister(false);setError('Workspace created. Sign in to continue.');}catch(e){setError(errorText(e));}}
  if(register)return <Modal title="Create workspace" close={close}><form onSubmit={registerWorkspace}>{['organization','name','email','password'].map(k=><label key={k}>{label(k)}<input name={k} type={k==='password'?'password':k==='email'?'email':'text'} minLength={k==='password'?12:undefined} required/></label>)}{error&&<p className="error">{error}</p>}<button className="dark full">Create workspace</button><button type="button" className="textbtn" onClick={()=>{setRegister(false);setError('');}}>Back to sign in</button></form></Modal>;
  return <Modal title="Sign in to StockMind" close={close}><p className="muted">Access your supply chain workspace.</p><form onSubmit={submit}><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="username"/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password"/></label>{error&&<p className="notice">{error}</p>}<button className="dark full" disabled={busy}>{busy?'Signing in…':'Sign in'} <ArrowRight size={17}/></button><button type="button" className="textbtn" onClick={()=>{setRegister(true);setError('');}}>Create a workspace</button></form></Modal>
}
function Dashboard({user}){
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
  if(!data)return <div role="status"><p>Loading dashboard…</p><div className="sm-skeleton"/>{slow&&<><p>The server may be waking up. This can take about a minute.</p><button className="outline" onClick={()=>setVersion(v=>v+1)}>Retry</button></>}</div>;
  return <DashboardVisual user={user} Photo={ProductPhoto} data={data} refresh={()=>setVersion(v=>v+1)}/>;
}
const columns={
  products:['name','sku','category','available','warehouse','price','stock'],warehouses:['name','location','used','capacity'],
  orders:['id','customer','products','warehouse','status','total','created_at'],suppliers:['name','products','email','lead_days','reliability','fulfillment'],
  procurement:['id','product','supplier','quantity','total','expected','status'],transfers:['id','product','origin','destination','quantity','status'],
  recommendations:['product','supplier','quantity','status','created_at'],movements:['product','warehouse','delta_qty','reason','created_at'],audit:['actor','action','created_at'],customers:['name','email'],users:['name','email','role'],automation:['trigger_type','recommendations_created','created_at']
};
const actionName=s=>({PROCESSING:'Start processing',SHIPPED:'Ship',DELIVERED:'Mark delivered',CANCELLED:'Cancel',APPROVED:'Approve',REJECTED:'Reject',SENT:'Send order',ACCEPTED:'Accept',IN_TRANSIT:'Dispatch',RECEIVED:'Receive stock'}[s]||label(s));
const nextOrder={CONFIRMED:['PROCESSING','CANCELLED'],PROCESSING:['SHIPPED','CANCELLED'],SHIPPED:['DELIVERED']};
const nextPurchase={PENDING_APPROVAL:['APPROVED','REJECTED'],APPROVED:['SENT'],SENT:['ACCEPTED'],ACCEPTED:['IN_TRANSIT'],IN_TRANSIT:['RECEIVED']};
const nextTransfer={REQUESTED:['APPROVED','CANCELLED'],APPROVED:['IN_TRANSIT','CANCELLED'],IN_TRANSIT:['RECEIVED']};
function ProductPhoto({name=''}) {
  const types=['Wireless Headphones','USB-C Dock','Mechanical Keyboard','Portable SSD','Studio Monitor','Power Bank','Wireless Mouse','HD Webcam','Earphones','Router','Camera','Laptop','Tablet','Smartwatch','Bluetooth Speaker','Microphone'];
  const i=types.findIndex(t=>name.startsWith(t));
  return i<0?<span className="mini-icon"><Package size={18}/></span>:<span className="product-photo" role="img" aria-label={name} style={{backgroundPosition:`${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%`}}/>;
}
function parseCsv(text){
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field='';}else field+=c;}
  if(quoted)throw new Error('Unclosed CSV quotation');
  row.push(field);if(row.some(Boolean))rows.push(row);
  return rows;
}
function label(s){return ({sku:'Product code (SKU)',threshold:'Reorder level',cost:'Cost per unit',price:'Selling price',fulfillment:'Successful supply rate',delta_qty:'Stock change',created_at:'Date',trigger_type:'Started by',recommendations_created:'Suggestions created',id:'ID',productId:'Product',supplierId:'Supplier',warehouseId:'Warehouse',PENDING_APPROVAL:'Draft',lead_days:'Delivery time'})[s]||s.toLowerCase().replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());}
function Supplement({module,children}){
  const labels={orders:'Order stages',procurement:'Purchase stages',transfers:'Transfer routes',movements:'Stock movement chart'};
  return labels[module]?<details className="module-supplement"><summary>{labels[module]}</summary>{children}</details>:children;
}
function RecordSection({module,children}){
  return module==='warehouses'||module==='audit'?<details className="module-supplement"><summary>{module==='warehouses'?'Warehouse records':'Activity records'}</summary>{children}</details>:children;
}
function ModulePage({module,user}){
  const params=new URLSearchParams(location.search);
  const start=params.get('new');
  const [rows,setRows]=useState(null),[error,setError]=useState(''),[search,setSearch]=useState(''),[version,setVersion]=useState(0),[dialog,setDialog]=useState(()=>(
    (module==='products'&&user.role==='ADMIN'&&start==='product')||
    (module==='procurement'&&user.role==='ADMIN'&&start==='procurement')||
    (module==='orders'&&['ADMIN','SALES'].includes(user.role)&&start==='order'))?start:''),[notice,setNotice]=useState(''),[actionError,setActionError]=useState('');
  const [importItems,setImportItems]=useState([]);
  const pending=useRef(false);
  const [detail,setDetail]=useState(null),[view,setView]=useState('table'),[category,setCategory]=useState(''),[warehouse,setWarehouse]=useState(''),[locations,setLocations]=useState([]),[locationError,setLocationError]=useState('');
  const [ledgerProduct,setLedgerProduct]=useState(params.get('name')||''),[ledgerWarehouse,setLedgerWarehouse]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState('');
  useEffect(()=>{
    if(!['products','warehouses'].includes(module))return;
    let live=true;setLocationError('');
    api.get('/inventory/by-warehouse',{timeout:90000}).then(r=>live&&setLocations(r.data)).catch(e=>live&&setLocationError(errorText(e)));
    return()=>{live=false;};
  },[module,version]);
  const title=modules.find(m=>m[0]===module)?.[1] || label(module);
  useEffect(()=>{let live=true;setRows(null);setError('');api.get('/records/'+module).then(r=>live&&setRows(r.data)).catch(e=>live&&setError(errorText(e)));return()=>{live=false}},[module,version]);
  async function action(path,body,method='post'){if(pending.current)return true;pending.current=true;setActionError('');try{await api[method](path,body);setNotice(path.startsWith('/recommendations/')&&body.status==='APPROVED'?<Link to="/app/procurement">Draft created · View purchase orders →</Link>:'Changes saved.');setVersion(v=>v+1);setDialog('');setDetail(null);}catch(e){setActionError(errorText(e));return true}finally{pending.current=false}}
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
  const [status,setStatus]=useState(params.get('stock')||'');
  const [actor,filterActor]=useState('');
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),7000);return()=>clearTimeout(timer)},[notice]);
  useEffect(()=>{setActionError('')},[dialog,detail]);
  const filtered=(rows||[]).filter(r=>module==='products'||!status||status===r.status).filter(r=>module!=='audit'||((!actor||actor===r.actor)&&(!from||r.created_at.slice(0,10)>=from)&&(!to||r.created_at.slice(0,10)<=to))).filter(r=>Object.values(r).some(v=>String(v??'').toLowerCase().includes(search.toLowerCase())))
    .filter(r=>module!=='movements'||((!ledgerProduct||r.product===ledgerProduct)&&(!ledgerWarehouse||r.warehouse===ledgerWarehouse)&&(!from||String(r.created_at).slice(0,10)>=from)&&(!to||String(r.created_at).slice(0,10)<=to)))
    .filter(r=>module!=='products'||!category||r.category===category)
    .filter(r=>module!=='products'||!warehouse||locations.some(l=>String(l.product_id)===String(r.id)&&l.warehouse===warehouse))
    .map(r=>module==='products'&&warehouse?{...r,available:locations.filter(l=>String(l.product_id)===String(r.id)&&l.warehouse===warehouse).reduce((n,l)=>n+Number(l.available),0)}:r)
    .filter(r=>module!=='products'||!status||stockState(r)===status||(status==='Restock'&&!r.archived&&r.available<=r.threshold_qty));
  const cols=columns[module]||[];
  return <>
    <div className={"page-head head-"+module}><div className="module-title"><h1>{{suppliers:'Suppliers',forecast:'Demand Forecast',recommendations:'Restock Recommendations',automation:'Automation Rules',users:'Team & Permissions'}[module]||title}</h1><p>{({products:'Product catalog and available stock.',warehouses:'Choose a warehouse to see what’s stored there.',orders:'Track customer orders from confirmation to delivery.',suppliers:'Compare prices and choose who to buy from.',customers:'Customer relationships and purchase history.',procurement:'Order more stock from suppliers and record deliveries.',transfers:'Move stock from one warehouse to another.',recommendations:'Review what to buy before creating a draft purchase.',movements:'See what came in, what went out and why.',audit:'See who made changes and when.',automation:'Choose when to check for products running low.',users:'Add teammates and choose what they can do.'})[module]}</p></div>
    {['products','warehouses','orders','customers','suppliers','procurement','movements','transfers'].includes(module)&&<img className="module-photo" alt="" src={'/assets/'+(module==='warehouses'?'warehouse-interior.jpg':module==='products'?'inventory.webp':module+'.webp')}/>}
    {module==='audit'&&<Waves kind="audit"/>}
    <div className="actions"><button className="outline" aria-label="Refresh records" onClick={()=>setVersion(v=>v+1)}><RefreshCw size={16}/></button>{module==='products'&&user.role==='ADMIN'&&<button className="dark" onClick={()=>setDialog('product')}><Plus size={17}/> Add product</button>}{module==='orders'&&['ADMIN','SALES'].includes(user.role)&&<button className="dark" onClick={()=>setDialog('order')}><Plus size={17}/> Create order</button>}
    {module==='procurement'&&user.role==='ADMIN'&&<button className="dark" onClick={()=>setDialog('procurement')}>New purchase</button>}
    {module==='transfers'&&['ADMIN','WAREHOUSE'].includes(user.role)&&<button className="dark" onClick={()=>setDialog('transfers')}>Request transfer</button>}
    {module==='movements'&&['ADMIN','WAREHOUSE'].includes(user.role)&&<button className="dark" onClick={()=>setDialog('adjust')}>Adjust stock</button>}
    {['warehouses','suppliers','customers','users'].includes(module)&&user.role==='ADMIN'&&<button className="dark" onClick={()=>setDialog('directory')}>Add {module==='users'?'user':module.slice(0,-1)}</button>}
    {module==='suppliers'&&user.role==='ADMIN'&&<button className="outline" onClick={()=>setDialog('quote')}>Set quotation</button>}
    {module==='products'&&<details className="more-tools"><summary>More actions</summary><div><button className="outline" onClick={exportCsv}>Export CSV</button>
    <button className="outline" onClick={()=>setDialog('scan')}>Scan SKU</button>
    {module==='products'&&user.role==='ADMIN'&&<label className="outline csv-label">Import CSV<input type="file" accept=".csv,text/csv" onChange={e=>{readCsv(e.target.files[0]);e.target.value='';}}/></label>}</div></details>}
    {module==='recommendations'&&user.role==='ADMIN'&&<button className="dark" onClick={()=>action('/intelligence/scan')}>Run stock scan</button>}</div></div>
    {actionError&&<div className="action-error" role="alert">{actionError}<button onClick={()=>setActionError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
    {notice&&<div role="status" className="notice toast"><Check size={16}/> {notice}<button onClick={()=>setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}
    {module==='audit'&&<div className="sm-filter-row"><label>Person<select value={actor} onChange={e=>filterActor(e.target.value)}><option value="">Everyone</option>{[...new Set(rows?.map(r=>r.actor))].map(n=><option key={n} value={n}>{n.endsWith('@demo.invalid')?'Demo admin':n}</option>)}</select></label><label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" min={from} value={to} onChange={e=>setTo(e.target.value)}/></label></div>}
    {module==='movements'&&<div className="sm-filter-row sm-ledger-filters">
      <label>Product<select value={ledgerProduct} onChange={e=>setLedgerProduct(e.target.value)}><option value="">All products</option>{[...new Set((rows||[]).map(r=>r.product))].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Warehouse<select value={ledgerWarehouse} onChange={e=>setLedgerWarehouse(e.target.value)}><option value="">All warehouses</option>{[...new Set((rows||[]).map(r=>r.warehouse))].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" min={from||undefined} value={to} onChange={e=>setTo(e.target.value)}/></label>
      <button className="sm-button" onClick={()=>{setLedgerProduct('');setLedgerWarehouse('');setFrom('');setTo('');}}>Clear filters</button>
    </div>}
    {rows&&module!=='customers'&&<Supplement module={module}><DeskVisual module={module} rows={['movements','audit'].includes(module)?filtered:rows} user={user} open={setDetail}/></Supplement>}
    {module==='suppliers'&&<SupplierComparison key={version} admin={user.role==='ADMIN'}/>}
    {module==='warehouses'&&locationError&&<p className="sm-error">{locationError}<button onClick={()=>setVersion(v=>v+1)}>Retry</button></p>}
    {module==='automation'&&<AutomationSettings latest={rows?.[0]} run={()=>action('/intelligence/scan')}/>}

    <RecordSection module={module}><section className={"panel table-panel records-"+module}><div className="table-head"><div><h3>{{products:'Product catalog',orders:'Orders',users:'Team members',suppliers:'Supplier directory',movements:'Stock changes',automation:'Check history',recommendations:'Restock decisions'}[module]||title}</h3><small>{filtered.length} {filtered.length===1?'record':'records'}</small></div>{cols.includes('status')&&<select aria-label="Filter status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{[...new Set(rows?.map(r=>r.status))].map(s=><option value={s} key={s}>{label(s)}</option>)}</select>}<label className="search"><Search size={17}/><input aria-label="Search records" placeholder="Search records" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
    {module==='products'&&<details className="catalog-filters" open={undefined}><summary>Filters & view {status||category||warehouse?'· Active':''}</summary><div className="sm-filter-row">
      <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{[...new Set((rows||[]).map(r=>r.category))].map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Warehouse<select value={warehouse} disabled={!!locationError} onChange={e=>setWarehouse(e.target.value)}><option value="">All warehouses</option>{locationNames.map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Stock status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All stock</option>{['In stock','Low stock','Out of stock','Restock','Archived'].map(s=><option key={s}>{s}</option>)}</select></label><div className="sm-view-toggle"><button className={view==='grid'?'active':''} onClick={()=>setView('grid')}>Grid</button><button className={view==='table'?'active':''} onClick={()=>setView('table')}>Table</button></div>
      {locationError&&<small>Warehouse filter unavailable: {locationError}</small>}
    </div></details>}
    {error?<p className="error">{error} <button onClick={()=>setVersion(v=>v+1)}>Retry</button></p>:!rows?<div className="sm-skeleton lines" role="status" aria-label="Loading records"/>:module==='products'&&view==='grid'?<InventoryCatalog rows={filtered} Photo={ProductPhoto} open={setDetail}/>:!filtered.length?<div className="empty"><Boxes/><strong>{rows.length?'No matching records':'No records yet'}</strong><p>{rows.length?'Change your search or filters.':module==='movements'?'Receive a purchase or adjust stock to start your history.':module==='recommendations'?'Run a stock check to look for shortages.':'New records will appear here.'}</p></div>:<div className="table-scroll"><table><thead><tr>{cols.map(c=><th key={c}>{displayKey(c)||label(c)}</th>)}{['orders','procurement','transfers','recommendations'].includes(module)&&<th>Actions</th>}<th>Details</th></tr></thead><tbody>{filtered.map((r,i)=><tr key={r.id??i} onClick={e=>{if(!e.target.closest('button'))setDetail(r)}}>{cols.map(c=><td key={c} data-field={c} data-label={displayKey(c)||label(c)}>{c==='email'&&String(r.email).endsWith('@demo.invalid')?'Demo admin':c==='actor'&&r.actor.endsWith('@demo.invalid')?'Demo admin':c==='action'?describe(r.action):c==='delta_qty'?<span className={'pill '+(r[c]<0?'critical':'')}>{r[c]<0?'Removed ':'Added '}{Math.abs(r[c])}</span>:c==='lead_days'?r[c]+' days':['reliability','fulfillment'].includes(c)?(Number(r[c])?r[c]+'%':'No rating'):c==='name'&&module==='products'?<span className="item-name"><ProductPhoto name={r.name}/>{r.name}</span>:c==='warehouse'&&module==='products'?warehouse||locations.filter(l=>l.product_id===r.id&&l.quantity>0).map(l=>l.warehouse.replace(/ Distribution$/,'')).join(', ')||'—':c==='stock'?<span className={'pill '+(!r.available?'critical':r.available<=r.threshold_qty?'warn':'')}>{stockState(r)}</span>:c==='expected'?['REJECTED','RECEIVED'].includes(r.status)?'—':new Date(Date.parse(r.created_at)+r.lead_days*86400000).toLocaleDateString('en-GB')+' est.':c==='created_at'?String(r[c]).slice(0,16).replace('T',' '):c==='status'?<span className={'status '+(['PENDING_APPROVAL','REJECTED','CANCELLED'].includes(r[c])?'orange':'')}>{label(r[c])}</span>:['price','total','unit_cost'].includes(c)?money(r[c]):String(r[c]??'—')}</td>)}
      {module==='orders'&&<td><button className="textbtn" onClick={()=>download('invoice',r.id)}>Invoice PDF</button>{['ADMIN','SALES','WAREHOUSE'].includes(user.role) &&(nextOrder[r.status]||[]).map(s=><button className="textbtn" key={s} onClick={()=>action('/orders/'+r.id+'/status',{status:s})}>{actionName(s)}</button>)}</td>}
      {module==='procurement'&&<td data-label="Actions">{user.role!=='SUPPLIER'&&<button className="textbtn" onClick={()=>download('purchase',r.id)}>PDF</button>}{['ADMIN','WAREHOUSE','SUPPLIER'].includes(user.role)&&(user.role==='SUPPLIER'?(r.status==='SENT'?['ACCEPTED','REJECTED']:r.status==='ACCEPTED'?['IN_TRANSIT']:[]):(nextPurchase[r.status]||[])).filter(s=>user.role==='ADMIN'||!['APPROVED','REJECTED'].includes(s)||user.role==='SUPPLIER').map(s=><button className="textbtn" key={s} onClick={()=>action('/procurement/'+r.id+'/status',{status:s})}>{actionName(s)}</button>)}</td>}
      {module==='transfers'&&<td data-label="Actions">{['ADMIN','WAREHOUSE'].includes(user.role)&&(nextTransfer[r.status]||[]).filter(s=>user.role==='ADMIN'||s!=='APPROVED').map(s=><button className="textbtn" key={s} onClick={()=>action('/transfers/'+r.id+'/status',{status:s})}>{actionName(s)}</button>)}</td>}
      {module==='recommendations'&&<td data-label="Actions">{user.role==='ADMIN'&&r.status==='PENDING'&&['APPROVED','REJECTED'].map(s=><button className="textbtn" key={s} onClick={()=>action('/recommendations/'+r.id+'/status',{status:s})}>{s==='APPROVED'?'Approve draft':'Dismiss'}</button>)}</td>}
      <td data-label="Details"><button className="textbtn" onClick={()=>setDetail(r)}>Details</button></td>
    </tr>)}</tbody></table></div>}</section></RecordSection>
    <RecordDrawer locations={locations} record={detail} module={module} close={()=>setDetail(null)} actions={
      detail&&module==='products'?[{label:'Barcode / QR',run:()=>{setDetail(null);setDialog('label:'+detail.id);}},...(user.role==='ADMIN'&&!detail.archived?[{label:'Edit product',run:()=>{setDetail(null);setDialog('edit:'+detail.id);}},{label:'Archive product',run:()=>{setDetail(null);setDialog('archive:'+detail.id);}}]:[])]:
      detail&&module==='orders'?[{label:'Invoice PDF',run:()=>download('invoice',detail.id)},...(['ADMIN','SALES','WAREHOUSE'].includes(user.role)?(nextOrder[detail.status]||[]).map(s=>({label:actionName(s),run:()=>action('/orders/'+detail.id+'/status',{status:s})})):[])]:
      detail&&module==='procurement'&&user.role!=='SUPPLIER'?[{label:'Purchase PDF',run:()=>download('purchase',detail.id)},...(['ADMIN','WAREHOUSE'].includes(user.role)?(nextPurchase[detail.status]||[]).filter(s=>user.role==='ADMIN'||!['APPROVED','REJECTED'].includes(s)).map(s=>({label:actionName(s),run:()=>action('/procurement/'+detail.id+'/status',{status:s})})):[])]:
      detail&&module==='recommendations'&&user.role==='ADMIN'&&detail.status==='PENDING'?['APPROVED','REJECTED'].map(s=>({label:actionName(s),run:()=>action('/recommendations/'+detail.id+'/status',{status:s})})):
      detail&&module==='transfers'&&['ADMIN','WAREHOUSE'].includes(user.role)?(nextTransfer[detail.status]||[]).filter(s=>user.role==='ADMIN'||s!=='APPROVED').map(s=>({label:actionName(s),run:()=>action('/transfers/'+detail.id+'/status',{status:s})})):[]}/>
    {dialog==='product'&&<Modal title="Add product" close={()=>setDialog('')}><form onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));action('/products',{...f,cost:Number(f.cost),price:Number(f.price),threshold:Number(f.threshold)});}}>
      {['name','category','cost','price','threshold'].map(k=><label key={k}>{label(k)}{k==='threshold'&&<small>Minimum units to keep before buying more.</small>}<input name={k} required type={['cost','price','threshold'].includes(k)?'number':'text'} min="0" step={k==='threshold'?'1':'0.01'}/></label>)}<button className="dark full">Save product</button></form></Modal>}
    {dialog.startsWith('archive:')&&<Modal title="Archive product?" close={()=>setDialog('')}><p>Historical records will be retained.</p><button className="dark" onClick={()=>action('/products/'+dialog.split(':')[1]+'/archive')}>Archive product</button></Modal>}
    {dialog.startsWith('edit:')&&<Modal title="Edit product" close={()=>setDialog('')}><form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));action('/products/'+dialog.split(':')[1],{...f,cost:+f.cost,price:+f.price,threshold:+f.threshold},'put');}}>
      {['name','category','cost','price','threshold'].map(k=>{const p=rows.find(r=>String(r.id)===dialog.split(':')[1]);return <label key={k}>{label(k)}{k==="threshold"&&<small>Minimum units to keep before buying more.</small>}<input name={k} defaultValue={p?.[k==='threshold'?'threshold_qty':k]} type={['cost','price','threshold'].includes(k)?'number':'text'} min="0" step={k==='threshold'?'1':'0.01'} required/></label>})}<button className="dark full">Save changes</button></form></Modal>}
    {dialog==='order'&&<OrderForm Modal={Modal} close={()=>setDialog('')} save={body=>action('/orders',body)}/>}
    {['procurement','transfers'].includes(dialog)&&<RequestForm kind={dialog} close={()=>setDialog('')} save={body=>action('/'+dialog,body)}/>}
    {dialog==='adjust'&&<RequestForm kind="adjust" close={()=>setDialog('')} save={body=>action('/inventory/adjust',body)}/>}
    {dialog==='directory'&&<DirectoryForm kind={module} close={()=>setDialog('')} save={body=>action(module==='users'?'/users':'/directory/'+module,body)}/>}
    {dialog==='quote'&&<QuoteForm close={()=>setDialog('')} save={body=>action('/quotes',body)}/>}
    {dialog==='import'&&<Modal title="Import products" close={()=>setDialog('')}><p>Import {importItems.length} products with generated SKUs?</p><button className="dark full" onClick={()=>action('/products/import',{items:importItems})}>Confirm import</button></Modal>}
    {dialog.startsWith('label:')&&<ProductLabel product={rows.find(p=>String(p.id)===dialog.split(':')[1])} close={()=>setDialog('')}/>}
    {dialog==='scan'&&<ScanSku close={()=>setDialog('')} found={sku=>{setSearch(sku);setDialog('');}}/>}
  </>
}
function AutomationSettings({run,latest}){
  const [enabled,setEnabled]=useState(null),[error,setError]=useState('');
  useEffect(()=>{api.get('/intelligence/schedule').then(r=>setEnabled(r.data.enabled)).catch(e=>setError(errorText(e)));},[]);
  async function toggle(){try{await api.post('/intelligence/schedule',{enabled:!enabled});setEnabled(!enabled);setError('');}catch(e){setError(errorText(e));}}
  return <section className="panel insight comparison" style={{marginTop:16}}><div className="eyebrow light"><Zap size={15}/> {enabled===null?"Checking schedule":enabled?"Enabled":"Disabled"}</div><h3>Hourly stock check</h3><p>Last check · {latest?String(latest.created_at).slice(0,16).replace("T"," "):"No recorded checks"}</p><p>Check inventory and demand estimates every hour. New recommendations require administrator approval.</p>{error&&<p className="error">{error}</p>}<div className="actions"><button className="outline" disabled={enabled===null} onClick={toggle}>{enabled?'Pause schedule':'Enable schedule'}</button><button className="lime" onClick={run}>Run scan now</button></div></section>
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
function DirectoryForm({kind,close,save}){
  const [suppliers,setSuppliers]=useState([]);
  useEffect(()=>{if(kind==='users')api.get('/records/suppliers').then(r=>setSuppliers(r.data)).catch(()=>{});},[kind]);
  return <Modal title={'Add '+(kind==='users'?'user':kind.slice(0,-1))} close={close}><form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(kind==='users'){save({...f,supplierId:f.supplierId?+f.supplierId:null});}else save({name:f.name,detail:f.detail||'',number:+(f.number||1)});}}>
    <label>Name<input name="name" required/></label>{kind==='users'?<><label>Email<input name="email" type="email" required/></label><label>Initial password<input name="password" type="password" minLength={12} required/></label><label>Role<select name="role">{['SALES','WAREHOUSE','SUPPLIER','ADMIN'].map(r=><option key={r}>{r}</option>)}</select></label><label>Supplier assignment (for supplier role)<select name="supplierId"><option value="">None</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></>:<>
    <label>{kind==='warehouses'?'Location':'Email'}<input name="detail" type={kind==='warehouses'?'text':'email'} required/></label>{kind!=='customers'&&<label>{kind==='warehouses'?'Capacity':'Delivery time (days)'}<input name="number" type="number" min="1" required/></label>}</>}
    <button className="dark full">Save</button></form></Modal>
}
function QuoteForm({close,save}){
  const [lists,setLists]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all(['suppliers','products'].map(m=>api.get('/records/'+m))).then(r=>setLists(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  return <Modal title="Supplier quotation" close={close}>{error?<p className="error">{error}</p>:!lists?<div className="sm-skeleton" role="status"/>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));save(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));}}>
    {[['supplierId',lists[0]],['productId',lists[1]]].map(([k,items])=><label key={k}>{label(k)}<select name={k} required>{items.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>)}
    <label>Unit cost<input name="cost" type="number" min="0" step=".01" required/></label><label>Minimum quantity<input name="minimum" type="number" min="1" defaultValue="1" required/></label><button className="dark full">Save quotation</button></form>}</Modal>
}
function RequestForm({kind,close,save}){
  const [lists,setLists]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all(['suppliers','warehouses','products'].map(m=>api.get('/records/'+m))).then(r=>setLists(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  const fields=kind==='procurement'?[['supplierId',0],['warehouseId',1],['productId',2]]:kind==='adjust'?[['warehouseId',1],['productId',2]]:[['from',1],['to',1],['product',2]];
  return <Modal title={kind==='procurement'?'New purchase request':kind==='adjust'?'Adjust stock':'Request transfer'} close={close}>{error?<p className="error">{error}</p>:!lists?<div className="sm-skeleton" role="status"/>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(kind==='adjust'){save({warehouseId:+f.warehouseId,productId:+f.productId,delta:+f.quantity,reason:f.reason});return;}save(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));}}>
    {fields.map(([name,index])=><label key={name}>{label(name)}<select name={name} defaultValue={name==='to'?lists[1][1]?.id:name==='supplierId'?new URLSearchParams(location.search).get('supplier')||undefined:name==='productId'?new URLSearchParams(location.search).get('product')||undefined:undefined} required>{lists[index].filter(x=>!x.archived).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>)}
    <label>{kind==='adjust'?'Quantity change (+ or −)':'Quantity'}<input name="quantity" type="number" min={kind==='adjust'?undefined:1} defaultValue="1" required/></label>{kind==='adjust'&&<label>Reason<input name="reason" maxLength={100} required/></label>}<button className="dark full">Submit request</button></form>}</Modal>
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
function Profile({user}){
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  async function demo(){
    setBusy(true);
    try{
      if(user.demo){setToken(sessionStorage.getItem('stockmind.owner'));sessionStorage.removeItem('stockmind.owner')}
      else {
        const {data}=await api.post('/auth/demo');
        sessionStorage.setItem('stockmind.owner',getToken());setToken(data.token)
      }
      location.assign('/app/overview');
    }catch(e){setMessage(errorText(e));setBusy(false)}
  }
  const [confirm,ask]=useState(false);
  async function reset(){
    setBusy(true);
    try{await api.post('/auth/demo/reset',{confirm:true});location.assign('/app/overview')}
    catch(e){setMessage(errorText(e));ask(false);setBusy(false)}
  }
  return <section className="sm-panel profile-settings"><h1>{user.name}</h1><p>{user.demo?'Fictional demo':user.email} · {user.role}</p>
    {user.role==='ADMIN'&&<><hr/><h3>Demo workspace · Northstar Electronics</h3><p>Explore a private fictional business. Your practice orders and stock changes stay in this demo.</p>
    <button className="dark" disabled={busy} onClick={demo}>{busy?'Switching workspace…':user.demo?'Exit demo':'Open demo workspace'}</button>{user.demo&&sessionStorage.getItem('stockmind.owner')&&<button className="outline" disabled={busy} onClick={()=>ask(true)}>Reset demo</button>}
    {confirm&&<Modal title="Reset this demo?" close={()=>!busy&&ask(false)}><p>This permanently replaces this demo’s orders, products, history and settings with new fictional records. Your regular workspace and team logins stay unchanged.</p><button className="outline" disabled={busy} onClick={()=>ask(false)}>Cancel</button><button disabled={busy} className="dark" onClick={reset}>{busy?'Restoring…':'Reset fictional data'}</button></Modal>}{message&&<p role="alert">{message}</p>}</>}
  </section>
}
function Workspace({user,logout}){
  const {module='overview'}=useParams();
  const visible=modules.filter(m=>user.role==='SUPPLIER'?m[0]==='procurement':!['audit','users','automation'].includes(m[0])||user.role==='ADMIN');
  if(user.role==='SUPPLIER'&&module!=='procurement')return <Navigate to="/app/procurement" replace/>;
  if(!visible.some(m=>m[0]===module))return <Navigate to="/app/overview" replace/>;
  return <WorkspaceFrame modules={modules} visible={visible} module={module} user={user} logout={logout} notifications={user.role!=='SUPPLIER'?<NotificationBell/>:null}>
    <React.Suspense fallback={<div className="sm-skeleton"/>}>{module==='settings'?<Profile user={user}/>:module==='overview'?<Dashboard user={user}/>:module==='forecast'?<DemandDesk/>:module==='copilot'?<CopilotDesk/>:<ModulePage module={module} user={user}/>}</React.Suspense>
  </WorkspaceFrame>;
}
function App(){
  const [sessionError,setSessionError]=useState(''),[user,setUser]=useState(null),[login,setLogin]=useState(false),[checking,setChecking]=useState(!!getToken()); const navigate=useNavigate();
  useEffect(()=>{if(!getToken())return;api.get('/auth/me').then(({data})=>setUser(data)).catch(e=>{if(e.response?.status===401)setToken(null);else setSessionError(errorText(e))}).finally(()=>setChecking(false));},[]);
  useEffect(()=>{const expired=()=>{setUser(null);navigate('/');};window.addEventListener('stockmind-session-expired',expired);return()=>window.removeEventListener('stockmind-session-expired',expired);},[navigate]);
  function success(data){setUser(data);setLogin(false);navigate(data.role==='SUPPLIER'?'/app/procurement':'/app/overview');}
  function logout(){sessionStorage.removeItem("stockmind.owner");setToken(null);setUser(null);navigate('/');}
  if(sessionError)return <section className="sm-panel"><p>{sessionError}</p><button className="dark" onClick={()=>location.reload()}>Retry connection</button></section>;
  if(checking)return <section className="sm-panel"><p>Connecting to StockMind… The server may be waking up.</p><div className="sm-skeleton"/></section>;
  return <><Routes><Route path="/" element={<Landing open={()=>user?navigate(user.role==='SUPPLIER'?'/app/procurement':'/app/overview'):setLogin(true)}/>}/><Route path="/app/:module" element={user?<Workspace user={user} logout={logout}/>:<Landing open={()=>setLogin(true)}/>}/><Route path="*" element={<Navigate to="/"/>}/></Routes>{login&&<Login close={()=>setLogin(false)} success={success}/>}</>
}
createRoot(document.getElementById('root')).render(<BrowserRouter><MotionConfig reducedMotion="user"><App/></MotionConfig></BrowserRouter>);
