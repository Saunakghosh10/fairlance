"use client";

import { CalendarDays, Clock, IndianRupee, Search } from "lucide-react";
import { startTransition, useActionState, useEffect, useId, useState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { GEAR_CATEGORIES, type CatalogItem, type GearCategory } from "@/lib/types";
import { addGearAction, type GearState } from "../actions";

const LIFE: Record<GearCategory, number> = { Camera: 60, Lens: 84, Drone: 36, Lights: 48, Gimbals: 48, "Action Camera": 36, "Other Items": 36 };

export function GearForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<GearState, FormData>(addGearAction, {});
  const [category, setCategory] = useState<GearCategory>("Camera");
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [hi, setHi] = useState(-1);
  const listId = useId();
  const fe = state.fieldErrors ?? {};

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/gear-catalog?category=${encodeURIComponent(category)}&q=${encodeURIComponent(name)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((d: CatalogItem[]) => { setItems(d); setHi(-1); })
        .catch(() => {});
    }, 120);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [category, name]);

  const pick = (v: string) => { setName(v); setOpen(false); };
  const showList = open && items.length > 0 && !(items.length === 1 && items[0].standard_name === name);

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => action(d)); }}
      className="flex flex-col gap-5 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-2">Category</legend>
        <div className="flex flex-wrap gap-2">
          {GEAR_CATEGORIES.map((c) => (
            <label key={c} className={`flex h-10 cursor-pointer items-center rounded-full border px-4 text-sm transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-navy-700 ${c === category ? "border-navy-800 bg-navy-800 text-white" : "border-line-strong text-ink-2 hover:bg-navy-50"}`}>
              <input type="radio" name="category" value={c} checked={c === category} onChange={() => { setCategory(c); setName(""); }} className="sr-only" />
              {c}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="relative">
        <Field
          label="Model"
          icon={Search}
          name="name"
          value={name}
          placeholder={category === "Lens" ? "Sony FE 24-70mm F2.8 GM II" : "Start typing a model"}
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={hi >= 0 ? `${listId}-${hi}` : undefined}
          error={fe.name}
          hint="Pick from the list or type your own."
          onChange={(e) => { setName(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (!showList) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, items.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
            else if (e.key === "Enter" && hi >= 0) { e.preventDefault(); pick(items[hi].standard_name); }
            else if (e.key === "Escape") setOpen(false);
          }}
        />
        {showList && (
          <ul id={listId} role="listbox" className="absolute inset-x-0 top-[78px] z-20 max-h-64 overflow-auto rounded-[var(--radius-control)] border border-line bg-surface py-1 shadow-[0_8px_24px_rgb(19_21_43/0.12)]">
            {items.map((it, i) => (
              <li
                key={it.standard_name}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === hi}
                onMouseDown={(e) => { e.preventDefault(); pick(it.standard_name); }}
                className={`flex min-h-11 cursor-pointer items-center px-3.5 text-[15px] text-ink ${i === hi ? "bg-navy-50" : "hover:bg-navy-50/60"}`}
              >
                {it.standard_name}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Price paid" icon={IndianRupee} name="purchase_price" type="number" inputMode="numeric" min={0} step={1} placeholder="2,20,000" error={fe.purchase_price} />
        <Field label="Bought on" icon={CalendarDays} name="purchase_date" type="date" max={today} error={fe.purchase_date} />
        <Field key={category} label="Useful life (months)" icon={Clock} name="useful_life_months" type="number" inputMode="numeric" min={1} max={240} defaultValue={LIFE[category]} error={fe.useful_life_months} hint="Used to spread its cost." />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Button type="submit" disabled={pending} className="w-full md:w-auto">{pending ? "Adding…" : "Add gear"}</Button>
        {state.error && <p role="alert" className="text-sm text-loss">{state.error}</p>}
      </div>
    </form>
  );
}
