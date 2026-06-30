# prompt-to-setup Reference Guide

This reference guide provides deep-dive instructions for each stage of the `prompt-to-setup` workflow.

---

## Workflow Details

### 1. Project Idea
- Prompt the user to describe their vision, core problems solved, target audience, and any unique value propositions.
- Document this initial concept cleanly in memory or a scratchpad before moving forward.

### 2. Clarifying Questions
- Formulate 3 to 5 targeted, high-impact clarifying questions.
- Address scope boundaries, key technical requirements (e.g. mobile responsiveness, single-page app vs. multi-page), and critical user actions.

### 3. Theme Selection
- Select colors and design style (e.g., modern dark mode, clean minimal slate, vibrant emerald, professional corporate indigo).
- Confirm the color scheme name (e.g., slate/zinc/emerald) and dark/light preference.

### 4. Upload design.md files
- Ask the user if they have existing `design.md` files containing layouts or design specs.
- If they do, read them. If they do not, collaborate with the user to outline a mock `design.md` containing layout blocks.

### 5. Choose Component Library
- Select a component library tailored to the tech stack (e.g., shadcn/ui, Radix UI, Headless UI, DaisyUI, or pure CSS components).
- Ensure the selected library matches the developer workflow.

### 6. Choose Icon Library
- Select an icon library (e.g., Lucide React, Heroicons, FontAwesome, or Radix Icons) to maintain visual consistency.

### 7. Research Competitors
- Use `search_web` to research popular competitors or similar products.
- Identify common design layout elements, sections, and call-to-actions (CTAs) used by leaders in this space.

### 8. Generate Design System
- Formulate the design tokens.
- Generate styling configuration files (e.g. `tailwind.config.js` or a comprehensive custom CSS root variables file `global.css` / `index.css`).

### 9. Generate PRD
- Generate a product requirements document (`PRD.md`) containing:
  - Product Goals & Vision
  - Target Audience & User Personas
  - Functional Requirements Checklist
  - Technical Stack & Architecture
  - Out of Scope / Post-MVP features

### 10. Generate Landing Page
- Build a beautiful, production-grade landing page with a hero section, feature grid, testimonials/social proof, pricing (if applicable), and a clear CTA footer.
- Follow rich aesthetics guidelines: custom colors, micro-animations, premium typography, and fully responsive layouts.

### 11. Generate Login Page
- Build a sleek, modern login page with validation logic, styling aligned with the design system, and error-handling visuals.

### 12. Generate Signup Page
- Build a corresponding registration page with basic input fields, validation, and a seamless transition link back to the login page.

### 13. Export Context
- Generate a `CONTEXT.md` file in the root folder documenting the generated app's structure, files, dependencies, styling system, and startup/build instructions.
