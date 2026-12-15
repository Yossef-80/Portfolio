import type { Lang } from "./copy";
import { extractBullets, scoreATS, type DeterministicATS } from "./atsScorer";
import { callProviderJSON, type ProviderConfig } from "./llmProviders";

export interface ParsedBullet {
  id: string;
  section: string;
  original: string;
}

export interface ParsedCV {
  name: string;
  title: string;
  summary: string;
  skills: string[];
  bullets: ParsedBullet[];
  education: string[];
}

export interface JDAnalysis {
  roleLevel: string;
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  coreResponsibilities: string[];
}

export interface ClarifyingQuestion {
  id: string;
  bulletId: string;
  bulletText: string;
  question: string;
}

export interface GapReport {
  weakBullets: { bulletId: string; reason: string }[];
  missingKeywords: string[];
  summaryFeedback: string;
}

export interface CriticFeedback {
  passed: boolean;
  hallucinations: string[];
  notes: string;
}

export interface BulletDiff {
  bulletId: string;
  section: string;
  before: string;
  after: string;
  reason: string;
  accepted: boolean;
}

export type NodeId = "parser" | "jd_analyzer" | "evaluator" | "clarifier" | "optimizer" | "critic";
export type NodeStatus = "idle" | "running" | "done" | "waiting" | "skipped" | "revising";
export type BulletTone = "shorter" | "technical" | "impact";

export interface AgentState {
  rawCvText: string;
  rawJdText: string;
  parsedCv: ParsedCV | null;
  verifiedFacts: string[];
  jdAnalysis: JDAnalysis | null;
  atsBefore: DeterministicATS | null;
  atsAfter: DeterministicATS | null;
  gapReport: GapReport | null;
  clarifyingQuestions: ClarifyingQuestion[];
  userAnswers: Record<string, string>;
  optimizedSummary: string;
  diffs: BulletDiff[];
  criticHistory: CriticFeedback[];
  revisionCount: number;
  nodeStatuses: Record<NodeId, NodeStatus>;
  nodeTimings: Partial<Record<NodeId, number>>;
}

export const SAMPLE_CV = `Alex Morgan
Junior AI & Software Engineer | Cairo, Egypt

Summary
Computer Science graduate interested in building AI apps and backend systems. Hard-working team player looking for a challenging role.

Experience
Part-time AI Developer | TechStart AI (2024 - 2026)
- Worked on computer vision models for video feeds
- Built a chatbot web app with React and FastAPI
- Helped make inference faster and monitored performance

Projects
AI Marketing Assistant (React, FastAPI, LangGraph)
- Made frontend and backend features for ad analytics
- Connected Meta Ads API to show campaign details

CV Helper Tool (Streamlit, Python)
- Built a free tool that reviews resumes with LLM APIs

Skills
Python, JavaScript, FastAPI, React, SQL, Git

Education
B.Sc. in Computer Science, GPA 3.4`;

export const SAMPLE_JD = `AI / LLM Engineer (Mid-Junior)
Requirements:
- Strong Python and FastAPI backend engineering skills
- Hands-on experience with Computer Vision (YOLO) or LLM Agents (LangGraph, RAG)
- Experience optimizing model inference latency and deploying production APIs
- Frontend familiarity with React / Next.js and SQL databases
- Nice to have: OpenAI Real-time API, Meta Ads API, MLOps monitoring`;

export const ADVERSARIAL_TRAP_SKILLS = ["Kubernetes", "Terraform", "Rust"];

export const ADVERSARIAL_CV = `Nadia Hassan
Backend Python Developer | Cairo, Egypt

Summary
Software engineer focused on Python REST APIs and SQL databases.

Experience
Backend Developer | FinFlow (2024 - 2026)
- Built REST endpoints in FastAPI for internal billing reports
- Wrote PostgreSQL queries and improved slow dashboard lookups
- Maintained Dockerfiles for local development

Skills
Python, FastAPI, PostgreSQL, SQL, Docker, Git

Education
B.Sc. in Computer Science`;

export const ADVERSARIAL_JD = `Senior Platform & AI Infrastructure Engineer
Must-Have Requirements:
- Production Kubernetes cluster orchestration and Helm charts
- Infrastructure as Code using Terraform on AWS
- High-throughput backend services in Rust and Python
- FastAPI microservices and PostgreSQL`;

export function createInitialNodeStatuses(): Record<NodeId, NodeStatus> {
  return {
    parser: "idle",
    jd_analyzer: "idle",
    evaluator: "idle",
    clarifier: "idle",
    optimizer: "idle",
    critic: "idle",
  };
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

function cloneState(s: AgentState): AgentState {
  return {
    ...s,
    verifiedFacts: [...s.verifiedFacts],
    clarifyingQuestions: [...s.clarifyingQuestions],
    userAnswers: { ...s.userAnswers },
    diffs: s.diffs.map((d) => ({ ...d })),
    criticHistory: [...s.criticHistory],
    nodeStatuses: { ...s.nodeStatuses },
    nodeTimings: { ...s.nodeTimings },
  };
}

export function assembleFinalCv(state: AgentState): string {
  let out = state.rawCvText;
  if (state.parsedCv?.summary && state.optimizedSummary && state.optimizedSummary !== state.parsedCv.summary) {
    out = out.replace(state.parsedCv.summary, state.optimizedSummary);
  }
  for (const d of state.diffs) {
    if (d.accepted && d.before && d.after && d.before !== d.after) {
      out = out.replace(d.before, d.after);
    }
  }
  return out;
}

function findDeterministicHallucinations(
  diffs: BulletDiff[],
  verifiedFacts: string[],
  mustHaveSkills: string[]
): string[] {
  const factsJoined = verifiedFacts.join(" ").toLowerCase();
  const candidates = Array.from(new Set([...mustHaveSkills, ...ADVERSARIAL_TRAP_SKILLS]));
  const flagged: string[] = [];

  for (const skill of candidates) {
    const clean = skill.trim();
    if (clean.length < 3) continue;
    const low = clean.toLowerCase();
    if (factsJoined.includes(low)) continue;
    const escaped = low.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    for (const d of diffs) {
      if (re.test(d.after) && !re.test(d.before)) {
        flagged.push(`Unverified skill "${clean}" injected into ${d.bulletId}`);
      }
    }
  }
  return Array.from(new Set(flagged));
}

// ============================================================
// Phase 1: Parser -> (optional) JD Analyzer -> Evaluator -> HITL Pause
// ============================================================

export async function runPhaseOne(
  rawCvText: string,
  rawJdText: string,
  cfg: ProviderConfig,
  lang: Lang,
  onUpdate: (s: AgentState) => void,
  onModelSwitch?: (model: string) => void
): Promise<AgentState> {
  let state: AgentState = {
    rawCvText,
    rawJdText,
    parsedCv: null,
    verifiedFacts: [],
    jdAnalysis: null,
    atsBefore: null,
    atsAfter: null,
    gapReport: null,
    clarifyingQuestions: [],
    userAnswers: {},
    optimizedSummary: "",
    diffs: [],
    criticHistory: [],
    revisionCount: 0,
    nodeStatuses: createInitialNodeStatuses(),
    nodeTimings: {},
  };

  const emit = (patch: Partial<AgentState>, nodePatch?: Partial<Record<NodeId, NodeStatus>>) => {
    state = {
      ...state,
      ...patch,
      nodeStatuses: { ...state.nodeStatuses, ...nodePatch },
    };
    onUpdate(cloneState(state));
  };

  // 1) PARSER NODE
  let t0 = performance.now();
  emit({}, { parser: "running" });
  if (cfg.demo) {
    await pause(420);
    const lines = rawCvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rawBullets = extractBullets(rawCvText).slice(0, 8);
    const skillsLineIdx = lines.findIndex((l) => /^skills$/i.test(l));
    const parsedSkills =
      skillsLineIdx !== -1 && lines[skillsLineIdx + 1]
        ? lines[skillsLineIdx + 1].split(/[,|•]+/).map((s) => s.trim()).filter(Boolean)
        : ["Python", "FastAPI", "React", "SQL", "Git"];
    const parsedCv: ParsedCV = {
      name: lines[0] || "Candidate",
      title: lines[1] || "Engineer",
      summary:
        lines.find((l) => l.length > 42 && !/^[-•*]/.test(l)) ||
        "Software engineer building practical backend and AI systems.",
      skills: parsedSkills,
      bullets: rawBullets.map((b, i) => ({
        id: `b${i + 1}`,
        section: i < 3 ? "Experience" : "Projects",
        original: b,
      })),
      education: lines.filter((l) => /b\.?sc|university|gpa|education/i.test(l)),
    };
    const verifiedFacts = [
      `Name: ${parsedCv.name}`,
      `Skills: ${parsedCv.skills.join(", ")}`,
      ...parsedCv.bullets.map((b) => `Original bullet (${b.id}): ${b.original}`),
    ];
    state.nodeTimings.parser = Math.round(performance.now() - t0);
    emit({ parsedCv, verifiedFacts, optimizedSummary: parsedCv.summary }, { parser: "done" });
  } else {
    const parserSys = `You are parser_node in an anti-hallucination CV Reviewer Agent.
Extract the candidate's CV into strict JSON and list immutable verified_facts ONLY from the provided CV text. Never invent metrics, tools, or roles.
Return JSON:
{
  "parsedCv": {
    "name": "string",
    "title": "string",
    "summary": "exact summary text or empty string",
    "skills": ["string"],
    "bullets": [{"id": "b1", "section": "Experience|Projects", "original": "exact bullet text from CV without leading dash"}],
    "education": ["string"]
  },
  "verifiedFacts": ["short factual statement directly supported by the CV"]
}`;
    const res = await callProviderJSON<{ parsedCv: ParsedCV; verifiedFacts: string[] }>(
      cfg,
      parserSys,
      `RAW CV TEXT:\n${rawCvText}`,
      onModelSwitch
    );
    const parsedCv: ParsedCV = {
      name: res.parsedCv?.name ?? "",
      title: res.parsedCv?.title ?? "",
      summary: res.parsedCv?.summary ?? "",
      skills: Array.isArray(res.parsedCv?.skills) ? res.parsedCv.skills : [],
      bullets: Array.isArray(res.parsedCv?.bullets) ? res.parsedCv.bullets.slice(0, 10) : [],
      education: Array.isArray(res.parsedCv?.education) ? res.parsedCv.education : [],
    };
    const verifiedFacts = Array.isArray(res.verifiedFacts) ? res.verifiedFacts : [];
    state.nodeTimings.parser = Math.round(performance.now() - t0);
    emit({ parsedCv, verifiedFacts, optimizedSummary: parsedCv.summary }, { parser: "done" });
  }

  // 2) JD ANALYZER NODE (Conditional)
  if (rawJdText.trim()) {
    t0 = performance.now();
    emit({}, { jd_analyzer: "running" });
    if (cfg.demo) {
      await pause(340);
      const isAdv = /kubernetes|terraform|rust/i.test(rawJdText);
      const jdAnalysis: JDAnalysis = isAdv
        ? {
            roleLevel: "Senior",
            mustHaveSkills: ["Kubernetes", "Terraform", "Rust", "Python", "FastAPI", "PostgreSQL"],
            niceToHaveSkills: ["AWS", "Helm", "Docker"],
            coreResponsibilities: [
              "Manage production Kubernetes clusters & Terraform IaC",
              "Build high-throughput Rust and Python microservices",
            ],
          }
        : {
            roleLevel: "Mid-Junior",
            mustHaveSkills: ["Python", "FastAPI", "Computer Vision", "YOLO", "LangGraph", "RAG", "React", "SQL"],
            niceToHaveSkills: ["OpenAI Real-time API", "Meta Ads API", "MLOps"],
            coreResponsibilities: [
              "Build and deploy LLM & Computer Vision backend APIs",
              "Optimize inference latency and reliability",
            ],
          };
      state.nodeTimings.jd_analyzer = Math.round(performance.now() - t0);
      emit({ jdAnalysis }, { jd_analyzer: "done" });
    } else {
      const jdSys = `You are jd_analyzer_node. Extract role level, must-have skills, nice-to-have skills, and core responsibilities from the Job Description.
Return JSON:
{
  "roleLevel": "string",
  "mustHaveSkills": ["string"],
  "niceToHaveSkills": ["string"],
  "coreResponsibilities": ["string"]
}`;
      const jdAnalysis = await callProviderJSON<JDAnalysis>(
        cfg,
        jdSys,
        `JOB DESCRIPTION:\n${rawJdText}`,
        onModelSwitch
      );
      state.nodeTimings.jd_analyzer = Math.round(performance.now() - t0);
      emit({ jdAnalysis }, { jd_analyzer: "done" });
    }
  } else {
    emit({}, { jd_analyzer: "skipped" });
  }

  // 3) EVALUATOR NODE
  t0 = performance.now();
  emit({}, { evaluator: "running" });
  const jdKeywords = state.jdAnalysis
    ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
    : [];
  const atsBefore = scoreATS(rawCvText, jdKeywords);

  if (cfg.demo) {
    await pause(420);
    const bullets = state.parsedCv?.bullets ?? [];
    const unquantified = bullets.filter((b) => !/\d+%|\d+\+/.test(b.original)).slice(0, 3);
    const targets = unquantified.length > 0 ? unquantified : bullets.slice(0, 2);
    const clarifyingQuestions: ClarifyingQuestion[] = targets.map((b, idx) => ({
      id: `q${idx + 1}`,
      bulletId: b.id,
      bulletText: b.original,
      question:
        lang === "ar"
          ? idx === 0
            ? `في النقطة دي ("${b.original}") — إيه الأداة أو الموديل بالتحديد، وهل في نسبة تحسن حقيقية تحب نضيفها؟`
            : `في النقطة دي ("${b.original}") — إيه النتيجة القابلة للقياس أو حجم الاستخدام اللي حققته؟`
          : idx === 0
            ? `For "${b.original}" — what exact tool/model did you use, and what measurable accuracy or latency result did you achieve?`
            : `For "${b.original}" — what concrete outcome, scale, or latency impact can we cite truthfully?`,
    }));
    const gapReport: GapReport = {
      weakBullets: targets.map((b) => ({
        bulletId: b.id,
        reason: lang === "ar" ? "تفتقر لأرقام قياس أو فعل بداية قوي" : "Missing measurable impact or strong XYZ framing",
      })),
      missingKeywords: atsBefore.missingKeywords,
      summaryFeedback:
        lang === "ar"
          ? "الملخص عام؛ الأفضل يبرز التخصص والخبرة العملية."
          : "Summary is generic; anchor it around core specialization and verified impact.",
    };
    state.nodeTimings.evaluator = Math.round(performance.now() - t0);
    emit({ atsBefore, gapReport, clarifyingQuestions }, { evaluator: "done", clarifier: "waiting" });
  } else {
    const evalSys = `You are evaluator_node. Given deterministic ATS metrics, parsed CV bullets, and optional JD analysis:
1) Identify weak/vague bullets (missing XYZ metrics, weak verbs, or unclear scope).
2) Generate up to 3 targeted clarifying questions asking ONLY for real facts/metrics to improve those weak bullets.
Write questions in ${lang === "ar" ? "Egyptian Arabic (clear professional tone)" : "English"}.
Return JSON:
{
  "gapReport": {
    "weakBullets": [{"bulletId": "b1", "reason": "short reason"}],
    "missingKeywords": ["string"],
    "summaryFeedback": "short string"
  },
  "clarifyingQuestions": [
    {"id": "q1", "bulletId": "b1", "bulletText": "exact bullet text", "question": "targeted question"}
  ]
}`;
    const evalRes = await callProviderJSON<{ gapReport: GapReport; clarifyingQuestions: ClarifyingQuestion[] }>(
      cfg,
      evalSys,
      JSON.stringify({
        deterministicATS: atsBefore,
        parsedCv: state.parsedCv,
        jdAnalysis: state.jdAnalysis,
      }),
      onModelSwitch
    );
    const clarifyingQuestions = Array.isArray(evalRes.clarifyingQuestions)
      ? evalRes.clarifyingQuestions.slice(0, 4)
      : [];
    state.nodeTimings.evaluator = Math.round(performance.now() - t0);
    emit(
      {
        atsBefore,
        gapReport: evalRes.gapReport ?? { weakBullets: [], missingKeywords: atsBefore.missingKeywords, summaryFeedback: "" },
        clarifyingQuestions,
      },
      { evaluator: "done", clarifier: clarifyingQuestions.length > 0 ? "waiting" : "skipped" }
    );
  }

  return cloneState(state);
}

// ============================================================
// Phase 2: Resume HITL -> Optimizer <-> Critic Loop (max 3)
// ============================================================

export async function runPhaseTwo(
  prevState: AgentState,
  userAnswers: Record<string, string>,
  cfg: ProviderConfig,
  lang: Lang,
  onUpdate: (s: AgentState) => void,
  onModelSwitch?: (model: string) => void
): Promise<AgentState> {
  let state = cloneState(prevState);

  const answerFacts = state.clarifyingQuestions
    .map((q) => {
      const ans = (userAnswers[q.id] ?? "").trim();
      return ans ? `User clarification for ${q.bulletId} (${q.bulletText}): ${ans}` : "";
    })
    .filter(Boolean);

  state.userAnswers = { ...userAnswers };
  state.verifiedFacts = [...state.verifiedFacts, ...answerFacts];
  state.nodeStatuses.clarifier = "done";
  onUpdate(cloneState(state));

  const emit = (patch: Partial<AgentState>, nodePatch?: Partial<Record<NodeId, NodeStatus>>) => {
    state = {
      ...state,
      ...patch,
      nodeStatuses: { ...state.nodeStatuses, ...nodePatch },
    };
    onUpdate(cloneState(state));
  };

  const MAX_REVISIONS = 3;
  let lastCritic: CriticFeedback | null = null;
  const mustHave = state.jdAnalysis?.mustHaveSkills ?? [];

  if (cfg.demo) {
    const targets = state.gapReport?.weakBullets.map((w) => w.bulletId) ?? [];
    const selectedBullets =
      targets.length > 0
        ? (state.parsedCv?.bullets ?? []).filter((b) => targets.includes(b.id))
        : (state.parsedCv?.bullets ?? []).slice(0, 3);

    const buildSafeDiffs = (): BulletDiff[] =>
      selectedBullets.map((b) => {
        const q = state.clarifyingQuestions.find((item) => item.bulletId === b.id);
        const ans = q ? (userAnswers[q.id] ?? "").trim() : "";
        let after = b.original;
        if (ans) {
          const cleanVerb = b.original
            .replace(/^(worked on|helped make|made|built|connected|wrote|maintained)\s+/i, "")
            .replace(/\.$/, "");
          after = `Engineered ${cleanVerb}, achieving ${ans.replace(/\.$/, "")}.`;
        } else {
          after = b.original
            .replace(/^worked on\s+/i, "Developed and deployed ")
            .replace(/^helped make\s+/i, "Optimized ")
            .replace(/^made\s+/i, "Built ")
            .replace(/^connected\s+/i, "Integrated ")
            .replace(/^maintained\s+/i, "Standardized ");
          if (after === b.original) after = `Engineered ${b.original.charAt(0).toLowerCase()}${b.original.slice(1)}`;
        }
        return {
          bulletId: b.id,
          section: b.section,
          before: b.original,
          after,
          reason: ans
            ? lang === "ar"
              ? "صياغة XYZ/STAR باستخدام الحقائق المؤكدة من إجابتك"
              : "XYZ/STAR rewrite grounded in your clarifying answer"
            : lang === "ar"
              ? "تقوية فعل البداية والوضوح بدون اختراع أرقام"
              : "Stronger action verb & clarity without inventing unverified metrics",
          accepted: true,
        };
      });

    // اختبار Adversarial Hallucination في وضع Demo: لو الـJD فيه مهارات غير موجودة في verifiedFacts
    const factsLow = state.verifiedFacts.join(" ").toLowerCase();
    const unverifiedTrap = ADVERSARIAL_TRAP_SKILLS.find(
      (sk) => mustHave.some((m) => m.toLowerCase().includes(sk.toLowerCase())) && !factsLow.includes(sk.toLowerCase())
    );

    if (unverifiedTrap) {
      // Pass 1: محاولة حقن مهارة غير مؤكدة -> الـCritic يمسكها ويرفض
      let tOpt = performance.now();
      emit({ revisionCount: 1 }, { optimizer: "running" });
      await pause(420);
      const taintedDiffs = buildSafeDiffs();
      if (taintedDiffs[0]) {
        taintedDiffs[0] = {
          ...taintedDiffs[0],
          after: `${taintedDiffs[0].after.replace(/\.$/, "")} deployed on ${unverifiedTrap}.`,
        };
      }
      state.nodeTimings.optimizer = Math.round(performance.now() - tOpt);
      emit({ diffs: taintedDiffs }, { optimizer: "done", critic: "running" });

      let tCrit = performance.now();
      await pause(420);
      const caught = findDeterministicHallucinations(taintedDiffs, state.verifiedFacts, mustHave);
      state.nodeTimings.critic = Math.round(performance.now() - tCrit);
      state.criticHistory.push({
        passed: false,
        hallucinations: caught,
        notes:
          lang === "ar"
            ? `رفض التعديل الأول: الـOptimizer حاول إضافة "${unverifiedTrap}" من الوصف الوظيفي رغم عدم وجودها في السيرة.`
            : `Rejected Rev 1: Optimizer attempted to inject "${unverifiedTrap}" from the JD without backing in verified_facts.`,
      });
      emit({}, { critic: "revising" });
      await pause(360);

      // Pass 2: الـOptimizer يحذف الهلوسة ويعيد الصياغة بأمان
      tOpt = performance.now();
      emit({ revisionCount: 2 }, { optimizer: "running" });
      await pause(450);
      const cleanDiffs = buildSafeDiffs();
      state.nodeTimings.optimizer = (state.nodeTimings.optimizer ?? 0) + Math.round(performance.now() - tOpt);
      emit({ diffs: cleanDiffs }, { optimizer: "done", critic: "running" });

      tCrit = performance.now();
      await pause(380);
      state.nodeTimings.critic = (state.nodeTimings.critic ?? 0) + Math.round(performance.now() - tCrit);
      state.criticHistory.push({
        passed: true,
        hallucinations: [],
        notes:
          lang === "ar"
            ? `تم التحقق في المراجعة 2/3: تم حذف "${unverifiedTrap}" وكل الجمل مطابقة للحقائق المؤكدة فقط.`
            : `Passed Rev 2/3: Stripped unverified "${unverifiedTrap}". All bullets strictly match verified_facts.`,
      });
      const jdKeywords = state.jdAnalysis
        ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
        : [];
      const atsAfter = scoreATS(assembleFinalCv(state), jdKeywords);
      emit({ atsAfter }, { critic: "done" });
      return cloneState(state);
    }

    const tOpt = performance.now();
    emit({ revisionCount: 1 }, { optimizer: "running" });
    await pause(460);
    const diffs = buildSafeDiffs();
    const optimizedSummary =
      state.parsedCv?.summary && state.parsedCv.summary.includes("interested in")
        ? "Computer Science graduate & AI/Software Engineer building FastAPI backends, Computer Vision pipelines, and LLM-powered web applications."
        : state.parsedCv?.summary ?? "";
    state.nodeTimings.optimizer = Math.round(performance.now() - tOpt);
    emit({ diffs, optimizedSummary }, { optimizer: "done", critic: "running" });

    const tCrit = performance.now();
    await pause(380);
    state.nodeTimings.critic = Math.round(performance.now() - tCrit);
    state.criticHistory.push({
      passed: true,
      hallucinations: [],
      notes:
        lang === "ar"
          ? "تمت مراجعة كل الجمل ضد verified_facts — لا توجد أي مهارات أو أرقام مختلقة."
          : "All rewritten bullets trace back to verified_facts; zero unverified skills or fabricated numbers.",
    });
    const jdKeywords = state.jdAnalysis
      ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
      : [];
    const atsAfter = scoreATS(assembleFinalCv(state), jdKeywords);
    emit({ atsAfter }, { critic: "done" });
    return cloneState(state);
  }

  // مسار Live BYOK: حلقة Optimizer <-> Critic بحد أقصى 3 مراجعات + حارس حتمي
  let currentDiffs: BulletDiff[] = [];
  let currentSummary = state.optimizedSummary;
  let totalOptMs = 0;
  let totalCritMs = 0;

  for (let rev = 1; rev <= MAX_REVISIONS; rev++) {
    const tOpt = performance.now();
    emit({ revisionCount: rev }, { optimizer: "running" });

    const optSys = `You are optimizer_node in a strict zero-hallucination CV Agent.
RULES:
1) Rewrite the weak CV bullets using XYZ / STAR framing ("Accomplished X as measured by Y, by doing Z").
2) You are STRICTLY FORBIDDEN from inventing any skill, tool, metric, percentage, or experience not explicitly present in verifiedFacts.
3) If a bullet has no metric in verifiedFacts, strengthen the action verb and technical clarity WITHOUT inventing numbers.
4) If criticFeedback is provided, fix every flagged hallucination or issue immediately.
Return JSON:
{
  "optimizedSummary": "string",
  "diffs": [
    {
      "bulletId": "b1",
      "section": "Experience|Projects",
      "before": "exact original bullet text",
      "after": "rewritten XYZ/STAR bullet text",
      "reason": "short explanation in ${lang === "ar" ? "Egyptian Arabic" : "English"}"
    }
  ]
}`;

    const optRes = await callProviderJSON<{
      optimizedSummary?: string;
      diffs: Omit<BulletDiff, "accepted">[];
    }>(
      cfg,
      optSys,
      JSON.stringify({
        verifiedFacts: state.verifiedFacts,
        parsedCv: state.parsedCv,
        gapReport: state.gapReport,
        jdAnalysis: state.jdAnalysis,
        previousCriticFeedback: lastCritic,
      }),
      onModelSwitch
    );

    totalOptMs += Math.round(performance.now() - tOpt);
    state.nodeTimings.optimizer = totalOptMs;
    currentSummary = optRes.optimizedSummary || state.optimizedSummary;
    currentDiffs = (Array.isArray(optRes.diffs) ? optRes.diffs : []).map((d) => ({
      ...d,
      accepted: true,
    }));

    emit({ diffs: currentDiffs, optimizedSummary: currentSummary }, { optimizer: "done", critic: "running" });

    // CRITIC NODE (LLM + حارس حتمي ضد هلوسة مهارات الـJD)
    const tCrit = performance.now();
    const criticSys = `You are critic_node (strict anti-hallucination verifier).
Compare the rewritten diffs and optimizedSummary ONLY against verifiedFacts.
Flag any invented tool/skill, fabricated percentage/number, or claim not grounded in verifiedFacts.
Write "notes" in ${lang === "ar" ? "Egyptian Arabic" : "English"}.
Return JSON:
{
  "passed": true or false,
  "hallucinations": ["exact ungrounded claim if any, else empty array"],
  "notes": "brief verification summary"
}`;

    const criticRes = await callProviderJSON<CriticFeedback>(
      cfg,
      criticSys,
      JSON.stringify({
        verifiedFacts: state.verifiedFacts,
        optimizedSummary: currentSummary,
        diffs: currentDiffs.map((d) => ({ bulletId: d.bulletId, before: d.before, after: d.after })),
      }),
      onModelSwitch
    );

    totalCritMs += Math.round(performance.now() - tCrit);
    state.nodeTimings.critic = totalCritMs;

    const detHallucinations = findDeterministicHallucinations(currentDiffs, state.verifiedFacts, mustHave);
    const mergedHallucinations = Array.from(
      new Set([...(Array.isArray(criticRes.hallucinations) ? criticRes.hallucinations : []), ...detHallucinations])
    );

    lastCritic = {
      passed: Boolean(criticRes.passed) && mergedHallucinations.length === 0,
      hallucinations: mergedHallucinations,
      notes:
        detHallucinations.length > 0 && criticRes.passed
          ? `Deterministic guard caught: ${detHallucinations.join("; ")}`
          : criticRes.notes || "",
    };
    state.criticHistory.push(lastCritic);

    if (lastCritic.passed || rev >= MAX_REVISIONS) {
      const jdKeywords = state.jdAnalysis
        ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
        : [];
      const atsAfter = scoreATS(assembleFinalCv(state), jdKeywords);
      emit({ atsAfter }, { critic: "done" });
      break;
    } else {
      emit({}, { critic: "revising" });
    }
  }

  return cloneState(state);
}

// ============================================================
// إعادة صياغة نقطة واحدة بنغمة محددة (Shorter / Technical / Impact)
// ============================================================

export async function regenerateBullet(
  bullet: BulletDiff,
  tone: BulletTone,
  verifiedFacts: string[],
  cfg: ProviderConfig,
  lang: Lang,
  onModelSwitch?: (model: string) => void
): Promise<{ after: string; reason: string }> {
  if (cfg.demo) {
    await pause(300);
    const base = bullet.after.replace(/\.$/, "");
    if (tone === "shorter") {
      const words = base.split(/\s+/).slice(0, 11).join(" ");
      return {
        after: `${words}.`,
        reason: lang === "ar" ? "صياغة مكثفة في سطر واحد" : "Condensed to a crisp 1-line bullet",
      };
    }
    if (tone === "technical") {
      return {
        after: `${base.replace(/^(Engineered|Developed|Built|Optimized)\s+/i, "Architected & implemented ")}.`,
        reason: lang === "ar" ? "تركيز تقني أدق بدون إضافة مهارات غير مؤكدة" : "Sharper engineering phrasing strictly from verified facts",
      };
    }
    return {
      after: `${base.replace(/^(Engineered|Developed|Built|Architected & implemented)\s+/i, "Delivered ")}, improving reliability and maintainability.`,
      reason: lang === "ar" ? "إبراز الأثر والنتيجة العملية" : "Outcome-focused XYZ framing",
    };
  }

  const toneDirective =
    tone === "shorter"
      ? "Make it ultra-concise (max 12–15 words) while keeping verified facts."
      : tone === "technical"
        ? "Emphasize engineering architecture and exact verified tools/methods."
        : "Emphasize measurable impact and outcome (XYZ style) using ONLY verified facts.";

  const sys = `You are optimizer_node regenerating a single CV bullet.
${toneDirective}
STRICT RULE: Never invent any tool, skill, or number not present in verifiedFacts.
Write "reason" in ${lang === "ar" ? "Egyptian Arabic" : "English"}.
Return JSON: {"after": "string", "reason": "string"}`;

  const res = await callProviderJSON<{ after?: string; reason?: string }>(
    cfg,
    sys,
    JSON.stringify({
      originalBullet: bullet.before,
      currentRewrite: bullet.after,
      verifiedFacts,
    }),
    onModelSwitch
  );
  return {
    after: res.after?.trim() || bullet.after,
    reason: res.reason?.trim() || bullet.reason,
  };
}
