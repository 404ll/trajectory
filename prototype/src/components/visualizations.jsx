import React, {useMemo,useState,useRef} from 'react';
import {ResponsiveContainer,RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,BarChart,Bar,XAxis,YAxis,CartesianGrid,LabelList} from 'recharts';
import {CircleHelp,ArrowUpRight} from 'lucide-react';
import {Hint} from './ui';
import {RECORDS} from '../data';
import {useReducedMotion} from 'motion/react';

export const DIMENSIONS=['前端开发','后端与数据','Agent 工程','工程质量','系统设计','产品交付'];
const END='2026-11-28';
const DAY=86400000;
const dateISO=d=>d.toISOString().slice(0,10);
const dateLabel=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long',timeZone:'UTC'});
const num=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});

function heatLevel(minutes){return minutes===0?0:minutes<=45?1:minutes<=60?2:minutes<=90?3:4}

export function ActivityHeatmap({openDay}) {
  const [weeks,setWeeks]=useState(26);
  const gridRef=useRef(null);
  const {days,months,activeDays,minutes,recordCount}=useMemo(()=>{
    const byDate=new Map();
    for(const r of RECORDS){const existing=byDate.get(r.date)||{count:0,minutes:0};byDate.set(r.date,{count:existing.count+1,minutes:existing.minutes+r.minutes})}
    const finish=new Date(END+'T00:00:00Z');
    const untilSunday=(7-finish.getUTCDay())%7;
    const sunday=new Date(finish.getTime()+untilSunday*DAY);
    const start=new Date(sunday.getTime()-(weeks*7-1)*DAY);
    const days=Array.from({length:weeks*7},(_,i)=>{
      const d=new Date(start.getTime()+i*DAY),iso=dateISO(d),v=byDate.get(iso)||{count:0,minutes:0};
      return {date:iso,day:d,...v,level:heatLevel(v.minutes),future:iso>END};
    });
    const months=[];
    for(let w=0;w<weeks;w++){
      const first=days[w*7];
      if(w===0||first.day.getUTCMonth()!==days[(w-1)*7].day.getUTCMonth())months.push({label:`${first.day.getUTCMonth()+1}月`,column:w+1});
    }
    return {days,months,activeDays:days.filter(d=>d.count).length,minutes:days.reduce((a,d)=>a+d.minutes,0),recordCount:days.reduce((a,d)=>a+d.count,0)};
  },[weeks]);
  const lastIndex=days.findLastIndex(d=>!d.future);
  function moveFocus(event,index){
    const shifts={ArrowUp:-1,ArrowDown:1,ArrowLeft:-7,ArrowRight:7,Home:-index,End:days.length-index-1};
    if(!(event.key in shifts))return;
    event.preventDefault();let next=Math.max(0,Math.min(days.length-1,index+shifts[event.key]));
    if(days[next].future)next=days.findLastIndex(d=>!d.future);
    gridRef.current?.querySelectorAll('button')[next]?.focus();
  }
  return <section className="panel refined-activity">
    <div className="viz-heading"><div><h3>活动记录</h3><Hint content="颜色按记录的实践时长分级；点击日期查看当天记录。"><button className="help" aria-label="活动记录说明"><CircleHelp size={14}/></button></Hint></div><div className="mini-tabs" aria-label="热力图时间范围">{[[13,'3个月'],[26,'6个月']].map(([n,label])=><button key={n} aria-pressed={weeks===n} className={weeks===n?'active':''} onClick={()=>setWeeks(n)}>{label}</button>)}</div></div>
    <div className="activity-summary"><strong>{activeDays}<small>活跃日</small></strong><span>{recordCount} 条记录<i/>{num.format(minutes/60)} 小时</span></div>
    <div className="calendar-plot" style={{'--calendar-weeks':weeks}}>
      <div className="calendar-months" style={{gridTemplateColumns:`repeat(${weeks},minmax(0,1fr))`}}>{months.map(m=><span key={m.column} style={{gridColumn:m.column}}>{m.label}</span>)}</div>
      <div className="calendar-body"><div className="calendar-weekdays"><span>一</span><span>三</span><span>五</span></div><div className="calendar-cells" ref={gridRef} style={{gridTemplateColumns:`repeat(${weeks},minmax(0,1fr))`}} aria-label="每日活动热力图">
        {days.map((d,i)=><Hint key={d.date} content={<div className="heat-tip"><b>{dateLabel.format(d.day)}</b><span>{d.count?<><strong>{d.count}</strong> 条记录<span className="tip-separator">·</span>{d.minutes} 分钟</>:'暂无记录'}</span></div>}>
          <button className={`calendar-cell level-${d.level}`} style={{'--cell-delay':`${Math.floor(i/7)*10}ms`}} disabled={d.future} tabIndex={i===lastIndex?0:-1} aria-label={`${d.date.replaceAll('-','.')}，${d.count} 条记录，${d.minutes} 分钟`} onKeyDown={e=>moveFocus(e,i)} onClick={()=>openDay(d.date)}/>
        </Hint>)}
      </div></div>
    </div>
    <div className="calendar-footer"><span>实践时长</span><div className="calendar-legend"><span>少</span>{[0,1,2,3,4].map(n=><Hint key={n} content={['无记录','1–45 分钟','46–60 分钟','61–90 分钟','90 分钟以上'][n]}><button className={`level-${n}`} aria-label={['无记录','1–45 分钟','46–60 分钟','61–90 分钟','90 分钟以上'][n]}/></Hint>)}<span>多</span></div></div>
  </section>;
}

function RecordTooltip({active,payload,label}){
  if(!active||!payload?.length)return null;
  return <div className="chart-tooltip"><b>{label||payload[0]?.payload?.name}</b>{payload.filter(v=>v.value!==undefined).map((p,i)=><div key={p.dataKey||i}><i style={{background:p.color}}/><span>{p.name}</span><strong>{p.value}<small> 条</small></strong></div>)}</div>;
}

function RadarTick({x,y,payload,textAnchor,onSkill}){
  return <text x={x} y={y} textAnchor={textAnchor} className="radar-axis-label" onClick={()=>onSkill(payload.value)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSkill(payload.value)}}} role="button" tabIndex={0} aria-label={`查看${payload.value}相关记录`}><tspan dy=".35em">{payload.value}</tspan></text>;
}

export function CapabilityRadar({from,to,onSkill}){
  const reduce=useReducedMotion();
  const [showPrevious,setShowPrevious]=useState(true);
  const data=useMemo(()=>{
    const startMs=new Date(from+'T00:00:00Z').getTime(),endMs=new Date(to+'T00:00:00Z').getTime();
    const duration=endMs-startMs+DAY;
    const prevFrom=dateISO(new Date(startMs-duration)),prevTo=dateISO(new Date(startMs-DAY));
    return DIMENSIONS.map(name=>({name,current:RECORDS.filter(r=>r.date>=from&&r.date<=to&&r.skills.includes(name)).length,previous:RECORDS.filter(r=>r.date>=prevFrom&&r.date<=prevTo&&r.skills.includes(name)).length}));
  },[from,to]);
  const maximum=Math.max(4,...data.flatMap(d=>[d.current,d.previous]));
  const domainTop=Math.ceil(maximum/4)*4;
  const currentTotal=RECORDS.filter(r=>r.date>=from&&r.date<=to).length;
  return <section className="panel refined-radar">
    <div className="viz-heading"><div><h3>能力覆盖</h3><Hint content="按关联经历计数，同一经历可关联多个方向，不代表能力评分。"><button className="help" aria-label="能力覆盖说明"><CircleHelp size={14}/></button></Hint></div><button className="text-link compact" onClick={()=>onSkill('后端与数据')}>图谱<ArrowUpRight size={13}/></button></div>
    <div className="radar-chart-wrap" aria-label="六个能力方向的关联记录数量">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="67%" margin={{top:14,right:34,bottom:14,left:34}} accessibilityLayer>
          <PolarGrid gridType="polygon" stroke="var(--border)" radialLines={false}/>
          <PolarAngleAxis dataKey="name" tick={props=><RadarTick {...props} onSkill={onSkill}/>} tickLine={false}/>
          <PolarRadiusAxis axisLine={false} tick={false} domain={[0,domainTop]} tickCount={5}/>
          {showPrevious?<Radar name="上期" dataKey="previous" stroke="var(--chart-previous)" strokeWidth={1.5} strokeDasharray="4 4" fill="var(--chart-previous)" fillOpacity={.025} isAnimationActive={!reduce} animationDuration={650} animationEasing="ease-out" dot={false}/>:null}
          <Radar name="本期" dataKey="current" stroke="var(--accent)" strokeWidth={2} fill="var(--accent)" fillOpacity={.1} dot={{r:3,fill:'var(--accent)',stroke:'var(--surface)',strokeWidth:1.5}} activeDot={{r:4,stroke:'var(--surface)',strokeWidth:2}} isAnimationActive={!reduce} animationDuration={650} animationEasing="ease-out"/>
          <Tooltip content={<RecordTooltip/>} cursor={false} isAnimationActive={false}/>
        </RadarChart>
      </ResponsiveContainer>
    </div>
    <div className="radar-card-footer"><span><i className="series-current"/>本期 <b>{currentTotal}</b> 条</span><button aria-pressed={showPrevious} onClick={()=>setShowPrevious(!showPrevious)}><i className="series-previous"/>上期<CheckBox checked={showPrevious}/></button></div>
  </section>;
}

function CheckBox({checked}){return <span className={`legend-checkbox ${checked?'checked':''}`} aria-hidden="true">{checked?'✓':''}</span>}

function PracticeTick({x,y,payload}){
  return <text x={x-3} y={y} dy=".35em" textAnchor="end" fill="var(--muted)" fontSize={12}>{payload.value}</text>;
}

export function PracticeBars({from,to}){
  const reduce=useReducedMotion();
  const data=useMemo(()=>DIMENSIONS.map(name=>({name,count:RECORDS.filter(r=>r.date>=from&&r.date<=to&&r.skills.includes(name)).length})),[from,to]);
  return <div className="practice-chart" aria-label="各能力方向关联记录统计"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={data} layout="vertical" margin={{top:6,bottom:6,left:0,right:28}} barSize={9} accessibilityLayer><CartesianGrid horizontal={false} stroke="var(--border-subtle)" strokeDasharray="3 4"/><XAxis type="number" hide allowDecimals={false}/><YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={<PracticeTick/>} width={86}/><Tooltip content={<RecordTooltip/>} cursor={{fill:'var(--surface-soft)',radius:5}} isAnimationActive={false}/><Bar dataKey="count" name="关联记录" fill="var(--accent)" radius={[0,4,4,0]} isAnimationActive={!reduce} animationDuration={550} animationEasing="ease-out"><LabelList dataKey="count" position="right" style={{fill:'var(--body)',fontSize:11,fontVariantNumeric:'tabular-nums'}}/></Bar></BarChart></ResponsiveContainer></div>;
}
