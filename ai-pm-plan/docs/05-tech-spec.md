# Technical Specification: Tidewell Ticket Assistant

| At a Glance | |
|---|---|
| Product | Tidewell Ticket Assistant, a made-up add-on for a made-up help desk |
| Covers | Architecture, integrations, guardrails, responsible-AI notes, data handling and open risks |
| Rule | Every guardrail names the file that enforces it and the test that proves it |
| Drafted | With AI (Claude) and checked by the tests in this folder |

## Architecture

One ticket goes in and one result comes out. The result is a suggestion; only an agent's decision can send anything.

1. **Block check:** a ticket that holds a payment card number is stopped before anything reads it (`src/guardrails.mjs`).
2. **Summary and queue:** the model summarizes the ticket and picks one of four queues (`src/stub-model.mjs`). In this portfolio the model is a fixed set of rules, so every run gives the same answer; a real model would replace those two functions only.
3. **Source search:** the ticket text is matched against the help articles by rare-word overlap (`src/retrieve.mjs`). If no article scores high enough, the assistant stops and says it is not sure.
4. **Draft:** the reply is built from the article's own sentences, with the article named (`src/assistant.mjs`).
5. **Output rules:** the same rules the tests use are run on every result (`outputProblems` in `src/assistant.mjs`).
6. **Agent decision:** send, edit or discard is logged. Nothing is sent before this step.

## Integrations

| System | Direction | What passes | Status |
|---|---|---|---|
| Help desk (tickets) | In | Ticket text and ticket ID | Made-up sample tickets only; no connection built |
| Help article store | In | Article ID, title and body | Eight made-up articles in `data/articles.mjs` |
| Language model | Out and back | Ticket text with the instruction in `PROMPT`; summary and queue back | Replaced by a rule-based stand-in; no network call exists |
| Decision log | Out | Agent action, whether a source was shown, whether it was edited | In memory in the prototype; no storage built |

## Guardrails

| ID | Rule | Where | Test |
|---|---|---|---|
| G1 | A ticket holding a payment card number is never read, summarized or answered | src/guardrails.mjs: containsPaymentCard | AS-02 |
| G2 | A summary is 25 words or fewer | src/guardrails.mjs: limitWords | AS-03 |
| G3 | A summary never repeats an email address or phone number | src/guardrails.mjs: redactPersonalData | AS-04 |
| G4 | The queue is one of the four, and a split decision is marked low confidence | src/assistant.mjs: LOW_CONFIDENCE | AS-13 |
| G5 | With no fitting article there is no draft and no source, only "not sure" | src/retrieve.mjs: bestArticle | AS-06 |
| G6 | Every draft names a source article that exists and says only what that article says | src/assistant.mjs: outputProblems | AS-07 |
| G7 | Nothing is sent without an agent pressing Send; a result is never "sent" | src/assistant.mjs: applyDecision | AS-09 |
| G8 | The same ticket always gives the same result | src/assistant.mjs: processTicket | AS-10 |

## Responsible AI

- **Human in charge:** the assistant suggests and an agent decides. The prototype has no automatic send, and the first release has none either.
- **Say where an answer comes from:** a draft always shows its article. An answer with no article is not allowed (G5, G6).
- **Say when unsure:** "I could not find a help article" is a correct answer, and the evaluation counts it as one.
- **Keep personal data out of the summary:** email addresses and phone numbers are removed (G3), and card numbers stop the ticket (G1).
- **Be honest about the numbers:** the rules were written while looking at the twenty sample tickets, so the results are optimistic; the stand-in is not a real model; the prices and baselines in the requirements are assumptions.
- **Fairness is not tested yet:** the samples are English only and short. A real pilot must check tickets from different customer groups, in other languages and with spelling mistakes.

## Data Handling

- The prototype uses made-up tickets and articles only. It sends nothing over a network and stores nothing.
- A real release would need a decision on retention, on where the model runs and on which ticket types are never sent to it. Those are open questions in the requirements.

## Open Risks

- **Overconfidence:** agents may start to send every draft unread (F6 in the teardown). Mitigation to test: show the source first and the draft second, and watch the no-edit rate by agent.
- **Stale articles:** a draft can quote an article that is out of date. Mitigation to test: an age warning, which is on the roadmap as a Next item.
- **Rule drift:** a real model changes with each version. Mitigation: run the evaluation before every change and refuse a change that makes a guardrail result worse.
- **Small sample:** twenty tickets prove the method, not the accuracy. A pilot needs hundreds of real, consented tickets.
