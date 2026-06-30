# Product Requirements Document (PRD) - TaskFlow

TaskFlow is a sleek, keyboard-shortcut-friendly personal task manager tailored for developers. It simplifies daily task lists and offers a visual overview of progress using high-density components.

---

## 1. Product Goals & Vision
- **Objective**: Solve developer frustration with bloated, slow task managers by providing a zero-latency, key-shortcutable tasks list.
- **Value Proposition**: Add, organize, and archive daily developers tasks in under 3 seconds using simple keyboard inputs.
- **Target Audience**: Software engineers, remote developers, and terminal lovers.

---

## 2. Target Personas
- **Developer Dan**: Prefers command-line tools. Dan wants to write down tasks fast, classify them (todo, in-progress, done), and navigate using keyboard bindings without picking up the mouse.

---

## 3. Functional Requirements Checklist

### Landing Page (Marketing)
- [x] Hero section containing high-fidelity visual representations of TaskFlow interface.
- [x] Feature highlights grid showing Shortcut Navigation, Offline support, and Developer Context Export.
- [x] "Join Beta" prominent call-to-action button linking to the registration flow.

### Authentication Flow
- [x] Login page featuring validation checks (invalid format, email existence).
- [x] Registration page with name, email, password strength meter, and redirection links.

### Core Dashboard (MVP)
- [ ] Task creation input supporting labels (`#feature`, `#bug`) and priorities (`!1`, `!2`).
- [ ] Task categorization columns (Inbox, Active, Completed).
- [ ] Keyboard commands dashboard drawer (showing active hotkeys).

---

## 4. Tech Stack & Architectural Design
- **Frontend Core**: React 19, TypeScript, Next.js 15 (App Router).
- **Styling**: Tailwind CSS v4, Radix UI primitive layout utilities.
- **State Management**: Zustand lightweight store.
- **Database / Auth**: Supabase Auth + PostgreSQL backend database.

---

## 5. Out of Scope (Future Phases)
- Multi-member team workspace sharing.
- GitHub issues bidirectional syncing.
- Detailed quarterly productivity reports.
