import DashboardShell from "@/components/dashboard/DashboardShell";

export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-screen bg-[#0E0F10] text-white flex flex-col overflow-hidden overflow-x-hidden home-content">
      <DashboardShell>{children}</DashboardShell>
    </div>
  );
}
