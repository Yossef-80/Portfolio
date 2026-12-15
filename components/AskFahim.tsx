"use client";

import { useEffect, useRef, useState } from "react";
import Fahim from "./Fahim";
import type { Expression, Lang } from "@/lib/copy";
import { answerQuestion, QUICK_PROMPTS, type ChatAction } from "@/lib/fahimBrain";
import { playClick } from "@/lib/sound";

interface Msg {
  id: number;
  from: "user" | "fahim";
  text: string;
  mood?: Expression;
  action?: ChatAction;
}

export default function AskFahim({
  open,
  onClose,
  lang,
  onJump,
  onCopyEmail,
}: {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  onJump: (id: string) => void;
  onCopyEmail: () => void;
}) {
  const dir = lang === "ar" ? "rtl" : "ltr";
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typed, setTyped] = useState("");
  const [mood, setMood] = useState<Expression>("excited");
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const last = msgs[msgs.length - 1];
  useEffect(() => {
    if (!last || last.from !== "fahim") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(last.text);
      return;
    }
    setTyped("");
    let idx = 0;
    const timer = setInterval(() => {
      idx += 2;
      setTyped(last.text.slice(0, idx));
      if (idx >= last.text.length) clearInterval(timer);
    }, 18);
    return () => clearInterval(timer);
  }, [last?.id, last?.text, last?.from]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [msgs, typed]);

  if (!open) return null;

  const ask = (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    playClick();
    const res = answerQuestion(clean, lang);
    const uid = nextId.current++;
    const fid = nextId.current++;
    setMood(res.mood);
    setMsgs((prev) => [
      ...prev,
      { id: uid, from: "user", text: clean },
      { id: fid, from: "fahim", text: res.text, mood: res.mood, action: res.action },
    ]);
    setInput("");
  };

  const runAction = (action: ChatAction) => {
    playClick();
    if (action.copyEmail) onCopyEmail();
    else if (action.target) onJump(action.target);
    else if (action.href) window.open(action.href, "_blank", "noreferrer");
  };

  return (
    <div className="chat-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Ask Fahim">
      <div className="chat" dir={dir} onClick={(e) => e.stopPropagation()}>
        <header className="chat__head">
          <div className="chat__who">
            <Fahim expression={mood} size={46} director trackMouse={false} />
            <div>
              <strong>{lang === "en" ? "Ask Fahim (Local AI Script)" : "اسأل فهيم (محلي 100%)"}</strong>
              <small>{lang === "en" ? "BM25 keyword retrieval · zero LLM cost" : "بحث ذكي محلي بدون API خارجي"}</small>
            </div>
          </div>
          <button className="chat__close" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="chat__body" ref={bodyRef}>
          {msgs.length === 0 ? (
            <p className="chat__empty">
              {lang === "en"
                ? "Camera's rolling! Pick a quick question below or ask anything about Youssef's skills, Bitline AI, Sahm, or xmegacorner.com."
                : "الكاميرا دايرة! اختار سؤال سريع تحت أو اكتب أي سؤال عن مهارات يوسف، Bitline AI، سهم، أو xmegacorner.com."}
            </p>
          ) : (
            msgs.map((m, idx) => {
              const isLatestFahim = idx === msgs.length - 1 && m.from === "fahim";
              const text = isLatestFahim ? typed : m.text;
              const typing = isLatestFahim && typed.length < m.text.length;
              return (
                <div key={m.id} className={`chat__msg chat__msg--${m.from}`}>
                  <p>
                    {text}
                    {typing && <span className="chat__cursor" aria-hidden="true">|</span>}
                  </p>
                  {m.action && !typing && (
                    <button className="card__link" onClick={() => runAction(m.action!)}>
                      {m.action.label[lang]}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="chat__prompts">
          {QUICK_PROMPTS[lang].map((q) => (
            <button key={q} className="chip" onClick={() => ask(q)}>{q}</button>
          ))}
        </div>

        <form
          className="chat__form"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === "en" ? "Ask about stack, projects, Bitline AI…" : "اسأل عن المهارات، المشاريع، Bitline AI…"}
          />
          <button type="submit" className="btn btn--yes">
            {lang === "en" ? "Ask" : "اسأل"}
          </button>
        </form>
      </div>
    </div>
  );
}
