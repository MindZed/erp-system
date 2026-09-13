import { HeroTableSkeleton } from "@/app/components/ui/HeroSkeleton";

export default function Loading() {
  return (
    <HeroTableSkeleton
      title="User Management"
      subtitle="Loading team members, roles and directory permissions..."
      rowCount={6}
    />
  );
}