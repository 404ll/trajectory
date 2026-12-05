import React, {useId,useMemo,useRef,useState} from 'react';
import {ChevronDown,ChevronLeft,ChevronRight,CircleHelp} from 'lucide-react';
import {Hint,Popover} from './ui';
import {RECORDS} from '../data';

const DAY=86400000;
const iso=date=>date.toISOString().slice(0,10);
const dateLabel=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long',timeZone:'UTC'});
const weekdayLabels=['一','二','三','四','五','六','日'];
function monthRange(month,today){
  const last=new Date(month+'-01T00:00:00Z');
  last.setUTCMonth(last.getUTCMonth()+1);
  last.setUTCDate(0);
  return {start:month+'-01',end:iso(last)>today?today:iso(last)};
}

export function ActivityCalendar({from,to,today,onRangeChange,openDay}) {
  const month=to.slice(0,7);
  const headingId=useId();
  const gridRef=useRef(null);
  const [focusedDate,setFocusedDate]=useState(to);
  const [pickerOpen,setPickerOpen]=useState(false);
  const shortcuts=useMemo(()=>{
    const current=new Date(today+'T00:00:00Z');
    const monday=iso(new Date(current.getTime()-((current.getUTCDay()+6)%7)*DAY));
    const previous=new Date(today.slice(0,7)+'-01T00:00:00Z');
    previous.setUTCMonth(previous.getUTCMonth()-1);
    return [
      {label:'本周',start:monday,end:today},
      {label:'本月',...monthRange(today.slice(0,7),today)},
      {label:'上月',...monthRange(iso(previous).slice(0,7),today)},
      {label:'近 30 天',start:iso(new Date(current.getTime()-29*DAY)),end:today}
    ];
  },[today]);
  const {days,activeDays,recordCount}=useMemo(()=>{
    const recordsByDate=new Map();
    for(const record of RECORDS){
      if(record.date>=from&&record.date<=to){
        if(!recordsByDate.has(record.date))recordsByDate.set(record.date,[]);
        recordsByDate.get(record.date).push(record);
      }
    }
    const first=new Date(month+'-01T00:00:00Z');
    const start=first.getTime()-((first.getUTCDay()+6)%7)*DAY;
    const days=Array.from({length:42},(_,index)=>{
      const day=new Date(start+index*DAY),date=iso(day);
      const records=recordsByDate.get(date)||[];
      return {day,date,records,inMonth:date.startsWith(month),count:records.length,disabled:date<from||date>to||date>today};
    });
    const visible=days.filter(day=>day.inMonth&&!day.disabled);
    return {days,activeDays:visible.filter(day=>day.count>0).length,recordCount:visible.reduce((sum,day)=>sum+day.count,0)};
  },[from,to,today,month]);
  const available=days.filter(day=>day.inMonth&&!day.disabled);
  const tabDate=available.some(day=>day.date===focusedDate)?focusedDate:available.at(-1)?.date;

  function showMonth(offset){
    const first=new Date(month+'-01T00:00:00Z');
    first.setUTCMonth(first.getUTCMonth()+offset);
    onRangeChange(monthRange(iso(first).slice(0,7),today));
  }
  function moveFocus(event,index){
    const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-(index%7),End:6-index%7};
    if(!(event.key in shifts)||!available.length)return;
    event.preventDefault();
    const first=days.findIndex(day=>day.date===available[0].date);
    const last=days.findIndex(day=>day.date===available.at(-1).date);
    const next=days[Math.max(first,Math.min(last,index+shifts[event.key]))];
    gridRef.current?.querySelector(`[data-date="${next.date}"]`)?.focus();
  }
  return <section className="panel activity-calendar" aria-labelledby={headingId}>
    <div className="viz-heading"><div><h3 id={headingId}>成长日历</h3><Hint content="按所选范围展示每日记录数；悬停或聚焦日期查看事项，点击回看经历。切换月份同步总览范围。"><button className="help" aria-label="成长日历说明"><CircleHelp size={14}/></button></Hint></div>
      <div className="month-navigation" aria-label="月份导航"><button aria-label="上个月" disabled={month==='0001-01'} onClick={()=>showMonth(-1)}><ChevronLeft size={15}/></button><Popover open={pickerOpen} onOpenChange={setPickerOpen} trigger={<button className="month-picker-trigger" aria-label="选择年月"><span>{month.slice(0,4)} 年 {Number(month.slice(5))} 月</span><ChevronDown size={11}/></button>}><form className="month-picker" onSubmit={event=>{event.preventDefault();const pickerMonth=String(new FormData(event.currentTarget).get('month')||'');if(!/^\d{4}-\d{2}$/.test(pickerMonth)||pickerMonth<'0001-01'||pickerMonth>today.slice(0,7))return;onRangeChange(monthRange(pickerMonth,today));setPickerOpen(false)}}><h3>跳转月份</h3><label>月份<input type="month" name="month" aria-label="跳转月份" min="0001-01" max={today.slice(0,7)} required defaultValue={month}/></label><button type="submit" className="button primary">跳转</button></form></Popover><button aria-label="下个月" disabled={month>=today.slice(0,7)} onClick={()=>showMonth(1)}><ChevronRight size={15}/></button></div>
    </div>
    <span className="sr-only" role="status" aria-live="polite">当前日历：{month}</span>
    <div className="month-summary"><strong>{recordCount}<small>条记录</small></strong><span>月内 {activeDays} 个活跃日</span></div>
    <div className="calendar-shortcuts" aria-label="日历快捷时间范围">{shortcuts.map(({label,start,end})=><button key={label} aria-pressed={from===start&&to===end} onClick={()=>onRangeChange({start,end})}>{label}</button>)}</div>
    <div className="month-weekdays" aria-hidden="true">{weekdayLabels.map((label,index)=><span className={index>4?'is-weekend':''} key={label}>{label}</span>)}</div>
    <div className="month-grid" ref={gridRef} role="group" aria-label={`${month} 每日记录`}>
      {days.map((day,index)=>{
        if(!day.inMonth)return <span key={day.date} className="month-day outside-month" aria-hidden="true"><span className="month-day-number">{day.day.getUTCDate()}</span></span>;
        const button=<button key={day.date} data-date={day.date} className={`month-day${day.count?' has-records':''}${day.date===today?' is-today':''}${index%7>4?' is-weekend':''}`} disabled={day.disabled} tabIndex={day.date===tabDate?0:-1} aria-current={day.date===today?'date':undefined} aria-label={`${dateLabel.format(day.day)}，${day.date>today?'尚未到来':day.disabled?'不在所选范围':day.count+' 条记录'}`} onFocus={()=>setFocusedDate(day.date)} onKeyDown={event=>moveFocus(event,index)} onClick={()=>openDay(day.date)}><span className="month-day-number">{day.day.getUTCDate()}</span><span className="month-day-count">{day.count?<><i aria-hidden="true"/>{day.count} 条</>:day.disabled?'':'—'}</span></button>;
        if(day.disabled)return button;
        return <Hint key={day.date} className="calendar-day-tooltip" content={<><b>{dateLabel.format(day.day)}</b>{day.records.length?<ul>{day.records.map(record=><li key={record.id}>{record.title}</li>)}</ul>:<span>当天暂无记录</span>}</>}>{button}</Hint>;
      })}
    </div>
    <div className="month-footer"><span>{recordCount?'悬停查看事项 · 点击回看经历':'月内暂无记录，也可以回看空白日期'}</span>{month!==today.slice(0,7)?<button onClick={()=>onRangeChange({start:today.slice(0,7)+'-01',end:today})}>回到本月</button>:<span>记录数 · 演示</span>}</div>
  </section>;
}
