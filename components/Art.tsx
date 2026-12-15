"use client";

// رسومات SVG لكل فيلم — الخطوط اللي عليها className="draw" بتترسم لما الفيلم يظهر
import Link from "next/link";
import { useState } from "react";
import { agents, jokes, sahm, type Lang } from "@/lib/copy";
import { playClick } from "@/lib/sound";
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

export function VisionArt({ lang }: { lang: Lang }) {
  const [conf, setConf] = useState(0.75);
  const [fast, setFast] = useState(true);
  const showFocused = 0.99 >= conf;
  const showToaster = 0.97 >= conf;
  const showCoffee = 0.64 >= conf;
  const activeCount = [showFocused, showToaster, showCoffee].filter(Boolean).length;

  const updateConf = (val: number) => {
    setConf(val);
    stage.cvConf = val;
  };
  const setPipeline = (isFast: boolean) => {
    playClick();
    setFast(isFast);
    stage.cvFast = isFast;
  };

  const note =
    conf <= 0.64
      ? lang === "en"
        ? "Low threshold: 3/3 boxes active — catching gaze, coffee, and… a toaster?!"
        : "عتبة قليلة: 3/3 مربعات شغّالة — لقطنا التركيز والقهوة و… توستر؟!"
      : conf <= 0.97
        ? lang === "en"
          ? "Balanced: attentive student locked (99%), coffee filtered out, Fahim still a toaster?!"
          : "متوازن: الطالب المركّز مقفول (99%)، القهوة اتفلترت، ولسه فهيم طالع توستر؟!"
        : lang === "en"
          ? "Strict (>97%): false toaster alarm silenced — only 99% attentive detection remains."
          : "صارم (>97%): اتخلّصنا من التوستر الوهمي — بس رصد التركيز 99% اللي عدّى.";

  return (
    <div className="demo-wrap">
      <svg viewBox="0 0 420 148" className="art" aria-hidden="true">
        {/* إطار الكاميرا وخطوط الشبكة */}
        <rect x="8" y="6" width="404" height="136" rx="10" fill="#070d14" stroke="#35e1ff38" strokeWidth="1.5" />
        <g stroke="#35e1ff14" strokeWidth="1">
          <line x1="140" y1="26" x2="140" y2="140" />
          <line x1="280" y1="26" x2="280" y2="140" />
          <line x1="12" y1="82" x2="408" y2="82" />
        </g>

        {/* شريط الحالة فوق */}
        <circle cx="23" cy="18" r="4" fill="#ff4d6d" className="hud-blink" />
        <text x="32" y="21.5" fontSize="10" fontWeight="800" fill="#f1f6ee" letterSpacing="1">LIVE · YOLOv8</text>
        <text x="402" y="21.5" textAnchor="end" fontSize="10" fontWeight="700" fill={fast ? "#35e1ff" : "#9aa39a"}>
          {fast ? "27ms (-35%) · >90% acc" : "42ms · >90% acc"}
        </text>

        {/* زوايا الكاميرا */}
        <D d="M16 40 V30 H26 M394 30 H404 V40 M404 126 V136 H394 M26 136 H16 V126" />

        {/* 1: طالب مركّز قدام اللابتوب + نقاط التتبع وخط النظر (99%) */}
        <g style={{ opacity: showFocused ? 1 : 0.16, transition: "opacity .25s" }}>
          <rect x="26" y="42" width="126" height="88" rx="4" fill="#35e1ff0d" stroke="#35e1ff" strokeWidth="1.8" />
          <rect x="26" y="31" width="76" height="13" rx="3" fill="#35e1ff" />
          <text x="31" y="40.5" fontSize="9.5" fontWeight="800" fill="#06070a">focused 99%</text>
          {/* شخص + لابتوب */}
          <circle cx="60" cy="68" r="13" fill="none" stroke="#eaffe0" strokeWidth="2.2" />
          <path d="M40 116 c2 -18 38 -18 40 0" fill="none" stroke="#eaffe0" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M96 112 h38 l6 8 h-50 z M104 112 V78 h32 v34" fill="none" stroke="#8a7dff" strokeWidth="2.2" strokeLinejoin="round" />
          {/* نقاط Keypoints وخط النظر */}
          <circle cx="56" cy="66" r="2.2" fill="#35e1ff" />
          <circle cx="65" cy="66" r="2.2" fill="#35e1ff" />
          <circle cx="60" cy="72" r="2" fill="#8a7dff" />
          <line x1="65" y1="66" x2="104" y2="90" stroke="#35e1ff" strokeWidth="1.4" strokeDasharray="3 3" />
        </g>

        {/* 2: مج قهوة (64%) */}
        <g style={{ opacity: showCoffee ? 1 : 0.16, transition: "opacity .25s" }}>
          <rect x="166" y="66" width="68" height="64" rx="4" fill="#ffd1660c" stroke="#ffd166" strokeWidth="1.6" />
          <rect x="166" y="55" width="62" height="13" rx="3" fill="#ffd166" />
          <text x="170" y="64.5" fontSize="9.5" fontWeight="800" fill="#06070a">coffee 64%</text>
          <path d="M182 90 h26 v28 h-26 z M208 95 q10 0 10 9 t-10 9" fill="none" stroke="#ffd166" strokeWidth="2.2" />
          <path d="M189 84 q3 -6 0 -10 M199 84 q3 -6 0 -10" fill="none" stroke="#ffd166" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* 3: فهيم متصنف توستر بالغلط (97%) */}
        <g style={{ opacity: showToaster ? 1 : 0.16, transition: "opacity .25s" }}>
          <rect x="250" y="42" width="144" height="88" rx="4" fill="#ff4d6d12" stroke="#ff4d6d" strokeWidth="1.8" />
          <rect x="250" y="31" width="82" height="13" rx="3" fill="#ff4d6d" />
          <text x="255" y="40.5" fontSize="9.5" fontWeight="800" fill="#fff">toaster?! 97%</text>
          {/* جسم فهيم بالبيريه */}
          <path d="M294 64 C296 52 344 50 350 62 Z" fill="#1b1b22" stroke="#ff4d6d" strokeWidth="1.8" />
          <ellipse cx="322" cy="92" rx="30" ry="26" fill="#0d1710" stroke="#9dff3c" strokeWidth="2.2" />
          <circle cx="312" cy="88" r="4.5" fill="#eaffe0" />
          <circle cx="332" cy="88" r="4.5" fill="#eaffe0" />
          <ellipse cx="322" cy="103" rx="4.5" ry="5.5" fill="#eaffe0" />
        </g>

        <rect className={`scanline ${fast ? "is-fast" : ""}`} x="14" y="28" width="3" height="108" fill="var(--a)" />
      </svg>

      <div className="demo-bar" dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="demo-bar__top">
          <label htmlFor="conf-slider">
            {lang === "en" ? "Confidence" : "حد الثقة"}: <b>{Math.round(conf * 100)}%</b>
          </label>
          <div className="demo-bar__meta">
            <span className="demo-bar__count">{activeCount}/3</span>
            <div className="redpen__byok" role="group" aria-label="Inference mode">
              <button type="button" className={!fast ? "is-on" : ""} onClick={() => setPipeline(false)}>
                {lang === "en" ? "Standard" : "عادي"}
              </button>
              <button type="button" className={fast ? "is-on" : ""} onClick={() => setPipeline(true)}>
                {lang === "en" ? "Parallel -35%" : "متوازي -35%"}
              </button>
            </div>
          </div>
        </div>
        <input
          id="conf-slider"
          type="range"
          min="0.4"
          max="0.99"
          step="0.01"
          value={conf}
          onChange={(e) => updateConf(parseFloat(e.target.value))}
        />
        <p className="demo-bar__note">{note}</p>
      </div>
    </div>
  );
}

export function SahmArt({ lang }: { lang: Lang }) {
  const [sel, setSel] = useState(0);
  const [locks, setLocks] = useState(0);
  const [rejected, setRejected] = useState(false);
  const pick = (i: number) => {
    if (stage.agent !== i) playClick();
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
              <button className="btn btn--yes" onClick={() => { playClick(); setRejected(false); setLocks(locks + 1); }}>
                {locks === 0 ? (lang === "en" ? "1. Review the diff" : "1. راجع التغيير") : lang === "en" ? "2. Confirm" : "2. أكّد"}
              </button>
              <button className="btn" onClick={() => { playClick(); setRejected(true); setLocks(0); }}>
                {lang === "en" ? "Reject" : "ارفض"}
              </button>
            </div>
          ) : (
            <button className="btn" onClick={() => { playClick(); setLocks(0); }}>↺</button>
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

export function SchoolArt({ lang }: { lang: Lang }) {
  const [fixed, setFixed] = useState(false);
  const [provider, setProvider] = useState<"Groq" | "Gemini">("Groq");
  const toggleFixed = () => {
    playClick();
    setFixed((v) => {
      const next = !v;
      stage.cvFixed = next;
      return next;
    });
  };
  const pickProvider = (p: "Groq" | "Gemini") => {
    playClick();
    setProvider(p);
  };
  const score = fixed ? 92 : 54;
  const accent = fixed ? "#7cffb2" : "#ff6b6b";
  const circ = 264;
  const offset = circ * (1 - score / 100);

  return (
    <div className="demo-wrap">
      <svg viewBox="0 0 420 138" className="art" aria-hidden="true">
        {/* ورقة الـCV */}
        <rect x="18" y="10" width="128" height="118" rx="10" fill="#0b1116" stroke="var(--a)" strokeWidth="2.4" />
        <circle cx="40" cy="31" r="10" fill="var(--a)" opacity="0.85" />
        <rect x="57" y="24" width="68" height="6" rx="3" fill="#eaffe0" />
        <rect x="57" y="34" width="46" height="4" rx="2" fill="#9aa39a" />
        <line x1="28" y1="49" x2="136" y2="49" stroke="#ffffff26" strokeWidth="1.5" />

        {/* أسطر الـCV مع علامات القلم الأحمر / الصح */}
        <rect x="28" y="59" width="92" height="5" rx="2.5" fill="#9aa39a" />
        <rect x="28" y="75" width={fixed ? 94 : 62} height="5.5" rx="2.5" fill={accent} style={{ transition: "all .35s" }} />
        <text x="128" y="81" fontSize="11" fontWeight="800" fill={accent}>{fixed ? "✓" : "✕"}</text>

        <rect x="28" y="92" width="82" height="5" rx="2.5" fill="#9aa39a" />
        <rect x="28" y="108" width={fixed ? 90 : 54} height="5.5" rx="2.5" fill={accent} style={{ transition: "all .35s" }} />
        <text x="128" y="114" fontSize="11" fontWeight="800" fill={accent}>{fixed ? "✓" : "✕"}</text>

        {/* شعاع فحص الـCV */}
        <rect className="cv-scanline" x="20" y="16" width="124" height="3" rx="1.5" fill={accent} opacity="0.85" />

        {/* جسر BYOK API */}
        <path d="M150 69 H170 M258 69 H288" stroke="var(--a)" strokeWidth="2.2" strokeDasharray="4 4" />
        <path d="M282 64 l8 5 -8 5" fill="none" stroke="var(--a)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="172" y="45" width="84" height="48" rx="12" fill="#0b1116" stroke={accent} strokeWidth="2" />
        <circle cx="192" cy="63" r="6" fill="none" stroke="#ffd166" strokeWidth="2" />
        <path d="M198 63 h12 v4 M206 63 v3" stroke="#ffd166" strokeWidth="2" strokeLinecap="round" />
        <text x="214" y="67" fontSize="10" fontWeight="700" fill="#ffd166">BYOK</text>
        <text x="214" y="83" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#eaffe0">{provider}</text>

        {/* عداد ATS Score */}
        <circle cx="348" cy="69" r="42" fill="none" stroke="#ffffff1c" strokeWidth="8" />
        <circle
          cx="348"
          cy="69"
          r="42"
          fill="none"
          stroke={accent}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 348 69)"
          className="score-ring"
        />
        <text x="348" y="72" textAnchor="middle" fontSize="26" fontWeight="800" fill="#f1f6ee">{score}</text>
        <text x="348" y="90" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={accent} letterSpacing="2">ATS</text>
      </svg>

      <div className="redpen" dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="redpen__top">
          <span className="redpen__file">📄 my_cv.pdf</span>
          <div className="redpen__byok" role="group" aria-label="API Provider">
            {(["Groq", "Gemini"] as const).map((p) => (
              <button key={p} type="button" className={provider === p ? "is-on" : ""} onClick={() => pickProvider(p)}>
                {p}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn--sm btn--yes" onClick={toggleFixed}>
            {fixed
              ? lang === "en" ? "Show Draft ↺" : "عرض المسودة ↺"
              : lang === "en" ? "Run AI Review ✎" : "افحص الـCV ✎"}
          </button>
        </div>

        <div className="redpen__rows">
          <div className="redpen__row">
            <div className="redpen__row-head">
              <b>{lang === "en" ? "Impact Bullet" : "نقطة الإنجاز"}</b>
              <span className={`redpen__badge ${fixed ? "is-ok" : "is-warn"}`}>
                {fixed ? (lang === "en" ? "✓ Quantified" : "✓ مدعوم بأرقام") : (lang === "en" ? "Vague · No metrics" : "مبهم · بدون أرقام")}
              </span>
            </div>
            <p className={`redpen__old ${fixed ? "is-struck" : ""}`}>
              {lang === "en" ? "“Worked on AI models and made them faster.”" : "«اشتغلت على موديلات ذكاء اصطناعي وسرّعتها.»"}
            </p>
            {fixed && (
              <p className="redpen__new">
                {lang === "en"
                  ? "“Optimized parallel inference pipelines, cutting latency by 35% at >90% accuracy.”"
                  : "«حسّنت خطوط الاستدلال المتوازية فقلّلت زمن الاستجابة 35% بدقة >90%.»"}
              </p>
            )}
          </div>

          <div className="redpen__row">
            <div className="redpen__row-head">
              <b>{lang === "en" ? "ATS Keywords" : "كلمات الـATS"}</b>
              <span className={`redpen__badge ${fixed ? "is-ok" : "is-warn"}`}>
                {fixed ? (lang === "en" ? "✓ ATS-ready" : "✓ متوافق مع ATS") : (lang === "en" ? "Missing keywords" : "كلمات ناقصة")}
              </span>
            </div>
            <p className={`redpen__old ${fixed ? "is-struck" : ""}`}>
              {lang === "en" ? "“Knows Python and some AI stuff.”" : "«بعرف Python وشوية حاجات AI.»"}
            </p>
            {fixed && <p className="redpen__new">Python · FastAPI · YOLOv8 · LangGraph · RAG</p>}
          </div>
        </div>

        <div className="card__foot">
          <small className="redpen__foot">
            {lang === "en"
              ? `♥ Free charity tool · ${provider} BYOK`
              : `♥ أداة خيرية مجانية · مفتاح ${provider}`}
          </small>
          <Link href="/cv-reviewer" className="card__link">
            {lang === "en" ? "Open Full CV Agent →" : "افتح الأداة كاملة ←"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AdArt({ lang }: { lang: Lang }) {
  return (
    <svg viewBox="0 0 420 130" className="art art--ad" aria-hidden="true">
      <path className="burst" d="M70 8 l12 30 32 -14 -14 32 30 12 -30 12 14 30 -32 -14 -12 30 -12 -30 -32 14 14 -30 -30 -12 30 -12 -14 -32 32 14 z" fill="var(--b)" />
      <text x="70" y="74" textAnchor="middle" fontSize="17" fontWeight="900" fill="#170016">LIVE</text>
      <text x="270" y="52" textAnchor="middle" className="art__ad" fill="var(--a)">{lang === "en" ? "SHIPS & CONVERTS" : "بيبني ويحوّل"}</text>
      <text x="270" y="86" textAnchor="middle" fontSize="12" fill="#fff" opacity="0.8">{lang === "en" ? "Production web + real ad funnels" : "موقع Production + فانلز حقيقية"}</text>
      <D d="M160 104 h220" />
    </svg>
  );
}

const JOURNEY_STOPS = [
  {
    x: 40,
    y: 90,
    label: { en: "Ain Shams", ar: "عين شمس" },
    detail: {
      en: "B.Sc. in Computer Science (Minor: Information Science) · GPA 3.421 (2020–2024)",
      ar: "بكالوريوس علوم حاسب (تخصص فرعي نظم معلومات) · GPA 3.421 (2020–2024)",
    },
  },
  {
    x: 165,
    y: 78,
    label: { en: "Bitline AI", ar: "Bitline AI" },
    detail: {
      en: "~1.5 yrs Part-time AI Dev · YOLOv8 Student Attentiveness & Interactive Voice Avatar (-35% latency)",
      ar: "حوالي سنة ونص Part-time AI Dev · نظام YOLOv8 لمتابعة الانتباه وVoice Avatar (-35% latency)",
    },
  },
  {
    x: 280,
    y: 52,
    label: { en: "NTI 420h", ar: "NTI 420h" },
    detail: {
      en: "Computer Vision & LLM Engineering Program (DEY HireReady) + Sahm graduation capstone",
      ar: "برنامج 420 ساعة في Computer Vision & LLM Engineering (DEY HireReady) + مشروع تخرج سهم",
    },
  },
  {
    x: 380,
    y: 40,
    label: { en: "Your Team 🔒", ar: "فريقك 🔒" },
    detail: {
      en: "Next level unlocked — scroll down to Hire Youssef or grab his Quick CV!",
      ar: "المرحلة الجاية مفتوحة ليك — انزل لـ «وظّف يوسف» أو الـCV السريع!",
    },
  },
];

export function MapArt({ lang }: { lang: Lang }) {
  const [active, setActive] = useState(0);
  const pick = (i: number) => {
    playClick();
    setActive(i);
    stage.island = i < 3 ? i : 2;
  };
  return (
    <div className="map-demo">
      <svg viewBox="0 0 420 130" className="art" aria-hidden="true">
        <D d="M40 90 C 100 10, 150 130, 210 62 S 330 100, 380 40" />
        {JOURNEY_STOPS.map((stop, i) => (
          <g key={stop.label.en} style={{ cursor: "pointer" }} onClick={() => pick(i)}>
            <circle cx={stop.x} cy={stop.y} r={active === i ? 12 : 8} fill={active === i ? "#fff" : "var(--a)"} stroke="var(--a)" strokeWidth="3" />
            <text x={stop.x} y={stop.y + 28} textAnchor="middle" className="art__tag">{stop.label[lang]}</text>
          </g>
        ))}
      </svg>
      <div className="map-stops" dir={lang === "ar" ? "rtl" : "ltr"}>
        {JOURNEY_STOPS.map((stop, i) => (
          <button key={stop.label.en} className={`map-stop ${active === i ? "is-on" : ""}`} onClick={() => pick(i)}>
            {stop.label[lang]}
          </button>
        ))}
      </div>
      <p className="map-detail" dir={lang === "ar" ? "rtl" : "ltr"}>{JOURNEY_STOPS[active].detail[lang]}</p>
    </div>
  );
}
