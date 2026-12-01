import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ProjectForm } from "./project-form";

export const metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <>
      <Link href="/projects" className="mb-3 inline-flex h-10 items-center gap-1.5 text-sm font-medium text-ink-2"><ArrowLeft className="size-4" aria-hidden /> Projects</Link>
      <PageHeader title="New project" />
      <ProjectForm />
    </>
  );
}
