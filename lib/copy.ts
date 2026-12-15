// ============================================================
//  كل النصوص هنا — عدّل هنا بس
//  All copy lives here. Every claim about Youssef must be true:
//  if you can't defend it in an interview, delete it.
// ============================================================

export type Expression = "excited" | "lying" | "shocked" | "sleepy" | "scared" | "smug";
export type Mode = "simple" | "engineers";
export type Lang = "en" | "ar";
export type FilmId = "intro" | "board" | "vision" | "sahm" | "cvtool" | "business" | "journey" | "hire";

type T = { en: string; ar: string };

export interface Film {
  id: FilmId;
  question: T;
  genre: string;
  title: T;
  line: T; // كلام فهيم
  expression: Expression;
  simple: T; // يعني إيه؟
  engineers: T;
  fact: T; // الحقيقة
  colors: [string, string];
  stack: string[];
  link?: { label: T; href: string };
}

export const tagline: T = {
  en: "AI / LLM Engineer · Interview Mode",
  ar: "مهندس AI / LLM · وضع المقابلة",
};

export const intro = {
  kicker: "YOUSSEF MADBOLY · AI & LLM ENGINEER",
  title: { en: "Youssef is shipping AI. I'm taking his interview.", ar: "يوسف مشغول بيبني أنظمة AI. أنا داخل الانترفيو بداله." },
  line: {
    en: "I'm Fahim — his script-bound stand-in. Pick a topic and I'll show the real systems he shipped.",
    ar: "أنا فهيم — بديله الملتزم بالحقائق. اختار أي سؤال وهوريك الأنظمة الحقيقية اللي بناها.",
  },
};

export const board = {
  title: { en: "What would you like to inspect?", ar: "تحب نبدأ بإيه؟" },
  sub: {
    en: "Jump to any engineering track below, or scroll through the reel.",
    ar: "اختار أي مجال تحت عشان تشوف الشغل العملي، أو كمّل scroll.",
  },
};

export const films: Film[] = [
  {
    id: "vision",
    question: { en: "Do you know computer vision?", ar: "بتعرف computer vision؟" },
    genre: "VISION & VOICE",
    title: { en: "Real-Time Vision & Voice", ar: "الرؤية الحاسوبية والصوت اللحظي" },
    line: { en: "It says I'm a toaster, 97%? Rude.", ar: "أنا توستر بنسبة 97%؟ عيب كده" },
    expression: "shocked",
    simple: {
      en: "Real-time video AI that measures student engagement, plus a low-latency voice avatar you can talk to naturally.",
      ar: "ذكاء اصطناعي بيحلل انتباه الطلاب في الفيديو المباشر، مع Avatar صوتي يرد عليك لحظياً بدون تأخير.",
    },
    engineers: {
      en: "Bitline AI: YOLOv8 Student Attentiveness on live feeds + Voice Avatar (React, OpenAI Real-time API, FastAPI). Parallelized inference: -35% latency at >90% accuracy.",
      ar: "في Bitline AI: نظام YOLOv8 لمتابعة انتباه الطلاب لايف + Voice Avatar (React وOpenAI Real-time API وFastAPI). تحسين الاستدلال المتوازي: -35% latency بدقة >90%.",
    },
    fact: {
      en: "Part-time AI Developer · Bitline AI (Nov 2024 – Feb 2026).",
      ar: "Part-time AI Developer · Bitline AI (نوفمبر 2024 – فبراير 2026).",
    },
    colors: ["#35e1ff", "#8a7dff"],
    stack: ["YOLOv8", "OpenAI Real-time API", "FastAPI", "React", "Computer Vision"],
  },
  {
    id: "sahm",
    question: { en: "Have you worked in a team?", ar: "اشتغلت في فريق؟" },
    genre: "MULTI-AGENT",
    title: { en: "Multi-Agent Orchestration", ar: "تنسيق أنظمة الـAgents" },
    line: { en: "Five specialist agents, one Brain — and zero ad spend moves without your sign-off.", ar: "خمس وكلاء متخصصين وعقل واحد — ومفيش مليم بيتصرف على Meta من غير موافقتك." },
    expression: "excited",
    simple: {
      en: "Five AI agents research, write, design, and analyze ad campaigns — with a mandatory two-step human approval gate.",
      ar: "5 وكلاء ذكاء اصطناعي بيخططوا ويحللوا الحملات، ومفيش أي تغيير يتنفذ على Meta إلا بعد موافقتك على خطوتين.",
    },
    engineers: {
      en: "AI Marketing OS (Next.js, FastAPI, LangGraph, OpenAI & Meta Ads API). Brain routes across 5 agents with per-agent tool allowlists, natural-language analytics, and image workflows.",
      ar: "AI Marketing OS بـ Next.js وFastAPI وLangGraph وOpenAI وMeta Ads API: توزيع مهام على 5 وكلاء بصلاحيات محددة وتحليل حملات باللغة الطبيعية وتوليد صور.",
    },
    fact: {
      en: "NTI Graduation Project (team of five) · Live demo on Vercel.",
      ar: "مشروع تخرج NTI (فريق من 5) · منشور لايف على Vercel.",
    },
    colors: ["#ffb000", "#ff4d4d"],
    stack: ["Next.js", "FastAPI", "LangGraph", "OpenAI API", "Meta Ads API"],
    link: { label: { en: "Open Sahm ↗", ar: "افتح سهم ↗" }, href: "https://sahm-ai.vercel.app" },
  },
  {
    id: "cvtool",
    question: { en: "Do you build things for people?", ar: "بتبني أدوات تفيد الناس؟" },
    genre: "LIVE AI AGENT",
    title: { en: "RedPen · CV Agent", ar: "RedPen · وكيل مراجعة الـCV" },
    line: { en: "No fluff, no invented skills — it literally runs a Critic loop to catch me lying.", ar: "مفيش تأليف ولا مهارات مضروبة — في Critic Loop مخصوص بيمسكني لو ألّفت رقم." },
    expression: "scared",
    simple: {
      en: "A free browser AI agent that scores your CV against ATS rules, asks clarifying questions, and exports a clean PDF.",
      ar: "وكيل مجاني في المتصفح بيقيّم الـCV ضد معايير ATS، يسألك أسئلة توضيح، ويطلّعلك نسخة PDF جاهزة للتقديم.",
    },
    engineers: {
      en: "6-node stateful BYOK pipeline (Parser → JD Analyzer → Deterministic ATS → HITL Clarifier → XYZ Optimizer ⇄ Anti-Hallucination Critic) supporting Groq, Gemini, OpenRouter & OpenAI.",
      ar: "مسار وكيل من 6 مراحل في المتصفح (تحليل → JD → ATS حتمي → أسئلة HITL → صياغة XYZ ⇄ مدقق منع الهلوسة) يدعم Groq وGemini وOpenRouter وOpenAI.",
    },
    fact: {
      en: "Started as a free charity tool · Try it live right here with your own key.",
      ar: "بدأ كمشروع خيري مجاني · تقدر تجربه لايف هنا بمفتاحك أو في وضع Demo.",
    },
    colors: ["#7cffb2", "#ff6b6b"],
    stack: ["6-Node Agent", "Deterministic ATS", "HITL & Critic", "Groq / Gemini BYOK"],
    link: { label: { en: "Try Live Agent →", ar: "جرّب الأداة لايف ←" }, href: "/cv-reviewer" },
  },
  {
    id: "business",
    question: { en: "Do you understand business?", ar: "تفهم في البيزنس؟" },
    genre: "PRODUCT & GROWTH",
    title: { en: "Business & Production Web", ar: "البيزنس ومواقع الـProduction" },
    line: { en: "An AI engineer who actually understands ROAS and shipped a live client site? Rare.", ar: "مهندس AI بيفهم في الـROAS وكمان بنى موقع عميل من الصفر؟ عملة نادرة." },
    expression: "excited",
    simple: {
      en: "Knows how ad funnels turn clicks into WhatsApp leads — and built xmegacorner.com from scratch for a real multi-brand business.",
      ar: "فاهم إزاي الإعلانات تتحول لعملاء على WhatsApp، وكمان بنى موقع xmegacorner.com من الصفر لشبكة مراكز صيانة سيارات حقيقية.",
    },
    engineers: {
      en: "Built xmegacorner.com from scratch (booking flows, maintenance schedules, spare-parts catalog) alongside real-client Meta Ads → WhatsApp/Messenger funnels.",
      ar: "تطوير xmegacorner.com من الصفر (حجز مواعيد، جداول صيانة، كتالوج قطع غيار) مع خبرة عملية في فانلز Meta Ads إلى WhatsApp/Messenger.",
    },
    fact: {
      en: "Production web delivery (xmegacorner.com) + real-client media buying.",
      ar: "موقع Production حقيقي (xmegacorner.com) + إدارة إعلانات لعملاء حقيقيين.",
    },
    colors: ["#ff4fd8", "#ffe347"],
    stack: ["Production Web", "Meta Ads", "WhatsApp Funnel", "Product Sense"],
    link: { label: { en: "xmegacorner.com ↗", ar: "xmegacorner.com ↗" }, href: "https://xmegacorner.com" },
  },
  {
    id: "journey",
    question: { en: "Where did you learn all this?", ar: "اتعلمت فين؟" },
    genre: "BACKGROUND",
    title: { en: "Background & Track Record", ar: "المسار الأكاديمي والعملي" },
    line: { en: "CS foundation, startup shipping, and 420 hours of intensive AI engineering. Next level: your team.", ar: "أساس علوم حاسب، شغل ستارتب حقيقي، و420 ساعة تدريب AI مكثف. المرحلة الجاية: فريقك." },
    expression: "smug",
    simple: {
      en: "Computer Science degree at Ain Shams, ~1.5 years shipping AI at a startup, plus an intensive 420-hour AI program.",
      ar: "بكالوريوس علوم حاسب عين شمس، حوالي سنة ونص شغل في startup، وتدريب مكثف 420 ساعة في هندسة الـAI.",
    },
    engineers: {
      en: "B.Sc. Computer Science (Ain Shams, GPA 3.421) → Bitline AI (~1.5 yrs CV & Voice AI) → NTI 420h Computer Vision & LLM Engineering (DEY HireReady).",
      ar: "بكالوريوس حاسبات عين شمس (GPA 3.421) ← Bitline AI (~1.5 سنة CV وVoice AI) ← برنامج NTI 420 ساعة في الرؤية الحاسوبية والـLLM Engineering.",
    },
    fact: { en: "Ain Shams CS (GPA 3.421) · Bitline AI · NTI 420h.", ar: "حاسبات عين شمس (GPA 3.421) · Bitline AI · NTI 420 ساعة" },
    colors: ["#a6ff4d", "#4dc3ff"],
    stack: ["Python", "SQL", "Scikit-learn", "LLMs & RAG", "AI Agents"],
  },
];

export const agents = [
  { name: "Nour", does: { en: "Deep research, competitor ads, reviews", ar: "deep research وإعلانات المنافسين والمراجعات" } },
  { name: "Omar", does: { en: "Content strategy and calendar", ar: "content strategy وتقويم المحتوى" } },
  { name: "Layla", does: { en: "Image generation, copy, scripts", ar: "توليد صور ونصوص وسكريبت" } },
  { name: "Karim", does: { en: "Campaign performance analysis", ar: "تحليل أداء الحملات" } },
  { name: "Salma", does: { en: "Optimization suggestions", ar: "اقتراحات تحسين" } },
];

export const sahm = {
  url: "https://sahm-ai.vercel.app",
  myRole: {
    en: "My role: built frontend & backend components, Meta Ads API natural-language analytics, OpenAI image analysis/generation workflows, and strategy agent calendar integration.",
    ar: "دوري في سهم: بناء أجزاء الـFrontend والـBackend، وربط Meta Ads API بتحليل باللغة الطبيعية، وتجهيز workflows تحليل وتوليد الصور بـOpenAI وربط الـStrategy Agent.",
  } as T,
};

export const hire = {
  question: { en: "Ready to talk?", ar: "جاهز نتواصل؟" },
  title: { en: "Let's Build Together", ar: "يلا نشتغل سوا" },
  line: { en: "Hiring him puts me out of a job — honestly, still worth clicking.", ar: "لو وظّفته أنا هقعد من غير شغل — بس الصراحة يستاهل." },
};

export const faq: { q: T; a: T }[] = [
  {
    q: { en: "What does Youssef do?", ar: "يوسف بيشتغل إيه؟" },
    a: {
      en: "AI / LLM Engineer: YOLOv8 computer vision, OpenAI Real-time voice avatars, LangGraph agent systems, and FastAPI backends.",
      ar: "AI / LLM Engineer: أنظمة computer vision بـYOLOv8، وvoice avatars بـOpenAI Real-time API، وAI agents بـLangGraph مع FastAPI.",
    },
  },
  {
    q: { en: "How much experience?", ar: "خبرته قد إيه؟" },
    a: {
      en: "~1.5 years part-time at Bitline AI (Nov 2024 – Feb 2026), cutting inference latency by 35% with >90% accuracy, plus NTI 420h training.",
      ar: "حوالي سنة ونص part-time في Bitline AI (نوفمبر 2024 – فبراير 2026)، قلّل فيها الـlatency 35% بدقة فوق 90%، مع تدريب NTI 420 ساعة.",
    },
  },
  {
    q: { en: "What's his salary?", ar: "مرتبه كام؟" },
    a: { en: "Not in my script. Ask Youssef directly.", ar: "مش في السكريبت. اسأل يوسف مباشرة" },
  },
];

export const jokes = {
  fastScroll: { en: "Hey! I spent a fortune on that scene!", ar: "استنى، ده أنا صارف على المشهد ده!" },
  idle: { en: "Zzz… five more minutes, producer…", ar: "Zzz… خمس دقايق كمان يا منتج" },
  rateLimit: { en: "Easy! I'm on the free plan.", ar: "براحة! أنا على الخطة المجانية" },
  tabTitle: "Come back — Youssef will fire me",
  reject: { en: "Fine… what about 99k?", ar: "حاضر.. طب 99 ألف؟" },
};

export const ui = {
  modeSimple: { en: "Simple", ar: "ببساطة" },
  modeEngineers: { en: "Engineers", ar: "للمهندسين" },
  skipToCv: { en: "Skip to CV ↓", ar: "ملخص الـCV ↓" },
  whatMeans: { en: "What does that mean?", ar: "يعني إيه؟" },
  underHood: { en: "Under the hood", ar: "تحت الكبوت" },
  hireBtn: { en: "Hire Youssef", ar: "وظّف يوسف" },
  skipIntro: { en: "Click anywhere to skip", ar: "اضغط في أي مكان للتخطي" },
  copyEmail: { en: "Copy Email", ar: "نسخ الإيميل" },
  copiedEmail: { en: "Email Copied ✓", ar: "تم النسخ ✓" },
  printCv: { en: "Print / Save CV", ar: "طباعة / حفظ CV" },
  soundOn: { en: "Sound On", ar: "الصوت شغّال" },
  soundOff: { en: "Sound Off", ar: "الصوت مكتوم" },
  askFahim: { en: "Ask Fahim ⌘K", ar: "اسأل فهيم" },
  directorCut: {
    en: "🎬 DIRECTOR'S CUT UNLOCKED! Fine, I admit it — Youssef wrote all my best lines.",
    ar: "🎬 فتحت نسخة المخرج! خلاص هعترف — يوسف هو اللي كاتب كل إيفيهاتي الحلوة.",
  },
  sceneLabels: {
    intro: { en: "Intro", ar: "البداية" },
    board: { en: "Questions", ar: "الأسئلة" },
    vision: { en: "Vision & Voice", ar: "الرؤية والصوت" },
    sahm: { en: "Sahm Agents", ar: "مشروع سهم" },
    cvtool: { en: "CV Tool", ar: "أداة الـCV" },
    business: { en: "Business", ar: "البيزنس" },
    journey: { en: "Journey", ar: "الرحلة" },
    hire: { en: "Finale", ar: "النهاية" },
    cv: { en: "Quick CV", ar: "الـCV السريع" },
  } as Record<FilmId | "cv", T>,
};

export const meta = {
  name: "Youssef Muhammed Madboly",
  shortName: "Youssef",
  role: "AI / LLM Engineer",
  location: { en: "Cairo, Egypt", ar: "القاهرة، مصر" },
  school: "Ain Shams University · B.Sc. Computer Science (Minor: Information Science)",
  gpa: "GPA 3.421 (2020–2024)",
  email: "yousef.mohammed.mdboly@gmail.com",
  // اللينك الفاضي مش بيظهر
  links: {
    linkedin: "https://www.linkedin.com/in/youssef-madboly",
    github: "https://github.com/Yossef-80",
    cv: "",
    email: "mailto:yousef.mohammed.mdboly@gmail.com",
  },
};

export const cv = {
  kicker: { en: "END CREDITS · QUICK CV", ar: "تتر النهاية · ملخص السيرة الذاتية" },
  summary: {
    en: "Computer Science graduate (Ain Shams University) and AI/LLM Engineer with ~1.5 years of part-time experience building computer vision and conversational AI solutions at a startup, combining Python, YOLOv8, LLMs, and FastAPI with a practical digital marketing background.",
    ar: "خريج علوم حاسب (جامعة عين شمس) ومهندس AI / LLM بخبرة ~1.5 سنة part-time في بناء أنظمة الرؤية الحاسوبية والـChatbots في شركة ناشئة، مع إتقان Python وYOLOv8 والـLLMs وFastAPI وخلفية في التسويق الرقمي.",
  },
  experienceTitle: { en: "Experience", ar: "الخبرة العملية" },
  experience: {
    role: "Part-time AI Developer",
    company: "Bitline AI",
    period: "Nov 2024 – Feb 2026",
    bullets: {
      en: [
        "Built a real-time Student Attentiveness AI System using YOLOv8 on live video feeds for engagement analytics.",
        "Developed an Interactive Avatar Web App (React + OpenAI Real-time API + FastAPI) for low-latency voice-to-voice AI.",
        "Optimized parallel inference pipelines, cutting response latency by 35% while maintaining >90% accuracy.",
        "Managed end-to-end ML workflows: preprocessing, feature engineering, deployment, and monitoring.",
      ],
      ar: [
        "بناء نظام ذكاء اصطناعي لحظي لمتابعة انتباه الطلاب باستخدام YOLOv8 على البث المباشر لتحليل التفاعل.",
        "تطوير تطبيق Interactive Avatar تفاعلي صوت-بصوت بـ React وOpenAI Real-time API وFastAPI بزمن استجابة منخفض.",
        "تحسين خطوط الاستدلال المتوازية مما خفّض زمن الاستجابة بنسبة 35% مع الحفاظ على دقة تتجاوز 90%.",
        "إدارة دورة عمل تعلم الآلة كاملة من تجهيز البيانات والـfeature engineering حتى النشر والمراقبة.",
      ],
    },
  },
  educationTitle: { en: "Education & Training", ar: "التعليم والتدريب" },
  training: {
    title: "NTI · Computer Vision & LLM Engineering",
    period: "Jul 2026 – Oct 2026 · 420 Hours",
    desc: {
      en: "Deep Learning, Computer Vision (detection, tracking, segmentation), Transformers, RAG, LLM fine-tuning, AI Agents, and MLOps deployment.",
      ar: "تدريب مكثف 420 ساعة في الرؤية الحاسوبية، التعلم العميق، الـRAG، ضبط النماذج، الـAI Agents ونشر الأنظمة.",
    },
  },
  skillsTitle: { en: "Technical Stack", ar: "المهارات التقنية" },
  skillGroups: [
    { label: { en: "Languages", ar: "اللغات" }, items: ["Python", "SQL", "R", "JavaScript", "HTML/CSS"] },
    { label: { en: "AI / ML / DL", ar: "الذكاء الاصطناعي" }, items: ["YOLOv8", "OpenAI Real-time API", "LangGraph", "Scikit-learn", "Computer Vision", "NLP", "RAG", "SMOTE"] },
    { label: { en: "Frameworks", ar: "الأطر البرمجية" }, items: ["FastAPI", "React", "Next.js", "Node.js", "Streamlit"] },
    { label: { en: "Tools & APIs", ar: "الأدوات" }, items: ["Meta Ads API", "Power BI", "Git / GitHub", "Telegram Bot API"] },
  ],
  projectsTitle: { en: "Selected Projects", ar: "مشاريع مختارة" },
  projects: [
    {
      name: "AI Marketing OS (Sahm)",
      tag: { en: "NTI Graduation Project", ar: "مشروع تخرج NTI" },
      desc: {
        en: "Agentic marketing platform integrating Meta Ads API natural-language analytics, OpenAI image workflows, and content strategy calendar.",
        ar: "منصة تسويق ذكية بـ5 وكلاء تربط Meta Ads API بتحليل اللغة الطبيعية وتوليد الصور واستراتيجية المحتوى.",
      },
      stack: ["React", "Next.js", "FastAPI", "LangGraph", "Meta Ads API"],
      href: "https://sahm-ai.vercel.app",
      linkLabel: { en: "Live Demo ↗", ar: "معاينة حية ↗" },
    },
    {
      name: "XMEGA Corner (xmegacorner.com)",
      tag: { en: "Production Client Website", ar: "موقع عميل شغّال (Production)" },
      desc: {
        en: "Built from scratch for XMEGA Corner's multi-brand automotive service centers in Egypt — featuring booking flows, maintenance schedules, and an online spare-parts catalog.",
        ar: "طوّرته من الصفر لمجموعة مراكز صيانة اكس ميجا كورنر في مصر — يشمل حجز المواعيد، جداول الصيانة الدورية، وتصفح وطلب قطع الغيار أونلاين.",
      },
      stack: ["Built from Scratch", "Production", "Booking & Catalog", "Arabic / RTL"],
      href: "https://xmegacorner.com",
      linkLabel: { en: "Visit Site ↗", ar: "زيارة الموقع ↗" },
    },
    {
      name: "Real Estate Price & Sales Predictor",
      tag: { en: "Dual-Model ML App", ar: "نظام تنبؤ مزدوج" },
      desc: {
        en: "Dual Regression + Classification ML system predicting property prices and sales likelihood with a React real-time interface.",
        ar: "نظام تعلم آلي مزدوج (Regression + Classification) لتوقع أسعار العقارات واحتمالية البيع بواجهة React.",
      },
      stack: ["Python", "Scikit-learn", "React"],
    },
    {
      name: "Stroke Risk Predictor",
      tag: { en: "Healthcare ML", ar: "تعلم آلي طبي" },
      desc: {
        en: "Clinical risk classification model improving minority-class recall on imbalanced data using SMOTE.",
        ar: "نموذج تصنيف لمخاطر السكتة الدماغية مع معالجة عدم توازن البيانات وتحسين الاسترجاع باستخدام SMOTE.",
      },
      stack: ["Python", "Scikit-learn", "SMOTE"],
      href: "https://github.com/Yossef-80/Stroke-Predictor",
      linkLabel: { en: "GitHub ↗", ar: "GitHub ↗" },
    },
  ],
  languagesLabel: { en: "Languages: Arabic (Native) · English (Upper Intermediate B2)", ar: "اللغات: العربية (اللغة الأم) · الإنجليزية (فوق المتوسط B2)" },
};
