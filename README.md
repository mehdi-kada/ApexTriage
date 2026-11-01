# ApexTriage

> **Interactive Industrial Maintenance Expert System & Mixed-Chaining Reasoning Workbench**

ApexTriage is a declarative expert system and visual reasoning workbench built for industrial maintenance triage (TP 3 Knowledge Representation: Mixed Chaining).

## Features

- **Declarative Mixed-Chaining Engine**: Combines forward sensor-abstraction sweeps with goal-directed backward chaining.
- **Visual Reasoning Canvas**: Interactive AND/OR dependency graph and hierarchical sub-goal decomposition tree powered by `@xyflow/react`.
- **Telemetry & Working Memory Ledger**: Real-time tracking of raw observations, deduced facts, and active rule firings.
- **Analytical Inspector**: Step-by-step hybrid execution trace, algorithmic strategy benchmarking (Forward vs. Backward vs. Mixed), and epistemic boundary checks.
- **Bilingual Interface**: Full English and French domain localization.

## Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4 (Space-Based Architectural Design System)
- **Graph & Flow**: [@xyflow/react](https://reactflow.dev/)
- **Icons**: Lucide React
- **Testing**: Vitest

## Getting Started

### Installation

```bash
npm install
```

### Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests

```bash
npm run test
```

### Production Build

```bash
npm run build
npm run start
```
