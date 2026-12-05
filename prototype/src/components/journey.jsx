import React, {useMemo,useState} from 'react';
import {ArrowUpRight,CalendarDays,ChevronDown,CircleHelp,Search,Sparkles,X} from 'lucide-react';
import {RECORDS,RECORD_MAP,SKILLS} from '../data';
import {Hint,Popover} from './ui';

const directions=SKILLS.filter(skill=>skill.major&&skill.id!=='root').map(skill=>skill.name);
const shortDate=date=>date.slice(5).replace('-','.');
const weekday=new Intl.DateTimeFormat('zh-CN',{weekday:'short',timeZone:'UTC'});
const recurrenceGroups=[
  {name:'缓存一致性',records:['cache-first','cache']},
  {name:'工具调用',records:['mcp','agent']}
];
const questions=[
  {id:'agent',text:'一个工具返回了成功，就代表任务真的完成了吗？'},
  {id:'cache',text:'内容更新后，如何验证相关依赖都已刷新？'}
];

export function Journey({openRecord,journeyDate,setJourneyDate,today}) {
  const [search,setSearch]=useState('');
  const [type,setType]=useState('全部');
  const [skill,setSkill]=useState('');
  const [range,setRange]=useState('all');
  const [customRange,setCustomRange]=useState({start:today.slice(0,7)+'-01',end:today});
  const [datesOpen,setDatesOpen]=useState(false);
  const [dateError,setDateError]=useState('');
  const [showInsights,setShowInsights]=useState(true);
  const monday=useMemo(()=>{
    const day=new Date(today+'T00:00:00Z');
    return new Date(day.getTime()-((day.getUTCDay()+6)%7)*86400000).toISOString().slice(0,10);
  },[today]);
  const from=journeyDate||(range==='week'?monday:range==='month'?today.slice(0,7)+'-01':range==='year'?today.slice(0,4)+'-01-01':range==='custom'?customRange.start:'');
  const to=journeyDate||(range==='custom'?customRange.end:today);
  const rangeLabel=journeyDate?journeyDate.replaceAll('-','.'):range==='all'?'全部时间':`${shortDate(from)} — ${shortDate(to)}`;
  const beforeType=useMemo(()=>{
    const query=search.trim().toLowerCase();
    return RECORDS.filter(record=>record.date>=from&&record.date<=to&&(!skill||record.skills.includes(skill))&&(!query||[record.title,record.summary,...record.skills].join(' ').toLowerCase().includes(query)));
  },[from,to,skill,search]);
  const records=useMemo(()=>beforeType.filter(record=>type==='全部'||record.type===type).sort((a,b)=>b.date.localeCompare(a.date)),[beforeType,type]);
  const analysis=useMemo(()=>{
    const ids=new Set(records.map(record=>record.id));
    const coverage=directions.map(name=>({name,count:records.filter(record=>record.skills.includes(name)).length}));
    return {
      activeDays:new Set(records.map(record=>record.date)).size,
      coverage,
      recurrences:recurrenceGroups.map(group=>({...group,items:group.records.filter(id=>ids.has(id)).map(id=>RECORD_MAP.get(id))})).filter(group=>group.items.length>1),
      question:questions.find(question=>ids.has(question.id))
    };
  },[records]);
  const filtered=!!journeyDate||range!=='all'||type!=='全部'||!!search||!!skill;
  const reset=()=>{setSearch('');setType('全部');setSkill('');setRange('all');setJourneyDate('')};
  function chooseRange(next){setRange(next);setJourneyDate('');setDatesOpen(false)}

  return <div className="journey-workspace">
    <div className="page-heading"><div><h1>成长轨迹</h1></div><div className="page-actions">
      <Popover open={datesOpen} onOpenChange={open=>{setDatesOpen(open);setDateError('')}} trigger={<button className="button journey-date-trigger"><CalendarDays size={14}/>{rangeLabel}<ChevronDown size={12}/></button>}>
        <form className="date-range-form journey-date-form" onSubmit={event=>{
          event.preventDefault();const fields=new FormData(event.currentTarget);const start=String(fields.get('start')),end=String(fields.get('end'));
          if(start>end){setDateError('结束日期不能早于开始日期');return}
          if(!start||!end||end>today)return;
          setCustomRange({start,end});chooseRange('custom');
        }}><h3>日期范围</h3><div className="journey-date-shortcuts">{[['all','全部'],['week','本周'],['month','本月'],['year','今年']].map(([value,label])=><button key={value} type="button" aria-pressed={!journeyDate&&range===value} onClick={()=>chooseRange(value)}>{label}</button>)}</div>
          <label>开始日期<input type="date" name="start" aria-label="轨迹开始日期" required max={today} defaultValue={from||customRange.start}/></label>
          <label>结束日期<input type="date" name="end" aria-label="轨迹结束日期" required max={today} defaultValue={to}/></label>
          {dateError?<p className="journey-date-error" role="alert">{dateError}</p>:null}<div><button className="button" type="button" onClick={()=>setDatesOpen(false)}>取消</button><button className="button primary" type="submit">应用</button></div>
        </form>
      </Popover>
      <button className={`button journey-insight-toggle${showInsights?' is-active':''}`} aria-expanded={showInsights} aria-controls="journey-insights" onClick={()=>setShowInsights(value=>!value)}><Sparkles size={14}/>洞察</button>
    </div></div>
    <div className="journey-toolbar"><div className="segmented journey-types" aria-label="经历分类">{['全部','工作','学习','思考'].map(value=><button key={value} className={type===value?'selected':''} aria-pressed={type===value} onClick={()=>setType(value)}>{value}<span>{value==='全部'?beforeType.length:beforeType.filter(record=>record.type===value).length}</span></button>)}</div>
      <label className="search-field"><Search size={14}/><input aria-label="搜索成长经历" placeholder="搜索经历、知识或关键词" value={search} onChange={event=>setSearch(event.target.value)}/>{search?<button aria-label="清除搜索" onClick={()=>setSearch('')}><X size={13}/></button>:null}</label>
    </div>
    <div className="journey-result-line" role="status"><span><b>{records.length}</b> 条经历<i/>活跃 <b>{analysis.activeDays}</b> 天<i/>覆盖 <b>{analysis.coverage.filter(item=>item.count>0).length}</b> 个方向</span><span>按发生日期倒序{filtered?<button onClick={reset}>清除筛选</button>:null}</span></div>
    {journeyDate||skill?<div className="journey-active-filters">{journeyDate?<span className="filter-notice"><CalendarDays size={12}/>{journeyDate.replaceAll('-','.')}<button aria-label="清除日期筛选" onClick={()=>setJourneyDate('')}><X size={12}/></button></span>:null}{skill?<span className="filter-notice">{skill}<button aria-label="清除方向筛选" onClick={()=>setSkill('')}><X size={12}/></button></span>:null}</div>:null}
    <div className={`journey-columns${showInsights?'':' insights-hidden'}`}>
      <section className="journey-records" aria-label="经历列表">{records.length?<div className="journey-compact-list">{records.map((record,index)=><div className="journey-compact-item" key={record.id}>
        <div className="journey-compact-date"><time dateTime={record.date}><b>{shortDate(record.date)}</b><span>{index===0||record.date.slice(0,4)!==records[index-1].date.slice(0,4)?record.date.slice(0,4):weekday.format(new Date(record.date+'T00:00:00Z'))}</span></time></div>
        <button className="journey-entry" onClick={()=>openRecord(record.id)}><div className="journey-entry-heading"><span className={`journey-type type-${record.type}`}>{record.type}</span><h3>{record.title}</h3><ArrowUpRight size={14}/></div><p>{record.summary}</p><div className="journey-entry-meta"><span className="journey-entry-tags">{record.skills.map(name=><span key={name}>{name}</span>)}</span><span className="journey-entry-source">{record.source}<i/> {Number.isFinite(record.minutes)?`${record.minutes} 分钟`:'时长未知'}</span></div></button>
      </div>)}</div>:<div className="empty journey-empty"><Search size={25}/><p>这段时间没有匹配的经历</p><button className="button" onClick={reset}>清除筛选</button></div>}</section>
      {showInsights?<JourneyInsights records={records} analysis={analysis} skill={skill} setSkill={setSkill} openRecord={openRecord}/>:null}
    </div>
  </div>;
}

function JourneyInsights({records,analysis,skill,setSkill,openRecord}){
  const maximum=Math.max(1,...analysis.coverage.map(item=>item.count));
  return <aside className="journey-insights" id="journey-insights" aria-label="当前筛选的成长洞察">
    <section className="panel journey-focus"><div className="journey-aside-heading"><h2>实践重心</h2><Hint content="按当前筛选中的关联经历计数，同一经历可关联多个方向；不代表能力评分。点击方向筛选经历。"><button aria-label="实践重心说明" className="help"><CircleHelp size={13}/></button></Hint><small>{records.length} 条依据</small></div><div className="journey-focus-bars">{analysis.coverage.map(item=><button key={item.name} aria-label={`筛选${item.name}，${item.count} 条关联经历`} aria-pressed={skill===item.name} disabled={!item.count&&skill!==item.name} onClick={()=>setSkill(skill===item.name?'':item.name)}><span>{item.name}</span><span className="journey-focus-track" aria-hidden="true"><i style={{width:`${item.count/maximum*100}%`}}/></span><b>{item.count}</b></button>)}</div><p className="journey-aside-note">随当前筛选更新</p></section>
    <section className="panel journey-recurrence"><div className="journey-aside-heading"><h2>知识重现</h2><Sparkles size={13}/></div>{analysis.recurrences.length?analysis.recurrences.map(group=><div className="journey-recurrence-group" key={group.name}><div><b>{group.name}</b><span>{group.items.length} 次相遇</span></div>{group.items.map(record=><button key={record.id} onClick={()=>openRecord(record.id)}><time dateTime={record.date}>{shortDate(record.date)}</time><span>{record.title}</span><ArrowUpRight size={12}/></button>)}</div>):<p className="journey-aside-empty">当前筛选内，暂无知识重现线索。</p>}</section>
    {analysis.question?<section className="panel journey-question"><div className="journey-aside-heading"><h2>待探索</h2><Hint content="沿用原型中的示例问题，点击查看关联经历。"><button className="help" aria-label="待探索问题说明"><CircleHelp size={13}/></button></Hint></div><button onClick={()=>openRecord(analysis.question.id)}><span>{analysis.question.text}</span><ArrowUpRight size={14}/></button></section>:null}
  </aside>;
}
