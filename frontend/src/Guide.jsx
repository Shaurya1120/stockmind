import React from 'react';
import {Link} from 'react-router-dom';
import {Warehouse,Boxes,ShoppingCart,Truck,ChartLine,Plus,ArrowUpRight} from 'lucide-react';

export const stockState=p=>p.archived?'Archived':+p.available===0?'Out of stock':p.available<=p.threshold_qty?'Low stock':'In stock';
export const displayKey=k=>({sku:'Product code (SKU)',threshold_qty:'Reorder level',lead_days:'Delivery time',fulfillment:'Successful supply rate',used:'Units stored',delta_qty:'Stock change',created_at:'Date',unit_cost:'Cost per unit',min_qty:'Minimum order',actor:'Person',price:'Selling price',trigger_type:'Started by',recommendations_created:'Suggestions created',product_id:'Product ID',last_order_at:'Last order',order_count:'Orders',purchase_value:'Purchase value'})[k];
export const describe=s=>String(s).replace(/Created (warehouses|customers|suppliers):/,'Added $1 ·').replace('Purchase #','Purchase order #').replace(/\b[A-Z_]{3,}\b/g,x=>x.toLowerCase().replaceAll('_',' '));

export function QuickStart({data,user}){
  const admin=user.role==='ADMIN';
  return <>
    <div className="quick-links">
      {admin&&<Link to="/app/products?new=product"><Plus/>Add product</Link>}
      {['SALES','ADMIN'].includes(user.role)&&<Link to="/app/orders?new=order"><ShoppingCart/>Create order</Link>}
      <Link to="/app/forecast"><ChartLine/>Plan restocking</Link>
      <Link to="/app/products?stock=Restock">{data.lowStock} running low <ArrowUpRight/></Link>
    </div>
    {!user.demo&&admin&&(!data.productCount||!data.warehouses.length||!data.suppliers||!data.recent.length)&&
      <section className="sm-panel starter"><div className="sm-panel-head"><h3>Set up your first order</h3><Link className="sm-inline" to="/app/settings">Try the fictional demo →</Link></div>
      <div>{[[Warehouse,'Add a warehouse','warehouses',data.warehouses.length],[Boxes,'Add products','products',data.productCount],[Truck,'Add suppliers','suppliers',data.suppliers],[ShoppingCart,'Create an order','orders',data.recent.length],[ChartLine,'Explore forecasts','forecast',data.sales.length]].map(([Icon,name,path,done],i)=>
        <Link key={path} to={'/app/'+path}><Icon size={18}/>{done?'✓ ':i+1+'. '}{name}</Link>)}</div>
        <p>Before your first order, <Link to="/app/customers">add a customer</Link> and <Link to="/app/movements">record opening stock</Link>.</p>
      </section>}
  </>
}

export function Waves({kind}){
  return <svg className={'art '+kind} viewBox="0 0 280 100" fill="none" aria-hidden="true">
    {kind==='ai'?Array.from({length:23},(_,i)=><path key={i} d={'M0 50 C60 '+(i*6-20)+' 90 '+(i*4)+' 140 50 S220 '+(4*i-5)+' 280 50'} stroke={i%3===0?'#0d9488':'#6366f1'} strokeWidth="1.3" opacity=".75"/>):
    kind==='audit'?[0,1,2].map(i=><g key={i} transform={'translate('+(i*70+32)+' '+(i%2?35:10)+')'}><rect width="62" height="52" rx="10" fill="#edf3ff" stroke="#b4c9eb"/><circle cx="15" cy="16" r="5" fill={i===1?'#0d9488':'#6366f1'}/><path d="M26 16H50M12 29H50M12 39H38" stroke="#8ba6d1" strokeWidth="3"/></g>):
    <g stroke="#0d9488" strokeWidth="3"><path d="M5 80H278" stroke="#c0d5eb"/><path d="M10 72L58 56L91 65L121 30L155 45"/><path d="M155 45L197 27L231 38L270 11" strokeDasharray="6 5" stroke="#6366f1"/></g>}
  </svg>
}