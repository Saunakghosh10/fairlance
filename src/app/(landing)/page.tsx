import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, FileText, FolderPlus } from "lucide-react";
import { Logo } from "@/components/logo";
import { DemoVideo } from "./demo-video";

// Public landing page for signed-out visitors. Signed-in users never see it:
// src/proxy.ts sends them from "/" to "/dashboard".
// Copy follows docs/landing-brief.md. Only features that work today are sold here.

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3010"),
  title: { absolute: "Fairlance · True profit per shoot, for photographers" },
  description:
    "Fairlance takes shoot costs, software bills and camera wear out of every payment, so you see what each shoot really earned. Then it makes the invoice with your UPI ID, ready for WhatsApp.",
  openGraph: {
    title: "Know what every shoot really earned",
    description: "True profit per shoot and per month, and invoices with your UPI ID. A phone app for photographers in India.",
    images: [{ url: "/demo/poster.png", width: 1280, height: 720 }],
  },
};

const CTA_HREF = "/sign-up";
const CTA_LABEL = "Add your first shoot";

function Cta({ className = "" }: { className?: string }) {
  return (
    <Link
      href={CTA_HREF}
      className={`group inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-navy-800 px-5 text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-navy-950 active:scale-[0.96] ${className}`}
    >
      {CTA_LABEL}
      <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

// The month a photographer actually has: money in, and the costs that live elsewhere.
// An illustration of the problem, labelled as an example, not product data.
const SCATTERED = [
  { where: "Bank app", what: "Wedding balance received", amount: "+ ₹1,10,000", tone: "text-gain" },
  { where: "Card statement", what: "Adobe and cloud storage", amount: "− ₹3,125", tone: "text-ink" },
  { where: "A note to self", what: "Second shooter, travel to Udaipur", amount: "− ₹28,500", tone: "text-ink" },
  { where: "Nowhere", what: "The camera wearing out, shoot by shoot", amount: "?", tone: "text-ink-3" },
  { where: "WhatsApp", what: "“Will pay the rest after the album”", amount: "?", tone: "text-ink-3" },
];

const STEPS = [
  {
    icon: Camera,
    title: "Add your gear and monthly bills once",
    body: "Enter what each camera and lens cost and how many years it will last. Add Adobe, cloud storage and other monthly bills.",
  },
  {
    icon: FolderPlus,
    title: "Add each shoot as it comes",
    body: "Client, deal value, advance received, and what you spent on that shoot: crew, travel, hire.",
  },
  {
    icon: FileText,
    title: "Send the quote or invoice",
    body: "One tap makes a PDF with your UPI ID, and your GSTIN if you have one. Open it, or share it on WhatsApp.",
  },
];

const FAQ = [
  {
    q: "I already keep a spreadsheet. Why switch?",
    a: "A spreadsheet only knows what you type into it. Fairlance works out how much your gear wears down each month from its price and useful life, adds your monthly bills, and updates the profit figure every time you add a cost or a payment. The invoice comes from the same shoot, so you don't type the numbers twice.",
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. Fairlance is built for phones first. Open it in your browser and add it to your home screen, and it opens full screen like an app.",
  },
  {
    q: "I'm not GST registered. Can I still make invoices?",
    a: "Yes. Leave the GSTIN empty and the PDF says you are not GST registered. Your UPI ID goes on every quote and invoice so the client can pay straight away.",
  },
  {
    q: "Who can see my numbers?",
    a: "Only you. Each account can read only its own projects, gear and bills. That rule is enforced in the database itself, not only in the app.",
  },
  {
    q: "What about gear rentals, shoot jobs and client chat?",
    a: "They are not built yet. You can see them in the app marked “coming soon”, and tap the ones you want so we know what to build next. Today Fairlance covers shoots, gear, monthly bills, true profit, and quotes and invoices.",
  },
  // TODO(owner): add "How much does it cost?" once the price is set. Do not publish a price before then.
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only z-50 rounded-[var(--radius-control)] bg-surface px-4 py-3 text-[15px] font-medium text-navy-800 shadow-[var(--shadow-pop)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <Link href="/" aria-label="Fairlance home" className="inline-flex h-11 items-center rounded-[var(--radius-control)]">
          <Logo tone="dark" />
        </Link>
        <nav aria-label="Account" className="flex items-center gap-1">
          <Link
            href="/sign-in"
            className="inline-flex h-11 items-center rounded-[var(--radius-control)] px-3 text-[15px] font-medium text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <main id="main">
        {/* Hero: pain, then promise. */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-16 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12 md:px-8 md:pt-16 md:pb-24">
          <div>
            <p className="text-[15px] font-medium text-navy-800">For photographers in India</p>
            <h1 className="mt-3 text-[40px] leading-[1.08] font-semibold tracking-[-0.02em] text-balance md:text-[52px]">
              Know what every shoot really earned
            </h1>
            <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-pretty text-ink-2">
              Fairlance takes shoot costs, software bills and camera wear out of every payment, so you see your true
              profit per shoot and per month. Then it makes the invoice with your UPI ID, ready for WhatsApp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Cta />
            </div>
          </div>
          <figure>
            <DemoVideo className="shadow-[var(--shadow-pop)]" />
            <figcaption className="mt-3 text-[13px] text-ink-3">
              The real app, recorded in demo mode. Every name and amount is sample data.
            </figcaption>
          </figure>
        </section>

        {/* Problem, shown as the month they actually have. */}
        <section aria-labelledby="problem" className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:gap-16 md:px-8 md:py-24">
            <div>
              <h2 id="problem" className="text-[30px] leading-tight font-semibold tracking-[-0.01em] text-balance md:text-[36px]">
                A busy month, and you still can’t say what you made
              </h2>
              <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-pretty text-ink-2">
                <p>
                  The payment lands in your bank app. The crew and travel are in a note. Adobe is on your card. The
                  balance one client still owes is in a WhatsApp chat.
                </p>
                <p>
                  And the camera that made it all possible loses value with every shoot, but that cost never shows up
                  anywhere. One working photographer who does charge clients for gear calls skipping it “a mistake so many of us
                  make.”
                </p>
              </div>
              <p className="mt-5 text-[13px] text-ink-3">
                Quote from{" "}
                <a
                  href="https://www.aphotoeditor.com/2023/04/28/photographers-in-the-business-for-a-long-time-how-much-do-you-make/"
                  className="underline decoration-line-strong underline-offset-2 hover:text-ink"
                  rel="noopener"
                >
                  “Photographers In The Business For A Long Time, How Much Do You Make?”
                </a>{" "}
                on A Photo Editor.
              </p>
            </div>

            <figure className="self-center">
              <div className="rounded-[var(--radius-card)] border border-line bg-canvas p-2">
                <ul className="divide-y divide-line rounded-[calc(var(--radius-card)-8px)] bg-surface">
                  {SCATTERED.map((row) => (
                    <li key={row.what} className="flex items-center gap-4 px-4 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-ink-3">{row.where}</p>
                        <p className="truncate text-[15px] font-medium">{row.what}</p>
                      </div>
                      <p className={`shrink-0 text-[15px] font-semibold tabular-nums ${row.tone}`}>{row.amount}</p>
                    </li>
                  ))}
                </ul>
                <p className="flex items-center justify-between px-4 pt-3 pb-2 text-[15px]">
                  <span className="font-medium text-ink-2">What you actually made</span>
                  <span className="font-semibold text-ink-3">No idea</span>
                </p>
              </div>
              <figcaption className="mt-3 text-[13px] text-ink-3">An example month, not real figures.</figcaption>
            </figure>
          </div>
        </section>

        {/* What changes, in Fairlance's own numbers. */}
        <section aria-labelledby="solved" className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <h2 id="solved" className="max-w-[40rem] text-[30px] leading-tight font-semibold tracking-[-0.01em] text-balance md:text-[36px]">
            One number for the month, and one for every shoot
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <article className="rounded-[var(--radius-card)] bg-navy-800 p-6 text-white md:col-span-1">
              <p className="text-[15px] font-medium text-white/80">True net profit</p>
              <p className="mt-2 text-[17px] leading-relaxed text-pretty">
                What came in, minus shoot costs, monthly software, gear wear and repairs. The dashboard shows it first,
                with what’s still to collect right under it.
              </p>
            </article>
            <article className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
              <p className="text-[15px] font-medium text-ink-2">Profit per shoot</p>
              <p className="mt-2 text-[17px] leading-relaxed text-pretty">
                Each project shows the deal, what’s been received, what’s due and what that shoot cost you.
                You see which kind of work pays.
              </p>
            </article>
            <article className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
              <p className="text-[15px] font-medium text-ink-2">Gear wear, worked out</p>
              <p className="mt-2 text-[17px] leading-relaxed text-pretty">
                Enter a body’s price and how long it will last. Fairlance spreads that over the months and counts
                it as a cost, so the camera stops being free.
              </p>
            </article>
          </div>
        </section>

        {/* How it works, matched to the real flow. */}
        <section aria-labelledby="how" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
            <h2 id="how" className="text-[30px] leading-tight font-semibold tracking-[-0.01em] md:text-[36px]">
              How it works
            </h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
              {STEPS.map(({ icon: Icon, title, body }, i) => (
                <li key={title}>
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-[var(--radius-control)] bg-navy-50 text-navy-800">
                      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="text-[15px] font-medium text-ink-3 tabular-nums">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-[20px] leading-snug font-semibold text-balance">{title}</h3>
                  <p className="mt-2 text-[16px] leading-relaxed text-pretty text-ink-2">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* No proof section: there are no real testimonials or usage numbers yet. TODO(owner). */}
        {/* No pricing section: no price is set yet. TODO(owner). */}

        <section aria-labelledby="faq" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-16 md:px-8 md:py-24">
            <h2 id="faq" className="text-[30px] leading-tight font-semibold tracking-[-0.01em] md:text-[36px]">
              Questions
            </h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                    {q}
                    <span
                      aria-hidden
                      className="relative size-4 shrink-0 text-ink-3 before:absolute before:top-1/2 before:left-0 before:h-[1.5px] before:w-4 before:-translate-y-1/2 before:bg-current after:absolute after:top-0 after:left-1/2 after:h-4 after:w-[1.5px] after:-translate-x-1/2 after:bg-current after:transition-transform after:duration-200 group-open:after:scale-y-0"
                    />
                  </summary>
                  <p className="pb-5 text-[16px] leading-relaxed text-pretty text-ink-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="final" className="bg-navy-950 text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between md:px-8 md:py-20">
            <h2 id="final" className="max-w-[32rem] text-[30px] leading-tight font-semibold tracking-[-0.01em] text-balance md:text-[36px]">
              See what this month really earned
            </h2>
            <Link
              href={CTA_HREF}
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-white px-5 text-[15px] font-semibold text-navy-950 transition-[background-color,transform] duration-150 hover:bg-navy-50 active:scale-[0.96]"
            >
              {CTA_LABEL}
              <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[13px] text-ink-3 md:flex-row md:justify-between md:px-8">
        <p>Fairlance, made in India for photographers and small studios.</p>
        {/* TODO(owner): privacy policy and terms pages, then link them here. */}
        <Link href="/sign-in" className="inline-flex min-h-11 items-center self-start hover:text-ink md:self-auto">
          Sign in
        </Link>
      </footer>
    </div>
  );
}
