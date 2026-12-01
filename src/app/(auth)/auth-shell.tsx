import { AuthIllustration } from "@/components/auth-illustration";
import { Logo } from "@/components/logo";
import { brand } from "@/brand";

// Canva layout: navy gradient header with logo + illustration, then a rounded
// white sheet that holds the form. On desktop the same card sits centred.
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-canvas md:grid md:place-items-center md:p-8">
      <div className="brand-gradient flex min-h-dvh flex-col md:min-h-0 md:w-[420px] md:overflow-hidden md:rounded-[var(--radius-sheet)] md:shadow-[var(--shadow-pop)]">
        <header className="px-6 pt-[max(20px,env(safe-area-inset-top))]">
          <Logo />
          {brand.authIllustration ? (
            // eslint-disable-next-line @next/next/no-img-element -- static brand file from src/brand.ts
            <img src={brand.authIllustration} alt="" className="mx-auto mt-4 mb-2 w-auto" style={{ height: brand.authIllustrationHeight }} />
          ) : (
            <AuthIllustration className="mx-auto mt-4 mb-2 w-auto" style={{ height: brand.authIllustrationHeight }} />
          )}
        </header>
        <section className="flex flex-1 flex-col rounded-t-[var(--radius-sheet)] bg-surface px-6 pt-8 pb-8">
          <h1 className="text-[28px] leading-tight font-semibold text-ink">{title}</h1>
          <p className="mt-1 text-[15px] text-ink-2">{subtitle}</p>
          <div className="mt-6 flex flex-1 flex-col">{children}</div>
        </section>
      </div>
    </main>
  );
}
