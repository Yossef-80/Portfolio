"use client";

// كروت أسئلة مكتوبة يدويًا — من غير LLM
import { useRef, useState } from "react";
import { faq, jokes, type Lang } from "@/lib/copy";
import { playClick } from "@/lib/sound";

export default function FaqDeck({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);
  const clicks = useRef<number[]>([]);

  const pick = (i: number) => {
    playClick();
    const now = Date.now();
    clicks.current = [...clicks.current.filter((c) => now - c < 2000), now];
    if (clicks.current.length > 5) {
      setBlocked(true);
      setTimeout(() => setBlocked(false), 1800);
      return;
    }
    setOpen(open === i ? null : i);
  };

  return (
    <div className="faq">
      <div className="faq__chips">
        {faq.map((c, i) => (
          <button key={i} className={`chip ${open === i ? "is-on" : ""}`} onClick={() => pick(i)} aria-expanded={open === i}>
            {c.q[lang]}
          </button>
        ))}
      </div>
      <p className="faq__answer" aria-live="polite" dir={lang === "ar" ? "rtl" : "ltr"}>
        {blocked ? jokes.rateLimit[lang] : open !== null ? faq[open].a[lang] : ""}
      </p>
    </div>
  );
}
