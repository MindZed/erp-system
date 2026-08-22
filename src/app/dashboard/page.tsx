import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { fetchDashboardData } from "@/actions/dashboard.actions";
import DashboardClient from "./components/DashboardClient";

// --- MAIN PAGE COMPONENT ---
export default async function DashboardPage() {
    const session = await auth();
    if (!session?.user) redirect('/login');

    const data = await fetchDashboardData();

    return <DashboardClient data={data} />;
}