"use client";
import { useState } from "react";
import { Sparkles } from "lucide-react";

export function JourneyLayout({ controls, filters, summary, sidebar, detail, children }: {
  controls: React.ReactNode; filters: React.ReactNode; summary: React.ReactNode;
  sidebar: React.ReactNode; detail: boolean; children: React.ReactNode;
}) {
  const [showInsights, setShowInsights] = useState(true);
  return <div className="journey-workspace">
    <div className="heading"><h1>成长轨迹</h1><div className="row">{controls}{!detail ? <button className={`button secondary insight-toggle${showInsights ? " selected" : ""}`} aria-expanded={showInsights} aria-controls="journey-sidebar" onClick={() => setShowInsights(value => !value)}><Sparkles size={14}/>洞察</button> : null}</div></div>
    {filters}{summary}
    <div className={`journey-columns${detail ? " with-detail" : ""}${!detail && !showInsights ? " insights-hidden" : ""}`}>
      {children}{detail || showInsights ? <div id="journey-sidebar">{sidebar}</div> : null}
    </div>
  </div>;
}
