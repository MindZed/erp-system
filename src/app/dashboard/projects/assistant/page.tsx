import Link from "next/link";
import { plannerOptions } from "@/actions/project/planner";
import Planner from "./Planner";

export default async function Assistant({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const target = (await searchParams).project || null;
  const result = await plannerOptions(target);
  return (
    <main className="max-w-5xl mx-auto px-4 py-8 text-white">
      <Link
        href={"/dashboard/projects" + (target ? "/" + target : "")}
        className="text-sm text-zinc-400 hover:text-white"
      >
        ← Back to projects
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight my-5">
        {target ? "Plan additional tasks" : "Create a project with AI"}
      </h1>
      {result.ok ? (
        <Planner options={result.data} target={target} />
      ) : (
        <p role="alert">
          {result.message} Manual project entry is still available.
        </p>
      )}
    </main>
  );
}
