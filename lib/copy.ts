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
  en: "Knows everything… roughly.",
  ar: "فاهم كل حاجة.. تقريبًا",
};

export const intro = {
  kicker: "THE INTERVIEW · TAKE 1",
  title: { en: "Youssef is busy. Ask me.", ar: "يوسف مش فاضي. اسألني أنا." },
  line: {
    en: "I'm Fahim. I'm doing this interview for him. I know him by heart… roughly.",
    ar: "أنا فهيم، داخل الانترفيو بداله. حافظه.. تقريبًا",
  },
};

export const board = {
  title: { en: "Pick a question", ar: "اختار سؤال" },
  sub: {
    en: "Each one rolls a short film. Or just keep scrolling.",
    ar: "كل سؤال بيشغّل فيلم قصير. أو كمّل scroll",
  },
};

export const films: Film[] = [
  {
    id: "vision",
    question: { en: "Do you know computer vision?", ar: "بتعرف computer vision؟" },
    genre: "SCI-FI",
    title: { en: "The Machine That Sees", ar: "الآلة اللي بتشوف" },
    line: { en: "It says I'm a toaster, 97%? Rude.", ar: "أنا توستر بنسبة 97%؟ عيب كده" },
    expression: "shocked",
    simple: {
      en: "Built real-time video AI to track student focus, plus a low-latency voice avatar you can talk to.",
      ar: "بنعلّم الكمبيوتر يشوف الفيديو ويعرف تركيز الطلاب لحظياً، وكمان يتكلم صوت بصوت من غير تأخير",
    },
    engineers: {
      en: "Bitline AI: YOLOv8 Student Attentiveness on live video, Interactive Avatar (React + OpenAI Real-time API + FastAPI), parallel inference (-35% latency, >90% accuracy).",
      ar: "في Bitline AI: نظام YOLOv8 لمتابعة انتباه الطلاب على فيديو لايف، وVoice Avatar بـ React + OpenAI Real-time API + FastAPI، وتقليل الـlatency بنسبة 35% بدقة >90%",
    },
    fact: {
      en: "Part-time AI Developer at Bitline AI (Nov 2024 – Feb 2026).",
      ar: "Part-time AI Developer في Bitline AI (نوفمبر 2024 – فبراير 2026)",
    },
    colors: ["#35e1ff", "#8a7dff"],
    stack: ["YOLOv8", "OpenAI Real-time API", "FastAPI", "React", "Computer Vision"],
  },
  {
    id: "sahm",
    question: { en: "Have you worked in a team?", ar: "اشتغلت في فريق؟" },
    genre: "HEIST",
    title: { en: "The Sahm Job", ar: "عملية سهم" },
    line: { en: "Crew's ready. Let's spend 100,000 EGP!", ar: "العصابة جاهزة. هنصرف 100 ألف جنيه!" },
    expression: "excited",
    simple: {
      en: "A team of digital workers plans the ads, and nothing changes on Meta without your approval.",
      ar: "فريق موظفين رقميين بيخطط للإعلانات، ومفيش تغيير على Meta من غير موافقتك",
    },
    engineers: {
      en: "AI Marketing OS (Next.js, FastAPI, LangGraph, OpenAI & Meta Ads API). Brain routes to 5 agents with tool allowlists, natural-language campaign analytics, and image workflows.",
      ar: "AI Marketing OS بـ Next.js وFastAPI وLangGraph وOpenAI وMeta Ads API: الـBrain بيوزّع على 5 agents بصلاحيات محددة وتحليل حملات باللغة الطبيعية وتوليد صور",
    },
    fact: {
      en: "NTI Graduation Project, team of five. The budget above is a demo scenario.",
      ar: "مشروع تخرج NTI مع فريق من خمسة، والميزانية سيناريو demo",
    },
    colors: ["#ffb000", "#ff4d4d"],
    stack: ["Next.js", "FastAPI", "LangGraph", "OpenAI API", "Meta Ads API"],
    link: { label: { en: "Open Sahm ↗", ar: "افتح سهم ↗" }, href: "https://sahm-ai.vercel.app" },
  },
  {
    id: "cvtool",
    question: { en: "Do you build things for people?", ar: "بتساعد الناس؟" },
    genre: "SCHOOL DRAMA",
    title: { en: "The Red Pen", ar: "القلم الأحمر" },
    line: { en: "I submitted my own CV. 'Needs experience. Stop exaggerating.'", ar: "قدّمت الـCV بتاعي: «محتاج خبرة، وبطّل مبالغة»" },
    expression: "scared",
    simple: {
      en: "A free tool that reads your CV and tells you how to improve it.",
      ar: "أداة مجانية بتقرا الـCV وتقولك تحسّنه إزاي",
    },
    engineers: {
      en: "Streamlit app where users bring their own Groq or Gemini API key for instant structured CV feedback.",
      ar: "تطبيق Streamlit بيسمح للمستخدم يحط الـAPI key بتاعه من Groq أو Gemini وياخد تقييم منظم فوري للـCV",
    },
    fact: { en: "Built as a charity project.", ar: "معمولة كمشروع خيري" },
    colors: ["#7cffb2", "#ff6b6b"],
    stack: ["Streamlit", "Python", "Groq API", "Gemini API"],
    link: { label: { en: "Try Live Agent →", ar: "جرّب الأداة لايف ←" }, href: "/cv-reviewer" },
  },
  {
    id: "business",
    question: { en: "Do you understand business?", ar: "تفهم في البيزنس؟" },
    genre: "90s COMMERCIAL",
    title: { en: "Call Now!", ar: "اتصل الآن!" },
    line: { en: "Call now! The first ten recruiters get a free Youssef!", ar: "اتصل الآن! أول عشر recruiters ليهم يوسف هدية" },
    expression: "excited",
    simple: {
      en: "Many people see an ad, some care, a few send a WhatsApp message — and he knows how to measure every step.",
      ar: "ناس كتير تشوف الإعلان، شوية يهتموا، وأقل يبعتوا رسالة — وبيعرف يقيس ويحسّن كل خطوة",
    },
    engineers: {
      en: "Digital marketing & media buying background: Facebook Ads to WhatsApp/Messenger funnels, translating business metrics into AI product features.",
      ar: "خلفية media buying و تسويق رقمي: فانلز من Facebook Ads لـWhatsApp وMessenger، وتحويل احتياجات البيزنس لميزات AI عملية",
    },
    fact: {
      en: "Media buying for a real client · Also built xmegacorner.com from scratch.",
      ar: "media buying لعميل حقيقي · وكمان طوّرت موقع xmegacorner.com من الصفر",
    },
    colors: ["#ff4fd8", "#ffe347"],
    stack: ["Meta Ads", "WhatsApp Funnel", "Campaign Analytics", "Growth"],
    link: { label: { en: "xmegacorner.com ↗", ar: "xmegacorner.com ↗" }, href: "https://xmegacorner.com" },
  },
  {
    id: "journey",
    question: { en: "Where did you learn all this?", ar: "اتعلمت فين؟" },
    genre: "ADVENTURE",
    title: { en: "Level Map", ar: "خريطة المراحل" },
    line: { en: "Next level is locked. You're holding the key.", ar: "المرحلة الجاية مقفولة.. مفتاحها عندك" },
    expression: "smug",
    simple: { en: "Computer Science degree, startup experience, then an intensive 420-hour AI program.", ar: "جامعة حاسبات، وبعدين شغل startup حقيقي، وبعدين برنامج تدريبي مكثف 420 ساعة" },
    engineers: {
      en: "B.Sc. CS at Ain Shams (GPA 3.421), Bitline AI startup (~1.5 yrs), and NTI 420h Computer Vision & LLM Engineering (DEY HireReady).",
      ar: "بكالوريوس حاسبات عين شمس (GPA 3.421)، وشغل في Bitline AI، وتدريب NTI المكثف 420 ساعة في Computer Vision & LLM Engineering",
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
  question: { en: "Should we hire him?", ar: "نوظفه؟" },
  title: { en: "The End?", ar: "النهاية؟" },
  line: { en: "If you hire him I'm out of a job… so press gently.", ar: "لو وظفتوه أنا هقعد من غير شغل.. دوس بس براحة" },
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
