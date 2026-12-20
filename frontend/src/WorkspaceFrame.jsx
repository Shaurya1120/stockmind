import React,{useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {AnimatePresence,motion} from 'framer-motion';
import {ChevronRight,Command,Layers3,LogOut,Menu,PanelLeftClose,PanelLeftOpen,Search,ShieldCheck,X} from 'lucide-react';
import {api} from './api';

const groups=[
  ['Overview',['overview']],
  ['Operations',['products','warehouses','orders','suppliers','procurement']],
  ['Smart intelligence',['forecast','copilot']],
  ['Management',['settings']]
];
const sections={
  warehouses:{warehouses:'Warehouse Overview',transfers:'Stock Transfers'},
  orders:{orders:'Orders',customers:'Customers'},
  suppliers:{suppliers:'Suppliers',procurement:'Purchase Orders'},
  forecast:{forecast:'Demand Forecast',recommendations:'Restock Recommendations',automation:'Automation Rules'},
  settings:{settings:'Profile',users:'Team & Permissions',audit:'Activity History',movements:'Stock Ledger'}
};

export function WorkspaceFrame({modules,visible,module,user,logout,notifications,children}){
  const [collapsed,setCollapsed]=useState(false),[mobile,setMobile]=useState(false);
  const [palette,setPalette]=useState(false),[query,setQuery]=useState('');
  const [connection,setConnection]=useState('checking');
  const input=useRef(null),navigate=useNavigate();
  useEffect(()=>{
    let active=true;
    const check=()=>api.get('/health',{timeout:15000}).then(()=>active&&setConnection('online')).catch(e=>active&&setConnection(e.response?.status===503?'database':'offline'));
    check();const timer=setInterval(check,60000);
    return()=>{active=false;clearInterval(timer);};
  },[]);
  useEffect(()=>{
    const handler=e=>{
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(p=>!p);setQuery('');}
      if(e.key==='Escape'){setPalette(false);setMobile(false);}
    };
    window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);
  },[]);
  useEffect(()=>{if(palette)input.current?.focus();},[palette]);
  const allowed=new Set(visible.map(m=>m[0]));
  const parent=Object.keys(sections).find(key=>Object.hasOwn(sections[key],module))||module;
  const tabs=Object.entries(sections[parent]||{}).filter(([k])=>allowed.has(k));
  const current=modules.find(m=>m[0]===parent);
  const matches=visible.filter(m=>m[1].toLowerCase().includes(query.toLowerCase()));
  const openPage=key=>{navigate('/app/'+key);setPalette(false);setMobile(false);setQuery('');};
  return <div className={'sm-shell '+(collapsed?'sm-collapsed':'')}>
    {mobile&&<button className="sm-scrim" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className={'sm-sidebar '+(mobile?'sm-mobile-open':'')}>
      <Link to="/" className="sm-brand" aria-label="StockMind home"><span className="sm-logo"><Layers3 size={23}/></span><span className="sm-brand-text">StockMind <b>AI</b></span></Link>
      <div className="sm-workspace-label"><span className="sm-workspace-icon"><ShieldCheck size={17}/></span><span className="sm-nav-text"><strong>{user.demo?'Northstar Electronics':'Workspace'}</strong><small>{user.demo?'Fictional demo':'Inventory management'}</small></span></div>
      <nav className="sm-nav" aria-label="Workspace navigation">
        {groups.map(([title,keys])=>{
          const items=keys.filter(k=>k!=="procurement"||user.role==="SUPPLIER").map(k=>modules.find(m=>m[0]===k)).filter(m=>m&&allowed.has(m[0]));
          return items.length>0&&<div className="sm-nav-group" key={title}><div className="sm-group-title">{title}</div>
            {items.map(([key,name,Icon])=><button key={key} title={collapsed?name:undefined} className={'sm-nav-link '+((parent===key||user.role==="SUPPLIER")?'active':'')} aria-current={(parent===key||user.role==="SUPPLIER")?'page':undefined} onClick={()=>openPage(key)}><Icon size={18} strokeWidth={1.8}/><span className="sm-nav-text">{name}</span></button>)}
          </div>;
        })}
      </nav>
      <div className="sm-profile"><span className="sm-avatar">{user.name?.[0]||'U'}</span><span className="sm-nav-text"><strong>{user.name}</strong><small>{user.role}</small></span><button title="Sign out" aria-label="Sign out" onClick={logout}><LogOut size={17}/></button></div>
      <button className="sm-collapse" onClick={()=>setCollapsed(c=>!c)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'}>{collapsed?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}<span className="sm-nav-text">Collapse sidebar</span></button>
    </aside>
    <main className="sm-main">
      <header className="sm-topbar">
        <button className="sm-mobile-toggle" onClick={()=>setMobile(true)} aria-label="Open navigation"><Menu size={21}/></button>
        <div className="sm-crumb"><span>{user.demo?'Fictional demo':'Workspace'}</span><ChevronRight size={14}/><strong>{user.demo&&<span className='demo-mobile'>Demo · </span>}{current?.[1]}</strong></div>
        <div className="sm-top-actions">
          <button className="sm-search-trigger" onClick={()=>{setQuery('');setPalette(true);}}><Search size={16}/><span>Search workspace</span><kbd>⌘ K</kbd></button>
          <span className={'sm-connection '+connection}><i/>{connection==='online'?'API online':connection==='checking'?'Connecting':connection==='database'?'Database unavailable':'API unreachable'}</span>
          {notifications}
        </div>
      </header>
      <div className="sm-content"><AnimatePresence mode="wait"><motion.div key={module} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.16}}>{tabs.length>1&&<div className="section-tabs">{tabs.map(([key,label])=><Link key={key} aria-current={key===module?'page':undefined} to={'/app/'+key}>{label}</Link>)}</div>}{children}</motion.div></AnimatePresence></div>
    </main>
    <AnimatePresence>{palette&&<motion.div className="sm-palette-back" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={()=>setPalette(false)}>
      <motion.div role="dialog" aria-modal="true" aria-label="Search workspace" className="sm-palette" initial={{y:-8}} animate={{y:0}} onMouseDown={e=>e.stopPropagation()}>
        <div><Search size={19}/><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search pages…" onKeyDown={e=>{if(e.key==='Enter'&&matches[0])openPage(matches[0][0]);}}/><button onClick={()=>setPalette(false)} aria-label="Close search"><X size={18}/></button></div>
        <section>{matches.length?matches.map(([key,name,Icon])=><button key={key} onClick={()=>openPage(key)}><Icon size={17}/>{name}<ChevronRight size={15}/></button>):<p>No matching pages.</p>}</section>
        <footer><Command size={13}/> K to open · Esc to close</footer>
      </motion.div>
    </motion.div>}</AnimatePresence>
  </div>;
}
