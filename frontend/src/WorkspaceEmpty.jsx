import React from 'react';
import {ArrowRight,Boxes,Factory,Users} from 'lucide-react';

const content={
  products:{icon:Boxes,eyebrow:'Catalog setup',title:'Your catalog starts here',description:'Add your first product to track stock, value and demand across locations.',action:'Add product',scene:'Product storage',steps:['Create a product','Record stock by warehouse']},
  suppliers:{icon:Factory,eyebrow:'Partner network',title:'Build your supplier network',description:'Add a supplier to manage quotations, lead times and purchasing decisions.',action:'Add supplier',scene:'Supplier connections',steps:['Add a supplier','Set product quotations']},
  customers:{icon:Users,eyebrow:'Customer workspace',title:'Your customer directory',description:'Create customer profiles to connect orders with purchase history.',action:'Add customer',scene:'Customer connections',steps:['Create a customer','Link a customer order']}
};

const materials={
  products:{left:'#ad764a',right:'#775036',roof:'#e9b77c',edge:'#f6d4a2',detail:'#f7d3a1'},
  suppliers:{left:'#577c9e',right:'#304d70',roof:'#9dbad1',edge:'#c6dceb',detail:'#e9b679'},
  customers:{left:'#8279ac',right:'#514c7d',roof:'#b7a8d7',edge:'#d8c9ee',detail:'#e0d1ff'}
};
function Block({x,y,height=25,wide=36,building=false,material}){
  const half=wide/2, slope=wide/4, top=y-height;
  const roof=`${x},${top-2*slope} ${x+half},${top-slope} ${x},${top} ${x-half},${top-slope}`;
  const left=`${x-half},${top-slope} ${x},${top} ${x},${y} ${x-half},${y-slope}`;
  const right=`${x},${top} ${x+half},${top-slope} ${x+half},${y-slope} ${x},${y}`;
  return <g strokeLinejoin="round">
    <polygon points={left} fill={material.left} stroke={material.edge} strokeWidth=".7"/>
    <polygon points={right} fill={material.right} stroke={material.left} strokeWidth=".7"/>
    <polygon points={roof} fill={material.roof} stroke={material.edge} strokeWidth=".8"/>
    {building?<>
      <path d={`M ${x-half*.72} ${top-slope*1.02} L ${x} ${top-slope*.3} L ${x+half*.72} ${top-slope*1.02}`} fill="none" stroke={material.left} strokeWidth="1.2"/>
      {[.22,.48,.74].map((v,i)=><g key={i}>
        <path d={`M ${x-half+half*v} ${top-slope+slope*v+height*.27} l ${half*.16} ${slope*.16} v ${height*.32} l -${half*.16} -${slope*.16} Z`} fill={material.edge}/>
        <path d={`M ${x+half*v} ${top-slope*v+height*.27} l ${half*.16} -${slope*.16} v ${height*.32} l -${half*.16} ${slope*.16} Z`} fill={material.detail}/>
      </g>)}
    </>:<path d={`M ${x-half*.35} ${top-slope*1.65} L ${x+half*.65} ${top-slope*.65} M ${x+half*.65} ${top-slope*.65} v ${height*.34}`} fill="none" stroke={material.detail} strokeWidth="1.6"/>}
  </g>;
}

function Blueprint({module,label}){
  const nodes=module==='products'?[[177,100,27,42],[146,120,22,40],[207,121,25,42],[177,145,25,40]]:
    [[177,107,39,54],[87,143,23,39],[267,145,26,39],[180,173,20,36]];
  return <div className="sm-blueprint" aria-hidden="true">
    <svg viewBox="0 0 360 204">
      <defs>
        <pattern id={'grid-'+module} width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#6b9b93" opacity=".5"/></pattern>
        <radialGradient id={'floor-'+module}><stop stopColor={module==='suppliers'?'#725848':module==='customers'?'#446481':'#5b547d'}/><stop offset="1" stopColor={module==='suppliers'?'#49343a':module==='customers'?'#253e58':'#363254'}/></radialGradient>
      </defs>
      <rect width="360" height="204" fill={'url(#grid-'+module+')'}/>
      <polygon points="22,125 179,49 338,125 179,201" fill={'url(#floor-'+module+')'} stroke="#6a9e8c" strokeWidth="1"/>
      <g fill="none" stroke="#73aa9c" opacity=".55">
        <ellipse cx="179" cy="123" rx="137" ry="53"/><ellipse cx="179" cy="123" rx="111" ry="42"/>
        <path d="M 30 124 L 179 53 L 330 124 L 179 195 Z M 60 123 L 179 67 L 300 123 L 179 180 Z"/>
      </g>
      {module!=='products'&&<g fill="none" stroke="#c8f169" strokeWidth="1.6" strokeDasharray="4 4" opacity=".85"><path d="M 176 110 L 87 137 M 176 110 L 265 139 M 176 110 L 180 170"/></g>}
      {nodes.map(([x,y,h,w],i)=><Block key={i} x={x} y={y} height={h} wide={w} building={module!=='products'} material={materials[module]}/>)}
    </svg>
    <span>{label} · illustration</span>
  </div>;
}

export function WorkspaceEmpty({module,canEdit,onAdd}){
  const c=content[module],Icon=c.icon;
  return <section className={'sm-workspace-empty sm-empty-'+module}>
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
