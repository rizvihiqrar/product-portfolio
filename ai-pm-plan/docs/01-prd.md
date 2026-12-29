# Product Requirements: Tidewell Ticket Assistant

| At a Glance | |
|---|---|
| Product | Tidewell Ticket Assistant, a made-up add-on for a made-up help desk |
| What it does | Summarizes a support ticket, picks the queue, and drafts a reply from the help articles, always showing its source |
| Status | Draft 1, written for this portfolio; every number is an assumption, not a measurement |
| Drafted | With AI (Claude) and checked by the tests in this folder |

## Problem

Support agents at Tidewell, a made-up software company, read every ticket from the top before they can act. Long threads hide the one sentence that matters. Tickets also land in the wrong queue, and replies are written from memory, so two agents can give two different answers to the same question.

- **P1:** Reading a long ticket thread takes minutes before any work starts.
- **P2:** Tickets are sent to the wrong queue and have to be moved by hand.
- **P3:** Replies are written from memory and do not always match the help articles.

## Users

- **Support agent:** handles 40 to 60 tickets a day and needs the point of each ticket fast.
- **Team lead:** owns the queues and the quality of replies, and needs to see when the assistant is wrong.
- **Customer:** never sees the assistant; sees only a reply an agent has read and sent.

## Scope

In scope for the first release:

- A short summary of each ticket, in at most 25 words.
- A suggested queue from a fixed list of four: Billing, Sign-in, Bug, How-to.
- A drafted reply built from the help articles, with the article shown next to it.
- An agent decision on every draft: send, edit or discard. Nothing is sent without an agent.

Out of scope for the first release:

- Replying to customers without an agent.
- Learning from agent edits (a later release, after the first pilot).
- Languages other than English.
- Any real customer data; the pilot uses made-up tickets only.

## Metrics

| ID | Measure | Target | Source |
|---|---|---|---|
| M1 | Median time to first reply | 20 percent faster than the pilot baseline | Help desk timestamps in the pilot |
| M2 | Tickets sent to the wrong queue | Under 8 percent | Weekly queue-move count |
| M3 | Suggested replies that show a source article | 100 percent | Evaluation set (planned, built in a later piece of this plan) |
| M4 | Drafts an agent discards | Watched, no target yet | Agent decision log |

The baseline for M1 and M2 is not known yet. Measuring it is the first task of the pilot.

## Open Questions

- Should the assistant suggest a second-best queue when it is unsure? Owner: Team lead. Due: before pilot week 1.
- How old may a help article be before the assistant stops quoting it? Owner: Support content owner. Due: before pilot week 1.
- Which tickets must never reach the assistant, such as payment disputes? Owner: Privacy reviewer. Due: before any real data is used.
