"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { launch, plainClick, reducedMotion } from "./flight";

/** Wadah kartu terbuka (grid /work, kipas di footer): klik = kartu terbang ke halamannya. */
export function CardGrid({ children, className = "kartu-grid" }: { children: ReactNode; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduce = reducedMotion();
    const click = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".mcard");
      const href = card?.getAttribute("href");
      if (!card || !href || !plainClick(e)) return;
      if (launch(card, href, router)) e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".mcard");
      if (!card || e.pointerType !== "mouse" || reduce) return;
      const r = card.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width;
      const fy = (e.clientY - r.top) / r.height;
      card.querySelector<HTMLElement>(".mcard__tilt")!.style.transform = `rotateX(${((0.5 - fy) * 16).toFixed(1)}deg) rotateY(${((fx - 0.5) * 20).toFixed(1)}deg)`;
      card.style.setProperty("--mx", `${(fx * 100).toFixed(0)}%`);
      card.style.setProperty("--my", `${(fy * 100).toFixed(0)}%`);
    };
    const out = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".mcard");
      if (card && !card.contains(e.relatedTarget as Node)) card.querySelector<HTMLElement>(".mcard__tilt")!.style.transform = "";
    };
    el.addEventListener("click", click, true);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerout", out);
    return () => {
      el.removeEventListener("click", click, true);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerout", out);
    };
  }, [router]);

  return (
    <div className={className} ref={host}>
      {children}
    </div>
  );
}
