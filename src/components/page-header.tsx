export function PageHeader({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[26px] leading-tight font-semibold text-ink">{title}</h1>
        {sub && <p className="mt-0.5 text-[15px] text-ink-2">{sub}</p>}
      </div>
      {action}
    </header>
  );
}
