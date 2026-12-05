"use client";
import Link from "next/link";
import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { activityHref, dateShortcuts } from "@/lib/calendar";

export function DateRangePicker({ path, values, from, to, today, allowAll = false }: {
  path: string; values: Record<string, string | undefined>; from?: string; to?: string; today: string; allowAll?: boolean;
}) {
  const retained = Object.fromEntries(Object.entries(values).filter(([key, value]) => value && !["date", "from", "to", "cursorTime", "cursorId", "detail", "version"].includes(key)));
  return <details className="time-picker" key={`${from}:${to}`}>
    <summary className="button secondary"><CalendarDays size={14}/>{from ? from === to ? from.replaceAll("-", ".") : `${from.replaceAll("-", ".")} — ${to?.replaceAll("-", ".")}` : "全部时间"}<ChevronDown size={12}/></summary>
    <div className="time-picker-body">
      <div className="range-shortcuts">{allowAll ? <Link href={activityHref(path, retained)}>全部</Link> : null}{dateShortcuts(today).map(item => <Link key={item.label} href={activityHref(path, retained, { from: item.from, to: item.to })}>{item.label}</Link>)}</div>
      <RangeForm key={`${from}:${to}`} path={path} retained={retained} from={from || today.slice(0, 7) + "-01"} to={to || today} today={today}/>
    </div>
  </details>;
}

function RangeForm({ path, retained, from, to, today }: { path: string; retained: Record<string, string | undefined>; from: string; to: string; today: string }) {
  const [start, setStart] = useState(from);
  return <form action={path} className="stack">
    {Object.entries(retained).map(([key, value]) => <input key={key} type="hidden" name={key} value={value}/>)}
    <label>开始日期<input type="date" name="from" aria-label="开始日期" required max={today} value={start} onChange={event => setStart(event.target.value)}/></label>
    <label>结束日期<input type="date" name="to" aria-label="结束日期" required min={start} max={today} defaultValue={to}/></label>
    <button className="button">应用</button>
  </form>;
}
