# AIQuest Workspace Context

## Tech Stack Overview
- **Build Tool**: Vite 8
- **UI Framework**: React 19 + TypeScript
- **Routing**: `react-router-dom` v7 (`Routes`/`Route` in `App.tsx`; routes: `/`, `/login`, `/signup`, `/dashboard`, `/workspace/:projectId`)
- **Styling**: Tailwind CSS v4 + PostCSS (config in `tailwind.config.js`, imported via `@config` in `index.css`)
- **Animation**: `framer-motion` plus hand-authored CSS keyframes (glitch, CRT, marquee, neon flow)
- **Authentication**: Dual system — local email/password (JWT + `bcryptjs`) **and** Clerk (`@clerk/clerk-react` frontend, `@clerk/clerk-sdk-node` backend). Falls back to a mock **guest mode** when no Clerk key is configured, and supports a hard-coded **admin/supervisor** session.
- **Visual Nodes**: React Flow (`@xyflow/react`) — node types: `input`, `prompt`, `context`, `llm`, `output`.
- **Iconography**: Lucide React
- **State Management**: React Context (`AQuestAuthContext.tsx`) for auth/session; local component state for the canvas.
- **Backend**: Node.js + Express + WebSocket (`ws`) + **Mongoose** (MongoDB).
- **LLM Providers** (backend `ws/compiler.ts`): OpenAI (default, `gpt-5.4-mini`), Google Gemini (`gemini-2.5-flash` via `@google/genai`), and Groq (`llama-3.3-70b`). Streaming tokens over WebSocket, with a canned **simulation fallback** if a provider errors.
- **Linting**: `oxlint` (frontend `npm run lint`).
- **Design System**: **Modern Space Cosmic** — implemented in `frontend/src/index.css` and `frontend/tailwind.config.js`.
  - Dual light/dark mode (dark is the default); theme toggle plays a ~1.5s glitch transition.
  - **Rounded** by default (24px cards, 9999px pills) with glassmorphism (`backdrop-filter: blur`), gradients, and soft neon glows — *not* a flat/brutalist look.
  - Accent palette: indigo primary `#6366F1` (hover `#4F46E5`), emerald `#10B981`, cyber cyan `#06B6D4`, hot pink `#F43F5E`.
  - Dark surfaces: bg `#0B0F17`, surface `#151E2E`, deepest shell `#090D16`.
  - Fonts: **Inter** (headline + body) and **JetBrains Mono** (code/canvas/console).
  - Retro flourishes retained: CRT scanlines, infinite marquee, animated neon flow lines on canvas edges.

> **Design docs status:** [Design.md](file:///Users/pampi/Workstation/kids%20learning/Design.md) has been reconciled to document the active **Modern Space Cosmic** system. The earlier "Purple Stream" (Twitch) and "Brutalist Cyberpunk Arcade" descriptions are deprecated. One known leftover: the quest seed graphs in `frontend/src/data/curriculum.ts` still use an old neon-brutalist inline node palette.

---

## Directory Layout

### [frontend/](file:///Users/pampi/Workstation/kids%20learning/frontend/)
- [src/pages/](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/)
  - [LandingPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/LandingPage.tsx): High-fidelity landing page with a live interactive React Flow builder simulation, worlds roadmap, theme toggle, and marketing deck.
  - [LoginPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/LoginPage.tsx): Custom sign-in form with portal chips (Student vs Supervisor); posts to `/api/auth/signin` or uses Clerk.
  - [SignupPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/SignupPage.tsx): Multi-step enrollment flow (credentials, avatar/companion, role, optional parent email).
  - [DashboardPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/DashboardPage.tsx): Student hub with a 6-world adventure roadmap (Prompt Village → Logic Forest → Code Canyon → Agent City → … → Galaxy), XP/coins/level, and project launch. Only the first two worlds currently have quest content.
  - [WorkspacePage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/WorkspacePage.tsx): The core visual node editor (~1400 lines). Node palette + property panel, add/delete nodes, edge deletion, per-`llm`-node provider dropdown, WebSocket "RUN PIPELINE" execution with streaming output + xray stats, and an `output` node to view results.
- [src/components/](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/)
  - [RobotCompanion.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/RobotCompanion.tsx): SVG-based interactive mentor/robot avatar with mood states (drives the quest `mentorScript`).
  - [RetroWorldMap.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/RetroWorldMap.tsx): Dynamic SVG world map.
- [src/context/AQuestAuthContext.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/context/AQuestAuthContext.tsx): Auth provider switcher — Clerk loader (with a 2s timeout → guest fallback and Clerk→Mongo profile sync) vs mock guest loader, plus admin-session handling.
- [src/data/curriculum.ts](file:///Users/pampi/Workstation/kids%20learning/frontend/src/data/curriculum.ts): Curriculum data — `conceptCards` (prompts, roles, instructions, variables, context) and 6 `quests` across 2 worlds (Prompt Village `w1-m1..3`, Logic Forest `w2-m1..3`), each with a starter graph, objectives, and a `mentorScript`.
  - `PromptCoachPanel.tsx`: Workspace COACH tab — LLM-as-judge prompt grading (server `/api/coach/review`).
  - `EllieThinkingPanel.tsx`: right-hand "Ellie's thinking" timeline (safety → note search with similarity bars → decision notes/general/refuse → Ellie's thoughts → answer), filled live from the streamed events or rebuilt from a saved reply (`utils/thinkingTrace.ts`).
  - Chat history (`utils/chatHistory.ts`): Ask Ellie chats are saved in localStorage per user (`aiquest_ellie_chats_<userKey>`, max 40 chats × 80 messages, oldest dropped if storage is full) with a History sidebar (new / reopen / delete, grouped Today / Yesterday / This week / Older).
  - `AskEllieTab.tsx`: Dashboard "Ask Ellie" — RAG tutor over the curriculum with live voice (Web Speech API listening, speaking in the same Edge neural voice as the guided tour (`en-US-AriaNeural`, +4% rate, via server `msedge-tts`), then OpenAI TTS, then the browser voice as fallbacks, Talk Mode loop; push-to-talk: HOLD the mic button or Space to talk, release to send. Holding also interrupts Ellie (stops her voice; a request token discards the superseded answer). No automatic voice barge-in, because speaker echo caused false interruptions) and a retrieval explainer panel. Client helpers in `src/utils/tutor.ts`.
  - `GameStudioTab.tsx`: Dashboard "AI Game Studio" — topic + class → generated quiz game with calculator-verified maths answers, timed play, XP/coin rewards. Client helper `src/utils/studio.ts`.
- [src/utils/synthAudio.ts](file:///Users/pampi/Workstation/kids%20learning/frontend/src/utils/synthAudio.ts): Sound-effects singleton (`playClick`/`playSuccess`/`playFailure`/`playFanfare`) — currently all disabled (no-ops).
- [App.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/App.tsx): Router + theme state + auth-based redirects and the glitch theme transition.
- [main.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/main.tsx): React root entry point.
- [index.css](file:///Users/pampi/Workstation/kids%20learning/frontend/src/index.css): Font imports, Tailwind v4 directives, light/dark CSS variables, `.game-card`/`.game-btn-*` utilities, React Flow overrides, and all animations (glitch, CRT, marquee, neon flow).
- [tailwind.config.js](file:///Users/pampi/Workstation/kids%20learning/frontend/tailwind.config.js): Modern Space Cosmic colors, Inter/JetBrains Mono fonts, border widths, and `sp-*` spacing scale.
- [postcss.config.js](file:///Users/pampi/Workstation/kids%20learning/frontend/postcss.config.js): PostCSS plugins (`@tailwindcss/postcss`, `autoprefixer`).
- [index.html](file:///Users/pampi/Workstation/kids%20learning/frontend/index.html): Document head, viewport, SEO tags.
- [vite.config.ts](file:///Users/pampi/Workstation/kids%20learning/frontend/vite.config.ts): Vite React plugin configuration.

### [server/](file:///Users/pampi/Workstation/kids%20learning/server/)
- [.env](file:///Users/pampi/Workstation/kids%20learning/server/.env): MongoDB URI (`DATABASE_URL`), Clerk secret, JWT secret, and LLM provider API keys.
- [src/db.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/db.ts): Mongoose connection bootstrap using `DATABASE_URL` (with a DNS fallback fix for Windows/VPN loopback issues).
- [src/middleware/](file:///Users/pampi/Workstation/kids%20learning/server/src/middleware/)
  - [auth.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/middleware/auth.ts): `authenticateToken` — verifies a local JWT, falling back to Clerk token verification.
  - [clerk.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/middleware/clerk.ts): `authenticateClerkToken` — Clerk-only guard that maps a Clerk `sub` to the local Mongo user.
- [src/models/](file:///Users/pampi/Workstation/kids%20learning/server/src/models/): Mongoose document models.
  - [User.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/User.ts): email/username, optional `clerkId`/`password`, `role`, `xp`, `coins`, `avatar`, `level`, `completedQuests`.
  - [Project.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/Project.ts): saved canvas (`title`, serialized `config`, `ownerId`).
  - [ParentPermission.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/ParentPermission.ts): parent-email approval tokens for student accounts.
  - [Badge.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/Badge.ts): named badge per user (defined; not yet wired into flows).
- [src/routes/](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/)
  - [auth.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/auth.ts): `POST /signup`, `POST /signin` (incl. hard-coded admin bypass), `POST /sync` (Clerk↔Mongo), `PUT /progress`, `GET /me`.
  - [projects.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/projects.ts): Project CRUD (`GET /`, `GET /:id`, `POST /`, `DELETE /:id`), all owner-scoped behind `authenticateToken`.
  - `coach.ts` (`POST /api/coach/review`), `tutor.ts` (`GET /api/tutor/status`, `POST /api/tutor/ask`, `POST /api/tutor/ask/stream` = NDJSON progress events safety/retrieval/generating/route then `done`, `POST /api/tutor/speak`), `studio.ts` (`POST /api/studio/generate`) — all IP rate-limited.
- `src/ai/openai.ts`: shared OpenAI helpers (chat JSON, embeddings `text-embedding-3-small`, moderation `omni-moderation-latest`, TTS `gpt-4o-mini-tts`, now only the backup voice), all with timeouts. `src/ai/edgeVoice.ts` = Ellie's primary live voice (Edge `en-US-AriaNeural`, keep in sync with `frontend/scripts/gen-voice.ts`).
- `src/coach/`: Prompt Coach rubric + LLM judge with offline heuristic fallback.
- `src/tutor/`: Ask Ellie. `knowledge.json` is generated from `frontend/src/data/curriculum.ts` by `npm run tutor:build` (re-run when the curriculum changes); `retriever.ts` embeds it once per process and does cosine top-k with a hybrid relevance gate (cosine ≥ 0.32, or ≥ 0.25 with ≥ 50% keyword overlap), keyword-only fallback offline; `ellie.ts` = PII guard → moderation ∥ retrieval → grounded `gpt-6-luna` answer with validated [n] citations when notes match → otherwise (or if the notes don't answer it) a scope check + general tech-knowledge answer labelled "general" (non-tech questions refused) → extractive fallback offline.
- `src/studio/`: AI Game Studio. `generator.ts` drafts questions with the LLM, `mathEval.ts` is a safe recursive-descent arithmetic evaluator used to re-compute every maths answer (verify / correct only when the question text confirms / reject), `procedural.ts` generates seeded mental-maths questions for offline mode and top-ups.
- Evaluations: `npm run coach:eval`, `npm run tutor:eval`, `npm run studio:eval` write `*-eval-results.md` in `server/`.
- [src/ws/compiler.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/ws/compiler.ts): WebSocket "compiler" — validates quest graphs pedagogically (`validateQuestGraph`), resolves prompt variables, streams the chosen provider's output, awards XP/coins, updates level, and emits `quest_complete`.
- [src/ws/compiler.test.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/ws/compiler.test.ts): Tests for the quest graph validator.
- [src/index.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/index.ts): Express entry point; connects Mongo, mounts REST routes + `/health`, and upgrades WebSocket connections on `/ws/execute`.

> **Note:** `server/package.json` still describes the backend as "Prisma" and defines `prisma:*` scripts, but the implementation is entirely **Mongoose/MongoDB** — the Prisma references are vestigial.

### [waitlist/](file:///Users/pampi/Workstation/kids%20learning/waitlist/)
A **separate, self-contained waitlist app** linked to AIQuest. It shares the same MongoDB cluster (a separate `Waitlist` collection) and is themed with the **Modern Space Cosmic** system, but runs on its own ports so it can be hosted/deployed independently.
- **Frontend** (`waitlist/frontend/`): Vite 8 + React 19 + TS + Tailwind v4 + framer-motion + `react-router-dom`, dev server on **port 5174**. Mirrors the cosmic tokens (`index.css`, `tailwind.config.js`) and matches the main AIQuest "Modern Space Cosmic" theme — **forced dark** (no light mode), background is **only** `public/background.png` with no overlay/translucency, headings use the indigo→cyan→emerald gradient, content sits on dark glassmorphic cards. **Multi-page**: `/` (Waitlist home — floating guide character, glassmorphic form collecting `name`/`email`/`country`/`age`, live counter, success reveal, world-preview strip + marquee), `/about` (mission, six-world showcase, **Ellie guide poses + levels/badges showcase**, benefits, CTA), `/faq` (accordion FAQ + parents/educators note + CTA). Shared `SiteHeader` (logo + nav, no theme toggle) and `SiteFooter`. **Assets** (logo, avatars, guide/Ellie poses, world images, badges, clouds, portals) are copied locally into `public/` from the main AIQuest root so they always render; `src/lib/asset.ts` resolves them from `public/`.
- **Backend** (`waitlist/server/`): Express + Mongoose + **nodemailer (SMTP)** on **port 6001**. `models/Waitlist.ts` (unique email, `position`, `confirmed`, `confirmToken`); `routes/waitlist.ts` exposes `POST /api/waitlist` (validate → dedupe → insert → compute position → send confirmation email), `GET /api/waitlist/count` (live total), `GET /api/waitlist/confirm?token=` (double opt-in), and `POST /api/waitlist/broadcast` (guarded by `ADMIN_KEY`, sends the launch email to all confirmed subscribers). `email/templates.ts` holds the editable branded HTML.
- **Email**: provider-agnostic SMTP. Resend free plan works via its SMTP relay (`smtp.resend.com:587`, user `resend`, pass = API key). Swap providers by changing `SMTP_*` env vars only — no code change.
- Env (`waitlist/frontend/.env`): `VITE_WAITLIST_API` (backend URL). Env (`waitlist/server/.env`): `DATABASE_URL` (reuse main cluster), `PORT=6001`, `SMTP_*`, `MAIL_FROM`, `ADMIN_KEY`, `FRONTEND_URL`.
- **Linking**: main `LandingPage.tsx` has a "JOIN WAITLIST" header CTA → `VITE_WAITLIST_URL`. The waitlist app no longer references the main app at runtime (its assets are copied locally). There is no "back to AIQuest" button in the waitlist UI.
- **Shared-design caveat**: the cosmic tokens in `waitlist/frontend/src/index.css` + `tailwind.config.js` are a copy of the main app's — keep them in sync with `Design.md` when the system changes. Because images are pulled live from the main app's `public/`, that app (or a host serving its assets) must be reachable for images to render.

---

## Gameplay & Data Model Notes
- **Progression**: XP thresholds map to levels — `AI Explorer` (start) → `Prompt Wizard` (50) → `Agent Builder` (150) → `AI Architect` (300). New users start with 120 coins and avatar `BOT-X11`.
- **Quest run flow**: client sends `{ clerkId, nodes, edges, questId }` over `/ws/execute`; server validates structure/prompt (roles, `{variables}`, connections), runs the LLM, and on success `$addToSet`s the quest to `completedQuests` and increments XP/coins.
- **Admin bypass**: `POST /api/auth/signin` with the hard-coded supervisor credentials provisions/repairs a `parent-teacher` admin with all quests completed (see `auth.ts`). Mirrored client-side via an `aiquest_admin_session` in `localStorage`.

---

## Project Control Commands

### Frontend Console
```bash
cd frontend
npm install
npm run dev      # Vite dev server (http://localhost:5173)
npm run lint     # oxlint
npm run build    # tsc -b && vite build
```

### Backend Console
```bash
cd server
npm install
npm run dev      # tsx watch src/index.ts (defaults to port 5001)
npm run build    # tsc
npm start        # node dist/index.js
```

### Environment Requirements
- **Frontend** (`frontend/.env`): `VITE_CLERK_PUBLISHABLE_KEY` enables Clerk auth; if missing or a known placeholder, the app runs in guest mode.
- **Backend** (`server/.env`):
  - `DATABASE_URL` — MongoDB connection (required; process exits if missing).
  - `JWT_SECRET` — signs local auth tokens (falls back to a hard-coded dev secret).
  - `CLERK_SECRET_KEY` — Clerk token verification.
  - `GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY` — LLM providers (each required only when its provider is selected; absence triggers the simulation fallback for that run).
  - `PORT` — server port (defaults to 5001).
  - `COACH_MODEL` (e.g. `gpt-6-luna`) — Prompt Coach judge model; `TUTOR_MODEL` optional override for Ask Ellie / Game Studio (defaults to `COACH_MODEL`, then `gpt-6-luna`). Coach, Ellie and Studio all degrade to offline modes without `OPENAI_API_KEY`.
