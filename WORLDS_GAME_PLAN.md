# AIQuest — Worlds 3–6 Game Design & Implementation Plan

> Goal: Worlds 1–2 use the n8n-style node builder. Worlds 3–6 each get a **unique,
> high-quality game mechanic** that makes one AI concept *physically feel*
> intuitive for ages 10–12. Games are **hybrid**: a deterministic engine owns
> scoring, correctness and kid-safety, while a **real LLM is used wherever it makes
> the learning authentic** (real generation, real hallucination, real tool reasoning).
> Backend already ships an LLM gateway (`server/src/ws/compiler.ts`: OpenAI + Groq +
> Gemini, streaming) — we reuse it, we don't rebuild.

---

## 1. Guiding Principles

1. **One World = One Concept = One Signature Mechanic.** No repeated interactions.
2. **Show, don't tell.** Abstract ideas (embeddings, agent loops) become spatial /
   visual / physical actions the kid performs.
3. **Deep but age-tuned.** Real mechanics (similarity, tool routing, plan-act-observe,
   orchestration) — but wrapped in playful metaphors.
4. **Shared engine, swappable mechanic.** All games run inside one host shell
   (mentor, objectives, XP, X-Ray) so we build the frame once.
5. **Hybrid brain (LLM + deterministic).** A deterministic engine owns *scoring,
   objectives, and safety* (must be reliable & free to run repeatedly). A **real LLM**
   is layered in wherever it makes the concept feel real — actual generation, actual
   hallucination when context is missing, actual tool-choice reasoning. Rule of thumb:
   **LLM for the "wow/authentic" moment, deterministic for the "did they win" check.**

---

## 1b. Two Non-Negotiables (added per feedback)

**A) Har game ka UI/visual language BILKUL alag hoga.** Sirf mechanic nahi — layout,
color mood, camera/perspective, controls, sound feel bhi different. Ek hi shell repeat
nahi lagna chahiye. Only the *thin* frame (top XP bar + mentor bubble + X-Ray toggle) is
shared; the play area is 100% bespoke per world. Distinct identity table:

| World | Perspective / Layout | Color mood | Primary interaction | Signature motion |
| :-- | :-- | :-- | :-- | :-- |
| 3 Librarian | Top-down 2D "meaning map" canvas | Warm amber/parchment, magical | Drag cards onto a spatial field | Glowing retrieval beams snap to nearest |
| 4 Tool City | Side-view robot + utility belt HUD | Neon cyan/industrial city | Wire question→tool, plug connectors | Robot arm swaps tools, reasoning ticker |
| 5 Maze Island | Isometric grid island, "god view" | Green/earthy, adventure | Set goal & rules, then press Run (hands-off) | Robot walks + live thought bubbles + reflect |
| 6 Assembly Line | Horizontal conveyor, factory floor | Steel/orange, mechanical | Arrange agent stations in order | Task-crate rides belt, morphs at each station |

**B) Har game ke andar ek "Concept Clarity" layer hoga** (learning guarantee), taaki
bacha sirf jeet ke aage na badhe. Ye 5 elements har game mein honge:
1. **Aha-hook** — game start pe ek chhota "AI yeh akela nahi kar sakta" moment (before).
2. **Guided discovery** — mentor pehli baar concept ko action se banwata hai, lecture se nahi.
3. **Cause→effect feedback** — har action pe X-Ray turant dikhaye *kyun* sahi/galat hua.
4. **Concept Check (micro)** — mission ke beech 1 chhota "why" sawaal (MCQ/predict),
   galat pe game khud dikhata hai answer (retry, no punishment).
5. **"Ab tum jaante ho" recap** — win pe ek 1-line plain-language takeaway + real-world
   example (e.g. "Isi tarah ChatGPT tumhari PDF padhta hai").

Ye layer `GameHost` mein hooks ke roop mein banega par content har game apna dega.

---

## 2. The Four Games (high-level design)

### 🌲 World 3 — Memory Castle → "The Librarian" (RAG / Embeddings / Similarity)
- **Metaphor:** A magic library. The kid is the Keeper who files knowledge cards
  onto a 2D **Meaning Map** (vector space). Cards with similar meaning cluster together.
- **Core loop:** Drag knowledge cards onto the map → a question card appears → it
  glows and shoots **retrieval beams** to the nearest cards → those cards feed the
  answer. Kid sees "close = similar meaning."
- **Learning:** embeddings = location of meaning; chunking; top-k retrieval; why RAG
  stops the AI from making things up.
- **Scripted brain:** each card has hidden 2D coordinates (pre-authored per quest).
  Retrieval = nearest-neighbour by distance. No embeddings model needed.
- **Win condition:** place cards so the right answer's sources are the top-k nearest.
- **Missions:** PDF Chat → Notes Assistant → Book Assistant (increasing card counts).

### 🏙️ World 4 — Tool City → "Robot Repair / Tool Wiring" (Tool Calling / APIs)
- **Metaphor:** The AI robot has a **utility belt** of tools (weather, calculator,
  clock, search). It can't answer live/factual questions alone — it must pick a tool.
- **Core loop:** A question arrives → kid decides *which tool* the AI should call and
  wires it → a visible reasoning trace ("I need today's weather → call Weather tool")
  plays → right tool = success animation, wrong/none = funny fail.
- **Learning:** LLMs don't know live facts (date, weather, math precisely); tools give
  them "hands"; function-calling intuition; argument passing.
- **Scripted brain:** each question maps to a required tool + mock tool output table.
- **Win condition:** route each question to its correct tool; handle a multi-tool one.
- **Missions:** Weather Bot → Calculator Bot → Calendar Assistant.

### 🏔️ World 5 — Agent Island → "The Maze Planner" (Agents / Planning / Loops / Reflection)
- **Metaphor:** A robot on a grid island must reach a goal. The kid does **not** move
  it directly — they give it a **goal + allowed actions**, and the robot runs its own
  **Plan → Act → Observe → Re-plan** loop, with visible thought bubbles.
- **Core loop:** Kid sets goal & picks tools/rules → press Run → agent steps through
  the loop live; on a dead-end it **reflects** and changes plan.
- **Learning:** agent loop (Thought→Action→Observation), why planning beats a single
  prompt, loops & reflection, goals vs step-by-step commands.
- **Scripted brain:** a tiny deterministic pathfinder that "narrates" its reasoning;
  kid's setup (which tools/rules enabled) changes whether it can solve the maze.
- **Win condition:** configure the agent so it reaches the goal within a step budget.
- **Missions:** Homework Planner → Shopping Assistant → Travel Planner (harder mazes).

### 🏭 World 6 — AI Factory → "The Assembly Line" (Multi-Agent Orchestration)
- **Metaphor:** A factory conveyor belt. Specialist agents (CEO → Coder → Tester →
  Designer) must be placed in the **right order**. A task-crate rides the belt; each
  agent transforms it. Wrong order → the product breaks.
- **Core loop:** Kid arranges agents on the belt → a task enters → watch it flow and
  get transformed at each station → final product judged good/broken.
- **Learning:** multi-agent collaboration, output-of-one = input-of-next, orchestration
  & handoffs, specialization.
- **Scripted brain:** each agent is a pure transform function on the task object; the
  correct pipeline ordering is pre-defined; belt animates each transform.
- **Win condition:** produce a valid final product; bonus for optimal ordering.
- **Missions:** 2-agent → 3-agent → full CEO→Coder→Tester→Designer→Customer chain.

*(World 7 — AI Startup capstone: kid mixes any prior mechanic to ship a mini-product.
Out of scope for this phase; keep locked.)*

---

## 2b. Per-Game Learning Guarantee & Interaction Depth

For each game: the **Aha-hook** (before), the **Concept Check** (mid-mission "why"),
the **Recap** (after), and why it's **deep, not a 1–2 button toy**.

### World 3 — Librarian
- **Aha-hook:** Ask the AI a question with an empty library → it makes up a wrong answer
  (hallucination). "It needs to *read* first."
- **Concept Check:** Show 2 cards, ask "which is closer in *meaning* to the question?" —
  reveals distance = similarity, not word-matching.
- **Recap:** "AI turns meaning into a place on a map; it fetches the closest notes. That's
  how ChatGPT reads your PDF."
- **Depth:** place & cluster many cards, tune top-k, handle a trap card (similar words but
  wrong meaning), see precision/recall visually. Multiple decisions, not one click.

### World 4 — Tool City
- **Aha-hook:** Ask "What's the weather right now?" → robot alone answers with a stale guess
  → fail. "It has no live senses."
- **Concept Check:** Given a question, predict "brain-only or needs a tool?" before wiring.
- **Recap:** "AIs call tools for anything live or exact — weather, math, calendar. This is
  function-calling."
- **Depth:** route several question types, pass correct arguments, chain 2 tools for one
  question, avoid over-calling. Requires reasoning about *when/why*, not just matching.

### World 5 — Maze Island
- **Aha-hook:** Give a single fixed command → robot hits a wall and stops. "One instruction
  isn't a plan."
- **Concept Check:** After a dead-end, ask "should it repeat the same move or re-plan?" —
  teaches the loop & reflection.
- **Recap:** "Agents don't do one step — they Think → Act → Look → Think again until the
  goal is met."
- **Depth:** choose the agent's allowed actions/tools, set the goal, watch and debug the
  loop, enable reflection to escape traps, respect a step budget. Strategy, not a button.

### World 6 — Assembly Line
- **Aha-hook:** Put one generalist agent to do everything → messy broken product. "No single
  worker is good at all jobs."
- **Concept Check:** "If Tester runs *before* Coder, what happens?" predict → see it break.
- **Recap:** "Big AI systems split work across specialist agents; each one's output feeds the
  next. That's orchestration."
- **Depth:** order 4–5 stations, fix a broken pipeline, insert a missing specialist, read the
  crate's changing state at each station. Ordering + debugging, genuinely non-trivial.

---

## 2c. Where the LLM plugs in (per game)

| Game | LLM does (authentic) | Deterministic does (reliable) |
| :-- | :-- | :-- |
| **3 Librarian** | Generates the actual answer from retrieved cards; with **no/ wrong cards it really hallucinates** (the aha-hook is genuine). Optional: embed cards for real similarity. | Retrieval scoring (nearest-k), win check "were the right sources fetched", trap-card placement. Embeddings can be pre-computed offline to stay free. |
| **4 Tool City** | The robot's **real reasoning**: given a question it decides *which tool & arguments* (function-calling) and phrases the answer using the tool result. | Whether the chosen tool was correct, mock tool outputs (weather/calc/clock), win check, over-call detection. |
| **5 Maze Island** | The agent's **think-aloud** each loop step and its **reflection** text when stuck (feels like a real reasoning agent). | Pathfinding, legal moves, step budget, goal check — so the maze is always solvable/fair, not LLM-random. |
| **6 Assembly Line** | Each specialist agent **actually transforms** the task with a role-prompt (Coder writes, Tester critiques, Designer polishes) → kids read real intermediate outputs. | Validity of final product, correct ordering check, "broken pipeline" detection. |

**Cost/safety guardrails (reused/added):** all LLM calls go through the existing
WebSocket gateway; responses pass the platform's toxic-content filter; cache identical
prompts; keep a deterministic **fallback** so a game is fully playable if the LLM key is
missing or a call fails (degrades to scripted text, never blocks progress).

---

## 3. Architecture

### 3.1 Current state
- Routing: `App.tsx` → `/workspace/:projectId` → `WorkspacePage.tsx` (1396 lines,
  hard-wired to React Flow node builder).
- Curriculum: `data/curriculum.ts` — every quest assumes a `starterGraph` (nodes/edges).
- World map + gating: `RetroWorldMap.tsx`, dashboard unlock logic in `DashboardPage.tsx`.

### 3.2 Target state — introduce a Game abstraction
Add a discriminated `kind` to each quest so the workspace picks the right renderer:

```
type QuestKind = 'pipeline' | 'librarian' | 'toolcity' | 'maze' | 'assembly';
```

- **`GameHost`** (new shared shell): renders mentor dialogue, objectives checklist,
  XP/coins bar, X-Ray panel, win-modal. Takes a `mechanic` child.
- **`GameEngine` interface** (per game): `init(config)`, `getState()`,
  `applyAction(action)`, `evaluate() -> {objectivesMet, xrayTrace}`, plus an async
  `think(prompt) -> stream` hook that calls the shared LLM gateway. Deterministic parts
  run locally; `think()` is where the real LLM speaks. If `think()` fails/no key, engine
  falls back to canned text so the game never blocks.
- `WorkspacePage` becomes a thin router: reads quest.kind → mounts
  `PipelineGame` (existing builder, refactored out) | `LibrarianGame` |
  `ToolCityGame` | `MazeGame` | `AssemblyGame`, all inside `GameHost`.

### 3.3 Data model additions (`curriculum.ts`)
Extend `Quest` with an optional per-kind `config` (keep `starterGraph` only for
`pipeline`). Each new game gets its own typed config, e.g.:
- `LibrarianConfig`: `{ cards: {id,text,x,y}[], question, correctSourceIds, topK }`
- `ToolCityConfig`: `{ tools[], rounds: {question, requiredToolId, mockOutput}[] }`
- `MazeConfig`: `{ grid, start, goal, availableTools[], stepBudget, solutionRules }`
- `AssemblyConfig`: `{ agents: {id,name,transform}[], correctOrder, task, validator }`

### 3.4 Shared systems to reuse (don't rebuild)
- **Mentor / RobotCompanion** dialogue system → drive via each game's `mentorScript`.
- **XP / coins / progress** persistence (same as W1–2).
- **X-Ray mode** → each game emits a `xrayTrace` (retrieval beams, tool decision,
  agent thoughts, belt transforms) so the pedagogy panel is consistent.

---

## 4. Build Order (phased, testable increments)

**Phase A — Foundation (unblocks everything)**
1. Refactor existing node builder out of `WorkspacePage` into `PipelineGame`.
2. Create `GameHost` shell + `GameEngine` interface + `QuestKind` routing.
3. Add `kind: 'pipeline'` to W1–2 quests; verify nothing regressed.

**Phase B — World 3 (Librarian / RAG)** ← recommended first new game
4. `LibrarianGame` component (2D meaning map, draggable cards, retrieval beams).
5. Scripted nearest-neighbour engine + X-Ray beams + 3 missions in curriculum.
6. Unlock World 3 on map/dashboard.

**Phase C — World 4 (Tool City)**
7. `ToolCityGame` (utility belt, wiring, reasoning trace) + 3 missions.

**Phase D — World 5 (Maze Planner)**
8. `MazeGame` (grid, agent loop animation, thought bubbles, reflection) + 3 missions.

**Phase E — World 6 (Assembly Line)**
9. `AssemblyGame` (conveyor belt, agent stations, transform animation) + 3 missions.

**Phase F — Polish**
10. Consistent win-modals, sound (reuse `synthAudio.ts`), XP tuning, badges per world.

Each phase ships a fully playable world before moving on.

---

## 5. Open questions to confirm before Phase B
- Visual style: reuse existing neon/retro theme for all games? (assumed yes)
- Difficulty ramp per world: 3 missions each, easy→boss (assumed, matches W1–2)?
- Do we want a lightweight "real LLM" toggle stubbed now, or purely scripted for MVP?

---

## 6. Why this approach wins
- Concept↔mechanic match → far better retention than reading.
- Variety across worlds → kids stay curious and keep unlocking.
- One host + one engine interface → games are cheap to add and easy to test.
- Scripted brains → deterministic, free, demo-ready today; LLM-ready tomorrow.
