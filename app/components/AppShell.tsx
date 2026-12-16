import Sidebar from "./Sidebar";
import { AtlasSettingsProvider } from "./AtlasSettingsProvider";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AtlasSettingsProvider>
      <div className="atlas-shell min-h-screen bg-[var(--background)] text-[var(--foreground)] md:flex">
        <Sidebar />
        <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">{children}</main>
      </div>
    </AtlasSettingsProvider>
  );
}
