import { HeroTableSkeleton } from "@/app/components/ui/HeroSkeleton";

export default function Loading() {
  return (
    <HeroTableSkeleton
      title="Clients"
      subtitle="Loading client portfolios and account records..."
      rowCount={6}
    />
  );
}