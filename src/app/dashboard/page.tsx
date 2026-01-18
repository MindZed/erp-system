import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { fetchDashboardData } from "@/actions/dashboard.actions";
import { UserRole } from "@prisma/client";
import { BasilAdd } from "../components/Svgs/svgs";

// --- Helper Components for Dashboard Layout ---

interface KPICardProps {
    title: string;
    value: number;
    subtext?: string;
    subvalue?: number;
    total?: number;
    color?: string;
}

const KPICard: React.FC<KPICardProps> = ({ title, value, subtext, subvalue, total, color = 'text-primaryRed' }) => (
    <div className="bg-zGrey-1 p-5 rounded-xl shadow-lg flex flex-col space-y-2 border border-zGrey-2 hover:border-zGrey-3 transition-all">
        <h3 className="text-zGrey-3 text-[10px] uppercase font-black tracking-widest">{title}</h3>
        <p className={`text-5xl font-extrabold tracking-tighter ${color}`}>
            {value !== undefined ? value.toString().padStart(2, '0') : "00"}
        </p>
        {(subtext && subvalue !== undefined) && (
            <p className="text-[10px] text-zGrey-3 uppercase font-bold">
                {subtext}: <span className="text-white">{subvalue}</span>
            </p>
        )}
        {total !== undefined && (
            <p className="text-[10px] text-zGrey-3 uppercase font-bold">Total {title}s: <span className="text-white">{total}</span></p>
        )}
    </div>
);

const MockCircularChart = ({ title, percent }: { title: string, percent: number }) => (
    <div className="flex flex-col items-center space-y-2 w-1/2">
        <div className="relative h-20 w-20">
            <div className="h-full w-full rounded-full border-4 border-zGrey-2 absolute"></div>
            <div
                className="h-full w-full rounded-full border-4 border-primaryRed absolute transition-all duration-1000"
                style={{
                    clipPath: `polygon(50% 0%, 50% 50%, 100% 50%, 100% 0%)`,
                    transform: `rotate(${(percent / 100) * 360}deg)`
                }}
            ></div>
            <span className="absolute inset-0 flex items-center justify-center font-bold text-white text-sm">
                {percent}%
            </span>
        </div>
        <p className="text-[10px] uppercase font-black text-zGrey-3 tracking-widest">{title}</p>
    </div>
);

const ProjectOverviewSection = ({ techLead, projects }: any) => {
    const featuredProject = projects && projects.length > 0 ? projects[0] : { name: "No Active Projects", progress: 0 };

    const phases = [
        { id: 'p1', name: 'Deployment', color: 'bg-red-500' },
        { id: 'p2', name: 'Testing', color: 'bg-pink-500' },
        { id: 'p3', name: 'Backend', color: 'bg-green-500' },
        { id: 'p4', name: 'Frontend', color: 'bg-yellow-500' },
        { id: 'p5', name: 'UX/UI', color: 'bg-purple-500' },
        { id: 'p6', name: 'Planning', color: 'bg-indigo-500' },
    ];

    const xAxisDates = ['22 Oct', '29 Oct', '8 Nov', '15 Nov', '22 Nov', '29 Nov', '8 Dec', '15 Dec'];

    return (
        <div className="bg-zGrey-1 p-6 rounded-xl shadow-lg flex flex-col h-full border border-zGrey-2">
            <h3 className="text-white text-xs font-black uppercase tracking-[0.2em] mb-6 text-zGrey-3">Project Overview</h3>

            <div className="border-b border-zGrey-2 pb-6 mb-6">
                <h4 className="text-white text-2xl font-black italic uppercase tracking-tighter">{featuredProject.name}</h4>
                <div className="flex items-center mt-4">
                    <div className="w-full bg-zBlack rounded-full h-1.5 overflow-hidden">
                        <div className="bg-primaryRed h-full transition-all duration-1000" style={{ width: `${featuredProject.progress}%` }}></div>
                    </div>
                    <span className="text-[10px] font-black text-primaryRed ml-3">{featuredProject.progress}%</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold uppercase text-zGrey-3 mt-4 tracking-widest">
                    <p>Lead: <span className="text-white">{techLead || "Not Assigned"}</span></p>
                    <p>Status: <span className="text-active">Active Tracking</span></p>
                </div>
            </div>

            <div className="flex-1 space-y-3">
                {phases.map((phase, idx) => (
                    <div key={phase.id} className="flex items-center text-[9px] font-black uppercase tracking-tighter text-zGrey-3">
                        <span className="w-20">{phase.name}</span>
                        <div className="flex-1 h-2 bg-zBlack rounded-full relative">
                            <div
                                className={`absolute h-full rounded-full ${phase.color} opacity-40`}
                                style={{ width: '40%', left: `${idx * 10}%` }}
                            ></div>
                        </div>
                    </div>
                ))}
                <div className="flex text-[8px] font-bold text-zGrey-3 mt-4 justify-between pl-20 uppercase tracking-widest">
                    {xAxisDates.map((d, i) => <span key={`date-${i}`}>{d}</span>)}
                </div>
            </div>
        </div>
    );
};

// --- MAIN PAGE COMPONENT ---
export default async function DashboardPage() {
    const session = await auth();
    if (!session?.user) redirect('/login');

    const data = await fetchDashboardData();
    const { client, project, talent, projectOverviewList, mockedData } = data;

    const getDeadlineInfo = (endDate: string | Date | null) => {
        if (!endDate) return { text: "No Date", isOver: false };
        const now = new Date();
        const end = new Date(endDate);
        const diffTime = end.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return { text: `${Math.abs(diffDays)}d over`, isOver: true };
        return { text: `${diffDays}d remaining`, isOver: false };
    };

    return (
        <div className="p-8 bg-zBlack min-h-screen text-white">
            <header className="mb-8">
                <h1 className="text-4xl font-black uppercase italic inline-flex gap-3">
                    <span>System</span>
                    <span className="text-primaryRed">Control</span>
                </h1>
                <p className="text-zGrey-3 text-xs font-bold uppercase tracking-widest mt-1 ml-1">
                    Enterprise Resource Overview
                </p>

            </header>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

                {/* KPI SECTION */}
                <div className="lg:col-span-2 grid grid-cols-2 gap-4">
                    <KPICard title="Client" value={client.active} subtext="On Hold" subvalue={client.onHold} total={client.total} />
                    <KPICard title="Project" value={project.active} subtext="Archived" subvalue={project.total - project.active} total={project.total} />
                    <KPICard title="Talent" value={talent.currentlyWorking} subtext="Lead" subvalue={1} total={talent.totalMembers} color="text-active" />
                    <KPICard title="Work Hours" value={mockedData.workHoursTotal} subtext="Yearly" subvalue={mockedData.workHoursThisYear} color="text-yellow-500" />
                </div>

                {/* PROJECT OVERVIEW */}
                <div className="lg:col-span-2">
                    <ProjectOverviewSection techLead={talent.techLead} projects={projectOverviewList} />
                </div>

                {/* WEEKLY CHART */}
                <div className="bg-zGrey-1 p-6 rounded-xl border border-zGrey-2 lg:col-span-2">
                    <h3 className="text-zGrey-3 text-[10px] font-black uppercase tracking-[0.2em] mb-8">Weekly Utilization</h3>
                    <div className="h-48 flex items-end justify-around">
                        {mockedData.weeklyHours.map((item: any, i: number) => (
                            <div key={`weekly-${item.day || i}`} className="flex flex-col items-center h-full justify-end group">
                                <div className="text-[10px] font-bold text-white mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{item.hours}h</div>
                                <div
                                    className="w-10 bg-primaryRed rounded-t-sm transition-all duration-500 hover:bg-white"
                                    style={{ height: `${(item.hours / 10) * 100}%` }}
                                ></div>
                                <span className="text-[10px] font-black uppercase text-zGrey-3 mt-3">{item.day}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* PROJECTS LIST */}
                <div className="bg-zGrey-1 p-6 rounded-xl border border-zGrey-2 lg:col-span-1">
                    <h3 className="text-zGrey-3 text-[10px] font-black uppercase tracking-[0.2em] mb-6">Live Projects</h3>
                    <div className="space-y-4">
                        {projectOverviewList && projectOverviewList.length > 0 ? (
                            projectOverviewList.slice(0, 5).map((p: any, index: number) => {
                                const deadline = getDeadlineInfo(p.endDate);
                                return (
                                    <div key={p.id || `live-proj-${index}`} className="flex flex-col space-y-1">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold truncate pr-4">{p.name}</span>
                                            <span className={`text-[9px] font-black uppercase ${deadline.isOver ? 'text-primaryRed' : 'text-active'}`}>
                                                {deadline.text}
                                            </span>
                                        </div>
                                        <div className="w-full bg-zBlack h-1 rounded-full">
                                            <div className="bg-zGrey-3 h-full rounded-full" style={{ width: `${p.progress}%` }}></div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-xs text-zGrey-3 italic">No active projects found.</p>
                        )}
                    </div>
                </div>

                {/* CIRCULAR DATA */}
                <div className="bg-zGrey-1 p-6 rounded-xl border border-zGrey-2 flex items-center justify-around lg:col-span-1">
                    <MockCircularChart title="Effort" percent={mockedData.contributionPercentage} />
                    <MockCircularChart title="Output" percent={mockedData.salesPercentage} />
                </div>

            </div>
        </div>
    );
}