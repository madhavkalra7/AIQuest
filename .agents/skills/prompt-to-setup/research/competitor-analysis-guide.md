# Competitor Analysis & Layout Research Guide

Before designing any custom web application, performing quick research on competitor styling, user flow, and design elements helps align the visual theme with audience expectations.

---

## Step 1: Query Strategy
Use `search_web` to search for top players or open-source alternatives in your target space.
- *For B2B SaaS:* `top developer workflow monitoring tools 2026` or `alternative to linear app dashboard layout`
- *For Consumer Apps:* `modern minimalist personal finance apps landing page`

---

## Step 2: Key Dimensions to Analyze

Use the table structure below to organize research findings:

| Competitor Name | Main Hero Value Prop (H1) | Primary Color Scheme | Navigation layout (Sticky, simple, double rows) | Core CTA Placement & Wording | Key Differentiation / Custom Feature |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Linear** | "Linear is a better way to build software" | Dark theme, slate/zinc, subtle purple glow accents | Sticky glass Navbar, logo left, actions right | "Sign up for free" (Hero & Navbar) | Extreme speed, shortcut-driven interface |
| **Vercel** | "Your complete platform for the web" | Strict black & white, bold contrast, minimal gray borders | Double-layer sticky nav with project dropdowns | "Start Deploying" (Hero) | Instant deployment visual previews, serverless focus |
| **Tailwind UI** | "Beautiful UI components, crafted by creators" | Slate background, vibrant Indigo and Emerald accents | Clean minimal links, white cards | "Browse Templates" (Hero) | High-density visual components ready to copy |

---

## Step 3: Extracting Visual Patterns & Design System Cues

During your review of modern SaaS or web apps, look for:
1. **Grid Density**: Are features laid out in dense 3-column structures, large alternating showcase blocks, or asymmetrical grids (Bento Grid)?
2. **Glassmorphism Levels**: Are backgrounds solid, or translucent with a blur filter (`backdrop-filter: blur(x)`) and light border-line borders?
3. **Animations**: Are there floating elements, gradient animations, active border-glowing gradients, or interactive hover micro-states?
4. **Auth Flow**: Do they use clean centered cards, side-by-side full page splits (left side brand image/testimonial, right side input form), or modals?

---

## Step 4: Applying Findings to design.md
Translate your research notes into your layout blocks:
- If competitors successfully use Bento Grids for showing dashboards, outline a Bento Grid section in your `design.md`.
- Select your palette name and accent styling rules (e.g. "Indigo theme with purple glassmorphism glows") based on the research.
