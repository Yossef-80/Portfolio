"use client";

// ------------------------------------------------------------
// المقابلة: الـrecruiter يختار سؤال، وفهيم المخرج يشغّل فيلم
// ------------------------------------------------------------

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Fahim from "./Fahim";
import FaqDeck from "./FaqDeck";
import { AdArt, Clapper, Countdown, MapArt, SahmArt, SchoolArt, VisionArt } from "./Art";
import { board, films, hire, intro, jokes, meta, tagline, type Expression, type FilmId, type Lang, type Mode } from "@/lib/copy";
import { stage } from "@/lib/stage";

const Stage3D = dynamic(() => import("./Stage3D"), { ssr: false });

gsap.registerPlugin(ScrollTrigger);

const ORDER: FilmId[] = ["intro", "board", ...films.map((f) => f.id), "hire"];

function Intro() {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(0);
    const t = setInterval(() => setN((v) => Math.max(0, v - 1)), 650);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={`count ${n === 0 ? "is-done" : ""}`} aria-hidden="true" onClick={() => setN(0)}>
      <Countdown />
      <b>{n || ""}</b>
    </div>
  );
}

export default function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [mode, setMode] = useState<Mode>("simple");
  const [film, setFilm] = useState<FilmId>("intro");
  const [clap, setClap] = useState(0);
  const [panic, setPanic] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tick: ((t: number) => void) | null = null;
    if (!reduced) {
      const l = new Lenis({ lerp: 0.1 });
      lenis.current = l;
      l.on("scroll", ScrollTrigger.update);
      tick = (t) => l.raf(t * 1000);
      gsap.ticker.add(tick);
    }
    const ctx = gsap.context(() => {
      ORDER.forEach((id) => {
        const el = document.getElementById(id)!;
        const activate = () => {
          stage.film = id;
          setFilm(id);
          if (films.some((f) => f.id === id)) setClap((c) => c + 1);
        };
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (s) => {
            el.classList.toggle("is-live", s.isActive);
            if (s.isActive) activate();
          },
          onUpdate: (s) => {
            if (stage.film === id) stage.progress = s.progress;
            // فيلم سهم: الـscroll بيعدّي على العصابة
          },
        });
      });
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (s) => {
          const bar = document.querySelector<HTMLElement>(".bar i");
          if (bar) bar.style.transform = `scaleX(${s.progress})`;
        },
      });
    }, root);
    document.getElementById("intro")?.classList.add("is-live");
    return () => {
      ctx.revert();
      if (tick) gsap.ticker.remove(tick);
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, []);

  // نكت: scroll سريع / سكون / تغيير الـtab
  useEffect(() => {
    let y = window.scrollY;
    let at = performance.now();
    let pt: ReturnType<typeof setTimeout>;
    let it: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      const now = performance.now();
      // سرعة على نافذة 120ms عشان scroll لينك داخلي مايتحسبش بالغلط
      if (now - at < 120) return;
      const v = (Math.abs(window.scrollY - y) / (now - at)) * 1000;
      y = window.scrollY;
      at = now;
      if (v > 4500) {
        setPanic(true);
        clearTimeout(pt);
        pt = setTimeout(() => setPanic(false), 1600);
      }
    };
    const wake = () => {
      setSleeping(false);
      clearTimeout(it);
      it = setTimeout(() => setSleeping(true), 18000);
    };
    const onVis = () => {
      document.title = document.hidden ? jokes.tabTitle : `${meta.name} · ${meta.role}`;
    };
    const events = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    wake();
    return () => {
      events.forEach((e) => window.removeEventListener(e, wake));
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(pt);
      clearTimeout(it);
    };
  }, []);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenis.current) lenis.current.scrollTo(el);
    else el.scrollIntoView();
  };

  const current = films.find((f) => f.id === film);
  const links = Object.entries(meta.links).filter(([, v]) => v);
  const mood: Expression = sleeping ? "sleepy" : panic ? "scared" : (current?.expression ?? "excited");

  const says = (text: string, expression: Expression): ReactNode => (
    <div className="bubble">
      <Fahim expression={expression} size={70} director />
      <p dir={dir}>{text}</p>
    </div>
  );

  return (
    <div className="site" ref={root} data-film={film}>
      <Intro />
      <Stage3D />
      <div className="bar" aria-hidden="true"><i /></div>
      {clap > 0 && <div className="clap" key={clap}><Clapper label={current?.genre ?? ""} /></div>}

      <header className="top">
        <button className="brand" onClick={() => go("intro")} dir={dir}>● {tagline[lang]}</button>
        <div className="controls">
          <div className="toggle" role="group" aria-label="Explain level">
            <button className={mode === "simple" ? "is-on" : ""} onClick={() => setMode("simple")}>ببساطة</button>
            <button className={mode === "engineers" ? "is-on" : ""} onClick={() => setMode("engineers")}>للمهندسين</button>
          </div>
          <div className="toggle" role="group" aria-label="Language">
            <button className={lang === "en" ? "is-on" : ""} onClick={() => setLang("en")}>EN</button>
            <button className={lang === "ar" ? "is-on" : ""} onClick={() => setLang("ar")}>مصري</button>
          </div>
          <button className="skip" onClick={() => go("cv")}>Skip to CV ↓</button>
        </div>
      </header>

      <div className={`buddy ${film === "intro" || film === "hire" ? "is-hidden" : ""}`}>
        {(sleeping || panic) && <p dir={dir}>{sleeping ? jokes.idle[lang] : jokes.fastScroll[lang]}</p>}
        <Fahim expression={mood} size={72} sleeping={sleeping} director />
      </div>

      <main>
        <section id="intro" className="film film--intro">
          <div className="window" />
          <div className="copy">
            <span className="kicker">{intro.kicker}</span>
            <h1 dir={dir}>{intro.title[lang]}</h1>
            {says(intro.line[lang], "excited")}
            <button className="btn btn--yes" onClick={() => go("board")}>
              {lang === "en" ? "Start the interview ↓" : "ابدأ المقابلة ↓"}
            </button>
          </div>
        </section>

        <section id="board" className="film film--board">
          <div className="copy copy--center">
            <h2 dir={dir}>{board.title[lang]}</h2>
            <p className="sub" dir={dir}>{board.sub[lang]}</p>
            <div className="questions">
              {[...films, { id: "hire", question: hire.question, genre: "FINALE", colors: ["#9dff3c", "#ffd166"] }].map((f, i) => (
                <button key={f.id} className="q" style={{ "--a": f.colors[0], "--i": i } as CSSProperties} onClick={() => go(f.id)}>
                  <small>{f.genre}</small>
                  <span dir={dir}>{f.question[lang]}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {films.map((f) => (
          <section key={f.id} id={f.id} className={`film film--${f.id}`} style={{ "--a": f.colors[0], "--b": f.colors[1] } as CSSProperties}>
            <div className="window" />
            <div className="copy">
              <span className="kicker">{f.genre} · {f.question[lang]}</span>
              <h2 dir={dir}>{f.title[lang]}</h2>
              {says(f.line[lang], f.expression)}
              <div className="card">
                <b>{mode === "simple" ? "يعني إيه؟" : "Under the hood"}</b>
                <p dir={dir}>{f[mode][lang]}</p>
                <small dir={dir}>✓ {f.fact[lang]}</small>
              </div>
            </div>
            <div className="extra">
              {f.id === "vision" && <VisionArt />}
              {f.id === "sahm" && <SahmArt lang={lang} />}
              {f.id === "cvtool" && <SchoolArt />}
              {f.id === "business" && <AdArt lang={lang} />}
              {f.id === "journey" && <MapArt />}
            </div>
          </section>
        ))}

        <section id="hire" className="film film--hire">
          <div className="copy copy--center">
            <span className="kicker">FINALE · {hire.question[lang]}</span>
            <h2 dir={dir}>{hire.title[lang]}</h2>
            <div className="hang">
              <Fahim expression="scared" size={90} director />
              <button className="hire" onClick={() => { stage.burst = 1; setTimeout(() => go("cv"), 900); }}>Hire Youssef</button>
            </div>
            <p className="sub" dir={dir}>{hire.line[lang]}</p>
            <FaqDeck lang={lang} />
          </div>
        </section>
      </main>

      <footer className="credits" id="cv">
        <span className="kicker">END CREDITS — NO ACTING HERE</span>
        <h2>{meta.name}</h2>
        <p>{meta.role}</p>
        <p>{meta.school} · GPA 3.42</p>
        <nav>
          {links.map(([k, v]) => (
            <a key={k} href={v} target="_blank" rel="noreferrer">{k}</a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
