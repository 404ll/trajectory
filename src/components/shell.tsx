"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Footprints,
  Files,
  Network,
  ChartNoAxesCombined,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { AnimatedThemeToggler } from "./animated-theme-toggler";
const nav = [
  ["/", "总览", LayoutDashboard],
  ["/experiences", "成长轨迹", Footprints],
  ["/reports", "周报档案", Files],
  ["/graph", "能力图谱", Network],
  ["/insights", "成长洞察", ChartNoAxesCombined],
  ["/settings", "设置", Settings],
] as const;
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("trajectory:sidebar") === "collapsed");
      const value = localStorage.getItem("trajectory:theme");
      const dark =
        value === "dark" ||
        (!value && matchMedia("(prefers-color-scheme: dark)").matches);
      setTheme(dark ? "dark" : "light");
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.documentElement.classList.toggle("dark", dark);
    } catch {
      /* 偏好存储不可用不影响业务 */
    }
  }, []);
  function toggle() {
    const value = !collapsed;
    setCollapsed(value);
    try {
      localStorage.setItem(
        "trajectory:sidebar",
        value ? "collapsed" : "expanded",
      );
    } catch {}
  }
  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <a className="skip" href="#main">
        跳至内容
      </a>
      <aside className="sidebar">
        <Link className="brand" href="/" title="Trajectory">
          <img src="/logo.png" alt="Trajectory" width="34" height="34" />
          <span>
            Trajectory<span className="brand-period">.</span>
          </span>
        </Link>
        <p className="nav-label">个人空间</p>
        <nav aria-label="主导航">
          {nav.map(([href, label, Icon]) => (
            <Link
              href={href}
              key={href}
              title={label}
              className={`nav-item ${path === href || (href !== "/" && path.startsWith(href)) ? "active" : ""}`}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <p>真实记录 · 证据可溯</p>
          <Link href="/settings" title="Agent 接入">
            Agent 接入
          </Link>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="row">
            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? "展开侧栏" : "收起侧栏"}
              aria-expanded={!collapsed}
            >
              {collapsed ? (
                <PanelLeftOpen size={20} />
              ) : (
                <PanelLeftClose size={20} />
              )}
            </button>
            <span>我的成长空间</span>
          </div>
          <AnimatedThemeToggler
            aria-label="切换主题"
            theme={theme}
            onThemeChange={(value) => {
              setTheme(value);
              document.documentElement.dataset.theme = value;
              try {
                localStorage.setItem("trajectory:theme", value);
              } catch {}
            }}
            title="切换主题"
          />
        </header>
        <main id="main" className="page-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
