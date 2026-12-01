import { Suspense } from "react";
import { AuthShell } from "../auth-shell";
import { SignInForm } from "../auth-forms";

export const metadata = { title: "Sign in" };

async function FormWithError({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const { error } = await searchParams;
  return <SignInForm initialError={error === "oauth" ? "Google sign-in didn't finish. Try again." : undefined} />;
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthShell title="Sign in" subtitle="See what your shoots really earned.">
      <Suspense fallback={<SignInForm />}>
        <FormWithError searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
