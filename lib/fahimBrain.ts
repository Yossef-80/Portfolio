import type { Expression, Lang } from "./copy";

export interface ChatAction {
  label: { en: string; ar: string };
  target?: string;
  href?: string;
  copyEmail?: boolean;
}

export interface ChatReply {
  text: string;
  mood: Expression;
  action?: ChatAction;
}

interface KnowledgeItem {
  id: string;
  keywords: string[];
  mood: Expression;
  reply: { en: string; ar: string };
  action?: ChatAction;
}

const KB: KnowledgeItem[] = [
  {
    id: "stack",
    keywords: [
      "stack", "skills", "tech", "tools", "python", "fastapi", "react", "next", "nextjs", "langgraph", "yolo", "yolov8", "rag", "ml", "scikit", "sql",
      "مهارات", "ستاك", "تقنيات", "بايثون", "ادوات", "أدوات", "لغات", "فريمورك", "بيشتغل", "ايه", "إيه"
    ],
    mood: "smug",
    reply: {
      en: "His core kit: Python, YOLOv8, OpenAI Real-time API, LangGraph, FastAPI, React/Next.js, Scikit-learn, RAG & SQL. Basically: vision + LLMs + shipping real APIs.",
      ar: "عدّته الأساسية: Python وYOLOv8 وOpenAI Real-time API وLangGraph وFastAPI وReact/Next.js وScikit-learn وRAG وSQL. يعني AI ويب وإنت مطمّن.",
    },
    action: { label: { en: "Jump to Quick CV ↓", ar: "روح للـCV السريع ↓" }, target: "cv" },
  },
  {
    id: "experience",
    keywords: [
      "experience", "work", "job", "bitline", "startup", "years", "latency", "accuracy", "avatar", "voice", "vision", "cv_ai",
      "خبرة", "خبره", "شغل", "ستارتب", "سنة", "سنتين", "شركة", "انترفيو", "صوت", "فيديو"
    ],
    mood: "excited",
    reply: {
      en: "~1.5 years part-time as AI Developer at Bitline AI (Nov 2024 – Feb 2026): built a live YOLOv8 Student Attentiveness system, a low-latency voice-to-voice Avatar (React + OpenAI Real-time + FastAPI), and cut latency by 35% at >90% accuracy.",
      ar: "حوالي سنة ونص Part-time AI Developer في Bitline AI (نوفمبر 2024 – فبراير 2026): بنى نظام YOLOv8 لمتابعة انتباه الطلاب لايف، وVoice Avatar بـReact وOpenAI Real-time وFastAPI، وقلّل الـlatency 35% بدقة فوق 90%.",
    },
    action: { label: { en: "Watch Vision Film →", ar: "شوف فيلم الرؤية →" }, target: "vision" },
  },
  {
    id: "sahm",
    keywords: [
      "sahm", "marketing", "agent", "agents", "multi", "langgraph", "meta", "ads", "graduation", "capstone",
      "سهم", "تخرج", "وكلاء", "اعلانات", "إعلانات", "ميتا", "فريق", "تيم"
    ],
    mood: "excited",
    reply: {
      en: "Sahm (AI Marketing OS) is his NTI graduation project with a team of 5: a LangGraph Brain routing 5 specialized agents, Meta Ads API natural-language analytics, OpenAI image workflows, and human-in-the-loop approval before anything hits Meta.",
      ar: "سهم (AI Marketing OS) هو مشروع تخرجه في NTI مع فريق من 5: الـBrain بـLangGraph بيوزّع على 5 وكلاء، مع ربط Meta Ads API باللغة الطبيعية وتوليد صور وموافقة بشرية قبل أي تعديل.",
    },
    action: { label: { en: "Open Sahm Live ↗", ar: "افتح سهم لايف ↗" }, href: "https://sahm-ai.vercel.app" },
  },
  {
    id: "xmega",
    keywords: [
      "xmega", "xmegacorner", "corner", "car", "cars", "automotive", "website", "web", "client", "business", "freelance", "production",
      "اكس", "ميجا", "كورنر", "سيارات", "عربيات", "صيانة", "موقع", "مواقع", "عميل", "بيزنس"
    ],
    mood: "smug",
    reply: {
      en: "Yes! He built xmegacorner.com from scratch for XMEGA Corner's multi-brand automotive service centers in Egypt — complete with booking flows, maintenance schedules, and a spare-parts catalog, plus real-client media buying experience.",
      ar: "أيوه! طوّر موقع xmegacorner.com من الصفر لمراكز صيانة اكس ميجا كورنر في مصر — يشمل حجز المواعيد، جداول الصيانة، وكتالوج قطع الغيار، ده غير شغله في الـmedia buying لعملاء حقيقيين.",
    },
    action: { label: { en: "Visit xmegacorner.com ↗", ar: "زيارة xmegacorner.com ↗" }, href: "https://xmegacorner.com" },
  },
  {
    id: "education",
    keywords: [
      "education", "university", "college", "ain", "shams", "gpa", "degree", "nti", "training", "certificate", "learn", "study",
      "تعليم", "جامعة", "جامعه", "عين", "شمس", "تقدير", "مجموع", "منحة", "تدريب", "اتعلم", "شهادة"
    ],
    mood: "smug",
    reply: {
      en: "B.Sc. in Computer Science (Minor: Information Science) from Ain Shams University with a 3.421 GPA (2020–2024), plus the intensive 420-hour NTI Computer Vision & LLM Engineering program.",
      ar: "بكالوريوس علوم حاسب (تخصص فرعي نظم معلومات) من جامعة عين شمس بـGPA 3.421، وكمان برنامج NTI المكثف 420 ساعة في Computer Vision & LLM Engineering.",
    },
    action: { label: { en: "Jump to Level Map →", ar: "روح لخريطة المراحل →" }, target: "journey" },
  },
  {
    id: "projects",
    keywords: [
      "project", "projects", "portfolio", "github", "live", "demo", "stroke", "real", "estate", "streamlit", "cvtool", "charity",
      "مشاريع", "مشروع", "جيتهب", "لايف", "ديمو", "عقارات", "سكتة", "خيري"
    ],
    mood: "excited",
    reply: {
      en: "Highlights: RedPen 6-node BYOK CV Agent (live right here at /cv-reviewer), Sahm AI Marketing OS (live), xmegacorner.com (production), a Real Estate Dual-Model Predictor, and a Stroke Risk Predictor (SMOTE)!",
      ar: "أبرز المشاريع: وكيل RedPen لمراجعة الـCV بـ6 مراحل (شغّال هنا على /cv-reviewer)، منصة سهم (لايف)، موقع xmegacorner.com (شغّال)، نظام توقع أسعار العقارات، ونموذج مخاطر السكتة بـSMOTE!",
    },
    action: { label: { en: "See All Projects ↓", ar: "شوف كل المشاريع ↓" }, target: "cv" },
  },
  {
    id: "contact",
    keywords: [
      "contact", "hire", "email", "mail", "linkedin", "reach", "available", "interview", "talk", "call",
      "تواصل", "اتواصل", "إيميل", "ايميل", "لينكد", "لينكدان", "توظيف", "نوظفه", "متاح", "رقم"
    ],
    mood: "scared",
    reply: {
      en: "Wait, you actually want to hire him?! You can email yousef.mohammed.mdboly@gmail.com or message him on LinkedIn. (And please don't delete me.)",
      ar: "استنى، إنت عايز توظفه بجد؟! تقدر تبعتله على yousef.mohammed.mdboly@gmail.com أو تكلمه على LinkedIn. (بس بالله عليك ماتمسحنيش!)",
    },
    action: { label: { en: "Copy Email", ar: "نسخ الإيميل" }, copyEmail: true },
  },
  {
    id: "nda",
    keywords: [
      "architecture", "internal", "secret", "nda", "code", "source", "company", "proprietary",
      "معمارية", "سر", "اسرار", "سورس", "كود الشركة"
    ],
    mood: "lying",
    reply: {
      en: "Nice try! Company production architectures stay under NDA — I'm a chaotic director, not an NDA breaker. Happy to discuss metrics (-35% latency, >90% accuracy) and public projects though!",
      ar: "محاولة ذكية! تفاصيل معمارية شغل الشركات تحت الـNDA — أنا مخرج فهلوي بس مش هخرق عقود! أقدر أحكيلك عن الأرقام (-35% latency، دقة >90%) والمشاريع المفتوحة.",
    },
  },
  {
    id: "salary",
    keywords: ["salary", "pay", "compensation", "rate", "money", "egp", "usd", "مرتب", "راتب", "فلوس", "كام"],
    mood: "lying",
    reply: {
      en: "Salary isn't in my script — I only handle the dramatic lighting. Ask Youssef directly!",
      ar: "المرتب مش مكتوبلي في السكريبت — أنا ماسك الإضاءة والدراما بس. اسأل يوسف مباشرة!",
    },
    action: { label: { en: "Copy Youssef's Email", ar: "نسخ إيميل يوسف" }, copyEmail: true },
  },
];

const STOP = new Set(["the", "is", "are", "what", "how", "does", "do", "you", "his", "he", "him", "in", "on", "of", "for", "to", "a", "an", "and", "or", "من", "في", "على", "عن", "هل", "ما", "هو", "ده"]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

export const QUICK_PROMPTS: Record<Lang, string[]> = {
  en: ["What's his AI stack?", "Live production projects?", "Bitline AI experience?", "How to contact him?"],
  ar: ["إيه الـtech stack بتاعه؟", "إيه المشاريع الشغّالة لايف؟", "خبرته في Bitline AI؟", "أتواصل معاه إزاي؟"],
};

export function answerQuestion(query: string, lang: Lang): ChatReply {
  const tokens = tokenize(query);
  const qLower = query.toLowerCase();
  let best: KnowledgeItem | null = null;
  let bestScore = 0;

  for (const item of KB) {
    let score = 0;
    for (const kw of item.keywords) {
      if (qLower.includes(kw)) score += 2.2;
      for (const tok of tokens) {
        if (tok === kw) score += 3;
        else if (tok.length > 3 && (kw.includes(tok) || tok.includes(kw))) score += 1.4;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (!best || bestScore < 1.5) {
    return {
      text:
        lang === "en"
          ? "Hmm, that line wasn't in my director's script! Try asking about his AI stack, Bitline AI experience, Sahm, xmegacorner.com, or contact info."
          : "همم، الجملة دي مش في السكريبت بتاعي! جرب تسألني عن الـAI stack، خبرته في Bitline AI، مشروع سهم، موقع xmegacorner.com، أو بيانات التواصل.",
      mood: "shocked",
      action: { label: { en: "Jump to Quick CV ↓", ar: "روح للـCV السريع ↓" }, target: "cv" },
    };
  }

  return {
    text: best.reply[lang],
    mood: best.mood,
    action: best.action,
  };
}
