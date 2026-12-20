# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working agreement: the developer plans, Claude codes, understanding is the gate

Changed 2026-11-25. The project is behind schedule. The developer's
contribution is the planning and design; Claude writes the code. The
requirement is that the developer can explain every piece at the defense.
This section overrides the global "Explain-Then-Build" contract and the
/design skill wherever they conflict.

- **Claude writes all code**, the math core and solvers included
  (`Fraction`, `Polynomial`, the converter, every solving method), plus
  plumbing and UI. Tests come with the code.
- **Design decisions: the developer proposes first.** Ask for their approach
  and reasoning before offering any. Then critique it: point out gaps,
  tradeoffs they missed, and inputs that break it. Suggest an alternative
  only if their approach has a real problem, and say what the problem is.
  Small implementation choices inside an agreed design are Claude's call;
  report them, don't ask.
- **Understanding gate before each commit with new math.** Ask the developer
  2–3 questions about how the new code works and why (e.g. "why does this
  loop stop?", "what input breaks it?"). They answer in their own words.
  If an answer is off, explain that point and ask again before committing.
- **Vault: only what they've shown they understand.** After the gate,
  offer to `land` the general concept (one idea per file). Never dump
  concepts in bulk.
- **Research: overview first, then build.** When a method comes up that the
  developer hasn't learned yet, give a short overview of the idea and main
  steps before building it. Learn each method when its phase arrives.
  Sources cited in the paper still come from the developer's own reading.
- **Disclosure.** The paper discloses that AI wrote the code. The developer
  is checking the honors committee's AI policy; follow what it says.

## Recording decisions

The learning log is the project record, and the final paper and
presentation are built from it. It sits alongside the global vault rule,
not in place of it. The two have different jobs:

- **Learning log** (`docs/learning-log.md`): this project's specific
  decisions, with alternatives and reasons.
- **Vault**: general concepts with no project details, as the global
  contract describes.

When a design decision settles, offer to run `/log`. One decision can go
to both: a log entry for the decision, and a vault file for the general
idea behind it.

## Current state

The app is scaffolded (Vite + Vue + TypeScript + Vitest). For what's built and what's next, see `docs/roadmap.md`. Planning documents:

- `docs/2026-10-01-honors-project-proposal.md` — what will be built and the planned phases.
- `docs/2026-10-01-honors-project-evaluation.md` — how the committee will grade it.
- `docs/learning-log.md` — design decisions and lessons, newest first. Entries are added with `/log` (`.claude/skills/log/`).
- `docs/roadmap.md` — build order by phase, with the current phase marked. Follow it over the proposal's outline.

Layout: `src/math/` holds the math core and solvers (no Vue imports; see its README). `tests/` holds the tests, in the same folder structure as `src/`. `src/App.vue` and `src/main.ts` are the UI. `spikes/` holds throwaway experiments with their own `package.json`, outside the app.

## Commands

- `npm install` — install dependencies.
- `npm run dev` — start the app at http://localhost:5173.
- `npm test` — run all tests, re-running on every file change.
- `npx vitest run` — run all tests once.
- `npx vitest run tests/math/fraction.test.ts` — run one test file.
- `npx vitest run -t "adds"` — run only tests whose name contains "adds".
- `npm run typecheck` — check TypeScript types. Tests and the dev server do NOT check types (they strip them), so run this before committing.
- `npm run lint` — run ESLint on the whole project (`npx eslint --fix .` applies automatic fixes). VS Code also formats and applies ESLint fixes on save (`.vscode/settings.json`).
- `npm run build` — typecheck, then production build into `dist/`.

TypeScript is pinned to 6.x: version 7 (the native rewrite) doesn't work with `vue-tsc` yet.

## What the project is

An undergraduate honors project: a **polynomial solver web app** that parses polynomial equations typed by the user, simplifies them, and solves them with both symbolic (exact) and numerical (approximate) methods.

Stack: **TypeScript + Vue**. The math is TypeScript too. A slow solver may later be rewritten in C++ compiled to WebAssembly, so solvers must stay plain functions (`Polynomial` in, answer out) with no Vue, DOM, or shared state. For parsing input, use a third-party math parser if one fits. Write a custom parser only if none does. This choice is itself graded (see below), so record why a parser was picked or rejected.

## Required capabilities (from the grading rubric)

The "app works" criterion (30%) names these problem classes. Treat them as the scope:

1. Polynomials in one variable — solved **exactly**, and by **numerical approximation**.
2. Linear polynomial systems in several variables (planned: matrix methods).
3. Non-linear polynomial systems in several variables (method still to be researched).

Specific features from the proposal:

- Muller's Method for numerical roots. It is chosen because it finds **complex** roots, so the number type must support complex values.
- A user toggle between exact-value output and numerical output.
- Symbolic simplification, factoring, and expansion.
- Logic that decides whether a problem can be solved exactly or needs numerical approximation.

## Architecture direction

The proposal implies these boundaries. Keep them separate so the math can be tested without the UI:

- **Parser** — text in, internal equation representation out.
- **Internal representation** — the polynomial/system data model shared by everything else. Decide this early; every other part depends on it.
- **Solvers** — symbolic and numerical, as plain JS with no Vue dependency.
- **Vue UI** — input, the exact/numerical toggle, and result display only.

## Grading weights that should shape the work

- Research quality — 30% (solving methods; methods for entering math).
- Quality of applying the research — 20% (choice of language, parser, front end).
- App works and solves significant problems — 30%.
- Presentation — 20%.

Half the grade is about research and justified choices, not code. When a design decision is made (parser, number representation, solving method), write down the alternatives and the reason. The final deliverables also include documentation and a written paper on the methods, the design process, and the solver's limits.
