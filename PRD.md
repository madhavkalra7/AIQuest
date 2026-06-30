# Product Requirements Document (PRD) — AIQuest

## 1. Document Control & Overview

- **Project Name**: AIQuest (Working Title)
- **Tagline**: Learn AI by Building Real AI.
- **Document Version**: 1.0
- **Author**: Product Management Team

---

## 2. Executive Summary & Vision

### 2.1 Vision Statement
AIQuest is a gamified, project-based learning platform designed to transform children and teenagers (ages 10–17) from passive consumers of AI into active AI creators and engineers. Instead of watching video lectures or taking static quizzes, students visually architect and deploy production-grade AI systems—ranging from simple custom-prompt chatbots to complex multi-agent orchestrations and Retrieval-Augmented Generation (RAG) applications. Our ultimate objective is to become the "Scratch + Roblox Studio" for the next generation of AI native developers.

### 2.2 Problem Statement
Current AI education platforms focus primarily on passive learning models (watching videos, reading theory, basic prompt engineering, and simple quizzes). While students may complete these courses, they rarely understand how modern production-style AI systems actually operate. There is currently no intuitive, visual, and gamified platform that teaches young learners how to build, debug, and deploy actual AI applications.

### 2.3 Core Product Philosophy
`Learn ──> Build ──> Experiment ──> Share ──> Improve ──> Master`

Every conceptual module enforces an immediate loop: every single lesson results in a deployable, working application.

---

## 3. Target Audience

### 3.1 Primary Audience
- Age 10–17
- Curious learners and students
- AI enthusiasts and coding beginners
- Users of Scratch or robotics students

### 3.2 Secondary Audience
- Schools and coding academies
- Parents
- STEM organizations

---

## 4. User Journey Map
`Landing Page ──> Create Account ──> Create Avatar ──> Meet AI Mentor ──> Choose Learning Path ──> Enter AI World ──> Learn Concept ──> Complete Mission ──> Build Project ──> Publish Project ──> Earn XP ──> Unlock Next World`

---

## 5. Functional Requirements: Learning Worlds & Curriculum

| World | Concepts Covered | Target Projects Built |
| :--- | :--- | :--- |
| **World 1 — Prompt Village** | Prompts, Roles, Instructions, Variables, Context | Story Bot, Joke Generator, Homework Helper |
| **World 2 — Chatbot Forest** | Conversations, System Prompts, Chat History, Personality | AI Friend, Study Buddy, Interview Coach |
| **World 3 — Memory Castle** | AI Memory, Embeddings, Vector Search, Chunking (First RAG Application) | PDF Chat, Notes Assistant, Book Assistant |
| **World 4 — Tool City** | APIs, Tool Calling, Function Calling, MCP Concepts | Weather Bot, Calendar Assistant, Calculator Bot |
| **World 5 — Agent Island** | Planning, Tasks, Goals, Reflection, Loops | Travel Planner, Homework Planner, Shopping Assistant |
| **World 6 — AI Factory** | Multi-Agent Systems, Visualizing Agent Collaboration | Orchestration Simulator: CEO Agent ➔ Developer Agent ➔ Tester Agent ➔ Designer Agent ➔ Customer |
| **World 7 — AI Startup** | Complete Capstone Architecture Showcase | AI Tutor, Educational Medical Assistant, Research Assistant, Coding Assistant, Customer Support Agent |

---

## 6. Core Builder & Workspace Features

### 6.1 Visual Drag-and-Drop Builder Canvas
A node-based visual pipeline using React Flow where components are connected to build logical execution flows:
`User Input ──> Prompt ──> Memory ──> Retriever ──> LLM ──> Tool ──> Logic ──> Output`

- Every block is individually configurable via structured side panel contextual properties.
- Students link blocks visually, press Run, and observe data propagation in real-time.

### 6.2 X-Ray Mode
A deep pedagogical tool revealing the underlying mechanics of every AI execution step:
- Exact prompt used with runtime variables injected.
- Retrieved text context from vector space.
- Memory state search parameters and matching embeddings selected.
- Active tool execution payloads and latency tracking.
- Token usage bars and processing duration metrics.

---

## 7. Gamification & Economy

### 7.1 Experience Point (XP) System
- **+10 XP**: Prompt Improved / Refined
- **+50 XP**: Mission Completed
- **+100 XP**: Published Project to Community Hub
- **+200 XP**: Daily Challenge Completed

### 7.2 Level Tier Progression
`AI Explorer ──> Prompt Wizard ──> Memory Engineer ──> Agent Builder ──> AI Architect ──> AI Master`

### 7.3 Coin Marketplace
In-game currency awarded based on learning tasks, redeemable strictly for non-fiat profile and workspace customization items:
- Robot skins and specialized avatar aesthetics.
- Workspace background themes and visual builder node execution effects.
- AI Companion upgrades and personality kits.

### 7.4 Badges Unlocked
- Prompt Master, RAG Engineer, Agent Builder, Tool Wizard, Community Mentor, Startup Founder.

---

## 8. Community Hub, Collaboration & Safety

### 8.1 Social Layer (Inspired by Scratch + GitHub)
- Every completed project can be published to a global gallery via a single click.
- Students can interact through liking, commenting, and collaborative forking.
- **The Remix Feature**: Allows users to duplicate any project configuration map directly into their canvas playground for immediate iterative exploration.

### 8.2 Dashboards
- **Parent Dashboard**: Visual tracking of learning progress, weekly skill velocity analytics, time-on-platform metrics, and safety insight logs.
- **Teacher Dashboard**: Classroom workspace creation, structured assignments provisioning, direct tracking of project submissions, and sandbox competitions setup.

### 8.3 Embedded AI Safety & Ethics Guardrails
- Automated toxic-content filtering APIs operating on inputs and outputs.
- Integrated curriculum units teaching responsible prompting, model hallucinations, deepfakes, copyright management, data privacy, and implicit bias awareness.

---

## 9. Technical Architecture & MVP Implementation

### 9.1 Core Technology Stack
- **Frontend**: Next.js, React, Tailwind CSS, React Flow (visual canvas), Phaser (gamified map layouts).
- **Backend**: FastAPI or NestJS utilizing asynchronous WebSockets for real-time response streaming.
- **Database & Storage**: PostgreSQL for relational data, Redis for sessions, S3-compatible object storage.
- **Vector Search Layer**: Qdrant, Pinecone, or Weaviate for student RAG isolation.
- **Authentication**: Clerk or Firebase with parental permission validation workflows.
- **Inference Gateways**: OpenAI, Anthropic, and Google Gemini with proxy-level cost caps.

### 9.2 Implementation Phases
- **Phase 1 (Weeks 1–10)**: Authentication infrastructure, basic user dashboard, AI Mentor core, Prompt Village layout, Canvas Visual Builder base, Prompt Playground, and basic XP tracking.
- **Phase 2**: RAG engine integration, localized file ingestion (PDF Chat), Tool Calling interfaces, AI Memory expansion blocks, Daily Challenges matrix, and shared leaderboards.
- **Phase 3**: Autonomous AI Agents, Multi-Agent builder mechanics, complete Social Commons (Remixing architecture), Parent administrative portal, and Teacher classroom dashboards.

---

## 10. Success Metrics

- **Learning Efficiency**: Achieve an 80% module completion rate; maintain an average session length >25 minutes; confirm at least 5 deployment projects built per user in 30 days.
- **Engagement & Growth**: Focus metrics on Daily Active Users (DAU), Weekly Retention rates, total count of Projects Published, and Community Remix volume.
- **Business Metrics**: Track active institutional school partnerships, paid premium classroom adoptions, and monthly recurring revenue (MRR) health.
