"use client";

import { ArrowRight, Eye, EyeOff, Lock, Mail, Store } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Field } from "@/components/field";
import { googleSignInAction, signInAction, signUpAction, type AuthState } from "./actions";

function RoundSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={label}
      className="grid size-16 shrink-0 place-items-center rounded-full bg-navy-800 text-white shadow-[0_6px_16px_rgb(30_37_143/0.32)] transition-[background-color,transform] duration-150 hover:bg-navy-950 active:scale-[0.96] disabled:opacity-60"
    >
      {pending ? (
        <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
      ) : (
        <ArrowRight className="size-6" strokeWidth={2} aria-hidden />
      )}
    </button>
  );
}

function PasswordField({ autoComplete }: { autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field
      label="Password"
      hideLabel
      icon={Lock}
      name="password"
      type={show ? "text" : "password"}
      placeholder="Password"
      autoComplete={autoComplete}
      required
      minLength={autoComplete === "new-password" ? 8 : undefined}
      suffix={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="-mr-2 grid size-10 place-items-center rounded-lg text-ink-3 hover:text-ink"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-[18px]" strokeWidth={1.75} /> : <Eye className="size-[18px]" strokeWidth={1.75} />}
        </button>
      }
    />
  );
}

function Message({ state }: { state: AuthState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-[var(--radius-control)] bg-loss-bg px-3.5 py-2.5 text-sm text-loss">
        {state.error}
      </p>
    );
  if (state.info)
    return (
      <p role="status" className="rounded-[var(--radius-control)] bg-gain-bg px-3.5 py-2.5 text-sm text-gain">
        {state.info}
      </p>
    );
  return null;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.5 5.5 0 0 1-2.4 3.62v3h3.88c2.27-2.1 3.57-5.18 3.57-8.81z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.28a7.2 7.2 0 0 1 0-4.56V6.61H1.28a12 12 0 0 0 0 10.78l4.01-3.11z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.8l3.44-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.28 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77z" />
    </svg>
  );
}

export function SignInForm({ initialError }: { initialError?: string }) {
  const [state, action] = useActionState(signInAction, { error: initialError });
  const [gState, gAction, gPending] = useActionState(googleSignInAction, {});
  return (
    <div className="flex flex-1 flex-col">
      <form action={gAction}>
        <button
          type="submit"
          disabled={gPending}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-[var(--radius-control)] border border-line-strong bg-surface text-[15px] font-medium text-ink transition-[background-color,transform] duration-150 hover:bg-canvas active:scale-[0.96]"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </form>
      {gState.error && <div className="mt-3"><Message state={gState} /></div>}

      <div className="my-5 flex items-center gap-3 text-sm text-ink-3">
        <span className="h-px flex-1 bg-line" />
        or with email
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={action} className="flex flex-1 flex-col gap-3" noValidate>
        <Field label="Email" hideLabel icon={Mail} name="email" type="email" inputMode="email" placeholder="Email" autoComplete="email" defaultValue={state.fields?.email} required />
        <PasswordField autoComplete="current-password" />
        <Message state={state} />
        <div className="mt-auto flex items-center justify-between gap-4 pt-6">
          <p className="text-[15px] text-ink-2">
            New here?{" "}
            <Link href="/sign-up" className="font-medium text-navy-800 underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
          <RoundSubmit label="Sign in" />
        </div>
      </form>
    </div>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, {});
  return (
    <form action={action} className="flex flex-1 flex-col gap-3" noValidate>
      <Field label="Studio name" hideLabel icon={Store} name="studioName" placeholder="Studio or business name" autoComplete="organization" defaultValue={state.fields?.studioName} required />
      <Field label="Email" hideLabel icon={Mail} name="email" type="email" inputMode="email" placeholder="Email" autoComplete="email" defaultValue={state.fields?.email} required />
      <PasswordField autoComplete="new-password" />
      <p className="text-sm text-ink-3">Your bills will carry a link like fairlance.in/golden-hour-3f9a2c</p>
      <Message state={state} />
      <div className="mt-auto flex items-center justify-between gap-4 pt-6">
        <p className="text-[15px] text-ink-2">
          Have an account?{" "}
          <Link href="/sign-in" className="font-medium text-navy-800 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
        <RoundSubmit label="Create account" />
      </div>
    </form>
  );
}
