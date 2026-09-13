import { HeroTableSkeleton } from "@/app/components/ui/HeroSkeleton";

export default function Loading() {
  return (
    <HeroTableSkeleton
      title="Outreach Campaigns"
      subtitle="Loading campaign performance and automated outreach..."
      rowCount={5}
    />
  );
}
