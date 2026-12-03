# Modern Space Cosmic

## Overview
Modern Space Cosmic is the design system that AIQuest actually ships. It is a dual-mode (light + dark), gaming-adjacent aesthetic built around a deep cosmic indigo/violet palette with emerald and cyan accents. The mood is a friendly, high-fidelity "cyber arcade" for kids and teens: glassmorphic panels, soft neon glows, animated flow lines on the node canvas, and playful retro flourishes (CRT scanlines, a glitch transition when toggling themes, an infinite marquee). Unlike a pure brutalist or pure streaming UI, it leans on **rounded corners, blur, gradients, and glow** to feel modern and inviting rather than harsh.

> **Reference source of truth:** the concrete tokens live in `frontend/src/index.css` (base styles, CSS variables, `.game-card`/`.game-btn-*` utilities, animations) and `frontend/tailwind.config.js` (color, font, spacing, border scales). When these disagree with this document, the code wins — update this file to match.

> **Known legacy inconsistency:** the quest seed graphs in `frontend/src/data/curriculum.ts` still carry an older neon-brutalist inline palette (`#00f0ff`, `#9d4edd`, `#39ff14`, `Space Mono`, `0px` radius) on their starter nodes. These are data, not chrome, and have not yet been restyled to the tokens below.

## Colors
Defined in `tailwind.config.js` (`theme.extend.colors`) and CSS variables in `index.css`.

### Brand & accents
- **Primary** (#6366F1): Indigo. Primary buttons, node handles, edges, focus rings, active accents.
- **Primary Hover** (#4F46E5): Darker indigo for pressed/hover primary states.
- **Secondary** (#10B981): Emerald. Success, secondary accents, the bottom-right corner tick on game cards.
- **Cyber Cyan** (#06B6D4): Secondary interactive accent; dark-mode links and secondary button color.
- **Hot Pink** (#F43F5E): Link hover and high-energy highlights.
- **Blue** (#3B82F6): Default link color in light mode.

### Semantic
- **Success** (#10B981) · **Warning** (#F59E0B) · **Error** (#EF4444)

### Surfaces (CSS variables, theme-switched)
- **Light mode**: bg `#F8FAFC`, surface `#FFFFFF`, text-primary `#0F172A`, text-secondary `#475569`, border `#CBD5E1`.
- **Dark mode** (default): bg `#0B0F17`, surface `#151E2E`, text-primary `#EFEFF1`, text-secondary `#9CA3AF`, border `#243249`. `dark-slate` `#090D16` is the deepest app-shell background.

Dark mode is the default (`isDark` starts `true` in `App.tsx`); both modes are fully supported and toggled with an animated glitch transition.

## Typography
- **Display / Headline Font**: Inter (weights 400, 600, 700) — loaded from Google Fonts.
- **Body Font**: Inter.
- **Code / Mono Font**: JetBrains Mono (400/700, incl. italics) — used for canvas labels, terminal/console output, XP/coin counters, and the "compiler log" stream.

Type scale (from `index.css` base layer): body 14px/1.5; `h1` 34px/700; `h2` 24px/700; `h3` 18px/600; `h4` 16px/600; `code`/`pre` 15px mono. Uppercase with wide letter-spacing (`0.08em`) is used for button labels and small system/arcade labels to keep the gaming feel.

## Icons
The system uses a custom set of 2D pixel-art icons located in `frontend/public/2dassets/`. Key icons include:

### Navigation & UI
- Theme toggle
- Notification bell
- Settings gear
- Coin stack (currency display)
- XP badges (gold, purple-blue for progress)

### Game Elements
- Robot companion (guide character)
- Spellbook (magic/learning metaphor)
- Campfire (community/gathering point)
- Journal (quest logging)
- Gift icon (rewards)
- Energy icon (power/resource)
- Crown icon (achievements)

### Worlds & Environments
- AI Galaxy (futuristic world)
- Code Canyon (programming world)
- Agent City (multi-agent world)
- Model Mountain (ML models world)
- Prompt Village (basic AI world)
- Logic Forest (reasoning world)

### Decorative Elements
- Path neon lines (1-4 variations for visual flow)
- Portals (dark and magic variants)
- Clouds (large, medium, small for depth)
- Moon icon (theme indicator)

### Guide Character
Located in `frontend/public/guider/`, the guide character "Ellie" has multiple poses:
- First encounter pose
- Telling/explaining pose
- Thinking pose
- Showing/demonstrating pose

Icons are used throughout the dashboard, workspace, and game components to maintain a consistent retro-futuristic aesthetic with a friendly, approachable tone suitable for young learners.

## Elevation
Hierarchy comes from **surface color, blur, border, and glow** rather than heavy drop shadows.
- Base app shell sits on `dark-bg`/`dark-slate`; panels lift to `dark-surface`.
- **Glassmorphic cards** (`.game-card`): translucent fill (`rgba(235,240,255,0.72)` light / `rgba(11,16,28,0.78)` dark), `backdrop-filter: blur(20px)`, a 2px translucent border, and a soft ambient shadow (`0 12px 40px rgba(31,38,135,0.08)`). Each card is decorated with an indigo top-left and emerald bottom-right corner bracket via `::before`/`::after`.
- **Hover** raises the card (`translateY(-3px)`) and intensifies a colored glow (indigo in light, cyan in dark).
- All transitions are short (90ms base; 250–300ms for card/button motion) for a snappy, game-like feel.

## Components
- **Buttons**
  - `.game-btn-primary`: indigo gradient (`135deg, #6366F1 → #4F46E5`), white uppercase bold text (weight 800, `0.08em` tracking), 1px `#818CF8` border, indigo glow shadow. Hover lifts and brightens.
  - `.game-btn-secondary`: translucent surface, cyan (`#0891B2` light / `#06B6D4` dark) text and 2px border; hover fills with the accent and glows.
- **Cards**: use `.game-card` (see Elevation). Rounded 24px radius, corner brackets, blur, hover lift/glow.
- **Node canvas (React Flow)**: handles are 10px indigo (`#6366F1`) dots with a dark ring; edges are 3px indigo strokes. Animated `.neon-flow-line` (dashed, marching `stroke-dashoffset`) conveys data flow. Background is white (light) / `#0B0F17` (dark). Controls are restyled for dark mode.
- **Inputs / property panels**: surface background, 1px `border-color`, indigo focus ring; used for the node property editor and auth forms.
- **LLM provider dropdown**: custom in-node selector on the `llm` node with options OpenAI (`gpt-5.4-mini`, `gpt-6-luna`), Gemini (`gemini-3.5-flash-lite`, `gemini-2.5-flash`), Groq (`qwen3.8-27b`); the selected option shows a check mark and updates the node label.
- **Scrollbars**: thin (8px), pill-shaped (`9999px`) thumbs — `#CBD5E1` light / `#374151` dark, indigo on hover.
- **Navigation / routing**: SPA via `react-router-dom`. Top-level routes: `/` (landing), `/login`, `/signup`, `/dashboard`, `/workspace/:projectId`. The dashboard tabs are **real nested routes** — `/dashboard` (Quest Map), `/dashboard/learn`, `/dashboard/ellie` (Ask Ellie AI tutor), `/dashboard/studio` (AI Game Studio), `/dashboard/leaderboard`, `/dashboard/shop`, `/dashboard/achievements` — and `activeTab` is derived from the URL so deep-links and refreshes keep the correct tab. A persistent theme toggle (in the top bar and auth pages) triggers the glitch transition.

- **Ask Ellie tab** (`AskEllieTab.tsx`): chat column with Ellie's pose reacting to state (wave = listening, thinking, telling = speaking, showing = cited answer, scared = blocked), a live state pill with mic level bars and interim transcript, rose = listening / amber = thinking / cyan = speaking. Right column: "How did Ellie find this?" step panel with emerald/cyan similarity bars and an amber threshold tick.
- **AI Game Studio tab** (`GameStudioTab.tsx`): setup is a two-column layout — left: numbered step cards (1 topic search bar + "Surprise me" + subject-coloured topic cards [Maths indigo / Science emerald / AI cyan], 2 class tiles, 3 length tiles Quick/Normal/Challenge) and a full-width Build button; right: live "Your game" preview with Ellie's speech bubble (class, questions, max XP/coins) and a 3-step "Why the answers are right" card → animated build steps → report card (verified / fixed / rejected / concept stat tiles, teacher answer key) → timed quiz (A–D option tiles, emerald right / rose wrong, streak flame, hint) → results with XP + coins claim.

### Top Navigation Bar
The app shell has a persistent top bar (`<header>`) on the dashboard (and a similarly styled bar on landing/auth pages):
- **Logo**: compact `AIQUEST_` wordmark (indigo→cyan gradient text via `bg-clip-text`) beside a rounded `⚡` badge. Scales down on small screens (`text-lg` → `lg:text-xl`; badge `w-8 h-8` → `lg:w-9 lg:h-9`).
- **Primary tabs** (center, `hidden lg:flex`): Dashboard, Learn, Ask Ellie (`/guider/pose-wave.png` icon), Studio (`icon-spellbook.png`), Leaderboard, Shop, Achievements. All seven tabs **always show their labels** at `lg`+. To fit, spacing steps down on smaller screens: at `lg` (1024–1279) tabs are text-only and the logo shows only its icon; at `xl` tab icons and the wordmark return; the roomy layout (wider tab padding, "Coins"/"XP"/"Guided Tour"/"DISCONNECT" text) starts at `min-[1700px]`. Below that, the HUD pills show numbers/icons only. Verified free of overlap from 1024 to 2560px. Each is a pill button (`h-8`/`h-9`, tight `px`/`gap`, `rounded-lg`) containing a 2D pixel-art icon inside a soft radial-glow container (`tab_dashboard.png`, `tab_learn.png`, `tab_leaderboard.png`, `tab_shop.png`, `tab_achievements.png` from `public/2dassets/`) plus an uppercase label. The active tab gets an indigo gradient fill + glow. The bar lives in a `flex-1` slot (`justify-center`) between logo and HUD, and each tab navigates to its route.
- **HUD pills** (right, `shrink-0`): coin counter and XP counter (each with its 2D icon), a Guided Tour button (🧭), the theme toggle slider (moon/sun), a notification bell (with a bouncing count badge), and a DISCONNECT button. All pills are `h-8`/`h-9` with tight spacing so the whole row fits one line without overflow. Responsive hiding: Guided Tour hides below `sm`; DISCONNECT shows only a `🔌` icon at `lg` and the full `DISCONNECT` text at `xl`.

### Dashboard Layout
- The left **Student Profile HUD** (companion avatar, live dialogue, level/XP) — including the `// PLAYER IDENTITY` credential card — renders **only on the Dashboard tab**. On Learn / Leaderboard / Shop / Achievements the left column is hidden and the main content expands to full width (`lg:col-span-4`).
- The former dashboard footer line (`STREAM COMPILER channels online • system security active`) has been removed.

## Motion & Effects
- **Glitch transition** (`.glitch-active`): a ~1.5s shake + RGB-bar + invert/hue flicker fired when switching light/dark themes.
- **CRT effect** (`.crt-effect`): scanline + RGB-subpixel overlay for retro screens.
- **Marquee** (`.animate-marquee`): 25s infinite horizontal scroll for ticker strips.
- **Path flow** (`.neon-flow-line`): 1.6s marching-ants animation on canvas edges.
- `framer-motion` is available for component-level animation.

## Spacing
- Base unit: 4px. Named scale in Tailwind: `sp-1` 4, `sp-2` 8, `sp-3` 16, `sp-4` 24, `sp-5` 40, `sp-6` 64, `sp-7` 80, `sp-8` 120.
- Custom border widths: `border-1` 1px, `border-3` 3px, `border-5` 5px (weight-based emphasis retained from the earlier system).

## Border Radius
- Cards / major panels: **24px** (`.game-card`).
- Card corner brackets: 6px.
- Pills, avatars, scrollbar thumbs: **9999px**.
- A `rounded-none` (0px) token still exists for occasional flush/terminal elements, but the system is **rounded by default** — this is the key departure from the previous brutalist direction.

## Do's and Don'ts
- **Do** use indigo `#6366F1` as the signature interactive color, with emerald and cyan as supporting accents.
- **Do** support both light and dark modes; dark is the default but neither is second-class.
- **Do** use glassmorphism (blur + translucency) and soft colored glows for depth instead of hard shadows.
- **Do** use JetBrains Mono for anything "computery" — canvas labels, logs, counters — and Inter for everything else.
- **Do** keep transitions short (≤300ms) and use the arcade effects (glitch, CRT, neon flow) sparingly for delight.
- **Don't** reintroduce strict 0px radii or `box-shadow: none` globally — the system is intentionally rounded and glowy now.
- **Don't** use Archivo Black / Work Sans / Space Mono — those belong to the deprecated brutalist spec.
- **Don't** use the primary indigo for long-form body text; reserve it for interactive and accent elements.
