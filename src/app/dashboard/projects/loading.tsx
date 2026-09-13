import { HeroTableSkeleton } from "@/app/components/ui/HeroSkeleton";

export default function Loading() {
  return (
    <HeroTableSkeleton
      title="Projects"
      subtitle="Fetching active projects and deliverables..."
      rowCount={6}
    />
  );
}