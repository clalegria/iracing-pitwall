# AGENTS.md

How work is split between models and subagents here. Imported by `CLAUDE.md`, which owns
the commands, invariants and conventions; `.claude/rules/` owns subsystem rules.

## The project, for a brief
A small TypeScript app: an Express + SQLite API (`src/`) and a React + Vite client
(`client/`). Subagents other than `Explore` load CLAUDE.md, but a brief restates what binds
its task:
- Never write to `data/pitwall.db`: no `src/import.ts`, no calls to the write endpoints,
  no schema change unless the brief says so.
- Never show another driver's name.
- No commits, pushes, installs, or edits outside the files the brief assigns.

## The main agent (Opus, high effort)
Owns the outcome: reads intent, makes architectural calls, plans, does hard debugging,
reviews risky changes, settles conflicting findings, integrates subagent work, runs the
final checks and commits. Delegation hands off labour, never ownership.

**Opus plans, Sonnet builds**, as in the sibling projects. The main agent writes no code
beyond a tiny edit (a line or two, a doc tweak): any real implementation, even a small
feature, goes to an `implementer` with a tight brief, to save the author's Opus budget.

## Who does what
| Task | Model | Effort | Execution |
|---|---|---|---|
| Architecture, plans, design docs, complex reasoning | Opus | high | Main agent |
| Hard debugging, major refactor | Opus | high | Main agent; `Explore` for fact-finding |
| The database, its schema, migrations or data; what the published build exposes; Cloudflare, CI | Opus | high | Main agent only |
| Well-defined slice of an agreed plan; drafting rule files from the code | Sonnet | medium; high if subtle | `implementer` |
| Tests for written or specified code | Sonnet | medium | `test-writer` |
| Focused correctness and convention review, docs checked against code | Sonnet | medium | `reviewer` |
| Searches, call sites, doc summaries | Haiku | medium; low for a plain lookup | `Explore` |
| Bulk mechanical edit across many files | Haiku | low | `implementer` with `model: "haiku"` |
| Small, explicit edit | — | — | Main agent inline: a spawn costs more than the edit |

An Agent call's `model` and `effort` override the agent's defaults; pass them where a row
says so. Never hand architectural or data-touching work to Haiku to save cost.

## When to delegate
Delegate when the work is self-contained, big enough to repay a cold start (a subagent
re-reads what you already know), and can come back as a summary:
- independent investigations of separate parts or questions;
- an agreed plan whose parts own disjoint files;
- tests or a review that gain from a fresh pair of eyes.

Keep it inline for a small edit, phases that share a lot of context, two agents on one
file, or when the author is iterating with you. Use the fewest agents that help: one
`implementer` for a set of small related changes, never one per small step.

## Working economically
Every call re-sends the whole context, so cost grows with calls × context size.
- Read the lines you need (`Read` with offset and limit, `grep -n`), not whole files, and
  never re-read a rule file that already loaded by path.
- Edit with the Edit tool, one call per file where possible. Not Python: on Windows it
  writes CRLF.
- Run the checks once, in one call, filtered to their summary lines.

## Briefing a subagent
- **Every brief carries**: the objective; context (files, plan, decisions made); the
  constraints above that apply; scope (files owned, what is out of scope); the
  deliverable; the checks to run.
- **Every agent reports**: what it found or changed, files touched, commands run with
  results, open concerns and questions.
- An agent that finds the task needs more than its scope stops and reports.

## Running in parallel
- Send independent spawns in one message so they run concurrently.
- One owner per file. The main agent settles shared contracts (an API response's shape,
  the `Lap` type, a component's props) before parallel implementation starts.
- Investigation (`Explore`, `reviewer`, Plan) is read-only; edits go to `implementer` or
  `test-writer`.

## Validation and the final report
- The main agent reads every diff a subagent made and re-runs the checks in `CLAUDE.md`
  on the integrated tree. A subagent's "it passes" is a claim, not evidence.
- Report to the author: what changed and why, which agents and models did what, the
  checks run and their results, anything unresolved.

## Configuration and fallbacks
- **Enforced by config**: the main model and effort (the author's user settings); each
  `.claude/agents/*.md` agent's `model` and `effort`; unconfigured spawns
  (`general-purpose`, `claude`) default to Sonnet through `CLAUDE_CODE_SUBAGENT_MODEL` in
  `.claude/settings.json`.
- **Advisory, this file**: whether to delegate, which agent, briefs, parallelism, reports.
- New or edited agent files load at the next session start; until then, brief a
  `general-purpose` agent with the agent file's instructions and pass `model`.
- If a model is missing, keep the order (strongest for main, middle for implementation and
  review, lightest for search) and record the substitution here. Substitutions: none.
