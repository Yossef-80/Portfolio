"use client";

// -----------------------------------------------------------
// البورتفوليو كله — orchestration + حركة GSAP/Lenis
// المشاهد من lib/copy.ts، الفيجوالز من components/Visuals.tsx
// -----------------------------------------------------------

import { useCallback, useEffect, useRef, useState, Fragment } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import Lenis from "lenis";
import Token from "./Token";
import Background3D from "./Background3D";
import FaqDeck from "./FaqDeck";
import {
  LoaderVisual,
  BirthVisual,
  FatwaVisual,
  SuitcaseVisual,
  EyeVisual,
  LibraryVisual,
  SahmVisual,
  GraderVisual,
  FunnelVisual,
  MapVisual,
} from "./Visuals";
import { scenes, tagline, jokes, meta, type Mode, type Expression } from "@/lib/copy";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

type Lang = "en" | "ar";

function visualFor(id: string) {
  switch (id) {
    case "loader":
      return <LoaderVisual />;
    case "birth":
      return <BirthVisual />;
    case "fatwa":
      return <FatwaVisual />;
    case "suitcase":
      return <SuitcaseVisual />;
    case "eye":
      return <EyeVisual />;
    case "library":
      return <LibraryVisual />;
    case "sahm":
      return <SahmVisual />;
    case "grader":
      return <GraderVisual />;
    case "funnel":
      return <FunnelVisual />;
    case "journey":
      return <MapVisual />;
    default:
      return null;
  }
}

/* ---------------- انترو التحميل: رسم فهيم + مسح ---------------- */
function Intro() {
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    document.body.style.overflow = "hidden";

    const counter = el.querySelector<HTMLElement>("[data-intro-num]");
    const paths = el.querySelectorAll<SVGPathElement>("[data-intro-draw]");
    paths.forEach((pt) => {
      const len = pt.getTotalLength();
      pt.style.strokeDasharray = String(len);
      pt.style.strokeDashoffset = String(len);
    });

    const o = { v: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        document.body.style.overflow = "";
        setDone(true);
      },
    });
    tl.to(
      o,
      {
        v: 100,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => {
          if (counter) counter.textContent = `${Math.round(o.v)}%`;
        },
      },
      0
    );
    if (paths.length) {
      tl.to(paths, { strokeDashoffset: 0, duration: 1.5, ease: "power2.inOut" }, 0);
    }
    tl.fromTo(
      el.querySelector(".intro__label"),
      { opacity: 0 },
      { opacity: 1, duration: 0.5 },
      0.2
    );
    tl.to(el, { yPercent: -100, duration: 0.75, ease: "expo.inOut" }, 1.8);

    return () => {
      document.body.style.overflow = "";
      tl.kill();
    };
  }, []);

  if (done) return null;
  return (
    <div className="intro" ref={ref} aria-hidden="true">
      <div className="intro__box">
        <svg viewBox="0 0 140 158" className="intro__svg">
          <path
            data-intro-draw
            d="M70 30 C101 30 121 53 121 83 C121 117 99 137 70 137 C41 137 19 117 19 83 C19 53 39 30 70 30 Z"
            fill="none"
            stroke="#9dff3c"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path data-intro-draw d="M70 36 V18" stroke="#9dff3c" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="70" cy="11" r="7" fill="#9dff3c" className="intro__orb" />
        </svg>
        <div className="intro__row">
          <span className="intro__label">BOOTING FAHIM</span>
          <span className="intro__num" data-intro-num>
            0%
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- كيرسير مخصص ---------------- */
function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let active = false;

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!active) {
        active = true;
        document.documentElement.classList.add("custom-cursor");
      }
    };
    const loop = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const over = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const hover =
        !!t && typeof t.closest === "function" && !!t.closest("button, a, .faq__chip");
      ring.current?.classList.toggle("is-hover", hover);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("mouseover", over, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("mouseover", over);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("custom-cursor");
    };
  }, []);

  return (
    <div className="cursor" aria-hidden="true">
      <div className="cursor__dot" ref={dot} />
      <div className="cursor__ring" ref={ring} />
    </div>
  );
}

/* ---------------- شريط marquee بين المشاهد ---------------- */
function Marquee({ text, reverse = false }: { text: string; reverse?: boolean }) {
  const strip = `${text} · ${text} · ${text} · `;
  return (
    <div className={`marquee ${reverse ? "marquee--rev" : ""}`} aria-hidden="true">
      <div className="marquee__track">
        <span>{strip}</span>
        <span>{strip}</span>
      </div>
    </div>
  );
}

export default function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [lang, setLang] = useState<Lang>("en");
  const [mode, setMode] = useState<Mode>("simple");
  const [current, setCurrent] = useState(0);
  const [caught, setCaught] = useState(false); // الختم نزل في المشهد 2
  const [panic, setPanic] = useState(false); // الزائر بيعمل scroll بسرعة
  const [sleeping, setSleeping] = useState(false); // توكن سئ

  /* ================= الحركة ================= */
  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      /* ---- نسخة سطح المكتب: Lenis smooth scroll ---- */
      mm.add("(min-width: 769px) and (prefers-reduced-motion: no-preference)", () => {
        const lenis = new Lenis({ lerp: 0.1 });
        lenisRef.current = lenis;
        lenis.on("scroll", ScrollTrigger.update);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        return () => {
          gsap.ticker.remove(tick);
          lenis.destroy();
          lenisRef.current = null;
        };
      });

      /* ---- كل الحركات بتتلغي مع reduced motion ---- */
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // عناوين بتتكسر وتتجمّع
        document.querySelectorAll<HTMLElement>("[data-split]").forEach((title) => {
          const text = title.textContent || "";
          title.setAttribute("aria-label", text);
          title.innerHTML = "";
          [...text].forEach((ch) => {
            const outer = document.createElement("span");
            outer.className = "ch";
            const inner = document.createElement("span");
            inner.className = "chi";
            inner.textContent = ch === " " ? "\u00A0" : ch;
            outer.appendChild(inner);
            title.appendChild(outer);
          });
          gsap.from(title.querySelectorAll(".chi"), {
            yPercent: 120,
            rotate: 6,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            stagger: 0.025,
            scrollTrigger: { trigger: title, start: "top 85%" },
          });
        });

        // كشف عناصر كل مشهد
        document.querySelectorAll<HTMLElement>(".scene__inner").forEach((inner) => {
          const bits = inner.querySelectorAll(
            ".scene__kicker, .bubble, .card-me, .scene__visual > *, .scene__note"
          );
          gsap.from(bits, {
            y: 44,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.09,
            scrollTrigger: { trigger: inner, start: "top 78%" },
          });
          // توكن بيتجمّع من نقطة وينطرج
          const tok = inner.querySelector(".bubble .token");
          if (tok) {
            gsap.from(tok, {
              scale: 0.15,
              rotation: -40,
              opacity: 0,
              duration: 1.15,
              delay: 0.18,
              ease: "elastic.out(1, 0.5)",
              scrollTrigger: { trigger: inner, start: "top 78%" },
            });
          }
        });

        // المشهد 0 — العدّاد بيوصل 99% ويتراجع
        const num = document.querySelector<HTMLElement>("[data-loader-num]");
        if (num) {
          const state = { v: 0 };
          gsap.to(state, {
            v: 99,
            duration: 2.4,
            ease: "power2.inOut",
            onUpdate: () => (num.textContent = `${Math.round(state.v)}%`),
            scrollTrigger: { trigger: ".scene--loader", start: "top 80%" },
          });
          gsap.to(".v-loader__ring", {
            keyframes: [
              { x: -7, duration: 0.05 },
              { x: 6, duration: 0.05 },
              { x: -4, duration: 0.05 },
              { x: 0, duration: 0.08 },
            ],
            delay: 2.5,
            repeat: -1,
            repeatDelay: 1.6,
            scrollTrigger: { trigger: ".scene--loader", start: "top 80%" },
          });
          gsap.from(".v-loader__dot", {
            opacity: 0.12,
            scale: 0.4,
            stagger: 0.12,
            repeat: -1,
            yoyo: true,
            duration: 0.5,
            scrollTrigger: { trigger: ".scene--loader", start: "top 80%" },
          });
        }

        // المشهد 1 — النبضة
        gsap.to(".v-birth__core", {
          scale: 1.35,
          duration: 0.65,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
        gsap.to(".v-birth__ring", {
          scale: 2.6,
          opacity: 0,
          duration: 2.2,
          ease: "power1.out",
          repeat: -1,
          stagger: 0.7,
        });

        // المشهد 2 — نزول الختم: مثبّت على الشاشات الكبيرة + رجّة ووميض أحمر
        const fatwa = document.querySelector<HTMLElement>(".scene--fatwa");
        const stamp = fatwa?.querySelector("[data-fatwa-stamp]");
        const name = fatwa?.querySelector("[data-fatwa-name]");
        const lie = fatwa?.querySelector("[data-fatwa-lie]");
        if (fatwa && stamp && name) {
          // تقسيم الاسم لحروف عشان يتفتّت وقت الختم
          const nameText = name.textContent || "";
          name.setAttribute("aria-label", nameText);
          name.innerHTML = "";
          const nameChars: HTMLElement[] = [];
          [...nameText].forEach((ch) => {
            const outer = document.createElement("span");
            outer.className = "ch";
            const inner = document.createElement("span");
            inner.className = "chi";
            inner.textContent = ch === " " ? "\u00A0" : ch;
            outer.appendChild(inner);
            name.appendChild(outer);
            nameChars.push(inner);
          });

          let slammed = false;
          const slam = () => {
            if (slammed) return;
            slammed = true;
            window.dispatchEvent(new Event("guardrail:slam"));
            setCaught(true);
            lie?.classList.add("is-struck");
            name.classList.add("is-glitch");
            lie?.classList.add("is-glitch");
            setTimeout(() => {
              name.classList.remove("is-glitch");
              lie?.classList.remove("is-glitch");
            }, 750);
            const flash = document.querySelector<HTMLElement>("[data-flash]");
            if (flash) {
              gsap.fromTo(
                flash,
                { opacity: 0.72 },
                { opacity: 0, duration: 0.55, ease: "power2.out" }
              );
            }
            // الحروف بتنطّت وترجع
            if (nameChars.length) {
              gsap.fromTo(
                nameChars,
                { x: 0, y: 0, rotation: 0 },
                {
                  x: () => gsap.utils.random(-26, 26),
                  y: () => gsap.utils.random(-22, 22),
                  rotation: () => gsap.utils.random(-20, 20),
                  duration: 0.14,
                  stagger: 0.014,
                  ease: "power2.out",
                  yoyo: true,
                  repeat: 1,
                }
              );
            }
            gsap.fromTo(
              el,
              { x: 0 },
              {
                keyframes: [
                  { x: -16, duration: 0.05 },
                  { x: 12, duration: 0.05 },
                  { x: -8, duration: 0.05 },
                  { x: 5, duration: 0.05 },
                  { x: 0, duration: 0.12 },
                ],
                ease: "power1.out",
              }
            );
          };

          const pinned = window.matchMedia("(min-width: 969px)").matches;
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: fatwa,
              start: pinned ? "top top" : "top 70%",
              end: pinned ? "+=160%" : "center 45%",
              scrub: 0.55,
              pin: pinned,
              anticipatePin: pinned ? 1 : 0,
              onUpdate: (self) => {
                if (self.progress > 0.74) slam();
              },
            },
          });
          tl.fromTo(
            stamp,
            { y: -560, scale: 2.9, rotation: -40, opacity: 0 },
            {
              y: 0,
              scale: 1,
              rotation: -12,
              opacity: 1,
              ease: "power3.in",
              duration: 0.74,
            },
            0
          );
          tl.to(name, { scale: 0.97, duration: 0.08, ease: "power2.in" }, 0.7);
          tl.to(
            name,
            {
              keyframes: [
                { x: -9, duration: 0.04 },
                { x: 8, duration: 0.04 },
                { x: -5, duration: 0.04 },
                { x: 0, duration: 0.06 },
              ],
            },
            0.76
          );
          tl.to(
            stamp,
            {
              keyframes: [
                { scale: 1.06, rotation: -8, duration: 0.06 },
                { scale: 1, rotation: -12, duration: 0.1 },
              ],
            },
            0.76
          );

          // بعد الختم: كارت الحقيقة بيظهر
          const truth = fatwa.querySelector("[data-fatwa-truth]");
          if (truth) {
            tl.from(
              truth,
              { opacity: 0, y: 36, scale: 0.92, duration: 0.14, ease: "power3.out" },
              0.86
            );
          }
        }

        // باقي المشاهد: ظهور الفيجوالز
        gsap.utils.toArray<SVGPathElement>(".scene--journey .v-map__path").forEach((p) => {
          const len = p.getTotalLength();
          gsap.fromTo(
            p,
            { strokeDasharray: len, strokeDashoffset: len },
            {
              strokeDashoffset: 0,
              duration: 2,
              ease: "power2.inOut",
              scrollTrigger: { trigger: ".scene--journey", start: "top 70%" },
            }
          );
        });

        gsap.from(".v-sahm__desk", {
          y: -60,
          opacity: 0,
          rotate: () => gsap.utils.random(-8, 8),
          stagger: 0.12,
          ease: "bounce.out",
          duration: 0.9,
          scrollTrigger: { trigger: ".scene--sahm", start: "top 70%" },
        });

        // المشهد 3 — الشنطة: مكعبات بتنطّق، تتزنق، وتنفجر
        const stage = document.querySelector<HTMLElement>("[data-suitcase-stage]");
        const bagwrap = document.querySelector<HTMLElement>("[data-bagwrap]");
        const boom = document.querySelector<HTMLElement>("[data-boom]");
        if (stage && bagwrap) {
          const cubes = stage.querySelectorAll<HTMLElement>(".v-suitcase__cube");
          const bagCX = bagwrap.offsetLeft + bagwrap.offsetWidth / 2;
          const bagCY = bagwrap.offsetTop + bagwrap.offsetHeight * 0.5;
          const sq = gsap.timeline({
            scrollTrigger: { trigger: ".scene--suitcase", start: "top 70%" },
          });
          sq.from(cubes, {
            y: -330,
            opacity: 0,
            rotate: () => gsap.utils.random(-150, 150),
            stagger: 0.07,
            ease: "bounce.out",
            duration: 0.95,
          });
          sq.to(cubes, {
            x: (_i, t) => bagCX - (t.offsetLeft + t.offsetWidth / 2),
            y: (_i, t) => bagCY - (t.offsetTop + t.offsetHeight / 2),
            duration: 0.55,
            ease: "power2.in",
            stagger: 0.035,
          });
          sq.to(
            bagwrap,
            { scaleX: 0.9, scaleY: 1.18, duration: 0.3, ease: "power2.in" },
            ">-0.05"
          );
          if (boom) {
            sq.fromTo(
              boom,
              { scale: 0, opacity: 1 },
              { scale: 2.9, opacity: 0, duration: 0.8, ease: "power2.out" },
              ">"
            );
          }
          sq.to(
            bagwrap,
            { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1, 0.35)" },
            "<-0.15"
          );
          sq.to(
            cubes,
            {
              x: () => gsap.utils.random(-310, 310),
              y: () => gsap.utils.random(-250, 180),
              rotate: () => gsap.utils.random(-360, 360),
              opacity: 0.95,
              duration: 1.05,
              ease: "power3.out",
              stagger: { each: 0.015, from: "random" },
            },
            "<"
          );
        }

        // المشهد 1 — النقط بتتجمّع في وش توكن
        ScrollTrigger.create({
          trigger: ".scene--birth",
          start: "top 60%",
          end: "bottom 40%",
          onToggle: (self) =>
            window.dispatchEvent(
              new Event(self.isActive ? "token:morph:on" : "token:morph:off")
            ),
        });

        // عدّادات القمع
        document.querySelectorAll<HTMLElement>("[data-count]").forEach((c) => {
          const target = Number(c.dataset.count || 0);
          const o = { v: 0 };
          gsap.to(o, {
            v: target,
            duration: 1.7,
            ease: "power2.out",
            scrollTrigger: { trigger: ".scene--funnel", start: "top 70%" },
            onUpdate: () => (c.textContent = Math.round(o.v).toLocaleString("en-US")),
          });
        });

        // المشهد 9 — توكن بيعدي على الخريطة
        const rider = document.querySelector<SVGCircleElement>(".v-map__rider");
        const mapPath = document.querySelector<SVGPathElement>(".v-map__path");
        if (rider && mapPath) {
          gsap.to(rider, {
            opacity: 1,
            duration: 0.25,
            scrollTrigger: { trigger: ".scene--journey", start: "top 65%" },
          });
          gsap.to(rider, {
            motionPath: { path: mapPath, align: mapPath, alignOrigin: [0.5, 0.5] },
            duration: 2.8,
            ease: "power1.inOut",
            scrollTrigger: { trigger: ".scene--journey", start: "top 65%" },
          });
          gsap.from(".v-map__node", {
            scale: 0,
            opacity: 0,
            stagger: 0.4,
            duration: 0.6,
            ease: "back.out(2.4)",
            scrollTrigger: { trigger: ".scene--journey", start: "top 65%" },
          });
        }

        // مربعات العين بتترسم وحدة وحدة
        gsap.from(".v-eye__box", {
          scaleX: 0,
          opacity: 0,
          transformOrigin: "left center",
          stagger: 0.18,
          duration: 0.6,
          ease: "power3.out",
          scrollTrigger: { trigger: ".scene--eye", start: "top 70%" },
        });

        // ورق المكتبة بيطير
        gsap.from(".v-lib__paper", {
          y: 80,
          opacity: 0,
          rotation: () => gsap.utils.random(-40, 40),
          stagger: 0.22,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: ".scene--library", start: "top 70%" },
        });

        // عمق: بارالاكس خفيف (بدون المشهد المثبّت وزرار Hire)
        document.querySelectorAll<HTMLElement>(".scene").forEach((sec) => {
          if (sec.classList.contains("scene--fatwa") || sec.classList.contains("scene--hire"))
            return;
          const t = sec.querySelector(".scene__title");
          const v = sec.querySelector(".scene__visual");
          if (t) {
            gsap.to(t, {
              y: -46,
              ease: "none",
              scrollTrigger: {
                trigger: sec,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });
          }
          if (v) {
            gsap.fromTo(
              v,
              { y: 56 },
              {
                y: -36,
                ease: "none",
                scrollTrigger: {
                  trigger: sec,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              }
            );
          }
        });

        // زرار Hire مغناطيسي + كونفيتي
        const hireBtn = document.querySelector<HTMLElement>(".hire__btn");
        const hireWrap = document.querySelector<HTMLElement>(".hire");
        if (hireBtn && hireWrap) {
          hireWrap.addEventListener("pointermove", (e) => {
            const r = hireBtn.getBoundingClientRect();
            const mx = e.clientX - (r.left + r.width / 2);
            const my = e.clientY - (r.top + r.height / 2);
            if (Math.abs(mx) < r.width * 0.9 && Math.abs(my) < r.height + 150) {
              gsap.to(hireBtn, {
                x: mx * 0.16,
                y: my * 0.26,
                duration: 0.4,
                ease: "power3.out",
              });
            }
          });
          hireWrap.addEventListener("pointerleave", () => {
            gsap.to(hireBtn, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
          });
          hireBtn.addEventListener("click", () => {
            for (let i = 0; i < 18; i++) {
              const sp = document.createElement("span");
              sp.className = "confetti";
              hireWrap.appendChild(sp);
              gsap.fromTo(
                sp,
                { x: 0, y: 0, opacity: 1, scale: gsap.utils.random(0.7, 1.3) },
                {
                  x: gsap.utils.random(-280, 280),
                  y: gsap.utils.random(-320, 170),
                  rotation: gsap.utils.random(-360, 360),
                  opacity: 0,
                  duration: gsap.utils.random(0.7, 1.4),
                  ease: "power2.out",
                  onComplete: () => sp.remove(),
                }
              );
            }
          });
        }

      });

      /* ---- مؤشر المشهد الحالي ---- */
      document.querySelectorAll<HTMLElement>(".scene").forEach((sec) => {
        const n = Number(sec.dataset.scene || 0);
        ScrollTrigger.create({
          trigger: sec,
          start: "top center",
          end: "bottom center",
          onToggle: (self) => self.isActive && setCurrent(n),
        });
      });

      /* ---- شريط تقدّم أعلى الشاشة ---- */
      const topbar = document.querySelector<HTMLElement>("[data-scrolltop]");
      if (topbar) {
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            topbar.style.transform = `scaleX(${self.progress})`;
          },
        });
      }
    }, el);

    return () => ctx.revert();
  }, []);

  /* ================= نكت: scroll سريع / سكون / تغيير تاب ================= */
  useEffect(() => {
    // scroll بسرعة → توكن يجري ورا الزائر
    let lastY = window.scrollY;
    let lastT = performance.now();
    let panicTimer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      const now = performance.now();
      const dy = Math.abs(window.scrollY - lastY);
      const dt = Math.max(now - lastT, 1);
      const v = (dy / dt) * 1000;
      lastY = window.scrollY;
      lastT = now;
      if (v > 4200) {
        setPanic(true);
        setSleeping(false);
        if (panicTimer) clearTimeout(panicTimer);
        panicTimer = setTimeout(() => setPanic(false), 1600);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // سكون → توكن ينام ويحلم إنه AGI
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const wake = () => {
      setSleeping(false);
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setSleeping(true), 14000);
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    wake();

    // تغيير الـtab → عنوان الصفحة
    const onVis = () => {
      document.title = document.hidden
        ? jokes.tabTitle
        : `${tagline[lang]} · ${meta.name}`;
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.removeEventListener("scroll", onScroll);
      events.forEach((e) => window.removeEventListener(e, wake));
      document.removeEventListener("visibilitychange", onVis);
      if (panicTimer) clearTimeout(panicTimer);
      if (idleTimer) clearTimeout(idleTimer);
    };
  }, [lang]);

  // عنوان الصفحة يتبع اللغة
  useEffect(() => {
    document.title = `${tagline[lang]} · ${meta.name}`;
  }, [lang]);

  /* ================= Skip to CV ================= */
  const skipToCv = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.getElementById("cv");
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenisRef.current) lenisRef.current.scrollTo(target, { offset: -40 });
    else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }, []);

  const companionExpr: Expression = sleeping
    ? "sleepy"
    : panic
      ? "scared"
      : caught && current <= 2
        ? "shocked"
        : scenes[current]?.expression || "excited";

  const companionLine = sleeping
    ? jokes.idle[lang]
    : panic
      ? jokes.fastScroll[lang]
      : null;

  return (
    <div className="site" ref={root}>
      <Intro />
      <Background3D />
      <div className="vignette" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />
      <div className="flash" data-flash aria-hidden="true" />
      <div className="scrollbar-top" aria-hidden="true">
        <i data-scrolltop />
      </div>
      <Cursor />

      {/* ============ شريط علوي ============ */}
      <header className="chrome chrome--top">
        <a className="brand" href="#top">
          <span className="brand__dot" />
          <span className="brand__tag" dir={lang === "ar" ? "rtl" : "ltr"}>
            {tagline[lang]}
          </span>
        </a>

        <div className="controls">
          {/* زرار فهّمني */}
          <div className="toggle" role="group" aria-label="Explain level">
            <span className="toggle__label">فهّمني</span>
            <button
              className={`toggle__btn ${mode === "simple" ? "is-on" : ""}`}
              onClick={() => setMode("simple")}
            >
              ببساطة
            </button>
            <button
              className={`toggle__btn ${mode === "engineers" ? "is-on" : ""}`}
              onClick={() => setMode("engineers")}
            >
              للمهندسين
            </button>
          </div>

          {/* مصري mode */}
          <div className="toggle" role="group" aria-label="Language">
            <button
              className={`toggle__btn ${lang === "en" ? "is-on" : ""}`}
              onClick={() => setLang("en")}
            >
              EN
            </button>
            <button
              className={`toggle__btn ${lang === "ar" ? "is-on" : ""}`}
              onClick={() => setLang("ar")}
            >
              مصري
            </button>
          </div>
        </div>
      </header>

      {/* ============ عناصر ثابتة ============ */}
      <button className="skip-cv" onClick={skipToCv}>
        Skip to CV <span aria-hidden="true">↓</span>
      </button>

      <div className="progress" aria-live="polite">
        <b>{String(current).padStart(2, "0")}</b>
        <span>/ 10</span>
      </div>

      {/* ============ الرفيق توكن ============ */}
      <div className={`companion ${sleeping ? "is-asleep" : ""} ${panic ? "is-panic" : ""}`}>
        {companionLine && (
          <div className="companion__bubble" dir={lang === "ar" ? "rtl" : "ltr"}>
            {companionLine}
          </div>
        )}
        <Token expression={companionExpr} size={76} sleeping={sleeping} />
        <span className="companion__name">فهيم · Fahim</span>
      </div>

      {/* ============ المشاهد ============ */}
      <main id="top">
        {scenes.map((s) => {
          const isHire = s.id === "hire";
          const expr: Expression =
            s.id === "fatwa" && caught ? "shocked" : s.expression;
          return (
            <Fragment key={s.id}>
            <section
              id={s.id}
              className={`scene scene--${s.id}`}
              data-scene={s.num}
            >
              <span className="scene__num" aria-hidden="true">
                {String(s.num).padStart(2, "0")}
              </span>
              <div className={`scene__inner ${isHire ? "scene__inner--hire" : ""}`}>
                <div className="scene__copy">
                  <span className="scene__kicker">{s.kicker}</span>
                  <h2 className="scene__title" data-split>
                    {s.title}
                  </h2>

                  <div className="bubble">
                    <Token expression={expr} size={70} />
                    <p className="bubble__line" dir={lang === "ar" ? "rtl" : "ltr"}>
                      {s.token[lang]}
                    </p>
                  </div>

                  <div className="card-me">
                    <span className="card-me__label">
                      يعني إيه؟ <i>· What does it mean?</i>
                    </span>
                    <p dir={lang === "ar" ? "rtl" : "ltr"}>
                      {s.explain[mode]}
                    </p>
                    {s.note && <small className="scene__note">{s.note}</small>}
                  </div>

                  {s.num === 0 && (
                    <div className="scroll-cue" aria-hidden="true">
                      <span>scroll — it&apos;s a film</span>
                      <i>↓</i>
                    </div>
                  )}
                </div>

                {!isHire && <div className="scene__visual">{visualFor(s.id)}</div>}

                {isHire && (
                  <div className="scene__visual scene__visual--hire">
                    <div className="hire">
                      <span className="hire__token">
                        <Token expression="excited" size={92} />
                      </span>
                      <button className="hire__btn" onClick={skipToCv}>
                        Hire Youssef
                      </button>
                      <p className="hire__sub">
                        {lang === "ar"
                          ? "دوس البوتن، أو اسأل تحت — الجواب من كارت مكتوب يدوي."
                          : "Hit the button — or ask below. Every answer is a hand-written card."}
                      </p>
                    </div>
                    <FaqDeck lang={lang} mode={mode} />
                  </div>
                )}
              </div>
            </section>
            {s.num === 2 && (
              <Marquee text="Caught in the act · Guardrail on duty · Real data only" />
            )}
            {s.num === 8 && (
              <Marquee
                reverse
                text="Shipped, not hallucinated · Ask the cards, not the bot"
              />
            )}
            </Fragment>
          );
        })}
      </main>

      {/* ============ قسم الـCV (مرجع Skip to CV) ============ */}
      <footer className="cv" id="cv">
        <div className="cv__inner">
          <span className="scene__kicker">THE REAL THING — NO TOKENS</span>
          <h2 className="cv__name">{meta.name}</h2>
          <p className="cv__role">
            {meta.role} · {meta.school}
          </p>

          <div className="cv__links">
            <a href={meta.links.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={meta.links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={meta.links.cv}>CV (PDF)</a>
            <a href={meta.links.email}>Email</a>
          </div>

          <p className="cv__placeholder">
            PLACEHOLDER — عدّل الروابط والبيانات في <code>lib/copy.ts</code>
          </p>
        </div>
      </footer>
    </div>
  );
}
