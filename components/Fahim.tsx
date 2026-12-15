"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import type { Expression } from "@/lib/copy";

// -----------------------------------------------------------
// فهيم v2 — كائن صغير من نقط مضيئة:
//   هوائي بيبض · أذنين جانبية · جسم بنقط halftone
//   شاشة وجه بخطوط scanline · حواجب بتعبّر · بيطفو فوق توهج
// ارسم/عدّل هنا. viewBox ثابت 140×158
// -----------------------------------------------------------

const GREEN = "#9dff3c";
const GREEN_DEEP = "#4fd400";
const GREEN_DARK = "#2f8f00";
const SCREEN = "#0a1206";
const INK = "#eaffe0";

function Eyes({ e }: { e: Expression }) {
  switch (e) {
    case "excited":
      return (
        <>
          <circle cx="54" cy="74" r="10" fill={INK} />
          <circle cx="86" cy="74" r="10" fill={INK} />
          <circle cx="56" cy="76" r="5" fill={SCREEN} className="token-pupil" />
          <circle cx="88" cy="76" r="5" fill={SCREEN} className="token-pupil" />
          <circle cx="51" cy="70" r="2.4" fill="#fff" />
          <circle cx="83" cy="70" r="2.4" fill="#fff" />
        </>
      );

    case "lying":
      return (
        <>
          <circle cx="54" cy="74" r="10" fill={INK} />
          <circle cx="86" cy="74" r="10" fill={INK} />
          <circle cx="50" cy="75" r="4.6" fill={SCREEN} className="token-pupil" />
          <circle cx="82" cy="75" r="4.6" fill={SCREEN} className="token-pupil" />
          {/* حواجب: واحدة مرفوعة — وش بيفتي */}
          <path d="M43 55 Q53 48 63 54" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M77 56 L97 56" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
        </>
      );

    case "shocked":
      return (
        <>
          <circle cx="54" cy="74" r="12" fill={INK} />
          <circle cx="86" cy="74" r="12" fill={INK} />
          <circle cx="54" cy="74" r="4" fill={SCREEN} className="token-pupil" />
          <circle cx="86" cy="74" r="4" fill={SCREEN} className="token-pupil" />
          <path d="M43 52 Q53 45 64 51" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M76 51 Q87 45 97 52" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
        </>
      );

    case "sleepy":
      return (
        <>
          <path d="M44 76 q10 9 20 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M76 76 q10 9 20 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M43 57 Q53 53 63 57" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.6" />
          <path d="M77 57 Q87 53 97 57" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.6" />
        </>
      );

    case "scared":
      return (
        <>
          <circle cx="54" cy="74" r="12" fill={INK} />
          <circle cx="86" cy="74" r="12" fill={INK} />
          <circle cx="54" cy="71" r="4" fill={SCREEN} className="token-pupil" />
          <circle cx="86" cy="71" r="4" fill={SCREEN} className="token-pupil" />
          {/* حواجب قلقة */}
          <path d="M43 53 L64 60" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M76 60 L97 53" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
        </>
      );

    case "smug":
      return (
        <>
          <path d="M44 70 q10 -9 20 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M76 70 q10 -9 20 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="54" cy="77" r="3.6" fill={INK} className="token-pupil" />
          <circle cx="86" cy="77" r="3.6" fill={INK} className="token-pupil" />
          <path d="M76 52 Q86 45 97 51" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M43 56 L63 56" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.7" />
        </>
      );
  }
}

function Mouth({ e }: { e: Expression }) {
  switch (e) {
    case "excited":
      return <path d="M56 90 Q70 105 84 90 Q70 96 56 90" fill={INK} />;
    case "lying":
      return <path d="M58 95 Q70 101 84 91" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />;
    case "shocked":
      return <ellipse cx="70" cy="97" rx="7" ry="9" fill={INK} />;
    case "sleepy":
      return <path d="M63 95 q7 5 14 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />;
    case "scared":
      return (
        <path
          d="M57 97 q4 -5 8 0 q4 5 8 0 q4 -5 8 0"
          stroke={INK}
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
      );
    case "smug":
      return <path d="M57 92 Q70 103 85 91" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />;
  }
}

export default function Fahim({
  expression = "excited",
  size = 140,
  className = "",
  sleeping = false,
  trackMouse = true,
  director = false,
}: {
  expression?: Expression;
  size?: number;
  className?: string;
  sleeping?: boolean;
  trackMouse?: boolean;
  director?: boolean;
}) {
  const e = sleeping ? "sleepy" : expression;
  const ref = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, "");
  const bodyId = `tokenBody-${uid}`;
  const glowId = `tokenGlow-${uid}`;

  // عيون توكن بتلحق الماوس
  useEffect(() => {
    if (!trackMouse || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const svg = ref.current;
    if (!svg) return;
    const onMove = (ev: PointerEvent) => {
      const r = svg.getBoundingClientRect();
      if (r.width === 0) return;
      if (r.bottom < -40 || r.top > window.innerHeight + 40) return;
      const dx = Math.max(-1, Math.min(1, (ev.clientX - (r.left + r.width / 2)) / (r.width * 1.6)));
      const dy = Math.max(-1, Math.min(1, (ev.clientY - (r.top + r.height / 2)) / (r.height * 1.6)));
      svg.querySelectorAll<SVGCircleElement>(".token-pupil").forEach((p) => {
        p.style.transform = `translate(${(dx * 5).toFixed(2)}px, ${(dy * 4).toFixed(2)}px)`;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [trackMouse]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 140 158"
      width={size}
      height={(size * 158) / 140}
      className={`token token--${e} ${className}`}
      role="img"
      aria-label="Fahim, the chatbot who thinks he is a film director"
    >
      <defs>
        <radialGradient id={bodyId} cx="36%" cy="26%" r="85%">
          <stop offset="0%" stopColor="#e2ffb3" />
          <stop offset="42%" stopColor={GREEN} />
          <stop offset="100%" stopColor={GREEN_DEEP} />
        </radialGradient>
        <filter id={glowId} x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* توهج تحت — بيدل على الطفو */}
      <ellipse className="token__glow" cx="70" cy="150" rx="36" ry="6" fill={GREEN} opacity="0.4" />

      {/* مدار نقط بتدور وراه */}
      <g className="token__orbit">
        <circle cx="70" cy="19" r="3.4" fill={INK} opacity="0.9" />
        <circle cx="70" cy="147" r="2.8" fill={GREEN} opacity="0.75" />
      </g>

      <g filter={`url(#${glowId})`}>
        {/* هوائي بيبض */}
        <path d="M70 36 V18" stroke={GREEN_DARK} strokeWidth="5" strokeLinecap="round" />
        <circle className="token__orb" cx="70" cy="11" r="7" fill={GREEN} />

        {/* أذنين جانبية */}
        <rect x="5" y="64" width="17" height="36" rx="8.5" fill={GREEN_DARK} />
        <rect x="118" y="64" width="17" height="36" rx="8.5" fill={GREEN_DARK} />
        <circle className="token__led" cx="13.5" cy="73" r="3.2" fill={GREEN} />
        <circle className="token__led token__led--b" cx="126.5" cy="73" r="3.2" fill={GREEN} />

        {/* الجسم — بيضة من نقط مضيئة */}
        <path
          d="M70 30
             C101 30 121 53 121 83
             C121 117 99 137 70 137
             C41 137 19 117 19 83
             C19 53 39 30 70 30 Z"
          fill={`url(#${bodyId})`}
        />

        {/* إضاءة سينمائية: ريم لايت + سبيكيولار */}
        <path
          d="M35 45 C27 57 23 71 22 85"
          stroke={INK}
          strokeOpacity="0.5"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="48" cy="47" rx="15" ry="8" fill="#ffffff" opacity="0.25" transform="rotate(-18 48 47)" />

        {/* نقط halftone على الجسم */}
        <circle cx="30" cy="58" r="4.2" fill={INK} opacity="0.85" />
        <circle cx="25" cy="74" r="2.6" fill={INK} opacity="0.55" />
        <circle cx="28" cy="92" r="3.4" fill={INK} opacity="0.7" />
        <circle cx="112" cy="104" r="3.8" fill={INK} opacity="0.75" />
        <circle cx="117" cy="86" r="2.4" fill={INK} opacity="0.5" />
        <circle cx="70" cy="130" r="3" fill={INK} opacity="0.8" />
        <circle cx="94" cy="126" r="2.2" fill={INK} opacity="0.55" />
        <circle cx="46" cy="127" r="2.6" fill={INK} opacity="0.6" />

        {/* شاشة الوجه + scanlines */}
        <rect x="32" y="46" width="76" height="62" rx="17" fill={SCREEN} />
        <g opacity="0.08" stroke={INK} strokeWidth="1.2">
          <line x1="36" y1="60" x2="104" y2="60" />
          <line x1="36" y1="75" x2="104" y2="75" />
          <line x1="36" y1="90" x2="104" y2="90" />
        </g>
        <rect x="32" y="46" width="76" height="62" rx="17" fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="2" />
        {/* لمعة زجاج خفيفة */}
        <path d="M40 54 Q56 48 74 49" stroke={INK} strokeOpacity="0.25" strokeWidth="3" fill="none" strokeLinecap="round" />

        <g className="token__face">
          <Eyes e={e} />
          <Mouth e={e} />
        </g>

        {/* لبس المخرج: بيريه ونضارة */}
        {director && (
          <g>
            <path d="M34 42 C36 18 98 10 112 36 C92 30 58 32 34 42 Z" fill="#1b1b22" stroke="#ff4d6d" strokeWidth="2.5" />
            <circle cx="78" cy="19" r="3.5" fill="#ff4d6d" />
            <g fill="none" stroke="#ffd166" strokeWidth="2.6">
              <circle cx="54" cy="74" r="15" />
              <circle cx="86" cy="74" r="15" />
              <path d="M69 74 H71 M39 72 L32 68 M101 72 L108 68" />
            </g>
          </g>
        )}

        {/* شرر بيطلع من الجسم */}
        <g className="token__sparks">
          <circle cx="26" cy="66" r="2.2" fill={INK} style={{ "--d": "0s" } as CSSProperties} />
          <circle cx="116" cy="74" r="1.8" fill={GREEN} style={{ "--d": "0.9s" } as CSSProperties} />
          <circle cx="94" cy="37" r="2" fill={INK} style={{ "--d": "1.8s" } as CSSProperties} />
        </g>
      </g>

      {sleeping && (
        <g className="token-zzz">
          <text x="104" y="30" fill={GREEN} fontSize="17" fontWeight="700">z</text>
          <text x="117" y="15" fill={GREEN} fontSize="12" fontWeight="700" opacity="0.7">z</text>
        </g>
      )}
    </svg>
  );
}
