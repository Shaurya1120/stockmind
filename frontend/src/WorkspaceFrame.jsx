import React,{useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {motion,AnimatePresence} from 'framer-motion';
import {Boxes,Factory,LayoutDashboard,LogOut,Menu,PackageCheck,Settings,Sparkles,Layers3,X} from 'lucide-react';

const pages=[
  ['overview','Dashboard',LayoutDashboard],
  ['products','Products & Stock',Boxes],
  ['orders','Orders',PackageCheck],
  ['suppliers','Suppliers & Purchases',Factory],
  ['copilot','AI Assistant',Sparkles]
];
const tabs={
  products:[['products','Products'],['warehouses','Warehouses']],
  orders:[['orders','Orders'],['customers','Customers']],
  suppliers:[['suppliers','Suppliers'],['procurement','Purchases']]
};
export function WorkspaceFrame({module,tab,user,logout,children}){
  const [mobile,setMobile]=useState(false),location=useLocation();
  const visible=user.role==='SUPPLIER'?pages.filter(p=>p[0]==='suppliers'):pages;
  const current=visible.find(p=>p[0]===module)?.[1]||'Account';
  const subpages=(tabs[module]||[]).filter(([key])=>user.role!=='SUPPLIER'||key==='procurement');
  useEffect(()=>{setMobile(false)},[location.pathname,location.search]);
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape')setMobile(false)};
    window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);
  },[]);
  return <div className="sm-shell simple-shell">
    {mobile&&<button className="sm-scrim" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className={'sm-sidebar '+(mobile?'sm-mobile-open':'')}>
      <Link to="/" className="sm-brand"><span className="sm-logo"><Layers3 size={23}/></span><span>StockMind <b>AI</b></span></Link>
      <div className="sm-workspace-label"><span className="sm-workspace-icon"><Boxes size={17}/></span><span><strong>{user.demo?'Northstar Electronics':'Workspace'}</strong><small>{user.demo?'Fictional demo':'Inventory management'}</small></span></div>
      <nav className="sm-nav" aria-label="Main navigation">
        {visible.map(([key,name,Icon])=><Link key={key} to={'/app/'+key+(key==='suppliers'&&user.role==='SUPPLIER'?'?tab=procurement':'')} className={'sm-nav-link '+(module===key?'active':'')} aria-current={module===key?'page':undefined}><Icon size={19}/><span>{name}</span></Link>)}
      </nav>
      <div className="sm-profile"><span className="sm-avatar">{user.name?.[0]||'U'}</span><span className="sm-nav-text"><strong>{user.name}</strong><small>{user.role}</small></span><button title="Sign out" aria-label="Sign out" onClick={logout}><LogOut size={17}/></button></div>
      <Link to="/app/settings" className={'sm-nav-link account-link '+(module==='settings'?'active':'')}><Settings size={18}/> Account settings</Link>
    </aside>
    <main className="sm-main">
      <header className="sm-topbar"><button className="sm-mobile-toggle" onClick={()=>setMobile(true)} aria-label="Open navigation">{mobile?<X size={20}/>:<Menu size={20}/>}</button>
        <div className="sm-crumb"><span>{user.demo?'Fictional demo':'Workspace'}</span><strong>{current}</strong></div>
      </header>
      <div className="sm-content">
        {subpages.length>1&&<div className="section-tabs">{subpages.map(([key,label])=><Link key={key} aria-current={key===tab?'page':undefined} to={'/app/'+module+(key===module?'':'?tab='+key)}>{label}</Link>)}</div>}
        <AnimatePresence mode="wait"><motion.div key={module+':'+tab} initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.16}}>{children}</motion.div></AnimatePresence>
      </div>
    </main>
  </div>;
}
