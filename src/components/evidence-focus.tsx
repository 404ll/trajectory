"use client";
import { useEffect } from "react";
export function EvidenceFocus({ versionId }: { versionId: string }) {
  useEffect(() => {
    function reveal() {
      document
        .querySelectorAll("[data-cited]")
        .forEach((node) => node.removeAttribute("data-cited"));
      let id: string;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      if (!id.startsWith("evidence-") && !id.startsWith("annotation-")) return;
      const target = document.getElementById(id);
      if (!target) return;
      target.dataset.cited = "true";
      target.tabIndex = -1;
      target.scrollIntoView({ block: "nearest" });
      target.focus({ preventScroll: true });
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [versionId]);
  return null;
}
