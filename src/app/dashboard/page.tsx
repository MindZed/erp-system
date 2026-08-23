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
}div className="hidden lg:block col-span-3" />
      </div>
    </div>
  );
}
=======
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
>>>>>>> 721705a1c6122cda0d754f28399a3ee37d439932
