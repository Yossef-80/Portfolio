"use client";

// ------------------------------------------------------------
// المقابلة: الـrecruiter يختار سؤال، وفهيم المخرج يشغّل فيلم
// ------------------------------------------------------------

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import AskFahim from "./AskFahim";
import Fahim from "./Fahim";
import FaqDeck from "./FaqDeck";
import { AdArt, Clapper, Countdown, MapArt, SahmArt, SchoolArt, VisionArt } from "./Art";
import { board, cv, films, hire, intro, jokes, meta, tagline, ui, type Expression, type FilmId, type Lang, type Mode } from "@/lib/copy";
import { isMuted, playCelebrate, playClap, playClick, setMuted } from "@/lib/sound";
import { stage } from "@/lib/stage";

const Stage3D = dynamic(() => import("./Stage3D"), { ssr: false });

gsap.registerPlugin(ScrollTrigger);

type SceneId = FilmId | "cv";
const ORDER: FilmId[] = ["intro", "board", ...films.map((f) => f.id), "hire"];
const RAIL: SceneId[] = [...ORDER, "cv"];

function Intro({ hint }: { hint: string }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(0);
    const t = setInterval(() => setN((v) => Math.max(0, v - 1)), 480);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={`count ${n === 0 ? "is-done" : ""}`} aria-hidden="true" onClick={() => setN(0)}>
      <Countdown />
      <b>{n || ""}</b>
      <span className="count__skip">{hint}</span>
    </div>
  );
}

export default function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [mode, setMode] = useState<Mode>("simple");
  const [film, setFilm] = useState<FilmId>("intro");
  const [scene, setScene] = useState<SceneId>("intro");
  const [clap, setClap] = useState(0);
  const [panic, setPanic] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [soundOff, setSoundOff] = useState(() => isMuted());
  const [copied, setCopied] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [directorCut, setDirectorCut] = useState(false);
  const tapsRef = useRef<number[]>([]);
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    stage.rtl = lang === "ar";
  }, [lang]);

  // Easter egg في الـConsole للمهندسين
  useEffect(() => {
    console.log(
      "%c🎬 FAHIM (DIRECTOR)%c Hey engineer! Checking the console? Youssef builds Computer Vision, Voice AI & LangGraph systems.\nGitHub: https://github.com/Yossef-80  |  Email: yousef.mohammed.mdboly@gmail.com\nTip: Press Ctrl+K (or Cmd+K) to interrogate me directly.",
      "background:#9dff3c;color:#06070a;font-weight:800;padding:3px 8px;border-radius:4px;",
      "color:#eaffe0;font-size:12px;line-height:1.6;"
    );
  }, []);

  // Ctrl/Cmd + K لفتح شات فهيم + موجة الصدمة في النقط عند الكليك
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        playClick();
        setChatOpen((o) => !o);
      }
    };
    const onDown = (e: globalThis.PointerEvent) => {
      if (reduced) return;
      stage.ripple = 1;
      stage.rippleX = e.clientX / window.innerWidth - 0.5;
      stage.rippleY = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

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
          if (id !== "journey") stage.island = null;
          setFilm(id);
          setScene(id);
          if (films.some((f) => f.id === id)) {
            setClap((c) => c + 1);
            playClap();
          }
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
          },
        });
      });

      const cvEl = document.getElementById("cv");
      if (cvEl) {
        ScrollTrigger.create({
          trigger: cvEl,
          start: "top 65%",
          end: "bottom bottom",
          onToggle: (s) => {
            if (s.isActive) setScene("cv");
          },
        });
      }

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
    playClick();
    const el = document.getElementById(id);
    if (!el) return;
    if (lenis.current) lenis.current.scrollTo(el);
    else el.scrollIntoView();
  };

  const toggleSound = () => {
    const next = !soundOff;
    setMuted(next);
    setSoundOff(next);
  };

  const copyEmail = async () => {
    playClick();
    try {
      await navigator.clipboard.writeText(meta.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${meta.email}`;
    }
  };

  const current = films.find((f) => f.id === film);
  const mood: Expression = directorCut ? "shocked" : sleeping ? "sleepy" : panic ? "scared" : (current?.expression ?? "excited");

  const onSpotMove = (e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
    e.currentTarget.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
  };

  const onMagMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = Math.max(-9, Math.min(9, ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 9));
    const dy = Math.max(-9, Math.min(9, ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 9));
    e.currentTarget.style.setProperty("--tx", `${dx.toFixed(1)}px`);
    e.currentTarget.style.setProperty("--ty", `${dy.toFixed(1)}px`);
  };

  const onMagLeave = (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--tx", "0px");
    e.currentTarget.style.setProperty("--ty", "0px");
  };

  const tapBuddy = () => {
    playClick();
    const now = Date.now();
    tapsRef.current = [...tapsRef.current.filter((t) => now - t < 4000), now];
    if (tapsRef.current.length >= 5) {
      tapsRef.current = [];
      setDirectorCut(true);
      stage.burst = 0.85;
      playCelebrate();
      setTimeout(() => setDirectorCut(false), 5500);
    }
  };

  const says = (text: string, expression: Expression): ReactNode => (
    <div className="bubble">
      <Fahim expression={expression} size={70} director />
      <p dir={dir}>{text}</p>
    </div>
  );

  return (
    <div className={`site ${directorCut ? "is-director-cut" : ""}`} ref={root} data-film={film} dir={dir}>
      <div className="grain" aria-hidden="true" />
      <Intro hint={ui.skipIntro[lang]} />
      <Stage3D />
      <div className="bar" aria-hidden="true"><i /></div>
      {clap > 0 && <div className="clap" key={clap}><Clapper label={current?.genre ?? ""} /></div>}

      <header className="top">
        <button className="brand" onClick={() => go("intro")} dir={dir}>● {tagline[lang]}</button>
        <div className="controls">
          <div className="toggle" role="group" aria-label="Explain level">
            <button className={mode === "simple" ? "is-on" : ""} onClick={() => { playClick(); setMode("simple"); }}>{ui.modeSimple[lang]}</button>
            <button className={mode === "engineers" ? "is-on" : ""} onClick={() => { playClick(); setMode("engineers"); }}>{ui.modeEngineers[lang]}</button>
          </div>
          <div className="toggle" role="group" aria-label="Language">
            <button className={lang === "en" ? "is-on" : ""} onClick={() => { playClick(); setLang("en"); }}>EN</button>
            <button className={lang === "ar" ? "is-on" : ""} onClick={() => { playClick(); setLang("ar"); }}>مصري</button>
          </div>
          <button
            className="ask-btn"
            onClick={() => { playClick(); setChatOpen(true); }}
          >
            {ui.askFahim[lang]}
          </button>
          <button
            className={`sound-btn ${soundOff ? "" : "is-on"}`}
            onClick={toggleSound}
            aria-label={soundOff ? ui.soundOff[lang] : ui.soundOn[lang]}
            title={soundOff ? ui.soundOff[lang] : ui.soundOn[lang]}
          >
            {soundOff ? "🔇" : "🔊"}
          </button>
          <button className="skip" onClick={() => go("cv")}>{ui.skipToCv[lang]}</button>
        </div>
      </header>

      <AskFahim
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        lang={lang}
        onJump={(id) => {
          setChatOpen(false);
          go(id);
        }}
        onCopyEmail={copyEmail}
      />

      <nav className="rail" aria-label="Scene navigation">
        {RAIL.map((id, idx) => (
          <button
            key={id}
            className={`rail__dot ${scene === id ? "is-on" : ""}`}
            onClick={() => go(id)}
            aria-label={ui.sceneLabels[id][lang]}
            aria-current={scene === id ? "step" : undefined}
          >
            <span className="rail__num">{String(idx + 1).padStart(2, "0")}</span>
            <span className="rail__pip" />
            <span className="rail__tip" dir={dir}>{ui.sceneLabels[id][lang]}</span>
          </button>
        ))}
      </nav>

      <div className={`buddy ${film === "intro" || film === "hire" || scene === "cv" ? "is-hidden" : ""}`}>
        {(directorCut || sleeping || panic) && (
          <p dir={dir}>{directorCut ? ui.directorCut[lang] : sleeping ? jokes.idle[lang] : jokes.fastScroll[lang]}</p>
        )}
        <button type="button" className="buddy__btn" onClick={tapBuddy} aria-label="Tap Fahim">
          <Fahim expression={mood} size={72} sleeping={sleeping && !directorCut} director />
        </button>
      </div>

      <main>
        <section id="intro" className="film film--intro">
          <div className="window" />
          <div className="copy">
            <span className="kicker">{intro.kicker}</span>
            <h1 dir={dir}>{intro.title[lang]}</h1>
            {says(intro.line[lang], "excited")}
            <button
              className="btn btn--yes mag"
              onClick={() => go("board")}
              onPointerMove={onMagMove}
              onPointerLeave={onMagLeave}
            >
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
                <button
                  key={f.id}
                  className="q spot"
                  style={{ "--a": f.colors[0], "--i": i } as CSSProperties}
                  onClick={() => go(f.id)}
                  onPointerMove={onSpotMove}
                >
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
                <b>{mode === "simple" ? ui.whatMeans[lang] : ui.underHood[lang]}</b>
                <p dir={dir}>{f[mode][lang]}</p>
                <div className={`stack ${mode === "engineers" ? "is-eng" : ""}`} aria-label="Tech stack">
                  {f.stack.map((tech) => (
                    <span key={tech} className="pill">{tech}</span>
                  ))}
                </div>
                <div className="card__foot">
                  <small dir={dir}>✓ {f.fact[lang]}</small>
                  {f.link &&
                    (f.link.href.startsWith("/") ? (
                      <Link className="card__link" href={f.link.href}>
                        {f.link.label[lang]}
                      </Link>
                    ) : (
                      <a className="card__link" href={f.link.href} target="_blank" rel="noreferrer">
                        {f.link.label[lang]}
                      </a>
                    ))}
                </div>
              </div>
            </div>
            <div className="extra">
              {f.id === "vision" && <VisionArt lang={lang} />}
              {f.id === "sahm" && <SahmArt lang={lang} />}
              {f.id === "cvtool" && <SchoolArt lang={lang} />}
              {f.id === "business" && <AdArt lang={lang} />}
              {f.id === "journey" && <MapArt lang={lang} />}
            </div>
          </section>
        ))}

        <section id="hire" className="film film--hire">
          <div className="copy copy--center">
            <span className="kicker">FINALE · {hire.question[lang]}</span>
            <h2 dir={dir}>{hire.title[lang]}</h2>
            <div className="hang">
              <Fahim expression="scared" size={90} director />
              <button
                className="hire mag"
                onPointerMove={onMagMove}
                onPointerLeave={onMagLeave}
                onClick={() => {
                  playCelebrate();
                  stage.burst = 1;
                  setTimeout(() => go("cv"), 900);
                }}
              >
                {ui.hireBtn[lang]}
              </button>
            </div>
            <p className="sub" dir={dir}>{hire.line[lang]}</p>
            <FaqDeck lang={lang} />
          </div>
        </section>
      </main>

      <footer className="credits" id="cv">
        <div className="cv-sheet">
          <header className="cv-head">
            <div>
              <span className="kicker">{cv.kicker[lang]}</span>
              <h2>{meta.name}</h2>
              <p className="cv-role">{meta.role} · {meta.location[lang]}</p>
            </div>
            <nav className="cv-actions" aria-label="Contact and links">
              <button className="btn btn--yes" onClick={copyEmail}>
                {copied ? ui.copiedEmail[lang] : ui.copyEmail[lang]}
              </button>
              <a className="btn" href={meta.links.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a className="btn" href={meta.links.github} target="_blank" rel="noreferrer">GitHub ↗</a>
              <button className="btn" onClick={() => { playClick(); window.print(); }}>{ui.printCv[lang]}</button>
            </nav>
          </header>

          <p className="cv-summary" dir={dir}>{cv.summary[lang]}</p>

          <div className="cv-grid">
            <section className="cv-card">
              <h3>{cv.experienceTitle[lang]}</h3>
              <div className="cv-item-head">
                <strong>{cv.experience.role} · {cv.experience.company}</strong>
                <span>{cv.experience.period}</span>
              </div>
              <ul className="cv-list" dir={dir}>
                {cv.experience.bullets[lang].map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>

            <section className="cv-card">
              <h3>{cv.educationTitle[lang]}</h3>
              <div className="cv-block">
                <div className="cv-item-head">
                  <strong>{meta.school}</strong>
                  <span>{meta.gpa}</span>
                </div>
              </div>
              <div className="cv-block">
                <div className="cv-item-head">
                  <strong>{cv.training.title}</strong>
                  <span>{cv.training.period}</span>
                </div>
                <p className="cv-note" dir={dir}>{cv.training.desc[lang]}</p>
              </div>
              <p className="cv-lang" dir={dir}>{cv.languagesLabel[lang]}</p>
            </section>
          </div>

          <section className="cv-card cv-skills">
            <h3>{cv.skillsTitle[lang]}</h3>
            <div className="cv-skill-groups">
              {cv.skillGroups.map((g) => (
                <div key={g.label.en} className="cv-skill-row">
                  <span className="cv-skill-label">{g.label[lang]}</span>
                  <div className="stack is-eng">
                    {g.items.map((item) => (
                      <span key={item} className="pill">{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="cv-projects">
            <h3>{cv.projectsTitle[lang]}</h3>
            <div className="cv-proj-grid">
              {cv.projects.map((p) => (
                <article key={p.name} className="cv-card cv-proj spot" onPointerMove={onSpotMove}>
                  <div className="cv-item-head">
                    <strong>{p.name}</strong>
                    <span>{p.tag[lang]}</span>
                  </div>
                  <p className="cv-note" dir={dir}>{p.desc[lang]}</p>
                  <div className="stack">
                    {p.stack.map((s) => (
                      <span key={s} className="pill">{s}</span>
                    ))}
                  </div>
                  {p.href && p.linkLabel && (
                    <a className="card__link" href={p.href} target="_blank" rel="noreferrer">
                      {p.linkLabel[lang]}
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </footer>
    </div>
  );
}
