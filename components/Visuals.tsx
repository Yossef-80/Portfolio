"use client";

// -----------------------------------------------------------
// فيجوالز المشاهد — كل مشهد له شكله الثابت
// حركة GSAP نفسها في Portfolio.tsx
// -----------------------------------------------------------

import { useEffect, useRef, useState, type CSSProperties } from "react";
import GuardrailStamp from "./GuardrailStamp";
import { jokes } from "@/lib/copy";

/* ---------- 0. التحميل: دايرة نقط بتتملي وتقف عند 99% ---------- */
export function LoaderVisual() {
  const dots = Array.from({ length: 14 });
  return (
    <div className="v-loader" aria-hidden="true">
      <div className="v-loader__ring">
        {dots.map((_, i) => (
          <span key={i} className="v-loader__dot" style={{ "--i": i } as CSSProperties} />
        ))}
        <span className="v-loader__num" data-loader-num>
          0%
        </span>
      </div>
    </div>
  );
}

/* ---------- 1. ولادة توكن: نقطة تنبض وتنفجر ---------- */
export function BirthVisual() {
  const sparks = Array.from({ length: 8 });
  return (
    <div className="v-birth" aria-hidden="true">
      <span className="v-birth__core" />
      <span className="v-birth__ring" />
      <span className="v-birth__ring v-birth__ring--2" />
      <span className="v-birth__ring v-birth__ring--3" />
      {sparks.map((_, i) => (
        <span
          key={i}
          className="v-birth__spark"
          style={{ "--i": i } as CSSProperties}
        />
      ))}
    </div>
  );
}

/* ---------- 2. أول فتوى: اسم عملاق + ختم ينزل ---------- */
export function FatwaVisual() {
  return (
    <div className="v-fatwa" aria-hidden="true">
      <h2 className="v-fatwa__name" data-fatwa-name>
        YOUSSEF
      </h2>
      <span className="v-fatwa__lie" data-fatwa-lie>
        invented the internet
      </span>
      <div className="v-fatwa__truth" data-fatwa-truth>
        <span className="v-fatwa__check">✓</span>
        <div>
          <b>VERIFIED</b>
          <p>CS grad · Ain Shams · builds AI — the actual facts.</p>
        </div>
      </div>
      <div className="v-fatwa__stamp" data-fatwa-stamp>
        <GuardrailStamp size={340} />
      </div>
    </div>
  );
}

/* ---------- 3. شنطة السفر: مكعبات بتنطّق وتنفجر ---------- */
export function SuitcaseVisual() {
  const cubes = ["React", "Python", "CV", "LLM", "SQL", "GSAP", "Agents", "MLOps"];
  return (
    <div className="v-suitcase" aria-hidden="true">
      <div className="v-suitcase__stage" data-suitcase-stage>
        <div className="v-suitcase__cubes">
          {cubes.map((c, i) => (
            <span key={c} className="v-suitcase__cube" style={{ "--i": i } as CSSProperties}>
              {c}
            </span>
          ))}
        </div>
        <div className="v-suitcase__bagwrap" data-bagwrap>
          <div className="v-suitcase__bag">
            <span className="v-suitcase__handle" />
            <span className="v-suitcase__lock" />
          </div>
        </div>
        <span className="v-suitcase__boom" data-boom />
      </div>
    </div>
  );
}

/* ---------- 4. العين: عدسة بتتبع الماوس وترسم مربعات ---------- */
export function EyeVisual() {
  const wrap = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const l = lens.current;
    if (!el || !l) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      l.style.transform = `translate(${x - 70}px, ${y - 70}px)`;
      l.style.opacity = "1";
    };
    const leave = () => {
      l.style.opacity = "0";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div className="v-eye" ref={wrap} aria-hidden="true">
      <div className="v-eye__boxes">
        <span className="v-eye__box" style={{ inset: "12% 58% 64% 8%" }}>
          <i>laptop · 99%</i>
        </span>
        <span className="v-eye__box" style={{ inset: "56% 12% 14% 46%" }}>
          <i>human · 97%</i>
        </span>
        <span className="v-eye__box v-eye__box--red" style={{ inset: "30% 30% 40% 34%" }}>
          <i>toaster?! · 97%</i>
        </span>
      </div>
      <div className="v-eye__lens" ref={lens}>
        <span className="v-eye__cross" />
      </div>
    </div>
  );
}

/* ---------- 5. المكتبة: رفوف + كشاف بيتبع الماوس ---------- */
export function LibraryVisual() {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--lx", `${e.clientX - r.left}px`);
      el.style.setProperty("--ly", `${e.clientY - r.top}px`);
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);

  const shelves = Array.from({ length: 5 });
  const books = Array.from({ length: 18 });

  return (
    <div className="v-lib" ref={wrap} aria-hidden="true">
      {shelves.map((_, s) => (
        <div className="v-lib__shelf" key={s}>
          {books.map((__, b) => (
            <span
              key={b}
              className="v-lib__book"
              style={{
                height: `${34 + ((b * 13 + s * 7) % 26)}px`,
                opacity: 0.35 + ((b * 7 + s * 3) % 6) * 0.11,
              }}
            />
          ))}
        </div>
      ))}
      <span className="v-lib__spot" />
      <span className="v-lib__paper v-lib__paper--1">cv_final_v7.pdf</span>
      <span className="v-lib__paper v-lib__paper--2">sahm_case.md</span>
    </div>
  );
}

/* ---------- 6. شركة Sahm: أربع موظفين + موافقة/رفض ---------- */
export function SahmVisual() {
  const [answer, setAnswer] = useState<null | "yes" | "no">(null);
  const agents = [
    { role: "Analyst", task: "reads the market" },
    { role: "Creative", task: "writes the ads" },
    { role: "Perf", task: "watches results" },
    { role: "Manager", task: "moves the paper" },
  ];
  return (
    <div className="v-sahm">
      <div className="v-sahm__office" aria-hidden="true">
        {agents.map((a, i) => (
          <div className="v-sahm__desk" key={a.role} style={{ "--i": i } as CSSProperties}>
            <span className="v-sahm__paper" />
            <b>{a.role}</b>
            <i>{a.task}</i>
          </div>
        ))}
        <span className="v-sahm__flow" />
      </div>

      <div className="v-sahm__decision">
        <p className="v-sahm__ask">
          <span className="v-sahm__coin">EGP 100,000</span> — approve the full budget?
        </p>
        {!answer && (
          <div className="v-sahm__btns">
            <button className="btn btn--yes" onClick={() => setAnswer("yes")}>
              موافق
            </button>
            <button className="btn btn--no" onClick={() => setAnswer("no")}>
              ارفض
            </button>
          </div>
        )}
        {answer === "yes" && (
          <p className="v-sahm__reply v-sahm__reply--yes">
            ✗ Blocked. No peso leaves without your signature — that&apos;s the point of Sahm.
          </p>
        )}
        {answer === "no" && (
          <p className="v-sahm__reply v-sahm__reply--no" dir="rtl">
            {jokes.reject.ar} <span dir="ltr">…just kidding. 0 spent. 🫡</span>
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------- 7. المصحّح: ورقة CV + قلم أحمر ---------- */
export function GraderVisual() {
  const lines = [
    { t: "Youssef — AI Engineer", ok: true },
    { t: "Built 12 production ML systems at FAANG", ok: false },
    { t: "Shipped Sahm ad-agent pipeline (team of 5)", ok: true },
    { t: "Expert in everything, including humility", ok: false },
    { t: "Ain Shams · CS · 2024", ok: true },
  ];
  return (
    <div className="v-cv" aria-hidden="true">
      <div className="v-cv__paper">
        {lines.map((l, i) => (
          <p key={i} className={l.ok ? "" : "is-fake"}>
            <span>{l.t}</span>
            {!l.ok && <em>rewrite ✎</em>}
          </p>
        ))}
        <span className="v-cv__pen" />
      </div>
    </div>
  );
}

/* ---------- 8. القمع: ناس بتتزحلق وتتصفّى ---------- */
export function FunnelVisual() {
  const people = Array.from({ length: 9 });
  return (
    <div className="v-funnel" aria-hidden="true">
      <div className="v-funnel__tube">
        {people.map((_, i) => (
          <span key={i} className="v-funnel__person" style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
      <div className="v-funnel__mouth" />
      <div className="v-funnel__out">
        <span className="v-funnel__msg">Hey! Interested →</span>
        <span className="v-funnel__msg">WhatsApp ✓</span>
        <span className="v-funnel__msg">Deal ✓</span>
      </div>
      <div className="v-funnel__stats">
        <b data-count="12400">0</b> saw it · <b data-count="860">0</b> curious ·{" "}
        <b data-count="41">0</b> messaged
      </div>
    </div>
  );
}

/* ---------- 9. خريطة الرحلة ---------- */
export function MapVisual() {
  return (
    <div className="v-map" aria-hidden="true">
      <svg viewBox="0 0 560 240" className="v-map__svg">
        <path
          d="M60 180 C 160 60, 240 220, 340 110 S 480 60, 520 70"
          fill="none"
          stroke="#9dff3c"
          strokeWidth="3"
          strokeDasharray="10 8"
          className="v-map__path"
        />
        <g className="v-map__node" transform="translate(60,180)">
          <circle r="14" />
          <text y="40" textAnchor="middle">Ain Shams</text>
        </g>
        <g className="v-map__node" transform="translate(340,110)">
          <circle r="14" />
          <text y="40" textAnchor="middle">Startup</text>
        </g>
        <g className="v-map__node v-map__node--locked" transform="translate(520,70)">
          <rect x="-13" y="-13" width="26" height="26" rx="5" />
          <text y="42" textAnchor="middle">DEY · HireReady</text>
        </g>
        <circle className="v-map__rider" r="10" fill="#9dff3c" opacity="0" />
      </svg>
      <span className="v-map__key">🔑 held by: recruiter</span>
    </div>
  );
}
