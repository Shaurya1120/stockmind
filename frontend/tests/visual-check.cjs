// Isolated browser fixtures for visual regression only. Production always uses the real API.
const {chromium}=require('playwright');
const {spawn,execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const frontend=path.join(root,'frontend');
const output=path.join(root,'docs','redesign','screenshots');
const before=path.join(frontend,'tests','.visual-before');
const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const modules=['overview','products','warehouses','orders','transfers','customers','suppliers','procurement','forecast','copilot','recommendations','automation','movements','users','audit'];
const day=i=>new Date(Date.now()-i*86400000).toISOString().slice(0,10);
const warehouses=[{id:1,name:'West Distribution',location:'Mumbai',capacity:12000,used:7800},{id:2,name:'Central Hub',location:'Pune',capacity:9000,used:4100},{id:3,name:'South Depot',location:'Bengaluru',capacity:7000,used:4800}];
const products=['Wireless Headphones','USB-C Dock','Mechanical Keyboard','Portable SSD','Studio Monitor','Power Bank'].map((name,i)=>({id:i+1,name,sku:'SM-'+(1001+i),category:i%2?'Accessories':'Electronics',cost:1200+i*300,price:1800+i*400,threshold_qty:25,available:[12,85,42,18,130,64][i],archived:false}));
const orders=[{id:101,customer:'North Retail',warehouse:'West Distribution',status:'PROCESSING',total:24800,created_at:day(1)},{id:102,customer:'Metro Electronics',warehouse:'Central Hub',status:'SHIPPED',total:38400,created_at:day(2)},{id:103,customer:'North Retail',warehouse:'South Depot',status:'DELIVERED',total:16300,created_at:day(3)}];
const suppliers=[{id:1,name:'Atlas Components',email:'orders@example.test',lead_days:5,reliability:96,fulfillment:94},{id:2,name:'Vertex Manufacturing',email:'sales@example.test',lead_days:8,reliability:89,fulfillment:91}];
const procurement=[{id:201,product:'Wireless Headphones',supplier:'Atlas Components',warehouse:'West Distribution',quantity:80,unit_cost:1200,status:'PENDING_APPROVAL'},{id:202,product:'Portable SSD',supplier:'Vertex Manufacturing',warehouse:'South Depot',quantity:40,unit_cost:2100,status:'IN_TRANSIT'}];
const transfers=[{id:301,product:'Portable SSD',origin:'West Distribution',destination:'Central Hub',quantity:25,status:'IN_TRANSIT'}];
const movements=[{id:1,product:'Wireless Headphones',warehouse:'West Distribution',delta_qty:80,reason:'Purchase #201',created_at:day(1)},{id:2,product:'Portable SSD',warehouse:'South Depot',delta_qty:-25,reason:'Order #102',created_at:day(2)}];
const forecasts=products.map(p=>({...p,daily:4.2,average7:5,coverageDays:12,reorder:p.available<25?30:0}));
const sales=Array.from({length:18},(_,i)=>({day:day(18-i),revenue:18000+((i*7919)%24000)}));
const fixture={
  '/health':{status:'UP'},'/auth/login':{token:'visual-test-token',name:'Alex Morgan',role:'ADMIN'},'/auth/me':{id:1,name:'Alex Morgan',role:'ADMIN',email:'alex@example.test'},
  '/dashboard':{inventoryValue:1240000,revenue:684000,profit:182000,activeOrders:12,lowStock:2,pending:2,sales,warehouses,orderStages:[{status:'CONFIRMED',count:4},{status:'PROCESSING',count:5},{status:'SHIPPED',count:3},{status:'DELIVERED',count:42}],attention:products.filter(p=>p.available<25),activity:[{action:'Purchase submitted for approval',created_at:day(1)},{action:'Stock adjusted',created_at:day(2)}]},
  '/records/products':products,'/records/warehouses':warehouses,'/records/orders':orders,'/records/suppliers':suppliers,'/records/procurement':procurement,'/records/transfers':transfers,
  '/records/customers':[{id:1,name:'North Retail',email:'north@example.test',order_count:2,purchase_value:41100,last_order_at:day(1)},{id:2,name:'Metro Electronics',email:'metro@example.test',order_count:1,purchase_value:38400,last_order_at:day(2)}],
  '/records/movements':movements,'/records/recommendations':[{id:1,product:'Wireless Headphones',quantity:30,status:'PENDING',created_at:day(1)}],
  '/records/automation':[{id:1,trigger_type:'MANUAL',recommendations_created:2,created_at:day(1)}],
  '/records/users':[{id:1,name:'Alex Morgan',email:'alex@example.test',role:'ADMIN'}],'/records/audit':[{actor:'Alex Morgan',action:'Stock adjusted',created_at:day(1)}],
  '/inventory/by-warehouse':products.map(p=>({product_id:p.id,warehouse_id:1,warehouse:'West Distribution',available:p.available})),
  '/intelligence/forecast':forecasts,'/intelligence/history':sales.map((s,i)=>({day:s.day,units:10+(i*7)%22})),
  '/intelligence/config':{configured:true},'/intelligence/schedule':{enabled:true},'/intelligence/weights':{cost:.4,lead:.25,reliability:.2,fulfillment:.15},
  '/notifications':[], '/intelligence/compare/1':suppliers.map(s=>({...s,cost:1200,score:s.reliability})),
  '/orders/101/items':[{name:'Wireless Headphones',sku:'SM-1001',quantity:8,unit_price:1800}],
  '/customers/1/orders':orders
};
function prepareBefore(){
  fs.mkdirSync(path.join(before,'src'),{recursive:true});
  fs.mkdirSync(path.join(before,'public','images'),{recursive:true});
  for(const f of ['main.jsx','api.js','style.css']){
    fs.writeFileSync(path.join(before,'src',f),execFileSync('git',['show','2f83dc3:frontend/src/'+f],{cwd:root}));
  }
  fs.copyFileSync(path.join(frontend,'index.html'),path.join(before,'index.html'));
  for(const f of ['warehouse.png','electronics.png'])fs.copyFileSync(path.join(frontend,'public','images',f),path.join(before,'public','images',f));
}
const vite=path.join(frontend,'node_modules','vite','bin','vite.js');
const servers=[];
function start(cwd,port){const p=spawn(process.execPath,[vite,'--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd,stdio:['ignore','ignore','inherit']});servers.push(p);}
async function ready(port){for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:'+port)).ok)return;}catch{}await new Promise(r=>setTimeout(r,300));}throw Error('Vite did not start on '+port);}
async function main(){
  prepareBefore();fs.mkdirSync(output,{recursive:true});start(frontend,5188);start(before,5189);await Promise.all([ready(5188),ready(5189)]);
  const browser=await chromium.launch({executablePath:chrome,headless:true});
  const failures=[];
  try{
    for(const [version,port] of [['before',5189],['after',5188]].filter(([v])=>!process.env.VISUAL_VERSION||v===process.env.VISUAL_VERSION)){
      const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
      page.on('pageerror',e=>failures.push(version+': '+e.message));
      await page.route('**/api/v1/**',async route=>{
        const key=new URL(route.request().url()).pathname.replace('/api/v1','');
        await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(fixture[key]??[])});
      });
      await page.routeWebSocket('**/ws/notifications',ws=>{});
      const base='http://127.0.0.1:'+port;
      await page.goto(base);
      try{await page.getByRole('button',{name:'Sign in',exact:true}).first().waitFor({timeout:20000});}
      catch(e){console.error(version,'page content:',await page.locator('body').innerText());console.error('page errors:',failures);throw e;}
      await page.waitForTimeout(700);
      await page.screenshot({path:path.join(output,version+'-landing.png'),animations:'disabled'});
      await page.getByRole('button',{name:'Sign in',exact:true}).first().click();
      const dialog=page.getByRole('dialog');
      await dialog.getByLabel('Email address').fill('alex@example.test');
      await dialog.getByLabel('Password').fill('visual-test-password');
      await dialog.getByRole('button',{name:'Sign in',exact:true}).click();
      await page.waitForURL('**/app/overview');
      for(const module of modules){
        await page.goto(base+'/app/'+module);
        await page.waitForTimeout(1800);
        await page.screenshot({path:path.join(output,version+'-'+module+'.png'),fullPage:true,animations:'disabled'});
      }
      if(version==='after'){
        await page.goto(base+'/app/products');
        await page.getByLabel('Category').selectOption('Electronics');
        await page.getByRole('button',{name:/Wireless Headphones/}).first().click();
        await page.getByRole('dialog',{name:'Record details'}).waitFor();
        await page.getByRole('button',{name:'Close details'}).click();
        await page.keyboard.press('Control+k');
        await page.getByPlaceholder('Search pages…').waitFor();
        await page.keyboard.press('Escape');
        await page.goto(base+'/app/warehouses');
        await page.locator('.sm-warehouse-controls select').selectOption('2');
        for(const width of [1920,1440,1280,768,390]){
          await page.setViewportSize({width,height:900});
          for(const module of modules){
            await page.goto(base+'/app/'+module);await page.waitForTimeout(1600);
            const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
            if(overflow)failures.push('Horizontal overflow '+width+' '+module);
            if(['overview','warehouses','products','forecast','copilot'].includes(module))
              await page.screenshot({path:path.join(output,'after-'+module+'-'+width+'.png'),animations:'disabled'});
          }
        }
      }
      await page.close();
    }
  }finally{await browser.close();}
  console.log('Visual screenshots saved to '+output);
  if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>servers.forEach(p=>p.kill()));
