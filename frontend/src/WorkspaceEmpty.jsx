import React from 'react';
import {ArrowRight,Boxes,Factory,Users} from 'lucide-react';

const content={
  products:{icon:Boxes,eyebrow:'Catalog setup',title:'Your catalog starts here',description:'Add your first product to track stock, value and demand across locations.',action:'Add product',scene:'Product storage',steps:['Create a product','Record stock by warehouse']},
  suppliers:{icon:Factory,eyebrow:'Partner network',title:'Build your supplier network',description:'Add a supplier to manage quotations, lead times and purchasing decisions.',action:'Add supplier',scene:'Supplier connections',steps:['Add a supplier','Set product quotations']},
  customers:{icon:Users,eyebrow:'Customer workspace',title:'Your customer directory',description:'Create customer profiles to connect orders with purchase history.',action:'Add customer',scene:'Customer connections',steps:['Create a customer','Link a customer order']}
};

function Block({x,y,height=25,wide=36}){
  const d=wide/2;
  return <g stroke="#83b5a8" strokeWidth="1">
    <path d={`M ${x} ${y-height} l ${wide} ${d/2} l -${d} ${d/2} l -${wide} -${d/2} Z`} fill="#80c0aa"/>
    <path d={`M ${x-wide} ${y-height-d/2} l ${wide} ${d/2} v ${height} l -${wide} -${d/2} Z`} fill="#326c66"/>
    <path d={`M ${x} ${y-height} l ${wide} ${d/2} v ${height} l -${wide} -${d/2} Z`} fill="#1d4d4c"/>
  </g>;
}

function Blueprint({module,label}){
  const nodes=module==='products'?[[172,105,39,36],[213,126,32,36],[132,127,24,36],[174,147,27,36]]:
    module==='suppliers'?[[176,108,43,36],[87,137,24,28],[265,139,32,28],[180,170,20,28]]:
    [[177,108,36,36],[95,134,22,28],[262,141,22,28],[180,170,22,28]];
  return <div className="sm-blueprint" aria-hidden="true">
    <svg viewBox="0 0 360 204">
      <defs><pattern id={'grid-'+module} width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#6b9b93" opacity=".5"/></pattern></defs>
      <rect width="360" height="204" fill={'url(#grid-'+module+')'}/>
      <g fill="none" stroke="#73aa9c" opacity=".55">
        <ellipse cx="179" cy="123" rx="137" ry="53"/><ellipse cx="179" cy="123" rx="111" ry="42"/>
        <path d="M 30 124 L 179 53 L 330 124 L 179 195 Z M 60 123 L 179 67 L 300 123 L 179 180 Z"/>
      </g>
      {module!=='products'&&<g fill="none" stroke="#c8f169" strokeWidth="1.6" strokeDasharray="4 4" opacity=".85"><path d="M 176 110 L 87 137 M 176 110 L 265 139 M 176 110 L 180 170"/></g>}
      {nodes.map(([x,y,h,w],i)=><Block key={i} x={x} y={y} height={h} wide={w}/>)}
    </svg>
    <span>{label} · illustration</span>
  </div>;
}

export function WorkspaceEmpty({module,canEdit,onAdd}){
  const c=content[module],Icon=c.icon;
  return <section className="sm-workspace-empty">
    <div className="sm-empty-copy">
      <span className="sm-empty-icon"><Icon size={21}/></span>
      <span className="sm-kicker">{c.eyebrow}</span>
      <h2>{c.title}</h2><p>{c.description}</p>
      <div className="sm-empty-steps">{c.steps.map((s,i)=><span key={s}><b>{String(i+1).padStart(2,'0')}</b>{s}</span>)}</div>
      {canEdit?<button className="sm-empty-action" onClick={onAdd}>{c.action} <ArrowRight size={16}/></button>:<small>Ask a workspace administrator to add the first record.</small>}
    </div>
    <Blueprint module={module} label={c.scene}/>
  </section>;
}
