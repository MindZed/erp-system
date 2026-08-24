import { getGatewayDashboardStats } from "@/actions/gateway.actions";
import GatewayDashboardClient from "./components/GatewayDashboardClient";

export default async function GatewayDashboardPage() {
  const stats = await getGatewayDashboardStats();
  return <GatewayDashboardClient stats={stats} />;
}
