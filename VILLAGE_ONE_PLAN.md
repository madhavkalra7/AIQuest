# Village One — Build Plan (World 1: Prompt Village)

> Scope decided with owner: **Hybrid/new design direction**, **full guided World 1** (lesson map + 3 projects, missions, XP gating, X‑Ray teaching), **full asset manifest**.
>
> This plan builds on what already exists. It does **not** throw away the working React Flow canvas, the Gemini WebSocket compiler, or the auth/guest fallback. It wraps them in a *guided, structured* Prompt Village experience and adds the missing Worlds/Lessons/Quests data layer.

---

## 0. Current state (baseline we build on)

| Layer | Exists & works | Missing for Village One |
| :--- | :--- | :--- |
| Canvas | React Flow with `input`/`prompt`/`llm` nodes, drag/connect/edit, MiniMap, save (`WorkspacePage.tsx`) | `output` node type as real node; guided/locked layouts; per-node structured config (not just a free-text `label`) |
| Execution | `ws/compiler.ts` streams Gemini 1.5 Flash → `token`/`log`/`xray`/`profile_update`; sim fallback | Compiler reads nodes by fuzzy `label.includes()` — needs typed node data; real X‑Ray payload (prompt shown, tokens, latency) |
| Progression | `User.xp/coins/level` persist; level thresholds in compiler | No Worlds/Lessons/Quests/mission completion/badges persistence |
| Content | 7 worlds hardcoded as marketing cards in `LandingPage.tsx` | No lesson content, no mission definitions, no project templates as data |
| Design | Brutalist Cyberpunk Arcade in `index.css` + `tailwind.config.js` (0px radius, border-weight hierarchy, neon) | Too harsh/cold for ages 10–13; needs a warmer "hybrid" layer |

**Key architectural gap:** nodes currently carry only `data.label` (a string). The compiler guesses roles from that string. Village One needs **typed, structured node data** so lessons can validate a build ("did the student put a role in the prompt node?") and so X‑Ray can show real internals.

---

## 1. Design direction — "Neon Village" (hybrid)

Keep the Brutalist Cyberpunk Arcade **bones** (crisp borders, high contrast, mono accents, snappy <100ms transitions) but add a **warm, playful village layer** so it reads as a friendly game for a 10‑year‑old, not a hacker terminal.

### 1.1 What we keep
- Border-weight hierarchy (`border-1/3/5`), `borderRadius: none` on structural chrome, neon accent palette (`neon-purple #9d4edd`, `cyber-cyan #00f0ff`, `lime-green #39ff14`, `hot-pink #ff007f`), fonts (`Archivo Black` / `Work Sans` / `Space Mono`).

### 1.2 What we add (the "village warmth" layer)
- **Rounded play surfaces:** cards, mascot bubbles, XP pills, lesson tiles get `borderRadius: 12px` (a new token `radius-play`) while structural chrome (headers, panels, canvas frame) stays 0px. Contrast between sharp frame + rounded content = the hybrid signature.
- **Warm secondary palette** (new tokens): `village-sun #ffd23f`, `village-sky #4cc9f0`, `village-grass #57cc99`, `village-clay #ff9770`, `parchment #fff4e0`. Used for map, mascot, reward moments — never for the code/X‑Ray surfaces (those stay neon-on-black).
- **Two moods, one system:** *Map/Lesson/Reward* screens = warm parchment + village palette. *Workspace/X‑Ray* screens = the existing dark neon terminal. The transition between "learning in the village" and "building at the workbench" is intentional.
- **Mascot-forward:** `RobotCompanion` (already 3 moods) becomes the guide — speech bubbles carry every instruction. Add moods: `thinking`, `celebrate`, `oops`, `pointing`.
- **Motion:** confetti/coin-burst on reward, node "pulse" when data flows during a run, mascot bob. All ≤ 300ms, respects `prefers-reduced-motion`.

### 1.3 Deliverable
- New file `frontend/src/styles/village.css` (or extend `index.css`) + tokens in `tailwind.config.js` (`radius-play`, warm palette).
- **Reconcile the docs:** rewrite `Design.md` as "Neon Village" (retire the stale "Purple Stream"), and note it in `CONTEXT.md`. AGENTS.md says "use Design.md as reference," so Design.md must reflect reality before any UI work.

---

## 2. The guided Village One experience (flow)

### 2.1 Top-level flow
```
Dashboard ──▶ Enter Prompt Village (map)
   │
   ▼
Village Map (5 stops on a path)
   ├─ Stop 1: Lesson "What is a Prompt?"        (concept + mascot)
   ├─ Stop 2: Project A — Story Bot             (guided build → run → reward → publish)
   ├─ Stop 3: Project B — Joke Generator        (guided build, less scaffolding)
   ├─ Stop 4: Project C — Homework Helper       (more freedom, variables + roles)
   └─ Stop 5: Village Boss — "Prompt Master" challenge (unlocks World 2)
```
Each stop is **locked** until the previous is complete. Completing all 5 awards the **Prompt Master badge** and unlocks World 2 on the `RetroWorldMap`.

### 2.2 The per-project mission loop (the core teaching unit)
Mirrors the PRD philosophy `Learn → Build → Experiment → Share → Improve → Master`:

```
[BRIEF]      Mascot explains the goal + shows the target output.        (warm screen)
   ▼
[TEACH]      1–3 micro-concept cards (role, instruction, variable...).   (warm screen)
   ▼
[BUILD]      Enter Workspace with a PRE-SEEDED, partially-locked graph.  (dark workspace)
             Mission checklist in the sidebar. Mascot hints on stuck.
   ▼
[RUN]        Run Pipeline → Gemini streams output + X-Ray reveals the
             real prompt/tokens/latency. "Experiment": edit & re-run.
   ▼
[VALIDATE]   Mission checker verifies the graph meets objectives
             (e.g. prompt node has a role + instruction; output connected).
   ▼
[REWARD]     +XP, +coins, confetti, mascot celebrate. Badge if milestone. (warm screen)
   ▼
[PUBLISH]    One-click "Share to Village Gallery" (+100 XP).  (optional per project)
```

### 2.3 The three projects (progressive scaffolding — "fading guidance")

| # | Project | New concept taught | Starter graph (pre-seeded) | Mission objectives (validated) | What the kid changes |
| :- | :- | :- | :- | :- | :- |
| A | **Story Bot** | Prompt = instruction | `input → prompt → llm → output`, all placed, edges drawn; only Prompt node editable | Prompt node contains an instruction; run succeeds; output non-empty | Writes the story instruction, picks a topic |
| B | **Joke Generator** | Roles / persona | `input → prompt → llm → output`; Prompt empty, one edge missing | Prompt has a **role** ("You are a silly comedian"); student draws the missing edge | Adds a role, connects LLM→Output |
| C | **Homework Helper** | Variables + context | Only `input` + `llm` seeded; student adds Prompt + Output nodes | Graph has all 4 node types; prompt uses a `{{variable}}`; role present | Builds half the graph, uses a variable placeholder |

"Fading guidance" = each project removes one layer of scaffolding, so by the Boss challenge the student builds a prompt pipeline from an empty canvas.

### 2.4 The Village Boss (Stop 5)
Empty canvas + a rubric: "Build a bot that takes a kid's mood and writes an encouraging message in a chosen character's voice." Must use input + prompt(role + instruction + variable) + llm + output. Passing = Prompt Master badge + World 2 unlock.

---

## 3. System design

### 3.1 Content model — lessons/projects as **data, not code**
Village One content ships as versioned JSON so designers/teachers can edit without touching React. Store under `frontend/src/content/worlds/world-01-prompt-village.json` (and later serve from backend).

```jsonc
// world-01-prompt-village.json  (shape)
{
  "worldId": "world-01",
  "slug": "prompt-village",
  "title": "Prompt Village",
  "theme": "village",                 // drives warm palette
  "unlockRequirement": null,          // first world, always open
  "badge": "prompt-master",
  "stops": [
    {
      "id": "w1-s1",
      "kind": "lesson",
      "title": "What is a Prompt?",
      "concepts": [
        { "id": "c-instruction", "title": "An instruction", "body": "...", "mascotMood": "pointing" }
      ],
      "xp": 20
    },
    {
      "id": "w1-s2",
      "kind": "project",
      "projectTemplate": "story-bot",
      "title": "Story Bot",
      "brief": "Build a bot that writes a short story.",
      "xp": 50, "coins": 15,
      "starterGraph": { "nodes": [ /* typed nodes, some locked */ ], "edges": [ ... ] },
      "objectives": [
        { "id": "o1", "type": "nodeHasField", "nodeType": "prompt", "field": "instruction", "min": 1,
          "hint": "Tell the bot what kind of story to write." },
        { "id": "o2", "type": "runSucceeded" },
        { "id": "o3", "type": "outputNonEmpty" }
      ],
      "publishable": true
    }
    // ... s3 joke-generator, s4 homework-helper, s5 boss
  ]
}
```

**Objective checker types** (client-side validators, extensible):
`nodeExists`, `nodeHasField`, `edgeExists`, `graphHasNodeTypes`, `promptHasRole`, `promptHasVariable`, `runSucceeded`, `outputNonEmpty`. Each returns `{passed, hint}` → drives the sidebar checklist + mascot hints.

### 3.2 Typed node data (the key refactor)
Replace the free-text `label`-only node with structured `data`, while keeping `label` for display/back-compat.

```ts
// shared node data shapes
type InputNodeData  = { label: string; value: string; variables?: Record<string,string> };
type PromptNodeData = { label: string; role?: string; instruction: string; template?: string };
type LlmNodeData    = { label: string; model: 'gemini-1.5-flash'; temperature: number };
type OutputNodeData = { label: string; lastOutput?: string };
```
- Workspace sidebar becomes **contextual** (PRD §6.1): selecting a Prompt node shows Role + Instruction fields, not one textarea. Selecting Input shows a value + variable table.
- **Node locking:** add `data.locked: boolean` and `data.hint` so guided projects can freeze parts of the graph. Locked nodes render dimmed, non-editable.
- Add the real **`output` node type** to the Workspace palette (it exists in the landing demo only today).

### 3.3 Backend / data (MongoDB + Express + WS)
New Mongoose models + routes (extend, don't rewrite):

```
models/World.ts          (optional; content can stay client-side v1) — worldId, slug, badge
models/Progress.ts       userId, worldId, stopId, status: locked|available|completed,
                         objectivesPassed:[string], score, completedAt
models/Badge.ts          (activate the existing stub) userId, badgeId, awardedAt
```

New REST endpoints (mirror existing `projects.ts` style, Clerk-guarded + guest-safe):
```
GET  /api/worlds/:slug            → world content (v1: serve the JSON)
GET  /api/progress                → current user's stop statuses
POST /api/progress/complete       → { worldId, stopId, objectivesPassed, score } → unlock next, award XP/coins/badge
GET  /api/gallery?world=world-01  → published projects (feeds real leaderboard/gallery)
POST /api/projects/:id/publish    → mark published (+100 XP)
```

**Compiler upgrade (`ws/compiler.ts`):** stop guessing roles from `label.includes()`. Read typed data:
```ts
const prompt = nodes.find(n => n.type === 'prompt')?.data as PromptNodeData;
const input  = nodes.find(n => n.type === 'input')?.data as InputNodeData;
const finalPrompt = [prompt.role, prompt.instruction, `Input: ${input.value}`].filter(Boolean).join('\n');
```
Then emit a **real X‑Ray payload** so the teaching tool isn't fake:
```jsonc
{ "type": "xray", "stats": {
   "promptSent": "You are a silly comedian\nWrite a joke\nInput: cats",  // the actual prompt
   "model": "gemini-1.5-flash", "temperature": 0.7,
   "latency": "812ms", "tokensIn": 14, "tokensOut": 63, "status": "SUCCESS" } }
```
Keep the sim fallback for guest/no-key. Keep XP/coins increment, but move the amount server-side per objective (don't hardcode +10).

### 3.4 Frontend architecture (new + changed)
```
frontend/src/
  content/worlds/world-01-prompt-village.json     NEW  (lesson/project data)
  content/loadWorld.ts                            NEW  (fetch or import world data)
  pages/
    VillagePage.tsx                               NEW  (World 1 map: 5 stops on a path, lock states)
    LessonPage.tsx                                NEW  (concept cards + mascot, warm theme)
    WorkspacePage.tsx                             EDIT (mission mode: checklist, locked nodes, contextual panels, output node, real X-Ray)
    DashboardPage.tsx                             EDIT ("Enter Prompt Village" CTA, progress ring)
  components/
    MissionChecklist.tsx                          NEW  (objective list w/ pass/fail + hints)
    MascotBubble.tsx                              NEW  (RobotCompanion + speech bubble)
    RewardModal.tsx                               NEW  (XP/coins/confetti/badge)
    NodePanels/{InputPanel,PromptPanel,LlmPanel,OutputPanel}.tsx  NEW (contextual config)
    RobotCompanion.tsx                            EDIT (+thinking/celebrate/oops/pointing moods)
  lib/objectives.ts                               NEW  (objective checker functions)
  context/ProgressContext.tsx                     NEW  (stop statuses; guest=localStorage, auth=API)
```
Routing: `App.tsx` gains `village` and `lesson` pages alongside existing `dashboard`/`workspace`. Progress lives in `ProgressContext` with the same guest/Clerk dual-path already used for projects (localStorage keys `aiquest_progress_*`).

### 3.5 Progression & economy wiring (PRD §7)
- XP per objective/stop comes from content JSON (`stop.xp`), applied server-side on `/api/progress/complete` (guest: localStorage).
- Level thresholds already exist (50/150/300); keep, but source from a shared constant used by both compiler and progress route (remove duplication).
- Badge: award `prompt-master` when all 5 stops complete → unlock World 2 in `RetroWorldMap` (drive its lock state from `ProgressContext`).
- Publish = +100 XP (PRD §7.1), feeds the real gallery/leaderboard (retire the hardcoded leaderboard in `LandingPage.tsx`).

---

## 4. Asset manifest (full)

Legend — **Source:** `GEN` = generate (AI/SVG/code), `PROC` = procure (licensed pack), `COPY` = written content.

### 4.1 Map & environment (theme: warm village)
| Asset | Format | Source | Notes |
| :- | :- | :- | :- |
| Village map background | SVG (extend `RetroWorldMap`) | GEN | Winding path, 5 stop markers, parchment sky, sun `#ffd23f` |
| Stop markers ×5 (lesson/project/boss) | SVG sprites | GEN | 3 states: locked (grey padlock), available (pulsing), completed (checkmark/flag) |
| Path connectors | SVG stroke, animated dash | GEN | Neon-cyan flow when unlocked |
| Signpost "Prompt Village" | SVG | GEN | Headline font on wooden sign |
| Ambient props (huts, trees, lamp) | SVG | GEN | Non-interactive village dressing |

### 4.2 Mascot / companion (`RobotCompanion` — SVG, code-driven)
| State | Use | Source |
| :- | :- | :- |
| happy, neutral, active (exist) | idle / general | GEN (done) |
| thinking | during run / loading | GEN |
| pointing | teaching a concept | GEN |
| celebrate | reward moment | GEN |
| oops | objective failed / hint | GEN |
| Speech-bubble frame | all mascot dialogue | GEN (component `MascotBubble`) |

### 4.3 Node / builder graphics (dark neon workspace)
| Asset | Format | Source | Notes |
| :- | :- | :- | :- |
| Node icons: input, prompt, llm, output | SVG/Lucide | GEN | input=cyan, prompt=purple, llm=lime, output=hot-pink (match existing) |
| Locked-node overlay | CSS/SVG | GEN | Dim + padlock for guided steps |
| Edge "data flow" pulse | CSS anim | GEN | Dot travels edge during run |
| X‑Ray panel chrome | existing terminal | GEN | Extend to show real prompt text |

### 4.4 Reward / gamification
| Asset | Format | Source |
| :- | :- | :- |
| Prompt Master badge | SVG | GEN |
| XP pill / coin icon | SVG (coin exists in economy) | GEN |
| Confetti + coin-burst | canvas/CSS (e.g. lightweight confetti) | GEN |
| Level-up banner | SVG/CSS | GEN |
| Progress ring (dashboard) | SVG | GEN |

### 4.5 Audio (optional but high-impact for kids; gate behind a mute toggle)
| Sound | Trigger | Source |
| :- | :- | :- |
| Node connect click | edge created | PROC (CC0 SFX pack) |
| Run start / streaming | pipeline run | PROC |
| Success chime | objective/stop complete | PROC |
| Coin/XP ding | reward | PROC |
| Oops buzz | failed check | PROC |
| Ambient village loop (soft) | on map | PROC |

### 4.6 Copy / content (the JSON above)
| File | Content | Source |
| :- | :- | :- |
| `world-01-prompt-village.json` | 1 lesson + 3 projects + boss: briefs, concept cards, objective hints, mascot lines | COPY |
| Micro-concept cards | "What is a prompt / role / variable" — kid-level, ≤2 sentences each | COPY |
| Objective hints | one friendly hint per objective | COPY |
| Starter graphs ×3 | typed nodes/edges JSON per project | COPY/GEN |
| Reward + celebration strings | mascot celebrate lines | COPY |

---

## 5. Build phases & task breakdown

**Phase A — Foundations (unblocks everything)**
1. Typed node data + contextual sidebar panels (`NodePanels/*`), add real `output` node.
2. Design tokens: `radius-play` + warm palette; `village.css`; rewrite `Design.md` → "Neon Village"; note in `CONTEXT.md`.
3. Content schema + `world-01-prompt-village.json` (lesson + Story Bot fully authored) + `loadWorld.ts`.

**Phase B — Guided vertical slice (Story Bot end-to-end)**
4. `VillagePage` map (5 stops, lock states from `ProgressContext`).
5. `LessonPage` (concept cards + `MascotBubble`).
6. Workspace mission mode: `MissionChecklist`, locked nodes, `lib/objectives.ts` validators.
7. `RewardModal` + confetti; wire XP/coins.
8. Backend: `Progress` model + `/api/progress`, `/api/progress/complete`; compiler reads typed data + emits real X‑Ray.

**Phase C — Complete World 1**
9. Author Joke Generator + Homework Helper + Boss (JSON + starter graphs).
10. Badge award + World 2 unlock on `RetroWorldMap`.
11. Publish flow + real gallery/leaderboard (retire hardcoded data).

**Phase D — Polish**
12. Audio + mute toggle, motion polish, `prefers-reduced-motion`, mascot moods.
13. Guest→Clerk progress migration; parent-visible progress (ties to existing `ParentPermission`).

---

## 6. Open risks / decisions to watch
- **Node data migration:** existing saved projects use `label`-only nodes. Add a parser that upgrades old configs to typed data on load (default role/instruction from label).
- **Content authoring load:** the 3 projects + boss copy and starter graphs are the real work in Phase C — budget writing time, keep language at a 10‑year‑old reading level.
- **X‑Ray honesty:** showing the *real* prompt sent to Gemini is the pedagogical core (PRD §6.2) — don't ship the fake sim numbers for authenticated runs.
- **Cost caps:** PRD wants proxy-level cost caps; at minimum rate-limit runs per user server-side before opening to real kids.

---

*Next step after approval: start Phase A — typed node data + `output` node + the `world-01-prompt-village.json` schema, since every later screen depends on them.*
