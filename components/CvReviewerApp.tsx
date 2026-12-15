"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent } from "react";
import type { Lang } from "@/lib/copy";
import { extractBullets, scoreATS } from "@/lib/atsScorer";
import {
  ADVERSARIAL_CV,
  ADVERSARIAL_JD,
  assembleFinalCv,
  createInitialNodeStatuses,
  regenerateBullet,
  runPhaseOne,
  runPhaseTwo,
  SAMPLE_CV,
  SAMPLE_JD,
  type AgentState,
  type BulletTone,
  type NodeId,
  type NodeStatus,
} from "@/lib/cvAgent";
import { extractDocumentText } from "@/lib/docParser";
import { fetchProviderModels, getProviderMeta, PROVIDERS, type ProviderHooks, type ProviderId } from "@/lib/llmProviders";
import "./cv-reviewer.css";

interface HistoryEntry {
  id: string;
  savedAt: string;
  label: string;
  beforeScore: number;
  afterScore: number;
  state: AgentState;
}

const HISTORY_KEY = "redpen_history_v1";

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

function fmtMs(ms?: number) {
  if (!ms) return "";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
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
  const [cvFormat, setCvFormat] = useState<"ats" | "plain">("ats");
  const [cvText, setCvText] = useState("");
  const [jdText, setJdText] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsingFile, setParsingFile] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [agent, setAgent] = useState<AgentState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [regenId, setRegenId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    try {
      const saved: Record<ProviderId, string> = { groq: "", gemini: "", openrouter: "", openai: "" };
      PROVIDERS.forEach((p) => {
        saved[p.id] = sessionStorage.getItem(`cvr_key_${p.id}`) ?? "";
      });
      setKeys(saved);
      if (saved.groq) setDrawerOpen(false);
      const rawHist = localStorage.getItem(HISTORY_KEY);
      if (rawHist) setHistory(JSON.parse(rawHist) as HistoryEntry[]);
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveToHistory = (completed: AgentState) => {
    if (!completed.atsBefore || !completed.atsAfter) return;
    const entry: HistoryEntry = {
      id: `${Date.now()}`,
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      label: completed.parsedCv?.name || "CV Review",
      beforeScore: completed.atsBefore.score,
      afterScore: completed.atsAfter.score,
      state: completed,
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 3);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    setHistoryOpen(false);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  };

  const loadHistoryEntry = (entry: HistoryEntry) => {
    setCvText(entry.state.rawCvText);
    setJdText(entry.state.rawJdText);
    setAgent(entry.state);
    setAnswers(entry.state.userAnswers);
    setOutputTab("diffs");
    setHistoryOpen(false);
  };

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
    setParsingFile(true);
    try {
      const text = await extractDocumentText(file);
      if (text.length < 40) {
        setError(
          lang === "ar"
            ? "الملف فارغ أو عبارة عن صورة فقط — الصق نص الـCV مباشرة."
            : "Document appears image-only or empty — paste your CV text directly."
        );
      } else {
        setCvText(text);
        setInputTab("cv");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
            ? "تعذّر قراءة الملف — الصق النص مباشرة."
            : "Could not parse file — paste your CV text directly."
      );
    } finally {
      setParsingFile(false);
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

  const makeHooks = (): ProviderHooks => ({
    backupKeys: keys,
    onStatus: (msg) => setLiveStatus(msg),
    onModelSwitch: (nextModel) => {
      setModel(nextModel);
      setLiveModels((prev) => {
        const cur = prev[provider] ?? currentMeta.models;
        return { ...prev, [provider]: cur.includes(nextModel) ? cur : [nextModel, ...cur] };
      });
    },
    onProviderSwitch: (nextProv, nextModel) => {
      setProvider(nextProv);
      setModel(nextModel);
    },
  });

  const startAnalysis = async () => {
    setError("");
    setLiveStatus("");
    if (cvText.trim().length < 40) {
      setError(
        lang === "ar"
          ? "اكتب أو ارفع نص الـCV أولاً (أو اضغط Sample CV)."
          : "Paste or upload your CV first, or click Sample CV."
      );
      return;
    }
    if (!demoMode && !currentKey.trim()) {
      setDrawerOpen(true);
      setError(
        lang === "ar"
          ? `أدخل مفتاح ${currentMeta.name} أو فعّل Demo Mode.`
          : `Enter your ${currentMeta.name} API key or enable Demo Mode.`
      );
      return;
    }
    setBusy(true);
    setAnswers({});
    setDrawerOpen(false);
    try {
      const cfg = { provider, apiKey: currentKey, model, demo: demoMode };
      const hooks = makeHooks();
      const res = await runPhaseOne(cvText, jdText, cfg, lang, (next) => setAgent(next), hooks);
      setAgent(res);
      if (res.clarifyingQuestions.length === 0) {
        const finalRes = await runPhaseTwo(res, {}, cfg, lang, (next) => setAgent(next), hooks);
        setAgent(finalRes);
        saveToHistory(finalRes);
        setOutputTab("diffs");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLiveStatus("");
      setBusy(false);
    }
  };

  const resumeWithAnswers = async (skip = false) => {
    if (!agent) return;
    setError("");
    setLiveStatus("");
    setBusy(true);
    try {
      const cfg = { provider, apiKey: currentKey, model, demo: demoMode };
      const finalRes = await runPhaseTwo(
        agent,
        skip ? {} : answers,
        cfg,
        lang,
        (next) => setAgent(next),
        makeHooks()
      );
      setAgent(finalRes);
      saveToHistory(finalRes);
      setOutputTab("diffs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Optimization failed.");
    } finally {
      setLiveStatus("");
      setBusy(false);
    }
  };

  const recomputeAtsAfter = (state: AgentState): AgentState => {
    const jdKeywords = state.jdAnalysis
      ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
      : [];
    return {
      ...state,
      atsAfter: scoreATS(assembleFinalCv(state), jdKeywords),
    };
  };

  const toggleDiff = (bulletId: string) => {
    if (!agent) return;
    const nextDiffs = agent.diffs.map((d) => (d.bulletId === bulletId ? { ...d, accepted: !d.accepted } : d));
    setAgent(recomputeAtsAfter({ ...agent, diffs: nextDiffs }));
  };

  const handleRegen = async (bulletId: string, tone: BulletTone) => {
    if (!agent) return;
    const target = agent.diffs.find((d) => d.bulletId === bulletId);
    if (!target) return;
    setError("");
    setLiveStatus("");
    setRegenId(bulletId);
    try {
      const cfg = { provider, apiKey: currentKey, model, demo: demoMode };
      const res = await regenerateBullet(target, tone, agent.verifiedFacts, cfg, lang, makeHooks());
      const nextDiffs = agent.diffs.map((d) =>
        d.bulletId === bulletId ? { ...d, after: res.after, reason: res.reason, accepted: true } : d
      );
      setAgent(recomputeAtsAfter({ ...agent, diffs: nextDiffs }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Regeneration failed.");
    } finally {
      setLiveStatus("");
      setRegenId(null);
    }
  };

  const loadAdversarial = () => {
    setCvText(ADVERSARIAL_CV);
    setJdText(ADVERSARIAL_JD);
    setAgent(null);
    setInputTab("cv");
    setError("");
  };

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
  const nodeTimings = agent?.nodeTimings ?? {};
  const isWaitingHitl = agent?.nodeStatuses.clarifier === "waiting";
  const hasResults = Boolean(agent && agent.atsAfter);
  const lastCritic = agent?.criticHistory[agent.criticHistory.length - 1];
  const engineReady = demoMode || Boolean(currentKey.trim());
  const activeATS = hasResults && agent?.atsAfter ? agent.atsAfter : livePreviewATS;

  // تجميع أقسام السيرة لورقة Harvard ATS PDF (بالعناوين والفترات الزمنية إن وُجدت)
  const resumeSections = useMemo(() => {
    if (!agent?.parsedCv) return [];
    const diffMap = new Map(agent.diffs.map((d) => [d.bulletId, d]));
    const bulletMap = new Map(agent.parsedCv.bullets.map((b) => [b.id, b]));
    const bySec = new Map<string, { heading?: string; period?: string; items: string[] }[]>();

    if (agent.parsedCv.groups && agent.parsedCv.groups.length > 0) {
      const used = new Set<string>();
      for (const g of agent.parsedCv.groups) {
        const items = g.bulletIds
          .map((id) => {
            used.add(id);
            const b = bulletMap.get(id);
            if (!b) return "";
            const d = diffMap.get(id);
            return d && d.accepted ? d.after : b.original;
          })
          .filter(Boolean);
        if (items.length === 0) continue;
        const sec = g.section || "Experience";
        bySec.set(sec, [...(bySec.get(sec) ?? []), { heading: g.heading, period: g.period, items }]);
      }
      for (const b of agent.parsedCv.bullets) {
        if (used.has(b.id)) continue;
        const d = diffMap.get(b.id);
        const text = d && d.accepted ? d.after : b.original;
        const sec = b.section || "Experience";
        bySec.set(sec, [...(bySec.get(sec) ?? []), { items: [text] }]);
      }
      return Array.from(bySec.entries());
    }

    for (const b of agent.parsedCv.bullets) {
      const d = diffMap.get(b.id);
      const text = d && d.accepted ? d.after : b.original;
      const sec = b.section || "Experience";
      const cur = bySec.get(sec);
      if (cur && cur.length > 0) cur[0].items.push(text);
      else bySec.set(sec, [{ items: [text] }]);
    }
    return Array.from(bySec.entries());
  }, [agent]);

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
    <div className="rp" dir={dir}>
      <header className="rp-head">
        <div className="rp-head__inner">
          <div className="rp-head__left">
            <Link href="/" className="rp-btn rp-btn--sm">
              {lang === "en" ? "← Portfolio" : "→ البورتفوليو"}
            </Link>
            <span className="rp-mark">
              <span className="rp-mark__sq" aria-hidden="true" />
              <span>RedPen · CV Agent</span>
            </span>
          </div>

          <div className="rp-head__right">
            <div className="rp-hist-wrap">
              <button
                type="button"
                className="rp-btn rp-btn--sm rp-num"
                onClick={() => setHistoryOpen((o) => !o)}
              >
                {lang === "en" ? `History (${history.length})` : `السجل (${history.length})`}
              </button>
              {historyOpen && (
                <div className="rp-hist-menu">
                  {history.length === 0 ? (
                    <span className="rp-note">
                      {lang === "en" ? "No saved runs yet." : "لا يوجد سجل محفوظ بعد."}
                    </span>
                  ) : (
                    <>
                      {history.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          className="rp-hist-item"
                          onClick={() => loadHistoryEntry(h)}
                        >
                          <div>
                            <strong>{h.label}</strong>
                            <small className="rp-num">{h.savedAt}</small>
                          </div>
                          <span className="rp-badge is-ok rp-num">
                            {h.beforeScore} → {h.afterScore}
                          </span>
                        </button>
                      ))}
                      <button type="button" className="rp-linkbtn" onClick={clearHistory}>
                        {lang === "en" ? "Clear history" : "مسح السجل"}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="rp-btn rp-btn--sm"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-expanded={drawerOpen}
            >
              <span className={`rp-dot ${engineReady ? "is-ready" : ""}`} />
              <span>
                {demoMode
                  ? "Demo Mode"
                  : currentKey.trim()
                    ? `${currentMeta.name} · ${model.split("/").pop()}`
                    : lang === "en" ? `Set ${currentMeta.name} Key` : `مفتاح ${currentMeta.name}`}
              </span>
            </button>

            <div className="rp-lang" role="group" aria-label="Language">
              <button className={lang === "en" ? "is-on" : ""} onClick={() => setLang("en")}>EN</button>
              <button className={lang === "ar" ? "is-on" : ""} onClick={() => setLang("ar")}>عربي</button>
            </div>
          </div>
        </div>
      </header>

      <main className="rp-main">
        {drawerOpen && (
          <section className="rp-byok" aria-label="Provider Configuration">
            <div className="rp-prov-tabs" role="group" aria-label="LLM Providers">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`rp-prov-tab ${!demoMode && provider === p.id ? "is-on" : ""}`}
                  onClick={() => selectProvider(p.id)}
                >
                  <strong>{p.name}</strong>
                  <span>{p.badge[lang]}</span>
                </button>
              ))}
              <button
                type="button"
                className={`rp-prov-tab ${demoMode ? "is-on" : ""}`}
                onClick={() => {
                  setDemoMode(true);
                  setError("");
                }}
              >
                <strong>{lang === "en" ? "Demo" : "تجربة"}</strong>
                <span>{lang === "en" ? "No key" : "بدون مفتاح"}</span>
              </button>
            </div>

            {!demoMode ? (
              <>
                <div className="rp-byok-row">
                  <a className="rp-btn rp-btn--primary" href={currentMeta.keyUrl} target="_blank" rel="noreferrer">
                    {lang === "en" ? `Get ${currentMeta.name} Key ↗` : `جلب مفتاح ${currentMeta.name} ↗`}
                  </a>

                  <div className="rp-field">
                    <div className="rp-field__top">
                      <label htmlFor="api-key-input">
                        {lang === "en" ? `${currentMeta.name} API Key` : `مفتاح ${currentMeta.name}`}
                      </label>
                      {modelState === "loading" && (
                        <span className="rp-status">{lang === "en" ? "Checking…" : "جاري الفحص…"}</span>
                      )}
                      {modelState === "ready" && (
                        <span className="rp-status is-ok rp-num">
                          {lang === "en" ? `${modelNotice} models` : `${modelNotice} موديل`}
                        </span>
                      )}
                      {modelState === "error" && (
                        <span className="rp-status is-err">{modelNotice}</span>
                      )}
                    </div>
                    <div className="rp-inputrow">
                      <input
                        id="api-key-input"
                        className="rp-input"
                        type={showKey ? "text" : "password"}
                        placeholder={currentMeta.keyPlaceholder}
                        value={currentKey}
                        onChange={(e) => updateKey(e.target.value)}
                        autoComplete="off"
                      />
                      <button type="button" className="rp-btn rp-btn--sm" onClick={() => setShowKey((s) => !s)}>
                        {showKey ? (lang === "en" ? "Hide" : "إخفاء") : (lang === "en" ? "Show" : "إظهار")}
                      </button>
                      {currentKey && (
                        <button type="button" className="rp-btn rp-btn--sm" onClick={() => updateKey("")}>
                          {lang === "en" ? "Clear" : "مسح"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rp-field">
                    <div className="rp-field__top">
                      <label htmlFor="model-select">{lang === "en" ? "Model" : "الموديل"}</label>
                      <button type="button" className="rp-linkbtn" onClick={() => setCustomModel((v) => !v)}>
                        {customModel
                          ? lang === "en" ? "List" : "قائمة"
                          : lang === "en" ? "Custom ID" : "مخصص"}
                      </button>
                    </div>
                    <div className="rp-inputrow">
                      {customModel ? (
                        <input
                          id="model-select"
                          className="rp-input"
                          value={model}
                          onChange={(e) => setModel(e.target.value)}
                          placeholder="llama-3.1-8b-instant"
                        />
                      ) : (
                        <select
                          id="model-select"
                          className="rp-select"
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
                        className="rp-btn rp-btn--sm"
                        disabled={modelState === "loading" || (!currentKey.trim() && provider !== "openrouter")}
                        onClick={() => void refreshModels(provider, currentKey)}
                        title="Refresh models"
                      >
                        ↻
                      </button>
                    </div>
                  </div>
                </div>

                <p className="rp-note">
                  {currentMeta.hint[lang]} ·{" "}
                  {lang === "en"
                    ? `Key stays in sessionStorage only and talks directly to ${currentMeta.name}. Auto-fallback enabled on 404.`
                    : `المفتاح محفوظ في sessionStorage فقط ويُرسل مباشرة لـ ${currentMeta.name} مع تبديل تلقائي عند 404.`}
                </p>
              </>
            ) : (
              <p className="rp-note">
                {lang === "en"
                  ? "Local Demo Mode: simulates the 6-node LangGraph pipeline, deterministic ATS scoring, and adversarial Critic loop without an API key."
                  : "وضع التجربة المحلي: يحاكي الـ6 مراحل وحساب ATS واختبار منع الهلوسة بدون مفتاح API."}
              </p>
            )}
          </section>
        )}

        <div className="rp-grid">
          {/* العمود الأيسر: إدخال السيرة والوظيفة */}
          <section className="rp-pane rp-pane--left">
            <div className="rp-pane__bar">
              <div className="rp-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === "cv"}
                  className={`rp-tab ${inputTab === "cv" ? "is-on" : ""}`}
                  onClick={() => setInputTab("cv")}
                >
                  <span>{lang === "en" ? "Resume" : "السيرة الذاتية"}</span>
                  {cvText.trim().length > 0 && <span className="rp-tab__dot" />}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === "jd"}
                  className={`rp-tab ${inputTab === "jd" ? "is-on" : ""}`}
                  onClick={() => setInputTab("jd")}
                >
                  <span>{lang === "en" ? "Job Description" : "الوصف الوظيفي"}</span>
                  {jdText.trim().length > 0 && <span className="rp-tab__dot" />}
                </button>
              </div>

              <div className="rp-inputrow">
                <button type="button" className="rp-btn rp-btn--sm" onClick={() => { setCvText(SAMPLE_CV); setInputTab("cv"); }}>
                  {lang === "en" ? "Sample CV" : "عينة CV"}
                </button>
                <button type="button" className="rp-btn rp-btn--sm" onClick={() => { setJdText(SAMPLE_JD); setInputTab("jd"); }}>
                  {lang === "en" ? "Sample JD" : "عينة JD"}
                </button>
                <button
                  type="button"
                  className="rp-btn rp-btn--sm"
                  onClick={loadAdversarial}
                  title={lang === "en" ? "Load CV without Kubernetes + JD requiring Kubernetes to test Critic loop" : "اختبار منع هلوسة المهارات"}
                >
                  {lang === "en" ? "Hallucination Eval" : "اختبار الهلوسة"}
                </button>
              </div>
            </div>

            <div className="rp-pane__body">
              {inputTab === "cv" ? (
                <>
                  <div
                    className={`rp-drop ${dragging ? "is-drag" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                  >
                    <span>
                      {parsingFile
                        ? lang === "ar" ? "جاري قراءة الملف…" : "Extracting document text…"
                        : fileName
                          ? fileName
                          : lang === "en"
                            ? "Drop .pdf, .docx, .txt, or .md — or paste below"
                            : "اسحب .pdf أو .docx أو .txt — أو الصق النص تحت"}
                    </span>
                    <label className="rp-btn rp-btn--sm" style={{ cursor: "pointer" }}>
                      {lang === "en" ? "Upload File" : "رفع ملف"}
                      <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFile} />
                    </label>
                  </div>

                  <textarea
                    id="cv-text"
                    className="rp-editor"
                    value={cvText}
                    onChange={(e) => setCvText(e.target.value)}
                    placeholder={
                      lang === "en"
                        ? "Paste resume text here, upload a PDF/DOCX above, or click Sample CV…"
                        : "الصق نص الـCV هنا، أو ارفع PDF/DOCX، أو اضغط عينة CV…"
                    }
                  />
                </>
              ) : (
                <textarea
                  id="jd-text"
                  className="rp-editor"
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder={
                    lang === "en"
                      ? "Paste optional target Job Description to inspect keyword match & gaps…"
                      : "الصق الوصف الوظيفي الاختياري لمطابقة الكلمات المفتاحية…"
                  }
                />
              )}

              {error && <div className="rp-err" role="alert">{error}</div>}
            </div>

            <div className="rp-pane__foot">
              <span className="rp-note rp-num">
                {livePreviewATS.wordCount} {lang === "en" ? "words" : "كلمة"} · {liveBulletsCount}{" "}
                {lang === "en" ? "bullets" : "نقطة"} · {livePreviewATS.sectionsFound.length}/5{" "}
                {lang === "en" ? "sections" : "أقسام"}
              </span>
              <button
                type="button"
                className="rp-btn rp-btn--primary"
                disabled={busy || parsingFile}
                onClick={startAnalysis}
              >
                {busy && <span className="rp-spin" aria-hidden="true" />}
                <span>
                  {busy
                    ? lang === "en" ? "Running…" : "جاري التشغيل…"
                    : lang === "en" ? "Analyze CV" : "تحليل الـCV"}
                </span>
              </button>
            </div>
          </section>

          {/* العمود الأيمن: النتائج، المعاينة، وتصدير الـPDF */}
          <section className="rp-pane rp-pane--right">
            <div className="rp-pane__bar">
              <strong style={{ fontSize: 12.5 }}>
                {hasResults
                  ? lang === "en" ? "Results & Diffs" : "النتائج والمقارنة"
                  : isWaitingHitl
                    ? lang === "en" ? "Clarification Required" : "أسئلة توضيح"
                    : agent
                      ? lang === "en" ? "Pipeline Active" : "الوكيل يعمل"
                      : lang === "en" ? "Deterministic ATS Check" : "تقييم ATS المباشر"}
              </strong>
              {hasResults && lastCritic && (
                <span className={`rp-badge ${lastCritic.passed ? "is-ok" : "is-warn"} rp-num`}>
                  {lastCritic.passed
                    ? lang === "en" ? `Critic Passed (${agent?.revisionCount}/3)` : `تم التدقيق (${agent?.revisionCount}/3)`
                    : lang === "en" ? `Max Revisions (${agent?.revisionCount}/3)` : `أقصى مراجعات (${agent?.revisionCount}/3)`}
                </span>
              )}
            </div>

            <div className="rp-pane__body">
              <div className="rp-trace">
                {NODE_META.map((n) => {
                  const st = nodeStatuses[n.id];
                  const ms = nodeTimings[n.id];
                  return (
                    <div key={n.id} className={`rp-step is-${st}`}>
                      <strong>{n.label[lang]}</strong>
                      <span className="rp-num">
                        {ms ? fmtMs(ms) : STATUS_LABEL[st][lang]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {liveStatus && (
                <div className="rp-livestatus rp-num" role="status">
                  {liveStatus}
                </div>
              )}

              {(!agent || hasResults) && (
                <div className="rp-scorebox">
                  <div className="rp-scorebox__top">
                    <div className="rp-num">
                      <span className="rp-score-big">
                        {hasResults && agent?.atsBefore && agent?.atsAfter
                          ? `${agent.atsBefore.score} → ${agent.atsAfter.score}`
                          : `${activeATS.score}`}
                      </span>
                      <span className="rp-note"> / 100 ATS</span>
                      {hasResults && agent?.atsBefore && agent?.atsAfter && (
                        <span className="rp-delta">
                          {agent.atsAfter.score >= agent.atsBefore.score
                            ? `+${agent.atsAfter.score - agent.atsBefore.score}`
                            : `${agent.atsAfter.score - agent.atsBefore.score}`}
                        </span>
                      )}
                    </div>
                    <span className="rp-note rp-num">
                      {activeATS.estimatedPages}p · {activeATS.bulletCount} bullets
                    </span>
                  </div>

                  <div className="rp-metrics">
                    <div className="rp-metric">
                      <div className="rp-metric__top">
                        <span>{lang === "en" ? "Action Verbs" : "أفعال القوة"}</span>
                        <b className="rp-num">{activeATS.actionVerbPct}%</b>
                      </div>
                      <div className="rp-track">
                        <div className="rp-fill" style={{ width: `${activeATS.actionVerbPct}%` }} />
                      </div>
                    </div>
                    <div className="rp-metric">
                      <div className="rp-metric__top">
                        <span>{lang === "en" ? "Quantified" : "بالأرقام"}</span>
                        <b className="rp-num">{activeATS.quantifiedPct}%</b>
                      </div>
                      <div className="rp-track">
                        <div className="rp-fill" style={{ width: `${activeATS.quantifiedPct}%` }} />
                      </div>
                    </div>
                    <div className="rp-metric">
                      <div className="rp-metric__top">
                        <span>{lang === "en" ? "JD Match" : "تطابق الوظيفة"}</span>
                        <b className="rp-num">
                          {activeATS.keywordMatchPct !== null ? `${activeATS.keywordMatchPct}%` : "—"}
                        </b>
                      </div>
                      <div className="rp-track">
                        <div className="rp-fill" style={{ width: `${activeATS.keywordMatchPct ?? 0}%` }} />
                      </div>
                    </div>
                  </div>

                  {(activeATS.matchedKeywords.length > 0 || activeATS.missingKeywords.length > 0) && (
                    <div className="rp-kws">
                      <div className="rp-kw-list">
                        {activeATS.matchedKeywords.map((kw) => (
                          <span key={kw} className="rp-kw is-hit">✓ {kw}</span>
                        ))}
                        {activeATS.missingKeywords.map((kw) => (
                          <span key={kw} className="rp-kw is-miss">✕ {kw}</span>
                        ))}
                      </div>
                      {activeATS.missingKeywords.length > 0 && (
                        <span className="rp-note">
                          {lang === "en"
                            ? "Missing skills are never invented unless you confirm them in HITL answers."
                            : "المهارات الناقصة لا تُضاف تلقائياً أبداً إلا لو أكدتها بنفسك في الأسئلة."}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {!agent && (
                <div className="rp-diffs">
                  {cvText.trim().length < 20 ? (
                    <div className="rp-note">
                      {lang === "en"
                        ? "Paste a CV or load a sample / Hallucination Eval on the left to inspect deterministic ATS checks before running the agent."
                        : "الصق سيرتك أو اختار عينة أو «اختبار الهلوسة» لمعاينة تقييم ATS قبل تشغيل الوكيل."}
                    </div>
                  ) : (
                    livePreviewATS.issues.slice(0, 4).map((iss) => (
                      <div key={iss} className="rp-note">• {iss}</div>
                    ))
                  )}
                </div>
              )}

              {agent && isWaitingHitl && (
                <div className="rp-hitl">
                  <h3>
                    {lang === "en"
                      ? "Clarifying Questions (Zero-Hallucination)"
                      : "أسئلة توضيحية (لمنع اختراع الأرقام)"}
                  </h3>
                  <p className="rp-note">
                    {lang === "en"
                      ? "Provide real metrics/tools below, or skip to improve phrasing strictly from existing CV text."
                      : "أضف الأرقام أو الأدوات الحقيقية هنا، أو تخطّ لتحسين الصياغة من النص الموجود فقط."}
                  </p>
                  {agent.clarifyingQuestions.map((q) => (
                    <div key={q.id} className="rp-hitl-q">
                      <small>{q.bulletText}</small>
                      <p>{q.question}</p>
                      <input
                        className="rp-input"
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder={lang === "en" ? "e.g. YOLOv8, reduced latency by 35%…" : "مثال: YOLOv8، تقليل الزمن 35%…"}
                      />
                    </div>
                  ))}
                  <div className="rp-inputrow" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="rp-btn rp-btn--sm" disabled={busy} onClick={() => void resumeWithAnswers(true)}>
                      {lang === "en" ? "Skip" : "تخطي"}
                    </button>
                    <button type="button" className="rp-btn rp-btn--primary" disabled={busy} onClick={() => void resumeWithAnswers(false)}>
                      {busy && <span className="rp-spin" aria-hidden="true" />}
                      <span>{lang === "en" ? "Continue & Optimize" : "تطبيق وتحسين"}</span>
                    </button>
                  </div>
                </div>
              )}

              {hasResults && agent && (
                <>
                  <div className="rp-tabs" role="tablist">
                    <button
                      type="button"
                      className={`rp-tab ${outputTab === "diffs" ? "is-on" : ""}`}
                      onClick={() => setOutputTab("diffs")}
                    >
                      {lang === "en" ? `Diffs (${agent.diffs.length})` : `التعديلات (${agent.diffs.length})`}
                    </button>
                    <button
                      type="button"
                      className={`rp-tab ${outputTab === "final" ? "is-on" : ""}`}
                      onClick={() => setOutputTab("final")}
                    >
                      {lang === "en" ? "Formatted CV" : "النسخة النهائية"}
                    </button>
                    <button
                      type="button"
                      className={`rp-tab ${outputTab === "audit" ? "is-on" : ""}`}
                      onClick={() => setOutputTab("audit")}
                    >
                      {lang === "en" ? `Audit (${agent.criticHistory.length})` : `التدقيق (${agent.criticHistory.length})`}
                    </button>
                  </div>

                  {outputTab === "diffs" && (
                    <div className="rp-diffs">
                      {agent.diffs.map((d) => {
                        const isRegen = regenId === d.bulletId;
                        return (
                          <article key={d.bulletId} className={`rp-diff ${d.accepted ? "" : "is-off"}`}>
                            <div className="rp-diff__head">
                              <span className="rp-note">{d.section} · {d.bulletId}</span>
                              <div className="rp-diff__tools">
                                {(["shorter", "technical", "impact"] as BulletTone[]).map((tone) => (
                                  <button
                                    key={tone}
                                    type="button"
                                    className="rp-btn rp-btn--sm"
                                    disabled={isRegen || busy}
                                    onClick={() => void handleRegen(d.bulletId, tone)}
                                  >
                                    {isRegen
                                      ? "…"
                                      : tone === "shorter"
                                        ? lang === "en" ? "Shorter" : "أقصر"
                                        : tone === "technical"
                                          ? lang === "en" ? "Technical" : "تقني"
                                          : lang === "en" ? "Impact" : "تأثير"}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  className={`rp-btn rp-btn--sm ${d.accepted ? "rp-btn--primary" : ""}`}
                                  onClick={() => toggleDiff(d.bulletId)}
                                >
                                  {d.accepted
                                    ? lang === "en" ? "Accepted" : "مقبول"
                                    : lang === "en" ? "Undo" : "تراجع"}
                                </button>
                              </div>
                            </div>
                            <div className="rp-before">{d.before}</div>
                            <div className="rp-after">{d.after}</div>
                            <span className="rp-note">{d.reason}</span>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {outputTab === "final" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div className="rp-paper-bar">
                        <div className="rp-tabs">
                          <button
                            type="button"
                            className={`rp-tab ${cvFormat === "ats" ? "is-on" : ""}`}
                            onClick={() => setCvFormat("ats")}
                          >
                            {lang === "en" ? "ATS Resume (PDF)" : "قالب ATS جاهز"}
                          </button>
                          <button
                            type="button"
                            className={`rp-tab ${cvFormat === "plain" ? "is-on" : ""}`}
                            onClick={() => setCvFormat("plain")}
                          >
                            {lang === "en" ? "Plain Text" : "نص خام"}
                          </button>
                        </div>

                        <div className="rp-inputrow">
                          <button type="button" className="rp-btn rp-btn--sm" onClick={copyFinal}>
                            {copied ? (lang === "en" ? "Copied" : "تم النسخ") : (lang === "en" ? "Copy Text" : "نسخ")}
                          </button>
                          <button type="button" className="rp-btn rp-btn--sm" onClick={downloadTxt}>
                            .txt
                          </button>
                          <button type="button" className="rp-btn rp-btn--primary rp-btn--sm" onClick={() => window.print()}>
                            {lang === "en" ? "Print / Save PDF" : "حفظ PDF"}
                          </button>
                        </div>
                      </div>

                      {cvFormat === "ats" && agent.parsedCv ? (
                        <article className="ats-sheet" dir="ltr">
                          <div className="ats-sheet__name">{agent.parsedCv.name || "Candidate"}</div>
                          {agent.parsedCv.title && <div className="ats-sheet__title">{agent.parsedCv.title}</div>}
                          {agent.parsedCv.contact && <div className="ats-sheet__contact">{agent.parsedCv.contact}</div>}

                          {(agent.optimizedSummary || agent.parsedCv.summary) && (
                            <div className="ats-sheet__sec">
                              <h4>Summary</h4>
                              <p>{agent.optimizedSummary || agent.parsedCv.summary}</p>
                            </div>
                          )}

                          {resumeSections.map(([sec, groups]) => (
                            <div key={sec} className="ats-sheet__sec">
                              <h4>{sec}</h4>
                              {groups.map((g, gi) => (
                                <div key={gi} className="ats-sheet__grp">
                                  {g.heading && g.heading !== sec && (
                                    <div className="ats-sheet__grphead">
                                      <strong>{g.heading}</strong>
                                      {g.period && <span>{g.period}</span>}
                                    </div>
                                  )}
                                  <ul>
                                    {g.items.map((txt, idx) => (
                                      <li key={idx}>{txt}</li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          ))}

                          {agent.parsedCv.skills.length > 0 && (
                            <div className="ats-sheet__sec">
                              <h4>Skills</h4>
                              <p>{agent.parsedCv.skills.join(" · ")}</p>
                            </div>
                          )}

                          {agent.parsedCv.education.length > 0 && (
                            <div className="ats-sheet__sec">
                              <h4>Education</h4>
                              {agent.parsedCv.education.map((ed, i) => (
                                <p key={i}>{ed}</p>
                              ))}
                            </div>
                          )}
                        </article>
                      ) : (
                        <pre className="ats-plain" dir="ltr">{finalCvText}</pre>
                      )}
                    </div>
                  )}

                  {outputTab === "audit" && (
                    <div className="rp-diffs">
                      {agent.criticHistory.map((c, idx) => (
                        <div key={idx} className="rp-diff">
                          <div className="rp-diff__head">
                            <span className="rp-note rp-num">Critic Pass #{idx + 1}</span>
                            <span className={`rp-badge ${c.passed ? "is-ok" : "is-warn"}`}>
                              {c.passed ? "Passed" : "Rejected"}
                            </span>
                          </div>
                          <p style={{ fontSize: 12.5 }}>{c.notes}</p>
                          {c.hallucinations.length > 0 && (
                            <div className="rp-err">
                              {c.hallucinations.map((h) => (
                                <div key={h}>• {h}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}

                      <div className="rp-diff">
                        <span className="rp-note">verified_facts ({agent.verifiedFacts.length})</span>
                        {agent.verifiedFacts.map((f, i) => (
                          <div key={i} className="rp-note">✓ {f}</div>
                        ))}
                      </div>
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
