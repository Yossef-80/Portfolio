"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent } from "react";
import Fahim from "./Fahim";
import type { Expression, Lang } from "@/lib/copy";
import { extractBullets, scoreATS } from "@/lib/atsScorer";
import {
  assembleFinalCv,
  createInitialNodeStatuses,
  runPhaseOne,
  runPhaseTwo,
  SAMPLE_CV,
  SAMPLE_JD,
  type AgentState,
  type NodeId,
  type NodeStatus,
} from "@/lib/cvAgent";
import { fetchProviderModels, getProviderMeta, PROVIDERS, type ProviderId } from "@/lib/llmProviders";
import "./cv-reviewer.css";

interface PdfViewportPage {
  getTextContent: () => Promise<{ items: { str?: string }[] }>;
}
interface PdfDoc {
  numPages: number;
  getPage: (n: number) => Promise<PdfViewportPage>;
}
interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: { data: ArrayBuffer }) => { promise: Promise<PdfDoc> };
}

async function extractPdfText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const cdnUrl = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/+esm";
  const pdfjs = (await import(/* webpackIgnore: true */ cdnUrl)) as unknown as PdfJsLib;
  pdfjs.GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it) => it.str ?? "").join(" "));
  }
  return pages.join("\n").replace(/[ \t]{2,}/g, " ").trim();
}

const NODE_META: { id: NodeId; label: { en: string; ar: string } }[] = [
  { id: "parser", label: { en: "Parser", ar: "التحليل" } },
  { id: "jd_analyzer", label: { en: "JD Match", ar: "الوظيفة" } },
  { id: "evaluator", label: { en: "ATS + Gaps", ar: "تقييم ATS" } },
  { id: "clarifier", label: { en: "HITL Q&A", ar: "توضيح" } },
  { id: "optimizer", label: { en: "XYZ Rewrite", ar: "صياغة" } },
  { id: "critic", label: { en: "Critic Loop", ar: "تدقيق" } },
];

const STATUS_LABEL: Record<NodeStatus, { en: string; ar: string }> = {
  idle: { en: "Idle", ar: "جاهز" },
  running: { en: "Running", ar: "شغّال" },
  done: { en: "Done", ar: "تم" },
  waiting: { en: "Input", ar: "ينتظر" },
  skipped: { en: "Skipped", ar: "تخطّي" },
  revising: { en: "Revising", ar: "مراجعة" },
};

/* أيقونات SVG نظيفة */
const IconArrowBack = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);
const IconUpload = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7cffb2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
  </svg>
);
const IconEye = ({ off }: { off?: boolean }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {off ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);
const IconShield = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

function ScoreGauge({ score, label }: { score: number; label: string }) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.max(0, Math.min(100, score)) / 100);
  const stroke = score >= 75 ? "#7cffb2" : score >= 50 ? "#fbbf24" : "#ff6b6b";
  return (
    <svg viewBox="0 0 104 104" className="gauge-svg" aria-hidden="true">
      <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="8" />
      <circle
        cx="52"
        cy="52"
        r={r}
        fill="none"
        stroke={stroke}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 52 52)"
        className="gauge-ring"
      />
      <text x="52" y="54" textAnchor="middle" fontSize="25" fontWeight="800" fill="#f8fafc">{score}</text>
      <text x="52" y="70" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={stroke} letterSpacing="1.2">{label}</text>
    </svg>
  );
}

export default function CvReviewerApp() {
  const [lang, setLang] = useState<Lang>("en");
  const dir = lang === "ar" ? "rtl" : "ltr";

  const [provider, setProvider] = useState<ProviderId>("groq");
  const [demoMode, setDemoMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [keys, setKeys] = useState<Record<ProviderId, string>>({
    groq: "",
    gemini: "",
    openrouter: "",
    openai: "",
  });
  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState(getProviderMeta("groq").defaultModel);
  const [customModel, setCustomModel] = useState(false);
  const [liveModels, setLiveModels] = useState<Partial<Record<ProviderId, string[]>>>({});
  const [modelState, setModelState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [modelNotice, setModelNotice] = useState("");

  const [inputTab, setInputTab] = useState<"cv" | "jd">("cv");
  const [outputTab, setOutputTab] = useState<"diffs" | "final" | "audit">("diffs");
  const [cvText, setCvText] = useState("");
  const [jdText, setJdText] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsingFile, setParsingFile] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [agent, setAgent] = useState<AgentState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved: Record<ProviderId, string> = { groq: "", gemini: "", openrouter: "", openai: "" };
      PROVIDERS.forEach((p) => {
        saved[p.id] = sessionStorage.getItem(`cvr_key_${p.id}`) ?? "";
      });
      setKeys(saved);
      if (saved.groq) setDrawerOpen(false);
    } catch {
      // ignore
    }
  }, []);

  const currentMeta = getProviderMeta(provider);
  const currentKey = keys[provider];
  const modelOptions = liveModels[provider]?.length ? liveModels[provider]! : currentMeta.models;

  const refreshModels = async (prov: ProviderId, keyVal: string) => {
    if (!keyVal.trim() && prov !== "openrouter") {
      setModelState("idle");
      setModelNotice("");
      return;
    }
    setModelState("loading");
    setModelNotice("");
    try {
      const list = await fetchProviderModels(prov, keyVal);
      if (list.length > 0) {
        setLiveModels((prev) => ({ ...prev, [prov]: list }));
        setModel((cur) => (list.includes(cur) ? cur : list[0]));
        setModelState("ready");
        setModelNotice(`${list.length}`);
      } else {
        setModelState("error");
      }
    } catch (err) {
      setModelState("error");
      setModelNotice(err instanceof Error ? err.message : "Could not load models");
    }
  };

  // جلب الموديلات المتاحة تلقائياً بعد إدخال المفتاح
  useEffect(() => {
    if (demoMode) return;
    if (!currentKey.trim() && provider !== "openrouter") {
      setModelState("idle");
      setModelNotice("");
      return;
    }
    const timer = setTimeout(() => {
      void refreshModels(provider, currentKey);
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, currentKey, demoMode]);

  const selectProvider = (id: ProviderId) => {
    setDemoMode(false);
    setProvider(id);
    setCustomModel(false);
    const cached = liveModels[id];
    setModel(cached?.length ? cached[0] : getProviderMeta(id).defaultModel);
    setError("");
  };

  const updateKey = (val: string) => {
    setKeys((prev) => ({ ...prev, [provider]: val }));
    try {
      if (val) sessionStorage.setItem(`cvr_key_${provider}`, val);
      else sessionStorage.removeItem(`cvr_key_${provider}`);
    } catch {
      // ignore
    }
  };

  const processFile = async (file: File) => {
    setError("");
    setFileName(file.name);
    if (file.name.toLowerCase().endsWith(".pdf")) {
      setParsingFile(true);
      try {
        const text = await extractPdfText(file);
        if (text.length < 40) {
          setError(
            lang === "ar"
              ? "ملف الـPDF يبدو كصورة أو فارغ — الصق نص الـCV مباشرة بالأسفل."
              : "This PDF appears image-only or empty — paste your CV text directly below."
          );
        } else {
          setCvText(text);
          setInputTab("cv");
        }
      } catch {
        setError(
          lang === "ar"
            ? "تعذّر قراءة الـPDF تلقائياً — الصق نص الـCV مباشرة بالأسفل."
            : "Could not parse PDF automatically — paste your CV text directly below."
        );
      } finally {
        setParsingFile(false);
      }
    } else {
      const text = await file.text();
      setCvText(text);
      setInputTab("cv");
    }
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const onModelSwitch = (nextModel: string) => {
    setModel(nextModel);
    setLiveModels((prev) => {
      const cur = prev[provider] ?? currentMeta.models;
      return { ...prev, [provider]: cur.includes(nextModel) ? cur : [nextModel, ...cur] };
    });
  };

  const startAnalysis = async () => {
    setError("");
    if (cvText.trim().length < 40) {
      setError(
        lang === "ar"
          ? "اكتب أو ارفع نص الـCV أولاً (أو اضغط «Sample CV»)."
          : "Paste or upload your CV first (or click 'Sample CV')."
      );
      return;
    }
    if (!demoMode && !currentKey.trim()) {
      setDrawerOpen(true);
      setError(
        lang === "ar"
          ? `أدخل مفتاح ${currentMeta.name} الأول أو فعّل وضع التجربة (Demo Mode).`
          : `Enter your ${currentMeta.name} API key first, or switch to Demo Mode.`
      );
      return;
    }
    setBusy(true);
    setAnswers({});
    setDrawerOpen(false);
    try {
      const cfg = { provider, apiKey: currentKey, model, demo: demoMode };
      const res = await runPhaseOne(cvText, jdText, cfg, lang, (next) => setAgent(next), onModelSwitch);
      setAgent(res);
      if (res.clarifyingQuestions.length === 0) {
        const finalRes = await runPhaseTwo(res, {}, cfg, lang, (next) => setAgent(next), onModelSwitch);
        setAgent(finalRes);
        setOutputTab("diffs");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze CV.");
    } finally {
      setBusy(false);
    }
  };

  const resumeWithAnswers = async (skip = false) => {
    if (!agent) return;
    setError("");
    setBusy(true);
    try {
      const cfg = { provider, apiKey: currentKey, model, demo: demoMode };
      const finalRes = await runPhaseTwo(
        agent,
        skip ? {} : answers,
        cfg,
        lang,
        (next) => setAgent(next),
        onModelSwitch
      );
      setAgent(finalRes);
      setOutputTab("diffs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed during optimization.");
    } finally {
      setBusy(false);
    }
  };

  const toggleDiff = (bulletId: string) => {
    if (!agent) return;
    const nextDiffs = agent.diffs.map((d) => (d.bulletId === bulletId ? { ...d, accepted: !d.accepted } : d));
    const nextState: AgentState = { ...agent, diffs: nextDiffs };
    const jdKeywords = nextState.jdAnalysis
      ? [...nextState.jdAnalysis.mustHaveSkills, ...nextState.jdAnalysis.niceToHaveSkills]
      : [];
    nextState.atsAfter = scoreATS(assembleFinalCv(nextState), jdKeywords);
    setAgent(nextState);
  };

  // تقييم ATS فوري أثناء الكتابة قبل تشغيل الـAgent
  const livePreviewATS = useMemo(() => {
    const jdWords = jdText
      .split(/[\s,;()]+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 3 && /^[a-z0-9.+#-]+$/i.test(w))
      .slice(0, 15);
    return scoreATS(cvText, jdWords);
  }, [cvText, jdText]);

  const liveBulletsCount = useMemo(() => extractBullets(cvText).length, [cvText]);
  const finalCvText = useMemo(() => (agent ? assembleFinalCv(agent) : ""), [agent]);
  const nodeStatuses = agent?.nodeStatuses ?? createInitialNodeStatuses();
  const isWaitingHitl = agent?.nodeStatuses.clarifier === "waiting";
  const hasResults = Boolean(agent && agent.atsAfter);
  const lastCritic = agent?.criticHistory[agent.criticHistory.length - 1];
  const engineReady = demoMode || Boolean(currentKey.trim());

  const activeScore = hasResults && agent?.atsAfter ? agent.atsAfter.score : livePreviewATS.score;
  const fahimMood: Expression = isWaitingHitl
    ? "scared"
    : hasResults && activeScore >= 75
      ? "smug"
      : busy
        ? "shocked"
        : "excited";

  const copyFinal = async () => {
    if (!finalCvText) return;
    await navigator.clipboard.writeText(finalCvText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTxt = () => {
    const blob = new Blob([finalCvText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "optimized-cv.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="studio" dir={dir}>
      <header className="studio-head">
        <div className="studio-head__inner">
          <div className="studio-brand">
            <Link href="/" className="studio-back">
              <IconArrowBack />
              <span>{lang === "en" ? "Portfolio" : "البورتفوليو"}</span>
            </Link>
            <div className="studio-title">
              <Fahim expression={fahimMood} size={36} director trackMouse={false} />
              <div>
                <strong>{lang === "en" ? "The Red Pen · AI CV Studio" : "القلم الأحمر · استوديو الـCV"}</strong>
                <small>{lang === "en" ? "BYOK 6-Node Agent · Zero Hallucination" : "وكيل ذكي بمفتاحك الشخصي · بدون هلوسة"}</small>
              </div>
            </div>
          </div>

          <div className="studio-head__right">
            <button
              type="button"
              className={`engine-pill ${engineReady ? "is-ready" : ""}`}
              onClick={() => setDrawerOpen((o) => !o)}
              aria-expanded={drawerOpen}
            >
              <span className="engine-dot" />
              <span>
                {demoMode
                  ? lang === "en" ? "Demo Mode" : "وضع التجربة"
                  : currentKey.trim()
                    ? `${currentMeta.name} · ${model.split("/").pop()}`
                    : lang === "en" ? `Connect ${currentMeta.name} Key` : `اربط مفتاح ${currentMeta.name}`}
              </span>
              <span className="engine-chev">{drawerOpen ? "▲" : "▼"}</span>
            </button>

            <div className="toggle" role="group" aria-label="Language">
              <button className={lang === "en" ? "is-on" : ""} onClick={() => setLang("en")}>EN</button>
              <button className={lang === "ar" ? "is-on" : ""} onClick={() => setLang("ar")}>مصري</button>
            </div>
          </div>
        </div>
      </header>

      <main className="studio-main">
        {drawerOpen && (
          <section className="byok-drawer" aria-label="AI Provider Settings">
            <div className="byok-tabs" role="group" aria-label="LLM Providers">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`byok-tab ${!demoMode && provider === p.id ? "is-on" : ""}`}
                  onClick={() => selectProvider(p.id)}
                >
                  <strong>{p.name}</strong>
                  <span>{p.badge[lang]}</span>
                </button>
              ))}
              <button
                type="button"
                className={`byok-tab ${demoMode ? "is-on" : ""}`}
                onClick={() => {
                  setDemoMode(true);
                  setError("");
                }}
              >
                <strong>{lang === "en" ? "Demo Mode" : "وضع التجربة"}</strong>
                <span>{lang === "en" ? "No API key" : "بدون مفتاح"}</span>
              </button>
            </div>

            {!demoMode ? (
              <>
                <div className="byok-cta">
                  <div>
                    <strong>
                      {lang === "en"
                        ? `Get your ${currentMeta.name} API key in 30 seconds`
                        : `هات مفتاح ${currentMeta.name} في 30 ثانية`}
                    </strong>
                    <small>{currentMeta.hint[lang]}</small>
                  </div>
                  <a className="s-primary" href={currentMeta.keyUrl} target="_blank" rel="noreferrer">
                    {lang === "en" ? `Get ${currentMeta.name} Key ↗` : `صفحة مفاتيح ${currentMeta.name} ↗`}
                  </a>
                </div>

                <div className="byok-fields">
                  <div className="s-field">
                    <div className="s-field__top">
                      <label htmlFor="api-key-input">
                        {lang === "en" ? `${currentMeta.name} API Key` : `مفتاح ${currentMeta.name}`}
                      </label>
                      {modelState === "loading" && (
                        <span className="s-status">{lang === "en" ? "Checking key & loading models…" : "جاري فحص المفتاح…"}</span>
                      )}
                      {modelState === "ready" && (
                        <span className="s-status is-ok">
                          {lang === "en" ? `✓ ${modelNotice} models available` : `✓ ${modelNotice} موديل متاح`}
                        </span>
                      )}
                      {modelState === "error" && (
                        <span className="s-status is-err">{modelNotice}</span>
                      )}
                    </div>
                    <div className="s-inputrow">
                      <input
                        id="api-key-input"
                        className="s-input"
                        type={showKey ? "text" : "password"}
                        placeholder={currentMeta.keyPlaceholder}
                        value={currentKey}
                        onChange={(e) => updateKey(e.target.value)}
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        className="s-iconbtn"
                        onClick={() => setShowKey((s) => !s)}
                        aria-label={showKey ? "Hide key" : "Show key"}
                      >
                        <IconEye off={showKey} />
                      </button>
                      {currentKey && (
                        <button type="button" className="s-iconbtn" onClick={() => updateKey("")}>
                          {lang === "en" ? "Clear" : "مسح"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="s-field">
                    <div className="s-field__top">
                      <label htmlFor="model-select">{lang === "en" ? "Model" : "الموديل"}</label>
                      <button
                        type="button"
                        className="s-linkbtn"
                        onClick={() => setCustomModel((v) => !v)}
                      >
                        {customModel
                          ? lang === "en" ? "Use list" : "اختار من القائمة"
                          : lang === "en" ? "Type custom ID" : "اكتب اسم موديل"}
                      </button>
                    </div>
                    <div className="s-inputrow">
                      {customModel ? (
                        <input
                          id="model-select"
                          className="s-input"
                          value={model}
                          onChange={(e) => setModel(e.target.value)}
                          placeholder="e.g. llama-3.1-8b-instant"
                        />
                      ) : (
                        <select
                          id="model-select"
                          className="s-select"
                          value={modelOptions.includes(model) ? model : modelOptions[0]}
                          onChange={(e) => setModel(e.target.value)}
                        >
                          {modelOptions.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        className="s-iconbtn"
                        disabled={modelState === "loading" || (!currentKey.trim() && provider !== "openrouter")}
                        onClick={() => void refreshModels(provider, currentKey)}
                        title={lang === "en" ? "Refresh available models" : "تحديث الموديلات المتاحة"}
                      >
                        ↻
                      </button>
                    </div>
                  </div>
                </div>

                <div className="byok-foot">
                  <span>
                    {lang === "en"
                      ? `Stored in sessionStorage only · Sent directly to ${currentMeta.name}. Auto-fallback enabled if a model returns 404.`
                      : `المفتاح محفوظ في sessionStorage فقط · يُرسل مباشرة لـ ${currentMeta.name} مع تبديل تلقائي لو موديل غير متاح.`}
                  </span>
                </div>
              </>
            ) : (
              <div className="byok-foot">
                <span>
                  {lang === "en"
                    ? "Offline Demo Mode active: runs the full 6-node pipeline & deterministic ATS scorer locally without any API key."
                    : "وضع التجربة المحلي شغّال: يشغّل مراحل الوكيل الستة وحساب ATS بدون الحاجة لمفتاح API."}
                </span>
              </div>
            )}
          </section>
        )}

        <div className="studio-grid">
          {/* العمود الأيسر: المحرر ورفع الملف */}
          <section className="pane pane--left">
            <div className="pane__bar">
              <div className="seg-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === "cv"}
                  className={`seg-tab ${inputTab === "cv" ? "is-on" : ""}`}
                  onClick={() => setInputTab("cv")}
                >
                  <span>{lang === "en" ? "Resume / CV" : "السيرة الذاتية"}</span>
                  {cvText.trim().length > 0 && <span className="seg-dot" />}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === "jd"}
                  className={`seg-tab ${inputTab === "jd" ? "is-on" : ""}`}
                  onClick={() => setInputTab("jd")}
                >
                  <span>{lang === "en" ? "Target Job (Optional)" : "الوصف الوظيفي"}</span>
                  {jdText.trim().length > 0 && <span className="seg-dot" />}
                </button>
              </div>

              <div className="s-inputrow">
                <button
                  type="button"
                  className="s-iconbtn"
                  onClick={() => {
                    setCvText(SAMPLE_CV);
                    setInputTab("cv");
                  }}
                >
                  {lang === "en" ? "Sample CV" : "CV تجريبي"}
                </button>
                <button
                  type="button"
                  className="s-iconbtn"
                  onClick={() => {
                    setJdText(SAMPLE_JD);
                    setInputTab("jd");
                  }}
                >
                  {lang === "en" ? "Sample JD" : "JD تجريبي"}
                </button>
              </div>
            </div>

            <div className="pane__body">
              {inputTab === "cv" ? (
                <>
                  <div
                    className={`dropzone ${dragging ? "is-drag" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                  >
                    <div className="dropzone__left">
                      <IconUpload />
                      <span>
                        {parsingFile
                          ? lang === "ar" ? "جاري قراءة الـPDF…" : "Extracting PDF text…"
                          : fileName
                            ? fileName
                            : lang === "en"
                              ? "Drop .PDF, .TXT, or .MD here — or paste below"
                              : "اسحب ملف .PDF أو .TXT هنا — أو الصق النص تحت"}
                      </span>
                    </div>
                    <label className="s-iconbtn" style={{ cursor: "pointer" }}>
                      {lang === "en" ? "Browse File" : "اختار ملف"}
                      <input type="file" accept=".pdf,.txt,.md" onChange={handleFile} />
                    </label>
                  </div>

                  <textarea
                    id="cv-text"
                    className="editor"
                    value={cvText}
                    onChange={(e) => setCvText(e.target.value)}
                    placeholder={
                      lang === "en"
                        ? "Paste your resume text here, upload a PDF above, or click 'Sample CV'…"
                        : "الصق نص الـCV هنا، أو ارفع ملف PDF، أو اضغط «CV تجريبي»…"
                    }
                  />
                </>
              ) : (
                <textarea
                  id="jd-text"
                  className="editor"
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder={
                    lang === "en"
                      ? "Paste the target Job Description here to match required skills & ATS keywords…"
                      : "الصق الوصف الوظيفي هنا لمطابقة المهارات والكلمات المفتاحية…"
                  }
                />
              )}

              {error && <div className="s-err" role="alert">{error}</div>}
            </div>

            <div className="pane__foot">
              <span className="pane__meta">
                {livePreviewATS.wordCount} {lang === "en" ? "words" : "كلمة"} · {liveBulletsCount}{" "}
                {lang === "en" ? "bullets" : "نقطة"} · {livePreviewATS.sectionsFound.length}/5{" "}
                {lang === "en" ? "sections" : "أقسام"}
              </span>
              <button
                type="button"
                className="s-primary"
                disabled={busy || parsingFile}
                onClick={startAnalysis}
              >
                {busy && <span className="spin" aria-hidden="true" />}
                <span>
                  {busy
                    ? lang === "en" ? "Running Agent…" : "جاري التحليل…"
                    : lang === "en" ? "Analyze CV →" : "تحليل الـCV ←"}
                </span>
              </button>
            </div>
          </section>

          {/* العمود الأيمن: التقييم الحي والنتائج */}
          <section className="pane pane--right">
            <div className="pane__bar">
              <strong style={{ fontSize: "13px" }}>
                {hasResults
                  ? lang === "en" ? "Optimization Results" : "نتائج التحسين"
                  : isWaitingHitl
                    ? lang === "en" ? "Human-in-the-Loop Pause" : "توقف لأسئلة التوضيح"
                    : agent
                      ? lang === "en" ? "Agent Running" : "الوكيل يعمل"
                      : lang === "en" ? "Live ATS Preview" : "معاينة ATS الفورية"}
              </strong>
              {hasResults && lastCritic && (
                <span className={`redpen__badge ${lastCritic.passed ? "is-ok" : "is-warn"}`} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <IconShield />
                  <span>
                    {lastCritic.passed
                      ? lang === "en" ? "Critic Verified" : "تم التدقيق"
                      : lang === "en" ? `Rev ${agent?.revisionCount}/3` : `مراجعة ${agent?.revisionCount}/3`}
                  </span>
                </span>
              )}
            </div>

            <div className="pane__body">
              {/* شريط مراحل الـAgent دائماً مرئي */}
              <div className="steps-strip">
                {NODE_META.map((n) => {
                  const st = nodeStatuses[n.id];
                  return (
                    <div key={n.id} className={`step-chip is-${st}`}>
                      <strong>{n.label[lang]}</strong>
                      <span>{STATUS_LABEL[st][lang]}</span>
                    </div>
                  );
                })}
              </div>

              {/* عداد ATS (مباشر قبل التشغيل أو قبل/بعد بعد النتائج) */}
              {(!agent || hasResults) && (
                <div className="gauge-card">
                  <ScoreGauge
                    score={activeScore}
                    label={hasResults ? "AFTER" : "LIVE ATS"}
                  />
                  <div className="bars">
                    {hasResults && agent?.atsBefore && agent?.atsAfter && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
                          {lang === "en" ? `Before: ${agent.atsBefore.score}/100` : `قبل: ${agent.atsBefore.score}/100`}
                        </span>
                        <span className="delta-pill">
                          {agent.atsAfter.score >= agent.atsBefore.score
                            ? `+${agent.atsAfter.score - agent.atsBefore.score} pts`
                            : `${agent.atsAfter.score - agent.atsBefore.score} pts`}
                        </span>
                      </div>
                    )}
                    <div className="bar-row">
                      <div className="bar-row__top">
                        <span>{lang === "en" ? "Strong Action Verbs" : "أفعال القوة"}</span>
                        <b>{(hasResults ? agent?.atsAfter?.actionVerbPct : livePreviewATS.actionVerbPct) ?? 0}%</b>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${(hasResults ? agent?.atsAfter?.actionVerbPct : livePreviewATS.actionVerbPct) ?? 0}%` }} />
                      </div>
                    </div>
                    <div className="bar-row">
                      <div className="bar-row__top">
                        <span>{lang === "en" ? "Quantified Impact" : "الإنجازات بالأرقام"}</span>
                        <b>{(hasResults ? agent?.atsAfter?.quantifiedPct : livePreviewATS.quantifiedPct) ?? 0}%</b>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${(hasResults ? agent?.atsAfter?.quantifiedPct : livePreviewATS.quantifiedPct) ?? 0}%` }} />
                      </div>
                    </div>
                    {(hasResults ? agent?.atsAfter?.keywordMatchPct : livePreviewATS.keywordMatchPct) !== null && (
                      <div className="bar-row">
                        <div className="bar-row__top">
                          <span>{lang === "en" ? "JD Keyword Match" : "تطابق الوظيفة"}</span>
                          <b>{(hasResults ? agent?.atsAfter?.keywordMatchPct : livePreviewATS.keywordMatchPct) ?? 0}%</b>
                        </div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${(hasResults ? agent?.atsAfter?.keywordMatchPct : livePreviewATS.keywordMatchPct) ?? 0}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* حالة قبل التشغيل: ملاحظات فورية */}
              {!agent && (
                <div className="tips-list">
                  {cvText.trim().length < 20 ? (
                    <div className="tip-item">
                      {lang === "en"
                        ? "Paste your CV on the left (or click 'Sample CV') to see live ATS diagnostics, then run the 6-node agent."
                        : "الصق الـCV على اليمين (أو اضغط «CV تجريبي») لمشاهدة تحليل ATS المباشر، وبعدها شغّل الوكيل."}
                    </div>
                  ) : livePreviewATS.issues.length > 0 ? (
                    livePreviewATS.issues.slice(0, 4).map((iss) => (
                      <div key={iss} className="tip-item">• {iss}</div>
                    ))
                  ) : (
                    <div className="tip-item" style={{ color: "#7cffb2" }}>
                      {lang === "en"
                        ? "Structure looks solid! Run the agent to sharpen bullets with XYZ framing."
                        : "هيكلة السيرة ممتازة! شغّل الوكيل لتحسين الصياغة بأسلوب XYZ."}
                    </div>
                  )}
                </div>
              )}

              {/* حالة HITL: أسئلة التوضيح */}
              {agent && isWaitingHitl && (
                <div className="hitl-box">
                  <h3>
                    {lang === "en"
                      ? "Quick Clarifying Questions (Zero-Hallucination)"
                      : "أسئلة توضيح سريعة (لمنع الهلوسة)"}
                  </h3>
                  <p style={{ fontSize: 12.5, color: "#cbd5e1", lineHeight: 1.5 }}>
                    {lang === "en"
                      ? "Share real tools or numbers below so the Optimizer only uses verified facts:"
                      : "ضيف الأرقام أو الأدوات الحقيقية هنا عشان الوكيل يلتزم بالحقائق المؤكدة فقط:"}
                  </p>
                  {agent.clarifyingQuestions.map((q) => (
                    <div key={q.id} className="hitl-q">
                      <small>{q.bulletText}</small>
                      <p>{q.question}</p>
                      <input
                        className="s-input"
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder={lang === "en" ? "e.g. YOLOv8, reduced latency by 35%…" : "مثال: استخدمت YOLOv8، قلّلت الزمن 35%…"}
                      />
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button type="button" className="s-iconbtn" disabled={busy} onClick={() => void resumeWithAnswers(true)}>
                      {lang === "en" ? "Skip & Rewrite" : "تخطي وإعادة الصياغة"}
                    </button>
                    <button type="button" className="s-primary" disabled={busy} onClick={() => void resumeWithAnswers(false)}>
                      {busy && <span className="spin" aria-hidden="true" />}
                      <span>{lang === "en" ? "Resume & Optimize →" : "تطبيق وتحسين الـCV ←"}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* تبويبات النتائج الثلاثة */}
              {hasResults && agent && (
                <>
                  <div className="seg-tabs" role="tablist">
                    <button
                      type="button"
                      className={`seg-tab ${outputTab === "diffs" ? "is-on" : ""}`}
                      onClick={() => setOutputTab("diffs")}
                    >
                      {lang === "en" ? `Diffs (${agent.diffs.length})` : `التعديلات (${agent.diffs.length})`}
                    </button>
                    <button
                      type="button"
                      className={`seg-tab ${outputTab === "final" ? "is-on" : ""}`}
                      onClick={() => setOutputTab("final")}
                    >
                      {lang === "en" ? "Final CV" : "النسخة النهائية"}
                    </button>
                    <button
                      type="button"
                      className={`seg-tab ${outputTab === "audit" ? "is-on" : ""}`}
                      onClick={() => setOutputTab("audit")}
                    >
                      {lang === "en" ? "Audit Log" : "سجل التدقيق"}
                    </button>
                  </div>

                  {outputTab === "diffs" && (
                    <div className="diff-list">
                      {agent.diffs.map((d) => (
                        <article key={d.bulletId} className={`diff-card ${d.accepted ? "" : "is-off"}`}>
                          <div className="diff-card__top">
                            <span className="pill">{d.section}</span>
                            <button
                              type="button"
                              className={d.accepted ? "s-primary" : "s-iconbtn"}
                              style={{ padding: "5px 11px", fontSize: 11.5 }}
                              onClick={() => toggleDiff(d.bulletId)}
                            >
                              {d.accepted
                                ? lang === "en" ? "✓ Accepted" : "✓ مقبول"
                                : lang === "en" ? "Keep Original" : "إبقاء الأصل"}
                            </button>
                          </div>
                          <div className="diff-before">{d.before}</div>
                          <div className="diff-after">{d.after}</div>
                          <p className="diff-why">{d.reason}</p>
                        </article>
                      ))}
                    </div>
                  )}

                  {outputTab === "final" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div className="paper-toolbar">
                        <span className="pane__meta">
                          {lang === "en" ? "ATS-friendly plain layout" : "تنسيق نظيف متوافق مع ATS"}
                        </span>
                        <div className="s-inputrow">
                          <button type="button" className="s-primary" style={{ padding: "7px 12px", fontSize: 12 }} onClick={copyFinal}>
                            {copied ? (lang === "en" ? "Copied ✓" : "تم النسخ ✓") : (lang === "en" ? "Copy" : "نسخ")}
                          </button>
                          <button type="button" className="s-iconbtn" onClick={downloadTxt}>
                            {lang === "en" ? "Download .txt" : "تنزيل .txt"}
                          </button>
                          <button type="button" className="s-iconbtn" onClick={() => window.print()}>
                            {lang === "en" ? "Save PDF" : "حفظ PDF"}
                          </button>
                        </div>
                      </div>
                      <pre className="paper-sheet" dir="ltr">{finalCvText}</pre>
                    </div>
                  )}

                  {outputTab === "audit" && (
                    <div className="tips-list">
                      {lastCritic?.notes && (
                        <div className="tip-item" style={{ borderColor: "rgba(124,255,178,0.35)", color: "#dcfce7" }}>
                          <strong>{lang === "en" ? "Critic Verdict: " : "تقرير المدقق: "}</strong>
                          {lastCritic.notes}
                        </div>
                      )}
                      {agent.atsBefore?.issues.map((iss) => (
                        <div key={iss} className="tip-item">ATS: {iss}</div>
                      ))}
                      {agent.verifiedFacts.map((f, i) => (
                        <div key={i} className="tip-item">✓ {f}</div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
