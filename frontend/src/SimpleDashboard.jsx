import React from 'react';
import {Link} from 'react-router-dom';
import {Activity,ArrowRight,Boxes,Package,Plus,ShoppingBag,Truck} from 'lucide-react';
import {Metrics,RevenueChart,money} from './DeskVisuals';

export function SimpleDashboard({user,data:d,Photo}){
  const available=d.warehouses.reduce((n,w)=>n+Number(w.available||0),0);
  const pending=d.orderStages.filter(s=>['CONFIRMED','PROCESSING'].includes(s.status)).reduce((n,s)=>n+Number(s.count),0);
  return <>
    <section className="simple-hero">
      <div><small>{user.demo?'DEMO WORKSPACE':'YOUR WORKSPACE'}</small>
        <h1>Dashboard</h1><p>Welcome, {user.name?.split(' ')[0]}. Here’s your stock at a glance.</p>
        <div className="simple-hero-actions">
          {user.role==='ADMIN'&&<Link to="/app/products?new=product"><Plus size={16}/> Add product</Link>}
          {['ADMIN','SALES'].includes(user.role)&&<Link to="/app/orders?new=order"><ShoppingBag size={16}/> Create order</Link>}
          <Link to="/app/copilot"><Activity size={16}/> Restock</Link>
        </div>
      </div>
    </section>
    <Metrics items={[[ 'Total products',d.productCount,Boxes,'#2563eb'],['Available stock',available,Package,'#0d9488'],['Low stock',d.lowStock,Activity,'#d97706'],['Pending orders',pending,Truck,'#6366f1']]}/>
    <div className="simple-dashboard-grid">
      <section className="sm-panel"><div className="simple-section-head"><h2>Sales</h2><span>Last 30 days</span></div>
        {d.sales.length?<RevenueChart data={d.sales}/>:<p className="simple-empty">Sales appear here when orders ship.</p>}
      </section>
      <section className="sm-panel"><div className="simple-section-head"><h2>Products to restock</h2><Link to="/app/copilot">Review <ArrowRight size={14}/></Link></div>
        {d.attention.length?d.attention.slice(0,4).map(p=><div className="simple-list-row" key={p.id}><Photo name={p.name}/><strong>{p.name}</strong><span>{p.available} left</span></div>):<p className="simple-empty">No products are running low.</p>}
      </section>
      <section className="sm-panel simple-orders"><div className="simple-section-head"><h2>Recent orders</h2><Link to="/app/orders">View orders <ArrowRight size={14}/></Link></div>
        {d.recent.length?d.recent.map(o=><div className="simple-list-row" key={o.id}><strong>#{o.id} · {o.name}</strong><span>{String(o.status).toLowerCase()}</span><b>{money(o.total)}</b></div>):<p className="simple-empty">Your orders will appear here.</p>}
      </section>
    </div>
    {!user.demo&&user.role==='ADMIN'&&!d.productCount&&<p className="simple-start">New here? <Link to="/app/settings">Open a demo workspace</Link> to explore sample data.</p>}
  </>;
}
