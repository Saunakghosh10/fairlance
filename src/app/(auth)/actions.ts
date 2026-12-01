"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data/repo";

export type AuthState = { error?: string; info?: string; fields?: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signInAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", fields: { email } };
  if (!password) return { error: "Enter your password.", fields: { email } };

  const res = await (await getRepo()).signIn({ email, password });
  if (res.error) return { error: res.error, fields: { email } };
  redirect("/dashboard");
}

export async function signUpAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const studioName = String(form.get("studioName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const fields = { studioName, email };
  if (studioName.length < 2) return { error: "Enter your studio or business name.", fields };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", fields };
  if (password.length < 8) return { error: "Use at least 8 characters for the password.", fields };

  const res = await (await getRepo()).signUp({ email, password, studioName });
  if (res.error) return { error: res.error, fields };
  if (res.needsEmailConfirm) return { info: `We sent a confirmation link to ${email}. Open it to finish signing up.`, fields };
  redirect("/profile?welcome=1");
}

export async function googleSignInAction(): Promise<AuthState> {
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const res = await (await getRepo()).signInWithGoogle(`${origin}/auth/callback`);
  if (res.url) redirect(res.url);
  return { error: res.error ?? "Google sign-in failed. Try again." };
}

export async function signOutAction() {
  await (await getRepo()).signOut();
  redirect("/sign-in");
}
