import { HeroTableSkeleton } from "@/app/components/ui/HeroSkeleton";

export default function Loading() {
  return (
    <HeroTableSkeleton
      title="Invoices & Billing"
      subtitle="Synchronizing financial records and payment statuses..."
      rowCount={6}
    />
  );
}
