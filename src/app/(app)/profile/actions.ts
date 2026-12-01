"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/data/repo";
import type { StudioPatch } from "@/lib/types";

export type ProfileState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const UPI_RE = /^[\w.-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;
const PHONE_RE = /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;
const MAX_AVATAR = 2 * 1024 * 1024;

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function saveProfileAction(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const { repo } = await requireUser();
  const errs: Record<string, string> = {};

  const studio_name = text(form, "studio_name");
  const phone = text(form, "phone");
  const emergency_contact = text(form, "emergency_contact");
  const upi_id = text(form, "upi_id");
  const blood_group = text(form, "blood_group");
  const is_professional_studio = form.get("is_professional_studio") === "on";
  const gst_not_registered = is_professional_studio && form.get("gst_not_registered") === "on";
  const gstRaw = text(form, "gst_number")?.toUpperCase().replace(/\s/g, "") ?? null;
  const gst_number = is_professional_studio && !gst_not_registered ? gstRaw : null;

  if (!studio_name || studio_name.length < 2) errs.studio_name = "Enter your studio name.";
  if (phone && !PHONE_RE.test(phone)) errs.phone = "Use a 10-digit Indian mobile number.";
  // "Name, number" is fine; it just needs a reachable 10-digit mobile in it
  if (emergency_contact && !/(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/.test(emergency_contact))
    errs.emergency_contact = "Add a 10-digit mobile number, like Ananya, 98310 55555.";
  if (upi_id && !UPI_RE.test(upi_id)) errs.upi_id = "UPI IDs look like name@bank.";
  if (blood_group && !BLOOD.includes(blood_group)) errs.blood_group = "Pick a blood group from the list.";
  if (is_professional_studio && !gst_not_registered) {
    if (!gst_number) errs.gst_number = "Enter your GST number, or tick “Not GST registered”.";
    else if (!GSTIN_RE.test(gst_number)) errs.gst_number = "A GST number has 15 characters, like 19ABCDE1234F1Z5.";
  }

  const avatar = form.get("avatar");
  let avatar_url: string | undefined;
  if (avatar instanceof File && avatar.size > 0) {
    if (!avatar.type.startsWith("image/")) errs.avatar = "Pick an image file.";
    else if (avatar.size > MAX_AVATAR) errs.avatar = "Keep the logo under 2 MB.";
  }
  if (Object.keys(errs).length) return { error: "Fix the marked fields.", fieldErrors: errs };

  try {
    if (avatar instanceof File && avatar.size > 0) avatar_url = await repo.uploadAvatar(avatar);
    const patch: StudioPatch = {
      studio_name: studio_name!,
      phone,
      emergency_contact,
      upi_id,
      blood_group,
      address: text(form, "address"),
      is_professional_studio,
      gst_not_registered,
      gst_number,
      ...(avatar_url ? { avatar_url } : {}),
    };
    await repo.updateStudio(patch);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
