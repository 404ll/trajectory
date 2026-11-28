import React, {useState, useEffect, useLayoutEffect, useRef, useMemo} from 'react';
import {createRoot} from 'react-dom/client';
import {MotionConfig} from 'motion/react';
import {MotionPage,AnimatedCount,TiltCard,ReportStack,LogoMark,motion} from './components/motion';
import {PanelLeftClose,PanelLeftOpen} from 'lucide-react';
import {LayoutDashboard, Route, BookOpen, Network, Sparkles, Settings, ArrowUpRight, ArrowRight, ChevronDown, ChevronRight, ChevronLeft, Search, Plus, Minus, RotateCcw, X, Check, CheckCheck, Copy, Download, Code2, BriefcaseBusiness, Lightbulb, MessageCircle, CalendarDays, CircleHelp, ExternalLink, Link2, Monitor, Sun, Moon, SlidersHorizontal, ArrowLeft, Clock3, FileText, MoreHorizontal, Command, Layers, Activity, PlugZap} from 'lucide-react';
import {AnimatedThemeToggler} from './components/animated-theme-toggler';
import {RECORDS, RECORD_MAP, REPORTS, SKILLS, reportMarkdown} from './data';
import {TooltipProvider,Hint,Popover} from './components/ui';
import {ActivityHeatmap,CapabilityRadar,PracticeBars} from './components/visualizations';
import {EvidenceGraph} from './components/evidence-graph';
import './styles.css';
import './refinements.css';
import './motion.css';
import './sidebar.css';

const NAV=[['overview','总览',LayoutDashboard],['journey','成长轨迹',Route],['weekly','周报档案',BookOpen],['graph','能力图谱',Network],['insights','成长洞察',Sparkles],['settings','设置',Settings]];
const NOW='2026-11-28';
const DEFAULT_GOAL='成为能够独立交付 AI 产品的 Agent 全栈工程师。\n重点补足后端、数据与 Agent 工程，在真实项目中积累系统设计与产品交付经验。';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('trajectory:'+key+':v1'))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem('trajectory:'+key+':v1',JSON.stringify(value))}catch{}};
function download(name,content,type='text/markdown;charset=utf-8'){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const formatDate=s=>s.replaceAll('-','.');
const shortDate=s=>s.slice(5).replace('-','.');
const LEARNINGS={cache:['集合与文章分别定义失效范围。','网络请求、解析成本和页面刷新分别验证。'],agent:['执行状态与业务结果分别记录。','用结构化输入明确工具调用的边界。'],request:['沿路由、权限和数据库追踪数据流。','为每个边界明确输入、输出与失败状态。']};
const IconForType=({type,...props})=>{const Icon=type==='工作'?BriefcaseBusiness:type==='学习'?Lightbulb:MessageCircle;return <Icon {...props}/>};
const Tag=({children,className=''})=><span className={'tag '+className}>{children}</span>;
function Button({children,icon:Icon,primary=false,quiet=false,className='',...props}){return <button className={`button ${primary?'primary':''} ${quiet?'quiet':''} ${className}`} {...props}>{Icon?<Icon size={15}/>:null}{children}</button>}
function IconButton({label,icon:Icon,...props}){return <button className="icon-button" title={label} aria-label={label} {...props}><Icon size={18}/></button>}
function PageHeading({title,kicker,children}){return <div className="page-heading"><div>{kicker&&/^\d/.test(kicker)?<div className="eyebrow">{kicker}</div>:null}<h1>{title}</h1></div><div className="page-actions">{children}</div></div>}
function Segmented({options,value,onChange,label}){return <div className="segmented" aria-label={label}>{options.map(([id,name])=><button key={id} aria-pressed={value===id} className={value===id?'selected':''} onClick={()=>onChange(id)}>{name}</button>)}</div>}
function Empty({text='没有找到相关内容',onReset}){return <div className="empty"><Search size={28}/><p>{text}</p>{onReset?<Button onClick={onReset}>清除筛选</Button>:null}</div>}

function App(){
 const [page,setPage]=useState(()=>NAV.some(n=>n[0]===location.hash.slice(1))?location.hash.slice(1):'overview');
 const [sidebarCollapsed,setSidebarCollapsed]=useState(()=>read('sidebar-collapsed',false)===true);
 const [themeChoice,setThemeChoice]=useState(()=>{try{return localStorage.getItem('trajectory:theme:v1')||'light'}catch{return 'light'}});
 const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches);
 const theme=themeChoice==='system'?(systemDark?'dark':'light'):themeChoice;
 const [detail,setDetail]=useState(null),[modal,setModal]=useState(null),[toast,setToast]=useState('');
 const [journeyDate,setJourneyDate]=useState(''),[period,setPeriod]=useState('month');
 const [customRange,setCustomRange]=useState({start:'2026-11-01',end:NOW});
 const [goal,setGoal]=useState(()=>read('goal',DEFAULT_GOAL));
 const [savedGoal,setSavedGoal]=useState(goal);
 const [selectedReport,setSelectedReport]=useState('w48');
 const [graphFocus,setGraphFocus]=useState('backend');
 const toastTimer=useRef(null);
 useEffect(()=>{const q=matchMedia('(prefers-color-scheme: dark)');const onChange=e=>setSystemDark(e.matches);q.addEventListener('change',onChange);return()=>q.removeEventListener('change',onChange)},[]);
 useLayoutEffect(()=>{document.documentElement.dataset.theme=theme;document.documentElement.classList.toggle('dark',theme==='dark');document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#191613':'#FAF7F2')},[theme]);
 useEffect(()=>{const onHash=()=>{const id=location.hash.slice(1);if(NAV.some(n=>n[0]===id))setPage(id)};window.addEventListener('hashchange',onHash);return()=>window.removeEventListener('hashchange',onHash)},[]);
 useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
 const go=id=>{setPage(id);location.hash=id;setDetail(null);window.scrollTo({top:0,behavior:'instant'})};
 const notify=message=>{setToast(message);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3200)};
 const changeTheme=choice=>{setThemeChoice(choice);try{localStorage.setItem('trajectory:theme:v1',choice)}catch{}};
 const openRecord=id=>{const r=RECORD_MAP.get(id);if(r)setDetail(r)};
 const openDay=date=>{setJourneyDate(date);go('journey')};
 const openReport=id=>{setSelectedReport(id);go('weekly')};
 const openSkill=name=>{setGraphFocus(SKILLS.find(s=>s.name===name)?.id||'backend');go('graph')};
 const saveGoal=()=>{write('goal',goal);setSavedGoal(goal);notify('成长方向已保存在此浏览器')};
 const toggleSidebar=()=>{const next=!sidebarCollapsed;setSidebarCollapsed(next);write('sidebar-collapsed',next)};
 const context={go,openRecord,openDay,openReport,openSkill,graphFocus,notify,period,setPeriod,customRange,setCustomRange,modal,setModal,goal,setGoal,savedGoal,saveGoal,theme,themeChoice,changeTheme,selectedReport,setSelectedReport,journeyDate,setJourneyDate};
 return <div className={`app-shell${sidebarCollapsed?' sidebar-collapsed':''}`}><a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>跳转到内容</a>
  <aside className="sidebar" id="desktop-sidebar" aria-label="侧栏">
   <button className="brand" onClick={()=>go('overview')} aria-label="Trajectory 首页"><LogoMark/><span className="brand-wordmark">trajectory<span className="brand-period">.</span></span></button>
   <div className="workspace-switch"><span className="workspace-avatar">E</span><span><b>演示空间</b></span><ChevronDown size={14}/></div>

   <nav aria-label="主导航">{NAV.map(([id,label,Icon])=><Hint key={id} content={id==='weekly'?`${label} · 4 份`:label} side="right" disabled={!sidebarCollapsed}><button className={`nav-item ${page===id?'active':''} ${id==='settings'?'settings-nav':''}`} aria-label={label} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon size={18}/><span className="nav-label">{label}</span>{page===id?<motion.span className="nav-selection" layoutId="navigation-selection" transition={{type:"spring",stiffness:430,damping:36}}/>:null}{id==='weekly'?<span className="nav-count">4</span>:null}{page===id?<span className="active-dot"/>:null}</button></Hint>)}</nav>
   <div className="sidebar-bottom"><Hint content="Agent 接入 · 2 个示例连接" side="right" disabled={!sidebarCollapsed}><button className="sync-card" aria-label="Agent 接入" onClick={()=>go('settings')}><span className="sync-orbit"><PlugZap size={17}/></span><span className="sync-copy"><b>Agent 接入</b><span>2 个示例连接</span></span><span className="status-dot"/></button></Hint><div className="profile"><span className="avatar">E</span><div><b>Demo</b><span>个人空间</span></div><Hint content="个人空间设置" side="right" disabled={!sidebarCollapsed}><button aria-label="打开设置" className="icon-button" onClick={()=>go('settings')}>{sidebarCollapsed?<span className="avatar">E</span>:<MoreHorizontal size={19}/>}</button></Hint></div></div>
  </aside>
  <div className="main-shell"><header className="topbar"><div className="topbar-left"><Hint content={sidebarCollapsed?'展开侧栏':'收起侧栏'} side="bottom"><button className="icon-button sidebar-toggle" aria-label={sidebarCollapsed?'展开侧栏':'收起侧栏'} aria-expanded={!sidebarCollapsed} aria-controls="desktop-sidebar" onClick={toggleSidebar}>{sidebarCollapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button></Hint><span className="sidebar-trigger-divider"/><div className="breadcrumb">我的空间 <ChevronRight size={12}/><span>{NAV.find(n=>n[0]===page)?.[1]}</span></div></div><div className="topbar-right"><Hint content="演示数据；偏好和补充保存在当前浏览器。"><button className="demo-indicator" aria-label="演示数据说明"><span/>演示</button></Hint><span className="topbar-divider"/><AnimatedThemeToggler className="icon-button theme-toggle" theme={theme} onThemeChange={changeTheme} aria-label={theme==='dark'?'切换浅色主题':'切换深色主题'} title={theme==='dark'?'切换浅色主题':'切换深色主题'} duration={480}/><span className="small-avatar">E</span></div></header>
   <MotionPage className="page-content" id="main-content" tabIndex={-1} key={page}>{page==='overview'?<Overview {...context}/>:page==='journey'?<Journey {...context}/>:page==='weekly'?<Weekly {...context}/>:page==='graph'?<Graph {...context}/>:page==='insights'?<Insights {...context}/>:<Preferences {...context}/>}</MotionPage>
  </div>
  {detail?<RecordDrawer record={detail} onClose={()=>setDetail(null)} onNavigate={go} notify={notify}/>:null}
  {modal?<AppModal kind={modal} onClose={()=>setModal(null)} notify={notify} saveGoal={saveGoal} goal={goal} savedGoal={savedGoal}/>:null}
  {toast?<div className="toast" role="status"><Check size={16}/>{toast}</div>:null}
 </div>;
}

function Overview({period,setPeriod,customRange,setCustomRange,openRecord,openDay,openReport,openSkill,go}){
 const [datesOpen,setDatesOpen]=useState(false),[draftRange,setDraftRange]=useState(customRange);
 const from=period==='custom'?customRange.start:period==='week'?'2026-11-23':period==='month'?'2026-11-01':'2026-01-01';
 const to=period==='custom'?customRange.end:NOW;
 const records=RECORDS.filter(r=>r.date>=from&&r.date<=to);
 const reports=REPORTS.filter(r=>r.date<=to&&new Date(new Date(r.date+'T00:00:00Z').getTime()+6*86400000).toISOString().slice(0,10)>=from);
 const coverage=new Set(records.flatMap(r=>r.skills)).size;
 const trigger=<Button type="button" icon={CalendarDays}>{shortDate(from)} — {shortDate(to)}<ChevronDown size={12}/></Button>;
 return <>
  <PageHeading title="成长总览" kicker="2026 年 11 月">
   <Segmented label="总览时间范围" value={period} onChange={setPeriod} options={[["week","本周"],["month","本月"],["year","今年"]]}/>
   <Popover open={datesOpen} onOpenChange={setDatesOpen} trigger={trigger}>
    <form className="date-range-form" onSubmit={e=>{e.preventDefault();const fields=new FormData(e.currentTarget);const next={start:String(fields.get('start')),end:String(fields.get('end'))};if(!next.start||!next.end||next.start>next.end||next.end>NOW)return;setCustomRange(next);setDraftRange(next);setPeriod('custom');setDatesOpen(false)}}>
     <h3>日期范围</h3>
     <label>开始日期<input type="date" name="start" required aria-label="开始日期" max={NOW} defaultValue={draftRange.start}/></label>
     <label>结束日期<input type="date" name="end" required aria-label="结束日期" min={draftRange.start} max={NOW} defaultValue={draftRange.end}/></label>
     <div><Button type="button" onClick={()=>setDatesOpen(false)}>取消</Button><Button type="submit" primary>应用</Button></div>
    </form>
   </Popover>
  </PageHeading>
  <section className="overview-summary">
   <button className="summary-direction" onClick={()=>go('settings')}><span className="summary-direction-icon"><Layers size={21} strokeWidth={1.5}/></span><span><small>成长方向</small><strong>Agent 全栈工程师</strong></span><ArrowUpRight size={15}/></button>
   {[['记录',records.length,'journey'],['周报',reports.length,'weekly'],['能力方向',coverage,'graph']].map(([label,value,target])=><button key={label} className="summary-metric" onClick={()=>go(target)}><span>{label}<ArrowUpRight size={12}/></span><strong><AnimatedCount value={value}/><small>{label==='能力方向'?'个':label==='周报'?'份':'条'}</small></strong></button>)}
  </section>
  <div className="overview-viz-grid"><ActivityHeatmap openDay={openDay}/><CapabilityRadar from={from} to={to} onSkill={openSkill}/></div>
  <div className="overview-bottom">
   <section className="panel recent-panel"><div className="panel-heading"><h3>近期记录</h3><button className="text-link compact" onClick={()=>go('journey')}>全部记录<ArrowUpRight size={13}/></button></div>
    {records.length?<div>{records.slice(0,4).map(r=><button className="recent-row" key={r.id} onClick={()=>openRecord(r.id)}><span className="recent-date">{shortDate(r.date)}</span><span className="record-type-icon"><IconForType type={r.type} size={16}/></span><span className="recent-content"><b>{r.title}</b><small>{r.skills.join(' · ')}<span className="source-inline">{r.source}</span></small></span><ArrowUpRight size={14}/></button>)}</div>:<p className="compact-empty">该时段暂无记录</p>}
   </section>
   <TiltCard className="panel report-teaser" intensity={7}><div className="panel-heading"><h3>最新周报</h3><ReportStack/></div><div className="report-weekline"><span>2026</span><b>W48</b><span>11.23 — 11.29</span></div><h4>{REPORTS[0].title}</h4><div className="tag-row">{REPORTS[0].tags.map(t=><Tag key={t}>{t}</Tag>)}</div><button className="report-read" onClick={()=>openReport('w48')}>查看周报<ArrowUpRight size={16}/></button></TiltCard>
  </div>
 </>;
}


function Journey({openRecord,journeyDate,setJourneyDate}){
 const [search,setSearch]=useState(''),[type,setType]=useState('全部');
 const records=RECORDS.filter(r=>(!journeyDate||r.date===journeyDate)&&(type==='全部'||r.type===type)&&(!search||[r.title,r.summary,...r.skills].join(' ').toLowerCase().includes(search.toLowerCase())));
 return <><PageHeading title="成长轨迹" kicker={`${RECORDS.length} 条记录`}><Button icon={CalendarDays} onClick={()=>setJourneyDate('')}>{journeyDate?formatDate(journeyDate):'全部时间'}</Button></PageHeading><div className="list-toolbar"><Segmented label="经历分类" value={type} onChange={setType} options={['全部','工作','学习','思考'].map(t=>[t,t])}/><label className="search-field"><Search size={16}/><input aria-label="搜索成长经历" placeholder="搜索经历、知识或关键词" value={search} onChange={e=>setSearch(e.target.value)}/>{search?<button aria-label="清除搜索" onClick={()=>setSearch('')}><X size={13}/></button>:null}</label></div>{journeyDate?<div className="filter-notice"><CalendarDays size={14}/>{formatDate(journeyDate)}<button onClick={()=>setJourneyDate('')} aria-label="清除日期筛选"><X size={14}/></button></div>:null}<div className="journey-list">{records.length?records.map((r,i)=><div className="journey-item" key={r.id}><div className="journey-date"><b>{shortDate(r.date)}</b><span>{i===0?'2026':''}</span></div><div className="journey-track"><span><IconForType type={r.type} size={15}/></span><i/></div><button className="journey-card" onClick={()=>openRecord(r.id)}><div className="journey-card-top"><Tag>{r.type}</Tag><span>{r.source}<span className="dot-separator">·</span>{r.minutes} 分钟</span><ArrowUpRight size={16}/></div><h3>{r.title}</h3><p>{r.summary}</p><div className="tag-row">{r.skills.map(t=><span key={t} className="subtle-tag">{t}</span>)}</div></button></div>):<Empty text="这段时间没有匹配的经历" onReset={()=>{setSearch('');setType('全部');setJourneyDate('')}}/>}</div></>;
}

function Weekly({selectedReport,setSelectedReport,openRecord,notify}){
 const [search,setSearch]=useState(''),[raw,setRaw]=useState(false);
 const matches=REPORTS.filter(r=>(r.title+' '+r.summary+' '+r.sections.flat().join(' ')).toLowerCase().includes(search.toLowerCase()));
 const active=matches.find(r=>r.id===selectedReport)||matches[0];
 const copy=async()=>{try{await navigator.clipboard.writeText(reportMarkdown(active));notify('周报原文已复制')}catch{notify('浏览器未允许复制，可使用导出')}};
 return <><PageHeading title="周报档案" kicker="每一周，都是成长的一页。"><span className="count-label">4 份周报 <span>·</span> 2026</span></PageHeading><section className="weekly-workspace"><aside className="report-index"><label className="search-field"><Search size={16}/><input aria-label="搜索周报" placeholder="搜索周报" value={search} onChange={e=>setSearch(e.target.value)}/></label><div className="report-year"><ChevronDown size={12}/>2026 年 <span>{matches.length}</span></div>{matches.length?matches.map(r=><button key={r.id} className={'report-index-item '+(r.id===active?.id?'active':'')} onClick={()=>{setSelectedReport(r.id);setRaw(false)}}><div><span>W{r.week}</span><small>{r.range}</small>{r.id===active.id?<i/>:null}</div><b>{r.title}</b><p>{r.summary}</p></button>):<Empty text="没有匹配的周报" onReset={()=>setSearch('')}/>}</aside>{active?<article className="report-reader"><div className="report-reader-toolbar"><span><FileText size={14}/>周报原文</span><div><Button icon={Code2} quiet className={raw?'is-active':''} onClick={()=>setRaw(!raw)}>{raw?'阅读视图':'Markdown'}</Button><IconButton label="复制周报" icon={Copy} onClick={copy}/><Button icon={Download} quiet onClick={()=>download(`Trajectory-2026-W${active.week}.md`,reportMarkdown(active))}>导出</Button></div></div>{raw?<pre className="markdown-source">{reportMarkdown(active)}</pre>:<div className="report-paper"><div className="report-paper-eyebrow"><span>2026</span><i/><span>WEEK {active.week}</span></div><h2>{active.title}</h2><div className="report-paper-date"><CalendarDays size={14}/>2026.{active.range.replace(' — ', ' — 2026.')}<span>{active.records.length} 条关联经历</span></div><div className="report-intro">{active.summary}</div>{active.sections.map(([title,body],i)=><section className="report-section" key={title}><h3><span>{String(i+1).padStart(2,'0')}</span>{title}</h3><p>{body}</p>{i===1?<div className="report-references">{active.records.slice(0,2).map(id=><button key={id} onClick={()=>openRecord(id)}><Link2 size={12}/>{RECORD_MAP.get(id).title}<ArrowUpRight size={12}/></button>)}</div>:null}{i===4?<div className="knowledge-thread"><div><i/><small>初次接触</small><b>缓存生命周期</b></div><ChevronRight size={14}/><div><i/><small>工程实践</small><b>依赖与失效</b></div><ChevronRight size={14}/><div><i/><small>理解连接</small><b>数据一致性</b></div></div>:null}</section>)}</div>}</article>:<div className="report-reader"><Empty text="换个关键词试试" onReset={()=>setSearch('')}/></div>}</section></>;
}

function Graph({openRecord,theme,graphFocus}){
 return <><PageHeading title="能力图谱"/><EvidenceGraph openRecord={openRecord} theme={theme} initialSkill={graphFocus}/></>;
}

function Insights({openRecord,go,openSkill}){
 const [range,setRange]=useState('month');
 const insightFrom=range==='week'?'2026-11-23':range==='year'?'2026-01-01':'2026-11-01';
 return <><PageHeading title="成长洞察" kicker={range==='week'?'2026 · 第 48 周':range==='year'?'2026 年度回看':'2026 · 十一月回看'}><Segmented label="洞察时间范围" value={range} onChange={setRange} options={[["week","本周"],["month","本月"],["year","今年"]]}/></PageHeading><section className="insight-lead"><div className="insight-lead-icon"><Sparkles size={22} strokeWidth={1.5}/></div><h2>{range==='week'?'从执行结果，追问业务结果。':range==='year'?'从页面实现，走向系统理解。':<>关注点转向<span>系统设计。</span></>}</h2><div className="insight-source"><span className="stacked-avatars"><i>C</i><i>A</i></span>来自 {range==='week'?5:range==='year'?40:15} 条工作与学习经历<button onClick={()=>go('journey')}>查看依据 <ArrowUpRight size={13}/></button></div></section><div className="insights-grid"><section className="panel knowledge-panel"><div className="panel-heading"><h3>知识重现</h3><Tag>缓存机制</Tag></div><div className="knowledge-journey">{[['W46','第一次理解生命周期','命中、失效、重新生成。','cache-first'],['W47','开始关注真实场景','更新之后，哪些数据需要改变？','request'],['W48','把依赖关系放在一起','从一个缓存 API，走向数据一致性。','cache']].map(([week,title,sub,id],i)=><button key={week} onClick={()=>openRecord(id)}><span className="knowledge-week">{week}</span><span className="knowledge-dot"><i/>{i<2?<b/>:null}</span><span><strong>{title}</strong><small>{sub}</small></span><ArrowUpRight size={16}/></button>)}</div></section><section className="panel focus-panel"><div className="panel-heading"><h3>实践重心</h3><span>关联经历</span></div><PracticeBars from={insightFrom} to={NOW} onSkill={openSkill}/></section></div><section className="question-card"><div><span className="eyebrow">待探索</span><h3>一个工具返回了成功，<br/>就代表任务真的完成了吗？</h3></div><button className="circle-arrow" aria-label="查看相关工具调用经历" onClick={()=>openRecord('agent')}><ArrowUpRight size={25}/></button></section></>;
}

function Preferences({goal,setGoal,savedGoal,saveGoal,themeChoice,changeTheme,setModal,notify}){
 const [auto,setAuto]=useState(()=>read('auto',true)),[review,setReview]=useState(()=>read('review',true));
 const setPref=(key,value,setter)=>{setter(value);write(key,value);notify('偏好已保存')};
 return <><PageHeading title="设置" kicker="让记录成为日常的一部分。"><Button primary icon={Check} disabled={goal.trim()===savedGoal.trim()||!goal.trim()} onClick={()=>setModal('goal')}>保存方向</Button></PageHeading><div className="settings-layout"><div className="settings-main"><section className="panel setting-panel"><div className="setting-heading"><span className="setting-icon"><Route size={18}/></span><div><h3>成长方向</h3></div></div><label className="sr-only" htmlFor="goal-prompt">成长方向</label><textarea id="goal-prompt" value={goal} maxLength={1500} onChange={e=>setGoal(e.target.value)} rows="5"/><div className="field-footer"><span>仅影响后续记录</span><span>{goal.length}/1500</span></div></section><section className="panel setting-panel"><div className="setting-heading"><span className="setting-icon"><PlugZap size={18}/></span><div><h3>Agent 接入</h3></div><Button quiet icon={Plus} onClick={()=>setModal('connect')}>添加</Button></div>{['Codex','Claude'].map((name,i)=><div className="agent-row" key={name}><span className={'agent-logo '+(i?'claude':'')}>{i?<Sparkles size={20}/>:<Command size={20}/>}</span><div><b>{name}</b><small>{i?'最近记录于昨天':'最近记录于 2 分钟前'}</small></div><span className="connected-label"><i/>示例连接</span><IconButton label={`查看 ${name} 接入方式`} icon={MoreHorizontal} onClick={()=>setModal('connect')}/></div>)}<div className="endpoint"><span>MCP endpoint</span><code>https://your-workspace.example/mcp</code><IconButton label="查看 MCP 接入说明" icon={ExternalLink} onClick={()=>setModal('connect')}/></div></section><section className="panel setting-panel"><div className="setting-heading"><span className="setting-icon"><Activity size={18}/></span><div><h3>自动记录</h3></div></div><div className="preference-row"><div><b>工作结束后自动归档</b></div><button role="switch" aria-label="自动归档" aria-checked={auto} className={'switch '+(auto?'on':'')} onClick={()=>setPref('auto',!auto,setAuto)}><i/></button></div><div className="preference-row"><div><b>生成每周回顾</b></div><button role="switch" aria-label="每周回顾" aria-checked={review} className={'switch '+(review?'on':'')} onClick={()=>setPref('review',!review,setReview)}><i/></button></div></section></div><div className="settings-side"><section className="panel setting-panel"><h3>外观</h3><div className="theme-options">{[['light','浅色',Sun],['dark','深色',Moon],['system','跟随系统',Monitor]].map(([id,label,Icon])=><button key={id} className={themeChoice===id?'selected':''} onClick={()=>changeTheme(id)} aria-pressed={themeChoice===id}><Icon size={19}/><span>{label}</span>{themeChoice===id?<Check size={12}/>:null}</button>)}</div></section><section className="panel setting-panel export-panel"><div className="setting-icon"><Download size={18}/></div><h3>数据导出</h3><Button icon={FileText} onClick={()=>{download('Trajectory-周报档案.md',REPORTS.map(reportMarkdown).join('\n\n---\n\n'));notify('Markdown 已导出')}}>导出 Markdown <ArrowUpRight size={14}/></Button><Button icon={Code2} onClick={()=>{download('Trajectory-成长档案.json',JSON.stringify({version:1,goal:savedGoal,records:RECORDS,reports:REPORTS},null,2),'application/json');notify('JSON 已导出')}}>导出 JSON <ArrowUpRight size={14}/></Button></section></div></div></>;
}

function RecordDrawer({record,onClose,notify}){
 const ref=useRef(null),[editing,setEditing]=useState(false),[note,setNote]=useState(()=>read('note:'+record.id,''));
 useEffect(()=>{ref.current.showModal();const el=ref.current;const cancel=e=>{e.preventDefault();onClose()};el.addEventListener('cancel',cancel);return()=>el.removeEventListener('cancel',cancel)},[onClose]);
 const save=()=>{write('note:'+record.id,note);setEditing(false);notify('补充已保存在此浏览器')};
 return <dialog ref={ref} className="drawer" onClick={e=>{if(e.target===ref.current)onClose()}}><div className="drawer-header"><span><IconForType type={record.type} size={16}/>{record.type}记录</span><IconButton label="关闭经历详情" icon={X} onClick={onClose}/></div><div className="drawer-body"><div className="detail-date">{formatDate(record.date)} <span>·</span> {record.source}</div><h2>{record.title}</h2><p className="detail-summary">{record.summary}</p><div className="tag-row">{record.skills.map(s=><Tag key={s}>{s}</Tag>)}</div>{LEARNINGS[record.id]?<section><h3>关键理解</h3><ul>{LEARNINGS[record.id].map(item=><li key={item}>{item}</li>)}</ul></section>:null}<section><h3>原始来源</h3><div className="source-receipt"><span className="agent-logo"><Code2 size={19}/></span><div><b>{record.source} 工作与学习会话</b><small>{formatDate(record.date)} · 演示来源</small></div><Link2 size={16}/></div></section><section><div className="detail-section-heading"><h3>我的补充</h3>{!editing?<button className="text-link compact" onClick={()=>setEditing(true)}>{note?'编辑':'补充一笔'}<Plus size={13}/></button>:null}</div>{editing?<><textarea aria-label="补充这条经历" value={note} onChange={e=>setNote(e.target.value)} placeholder="补充背景、修正判断，或留下一个还没想明白的问题。" rows={5}/><div className="dialog-actions"><Button onClick={()=>setEditing(false)}>取消</Button><Button primary onClick={save}>保存补充</Button></div></>:<p className={note?'detail-note':'empty-note'}>{note||'暂无补充'}</p>}</section></div><div className="drawer-footer"><span><CheckCheck size={13}/>原始记录已保留</span><Button icon={Download} onClick={()=>download(`${record.title}.md`,`# ${record.title}\n\n${record.date} · ${record.source}\n\n${record.summary}\n\n## 我的补充\n\n${note}`)}>导出记录</Button></div></dialog>;
}

function AppModal({kind,onClose,notify,saveGoal,goal,savedGoal}){
 const ref=useRef(null);useEffect(()=>{ref.current.showModal();const el=ref.current;const cancel=e=>{e.preventDefault();onClose()};el.addEventListener('cancel',cancel);return()=>el.removeEventListener('cancel',cancel)},[onClose]);
 return <dialog ref={ref} className="modal" onClick={e=>{if(e.target===ref.current)onClose()}}><div className="modal-top"><span className="setting-icon">{kind==='goal'?<Route size={19}/>:<PlugZap size={19}/>}</span><IconButton label="关闭弹窗" icon={X} onClick={onClose}/></div>{kind==='goal'?<><h2>保存成长方向</h2><p>已发生的经历继续保留。</p><div className="goal-comparison"><small>新的成长方向</small><p>{goal}</p></div><div className="dialog-actions"><Button onClick={onClose}>再想一下</Button><Button primary onClick={()=>{saveGoal();onClose()}}>保存方向 <ArrowRight size={14}/></Button></div></>:<><h2>连接你的 Agent</h2><p>在工具的 MCP 设置中添加远程服务。</p><div className="setup-steps"><div><span>01</span><p>添加 MCP 服务地址<code>https://your-workspace.example/mcp</code></p></div><div><span>02</span><p>完成个人空间授权</p></div><div><span>03</span><p>让 Agent 在工作结束后提交成长记录</p></div></div><div className="setup-note">当前为界面预览；正式服务接入后，将在这里完成授权。</div><div className="dialog-actions"><Button primary onClick={onClose}>了解了 <Check size={14}/></Button></div></>}</dialog>;
}

createRoot(document.getElementById('root')).render(<MotionConfig reducedMotion="user"><TooltipProvider><App/></TooltipProvider></MotionConfig>);
