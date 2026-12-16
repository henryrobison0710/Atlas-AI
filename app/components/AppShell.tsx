
import Sidebar from "./Sidebar";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#070d19] text-white md:flex">
      <Sidebar />
      <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">
        {children}
      </main>
    </div>
  );
}

