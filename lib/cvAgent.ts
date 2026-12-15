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
  emit({}, { parser: "running" });
  if (cfg.demo) {
    await pause(450);
    const lines = rawCvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rawBullets = extractBullets(rawCvText).slice(0, 8);
    const parsedCv: ParsedCV = {
      name: lines[0] || "Candidate",
      title: lines[1] || "Engineer",
      summary:
        lines.find((l) => l.length > 50 && !/^[-•*]/.test(l)) ||
        "Computer Science graduate building AI and software systems.",
      skills: ["Python", "FastAPI", "React", "SQL", "Git"],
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
    emit({ parsedCv, verifiedFacts, optimizedSummary: parsedCv.summary }, { parser: "done" });
  }

  // 2) JD ANALYZER NODE (Conditional)
  if (rawJdText.trim()) {
    emit({}, { jd_analyzer: "running" });
    if (cfg.demo) {
      await pause(380);
      const jdAnalysis: JDAnalysis = {
        roleLevel: "Mid-Junior",
        mustHaveSkills: ["Python", "FastAPI", "Computer Vision", "YOLO", "LangGraph", "RAG", "React", "SQL"],
        niceToHaveSkills: ["OpenAI Real-time API", "Meta Ads API", "MLOps"],
        coreResponsibilities: [
          "Build and deploy LLM & Computer Vision backend APIs",
          "Optimize inference latency and reliability",
        ],
      };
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
      emit({ jdAnalysis }, { jd_analyzer: "done" });
    }
  } else {
    emit({}, { jd_analyzer: "skipped" });
  }

  // 3) EVALUATOR NODE (Deterministic ATS + LLM Gap Analysis + Clarifying Questions)
  emit({}, { evaluator: "running" });
  const jdKeywords = state.jdAnalysis
    ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
    : [];
  const atsBefore = scoreATS(rawCvText, jdKeywords);

  if (cfg.demo) {
    await pause(480);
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
            ? `في النقطة دي ("${b.original}") — إيه الأداة/الموديل بالتحديد، وهل في نسبة تحسن أو دقة حقيقية تحب نضيفها؟`
            : `في النقطة دي ("${b.original}") — إيه النتيجة القابلة للقياس أو حجم الاستخدام اللي حققته؟`
          : idx === 0
            ? `For "${b.original}" — what exact model/tool did you use, and what measurable accuracy or latency result did you achieve?`
            : `For "${b.original}" — what concrete outcome, scale, or user impact can we cite truthfully?`,
    }));
    const gapReport: GapReport = {
      weakBullets: targets.map((b) => ({
        bulletId: b.id,
        reason: lang === "ar" ? "تفتقر لأرقام قياس أو فعل بداية قوي" : "Missing measurable impact or strong XYZ framing",
      })),
      missingKeywords: atsBefore.missingKeywords,
      summaryFeedback:
        lang === "ar"
          ? "الملخص عام شوية؛ الأفضل يبرز التخصص والخبرة العملية بالأرقام."
          : "Summary is generic; anchor it around core specialization and verified impact.",
    };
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

  if (cfg.demo) {
    // مسار Demo واقعي بيلتزم 100% بحقائق السيرة وإجابات المستخدم
    emit({}, { optimizer: "running" });
    await pause(520);

    const targets = state.gapReport?.weakBullets.map((w) => w.bulletId) ?? [];
    const selectedBullets =
      targets.length > 0
        ? (state.parsedCv?.bullets ?? []).filter((b) => targets.includes(b.id))
        : (state.parsedCv?.bullets ?? []).slice(0, 3);

    const diffs: BulletDiff[] = selectedBullets.map((b) => {
      const q = state.clarifyingQuestions.find((item) => item.bulletId === b.id);
      const ans = q ? (userAnswers[q.id] ?? "").trim() : "";
      let after = b.original;
      if (ans) {
        const cleanVerb = b.original
          .replace(/^(worked on|helped make|made|built|connected)\s+/i, "")
          .replace(/\.$/, "");
        after = `Engineered ${cleanVerb}, achieving ${ans.replace(/\.$/, "")}.`;
      } else {
        after = b.original
          .replace(/^worked on\s+/i, "Developed and deployed ")
          .replace(/^helped make\s+/i, "Optimized ")
          .replace(/^made\s+/i, "Built ")
          .replace(/^connected\s+/i, "Integrated ");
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

    const optimizedSummary =
      state.parsedCv?.summary && state.parsedCv.summary.includes("interested in")
        ? "Computer Science graduate & AI/Software Engineer building FastAPI backends, Computer Vision pipelines, and LLM-powered web applications."
        : state.parsedCv?.summary ?? "";

    emit({ diffs, optimizedSummary, revisionCount: 1 }, { optimizer: "done", critic: "running" });
    await pause(450);

    const critic: CriticFeedback = {
      passed: true,
      hallucinations: [],
      notes:
        lang === "ar"
          ? "تمت مراجعة كل الجمل ضد verified_facts — لا توجد أي مهارات أو أرقام مختلقة."
          : "All rewritten bullets trace back to verified_facts; zero unverified skills or fabricated numbers.",
    };
    state.criticHistory.push(critic);
    const jdKeywords = state.jdAnalysis
      ? [...state.jdAnalysis.mustHaveSkills, ...state.jdAnalysis.niceToHaveSkills]
      : [];
    const atsAfter = scoreATS(assembleFinalCv(state), jdKeywords);
    emit({ atsAfter }, { critic: "done" });
    return cloneState(state);
  }

  // مسار Live BYOK: حلقة Optimizer <-> Critic بحد أقصى 3 مراجعات
  let currentDiffs: BulletDiff[] = [];
  let currentSummary = state.optimizedSummary;

  for (let rev = 1; rev <= MAX_REVISIONS; rev++) {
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

    currentSummary = optRes.optimizedSummary || state.optimizedSummary;
    currentDiffs = (Array.isArray(optRes.diffs) ? optRes.diffs : []).map((d) => ({
      ...d,
      accepted: true,
    }));

    emit({ diffs: currentDiffs, optimizedSummary: currentSummary }, { optimizer: "done", critic: "running" });

    // CRITIC NODE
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

    lastCritic = {
      passed: Boolean(criticRes.passed),
      hallucinations: Array.isArray(criticRes.hallucinations) ? criticRes.hallucinations : [],
      notes: criticRes.notes || "",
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
