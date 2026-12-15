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
      en: "Teaching a computer to look at a picture and tell what's in it.",
      ar: "بنعلّم الكمبيوتر يشوف الصورة ويعرف اللي فيها",
    },
    engineers: {
      en: "Computer vision and chatbot projects at a startup, part-time.",
      ar: "مشاريع computer vision وchatbots في startup، part-time",
    },
    fact: { en: "About 1.5 years part-time at a startup.", ar: "حوالي سنة ونص part-time في startup" },
    colors: ["#35e1ff", "#8a7dff"],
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
      en: "Next.js, FastAPI, LangGraph. A Brain routes to five agents with per-agent tool allowlists and BM25 memory.",
      ar: "Next.js وFastAPI وLangGraph. الـBrain بيوزّع على خمسة agents، لكل واحد tools محدودة، وذاكرة BM25",
    },
    fact: {
      en: "Graduation project, team of five. The budget is a demo scenario.",
      ar: "مشروع تخرج مع فريق من خمسة، والميزانية سيناريو demo",
    },
    colors: ["#ffb000", "#ff4d4d"],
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
      en: "Streamlit, with the user's own Groq or Gemini API key.",
      ar: "Streamlit، والمستخدم بيحط الـAPI key بتاعه من Groq أو Gemini",
    },
    fact: { en: "Built as a charity project.", ar: "معمولة كمشروع خيري" },
    colors: ["#7cffb2", "#ff6b6b"],
  },
  {
    id: "business",
    question: { en: "Do you understand business?", ar: "تفهم في البيزنس؟" },
    genre: "90s COMMERCIAL",
    title: { en: "Call Now!", ar: "اتصل الآن!" },
    line: { en: "Call now! The first ten recruiters get a free Youssef!", ar: "اتصل الآن! أول عشر recruiters ليهم يوسف هدية" },
    expression: "excited",
    simple: {
      en: "Many people see an ad, some care, a few send a WhatsApp message.",
      ar: "ناس كتير تشوف الإعلان، شوية يهتموا، وأقل يبعتوا رسالة",
    },
    engineers: {
      en: "Media buying: Facebook Ads to WhatsApp and Messenger funnel.",
      ar: "Media buying: فانل من Facebook Ads لـWhatsApp وMessenger",
    },
    fact: { en: "Media buying for a real client.", ar: "media buying لعميل حقيقي" },
    colors: ["#ff4fd8", "#ffe347"],
  },
  {
    id: "journey",
    question: { en: "Where did you learn all this?", ar: "اتعلمت فين؟" },
    genre: "ADVENTURE",
    title: { en: "Level Map", ar: "خريطة المراحل" },
    line: { en: "Next level is locked. You're holding the key.", ar: "المرحلة الجاية مقفولة.. مفتاحها عندك" },
    expression: "smug",
    simple: { en: "University, then real projects, then more training.", ar: "جامعة، وبعدين مشاريع، وبعدين تدريب" },
    engineers: {
      en: "CS at Ain Shams, startup work, DEY HireReady (Computer Vision & LLM Engineering).",
      ar: "حاسبات عين شمس، وشغل startup، وDEY HireReady (CV & LLM Engineering)",
    },
    fact: { en: "Computer Science, Ain Shams. GPA 3.42.", ar: "حاسبات عين شمس، GPA 3.42" },
    colors: ["#a6ff4d", "#4dc3ff"],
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
  // ← اكتب دورك إنت في سهم بجملة واحدة، ولو فاضي مش هيظهر
  myRole: { en: "", ar: "" } as T,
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
      en: "He works toward AI / LLM engineering: computer vision, chatbots and agents, plus media buying.",
      ar: "شغال على AI/LLM engineering: computer vision وchatbots وagents، وكمان media buying",
    },
  },
  {
    q: { en: "How much experience?", ar: "خبرته قد إيه؟" },
    a: { en: "About 1.5 years part-time at a startup.", ar: "حوالي سنة ونص part-time في startup" },
  },
  {
    q: { en: "What's his salary?", ar: "مرتبه كام؟" },
    a: { en: "Not in my script. Ask Youssef.", ar: "مش في السكريبت. اسأل يوسف" },
  },
];

export const jokes = {
  fastScroll: { en: "Hey! I spent a fortune on that scene!", ar: "استنى، ده أنا صارف على المشهد ده!" },
  idle: { en: "Zzz… five more minutes, producer…", ar: "Zzz… خمس دقايق كمان يا منتج" },
  rateLimit: { en: "Easy! I'm on the free plan.", ar: "براحة! أنا على الخطة المجانية" },
  tabTitle: "Come back — Youssef will fire me",
  reject: { en: "Fine… what about 99k?", ar: "حاضر.. طب 99 ألف؟" },
};

export const meta = {
  name: "Youssef",
  role: "AI / LLM Engineer",
  school: "Computer Science · Ain Shams University",
  // اللينك الفاضي مش بيظهر
  links: {
    github: "https://github.com/Yossef-80",
    linkedin: "",
    cv: "", // مثال: "/cv.pdf" بعد ما تحط الملف في public/
    email: "", // مثال: "mailto:you@example.com"
  },
};
