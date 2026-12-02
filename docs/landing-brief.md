# Fairlance landing page — buyer brief

Written before any page code (sales-landing Phase 2). Lines marked **(assumption)** come
from the product and its docs, not from a buyer source.

## What Fairlance really does today (checked in code)

| Claim | Where it lives | On the page? |
|---|---|---|
| "True net profit" for the month = revenue − shoot costs − software − gear wear − repairs | `src/lib/data/summary.ts` | Yes, the core claim |
| Per-project profit (deal value − money spent on that shoot) | `src/app/(app)/projects/[id]/page.tsx` | Yes |
| Gear wear: straight-line book value, monthly wear from price ÷ useful life | `src/lib/gear.ts` | Yes |
| Monthly overheads (Adobe, cloud storage, etc.) | `src/app/(app)/more/overheads.tsx` | Yes |
| Quote and invoice PDFs with UPI ID and GSTIN (or "not GST registered") | `src/lib/pdf/build.ts` | Yes |
| Share the PDF link on WhatsApp | `src/app/(app)/projects/[id]/documents.tsx` | Yes |
| Balance due per project, "still to collect" on the dashboard | `summary.ts`, dashboard | Yes |
| Deliverable status and tasks per shoot | `status-select.tsx`, `tasks.tsx` | Yes, briefly |
| Installable on phones, works offline for the shell | `public/manifest`, `sw.js` | Yes, in FAQ |
| Gear rentals, shoot jobs, client chat, explore, verified badge | `COMING_SOON_FEATURES` | **No.** Coming soon only, not sold |
| Price | none in code, README or checklist | **TODO(owner)** |

The draft pitch holds: "Photographers don't know what a shoot really earned after gear and
bills. Fairlance shows the true profit per project and makes the invoice."

## Buyer

A freelance photographer in India (weddings, events, brand shoots), one person or a tiny team,
taking UPI payments. They have their own camera kit worth lakhs. The pain hits at the end of a
busy month, when the bank balance doesn't match how hard they worked, or when a client still
owes the balance after the photos have gone out.

## Pain in their words

1. "If you are planning to do all your accounting in Honeybook, this is not the platform for
   you." The photographers in that guide keep their books "separately with a Microsoft Excel
   spreadsheet." — https://handandarrow.com/for-photographers/honeybook-a-practical-user-guide
2. "The built in bookkeeping feature is nice, but also quite limited." — same source.
3. "The price keeps going up regardless of the amount of features that I don't need."
   — https://ie.trustpilot.com/review/www.honeybook.com
4. "Price has increased to an amount that I personally find unreasonable, it's no longer worth
   the money." — a Capterra HoneyBook comparison page, either
   https://www.capterra.com/compare/147969-162588/Sprout-Studio-vs-HoneyBook or
   https://www.capterra.com/compare/162588-230540/HoneyBook-vs-Indy (research couldn't tell which; verify before quoting it on the page)
5. Paraphrase: a client kept putting off the balance until the photos were delivered, then
   never paid it. — https://www.photo.net/discuss/threads/client-wont-pay-remaining-balance-already-received-photos.513699/
6. Paraphrase: a freelancer in Pune lost money "because I forgot to follow up with a client."
   — https://dev.to/royalaccount_24fe3bccf48d/how-a-freelancer-went-from-chasing-payments-to-getting-paid-on-time-these-ideas-33m0
7. A Vyapar reviewer on Capterra complained about the "service charge hike every year".
   — https://www.capterra.ca/reviews/180579/vyapar
8. "I also charge my clients for my equipment when it is used; I think that is a mistake so
   many of us make." This is the gear-cost blind spot in a photographer's words.
   — https://www.aphotoeditor.com/2023/04/28/photographers-in-the-business-for-a-long-time-how-much-do-you-make/
   (verified: exact wording found on that page; used on the landing page)

**Source gap:** Reddit blocked both the research agent and a direct `curl` from this machine
(HTTP 302 on old.reddit.com). Reddit quotes are missing. If the owner can paste some threads
from r/IndianPhotography or r/WeddingPhotography, the problem section could use them.

## What they use today

- An Excel or Google Sheets file, often kept separately from the invoicing tool (quote 1).
- HoneyBook, Studio Ninja or Pixieset Studio Manager: client and booking tools priced in USD and
  built around US workflows. None of these, as listed on their own pages, works out gear wear
  or a true profit per shoot.
- Zoho Invoice or Vyapar: strong on GST invoices in India, but these are general invoicing
  tools. They don't know about shoots, gear or deliverables.
- Hand-typed invoices on WhatsApp, with UPI details pasted in **(assumption)**.

## Why they'd switch

1. One number for the month that already subtracts gear wear and software, with no spreadsheet.
2. The invoice comes from the same project, in rupees, with UPI and GST lines, ready to send on WhatsApp.

## Objections (answered in the FAQ)

- "I already have a spreadsheet." It doesn't count gear wear or update as you add costs.
- "Another subscription that goes up every year" (quotes 3, 4, 7). Answer with the real price
  once the owner sets it: **TODO(owner)**.
- "Is my data safe?" Supabase with row-level security, each user sees only their own rows
  (`scripts/rls-check.sh`). Say it plainly, with no badges.
- "Does it work on my phone?" Yes, it is built for phones and can be installed from the browser.
- "Can I use it without GST?" Yes, the PDF prints "not GST registered" when there's no GSTIN.

## Story in 5 lines

1. Pain: a full month of shoots, and you still can't say what you actually earned.
2. Moment: the camera, the Adobe bill and the unpaid balance all come out of that number.
3. Product: Fairlance subtracts shoot costs, software and gear wear for you, per project and per month.
4. Result: one true profit figure, and an invoice with your UPI ID ready to send on WhatsApp.
5. CTA: Try the sample studio (demo login, mock data). Sign-up CTA once live: **TODO(owner)**.

## TODO(owner)

- Price, and whether there's a free tier.
- Real testimonials or usage numbers. Until then, the page has no proof section.
- Reddit quotes (blocked from this machine).
