# Context Map - TaskFlow Developer Workspace

This document outlines the codebase directories, styling rules, setup steps, and environment config variables for TaskFlow.

---

## 1. Directory Structure

```
taskflow/
├── package.json             # Core dependencies (React, Next.js, Zustand)
├── tailwind.config.ts       # Main color themes, typography, and fonts
├── postcss.config.js        # PostCSS build pipelines
├── next.config.js           # Next.js settings
├── src/
│   ├── app/                 # Next.js App Router (layout, pages)
│   │   ├── page.tsx         # Public Landing Page UI
│   │   ├── login/           # Auth login handler and page
│   │   ├── signup/          # Auth signup handler and page
│   │   └── dashboard/       # Main tasks list view
│   ├── components/          # Reusable shared components
│   │   ├── ui/              # Radix UI primitives
│   │   └── dashboard/       # Task card and input forms
│   ├── store/               # Zustand state actions and selectors
│   └── utils/               # Keyboard shortcut listeners
```

---

## 2. Global Styling System

- **Styling Core**: Tailwind CSS.
- **Theme Variables**: Custom Slate & Violet configurations are declared in `src/app/globals.css`.
- **Responsive Layout**: Designed mobile-first. Default dashboard shifts to standard 3-column views on widths $>1024\text{px}$.

---

## 3. Developer Environment Setup

Follow these steps to run TaskFlow locally:

### 1. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 2. Configure Environment variables
Create a `.env.local` file in your project root folder:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` to preview the local environment.

---

## 4. Key Developer Commands
- Run Linting Checks: `npm run lint`
- Build production version: `npm run build`
- Run Vitest Suite: `npm run test`
