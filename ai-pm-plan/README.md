# AI Product Plan

Made-up product, real method: the pieces of an AI product manager's work, each written down and each checked by a test. The first four are written pages; the demos and an evaluation set follow in later pieces. The product is **Tidewell Ticket Assistant**, an invented add-on that summarizes support tickets, picks a queue and drafts a reply from help articles. Nothing here uses a real company, a real customer or a paid model.

Drafted with AI (Claude) and checked by the tests in this folder.

## Pieces So Far

| Piece | What it is | Check |
|---|---|---|
| [Requirements](docs/01-prd.md) | Problem, users, scope, metrics and open questions | Every metric has a number and a source; every open question has an owner |
| [Competitor Report](docs/02-competitor-report.md) | Three made-up products compared | Every claim has a source line, and every source is used |
| [Roadmap](docs/03-roadmap.md) | Now, next and later | Every item names a problem from the requirements; every problem has an item |
| [Teardown](docs/04-ai-teardown.md) | How an AI summary works and where it fails | Every way it fails has a measure |
| [Clickable Wireframes](wireframes/index.html) | Nine screens: inbox, ticket with an approval choice, edit, sent, an article, a guardrail screen for no source (with a blank reply box), a blocked-data screen and a decision log | Static accessibility check: labels, headings, names, links, 44px targets, focus, reduced motion, dark mode, text contrast in both themes |

## Run the Checks

```
node ai-pm-plan/tools/docs-check.mjs
node ai-pm-plan/tools/a11y-check.mjs
node --test ai-pm-plan/tests/*.test.mjs
```

The wireframes open straight from the file in any browser (`ai-pm-plan/wireframes/index.html`; add `?all` to the address to see every screen on one page). The static check cannot see what a browser draws, so the page was also run through axe in Chromium and Firefox, light and dark, at a phone width; that run is not part of CI.
