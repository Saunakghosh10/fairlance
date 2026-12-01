"use client";

import { Camera, Droplet, IdCard, MapPin, Phone, PhoneCall, Store, Wallet } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import type { Studio } from "@/lib/types";
import { saveProfileAction, type ProfileState } from "./actions";

function Save({ pending }: { pending: boolean }) {
  return (
    <Button type="submit" disabled={pending} className="w-full md:w-auto">
      {pending ? "Saving…" : "Save profile"}
    </Button>
  );
}

function Check({ name, label, hint, checked, onChange }: { name: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2">
      <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-navy-800" />
      <span>
        <span className="block text-[15px] font-medium text-ink">{label}</span>
        {hint && <span className="block text-sm text-ink-3">{hint}</span>}
      </span>
    </label>
  );
}

export function ProfileForm({ studio }: { studio: Studio }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfileAction, {});
  const [pro, setPro] = useState(studio.is_professional_studio);
  const [noGst, setNoGst] = useState(studio.gst_not_registered);
  const [preview, setPreview] = useState<string | null>(studio.avatar_url);
  const fileRef = useRef<HTMLInputElement>(null);
  const fe = state.fieldErrors ?? {};

  useEffect(() => () => { if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview); }, [preview]);

  return (
    // Submitted by hand, not via <form action>: React resets a form after an
    // action, which would untick the controlled checkboxes in the DOM while
    // their state still says ticked, so the next save would drop GST settings.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-5"
    >
      <section className="rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-navy-50 text-navy-800 outline-1 -outline-offset-1 outline-black/10 transition-transform duration-150 active:scale-[0.96]"
            aria-label="Change studio logo"
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="size-full object-cover" />
            ) : (
              <span className="text-2xl font-semibold">{studio.studio_name.slice(0, 1).toUpperCase()}</span>
            )}
            <span className="absolute right-0 bottom-0 grid size-7 place-items-center rounded-full bg-navy-800 text-white ring-2 ring-surface">
              <Camera className="size-3.5" strokeWidth={2} aria-hidden />
            </span>
          </button>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink">{studio.studio_name}</p>
            <p className="truncate text-sm text-ink-3">fairlance.in/{studio.slug}</p>
            {fe.avatar && <p className="mt-1 text-sm text-loss">{fe.avatar}</p>}
          </div>
          <input
            ref={fileRef}
            type="file"
            name="avatar"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Studio logo"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setPreview(URL.createObjectURL(f));
              else setPreview(studio.avatar_url);
            }}
          />
        </div>
      </section>

      <section className="grid gap-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:grid-cols-2 md:p-6">
        <h2 className="text-[17px] font-semibold text-ink md:col-span-2">Studio details</h2>
        <Field label="Studio name" icon={Store} name="studio_name" defaultValue={studio.studio_name} error={fe.studio_name} required autoComplete="organization" />
        <Field label="Phone" icon={Phone} name="phone" type="tel" inputMode="tel" defaultValue={studio.phone ?? ""} placeholder="98300 12345" error={fe.phone} autoComplete="tel" />
        <Field label="Address" icon={MapPin} name="address" defaultValue={studio.address ?? ""} placeholder="Street, area, city" className="md:col-span-2" autoComplete="street-address" />
        <Field label="UPI ID" icon={Wallet} name="upi_id" defaultValue={studio.upi_id ?? ""} placeholder="studio@okaxis" hint="Printed on your bills so clients can pay." error={fe.upi_id} autoCapitalize="none" />
      </section>

      <section className="grid gap-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:grid-cols-2 md:p-6">
        <div className="md:col-span-2">
          <h2 className="text-[17px] font-semibold text-ink">Safety on shoots</h2>
          <p className="text-sm text-ink-3">Only you can see these.</p>
        </div>
        <div>
          <label htmlFor="blood_group" className="mb-1.5 block text-sm font-medium text-ink-2">Blood group</label>
          <div className={`flex h-12 items-center gap-3 rounded-[var(--radius-control)] border bg-surface px-3.5 focus-within:border-navy-700 ${fe.blood_group ? "border-loss" : "border-line-strong"}`}>
            <Droplet className="size-[18px] text-ink-3" strokeWidth={1.75} aria-hidden />
            <select id="blood_group" name="blood_group" defaultValue={studio.blood_group ?? ""} className="h-full flex-1 bg-transparent text-ink outline-none">
              <option value="">Not set</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => <option key={b}>{b}</option>)}
            </select>
          </div>
        </div>
        <Field label="Emergency contact" icon={PhoneCall} name="emergency_contact" type="tel" inputMode="tel" defaultValue={studio.emergency_contact ?? ""} placeholder="Name, 98300 54321" error={fe.emergency_contact} />
      </section>

      <section className="rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6">
        <h2 className="text-[17px] font-semibold text-ink">Tax</h2>
        <Check name="is_professional_studio" label="Professional studio" hint="Adds your GST number to bills." checked={pro} onChange={setPro} />
        {pro && (
          <div className="fade-enter mt-2 flex flex-col gap-1 border-t border-line pt-3">
            <Check name="gst_not_registered" label="Not GST registered (under ₹20L)" hint="Bills will say GST not applicable." checked={noGst} onChange={setNoGst} />
            {!noGst && (
              <Field label="GST number" icon={IdCard} name="gst_number" defaultValue={studio.gst_number ?? ""} placeholder="19ABCDE1234F1Z5" maxLength={15} autoCapitalize="characters" error={fe.gst_number} className="mt-1" />
            )}
          </div>
        )}
      </section>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Save pending={pending} />
        <p role="status" aria-live="polite" className={`text-sm ${state.error ? "text-loss" : "text-gain"}`}>
          {state.error ?? (state.ok ? "Profile saved." : "")}
        </p>
      </div>
    </form>
  );
}
