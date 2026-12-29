# Case Study: A Ticket Assistant That Says When It Is Not Sure

| At a Glance | |
|---|---|
| Question | Can an AI ticket assistant be useful and honest about what it does not know? |
| Product | Tidewell Ticket Assistant, a made-up add-on for a made-up help desk |
| Rule | A person decides; every draft names its source; "not sure" is a correct answer |
| Evidence | Twenty made-up tickets, ten made-up questions, one fixed rule-based stand-in for the model |
| Drafted | With AI (Claude); the numbers in the Result table are produced by `eval/evaluate.mjs` and checked against `eval/results.json` |

## The Problem

Support agents read every ticket from the top, tickets land in the wrong queue, and replies are written from memory (see the [requirements](01-prd.md)). A tool that fixes the first two while quietly inventing answers would make the third worse, so the build was shaped around one question: what should the assistant do when it does not know?

## What Was Decided

- **The assistant suggests, a person sends.** There is no automatic send, and a test proves a result is never "sent" until an agent presses Send Reply.
- **Every draft is built from one help article's own sentences and names it.** A draft that says anything else fails the output rules.
- **No fitting article means no draft.** The screen says "not sure" and the agent writes the reply.
- **A ticket holding a card number is never read.** It is blocked before any summary is made.
- **The model is a stand-in.** Fixed rules replace the language model so every number can be repeated and nothing is sent anywhere. The instruction a real model would get is shown on the prototype.

## The Result

The twenty tickets include a ticket holding a card number and a ticket holding an email address and phone number. The rules were written while looking at these tickets, so every number below is optimistic: it shows the method works, not how a real model would score.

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
| Assumed cost per 1,000 tickets | $0.1615 |

The assumed cost counts only the tickets that were read (a blocked ticket is never sent to a model) and uses made-up prices of 50 cents per million input tokens and 1.50 dollars per million output tokens and a rough count of 1.3 tokens a word. No model was called. The stand-in answers in a fraction of a millisecond, which says nothing about a real model's time, so no speed claim is made; the run only fails if the stand-in itself passes 50 milliseconds a ticket or the assumed cost passes one dollar per 1,000 tickets.

## What Changed

- **Where the misses are.** The queue and the summaries did well because they were tuned on these tickets. The search is where the honest misses show: the two misses in the table are a "not sure" on a ticket that had a fitting article, and an answer on a ticket that had none. The second kind is the dangerous one; the first costs an agent a few minutes.
- **The threshold is a trade.** Lowering the search score would turn some misses into answers and some "not sure" into wrong drafts. The numbers let that trade be argued with a count instead of a feeling.
- **A guardrail was weaker than it looked.** A code review found that extra digits in front of a card number hid it from the card check. It was fixed and tested; the lesson is to test each guardrail with the input an attacker or a tired customer would actually send.

## What Would Be Done Next

- Replace the stand-in with a real model on made-up data, keep every output rule and run this evaluation before and after.
- Write 200 labelled tickets by someone who has not seen the rules, and report the numbers again. Until then twenty tickets prove the method, not the accuracy.
- Measure the pilot baseline in the requirements (time to first reply, wrong-queue rate) before claiming any improvement.
