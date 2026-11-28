"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="empty" role="alert">
      <h1>暂时无法打开</h1>
      <p>请检查连接后重试。</p>
      <button className="button" onClick={reset}>
        重试
      </button>
    </section>
  );
}
