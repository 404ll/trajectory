import Markdown from "react-markdown";
import { safeUrl } from "@/lib/rules";
export function SafeMarkdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <Markdown
        skipHtml
        urlTransform={(url) =>
          url.startsWith("#") ? url : (safeUrl(url) ?? "")
        }
        components={{
          a: ({ href, children }) =>
            href ? (
              <a href={href} rel="noreferrer noopener">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
          img: ({ alt }) => <span>[图片：{alt ?? "已省略"}]</span>,
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
