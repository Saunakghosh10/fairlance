// Same rule as public.slugify + handle_new_user in the migrations:
// cleaned studio name + "-" + first 6 characters of user_id.
export function slugify(value: string) {
  const s = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || "studio";
}

export function studioSlug(studioName: string, userId: string) {
  return `${slugify(studioName).slice(0, 40)}-${userId.slice(0, 6)}`;
}
