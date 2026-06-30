# AIQuest Workspace Context

## Tech Stack Overview
- **Build Tool**: Vite
- **UI Framework**: React + TypeScript
- **Styling**: Tailwind CSS + PostCSS
- **Visual Nodes**: React Flow (`@xyflow/react`)
- **Iconography**: Lucide React
- **Design System**: Brutalist RawBlock Design System (as detailed in [Design.md](file:///Users/pampi/Workstation/kids%20learning/Design.md)).
  - Strictly 0px border-radii.
  - No shadows; hierarchy is border weight (1px, 3px, 5px).
  - High contrast black-on-white / cyberpunk dark mode.
  - Core Google Fonts: Archivo Black, Work Sans, Space Mono.

---

## Directory Layout

### [frontend/](file:///Users/pampi/Workstation/kids%20learning/frontend/)
- [src/pages/](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/)
  - [LandingPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/LandingPage.tsx): High-fidelity landing page with a live interactive React Flow canvas builder simulation, worlds roadmap, theme toggle button, and administrative deck.
  - [LoginPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/LoginPage.tsx): Custom form with portal selection chips (Student vs Supervisor) and RawBlock input states.
  - [SignupPage.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/pages/SignupPage.tsx): Multi-step enrollment flow configuring user credentials, companion bots, and initial level roadmap paths.
- [src/components/](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/)
  - [RobotCompanion.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/RobotCompanion.tsx): SVG-based interactive robot avatar.
  - [RetroWorldMap.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/components/RetroWorldMap.tsx): Dynamic SVG map.
- [App.tsx](file:///Users/pampi/Workstation/kids%20learning/frontend/src/App.tsx): Main router managing routing and user sessions.
- [index.css](file:///Users/pampi/Workstation/kids%20learning/frontend/src/index.css): Google Font configuration and brutalist element styles.
- [index.html](file:///Users/pampi/Workstation/kids%20learning/frontend/index.html): Document head carrying viewport configuration and SEO tags.
- [tailwind.config.js](file:///Users/pampi/Workstation/kids%20learning/frontend/tailwind.config.js): Custom utility color map for light and dark themes.

### [server/](file:///Users/pampi/Workstation/kids%20learning/server/)
- [.env](file:///Users/pampi/Workstation/kids%20learning/server/.env): Environment variables containing MongoDB connection URI and secrets.
- [src/models/](file:///Users/pampi/Workstation/kids%20learning/server/src/models/): Mongoose document models mapping users, projects, and parent permissions.
  - [User.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/User.ts)
  - [Project.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/Project.ts)
  - [ParentPermission.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/ParentPermission.ts)
  - [Badge.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/models/Badge.ts)
- [src/routes/](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/)
  - [auth.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/auth.ts): signup, login and session token routes using Mongoose.
  - [projects.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/routes/projects.ts): visual canvas CRUD routes using Mongoose.
- [src/ws/compiler.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/ws/compiler.ts): WebSockets execution compiler using Gemini stream calls.
- [src/index.ts](file:///Users/pampi/Workstation/kids%20learning/server/src/index.ts): Main Express entry point triggering database connection on startup.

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
