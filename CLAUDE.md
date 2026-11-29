# spectra

Project facts live in the `spectra` skill (`.claude/skills/spectra/SKILL.md`), which
loads automatically here. This file is **routing only** — keep it that way so the two
never drift apart.

## Specialist routing

Personas come from the `prism` plugin and are available in every project.

- Understanding existing code, tracing a flow, "how does X work", asking for a
  diagram → **`prism:code-analyst`**
- Building a feature, implementing a ticket, fixing a non-UI bug → **`prism:feature-builder`**
- What to test, coverage gaps, writing or fixing automation → **`prism:qe-strategist`**
- Reviewing finished work before it ships, "is this safe", risk assessment
  → **`prism:risk-auditor`**
- CI/CD, GitHub Actions, Docker, pipeline failures → **`prism:infra-ops`**
- Layout or UI work → **`prism:design-lead`**

Asking normally is enough — the router picks from this table. Force a specific one with
`@agent-prism:<name>`.

Don't delegate what takes two tool calls — a cold agent context re-reads everything and
is slower than just doing it.

## Grading anything

Use the `risk-tiers` skill (T0–T3) for any severity call — review findings, test-gap
priority, infra exposure. One severity language across all projects.
