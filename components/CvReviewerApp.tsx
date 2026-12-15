"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import type { Lang } from "@/lib/copy";
import { scoreATS } from "@/lib/atsScorer";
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
import { getProviderMeta, PROVIDERS, type ProviderId } from "@/lib/llmProviders";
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
  { id: "parser", label: { en: "1. Parser", ar: "1. التحليل" } },
  { id: "jd_analyzer", label: { en: "2. JD Match", ar: "2. تحليل الوظيفة" } },
  { id: "evaluator", label: { en: "3. ATS + Gaps", ar: "3. تقييم ATS" } },
  { id: "clarifier", label: { en: "4. HITL Q&A", ar: "4. أسئلة توضيح" } },
  { id: "optimizer", label: { en: "5. XYZ Rewrite", ar: "5. صياغة XYZ" } },
  { id: "critic", label: { en: "6. Critic Loop", ar: "6. تدقيق الحقائق" } },
];

const STATUS_LABEL: Record<NodeStatus, { en: string; ar: string }> = {
  idle: { en: "Idle", ar: "جاهز" },
  running: { en: "Running…", ar: "شغّال…" },
  done: { en: "Done", ar: "تم" },
  waiting: { en: "Needs input", ar: "ينتظر إجابتك" },
  skipped: { en: "Skipped", ar: "تم التخطي" },
  revising: { en: "Revising…", ar: "إعادة مراجعة…" },
};

export default function CvReviewerApp() {
  const [lang, setLang] = useState<Lang>("en");
  const dir = lang === "ar" ? "rtl" : "ltr";

  const [provider, setProvider] = useState<ProviderId>("groq");
  const [demoMode, setDemoMode] = useState(false);
  const [keys, setKeys] = useState<Record<ProviderId, string>>({
    groq: "",
    gemini: "",
    openrouter: "",
    openai: "",
  });
  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState(getProviderMeta("groq").defaultModel);

  const [cvText, setCvText] = useState("");
  const [jdText, setJdText] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsingFile, setParsingFile] = useState(false);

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
    } catch {
      // تجاهل لو sessionStorage مقفول
    }
  }, []);

  const currentMeta = getProviderMeta(provider);
  const currentKey = keys[provider];

  const selectProvider = (id: ProviderId) => {
    setDemoMode(false);
    setProvider(id);
    setModel(getProviderMeta(id).defaultModel);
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

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setFileName(file.name);
    if (file.name.toLowerCase().endsWith(".pdf")) {
      setParsingFile(true);
      try {
        const text = await extractPdfText(file);
        if (text.length < 40) {
          setError(
            lang === "ar"
              ? "ملف الـPDF يبدو كصورة أو فارغ — من فضلك الصق نص الـCV مباشرة بالأسفل."
              : "This PDF appears image-only or empty — please paste your CV text directly below."
          );
        } else {
          setCvText(text);
        }
      } catch {
        setError(
          lang === "ar"
            ? "تعذّر قراءة الـPDF تلقائياً (ربما لعدم توفر اتصال للـparser) — الصق نص الـCV مباشرة بالأسفل."
            : "Could not parse PDF automatically — please paste your CV text directly below."
        );
      } finally {
        setParsingFile(false);
      }
    } else {
      const text = await file.text();
      setCvText(text);
    }
  };

  const startAnalysis = async () => {
    setError("");
    if (cvText.trim().length < 40) {
      setError(
        lang === "ar"
          ? "اكتب أو ارفع نص الـCV أولاً (أو اضغط «تحميل CV تجريبي»)."
          : "Paste or upload your CV first (or click 'Load Sample CV')."
      );
      return;
    }
    if (!demoMode && !currentKey.trim()) {
      setError(
        lang === "ar"
          ? `حط مفتاح الـAPI لـ ${currentMeta.name} الأول (أو اضغط زرار جلب المفتاح أو جرّب وضع Demo).`
          : `Paste your ${currentMeta.name} API key first, click 'Get API Key ↗', or switch to Demo Mode.`
      );
      return;
    }
    setBusy(true);
    setAnswers({});
    try {
      const res = await runPhaseOne(
        cvText,
        jdText,
        { provider, apiKey: currentKey, model, demo: demoMode },
        lang,
        (next) => setAgent(next)
      );
      setAgent(res);
      if (res.clarifyingQuestions.length === 0) {
        const finalRes = await runPhaseTwo(
          res,
          {},
          { provider, apiKey: currentKey, model, demo: demoMode },
          lang,
          (next) => setAgent(next)
        );
        setAgent(finalRes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze CV.");
    } finally {
      setBusy(false);
    }
  };

  const resumeWithAnswers = async () => {
    if (!agent) return;
    setError("");
    setBusy(true);
    try {
      const finalRes = await runPhaseTwo(
        agent,
        answers,
        { provider, apiKey: currentKey, model, demo: demoMode },
        lang,
        (next) => setAgent(next)
      );
      setAgent(finalRes);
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

  const finalCvText = useMemo(() => (agent ? assembleFinalCv(agent) : ""), [agent]);
  const nodeStatuses = agent?.nodeStatuses ?? createInitialNodeStatuses();
  const isWaitingHitl = agent?.nodeStatuses.clarifier === "waiting";
  const hasResults = Boolean(agent && agent.atsAfter);
  const lastCritic = agent?.criticHistory[agent.criticHistory.length - 1];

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
    <div className="cvr-shell" dir={dir}>
      <div className="cvr-wrap">
        <header className="cvr-top">
          <Link href="/" className="cvr-back">
            {lang === "en" ? "← Back to Portfolio" : "→ رجوع للبورتفوليو"}
          </Link>
          <div className="toggle" role="group" aria-label="Language">
            <button className={lang === "en" ? "is-on" : ""} onClick={() => setLang("en")}>EN</button>
            <button className={lang === "ar" ? "is-on" : ""} onClick={() => setLang("ar")}>مصري</button>
          </div>
        </header>

        <section className="cvr-hero">
          <div>
            <span className="kicker">THE RED PEN · BYOK AI AGENT</span>
            <h1>{lang === "en" ? "CV Reviewer & Optimizer" : "مراجع ومطوّر الـCV الذكي"}</h1>
            <p>
              {lang === "en"
                ? "6-node stateful agent with deterministic ATS scoring, Human-in-the-Loop clarifying questions, XYZ bullet rewriting, and an anti-hallucination Critic loop — running 100% in your browser with your own API key."
                : "وكيل ذكي من 6 مراحل بحساب ATS حتمي، وأسئلة توضيح تفاعلية، وإعادة صياغة XYZ، مع حلقة تدقيق تمنع الهلوسة — بيشتغل 100% في متصفحك بمفتاحك الشخصي."}
            </p>
          </div>
        </section>

        {/* 1) اختيار المزود والمفتاح */}
        <section className="cvr-panel">
          <div className="cvr-panel__head">
            <h2>{lang === "en" ? "1. Choose AI Provider & API Key" : "1. اختار المزوّد وحط مفتاح الـAPI"}</h2>
            <span className="pill">{demoMode ? (lang === "en" ? "Offline Demo" : "تجربة محلية") : currentMeta.name}</span>
          </div>

          <div className="cvr-providers" role="group" aria-label="LLM Providers">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`cvr-prov ${!demoMode && provider === p.id ? "is-on" : ""}`}
                onClick={() => selectProvider(p.id)}
              >
                <strong>{p.name}</strong>
                <span>{p.badge[lang]}</span>
              </button>
            ))}
            <button
              type="button"
              className={`cvr-prov ${demoMode ? "is-on" : ""}`}
              onClick={() => {
                setDemoMode(true);
                setError("");
              }}
            >
              <strong>{lang === "en" ? "Demo Mode" : "وضع التجربة"}</strong>
              <span>{lang === "en" ? "No API key needed" : "بدون مفتاح"}</span>
            </button>
          </div>

          {!demoMode ? (
            <>
              <div className="cvr-keyrow">
                <div className="cvr-keyrow__info">
                  <strong>
                    {lang === "en"
                      ? `Need a ${currentMeta.name} API key?`
                      : `معكش مفتاح ${currentMeta.name}؟`}
                  </strong>
                  <small>{currentMeta.hint[lang]}</small>
                </div>
                <a className="btn btn--yes" href={currentMeta.keyUrl} target="_blank" rel="noreferrer">
                  {lang === "en" ? `Get ${currentMeta.name} Key ↗` : `هات مفتاح ${currentMeta.name} ↗`}
                </a>
              </div>

              <div className="cvr-keyinputs">
                <div className="cvr-field">
                  <label htmlFor="api-key-input">
                    {lang === "en" ? `${currentMeta.name} API Key` : `مفتاح ${currentMeta.name}`}
                  </label>
                  <div className="cvr-inputwrap">
                    <input
                      id="api-key-input"
                      className="cvr-input"
                      type={showKey ? "text" : "password"}
                      placeholder={currentMeta.keyPlaceholder}
                      value={currentKey}
                      onChange={(e) => updateKey(e.target.value)}
                      autoComplete="off"
                    />
                    <button type="button" className="btn btn--sm" onClick={() => setShowKey((s) => !s)}>
                      {showKey ? (lang === "en" ? "Hide" : "إخفاء") : (lang === "en" ? "Show" : "إظهار")}
                    </button>
                    {currentKey && (
                      <button type="button" className="btn btn--sm" onClick={() => updateKey("")}>
                        {lang === "en" ? "Clear" : "مسح"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="cvr-field">
                  <label htmlFor="model-select">{lang === "en" ? "Model" : "الموديل"}</label>
                  <select
                    id="model-select"
                    className="cvr-select"
                    value={currentMeta.models.includes(model) ? model : "__custom__"}
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") setModel(e.target.value);
                    }}
                  >
                    {currentMeta.models.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="cvr-privacy">
                🔒{" "}
                {lang === "en"
                  ? `Your key stays in browser sessionStorage and is sent directly from your browser to ${currentMeta.name} — never stored on any server.`
                  : `مفتاحك محفوظ في sessionStorage بالمتصفح فقط وبيتبعت مباشرة من جهازك لـ ${currentMeta.name} من غير أي سيرفر وسيط.`}
              </p>
            </>
          ) : (
            <p className="cvr-privacy">
              ⚡{" "}
              {lang === "en"
                ? "Demo Mode active: simulates the 6-node workflow & deterministic ATS scorer locally without calling an external LLM."
                : "وضع التجربة شغّال: بيحاكي خطوات الوكيل الستة وحساب ATS محلياً بدون الحاجة لمفتاح API."}
            </p>
          )}
        </section>

        {/* 2) إدخال الـCV والـJD */}
        <section className="cvr-panel">
          <div className="cvr-panel__head">
            <h2>{lang === "en" ? "2. Upload or Paste CV (+ Optional Job Description)" : "2. ارفع أو الصق الـCV (+ الوصف الوظيفي اختياري)"}</h2>
          </div>

          <div className="cvr-drop">
            <span>
              {parsingFile
                ? lang === "ar" ? "جاري قراءة الـPDF…" : "Extracting PDF text…"
                : fileName
                  ? `📄 ${fileName}`
                  : lang === "en"
                    ? "Upload .PDF, .TXT, or .MD — or paste text below"
                    : "ارفع ملف .PDF أو .TXT أو .MD — أو الصق النص تحت"}
            </span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <label className="btn btn--sm">
                {lang === "en" ? "Choose File" : "اختار ملف"}
                <input type="file" accept=".pdf,.txt,.md" onChange={handleFile} />
              </label>
              <button type="button" className="btn btn--sm" onClick={() => setCvText(SAMPLE_CV)}>
                {lang === "en" ? "Load Sample CV" : "تحميل CV تجريبي"}
              </button>
              <button type="button" className="btn btn--sm" onClick={() => setJdText(SAMPLE_JD)}>
                {lang === "en" ? "Load Sample JD" : "تحميل JD تجريبي"}
              </button>
            </div>
          </div>

          <div className="cvr-io-grid">
            <div className="cvr-field">
              <label htmlFor="cv-text">{lang === "en" ? "CV Text *" : "نص السيرة الذاتية *"}</label>
              <textarea
                id="cv-text"
                className="cvr-textarea"
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder={lang === "en" ? "Paste your resume text here…" : "الصق نص الـCV هنا…"}
              />
            </div>

            <div className="cvr-field">
              <label htmlFor="jd-text">{lang === "en" ? "Target Job Description (Optional)" : "الوصف الوظيفي المستهدف (اختياري)"}</label>
              <textarea
                id="jd-text"
                className="cvr-textarea cvr-textarea--jd"
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder={lang === "en" ? "Paste JD to match required keywords…" : "الصق متطلبات الوظيفة لمطابقة الكلمات المفتاحية…"}
              />
            </div>
          </div>

          {error && <div className="cvr-err" role="alert">{error}</div>}

          <div className="cvr-actions">
            <span className="pill">
              {lang === "en" ? "Zero-Hallucination Rule: verified_facts enforced" : "قاعدة منع الهلوسة: الالتزام بالحقائق المؤكدة"}
            </span>
            <button type="button" className="btn btn--yes" disabled={busy || parsingFile} onClick={startAnalysis}>
              {busy
                ? lang === "en" ? "Running Agent…" : "جاري التشغيل…"
                : lang === "en" ? "Analyze CV →" : "حلّل الـCV ←"}
            </button>
          </div>
        </section>

        {/* 3) شريط مراحل الـAgent */}
        {agent && (
          <section className="cvr-panel">
            <div className="cvr-panel__head">
              <h2>{lang === "en" ? "3. Agent Graph Progress" : "3. تقدم مراحل الوكيل"}</h2>
              {agent.revisionCount > 0 && (
                <span className="pill">
                  {lang === "en" ? `Critic Loop: ${agent.revisionCount}/3` : `مراجعة المدقق: ${agent.revisionCount}/3`}
                </span>
              )}
            </div>

            <div className="cvr-nodes">
              {NODE_META.map((n) => {
                const st = nodeStatuses[n.id];
                return (
                  <div key={n.id} className={`cvr-node is-${st}`}>
                    <strong>{n.label[lang]}</strong>
                    <span>{STATUS_LABEL[st][lang]}</span>
                  </div>
                );
              })}
            </div>

            <details className="cvr-audit">
              <summary>
                {lang === "en"
                  ? `Verified Facts (${agent.verifiedFacts.length}) & Deterministic ATS Issues (${agent.atsBefore?.issues.length ?? 0})`
                  : `الحقائق المؤكدة (${agent.verifiedFacts.length}) وملاحظات ATS (${agent.atsBefore?.issues.length ?? 0})`}
              </summary>
              <ul>
                {agent.atsBefore?.issues.map((iss) => (
                  <li key={iss}>ATS: {iss}</li>
                ))}
                {agent.verifiedFacts.map((f, idx) => (
                  <li key={idx}>✓ {f}</li>
                ))}
              </ul>
            </details>
          </section>
        )}

        {/* 4) أسئلة التوضيح (Human-in-the-Loop) */}
        {agent && isWaitingHitl && (
          <section className="cvr-panel cvr-hitl">
            <div className="cvr-panel__head">
              <h2>
                {lang === "en"
                  ? "4. Human-in-the-Loop: Quick Clarifying Questions"
                  : "4. أسئلة سريعة قبل التعديل (منع الهلوسة)"}
              </h2>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "13.5px" }}>
              {lang === "en"
                ? "The Optimizer won't invent metrics. Share real numbers/tools below (or leave blank to keep only verb & clarity improvements):"
                : "الوكيل ممنوع يخترع أرقام. ضيف الأرقام أو التفاصيل الحقيقية هنا (أو سيبها فاضية لتحسين الصياغة فقط):"}
            </p>

            {agent.clarifyingQuestions.map((q) => (
              <div key={q.id} className="cvr-qcard">
                <small>{q.bulletText}</small>
                <p>{q.question}</p>
                <input
                  className="cvr-input"
                  value={answers[q.id] ?? ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder={lang === "en" ? "e.g. YOLOv8, reduced latency by 35%, 200+ daily users…" : "مثال: استخدمت YOLOv8، قلّلت الزمن 35%…"}
                />
              </div>
            ))}

            <div className="cvr-actions">
              <span />
              <button type="button" className="btn btn--yes" disabled={busy} onClick={resumeWithAnswers}>
                {busy
                  ? lang === "en" ? "Optimizing & Verifying…" : "جاري الصياغة والتدقيق…"
                  : lang === "en" ? "Resume & Optimize →" : "كمّل وحسّن الـCV ←"}
              </button>
            </div>
          </section>
        )}

        {/* 5) النتائج والمقارنة */}
        {agent && hasResults && agent.atsBefore && agent.atsAfter && (
          <>
            <section className="cvr-panel">
              <div className="cvr-panel__head">
                <h2>{lang === "en" ? "5. ATS Score & Anti-Hallucination Diff" : "5. نتيجة الـATS ومقارنة التعديلات"}</h2>
                {lastCritic && (
                  <span className={`redpen__badge ${lastCritic.passed ? "is-ok" : "is-warn"}`}>
                    {lastCritic.passed
                      ? lang === "en" ? "✓ Critic Verified (No Hallucinations)" : "✓ تم التدقيق (بدون هلوسة)"
                      : lang === "en" ? "⚠ Max Revisions Reached" : "⚠ وصل لأقصى عدد مراجعات"}
                  </span>
                )}
              </div>

              <div className="cvr-scores">
                <div className="cvr-stat">
                  <small>{lang === "en" ? "ATS Score" : "تقييم ATS"}</small>
                  <strong>{agent.atsBefore.score} → {agent.atsAfter.score}</strong>
                  <span>{agent.atsAfter.score >= agent.atsBefore.score ? `+${agent.atsAfter.score - agent.atsBefore.score} pts` : ""}</span>
                </div>
                <div className="cvr-stat">
                  <small>{lang === "en" ? "Action Verbs" : "أفعال القوة"}</small>
                  <strong>{agent.atsBefore.actionVerbPct}% → {agent.atsAfter.actionVerbPct}%</strong>
                  <span>{agent.atsAfter.bulletCount} bullets</span>
                </div>
                <div className="cvr-stat">
                  <small>{lang === "en" ? "Quantified Bullets" : "النقاط بالأرقام"}</small>
                  <strong>{agent.atsBefore.quantifiedPct}% → {agent.atsAfter.quantifiedPct}%</strong>
                  <span>{agent.atsAfter.estimatedPages} page(s)</span>
                </div>
                <div className="cvr-stat">
                  <small>{lang === "en" ? "JD Keyword Match" : "تطابق الوظيفة"}</small>
                  <strong>
                    {agent.atsAfter.keywordMatchPct !== null
                      ? `${agent.atsBefore.keywordMatchPct ?? 0}% → ${agent.atsAfter.keywordMatchPct}%`
                      : "N/A"}
                  </strong>
                  <span>
                    {agent.atsAfter.missingKeywords.length > 0
                      ? `${agent.atsAfter.missingKeywords.length} missing`
                      : lang === "en" ? "Optional JD" : "بدون JD"}
                  </span>
                </div>
              </div>

              {lastCritic?.notes && (
                <p style={{ fontSize: "13px", color: "var(--muted)" }}>🛡 {lastCritic.notes}</p>
              )}

              <div className="cvr-diffs">
                {agent.diffs.map((d) => (
                  <article key={d.bulletId} className={`cvr-diff ${d.accepted ? "" : "is-rejected"}`}>
                    <div className="cvr-diff__head">
                      <span className="pill">{d.section} · {d.bulletId}</span>
                      <button
                        type="button"
                        className={`btn btn--sm ${d.accepted ? "btn--yes" : ""}`}
                        onClick={() => toggleDiff(d.bulletId)}
                      >
                        {d.accepted
                          ? lang === "en" ? "✓ Accepted" : "✓ مقبول"
                          : lang === "en" ? "✕ Rejected (Keep Original)" : "✕ مرفوض (الأصل)"}
                      </button>
                    </div>
                    <div className="cvr-diff__cols">
                      <div className="cvr-before">{d.before}</div>
                      <div className="cvr-after">{d.after}</div>
                    </div>
                    <p className="cvr-diff__why">{d.reason}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="cvr-panel cvr-panel--preview">
              <div className="cvr-panel__head">
                <h2>{lang === "en" ? "Final Assembled CV" : "النسخة النهائية للـCV"}</h2>
                <div className="cvr-actions">
                  <button type="button" className="btn btn--sm btn--yes" onClick={copyFinal}>
                    {copied ? (lang === "en" ? "Copied ✓" : "تم النسخ ✓") : (lang === "en" ? "Copy Text" : "نسخ النص")}
                  </button>
                  <button type="button" className="btn btn--sm" onClick={downloadTxt}>
                    {lang === "en" ? "Download .txt" : "تنزيل .txt"}
                  </button>
                  <button type="button" className="btn btn--sm" onClick={() => window.print()}>
                    {lang === "en" ? "Print / Save PDF" : "طباعة / حفظ PDF"}
                  </button>
                </div>
              </div>
              <pre className="cvr-preview" dir="ltr">{finalCvText}</pre>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
