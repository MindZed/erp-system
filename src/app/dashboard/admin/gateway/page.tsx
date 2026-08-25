import { getGatewayDashboardStats } from "@/actions/gateway.actions";
import GatewayDashboardClient from "./components/GatewayDashboardClient";

export default async function GatewayDashboardPage(props: any) {
  const searchParams = await props.searchParams;
  const page = searchParams?.page ? Number(searchParams.page) : 1;
  const stats = await getGatewayDashboardStats(page);
  return <GatewayDashboardClient stats={stats} />;
}
