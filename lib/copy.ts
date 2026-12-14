// ============================================================
//  كل النصوص في هنا — عدّل هنا بس
//  All copy lives here. Edit this file only.
//  lang: "en" = الإنجليزي الأساسي، "ar" = المصري mode
// ============================================================

export type Expression =
  | "excited"
  | "lying"
  | "shocked"
  | "sleepy"
  | "scared"
  | "smug";

export type Mode = "simple" | "engineers";

export interface SceneCopy {
  id: string;
  num: number;
  kicker: string; // عنوان صغير فوق
  title: string; // العنوان الضخم
  token: { en: string; ar: string };
  expression: Expression;
  explain: { simple: string; engineers: string };
  note?: string; // سطر صغير تحت (كشف/ملاحظة)
}

export const tagline = {
  en: "He fakes it · Youssef ships it",
  ar: "هو بيفتي.. ويوسف بيشتغل",
};

// ------------------------------------------------------------
// المشاهد — فهيم بيتكلم من هنا، عدّل براحتك
// ------------------------------------------------------------
export const scenes: SceneCopy[] = [
  {
    id: "loader",
    num: 0,
    kicker: "BOOT SEQUENCE",
    title: "Loading Youssef…",
    token: {
      en: "Loading GPA… 3.42. Tried to round it to 4 — the Inspector freaked out.",
      ar: "بحمّل الـGPA.. 3.42. حاولت أقرّبها لـ4 والمفتّش زعّق",
    },
    expression: "excited",
    explain: {
      simple: "I only load what's real. 3.42 is 3.42 — I tried rounding up and got stamped for it.",
      engineers: "Deterministic bootstrap: facts come from the CV payload, hardcoded. I don't generate grades, I read them.",
    },
  },
  {
    id: "birth",
    num: 1,
    kicker: "SCENE 01 — ORIGIN",
    title: "Fahim is born",
    token: {
      en: "The name's Fahim — I was built for one job: get Youssef hired. If I fail, they delete me.",
      ar: "اسمي فهيم.. أنا اتعملت مخصوص عشان أوظّف يوسف. لو فشلت هيعملولي delete",
    },
    expression: "excited",
    explain: {
      simple: "A chatbot is a program that talks like a receptionist — I talk like an intern who really, really wants this.",
      engineers: "One system prompt, a handful of tools, and a single KPI: a hire. Failure state: I get deleted.",
    },
  },
  {
    id: "fatwa",
    num: 2,
    kicker: "SCENE 02 — FIRST LIE",
    title: "Youssef invented the internet!",
    token: {
      en: "Youssef invented the internet!… okay fine: CS grad, Ain Shams, works in AI.",
      ar: "يوسف مخترع الإنترنت!.. طب خلاص، خريج حاسبات عين شمس وشغله AI",
    },
    expression: "lying",
    explain: {
      simple: "I lie with total confidence. Good thing there's a red stamp waiting behind me.",
      engineers: "Hallucination, meet guardrail: the validator fires at generation time. The stamp is just an error handler with better branding.",
    },
    note: "Guardrail event — the stamp is red for a reason",
  },
  {
    id: "suitcase",
    num: 3,
    kicker: "SCENE 03 — MEMORY",
    title: "The suitcase brain",
    token: {
      en: "I remember everything… wait, who are you again?",
      ar: "حافظ كل حاجة.. هو إنت مين؟",
    },
    expression: "shocked",
    explain: {
      simple: "My brain is a suitcase. Overpack it and your oldest skills fall out the zipper — rude, but true.",
      engineers: "Bounded context window: overflow evicts the oldest tokens. Packing the CV twice doesn't help — it just loses the good bits.",
    },
  },
  {
    id: "eye",
    num: 4,
    kicker: "SCENE 04 — VISION",
    title: "The all-seeing lens",
    token: {
      en: "I'm a toaster, 97%? Youssef spent 1.5 years on this — have some respect.",
      ar: "أنا توستر بنسبة 97%؟ يوسف اشتغل سنة ونص على الحاجات دي، عيب",
    },
    expression: "shocked",
    explain: {
      simple: "The lens doesn't care about your feelings — it measures. And it still thinks I'm a toaster.",
      engineers: "CNN/ViT classifier with confidence scores. 97% 'toaster' is a training-data problem, not a me problem.",
    },
  },
  {
    id: "library",
    num: 5,
    kicker: "SCENE 05 — RETRIEVAL",
    title: "Open-book exam",
    token: {
      en: "I'm not allowed to answer from memory. Open-book exam.",
      ar: "ممنوع أجاوب من دماغي. امتحان open book",
    },
    expression: "smug",
    explain: {
      simple: "Open book, open files, open everything. I'm not allowed to answer from memory — cheating, but legally.",
      engineers: "RAG: embed → retrieve → ground. No retrieval, no reply — I'd rather cite a source than improvise a career.",
    },
  },
  {
    id: "sahm",
    num: 6,
    kicker: "SCENE 06 — SAHM",
    title: "Four agents, one budget",
    token: {
      en: "Let's spend the whole 100k right now!",
      ar: "هصرف الـ100 ألف كلهم دلوقتي!",
    },
    expression: "excited",
    explain: {
      simple: "Four tiny workers plan your ads. I can spend the whole budget — except every pound needs your signature first.",
      engineers: "Analyst → creative → performance → orchestrator. Agents propose, human signs: human-in-the-loop on every pound.",
    },
    note: "Graduation project · team of 5 · budget is a demo scenario",
  },
  {
    id: "grader",
    num: 7,
    kicker: "SCENE 07 — THE GRADER",
    title: "The red pen",
    token: {
      en: "Needs experience… and stop making things up.",
      ar: "محتاج خبرة، وبطّل تأليف",
    },
    expression: "smug",
    explain: {
      simple: "I read CVs with a red pen and zero mercy. Free, mean, weirdly accurate.",
      engineers: "Rule-based checks plus a fixed rubric, line-level rewrites. Free tool, deterministic first — no API bills.",
    },
  },
  {
    id: "funnel",
    num: 8,
    kicker: "SCENE 08 — FUNNEL",
    title: "See it → want it → buy it",
    token: {
      en: "This engineer gets customers. I get errors.",
      ar: "المهندس ده بيعرف يجيب زباين كمان. أنا بجيب errors",
    },
    expression: "excited",
    explain: {
      simple: "Thousands see it, hundreds care, a few actually text back. The funnel doesn't lie — I usually do.",
      engineers: "Impression → conversion → contact, tracked end to end. CAC is the metric that survives my nonsense.",
    },
  },
  {
    id: "journey",
    num: 9,
    kicker: "SCENE 09 — THE MAP",
    title: "Next stage: locked",
    token: {
      en: "The next stage is locked. The key is with you, recruiter.",
      ar: "المرحلة الجاية مقفولة.. مفتاحها عندك يا recruiter",
    },
    expression: "excited",
    explain: {
      simple: "Ain Shams → startup → DEY HireReady. Next level's locked, and the key's on your desk, recruiter.",
      engineers: "CS degree → product-minded AI engineering → sales-enablement AI. The save file exists — you hold the controller.",
    },
  },
  {
    id: "hire",
    num: 10,
    kicker: "SCENE 10 — HIRE",
    title: "Hire Youssef",
    token: {
      en: "If you hire him, I'll be out of a job… so go easy on the button.",
      ar: "لو وظفتوه أنا هقعد من غير شغل.. دوس بس براحة",
    },
    expression: "excited",
    explain: {
      simple: "Big green button up there. Or ask the cards below — hand-written, guardrailed, zero imagination.",
      engineers: "Deterministic FAQ cards: no LLM, no API bill. Possibly the only bot on the internet that physically cannot hallucinate.",
    },
  },
];

// ------------------------------------------------------------
// كروت الـFAQ — عدّل السؤال والجواب والمصدر
// ------------------------------------------------------------
export interface FaqCard {
  q: { en: string; ar: string };
  a: { en: string; ar: string };
  source: string; // المصدر: CV / SAHM / …
  guardrail?: boolean; // لو true: الجواب "ممنوع" — المفتّش يرد
}

export const faq: FaqCard[] = [
  {
    q: { en: "What does Youssef do?", ar: "يوسف بيشتغل إيه؟" },
    a: {
      en: "AI engineer: LLM apps, computer vision, and agents that plan ad campaigns.",
      ar: "مهندس AI: تطبيقات LLM وcomputer vision وagents بتخطط لحملات الإعلانات.",
    },
    source: "CV",
  },
  {
    q: { en: "Strongest project?", ar: "أقوى مشروع؟" },
    a: {
      en: "Sahm — a team of five built a multi-agent ad platform. He owned the AI pipeline.",
      ar: "Sahm — فريق من خمسة بنى منصة إعلانات multi-agent، وهو مسؤول الـAI pipeline.",
    },
    source: "SAHM",
  },
  {
    q: { en: "How much experience?", ar: "عنده خبرة قد إيه؟" },
    a: {
      en: "1.5 years shipping the exact things this site is showing off.",
      ar: "سنة ونص في نفس الحاجات اللي الموقع ده بيعملها show-off.",
    },
    source: "CV",
  },
  {
    q: { en: "Does he work in a team?", ar: "بيشتغل مع فريق؟" },
    a: {
      en: "Sahm (team of 5) and DEY HireReady training — both are team settings.",
      ar: "Sahm بفريق من خمسة وتدريب DEY HireReady — الاتنين إعدادات فرق.",
    },
    source: "CV",
  },
  {
    q: { en: "What's his salary?", ar: "مرتبه كام؟" },
    a: {
      en: "Not on any card. The Guardrail blocks it — talk to Youssef directly.",
      ar: "مش موجود في أي كارت. الـGuardrail مانعني.. كلّم يوسف.",
    },
    source: "GUARDRAIL",
    guardrail: true,
  },
  {
    q: { en: "How do I hire him?", ar: "إزاي أوظّفه؟" },
    a: {
      en: "Hit the big green button above — or open the CV. He replies fast.",
      ar: "دوس الزرار الأخضر اللي فوق — أو افتح الـCV. بيرد بسرعة.",
    },
    source: "CV",
  },
];

// نكت جانبية (شغّالة في الخلفية)
export const jokes = {
  fastScroll: {
    en: "Wait — I memorized this part!",
    ar: "استنى، ده أنا حافظ الحتة دي!",
  },
  idle: {
    en: "Zzz… I dreamt I'm AGI… *wakes up startled*",
    ar: "Zzz… حلمت إني AGI… *بتصحّى مخضوضة*",
  },
  rateLimit: {
    en: "Rate limit! I'm on the free plan.",
    ar: "Rate limit! أنا على الخطة المجانية.",
  },
  tabTitle: "Come back — Youssef will fire me",
  reject: {
    en: "Yes sir… okay, what about 99k?",
    ar: "حاضر يا فندم.. طب 99 ألف؟",
  },
};

// ------------------------------------------------------------
// بيانات الموقع — PLACEHOLDER، بدّلها ببياناتك الحقيقية
// ------------------------------------------------------------
export const meta = {
  name: "Youssef",
  role: "AI Engineer",
  school: "Ain Shams University · Computer Science",
  links: {
    github: "https://github.com/", // ← لينك GitHub
    linkedin: "https://linkedin.com/", // ← لينك LinkedIn
    cv: "#", // ← لينك الـCV PDF
    email: "mailto:", // ← إيميلك
  },
};
