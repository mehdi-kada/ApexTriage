# Implementation Plan: ApexTriage — Interactive Industrial Maintenance Expert System (TP 3: Mixed Chaining)

## Goal Description
Build **ApexTriage**, a 100% Next.js (App Router, TypeScript, Tailwind CSS, `@xyflow/react`, Lucide Icons) interactive decision-support and knowledge-representation system for industrial maintenance triage.

Rather than presenting a static "homework worksheet," **ApexTriage** is architected as a genuine, **declarative Mixed-Chaining Expert System & Visual Reasoning Workbench** applied to the TP 3 Industrial Maintenance domain. Every deduction, sub-goal tree node, negative proof, strategy benchmark metric, and epistemic boundary check is dynamically computed by a generic inference engine—naturally fulfilling all theoretical and practical dimensions of the **TP 3 — Chaînage mixte** topic while functioning as an authentic industrial diagnostic tool.

---

## User Review Required

> [!IMPORTANT]
> **Framing: Real Expert System vs. Exercise Worksheet**
> Per your instruction that the project *"should satisfy the TP3 Topic and its idea not the exercise itself"*, the UI and engine are designed as a real-world **Industrial Maintenance Triage Console & Knowledge Engine**:
> - **Declarative & Dynamic Engine:** Nothing in the inference engine is hardcoded to specific rule IDs. Phase 1 (Immediate Forward Sweep) dynamically identifies depth-1 sensor-abstraction rules whose premises are satisfied by raw observations (such as `R4: abnormal_noise → abnormal_vibration`), enriches the working memory, and hands off to Phase 2 (Goal-Directed Backward Chaining).
> - **Organic Academic Alignment:** Instead of labeling tabs *"Question 12"* or *"Question 17"*, the interface uses authentic expert-system terminology (**Hybrid Execution Trace**, **Sub-Goal Decomposition Tree**, **Negative Proof Inspector**, **Algorithmic Strategy Benchmark**, and **Epistemic & Operational Boundaries**).

> [!IMPORTANT]
> **Strict Aesthetic Direction: Space-Based Design (Zero Glow, Zero Card/Container Soup)**
> Per your design requirement, the entire interface will strictly follow a **Space-Based / Swiss Architectural Design System**:
> - **No Glowing Effects:** Zero `box-shadow` glows, zero neon drop-shadows, zero blurred background blobs, and zero pulsing radial auras.
> - **No Container-in-Container Clutter:** Avoid wrapping toggles, metrics, trace steps, or explanations inside nested rounded cards (`rounded-xl border bg-card p-4`).
> - **Spatial Hierarchy & Architectural Hairlines:** Visual grouping is achieved through **generous negative space**, **typographic rhythm** (sans-serif UI + tabular monospace for rule indices and metrics), **alignment**, and **single-pixel full-bleed structural hairlines** (`1px solid` dividers) over a unified matte canvas.

---

## Phased Execution Roadmap

```mermaid
flowchart LR
    P1["Phase 1\nFoundation & Space-Based\nDesign System"] --> P2["Phase 2\nDomain Knowledge Base\n& Bilingual Layer (FR/EN)"]
    P2 --> P3["Phase 3\nCore Inference Engine\n& Unit Test Suite"]
    P3 --> P4["Phase 4\nSpatial Shell, Header\n& Telemetry Ledger"]
    P4 --> P5["Phase 5\nVisual Reasoning Canvas\n(AND/OR Graph & Tree)"]
    P5 --> P6["Phase 6\nAnalytical Inspector,\nPolish & Verification"]
```

| Phase | Milestone Name | Key Deliverable | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Foundation & Space-Based Design Tokens | Next.js App Router setup, Tailwind v4 / CSS variables, matte dark/light palette, hairline utilities, zero-glow typography | `npm run build` succeeds on base scaffold |
| **Phase 2** | Knowledge Representation & Bilingual (`FR`/`EN`) Layer | Formal TypeScript types, canonical TP 3 Facts & Rules (`R1`–`R5`), 4 Scenario Presets, mutual exclusion rules, `FR`/`EN` dictionary | Type-check (`tsc --noEmit`) passes |
| **Phase 3** | Declarative Inference Engine & Automated Tests | Forward, Backward, and Mixed Chaining algorithms, Sub-Goal Tree builder, Negative Proof analyzer, Strategy Comparator, `/api/infer` route | All `vitest` unit tests pass (`npm run test`) |
| **Phase 4** | Spatial Workspace Shell, Header & Telemetry Column | Full-viewport 3-column hairline grid, Top Control Bar with Timeline Scrubber, Space-Based Sensor & Working Memory Ledger, Custom Rule Drawer | Interactive state & preset switching verified |
| **Phase 5** | Visual Reasoning Canvas (AND/OR Graph & Sub-Goal Tree) | Matte architectural `@xyflow/react` inference graph + hierarchical Top-Down Sub-Goal Decomposition Tree synced to playback steps | Real-time node state transitions verified (COMPLETED) |
| **Phase 6** | Analytical Inspector Ledger & End-to-End Verification | 3-Tab Right Inspector (Hybrid Execution Trace, Tabular Strategy Benchmark, Epistemic Boundaries), final build & visual audit | Full test suite + production build + UI audit (COMPLETED) |

---

## Visual & Spatial Design System Specification

### 1. Core Principles (Space-Based vs. Container-Based)
| Anti-Pattern (Strictly Forbidden) | Space-Based Pattern (Enforced in ApexTriage) |
| :--- | :--- |
| Nested rounded boxes/cards (`rounded-xl bg-zinc-900 border p-4`) inside sidebars | Open, unboxed vertical flow separated by generous whitespace (`py-6`, `space-y-8`) and subtle full-bleed `1px` horizontal rules (`border-b`) |
| Glowing active states (`shadow-[0_0_15px_rgba(...)]`, neon borders) | Crisp high-contrast typographic weight shifts, solid `6px` geometric status indicators, and flat matte surface accents |
| Floating toolbars and boxed metric cards | Seamless structural grid (Swiss ledger layout) where numbers sit directly in open space with large tabular numerals and micro-uppercase labels |
| Heavy pill badges with backgrounds and borders | Minimalist inline monospace tags (`R4`, `PHASE 1`) and colored `6px × 6px` square/circle status markers |

### 2. Surface Palette & Typography
- **Unified Matte Canvas:**
  - **Dark Mode (Default):** Deep matte carbon `#09090B` (`zinc-950`) across the entire viewport; hairlines in `#1F1F23` (`zinc-800/70`); primary text `#F4F4F5`; muted metadata `#71717A`.
  - **Light Mode:** Warm architectural paper `#FAFAFA` (`zinc-50`) across the entire viewport; hairlines in `#E4E4E7` (`zinc-200`); primary text `#09090B`; muted metadata `#71717A`.
- **Semantic State Markers (Matte, Non-Glowing):**
  - **Initial / Proven Fact:** Matte Emerald (`#10B981`) `6px` indicator + crisp `1px` solid stroke on graph nodes.
  - **Phase 1 Forward Deduction:** Matte Sky/Cyan (`#0EA5E9`) indicator + subtle `2px` left accent bar in trace lists.
  - **Phase 2 Active Backward Sub-Goal:** Matte Amber (`#F59E0B`) solid `1px` border + high-contrast label.
  - **Failed Premise / Unproven Rule:** Matte Crimson (`#EF4444`) indicator + muted opacity (`opacity-60`) on blocked branches.
- **Typographic Scale:**
  - **Section Headers:** `11px` uppercase, `tracking-[0.08em]`, medium weight, muted foreground—creating clear spatial zones without needing boxes.
  - **Rule & Fact IDs / Metrics:** `Geist Mono` / `JetBrains Mono` (`tabular-nums`) for rule identifiers (`R1`–`R5`), step indices (`01`, `02`), and benchmark figures.

---

## Proposed Changes (Grouped by Execution Phase)

### Phase 1: Project Scaffolding & Space-Based Design Tokens
Initialize the Next.js TypeScript application inside `C:\Users\PC\Documents\Code\TPS\KR` and establish the foundational CSS variables, fonts, and hairline grid layout utilities.

#### [NEW] [package.json](file:///C:/Users/PC/Documents/Code/TPS/KR/package.json)
- **Framework:** `next` (App Router), `react`, `react-dom`, `typescript`
- **Styling & UI:** `tailwindcss`, `lucide-react`, `clsx`, `tailwind-merge`
- **Graph Visualization:** `@xyflow/react` (React Flow v12)
- **Testing:** `vitest`

#### [NEW] [globals.css](file:///C:/Users/PC/Documents/Code/TPS/KR/src/app/globals.css)
- Defines matte surface tokens (`--bg-canvas`, `--border-hairline`, `--text-primary`, `--text-muted`) for Dark and Light themes.
- Overrides React Flow default node shadows (`box-shadow: none !important`) and sets up crisp custom scrollbars and tabular numeral utilities.

#### [NEW] [layout.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/app/layout.tsx)
- Loads `Geist` and `Geist_Mono` fonts and configures the full-screen (`h-screen overflow-hidden`) matte viewport shell.

---

### Phase 2: Domain Knowledge Base & Bilingual Dictionary (`FR` / `EN`)
Defines the formal knowledge representation types, the default **TP 3 Industrial Maintenance Knowledge Base**, scenario presets, and complete French/English translations matching official TP 3 terminology.

#### [NEW] [types.ts](file:///C:/Users/PC/Documents/Code/TPS/KR/src/lib/engine/types.ts)
Defines strict TypeScript interfaces for the expert system:
```typescript
export type Language = 'fr' | 'en';
export type FactCategory = 'observation' | 'context' | 'resource' | 'intermediate' | 'goal';
export type InferenceStrategy = 'mixed' | 'forward' | 'backward';
export type ReasoningPhase = 'forward_immediate' | 'forward_saturation' | 'backward_goal';

export type StepActionType =
  | 'fact_verified'
  | 'rule_evaluated'
  | 'rule_fired'
  | 'goal_expanded'
  | 'subgoal_proven'
  | 'subgoal_failed';

export interface FactDefinition {
  id: string;
  label: Record<Language, string>;
  description: Record<Language, string>;
  category: FactCategory;
  defaultInitial: boolean;
  mutuallyExclusiveWith?: string[];
}

export interface RuleDefinition {
  id: string;
  premises: string[]; // Conjunction (AND) of Fact IDs
  conclusion: string; // Deduced Fact ID
  description: Record<Language, string>;
  tier: 'sensor_abstraction' | 'diagnostic' | 'dispatch';
}

export interface ReasoningStep {
  stepNumber: number;
  phase: ReasoningPhase;
  action: StepActionType;
  ruleId?: string;
  targetFactId?: string;
  supportingFactIds: string[];
  missingFactIds?: string[];
  explanation: Record<Language, string>;
  workingFactsSnapshot: string[];
  forwardDeducedSnapshot: string[];
  backwardProvenSnapshot: string[];
  failedFactsSnapshot: string[];
  activeNodeIds: string[];
}

export interface SubGoalNode {
  id: string;
  factId: string;
  status: 'initial_fact' | 'deduced_phase1' | 'proven_backward' | 'unproven';
  expandedViaRuleId?: string;
  children: SubGoalNode[];
  explanation: Record<Language, string>;
}
```

#### [NEW] [tp3-knowledge-base.ts](file:///C:/Users/PC/Documents/Code/TPS/KR/src/lib/engine/tp3-knowledge-base.ts)
Contains the canonical TP 3 Facts, Rules (`R1`–`R5`), and 4 interactive industrial scenarios:
- **Facts Catalog:**
  - `high_temperature` (*Température élevée* / *High temperature*) — Base Observation (`true`)
  - `abnormal_noise` (*Bruit anormal* / *Abnormal noise*) — Base Observation (`true`)
  - `critical_equipment` (*Équipement critique* / *Critical equipment*) — Operational Context (`true`)
  - `technician_available` (*Technicien disponible* / *Technician available*) — Resource Status (`true`)
  - `normal_pressure` (*Pression normale* / *Normal pressure*) — Base Observation (`true`, mutually exclusive with `low_pressure`)
  - `low_pressure` (*Pression basse* / *Low pressure*) — Base Observation (`false`, mutually exclusive with `normal_pressure`)
  - `abnormal_vibration` (*Vibration anormale* / *Abnormal vibration*) — Intermediate Fact (Deduced via `R4`)
  - `probable_failure` (*Panne probable* / *Probable failure*) — Intermediate Fact (Deduced via `R1`)
  - `high_priority` (*Priorité élevée* / *High priority*) — Intermediate Fact (Deduced via `R2`)
  - `priority_intervention` (*Intervention prioritaire* / *Priority intervention*) — Target Goal (Deduced via `R3`)
  - `cooling_failure` (*Défaut de refroidissement* / *Cooling failure*) — Target Goal (Deduced via `R5`)
- **Rule Base (`R1`–`R5`):**
  - `R1`: `high_temperature` $\land$ `abnormal_vibration` $\rightarrow$ `probable_failure`
  - `R2`: `probable_failure` $\land$ `critical_equipment` $\rightarrow$ `high_priority`
  - `R3`: `high_priority` $\land$ `technician_available` $\rightarrow$ `priority_intervention`
  - `R4`: `abnormal_noise` $\rightarrow$ `abnormal_vibration`
  - `R5`: `high_temperature` $\land$ `low_pressure` $\rightarrow$ `cooling_failure`
- **One-Click Operational Scenarios:**
  1. **Nominal Maintenance Triage (TP 3 Baseline):** Standard 5 initial facts active, Goal = `priority_intervention`, Mode = `mixed`.
  2. **Cooling Subsystem Audit (Negative Proof):** Standard 5 initial facts (`normal_pressure = true`, `low_pressure = false`), Goal = `cooling_failure`—demonstrates why `R5` fails due to missing `low_pressure`.
  3. **What-If: Cooling Emergency:** Toggles `low_pressure = true` (`normal_pressure = false`), Goal = `cooling_failure`—proves `R5`.
  4. **What-If: Resource Bottleneck:** Disables `technician_available`, Goal = `priority_intervention`—shows `high_priority` proven via `R2`, while `R3` fails on missing technician resource.

#### [NEW] [i18n.ts](file:///C:/Users/PC/Documents/Code/TPS/KR/src/lib/i18n.ts)
Complete French (`FR`) and English (`EN`) UI dictionary covering all controls, statuses, algorithmic comparisons, and epistemic boundary explanations.

---

### Phase 3: Core Declarative Inference Engine, REST Endpoint & Unit Tests

#### [NEW] [inference-engine.ts](file:///C:/Users/PC/Documents/Code/TPS/KR/src/lib/engine/inference-engine.ts)
Implements all three inference engines plus the multi-strategy comparator and epistemic analyzer:
1. **`runForwardChaining(facts, rules, initialFactIds, targetGoalId, immediateOnly?)`**
   - Iteratively scans rules whose conclusions are not yet in Working Memory.
   - Supports `immediateOnly = true` (Phase 1 of Mixed Chaining), performing an immediate forward pass over direct observation-level rules (e.g., firing `R4` to deduce `abnormal_vibration` from `abnormal_noise`) before switching to goal-directed backward chaining.
2. **`runBackwardChaining(facts, rules, knownFactIds, forwardDeducedIds, targetGoalId)`**
   - Recursively constructs the **Sub-Goal Decomposition Tree** (`SubGoalNode`) starting at `targetGoalId` with cycle protection (`visitedGoals: Set<string>`).
   - Resolves sub-goals already present in Phase 1 working memory immediately as `deduced_phase1` without deeper backward recursion.
3. **`runMixedChaining(facts, rules, initialFactIds, targetGoalId)`**
   - Combines **Phase 1 (Immediate Forward Deduction)** and **Phase 2 (Goal-Directed Backward Chaining)** into a unified chronological trace and produces a structured **Negative Proof Diagnosis** whenever a goal fails verification.
4. **`compareStrategies(facts, rules, initialFactIds, targetGoalId)`**
   - Runs `forward`, `backward`, and `mixed` side-by-side and computes live algorithmic metrics (*Total Steps*, *Rules Evaluated vs. Fired*, *Max Sub-goal Depth*, and *Off-Goal Deductions*).
5. **`analyzeEpistemicBoundaries(facts, rules, initialFactIds, inferenceResult)`**
   - Generates dynamic structural diagnostics alongside the 4 real-world industrial maintenance boundaries.

#### [NEW] [route.ts](file:///C:/Users/PC/Documents/Code/TPS/KR/src/app/api/infer/route.ts)
- Stateless Next.js `POST /api/infer` route handler wrapping the inference engine.

#### [NEW] [inference-engine.test.ts](file:///C:/Users/PC/Documents/Code/TPS/KR/src/lib/engine/__tests__/inference-engine.test.ts)
- Automated `vitest` test suite verifying Phase 1 deductions, Phase 2 goal trees, `cooling_failure` negative proof, strategy benchmark figures, and custom rule cycle safety.

---

### Phase 4: Space-Based Shell, Top Architectural Bar & Telemetry Ledger

#### [NEW] [TopControlHeader.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/components/layout/TopControlHeader.tsx)
- **Single-Row Architectural Bar (`h-13 border-b`):** Divided into crisp vertical segments via `border-r` hairlines instead of floating button groups.
- **Inline Controls:** Brand mark + active goal verdict indicator (`PROVEN` / `UNPROVEN`), minimalist **Strategy Selector** (`Mixed` / `Forward` / `Backward`), **Target Goal Selector**, **Timeline Scrubber** (`|◀`, `◀`, `Play/Pause`, `▶`, `▶|` with integrated `2px` bottom progress track), `FR / EN` toggle, and Dark/Light theme toggle.

#### [NEW] [TelemetrySidebar.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/components/sidebar/TelemetrySidebar.tsx)
- **Space-Based Vertical Flow (`border-r`):** Open vertical rhythm (`py-6`, `divide-y`) with zero nested cards.
- **Scenario Presets List:** Typographic rows with a `2px` left active bar for the 4 operational scenarios.
- **Open Sensor & Context Ledger:** Tabular rows with `6px` status dots and flat switches, enforcing `normal_pressure` $\leftrightarrow$ `low_pressure` mutual exclusion (plus *Unknown Pressure* when both are OFF).
- **Working Memory Stream:** Clean two-column typographic list separating *Initial Base Facts* from *Derived Facts* (`← R4 · P1`).

#### [NEW] [RuleBuilderModal.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/components/sidebar/RuleBuilderModal.tsx)
- Slide-over architectural drawer with hairline inputs allowing users to add custom facts and `IF ... AND ... THEN ...` rules at runtime.

---

### Phase 5: Interactive Visual Reasoning Canvas (Center Column) [COMPLETED]

#### [NEW] [InferenceGraphCanvas.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/components/canvas/InferenceGraphCanvas.tsx)
Built with `@xyflow/react` on an open dot-matrix background (`gap={24} size={1}`), free of floating box chrome or drop-shadows:
- **Flat Architectural Nodes (Fact Nodes & `AND` Logic Gate Nodes for `R1`–`R5`):** Sharp micro-corners (`rounded-[2px]`), `1px` solid crisp borders, zero box-shadow, and clean typographic hierarchy.
- **Matte State Indicators (No Glows):**
  - **Verified / Proven:** Crisp `1px` emerald border (`#10B981`) + solid `6px` emerald square dot.
  - **Phase 1 Forward Deduction:** Crisp `1px` sky-blue border (`#0EA5E9`) + inline `P1·FWD` monospace label.
  - **Active Phase 2 Evaluation:** Crisp `1.5px` amber border (`#F59E0B`) + subtle matte tint (`bg-amber-500/5`).
  - **Failed Premise / Blocked Rule:** Crisp `1px` crimson border (`#EF4444`) + muted text (`low_pressure` and `R5` when inspecting `cooling_failure`).
  - **Unvisited / Inactive:** Hairline border (`border-zinc-800`) + muted typography.
- **Orthogonal (`smoothstep`) Connectors:** Clean 90-degree schematic routing lines synced to the playback scrubber.

#### [NEW] [SubGoalTreeView.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/components/canvas/SubGoalTreeView.tsx)
Dedicated interactive **Top-Down Sub-Goal Decomposition Tree**:
- Open schematic tree layout with orthogonal `1px` connector lines expanding downward from the Target Goal (`priority_intervention` or `cooling_failure`) through rule junctions (`R3` $\rightarrow$ `R2` $\rightarrow$ `R1` $\rightarrow$ leaves).
- Tags each leaf with a clean typographic marker (`INITIAL FACT`, `DEDUCED · PHASE 1 (R4)`, `PROVEN · PHASE 2`, `UNPROVEN · MISSING PREMISE`).
- Includes an inline toggle to compare the **Mixed Chaining Tree** (depth 3) vs. the **Pure Backward Tree** (depth 4 via `R4`).

---

### Phase 6: Analytical Inspector Ledger, Integration & Verification [COMPLETED]

#### [NEW] [AnalyticalInspector.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/components/inspector/AnalyticalInspector.tsx)
Organized as an open **Analytical Ledger (`border-l`)** with three underline-tab views and zero nested container clutter:
1. **Tab 1 — Execution Trace & Proof Audit:**
   - **Verdict Summary Strip:** Open typographic header stating whether the target goal is established, with an inline premise checklist when a goal fails (e.g., for `cooling_failure` via `R5`: `✓ high_temperature` vs. `✕ low_pressure — blocked by normal_pressure`).
   - **Continuous Vertical Timeline:** Steps sit along a single `1px` vertical spine on the left, grouped into **Phase 1: Immediate Forward Sweep** and **Phase 2: Goal-Directed Backward Resolution**. Clicking any row scrubs the application to that exact step and reveals the active Working Memory snapshot inline.
2. **Tab 2 — Strategy Benchmark (Forward vs. Backward vs. Mixed):**
   - **Swiss Typographic Comparison Grid:** Uses hairline-divided columns (`divide-x divide-y`) with large tabular numerals (`28px` monospace) for *Total Steps*, *Rules Evaluated / Fired*, *Sub-goal Depth*, and *Off-Goal Deductions*—no boxed metric cards.
   - **Architectural Synthesis:** Clean editorial analysis explaining why Mixed Chaining is optimal in industrial triage.
3. **Tab 3 — Epistemic & Operational Boundaries:**
   - **Two-Zone Editorial Ledger:** Compares **Formal Logical Guarantees** (what `R1`–`R5` strictly establish) against **Real-World Maintenance Blind Spots** (*Root Physical Cause*, *Technician Qualification & Tooling*, *Hidden Subsystem Failures*, and *Binary Threshold Rigidity*), dynamically linked to active sensors.

#### [NEW] [page.tsx](file:///C:/Users/PC/Documents/Code/TPS/KR/src/app/page.tsx)
- Integrates all state management (active facts, custom rules, strategy, target goal, timeline scrubber index, auto-play timer, language, and theme) across the 3-column spatial layout.

---

## Verification Plan

### Automated Tests (Phase 3 & Phase 6)
Run `vitest` unit tests in `src/lib/engine/__tests__/inference-engine.test.ts`:
1. **Phase 1 Immediate Forward Deduction:** Verifies `R4` fires immediately from `abnormal_noise` to produce `abnormal_vibration` in the nominal scenario.
2. **Phase 2 Backward Goal Resolution & Tree Construction:** Verifies `priority_intervention` decomposes through `R3` $\rightarrow$ `R2` $\rightarrow$ `R1` and resolves `abnormal_vibration` directly from Phase 1 working memory (depth 3 instead of depth 4).
3. **Negative Proof Verification (`cooling_failure`):** Verifies `cooling_failure` cannot be deduced under nominal facts, and confirms the engine pinpoints `R5`'s unsatisfied premise (`low_pressure = false`) while `high_temperature = true`.
4. **Mutual Exclusion & Custom Rules:** Verifies that custom user-defined facts and rules are properly evaluated across all 3 inference modes without cycles.

Exact commands to run verification:
```powershell
npm run test
npm run build
```

### Manual Verification (Phase 6)
1. Launch the development server (`npm run dev`) and verify the **Space-Based Design System** in both Dark and Light modes (confirming zero glowing effects, zero nested card/container clutter, crisp `1px` architectural hairlines, and generous negative space).
2. Test all 4 scenario presets in both **French (`FR`)** and **English (`EN`)**, scrub backward and forward through the timeline (`Step 0` to `Step N`), and verify the React Flow AND/OR graph and Sub-Goal Decomposition Tree update cleanly in sync.
3. Add a custom rule in the **Knowledge Base Builder** and confirm the inference engine and visual graph dynamically incorporate it.
