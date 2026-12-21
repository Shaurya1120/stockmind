import React,{useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Boxes,Plus} from 'lucide-react';
import {api,errorText} from './api';
import {DeskVisual,InventoryCatalog,RecordDrawer,money} from './DeskVisuals';
import {SupplierComparison,OrderForm} from './Buying';

const orderSteps={CONFIRMED:['PROCESSING','CANCELLED'],PROCESSING:['SHIPPED','CANCELLED'],SHIPPED:['DELIVERED']};
const names={PROCESSING:'Start processing',SHIPPED:'Mark shipped',DELIVERED:'Mark delivered',CANCELLED:'Cancel order',APPROVED:'Approve',REJECTED:'Reject',SENT:'Mark sent',ACCEPTED:'Accept',IN_TRANSIT:'Mark in transit',RECEIVED:'Receive stock'};
const titles={products:'Products & Stock',warehouses:'Warehouses',orders:'Orders',customers:'Customers',suppliers:'Suppliers & Purchases',procurement:'Purchases'};
const descriptions={products:'See what you have and where it is stored.',warehouses:'See stock and space at each location.',orders:'Track customer orders from start to delivery.',customers:'View your customers and their orders.',suppliers:'Compare suppliers and buy more stock.',procurement:'Track stock you have ordered from suppliers.'};
const columns={orders:['id','customer','warehouse','total','status','created_at'],customers:['name','email'],suppliers:['name','lead_days','reliability','email'],procurement:['id','product','supplier','quantity','total','status']};
const headings={id:'ID',customer:'Customer',warehouse:'Warehouse',total:'Total',status:'Status',created_at:'Date',name:'Name',email:'Email',lead_days:'Delivery time',reliability:'Reliability',product:'Product',supplier:'Supplier',quantity:'Quantity'};
function cell(key,value){
  if(key==='total')return money(value);
  if(key==='lead_days')return value+' days';
  if(key==='reliability')return value+'%';
  if(key==='status')return value==='PENDING_APPROVAL'?'Waiting for stock':String(value).toLowerCase().replaceAll('_',' ');
  if(key==='created_at')return String(value||'').slice(0,10);
  return String(value??'—');
}

export function SimpleModulePage({module,user,Photo,Modal,DirectoryForm,QuoteForm,RequestForm}){
  const navigate=useNavigate(),params=new URLSearchParams(location.search);
  const initial=params.get('new');
  const [dialog,setDialog]=useState(()=>initial==='product'&&user.role==='ADMIN'?'product':initial==='order'&&['ADMIN','SALES'].includes(user.role)?'order':initial==='procurement'&&user.role==='ADMIN'?'procurement':'');
  const [rows,setRows]=useState(null),[locations,setLocations]=useState([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[version,refresh]=useState(0);
  const [saveError,setSaveError]=useState('');
  const [search,setSearch]=useState(''),[stock,setStock]=useState(params.get('stock')||''),[warehouse,setWarehouse]=useState(''),[detail,setDetail]=useState(null),[busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;setError('');setRows(null);
    api.get('/records/'+module).then(r=>live&&setRows(r.data)).catch(e=>live&&setError(errorText(e)));
    if(['products','warehouses'].includes(module))api.get('/inventory/by-warehouse').then(r=>live&&setLocations(r.data)).catch(e=>live&&setError(errorText(e)));
    return()=>{live=false};
  },[module,version]);
  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(t)},[notice]);
  function close(){
    setDialog('');setDetail(null);setSaveError('');
    if(params.has('new')){params.delete('new');navigate(location.pathname+(params.size?'?'+params:''),{replace:true});}
  }
  async function save(path,body,method='post'){
    if(busy)return true;
    setBusy(true);setSaveError('');
    try{await api[method](path,body);close();setNotice('Saved successfully.');refresh(v=>v+1);return false;}
    catch(e){setSaveError(errorText(e));return true;}finally{setBusy(false);}
  }
  const filtered=(rows||[]).filter(r=>{
    if(module==='products'){
      if(r.archived)return false;
      const available=warehouse?locations.filter(l=>String(l.product_id)===String(r.id)&&l.warehouse===warehouse).reduce((n,l)=>n+Number(l.available),0):Number(r.available);
      const state=available===0?'Out of stock':available<=Number(r.threshold_qty)?'Low stock':'In stock';
      if(stock&&stock!=='Restock'&&state!==stock)return false;
      if(stock==='Restock'&&state==='In stock')return false;
    }
    return Object.values(r).some(v=>String(v??'').toLowerCase().includes(search.toLowerCase()));
  }).map(r=>module==='products'?{...r,available:warehouse?locations.filter(l=>String(l.product_id)===String(r.id)&&l.warehouse===warehouse).reduce((n,l)=>n+Number(l.available),0):r.available,storageLocation:[...new Set(locations.filter(l=>String(l.product_id)===String(r.id)&&Number(l.quantity)>0&&(!warehouse||l.warehouse===warehouse)).map(l=>l.warehouse))].join(', ')}:r);
  const admin=user.role==='ADMIN',canStock=['ADMIN','WAREHOUSE'].includes(user.role);
  const photo={products:'inventory.webp',warehouses:'warehouse-interior.jpg',orders:'orders.webp',customers:'customers.webp',suppliers:'suppliers.webp',procurement:'procurement.webp'}[module];
  const primary={products:admin?['Add product','product']:null,warehouses:admin?['Add warehouse','directory']:null,orders:['ADMIN','SALES'].includes(user.role)?['Create order','order']:null,customers:admin?['Add customer','directory']:null,suppliers:admin?['Add supplier','directory']:null,procurement:admin?['Buy stock','procurement']:null}[module];
  let actions=[];
  if(detail&&module==='products'&&admin)actions=[{label:'Edit product',run:()=>{setDialog('edit');setDetail(detail)}},{label:'Archive product',run:()=>setDialog('archive')}];
  if(detail&&module==='orders'&&['ADMIN','SALES','WAREHOUSE'].includes(user.role))actions=(orderSteps[detail.status]||[]).map(s=>({label:names[s],run:()=>save('/orders/'+detail.id+'/status',{status:s})}));
  if(detail&&module==='procurement'){
    if(canStock&&['PENDING_APPROVAL','APPROVED','SENT','ACCEPTED','IN_TRANSIT'].includes(detail.status)){
      actions=[{label:'Receive stock',run:()=>setDialog('receive')}];
      if(admin&&detail.status==='PENDING_APPROVAL')actions.push({label:'Cancel purchase',run:()=>setDialog('cancel')});
    }else if(user.role==='SUPPLIER'){
      const steps=detail.status==='SENT'?['ACCEPTED','REJECTED']:detail.status==='ACCEPTED'?['IN_TRANSIT']:[];
      actions=steps.map(s=>({label:names[s],run:()=>save('/procurement/'+detail.id+'/status',{status:s})}));
    }
  }
  function productSave(e){
    e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
    save(dialog==='edit'?'/products/'+detail.id:'/products',{name:f.name,category:f.category,cost:+f.cost,price:+f.price,threshold:+f.threshold},dialog==='edit'?'put':'post');
  }
  return <>
    <div className={'page-head head-'+module}><div className="module-title"><h1>{titles[module]}</h1><p>{descriptions[module]}</p></div>
      {photo&&<img className="module-photo" src={'/assets/'+photo} alt=""/>}
      <div className="actions">
        {primary&&<button className="dark" onClick={()=>setDialog(primary[1])}><Plus size={16}/> {primary[0]}</button>}
        {module==='warehouses'&&canStock&&<button className="outline" onClick={()=>setDialog('adjust')}>Adjust stock</button>}
        {module==='suppliers'&&admin&&<button className="outline" onClick={()=>setDialog('quote')}>Add supplier price</button>}
      </div>
    </div>
    {error&&<div className="action-error" role="alert">{error} <button onClick={()=>refresh(v=>v+1)}>Retry</button></div>}
    {notice&&<div className="notice toast" role="status">{notice}</div>}
    {module==='suppliers'&&user.role!=='SUPPLIER'&&<SupplierComparison admin={admin}/>}
    {module==='warehouses'?<>
      {!rows&&!error?<div className="sm-skeleton" role="status"/>:<DeskVisual module={module} rows={rows||[]} open={setDetail}/>}
    </>:<section className={'panel table-panel records-'+module}>
      <div className="table-head"><h2>{module==='products'?'Product catalog':module==='suppliers'?'Supplier directory':titles[module]}</h2>
        <label className="search"><input aria-label="Search" placeholder="Search" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
      {module==='products'&&<div className="simple-filters">
        <label>Stock status <select value={stock} onChange={e=>setStock(e.target.value)}><option value="">All stock</option>{['In stock','Low stock','Out of stock',...(stock==='Restock'?['Restock']:[])].map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Warehouse <select value={warehouse} onChange={e=>setWarehouse(e.target.value)}><option value="">All warehouses</option>{[...new Set(locations.map(l=>l.warehouse))].map(w=><option key={w}>{w}</option>)}</select></label>
      </div>}
      {!rows&&!error?<div className="sm-skeleton lines" role="status"/>:!filtered.length?<p className="simple-empty">No matching records.</p>:
        module==='products'?<InventoryCatalog rows={filtered} Photo={Photo} open={setDetail}/>:<div className="table-scroll"><table><thead><tr>{columns[module].map(k=><th key={k}>{headings[k]}</th>)}<th></th></tr></thead>
          <tbody>{filtered.map(r=><tr key={r.id}>{columns[module].map(k=><td key={k} data-label={headings[k]}>{cell(k,r[k])}</td>)}<td data-label="Details"><button className="textbtn" onClick={()=>setDetail(r)}>Details</button></td></tr>)}</tbody></table></div>}
    </section>}
    <RecordDrawer record={detail} module={module} locations={locations} close={close} actions={actions}/>
    {['product','edit'].includes(dialog)&&<Modal title={dialog==='edit'?'Edit product':'Add product'} close={close} error={saveError}><form onSubmit={productSave}>
      {['name','category','cost','price','threshold'].map(k=><label key={k}>{{name:'Product name',category:'Category',cost:'Cost per unit',price:'Selling price',threshold:'Low stock level'}[k]}
        <input name={k} required type={['cost','price','threshold'].includes(k)?'number':'text'} min="0" step={k==='threshold'?'1':'0.01'} defaultValue={dialog==='edit'?detail?.[k==='threshold'?'threshold_qty':k]:undefined}/></label>)}
      <button className="dark full" disabled={busy}>Save product</button></form></Modal>}
    {dialog==='archive'&&<Modal title="Archive product?" close={close} error={saveError}><p>Past orders will be kept.</p><button className="dark" disabled={busy} onClick={()=>save('/products/'+detail.id+'/archive')}>Archive product</button></Modal>}
    {['receive','cancel'].includes(dialog)&&detail&&<Modal title={dialog==='receive'?'Receive stock?':'Cancel purchase?'} close={()=>{setDialog('');setSaveError('');}} error={saveError}>
      <p>{dialog==='receive'?('Confirm that '+detail.quantity+' units of '+detail.product+' have arrived. Stock will be updated.'):('Cancel this purchase of '+detail.product+'?')}</p>
      <button className="dark" disabled={busy} onClick={()=>save('/procurement/'+detail.id+'/status',{status:dialog==='receive'?'RECEIVED':'REJECTED'})}>{dialog==='receive'?'Confirm receipt':'Cancel purchase'}</button>
    </Modal>}
    {dialog==='order'&&<OrderForm Modal={Modal} close={close} saveError={saveError} save={body=>save('/orders',body)}/>}
    {dialog==='directory'&&<DirectoryForm kind={module} close={close} saveError={saveError} save={body=>save('/directory/'+module,body)}/>}
    {dialog==='quote'&&<QuoteForm close={close} saveError={saveError} save={body=>save('/quotes',body)}/>}
    {['procurement','adjust'].includes(dialog)&&<RequestForm kind={dialog} close={close} saveError={saveError} save={body=>save(dialog==='adjust'?'/inventory/adjust':'/procurement',body)}/>}
  </>;
}
