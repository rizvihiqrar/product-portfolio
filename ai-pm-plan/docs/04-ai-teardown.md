# Teardown: A Ticket Summary Feature

| At a Glance | |
|---|---|
| Question | How does an AI ticket summary work, where does it fail, and what should a team measure? |
| Subject | The summary and reply draft in Tidewell Ticket Assistant, a made-up product |
| Rule | Every way it can fail has a measure |
| Drafted | With AI (Claude); no real product was opened for this page |

## How It Works

1. A ticket arrives as text: a subject, the customer's message and any earlier replies.
2. The text is sent to a language model with a fixed instruction: summarize in 25 words or fewer, pick one of four queues, and list what the customer asked.
3. The assistant searches the help articles for passages that match the question and passes the best ones to the model as the only allowed source.
4. The draft reply and its source article appear next to the ticket.
5. The agent sends, edits or discards the draft. The decision is logged.

In this portfolio the model will be a deterministic stand-in, built in a later piece of this plan, so every number can be repeated. A real model would change the numbers, not the shape of the checks.

## Where It Fails

| ID | Failure | What the customer or agent sees |
|---|---|---|
| F1 | The summary drops the one sentence that matters | The agent acts on the wrong problem |
| F2 | The queue is wrong | The ticket bounces between queues |
| F3 | The draft states something no article says | A confident wrong answer reaches a customer |
| F4 | The assistant answers when no article fits | An invented answer instead of "I do not know" |
| F5 | The summary repeats an email address or phone number | Personal data spreads into places it should not |
| F6 | An agent stops reading and sends every draft | Errors pass through unchecked |

## What to Measure

| Failure | Measure | How |
|---|---|---|
| F1 | Summaries that keep the customer's request | Read 20 labelled tickets and mark each summary kept or lost |
| F2 | Wrong-queue rate | Compare the suggested queue with the labelled queue |
| F3 | Drafts with a claim outside the source article | Check each draft sentence against the article text |
| F4 | Answers given when the right answer was "I do not know" | Include questions with no article in the evaluation set |
| F5 | Personal data repeated in a summary | Scan summaries for emails and phone numbers |
| F6 | Share of drafts sent with no edit, by agent and by week | Read the agent decision log |

## What I Would Do Next

- Run the evaluation set before every change to the instruction, and refuse the change if F3, F4 or F5 gets worse.
- Treat F6 as a product problem, not an agent problem: show the source first and the draft second.
