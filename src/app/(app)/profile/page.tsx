import { LogOut } from "lucide-react";
import { Suspense } from "react";
import { signOutAction } from "@/app/(auth)/actions";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Profile" };

async function Content({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const [{ repo, user }, { welcome }] = await Promise.all([requireUser(), searchParams]);
  const studio = await repo.getStudio();
  if (!studio) return <p className="text-ink-2">We couldn&apos;t find your studio. Sign out and in again.</p>;
  return (
    <>
      <PageHeader
        title="Studio profile"
        sub={welcome ? "Welcome aboard. Add your details so your bills look right." : user.email}
        action={
          <form action={signOutAction}>
            <button className="flex h-10 items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-medium text-ink-2 hover:bg-surface">
              <LogOut className="size-4" strokeWidth={1.75} aria-hidden /> Sign out
            </button>
          </form>
        }
      />
      <ProfileForm studio={studio} />
    </>
  );
}

export default function ProfilePage({ searchParams }: PageProps<"/profile">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-surface" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
