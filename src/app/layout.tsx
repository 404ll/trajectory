import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import "./globals.css";
import "./activity.css";
export const metadata: Metadata = {
  title: "Trajectory · 成长轨迹",
  description: "可追溯的个人成长记录",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
