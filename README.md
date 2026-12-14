# هو بيفتي.. ويوسف بيشتغل — Youssef Portfolio

> **He fakes it · Youssef ships it**

An enthusiastic chatbot named **Fahim** keeps making things up about Youssef — and the red **Guardrail** stamp catches every lie on the spot. The joke *is* the résumé: viewers see that you understand hallucination prevention before they read a single bullet point.

## ✨ What's inside

- **11 scroll scenes** — a film you scroll through, each carrying one real fact
- **Fahim** — the bot mascot (hand-drawn SVG, 6 expressions, pupils follow your cursor)
- **React Three Fiber** background — 1,500 particles that flee from your mouse and morph into Fahim's face
- **GSAP + Lenis** — pinned Guardrail stamp slam with screen shake, RGB glitch, and red flash
- **FAQ cards instead of an LLM** — deterministic answers, zero API cost, zero hallucination
- **Bilingual toggle** — EN by default, «مصري mode» for the jokes
- **فهّمني toggle** — plain language ↔ engineer language per scene
- Recruiter-friendly: `Skip to CV`, reduced-motion support, mobile-friendly

## 🛠 Stack

| Layer | Tech |
| --- | --- |
| Framework | Next.js 15 (static export) |
| 3D | React Three Fiber + three.js |
| Animation | GSAP ScrollTrigger + MotionPathPlugin + Lenis |
| Mascot | SVG + CSS |
| Chat | FAQ cards — **no LLM, no API** |

## 🚀 Run

```bash
npm install
npm run dev      # http://localhost:3000
```

## 📦 Build & deploy

```bash
npm run build    # static site → /out
```

Upload `/out` to any static host (Vercel, Netlify Drop, GitHub Pages…).

## ✏️ Edit your content

All copy lives in **`lib/copy.ts`**:

- [ ] Scene texts (EN + AR)
- [ ] FAQ cards
- [ ] Real links (GitHub / LinkedIn / CV / email) — currently placeholders

---

*For Youssef — AI Engineer.*
