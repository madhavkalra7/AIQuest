# AIQuest Workspace Context

## Tech Stack Overview
- **Build Tool**: Vite 8
- **UI Framework**: React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + PostCSS (configuration in `tailwind.config.js` imported via `@config` in `index.css`)
- **Authentication**: Clerk (`@clerk/clerk-react` on the frontend, `@clerk/clerk-sdk-node` on the backend) with a guest-mode fallback when no Clerk key is configured
- **Visual Nodes**: React Flow (`@xyflow/react`)
- **Iconography**: Lucide React
- **State Management**: React Context (`AQuestAuthContext.tsx`) for auth/session routing
- **Backend**: Node.js + Express + WebSocket (`ws`) + Mongoose (MongoDB)
- **Design System**: Brutalist RawBlock / Cyberpunk Arcade (implemented in `frontend/src/index.css` and `frontend/tailwind.config.js`)
  - Strict 0px border-radii; `box-shadow: none` globally.
  - Hierarchy is conveyed through border weight (1px, 3px, 5px).
  - High-contrast light mode (black-on-white) and cyberpunk dark mode (`#0b0f19`).
  - Accent palette: neon purple `#9d4edd`, cyber cyan `#00f0ff`, lime green `#39ff14`, hot pink `#ff007f`.
  - Core Google Fonts: Archivo Black, Work Sans, Space Mono.

> **Note on Design.md**: [Design.md](file:///Users/pampi/Workstation/kids%20learning/Design.md) currently documents a "Purple Stream" Twitch-style dark UI system. The active implementation follows the Brutalist Cyberpunk Arcade system described above; the two documents have not yet been reconciled.

---

## Directory Layout

### [frontend/](file:///Users/pampi/Workstation/kids%20learning/frontend/)
- [src/pages/](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/)
  - [LandingPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/LandingPage.tsx): High-fidelity landing page with a live interactive React Flow canvas builder simulation, worlds roadmap, theme toggle button, and administrative deck.
  - [LoginPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/LoginPage.tsx): Custom form with portal selection chips (Student vs Supervisor) and RawBlock input states.
  - [SignupPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/SignupPage.tsx): Multi-step enrollment flow configuring user credentials, companion bots, and initial level roadmap paths.
  - [DashboardPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/DashboardPage.tsx): Student project dashboard listing worlds/quests and launching the workspace.
  - [WorkspacePage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/WorkspacePage.tsx): Visual node editor workspace for the selected project.
- [src/components/](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/)
  - [RobotCompanion.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/RobotCompanion.tsx): SVG-based interactive robot avatar.
  - [RetroWorldMap.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/RetroWorldMap.tsx): Dynamic SVG map.
- [src/context/AQuestAuthContext.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/context/AQuestAuthContext.tsx): Auth context wrapping Clerk authentication with a 2-second timeout fallback to a mock guest session.
- [App.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/App.tsx): Main router managing page state, theme toggle, and active project workspace context.
- [main.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/main.tsx): React root entry point.
- [index.css](file:///Users/pampi/Workstation/kids%20learning/frontend/src/index.css): Google Font configuration, Tailwind v4 directives, brutalist base styles, React Flow overrides, marquee animation, and CRT effect.
- [tailwind.config.js](file:///Users/pampi/Workstation/kids%20learning/frontend/tailwind.config.js): Custom colors, fonts, border widths, and spacing scale.
- [postcss.config.js](file:///Users/pampi/Workstation/kids%20learning/frontend/postcss.config.js): PostCSS plugins (`@tailwindcss/postcss`, `autoprefixer`).
- [index.html](file:///Users/pampi/Workstation/kids%20learning/frontend/index.html): Document head carrying viewport configuration and SEO tags.
- [vite.config.ts](file:///Users/pampi/Workstation/kids%20learning/frontend/vite.config.ts): Vite React plugin configuration.

### [server/](file:///Users/pampi/Workstation/kids%20learning/server/)
- [.env](file:///Users/pampi/Workstation/kids%20learning/server/.env): Environment variables containing MongoDB connection URI (`DATABASE_URL`) and Clerk secrets.
- [src/db.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/db.ts): Mongoose connection bootstrap using `DATABASE_URL`.
- [src/middleware/](file:///Users/pampi/Workstation/kids%20learning/server/src/middleware/): Clerk token verification and route guards.
- [src/models/](file:///Users/pampi/Workstation/kids%20learning/server/src/models/): Mongoose document models mapping users, projects, parent permissions, and badges.
  - [User.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/User.ts)
  - [Project.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/Project.ts)
  - [ParentPermission.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/ParentPermission.ts)
  - [Badge.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/Badge.ts)
- [src/routes/](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/)
  - [auth.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/auth.ts): Clerk user sync and session routes.
  - [projects.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/projects.ts): Visual canvas CRUD routes.
- [src/ws/compiler.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/ws/compiler.ts): WebSocket execution compiler using Gemini stream calls.
- [src/index.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/index.ts): Main Express entry point; connects to MongoDB and mounts REST + WebSocket servers.

---

## Project Control Commands

### Frontend Console
To start the React development client:
```bash
cd frontend
npm install
npm run dev
```

### Backend Console
To start the Node.js Express service:
```bash
cd server
npm install
npm run dev
```

### Environment Requirements
- **Frontend**: `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env` enables Clerk auth; if missing or placeholder, the app falls back to guest mode.
- **Backend**: `DATABASE_URL` (MongoDB) and Clerk secret key(s) in `server/.env` are required.
