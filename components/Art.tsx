"use client";

// رسومات SVG لكل فيلم — الخطوط اللي عليها className="draw" بتترسم لما الفيلم يظهر
import { useState } from "react";
import { agents, jokes, sahm, type Lang } from "@/lib/copy";
import { stage } from "@/lib/stage";

const line = { fill: "none", stroke: "var(--a)", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const D = ({ d, c }: { d: string; c?: string }) => <path className="draw" pathLength={1} d={d} {...line} stroke={c ?? line.stroke} />;

export function Countdown() {
  return (
    <svg viewBox="0 0 200 200" className="art art--count" aria-hidden="true">
      <circle cx="100" cy="100" r="84" {...line} />
      <circle cx="100" cy="100" r="68" {...line} strokeWidth={1.5} />
      <path d="M100 4 V196 M4 100 H196" {...line} strokeWidth={1} opacity={0.5} />
      <path className="sweep" d="M100 100 L100 16" {...line} />
    </svg>
  );
}

export function Clapper({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 220 180" className="clapper" aria-hidden="true">
      <g className="clapper__top">
        <rect x="16" y="24" width="190" height="30" rx="4" fill="#111" stroke="#fff" strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${34 + i * 36} 25 h18 l-14 28 h-18 z`} fill="#fff" />
        ))}
      </g>
      <rect x="16" y="58" width="190" height="104" rx="8" fill="#111" stroke="#fff" strokeWidth="2" />
      <text x="111" y="102" textAnchor="middle" fill="#fff" fontSize="28" fontWeight="800">ACTION!</text>
      <text x="111" y="138" textAnchor="middle" fill="#9dff3c" fontSize="14" letterSpacing="3">{label}</text>
    </svg>
  );
}

export function VisionArt() {
  return (
    <svg viewBox="0 0 420 130" className="art" aria-hidden="true">
      <D d="M14 34 V14 H34 M386 14 H406 V34 M406 96 V116 H386 M34 116 H14 V96" />
      <D d="M50 96 h82 l10 12 h-102 z M58 96 V42 h66 v54" />
      <D d="M40 30 h102 v84 h-102 z" c="var(--b)" />
      <D d="M262 50 q0 -16 18 -16 h56 q18 0 18 16 v52 h-92 z M282 34 q4 -16 26 0 M330 34 q4 -16 26 0" />
      <D d="M250 24 h118 v90 h-118 z" c="#ff4d6d" />
      <text x="42" y="24" className="art__tag">laptop 99%</text>
      <text x="252" y="18" className="art__tag" fill="#ff4d6d">toaster?! 97%</text>
      <rect className="scanline" x="14" y="14" width="3" height="102" fill="var(--a)" />
    </svg>
  );
}

export function SahmArt({ lang }: { lang: Lang }) {
  const [sel, setSel] = useState(0);
  const [locks, setLocks] = useState(0);
  const [rejected, setRejected] = useState(false);
  const pick = (i: number) => {
    stage.agent = i;
    setSel(i);
  };
  return (
    <div className="heist">
      <div className="crew" role="group" aria-label="Sahm agents">
        {agents.map((a, i) => (
          <button key={a.name} className={`crew__card ${sel === i ? "is-on" : ""}`} onClick={() => pick(i)} onMouseEnter={() => pick(i)}>
            <Mugshot i={i} />
            <b>{a.name}</b>
          </button>
        ))}
      </div>
      <p className="crew__does">{agents[sel].does[lang]}</p>

      <div className="vault">
        <svg viewBox="0 0 120 120" className={`vault__door ${locks === 2 ? "is-open" : ""}`} aria-hidden="true">
          <rect x="6" y="6" width="108" height="108" rx="14" {...line} />
          <g className="vault__wheel">
            <circle cx="60" cy="54" r="26" {...line} />
            <path d="M60 20 V88 M26 54 H94 M36 30 L84 78 M84 30 L36 78" {...line} strokeWidth={2} />
          </g>
          {[42, 78].map((x, i) => (
            <circle key={x} cx={x} cy="100" r="6" fill={locks > i ? "#7cffb2" : "#ff4d4d"} />
          ))}
        </svg>
        <div className="vault__side" dir={lang === "ar" ? "rtl" : "ltr"}>
          <p>
            {locks === 2
              ? lang === "en" ? "Approved by you. Only now would anything reach Meta." : "وافقت بنفسك. دلوقتي بس ممكن حاجة توصل لـMeta"
              : lang === "en" ? "EGP 100,000 (demo). Two locks before anything changes on Meta." : "100 ألف جنيه (demo). قفلين قبل أي تغيير على Meta"}
          </p>
          {locks < 2 ? (
            <div className="vault__btns">
              <button className="btn btn--yes" onClick={() => { setRejected(false); setLocks(locks + 1); }}>
                {locks === 0 ? (lang === "en" ? "1. Review the diff" : "1. راجع التغيير") : lang === "en" ? "2. Confirm" : "2. أكّد"}
              </button>
              <button className="btn" onClick={() => { setRejected(true); setLocks(0); }}>
                {lang === "en" ? "Reject" : "ارفض"}
              </button>
            </div>
          ) : (
            <button className="btn" onClick={() => setLocks(0)}>↺</button>
          )}
          {rejected && <p className="vault__joke">{jokes.reject[lang]}</p>}
        </div>
      </div>

      {sahm.myRole[lang] && <p className="heist__role">★ {sahm.myRole[lang]}</p>}
      <a className="heist__link" href={sahm.url} target="_blank" rel="noreferrer">sahm-ai.vercel.app ↗</a>
    </div>
  );
}

function Mugshot({ i }: { i: number }) {
  const prop = [
    <g key="0"><circle cx="38" cy="36" r="8" /><path d="M44 42 l7 8" /></g>, // عدسة
    <path key="1" d="M32 40 l8 -4 8 4 8 -4 v14 l-8 4 -8 -4 -8 4 z" />, // خريطة
    <path key="2" d="M36 52 l16 -20 5 4 -16 20 -7 2 z" />, // فرشة
    <path key="3" d="M34 52 v-10 M42 52 v-18 M50 52 v-13 M30 53 h26" />, // أرقام
    <path key="4" d="M36 53 l12 -13 a7 7 0 1 0 -3 -4 M48 40 l4 3" />, // مفك
  ][i];
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="20" r="11" />
      <path d="M6 54 c2 -26 32 -26 34 -6 M13 14 h22 M17 14 q7 -12 14 0" />
      <g stroke="var(--b)">{prop}</g>
    </svg>
  );
}

export function SchoolArt() {
  return (
    <svg viewBox="0 0 420 130" className="art" aria-hidden="true">
      <D d="M30 16 h120 v100 h-120 z M46 40 h80 M46 58 h66 M46 76 h84 M46 94 h50" />
      <D d="M40 58 c10 -18 76 -16 82 0 c-6 16 -76 18 -86 4" c="var(--b)" />
      <D d="M170 66 c30 -30 60 -20 80 0 M238 56 l14 11 -18 4" c="var(--b)" />
      <D d="M290 66 a40 40 0 1 0 80 0 a40 40 0 1 0 -80 0 M308 68 l15 15 28 -32" />
    </svg>
  );
}

export function AdArt({ lang }: { lang: Lang }) {
  return (
    <svg viewBox="0 0 420 130" className="art art--ad" aria-hidden="true">
      <path className="burst" d="M70 8 l12 30 32 -14 -14 32 30 12 -30 12 14 30 -32 -14 -12 30 -12 -30 -32 14 14 -30 -30 -12 30 -12 -14 -32 32 14 z" fill="var(--b)" />
      <text x="70" y="74" textAnchor="middle" fontSize="17" fontWeight="900" fill="#170016">NEW!</text>
      <text x="270" y="52" textAnchor="middle" className="art__ad" fill="var(--a)">{lang === "en" ? "FREE YOUSSEF*" : "يوسف هدية*"}</text>
      <text x="270" y="86" textAnchor="middle" fontSize="12" fill="#fff" opacity="0.8">{lang === "en" ? "*not actually free. Ask him." : "*مش ببلاش بجد. اسأله"}</text>
      <D d="M160 104 h220" />
    </svg>
  );
}

export function MapArt() {
  return (
    <svg viewBox="0 0 420 130" className="art" aria-hidden="true">
      <D d="M40 90 C 100 10, 150 130, 210 62 S 330 100, 380 40" />
      {[[40, 90, "Ain Shams"], [210, 62, "Startup"], [380, 40, "DEY HireReady"]].map(([x, y, t]) => (
        <g key={t as string}>
          <circle cx={x as number} cy={y as number} r="9" fill="var(--a)" />
          <text x={x as number} y={(y as number) + 30} textAnchor="middle" className="art__tag">{t}</text>
        </g>
      ))}
    </svg>
  );
}
