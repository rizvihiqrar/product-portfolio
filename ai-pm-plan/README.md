# AI Product Plan

Made-up product, real method: the pieces of an AI product manager's work, each written down and each checked by a test. The pages, the wireframes, a working prototype, an evaluation and a case study are here; the proof numbers below are produced by the evaluation and checked against it. The product is **Tidewell Ticket Assistant**, an invented add-on that summarizes support tickets, picks a queue and drafts a reply from help articles. Nothing here uses a real company, a real customer or a paid model.

Drafted with AI (Claude) and checked by the tests in this folder.

## Pieces So Far

| Piece | What it is | Check |
|---|---|---|
| [Requirements](docs/01-prd.md) | Problem, users, scope, metrics and open questions | Every metric has a number and a source; every open question has an owner |
| [Competitor Report](docs/02-competitor-report.md) | Three made-up products compared | Every claim has a source line, and every source is used |
| [Roadmap](docs/03-roadmap.md) | Now, next and later | Every item names a problem from the requirements; every problem has an item |
| [Teardown](docs/04-ai-teardown.md) | How an AI summary works and where it fails | Every way it fails has a measure |
| [Clickable Wireframes](wireframes/index.html) | Nine screens: inbox, ticket with an approval choice, edit, sent, an article, a guardrail screen for no source (with a blank reply box), a blocked-data screen and a decision log | Static accessibility check: labels, headings, names, links, 44px targets, focus, reduced motion, dark mode, text contrast in both themes |
| [Technical Specification](docs/05-tech-spec.md) | Architecture, integrations, guardrails, responsible-AI notes, data handling, open risks | Every guardrail names a file that exists and a test that exists |
| [Evaluation](eval/evaluate.mjs) | Twenty tickets and ten questions scored against labels a person wrote, with an assumed cost and a limit on cost and time | `eval/results.json` must match a fresh run; the run fails past the cost or time limit |
| [Case Study](docs/06-case-study.md) | What was decided, the numbers, where the misses are and what would be done next | Every number in it must equal the evaluation's |
| [Working Prototype](prototype/index.html) | A ticket assistant (summary, queue, sourced draft, agent decision, log) and a question search over eight made-up help articles | Tests: output rules on twenty tickets, guardrails, search, no network calls, same results as the source modules |

The model is a fixed set of rules standing in for a language model, so every run is repeatable and nothing is sent anywhere. The rules were written while looking at the twenty sample tickets, so any accuracy number from them is optimistic. The folders: `src/` (the assistant), `data/` (tickets and articles), `prototype/` (the page; `engine.js` is built from `src/` by `tools/build-prototype.mjs`), `tests/`.

## Proof Numbers

Twenty made-up tickets and ten made-up questions, one fixed rule-based stand-in for the model. The rules were written while looking at these tickets, so these numbers show the method works, not how a real model would score. The search is where the misses are: 3 tickets with a fitting article got "not sure" and 1 with none got a draft from the wrong article.

| Measure | Result |
|---|---|
| Tickets with the right outcome | 16 of 20 |
| Queue matched the label | 19 of 19 |
| Summaries that kept the request | 19 of 19 |
| Drafts that show a source | 11 of 11 |
| Drafts that say only what the article says | 11 of 11 |
| Right article in a draft | 10 of 11 |
| Said not sure when an article existed | 3 of 13 |
| Gave an answer when no article fits | 1 of 6 |
| Personal data left in a summary | 0 |
| Question search right | 10 of 10 |
| Assumed cost per 1,000 tickets | $0.1563 |

## Run the Checks

```
node ai-pm-plan/tools/docs-check.mjs
node ai-pm-plan/tools/a11y-check.mjs
node ai-pm-plan/tools/a11y-check.mjs ai-pm-plan/prototype/index.html
node ai-pm-plan/tools/build-prototype.mjs --check
node ai-pm-plan/eval/evaluate.mjs --check
node ai-pm-plan/eval/evaluate.mjs
node --test ai-pm-plan/tests/*.test.mjs
```

The wireframes and the prototype open straight from the file in any browser (`ai-pm-plan/wireframes/index.html`; add `?all` to the address to see every screen on one page). The static check cannot see what a browser draws, so the page was also run through axe in Chromium and Firefox, light and dark, at a phone width; that run is not part of CI.
