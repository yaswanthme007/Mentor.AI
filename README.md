# Mentor.AI 🧠

**The AI tutor that proves you actually learned it.**

Most AI tutors explain things to you. Mentor.AI makes you *prove* you understood — then tells you exactly what you got wrong.

> Built for the **Build the Future AI Hackathon** · June 2026

---

## What it does

Mentor.AI is a 4-step adaptive learning companion. Give it any topic, notes, or lecture transcript and it runs you through a complete learning loop:

| Step | Feature | What happens |
|------|---------|--------------|
| **1 — Input** | Topic ingestion | Paste text, upload a PDF, or paste a YouTube transcript |
| **2 — Map** | Concept map | AI identifies 6–10 key sub-concepts and renders an interactive knowledge graph with automatic layout |
| **2 — Map** | Voice tutor | Every explanation is readable aloud via the Web Speech API |
| **2 — Map** | ELI5 + Translate | Explain Like I'm 5 mode and 7-language support per concept |
| **3 — Practice** | Adaptive quiz | 5 AI-generated multiple-choice questions; wrong answers trigger re-teaching with a fresh analogy |
| **3 — Practice** | Struggle detection | Tracks which concepts you missed and weighs them when selecting your Feynman target |
| **3 — Feynman** | **The Feynman Test** ⭐ | You explain the hardest concept in plain language; the AI grades it 1–10 and identifies gaps |
| **4 — Mastery** | Mastery dashboard | Weighted score, per-concept breakdown, expandable explanations for weak spots |
| **4 — Mastery** | Spaced repetition | AI-generated 7-day review schedule personalised to your weak concepts |

---

## The Innovation: The Feynman Test

The Feynman Technique — writing out a concept as if teaching it to a child — is one of the most rigorously validated learning strategies in cognitive science. Every other AI learning tool skips it entirely.

Mentor.AI makes it the centrepiece. After the adaptive quiz, the app selects the concept you struggled with most and puts you on the spot: **explain it right now, in your own words, with no help**. The AI reads your explanation and scores it on accuracy, clarity, and completeness from 1–10. It then lists exactly what you got right, names the specific gaps in your understanding, and gives you one actionable next step. If you want to close those gaps immediately, a single button re-teaches the missing pieces using a completely fresh analogy — with a speaker button to hear it read aloud.

This closes the loop that every flashcard app and video lecture leaves open: *you don't know that you don't know until you try to teach it.*

---

## Built with

| Layer | Technology |
|-------|-----------|
| Framework | **Next.js 16.2.9** — App Router, secure API Routes |
| UI | **React 19** · **Tailwind CSS v4** · Fraunces + Plus Jakarta Sans |
| AI | **Groq API** — `llama-3.3-70b-versatile`, JSON mode for structured output |
| Graph | **React Flow v11** · **@dagrejs/dagre** — automatic top-down layout |
| State | **Zustand v5** — topic, concepts, quiz results, Feynman result |
| PDF | **pdfjs-dist v5** — client-side extraction, CDN worker |
| Voice | **Web Speech API** (`speechSynthesis`) — no extra dependency |

---

## How to run locally

```bash
git clone https://github.com/yaswanthme007/Mentor.AI.git
cd Mentor.AI
npm install
```

Create `.env.local` in the project root — **this file is git-ignored and must never be committed**:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Get a free key at [console.groq.com](https://console.groq.com). Then:

```bash
npm run dev
# Open http://localhost:3000
```

> **Security note:** The API key is accessed exclusively in `app/api/ai/route.ts` (a Next.js API Route that runs on the server). It is never bundled into the client. `.env.local` is excluded by `.gitignore` via the `**.env*` pattern.

---

## Project structure

```
app/
├── api/ai/route.ts          # Secure Groq proxy — only place the API key is used
├── components/
│   ├── AppBar.tsx           # Fixed nav with 4-step progress indicator
│   ├── ConceptNode.tsx      # Custom React Flow node with glow/scale on selection
│   ├── SpeakerButton.tsx    # Shared Web Speech API read-aloud component
│   └── views/
│       ├── InputView.tsx    # Step 1 — text / PDF / YouTube input
│       ├── MapView.tsx      # Step 2 — interactive concept graph + side panel
│       ├── PracticeView.tsx # Step 3 — adaptive MCQ quiz + struggle detection
│       ├── FeynmanTest.tsx  # Step 3b — AI-graded free-text explanation (⭐)
│       └── MasteryView.tsx  # Step 4 — mastery dashboard + 7-day schedule
├── globals.css              # Tailwind v4 @theme tokens + all keyframe animations
└── page.tsx                 # Step router with fade-in/out view transitions

lib/ai.ts                    # Frontend helper — calls /api/ai, never Groq directly
store/useLearningStore.ts    # Zustand store shared across all 4 views
```

---

## Screenshots

> _Add screenshots / demo GIF here after recording_

| | |
|--|--|
| ![Landing](screenshots/01-landing.png) | ![Concept Map](screenshots/02-map.png) |
| **Step 1 — Input** | **Step 2 — Concept Map** |
| ![Quiz](screenshots/03-quiz.png) | ![Feynman Test](screenshots/04-feynman.png) |
| **Step 3 — Adaptive Quiz** | **Step 3b — Feynman Test** |
| ![Mastery](screenshots/05-mastery.png) | |
| **Step 4 — Mastery Dashboard** | |

---

## Team

| Name | Role |
|------|------|
| **Yaswanth K B** | Full-stack development · AI integration · UI/UX design |

---

## Licence

MIT — build on it, learn from it, teach it back.
