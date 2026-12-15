// مزودو نماذج اللغة (BYOK) — الاتصال يتم مباشرة من متصفح المستخدم بدون أي سيرفر وسيط

export type ProviderId = "groq" | "gemini" | "openrouter" | "openai";

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  badge: { en: string; ar: string };
  keyUrl: string;
  defaultModel: string;
  models: string[];
  keyPlaceholder: string;
  hint: { en: string; ar: string };
}

export interface ProviderConfig {
  provider: ProviderId;
  apiKey: string;
  model: string;
  demo?: boolean;
}

export const PROVIDERS: ProviderMeta[] = [
  {
    id: "groq",
    name: "Groq",
    badge: { en: "Free & Fastest", ar: "مجاني والأسرع" },
    keyUrl: "https://console.groq.com/keys",
    defaultModel: "llama-3.3-70b-versatile",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    keyPlaceholder: "gsk_...",
    hint: {
      en: "Free tier · instant signup, no credit card required",
      ar: "باقة مجانية · تسجيل فوري بدون فيزا",
    },
  },
  {
    id: "gemini",
    name: "Google Gemini",
    badge: { en: "Free Tier", ar: "باقة مجانية" },
    keyUrl: "https://aistudio.google.com/apikey",
    defaultModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.0-flash"],
    keyPlaceholder: "AIza...",
    hint: {
      en: "Free tier in Google AI Studio",
      ar: "باقة مجانية من Google AI Studio",
    },
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    badge: { en: "Multi-Model / Free", ar: "نماذج متعددة / مجاني" },
    keyUrl: "https://openrouter.ai/keys",
    defaultModel: "meta-llama/llama-3.3-70b-instruct:free",
    models: [
      "meta-llama/llama-3.3-70b-instruct:free",
      "google/gemini-2.0-flash-exp:free",
      "openai/gpt-4o-mini",
    ],
    keyPlaceholder: "sk-or-...",
    hint: {
      en: "Access free & paid models from one key",
      ar: "الوصول لنماذج مجانية ومدفوعة بمفتاح واحد",
    },
  },
  {
    id: "openai",
    name: "OpenAI",
    badge: { en: "GPT-4o", ar: "GPT-4o" },
    keyUrl: "https://platform.openai.com/api-keys",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o"],
    keyPlaceholder: "sk-...",
    hint: {
      en: "Requires OpenAI API billing balance",
      ar: "يتطلب رصيد API مدفوع في OpenAI",
    },
  },
];

export function getProviderMeta(id: ProviderId): ProviderMeta {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
}

function extractJSON<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("The model returned invalid JSON. Try running again or switching model.");
  }
}

function formatHttpError(status: number, bodyText: string, provider: ProviderId): Error {
  if (status === 401 || status === 403) {
    return new Error(`Invalid or unauthorized API key for ${provider.toUpperCase()} (${status}). Please verify your key.`);
  }
  if (status === 429) {
    return new Error(`Rate limit reached on ${provider.toUpperCase()} (429). Wait a few seconds or switch provider/model.`);
  }
  let detail = "";
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string } };
    detail = parsed.error?.message ?? "";
  } catch {
    detail = bodyText.slice(0, 140);
  }
  return new Error(`${provider.toUpperCase()} error (${status}): ${detail || "Request failed"}`);
}

export async function callProviderJSON<T>(
  cfg: ProviderConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const key = cfg.apiKey.trim();
  if (!key) {
    throw new Error("API key is required. Paste your key or switch to Demo Mode.");
  }
  const model = cfg.model.trim() || getProviderMeta(cfg.provider).defaultModel;

  if (cfg.provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });
    if (!res.ok) throw formatHttpError(res.status, await res.text(), cfg.provider);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) throw new Error("Gemini returned an empty response.");
    return extractJSON<T>(text);
  }

  const endpoint =
    cfg.provider === "groq"
      ? "https://api.groq.com/openai/v1/chat/completions"
      : cfg.provider === "openrouter"
        ? "https://openrouter.ai/api/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
  };
  if (cfg.provider === "openrouter" && typeof window !== "undefined") {
    headers["HTTP-Referer"] = window.location.origin;
    headers["X-Title"] = "The Red Pen - AI CV Reviewer";
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) throw formatHttpError(res.status, await res.text(), cfg.provider);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error(`${cfg.provider.toUpperCase()} returned an empty response.`);
  return extractJSON<T>(text);
}
