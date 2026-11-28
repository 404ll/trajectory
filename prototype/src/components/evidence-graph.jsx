import React, {memo,useState,useMemo,useRef,useCallback} from 'react';
import {ReactFlow,Background,BackgroundVariant,Controls,MiniMap,Handle,Position,Panel} from '@xyflow/react';
import {Network,Layers,Search,X,ArrowUpRight,ChevronLeft,ChevronRight,Clock3,FileText} from 'lucide-react';
import {SKILLS,RECORDS} from '../data';
import '@xyflow/react/dist/style.css';
import {motion,useReducedMotion} from './motion';

const SNAPSHOTS=['2026-09-30','2026-10-31','2026-11-15','2026-11-28'];
const formatted=s=>s.replaceAll('-','.');
const short=s=>s.slice(5).replace('-','.');
const edgesDefault={type:'default',style:{stroke:'var(--graph-edge)',strokeWidth:1.3},interactionWidth:10};
const fitOptions={padding:.16,minZoom:.35,maxZoom:1};
const labels={'controls.zoomIn.ariaLabel':'放大图谱','controls.zoomOut.ariaLabel':'缩小图谱','controls.fitView.ariaLabel':'适应画布','minimap.ariaLabel':'图谱导航缩略图'};
const positions=[['top',Position.Top],['right',Position.Right],['bottom',Position.Bottom],['left',Position.Left]];

function relatedTo(skill,cutoff){return RECORDS.filter(r=>r.date<=cutoff&&(skill.id==='root'||skill.records.includes(r.id)||r.skills.includes(skill.name)))}
function sizeOf(node){return node.id==='root'?[166,70]:node.major?[144,62]:[110,38]}
function ports(parent,child){const dx=child.x-parent.x,dy=child.y-parent.y;if(Math.abs(dx)>Math.abs(dy))return dx>0?['right','left']:['left','right'];return dy>0?['bottom','top']:['top','bottom']}

const SkillFlowNode=memo(function SkillFlowNode({data}){
  const {skill,count,active,dimmed,onSelect}=data;
  const reduce=useReducedMotion();
  return <motion.div initial={{opacity:0,scale:reduce?1:.94}} animate={{opacity:dimmed ? 0.2 : 1,scale:1}} transition={{duration:reduce ? 0.01 : 0.25}} className={`flow-skill ${skill.major?'major':'minor'} ${skill.id==='root'?'direction':''} ${active?'active':''} ${dimmed?'dimmed':''}`}>
    {positions.flatMap(([name,position])=>['source','target'].map(type=><Handle key={`${type}-${name}`} id={`${type}-${name}`} type={type} position={position} isConnectable={false} className="flow-port"/>))}
    <button className="flow-node-button nodrag nopan" onClick={()=>onSelect(skill.id)} aria-label={`选择能力：${skill.name}`} aria-pressed={active}>
      <span className="flow-node-symbol">{skill.id==='root'?<Layers size={18}/>:skill.major?<span/>:<i/>}</span>
      <span className="flow-node-copy"><b>{skill.name}</b>{skill.major?<small>{skill.id==='root'?'当前方向':`${count} 条记录`}</small>:null}</span>
      {active&&skill.id!=='root'?<i className="flow-selection-dot"/>:null}
    </button>
  </motion.div>;
});
const nodeTypes={skill:SkillFlowNode};

export function EvidenceGraph({openRecord,theme,initialSkill='backend'}){
  const [selected,setSelected]=useState(initialSkill),[search,setSearch]=useState(''),[era,setEra]=useState(3),[zoom,setZoom]=useState(100);
  const flow=useRef(null);
  const cutoff=SNAPSHOTS[era];
  const visible=useMemo(()=>SKILLS.filter(s=>s.major||relatedTo(s,cutoff).length),[cutoff]);
  const selectedSkill=visible.find(s=>s.id===selected)||visible.find(s=>s.id==='backend');
  const related=useMemo(()=>relatedTo(selectedSkill,cutoff),[selectedSkill,cutoff]);
  const searchTerm=search.trim().toLowerCase();
  const matches=searchTerm?visible.filter(n=>n.name.toLowerCase().includes(searchTerm)):[];
  const choose=useCallback(id=>setSelected(id),[]);
  const focusMatch=id=>{
    choose(id);setSearch('');
    const n=SKILLS.find(s=>s.id===id);
    flow.current?.setCenter(n.x,n.y,{zoom:1,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:240});
  };
  const nodes=useMemo(()=>visible.map(skill=>{
    const [width,height]=sizeOf(skill);
    return {id:skill.id,type:'skill',position:{x:skill.x-width/2,y:skill.y-height/2},width,height,draggable:false,connectable:false,selectable:false,focusable:false,
      data:{skill,count:relatedTo(skill,cutoff).length,active:skill.id===selected,dimmed:!!searchTerm&&!skill.name.toLowerCase().includes(searchTerm),onSelect:choose}};
  }),[visible,cutoff,selected,searchTerm,choose]);
  const edges=useMemo(()=>visible.filter(s=>s.id!=='root').map(child=>{
    const parent=SKILLS.find(p=>p.id===(child.parent||'root'));
    const [source,target]=ports(parent,child);
    const active=child.id===selected||parent.id===selected;
    const hasRecords=relatedTo(child,cutoff).length>0;
    return {id:`${parent.id}-${child.id}`,className:active?'evidence-edge-active':'',source:parent.id,target:child.id,sourceHandle:`source-${source}`,targetHandle:`target-${target}`,focusable:false,
      style:{stroke:active?'var(--accent-line)':'var(--graph-edge)',strokeWidth:active?2:1.2,strokeDasharray:hasRecords?undefined:'4 5',opacity:searchTerm&&!child.name.toLowerCase().includes(searchTerm)?0.22:1},zIndex:active?1:0};
  }),[visible,selected,searchTerm,cutoff]);
  const changeEra=n=>{setEra(n);setSearch('');if(!SKILLS.find(s=>s.id===selected)?.major)setSelected('backend')};
  return <div className="evidence-graph-layout">
    <section className="flow-card">
      <div className="flow-toolbar"><label className="search-field flow-search"><Search size={15}/><input name="skill-search" autoComplete="off" aria-label="搜索能力节点" placeholder="搜索节点…" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches[0])focusMatch(matches[0].id);if(e.key==='Escape')setSearch('')}}/>{search?<button onClick={()=>setSearch('')} aria-label="清空节点搜索"><X size={13}/></button>:<kbd>⌕</kbd>}</label><div className="flow-stats"><b>{visible.length}</b> 节点<span/><b>{edges.length}</b> 连接</div>
        {searchTerm?<div className="node-search-results">{matches.length?matches.map(n=><button key={n.id} onClick={()=>focusMatch(n.id)}><span className={`search-node-dot ${n.major?'major':''}`}/>{n.name}<span>{relatedTo(n,cutoff).length} 条<ArrowUpRight size={12}/></span></button>):<div>未找到「{search}」</div>}</div>:null}
      </div>
      <div className="flow-canvas">
        <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} defaultEdgeOptions={edgesDefault} onInit={instance=>{flow.current=instance}} fitView fitViewOptions={fitOptions} minZoom={.3} maxZoom={1.8} nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} onNodeClick={(_,node)=>choose(node.id)} edgesFocusable={false} nodesFocusable={false} panOnDrag zoomOnScroll zoomOnPinch preventScrolling colorMode={theme} ariaLabelConfig={labels} onMoveEnd={(_,viewport)=>setZoom(Math.round(viewport.zoom*100))}>
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="var(--graph-dot)"/>
          <Panel position="top-left" className="flow-legend"><span><i className="direction"/>方向</span><span><i className="capability"/>能力</span><span><i className="knowledge"/>知识</span></Panel>
          <Controls position="bottom-left" showInteractive={false} fitViewOptions={fitOptions}/>
          <Panel position="bottom-left" className="flow-zoom-readout">{zoom}%</Panel>
          <MiniMap position="bottom-right" pannable zoomable nodeColor={n=>n.id===selected?'var(--accent)':n.data.skill.major?'var(--accent-line)':'var(--border)'} nodeStrokeColor="var(--surface)" nodeBorderRadius={3} maskColor="var(--minimap-mask)"/>
        </ReactFlow>
      </div>
      <div className="flow-history"><div className="flow-history-top"><span><Clock3 size={13}/>历史快照</span><div><button aria-label="查看更早的图谱" disabled={era===0} onClick={()=>changeEra(era-1)}><ChevronLeft size={14}/></button><b>{formatted(cutoff)}</b><button aria-label="查看更晚的图谱" disabled={era===3} onClick={()=>changeEra(era+1)}><ChevronRight size={14}/></button></div></div><div className="history-slider"><div className="history-tick-track">{SNAPSHOTS.map((_,i)=><span key={i} className={i<=era?'active':''}/>)}</div><input type="range" min={0} max={3} value={era} aria-label="图谱历史时间" onChange={e=>changeEra(+e.target.value)}/></div><div className="history-labels">{['9月30日','10月31日','11月15日','现在'].map((v,i)=><button key={v} className={era===i?'active':''} onClick={()=>changeEra(i)}>{v}</button>)}</div></div>
    </section>
    <aside className="flow-detail">
      <div className="flow-detail-header"><div className="flow-detail-icon"><Network size={21} strokeWidth={1.5}/></div><span className="node-kind-badge">{selectedSkill.id==='root'?'成长方向':selectedSkill.major?'能力':'知识'}</span></div>
      <h2>{selectedSkill.name}</h2>{selectedSkill.description?<p className="flow-detail-description">{selectedSkill.description}</p>:null}
      <div className="flow-detail-metrics"><div><strong>{related.length}</strong><span>关联记录</span></div><div><span>最近记录</span><b>{related[0]?short(related[0].date):'—'}</b></div></div>
      <div className="flow-evidence-list"><h3>相关经历<span>{related.length}</span></h3>{related.length?related.slice(0,4).map(r=><button key={r.id} onClick={()=>openRecord(r.id)}><span className="flow-evidence-mark"><FileText size={14}/></span><span><b>{r.title}</b><small>{short(r.date)}<i/>{r.source}</small></span><ArrowUpRight size={14}/></button>):<div className="flow-detail-empty">暂无记录</div>}</div>
      <div className="flow-detail-footer"><span className="status-dot"/>{era===3?'当前快照':`截至 ${formatted(cutoff)}`}</div>
    </aside>
  </div>;
}
