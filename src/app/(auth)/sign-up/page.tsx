import { AuthShell } from "../auth-shell";
import { SignUpForm } from "../auth-forms";

export const metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <AuthShell title="Create account" subtitle="Free for the first test batch of studios.">
      <SignUpForm />
    </AuthShell>
  );
}
