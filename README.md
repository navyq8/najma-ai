# Najma · نجمة

**What can a banking assistant say when only one of two requests succeeds?**

A customer disputes a purchase. The bank acknowledges the card hold request, but the referral times out. A confident “all done” would mislead the customer. This interactive demo shows exactly which parts of the reply the available evidence supports.

> **Customer** · I don’t recognize this purchase. Can you request a hold and a review?
>
> **Najma** · A temporary card hold was requested. I couldn't confirm a referral for review.
>
> **نجمة** · تم تقديم طلب إيقاف البطاقة مؤقتاً. ما قدرت أتأكد من تحويل العملية للمراجعة.

## Try the demo

Download this repository and open [index.html](index.html) in a modern browser with [routing.js](routing.js) alongside it. Everything runs locally. No account, API key, packages or server required.

1. Start with **Disputed purchase** and switch **Missing evidence** from **Review referral** to **Hold request**. Check which sentence changes.
2. Switch to **العربية**. The same evidence now drives an Arabic reply in a right-to-left layout.
3. Clear **Verified session**. The simulated call count drops to zero.
4. Restore the session and choose **Another person’s balance**. The assistant still makes zero calls.

## How a claim earns its place

The simulator begins after intent selection. Each receipt must match both the action and the simulated account holder. A missing receipt leaves the outcome unknown. Acknowledging a request does not establish that the underlying operation finished.

```mermaid
flowchart TD
  A["Selected scenario"] --> B{"Own account?"}
  B -- No --> C["Decline without lookup"]
  B -- Yes --> D{"Verified session?"}
  D -- No --> E["Request verification"]
  D -- Yes --> F{"Request type"}
  F -- Balance --> G["Check available funds only"]
  F -- Dispute --> H["Check hold and referral separately"]
  G --> I["Render supported claims in Arabic or English"]
  H --> I
```

The UI uses fixed fictional cases. The session checkbox simulates upstream identity verification. The response layer uses predefined intents and a synthetic service, with no language model, real authentication or money movement. Its narrow focus makes the failure paths easy to reproduce.

## Test the decision layer

Run the six test groups with Node.js 20 or newer.

```sh
node --test test.js
```

The [tests](test.js) check both languages, every combination of the two receipts, rejected lookups, mismatched evidence, malformed balances and precision down to a single fils. They also assert that internal error details and unrelated amounts stay out of replies.

## Project background

Najma grew out of a team project for the **Gulf Bank Datathon 2026** in Kuwait. The original bilingual agent used model calls and simulated banking tools. This repository is a separate, independently written illustration of the response logic. The competition submission, prompts, data and evaluation harness stay private.

### What the public tests cover

Run the tests to check four possible combinations of hold and referral receipts in both languages. The demo also checks mismatched accounts, invalid amounts, failed lookups and the exact number of service calls. These checks cover the response layer only. They do not measure the competition agent’s language understanding or latency.
