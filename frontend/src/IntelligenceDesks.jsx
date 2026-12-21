import React,{useEffect,useState} from 'react';
import {ArrowRight,MessageSquarePlus,Send,Sparkles} from 'lucide-react';
import {Link} from 'react-router-dom';
import {motion} from 'framer-motion';
import {api,errorText} from './api';
import {Waves} from './Guide';

const suggestions=['What should I restock?','Which supplier is best?','Which products are selling fastest?','How much stock do I have?'];
export function CopilotDesk({user}){
  const [configured,setConfigured]=useState(null),[question,setQuestion]=useState(''),[history,setHistory]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[context,setContext]=useState(null),[contextError,setContextError]=useState(''),[version,setVersion]=useState(0);
  useEffect(()=>{
    let live=true;
    api.get('/intelligence/config',{timeout:90000}).then(r=>live&&setConfigured(r.data.configured)).catch(e=>live&&setError(errorText(e)));
    setContextError('');
    api.get('/intelligence/forecast',{timeout:90000}).then(r=>live&&setContext(r.data)).catch(e=>live&&setContextError(errorText(e)));
    return()=>{live=false;};
  },[version]);
  async function ask(q){
    if(!q.trim()||busy||configured===null)return;
    setQuestion('');setBusy(true);setError('');
    try{const {data}=await api.post(configured?'/intelligence/ask':'/intelligence/facts',{question:q},{timeout:60000});setHistory(h=>[...h,{question:q,...data}]);}
    catch(e){setError(errorText(e));setQuestion(q);}finally{setBusy(false);}
  }
  const low=(context?.filter(p=>p.reorder>0)||[]).sort((a,b)=>(a.coverageDays??Infinity)-(b.coverageDays??Infinity));
  return <div className="sm-desk">
    <div className="ai-welcome"><div><small>STOCKMIND AI</small><h1>AI Assistant</h1><p>Ask about your stock, sales or suppliers.</p></div><img src="/assets/ai-orb.svg" alt=""/></div>
    {!!history.length&&<div className="ai-new-chat"><button className="sm-button" disabled={busy} onClick={()=>{setHistory([]);setError('');setQuestion('');}}><MessageSquarePlus size={16}/> New conversation</button></div>}
    <div className="sm-copilot-layout assistant">
      <section className="sm-panel sm-chat">
        <div className="sm-chat-header"><span><Sparkles size={21}/></span><div><strong>StockMind Assistant</strong><small>{configured===null?'Checking connection':configured?'Groq enabled':'Database answers'}</small></div></div>
        {configured===false&&<div className="notice">AI generation is off. These answers use your records directly.</div>}
        {error&&<div className="sm-error" role="alert">{error} <button onClick={()=>{setError('');setVersion(v=>v+1);}}>Retry</button></div>}
        <div className="sm-chat-content" ref={el=>{if(el)el.scrollTop=el.scrollHeight}}>
          {!history.length?<div className="sm-chat-welcome"><Waves kind="ai"/><h3>What would you like to check?</h3><div className="prompts">{suggestions.slice(0,4).map(q=><button key={q} disabled={configured===null||busy} onClick={()=>ask(q)}>{q}<ArrowRight size={15}/></button>)}</div></div>:
            history.map((h,i)=><motion.article key={i} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}><div className="sm-question">{h.question}</div><div className="sm-answer"><Sparkles size={16}/><div><strong>{configured?'Groq · Workspace evidence':'Database result · No AI'}</strong><p>{h.answer}</p>{h.evidence?.length>0&&<><small>From your records</small><ul>{h.evidence.map((e,j)=><li key={j}>{e.split(' · ').map((cell,n)=><span key={n}>{cell}</span>)}</li>)}</ul><Link className="sm-inline" to={'/app/'+(/supplier|quot/i.test(h.question)?'suppliers':/warehouse|space/i.test(h.question)?'warehouses':/stock|reorder/i.test(h.question)?'recommendations':'forecast')}>Explore these records →</Link></>}

            </div></div></motion.article>)}
          {busy&&<p className="thinking" role="status">Checking your records…</p>}
        </div>
        <form className="sm-compose" onSubmit={e=>{e.preventDefault();ask(question);}}><input aria-label="Your question" placeholder="Ask about your stock…" value={question} maxLength={1000} onChange={e=>setQuestion(e.target.value)}/><button disabled={configured===null||busy||!question.trim()} aria-label="Send question"><Send size={18}/></button></form>
      </section>
      <aside className="sm-panel ai-recommendations"><div className="sm-panel-head"><div><h3>Products to restock</h3><p>Based on your stock and recent sales.</p></div></div>
        {contextError?<p role="alert">{contextError} <button onClick={()=>setVersion(v=>v+1)}>Retry</button></p>:!context?<div className="sm-skeleton" role="status"/>:!low.length?<p>No restock suggestions right now.</p>:low.slice(0,4).map(p=><div className="ai-recommendation" key={p.id}>
          <strong>{p.name}</strong><p>{p.available} available · Suggest buying {p.reorder} units</p>
          <small>{p.coverageDays!=null?'About '+p.coverageDays+' days of stock at recent sales rates.':'Below the stock needed for the suggested order.'}</small>
          <Link to={user?.role==='ADMIN'?'/app/suppliers?product='+p.id:'/app/products'}>{user?.role==='ADMIN'?'Compare suppliers':'View products'} <ArrowRight size={13}/></Link>
        </div>)}
      </aside>
    </div>
  </div>;
}
