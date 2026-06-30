# prompt-to-setup

<p align="center">
  <img src="assets/logo.jpg" alt="prompt-to-setup logo" width="180" height="180" />
</p>

`prompt-to-setup` is a structured web application bootstrapping skill designed for **Google Antigravity**. It guides developers through a systematic workflow to transform a raw project idea into high-fidelity UI pages (landing, login, signup) and a fully detailed development context.

---

## Installation

You can install this skill in your Antigravity environment with **one command**.

By default, the installer sets up the skill **locally** in the current project workspace under `./.agents/skills/prompt-to-setup`. This makes the skill available to any agents collaborating on this project repository.

### Option 1: Quick Install (via `npx` - Recommended)
To install **locally** in the current project directory, run:
```bash
npx github:pampi/prompt-to-setup
```

To install **globally** (available across all projects on your machine), run:
```bash
npx github:pampi/prompt-to-setup --global
```

If you need to force-overwrite an existing installation, add the `--force` flag:
```bash
npx github:pampi/prompt-to-setup --force
# or globally
npx github:pampi/prompt-to-setup --global --force
```

### Option 2: Quick Install (via `curl` shell script)
To install **locally** in the current directory:
```bash
curl -fsSL https://raw.githubusercontent.com/pampi/prompt-to-setup/main/install.sh | bash
```

To install **globally**:
```bash
curl -fsSL https://raw.githubusercontent.com/pampi/prompt-to-setup/main/install.sh | bash -s -- --global
```

### Option 3: Local Install (from Cloned Repo)
If you have cloned the repository locally, run:
```bash
# Installs locally to CWD
node bin/cli.js
# Or install globally
node bin/cli.js --global
```
or use the shell script:
```bash
# Installs locally to CWD
./install.sh
# Or install globally
./install.sh --global
```

---

## Repository Structure

The project is structured as follows:

```
prompt-to-setup/
├── SKILL.md                 # Core Antigravity skill instructions
├── REFERENCE.md             # Detailed reference guide for each workflow stage
├── LICENSE                  # MIT License
├── README.md                # Project documentation
├── install.sh               # One-command installer script
├── assets/                  # Logos and design assets
├── design/                  # Global styles and styling configurations
├── research/                # Guides for competitor research and analysis
├── templates/               # Starting templates for PRD, layout, and pages
└── examples/                # Example deliverables (PRD, CONTEXT) for reference
```

---

## Workflow Overview

The skill implements a 13-stage sequential checklist:

1. **Project Idea**: Capture the high-level description and target audience.
2. **Clarifying Questions**: Formulate 3-5 high-impact questions to clarify scope.
3. **Theme Selection**: Align on colors (e.g. Slate, Emerald, Indigo) and light/dark preference.
4. **Upload design.md**: Request existing design specs or outline layout blocks.
5. **Choose Component Library**: Tailor components to the tech stack (e.g. shadcn/ui, Radix UI).
6. **Choose Icon Library**: Select standard icons (e.g. Lucide React).
7. **Research Competitors**: Audit competitor landing layouts and visual cues.
8. **Generate Design System**: Establish style tokens, theme config, and global CSS.
9. **Generate PRD**: Create the product requirements document (`PRD.md`).
10. **Generate Landing Page**: Build a beautiful, production-grade landing page.
11. **Generate Login**: Build a sleek, matching login page with validation logic.
12. **Generate Signup**: Build a corresponding registration page.
13. **Export Context**: Generate `CONTEXT.md` detailing the stack, file structure, and setup.

---

## Customizing the Templates

All resources and templates used during the setup process are located under their respective folders:
- Customize starter configurations in `design/tailwind-config-starter.js` or `design/global-styles.css`.
- Update layouts in `templates/` to match your personal web styling standard.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
