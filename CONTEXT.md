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
  - High contrast black-on-white.
  - Core Google Fonts: Archivo Black, Work Sans, Space Mono.

---

## Directory Layout
- `src/`
  - [pages/](file:///Users/pampi/Workstation/kids%20learning/src/pages/)
    - [LandingPage.tsx](file:///Users/pampi/Workstation/kids%20learning/src/pages/LandingPage.tsx): High-fidelity landing page with a live interactive React Flow canvas builder simulation, worlds roadmap, administrative panel insights, and safety boards.
    - [LoginPage.tsx](file:///Users/pampi/Workstation/kids%20learning/src/pages/LoginPage.tsx): Custom form with portal selection chips (Student vs Parent/Teacher) and RawBlock input states.
    - [SignupPage.tsx](file:///Users/pampi/Workstation/kids%20learning/src/pages/SignupPage.tsx): Multi-step enrollment flow configuring user credentials, companion bots, and initial level roadmap paths.
  - [App.tsx](file:///Users/pampi/Workstation/kids%20learning/src/App.tsx): Main router managing routing state and active user session variables.
  - [index.css](file:///Users/pampi/Workstation/kids%20learning/src/index.css): Google Font configuration and brutalist element styles.
  - [main.tsx](file:///Users/pampi/Workstation/kids%20learning/src/main.tsx): App entry point.
- [index.html](file:///Users/pampi/Workstation/kids%20learning/index.html): Document head carrying viewport configuration and SEO tags.
- [tailwind.config.js](file:///Users/pampi/Workstation/kids%20learning/tailwind.config.js): Custom utility map detailing colors, border sizes, spacing, and fonts matching RawBlock specifications.
- [postcss.config.js](file:///Users/pampi/Workstation/kids%20learning/postcss.config.js): PostCSS processors.
- [PRD.md](file:///Users/pampi/Workstation/kids%20learning/PRD.md): Product requirements document.

---

## Project Control Commands

### Dependencies Configuration
To verify and clean setup, execute:
```bash
npm install
```

### Hot-reloading Web Sandbox
To run the local preview server:
```bash
npm run dev
```

### Static Asset compilation
To execute production build validations:
```bash
npm run build
```
