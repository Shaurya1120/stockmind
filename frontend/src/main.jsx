import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,Navigate,useNavigate,useParams} from 'react-router-dom';
import {MotionConfig,motion} from 'framer-motion';
import {ArrowDownRight,ArrowRight,Boxes,ChevronRight,Layers3,Package,Sparkles,Waypoints,X} from 'lucide-react';
import {api,setToken,getToken,errorText,backendConfigured} from './api';
import {WorkspaceFrame} from './WorkspaceFrame';
const SimpleDashboard=React.lazy(()=>import('./SimpleDashboard').then(m=>({default:m.SimpleDashboard})));
const SimpleModulePage=React.lazy(()=>import('./SimpleModulePage').then(m=>({default:m.SimpleModulePage})));
const CopilotDesk=React.lazy(()=>import('./IntelligenceDesks').then(m=>({default:m.CopilotDesk})));
import './style.css';
import './desks.css';


import '@fontsource-variable/inter';
import './workspace.css';
import './experience.css';
import './clarity.css';
import './simple.css';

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
    <header className="topbar"><Link to="/" className="plain"><Brand/></Link><nav><a href="#platform">Platform</a></nav><button className="outline" onClick={open}>Sign in <ArrowRight size={16}/></button></header>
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
    <footer><Brand/><span>Inventory and supply management</span></footer>
  </div>
}
function Modal({title,children,close,error}){return <div className={'overlay '+(['Add product','Edit product','Create order','Review order'].includes(title)?'form-drawer':'')} onMouseDown={close}><motion.div role="dialog" aria-modal="true" aria-label={title} className="modal" onMouseDown={e=>e.stopPropagation()} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><div className="modal-head"><h2>{title}</h2><button className="iconbtn" onClick={close} aria-label="Close"><X size={19}/></button></div>{error&&<p role="alert" className="error">{error}</p>}{children}</motion.div></div>}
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
  return <SimpleDashboard user={user} Photo={ProductPhoto} data={data}/>;
}
const columns={
  products:['name','sku','category','available','warehouse','price','stock'],warehouses:['name','location','used','capacity'],
  orders:['id','customer','warehouse','total','status','created_at'],suppliers:['name','lead_days','reliability','email'],
  procurement:['id','product','supplier','quantity','total','status'],transfers:['id','product','origin','destination','quantity','status'],
  recommendations:['product','supplier','quantity','status','created_at'],movements:['product','warehouse','delta_qty','reason','created_at'],audit:['actor','action','created_at'],customers:['name','email'],users:['name','email','role'],automation:['trigger_type','recommendations_created','created_at']
};
function ProductPhoto({name=''}) {
  const types=['Wireless Headphones','USB-C Dock','Mechanical Keyboard','Portable SSD','Studio Monitor','Power Bank','Wireless Mouse','HD Webcam','Earphones','Router','Camera','Laptop','Tablet','Smartwatch','Bluetooth Speaker','Microphone'];
  const i=types.findIndex(t=>name.startsWith(t));
  return i<0?<span className="mini-icon"><Package size={18}/></span>:<span className="product-photo" role="img" aria-label={name} style={{backgroundPosition:`${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%`}}/>;
}
function label(s){return ({sku:'Product code (SKU)',threshold:'Reorder level',cost:'Cost per unit',price:'Selling price',fulfillment:'Successful supply rate',delta_qty:'Stock change',created_at:'Date',trigger_type:'Started by',recommendations_created:'Suggestions created',id:'ID',productId:'Product',supplierId:'Supplier',warehouseId:'Warehouse',PENDING_APPROVAL:'Draft',lead_days:'Delivery time'})[s]||s.toLowerCase().replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());}
function DirectoryForm({kind,close,save,saveError}){
  const [suppliers,setSuppliers]=useState([]);
  useEffect(()=>{if(kind==='users')api.get('/records/suppliers').then(r=>setSuppliers(r.data)).catch(()=>{});},[kind]);
  return <Modal title={'Add '+(kind==='users'?'user':kind.slice(0,-1))} close={close} error={saveError}><form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(kind==='users'){save({...f,supplierId:f.supplierId?+f.supplierId:null});}else save({name:f.name,detail:f.detail||'',number:+(f.number||1)});}}>
    <label>Name<input name="name" required/></label>{kind==='users'?<><label>Email<input name="email" type="email" required/></label><label>Initial password<input name="password" type="password" minLength={12} required/></label><label>Role<select name="role">{['SALES','WAREHOUSE','SUPPLIER','ADMIN'].map(r=><option key={r}>{r}</option>)}</select></label><label>Supplier assignment (for supplier role)<select name="supplierId"><option value="">None</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></>:<>
    <label>{kind==='warehouses'?'Location':'Email'}<input name="detail" type={kind==='warehouses'?'text':'email'} required/></label>{kind!=='customers'&&<label>{kind==='warehouses'?'Capacity':'Delivery time (days)'}<input name="number" type="number" min="1" required/></label>}</>}
    <button className="dark full">Save</button></form></Modal>
}
function QuoteForm({close,save,saveError}){
  const [lists,setLists]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all(['suppliers','products'].map(m=>api.get('/records/'+m))).then(r=>setLists(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  return <Modal title="Supplier quotation" close={close} error={saveError}>{error?<p className="error">{error}</p>:!lists?<div className="sm-skeleton" role="status"/>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));save(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));}}>
    {[['supplierId',lists[0]],['productId',lists[1]]].map(([k,items])=><label key={k}>{label(k)}<select name={k} required>{items.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>)}
    <label>Unit cost<input name="cost" type="number" min="0" step=".01" required/></label><label>Minimum quantity<input name="minimum" type="number" min="1" defaultValue="1" required/></label><button className="dark full">Save quotation</button></form>}</Modal>
}
function RequestForm({kind,close,save,saveError}){
  const [lists,setLists]=useState(null),[error,setError]=useState('');
  useEffect(()=>{Promise.all(['suppliers','warehouses','products'].map(m=>api.get('/records/'+m))).then(r=>setLists(r.map(x=>x.data))).catch(e=>setError(errorText(e)));},[]);
  const fields=kind==='procurement'?[['supplierId',0],['warehouseId',1],['productId',2]]:kind==='adjust'?[['warehouseId',1],['productId',2]]:[['from',1],['to',1],['product',2]];
  return <Modal title={kind==='procurement'?'Buy stock':kind==='adjust'?'Adjust stock':'Request transfer'} close={close} error={saveError}>{error?<p className="error">{error}</p>:!lists?<div className="sm-skeleton" role="status"/>:<form onSubmit={e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(kind==='adjust'){save({warehouseId:+f.warehouseId,productId:+f.productId,delta:+f.quantity,reason:f.reason});return;}save(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v])));}}>
    {fields.map(([name,index])=><label key={name}>{label(name)}<select name={name} defaultValue={name==='to'?lists[1][1]?.id:name==='supplierId'?new URLSearchParams(location.search).get('supplier')||undefined:name==='productId'?new URLSearchParams(location.search).get('product')||undefined:undefined} required>{lists[index].filter(x=>!x.archived).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>)}
    <label>{kind==='adjust'?'Quantity change (+ or −)':'Quantity'}<input name="quantity" type="number" min={kind==='adjust'?undefined:1} defaultValue="1" required/></label>{kind==='adjust'&&<label>Reason<input name="reason" maxLength={100} required/></label>}<button className="dark full">Submit request</button></form>}</Modal>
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
  const legacy={warehouses:['products','warehouses'],customers:['orders','customers'],procurement:['suppliers','procurement'],transfers:['products','warehouses'],movements:['products','products'],forecast:['copilot','copilot'],recommendations:['copilot','copilot'],automation:['copilot','copilot'],audit:['overview','overview'],users:['settings','settings']};
  if(legacy[module]){
    const [page,tab]=legacy[module],params=new URLSearchParams(location.search);
    if(tab!==page)params.set('tab',tab);
    return <Navigate to={'/app/'+page+(params.size?'?'+params:'')} replace/>;
  }
  const pages=['overview','products','orders','suppliers','copilot','settings'];
  if(!pages.includes(module))return <Navigate to="/app/overview" replace/>;
  if(user.role==='SUPPLIER'&&!['suppliers','settings'].includes(module))return <Navigate to="/app/suppliers?tab=procurement" replace/>;
  const requested=new URLSearchParams(location.search).get('tab');
  const validTabs={products:['warehouses'],orders:['customers'],suppliers:['procurement']};
  const tab=user.role==='SUPPLIER'&&module==='suppliers'?'procurement':validTabs[module]?.includes(requested)?requested:module;
  return <WorkspaceFrame module={module} tab={tab} user={user} logout={logout}>
    <React.Suspense fallback={<div className="sm-skeleton"/>}>{module==='settings'?<Profile user={user}/>:module==='overview'?<Dashboard user={user}/>:module==='copilot'?<CopilotDesk user={user}/>:<SimpleModulePage key={tab} module={tab} user={user} Photo={ProductPhoto} Modal={Modal} DirectoryForm={DirectoryForm} QuoteForm={QuoteForm} RequestForm={RequestForm}/>}</React.Suspense>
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
