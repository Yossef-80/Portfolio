// مزودو نماذج اللغة (BYOK) — تبديل ذكي للموديلات عند 429/404 + انتظار Retry-After + مزوّد احتياطي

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

export interface ProviderHooks {
  onModelSwitch?: (model: string, reason: string) => void;
  onStatus?: (message: string) => void;
  backupKeys?: Partial<Record<ProviderId, string>>;
  onProviderSwitch?: (provider: ProviderId, model: string) => void;
}

export const PROVIDERS: ProviderMeta[] = [
  {
    id: "groq",
    name: "Groq",
    badge: { en: "Free & Fast", ar: "مجاني وسريع" },
    keyUrl: "https://console.groq.com/keys",
    defaultModel: "llama-3.1-8b-instant",
    models: [
      "llama-3.1-8b-instant",
      "openai/gpt-oss-20b",
      "llama-3.3-70b-versatile",
      "openai/gpt-oss-120b",
    ],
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
    models: ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-latest"],
    keyPlaceholder: "AIza...",
    hint: {
      en: "Free tier in Google AI Studio",
      ar: "باقة مجانية من Google AI Studio",
    },
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    badge: { en: "Multi-Model", ar: "نماذج متعددة" },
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

function rankByPreference(ids: string[], prefs: string[]): string[] {
  const score = (id: string) => {
    const low = id.toLowerCase();
    const idx = prefs.findIndex((p) => low.includes(p));
    return idx === -1 ? prefs.length : idx;
  };
  return [...ids].sort((a, b) => score(a) - score(b) || a.localeCompare(b));
}

export async function fetchProviderModels(provider: ProviderId, apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (!key && provider !== "openrouter") {
    throw new Error("API key is required to load models.");
  }

  if (provider === "groq") {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw formatHttpError(res.status, await res.text(), provider);
    const data = (await res.json()) as { data?: { id: string; active?: boolean }[] };
    const blocked = /whisper|tts|playai|guard|safeguard|orpheus/i;
    const ids = (data.data ?? [])
      .filter((m) => m.active !== false && !blocked.test(m.id))
      .map((m) => m.id);
    return rankByPreference(ids, [
      "llama-3.1-8b-instant",
      "llama-3.3-70b-versatile",
      "llama-4",
      "gpt-oss-20b",
      "gpt-oss-120b",
      "qwen",
      "gemma",
    ]);
  }

  if (provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`
    );
    if (!res.ok) throw formatHttpError(res.status, await res.text(), provider);
    const data = (await res.json()) as {
      models?: { name: string; supportedGenerationMethods?: string[] }[];
    };
    const ids = (data.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""))
      .filter((id) => !/embedding|imagen|veo|aqa/i.test(id));
    return rankByPreference(ids, ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-latest", "gemini-2.5-pro"]);
  }

  if (provider === "openrouter") {
    const headers: Record<string, string> = {};
    if (key) headers.Authorization = `Bearer ${key}`;
    const res = await fetch("https://openrouter.ai/api/v1/models", { headers });
    if (!res.ok) throw formatHttpError(res.status, await res.text(), provider);
    const data = (await res.json()) as { data?: { id: string }[] };
    const all = (data.data ?? []).map((m) => m.id);
    const free = all.filter((id) => id.endsWith(":free") && !/vision-only|embed/i.test(id));
    const popular = ["openai/gpt-4o-mini", "anthropic/claude-3.5-haiku", "google/gemini-2.5-flash"].filter((id) =>
      all.includes(id)
    );
    const ranked = rankByPreference([...free, ...popular], [":free", "llama-3.3", "gemini", "gpt-4o-mini", "claude"]);
    return Array.from(new Set(ranked)).slice(0, 25);
  }

  const res = await fetch("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw formatHttpError(res.status, await res.text(), provider);
  const data = (await res.json()) as { data?: { id: string }[] };
  const ids = (data.data ?? [])
    .map((m) => m.id)
    .filter(
      (id) =>
        /^(gpt-4o|gpt-4\.1|gpt-5|o3-mini|o4-mini)/.test(id) &&
        !/realtime|audio|transcribe|search|tts|image/i.test(id)
    );
  return rankByPreference(ids, ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o", "o4-mini"]);
}

function extractJSON<T>(raw: string): T {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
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
    detail = bodyText.slice(0, 160);
  }
  return new Error(`${provider.toUpperCase()} error (${status}): ${detail || "Request failed"}`);
}

function parseRetrySeconds(res: Response, bodyText: string): number {
  const header = res.headers.get("retry-after");
  if (header) {
    const num = parseFloat(header);
    if (!Number.isNaN(num) && num > 0) return Math.max(1, Math.min(12, Math.ceil(num)));
  }
  const match = bodyText.match(/try again in\s+(\d+(?:\.\d+)?)\s*(ms|s)/i);
  if (match) {
    const raw = parseFloat(match[1]);
    const secs = match[2].toLowerCase() === "ms" ? raw / 1000 : raw;
    return Math.max(1, Math.min(12, Math.ceil(secs)));
  }
  return 3;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sendOnce(
  provider: ProviderId,
  key: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  useJsonFormat: boolean,
  useReasoningLow = true
): Promise<Response> {
  const sys = useJsonFormat
    ? systemPrompt
    : `${systemPrompt}\nReturn ONLY a single raw valid JSON object starting with { and ending with }. No markdown fences or extra text.`;

  if (provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          ...(useJsonFormat ? { responseMimeType: "application/json" } : {}),
          temperature: 0.2,
          maxOutputTokens: 4096,
        },
      }),
    });
  }

  const endpoint =
    provider === "groq"
      ? "https://api.groq.com/openai/v1/chat/completions"
      : provider === "openrouter"
        ? "https://openrouter.ai/api/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
  };
  if (provider === "openrouter" && typeof window !== "undefined") {
    headers["HTTP-Referer"] = window.location.origin;
    headers["X-Title"] = "RedPen - CV Agent";
  }

  return fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 4096,
      ...(provider === "groq" && useReasoningLow && /gpt-oss/i.test(model) ? { reasoning_effort: "low" } : {}),
      ...(useJsonFormat ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: sys },
        { role: "user", content: userPrompt },
      ],
    }),
  });
}

async function parseResponse<T>(res: Response, provider: ProviderId): Promise<T> {
  if (provider === "gemini") {
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) throw new Error("Gemini returned an empty response.");
    return extractJSON<T>(text);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error(`${provider.toUpperCase()} returned an empty response.`);
  return extractJSON<T>(text);
}

export async function callProviderJSON<T>(
  cfg: ProviderConfig,
  systemPrompt: string,
  userPrompt: string,
  hooks?: ProviderHooks
): Promise<T> {
  const key = cfg.apiKey.trim();
  if (!key) {
    throw new Error("API key is required. Paste your key or switch to Demo Mode.");
  }
  if (!cfg.model.trim()) {
    cfg.model = getProviderMeta(cfg.provider).defaultModel;
  }

  const triedModels = new Set<string>([cfg.model]);
  const triedProviders = new Set<ProviderId>([cfg.provider]);
  let cachedList: string[] | null = null;
  let waitedOnce = false;
  let jsonFormat = true;
  let reasoningLow = true;

  const getPool = async (prov: ProviderId, apiKey: string): Promise<string[]> => {
    try {
      const live = await fetchProviderModels(prov, apiKey);
      if (live.length > 0) return live;
    } catch {
      // نرجع للقائمة الافتراضية لو فشل /models
    }
    return getProviderMeta(prov).models;
  };

  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await sendOnce(
      cfg.provider,
      cfg.apiKey,
      cfg.model,
      systemPrompt,
      userPrompt,
      jsonFormat,
      reasoningLow
    );
    if (res.ok) {
      hooks?.onStatus?.("");
      return parseResponse<T>(res, cfg.provider);
    }

    const bodyText = await res.clone().text();

    // 0) لو رفض reasoning_effort -> نلغيه ونعيد فوراً
    if (res.status === 400 && reasoningLow && /reasoning_effort/i.test(bodyText)) {
      reasoningLow = false;
      continue;
    }

    // 1) رفض response_format أو json_validate_failed -> نستخرج failed_generation أو نعيد بدون json_object
    if (
      res.status === 400 &&
      jsonFormat &&
      /response_format|json_object|json mode|mime|failed to validate json|json_validate_failed|failed_generation/i.test(
        bodyText
      )
    ) {
      try {
        const errJson = JSON.parse(bodyText) as { error?: { failed_generation?: string } };
        const fg = errJson.error?.failed_generation;
        if (fg) {
          const recovered = extractJSON<T>(fg);
          hooks?.onStatus?.("");
          return recovered;
        }
      } catch {
        // تعذّر استخراج failed_generation مباشرة -> نعيد الطلب بدون strict json_object
      }
      jsonFormat = false;
      hooks?.onStatus?.("JSON validation rejected — retrying cleanly…");
      continue;
    }

    // 2) 404 / الموديل غير متاح -> نبدّل لأول موديل متاح لم نجربه
    const isMissingModel =
      res.status === 404 ||
      (res.status === 400 && /does not exist|model_not_found|not found|do not have access/i.test(bodyText));

    if (isMissingModel) {
      if (!cachedList) cachedList = await getPool(cfg.provider, cfg.apiKey);
      const next = cachedList.find((m) => !triedModels.has(m));
      if (next) {
        triedModels.add(next);
        cfg.model = next;
        hooks?.onModelSwitch?.(next, "404 fallback");
        hooks?.onStatus?.(`Switched model to ${next}`);
        jsonFormat = true;
        reasoningLow = true;
        continue;
      }
    }

    // 3) 429 Rate limit -> تبديل موديل على نفس المزود، أو مزود احتياطي، أو انتظار Retry-After
    if (res.status === 429) {
      if (!cachedList) cachedList = await getPool(cfg.provider, cfg.apiKey);
      const altModel = cachedList.find((m) => !triedModels.has(m));
      if (altModel && triedModels.size < 4) {
        triedModels.add(altModel);
        cfg.model = altModel;
        hooks?.onModelSwitch?.(altModel, "429 rate limit");
        hooks?.onStatus?.(`429 on model — rotated to ${altModel}`);
        jsonFormat = true;
        reasoningLow = true;
        continue;
      }

      // تجربة مزوّد احتياطي لو المستخدم حافظ مفتاح تاني
      const backupEntry = hooks?.backupKeys
        ? (Object.entries(hooks.backupKeys) as [ProviderId, string][]).find(
            ([pid, k]) => !triedProviders.has(pid) && Boolean(k?.trim())
          )
        : undefined;

      if (backupEntry) {
        const [nextProv, nextKey] = backupEntry;
        triedProviders.add(nextProv);
        cfg.provider = nextProv;
        cfg.apiKey = nextKey.trim();
        const nextPool = await getPool(nextProv, cfg.apiKey);
        cfg.model = nextPool[0] || getProviderMeta(nextProv).defaultModel;
        cachedList = nextPool;
        triedModels.clear();
        triedModels.add(cfg.model);
        hooks?.onProviderSwitch?.(nextProv, cfg.model);
        hooks?.onStatus?.(`Switched to backup provider ${getProviderMeta(nextProv).name} (${cfg.model})`);
        jsonFormat = true;
        reasoningLow = true;
        continue;
      }

      // انتظار ذكي بناءً على Retry-After ثم إعادة المحاولة مرة واحدة
      if (!waitedOnce) {
        waitedOnce = true;
        const secs = parseRetrySeconds(res, bodyText);
        for (let s = secs; s > 0; s--) {
          hooks?.onStatus?.(`Rate limit (429) — retrying in ${s}s…`);
          await sleep(1000);
        }
        hooks?.onStatus?.("Retrying request…");
        continue;
      }
    }

    throw formatHttpError(res.status, bodyText, cfg.provider);
  }

  throw new Error(`Unable to complete request on ${cfg.provider.toUpperCase()} after smart retries.`);
}
