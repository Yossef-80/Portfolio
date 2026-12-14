"use client";

// -----------------------------------------------------------
// كروت الـFAQ — بديل الشات (من غير LLM خالص)
// ضغطة سؤال = جواب مكتوب + ختم المصدر
// أكتر من ضغطة سريعة = «Rate limit!»
// -----------------------------------------------------------

import { useCallback, useRef, useState } from "react";
import { faq, jokes, type Mode } from "@/lib/copy";
import GuardrailStamp from "./GuardrailStamp";

export default function FaqDeck({
  lang,
  mode,
}: {
  lang: "en" | "ar";
  mode: Mode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [blocked, setBlocked] = useState(false);
  const clicks = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const answer = open !== null ? faq[open] : null;
  const fullText = answer ? answer.a[lang] : "";

  const type = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setTyped("");
    let i = 0;
    const step = () => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i < text.length) timer.current = setTimeout(step, 16);
    };
    timer.current = setTimeout(step, 120);
  }, []);

  const pick = (i: number) => {
    // rate limit بسيط: أكتر من 5 ضغطات في ثانيتين
    const now = Date.now();
    clicks.current = [...clicks.current.filter((c) => now - c < 2000), now];
    if (clicks.current.length > 5) {
      setBlocked(true);
      setOpen(null);
      setTyped("");
      setTimeout(() => setBlocked(false), 1800);
      return;
    }
    if (open === i) {
      setOpen(null);
      setTyped("");
      return;
    }
    setOpen(i);
    type(faq[i].a[lang]);
  };

  return (
    <div className="faq">
      <div className="faq__chips">
        {faq.map((card, i) => (
          <button
            key={i}
            className={`faq__chip ${open === i ? "is-open" : ""} ${
              card.guardrail ? "is-guardrail" : ""
            }`}
            onClick={() => pick(i)}
            aria-expanded={open === i}
          >
            {card.q[lang]}
          </button>
        ))}
      </div>

      {blocked && (
        <div className="faq__answer faq__answer--blocked" dir={lang === "ar" ? "rtl" : "ltr"}>
          <span className="faq__rate">429</span> {jokes.rateLimit[lang]}
        </div>
      )}

      {!blocked && answer && (
        <div
          className={`faq__answer ${answer.guardrail ? "faq__answer--guardrail" : ""}`}
          dir={lang === "ar" ? "rtl" : "ltr"}
        >
          {answer.guardrail ? (
            <div className="faq__guardrail-row">
              <span className="faq__mini-stamp">
                <GuardrailStamp size={92} />
              </span>
              <p>{typed || fullText}</p>
            </div>
          ) : (
            <p>{typed || fullText}</p>
          )}
          <span className="faq__source">
            source: {answer.source}
          </span>
        </div>
      )}

      {!answer && !blocked && (
        <div className="faq__hint" dir={lang === "ar" ? "rtl" : "ltr"}>
          {lang === "ar"
            ? "اضغط أي سؤال — الجواب من كارت مكتوب يدويًا، مفيش تأليف."
            : "Pick a question — every answer comes from a hand-written card. No making things up."}
        </div>
      )}
    </div>
  );
}
