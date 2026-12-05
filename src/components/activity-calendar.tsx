"use client";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { activityHref, calendarGrid, dateShortcuts, monthRange, shiftMonth } from "@/lib/calendar";
import type { CalendarDay } from "@/lib/activity";

export function ActivityCalendar({ days, from, to, today, timezone }: {
  days: CalendarDay[]; from: string; to: string; today: string; timezone: string;
}) {
  const month = to.slice(0, 7), prefix = useId();
  const grid = useRef<HTMLDivElement>(null);
  const [focusedDate, setFocusedDate] = useState(to);
  const [tipDate, setTipDate] = useState<string | null>(null);
  const cells = calendarGrid(month);
  const byDate = new Map(days.map(day => [day.date, day]));
  const available = cells.filter(day => day.inMonth && day.date >= from && day.date <= to && day.date <= today);
  const tabDate = available.some(day => day.date === focusedDate) ? focusedDate : available.at(-1)?.date;
  const monthHref = (offset: number) => {
    const target = monthRange(shiftMonth(month, offset));
    return activityHref("/", { from: target.from, to: target.to > today ? today : target.to });
  };
  function moveFocus(event: React.KeyboardEvent, index: number) {
    if (event.key === "Escape") { setTipDate(null); return; }
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -(index % 7), End: 6 - index % 7 };
    if (!(event.key in moves) || !available.length) return;
    event.preventDefault();
    const first = cells.findIndex(day => day.date === available[0].date);
    const last = cells.findIndex(day => day.date === available.at(-1)!.date);
    const next = cells[Math.max(first, Math.min(last, index + moves[event.key]))];
    grid.current?.querySelector<HTMLAnchorElement>(`[data-date="${next.date}"]`)?.focus();
  }
  return <section className="panel activity-calendar" aria-labelledby={`${prefix}-heading`}>
    <div className="calendar-heading"><h2 id={`${prefix}-heading`}>成长日历</h2><div className="month-navigation">
      {month > "0001-01" ? <Link aria-label="上个月" href={monthHref(-1)}><ChevronLeft size={15}/></Link> : <span/>}
      <details className="time-picker month-picker" key={month}><summary aria-label="选择年月">{month.slice(0, 4)} 年 {Number(month.slice(5))} 月<ChevronDown size={12}/></summary><form action="/" className="time-picker-body stack"><label>跳转月份<input type="month" name="month" aria-label="跳转月份" min="0001-01" max={today.slice(0, 7)} required defaultValue={month}/></label><button className="button">跳转</button></form></details>
      {month < today.slice(0, 7) ? <Link aria-label="下个月" href={monthHref(1)}><ChevronRight size={15}/></Link> : <span aria-label="下个月" aria-disabled="true"><ChevronRight size={15}/></span>}
    </div></div>
    <div className="calendar-summary"><strong>{days.reduce((sum, day) => sum + day.count, 0)}</strong><span>条记录 · 月内 {days.length} 个活跃日</span></div>
    <div className="range-shortcuts" aria-label="日历快捷时间范围">{dateShortcuts(today).map(item => <Link aria-current={from === item.from && to === item.to ? "date" : undefined} key={item.label} href={activityHref("/", { from: item.from, to: item.to })}>{item.label}</Link>)}</div>
    <div className="calendar-weekdays" aria-hidden="true">{["一", "二", "三", "四", "五", "六", "日"].map(label => <span key={label}>{label}</span>)}</div>
    <div className="calendar-month-grid" ref={grid} role="group" aria-label={`${month} 每日记录`}>
      {cells.map((cell, index) => {
        const day = byDate.get(cell.date), count = day?.count || 0;
        const disabled = !cell.inMonth || cell.date < from || cell.date > to || cell.date > today;
        if (!cell.inMonth) return <span key={cell.date} className="calendar-day outside-month" aria-hidden="true">{cell.day}</span>;
        const label = `${cell.date}，${cell.date > today ? "尚未到来" : disabled ? "不在所选范围" : `${count} 条记录`}`;
        return <div className="calendar-day-wrap" key={cell.date} onMouseEnter={() => !disabled && setTipDate(cell.date)} onMouseLeave={() => setTipDate(null)}>
          {disabled ? <span className="calendar-day unavailable" aria-label={label} aria-disabled="true"><span>{cell.day}</span></span> : <Link href={activityHref("/experiences", { date: cell.date })} data-date={cell.date} className={`calendar-day${count ? " has-records" : ""}`} aria-current={cell.date === today ? "date" : undefined} aria-label={label} aria-describedby={tipDate === cell.date ? `${prefix}-${cell.date}` : undefined} tabIndex={cell.date === tabDate ? 0 : -1} onFocus={() => { setFocusedDate(cell.date); setTipDate(cell.date); }} onBlur={() => setTipDate(null)} onKeyDown={event => moveFocus(event, index)}><span>{cell.day}</span><small>{count ? `${count} 条` : "—"}</small></Link>}
          {tipDate === cell.date && !disabled ? <div className="calendar-day-tooltip" id={`${prefix}-${cell.date}`} role="tooltip"><b>{cell.date}</b>{day ? <><ul>{day.items.map(item => <li key={item.id}>{item.title}</li>)}</ul>{count > day.items.length ? <p>另有 {count - day.items.length} 条，点击日期查看全部。</p> : null}</> : <p>当天暂无记录</p>}</div> : null}
        </div>;
      })}
    </div>
    <footer className="calendar-footer"><span>悬停查看事项 · 点击回看经历</span><span>{timezone}</span></footer>
  </section>;
}
