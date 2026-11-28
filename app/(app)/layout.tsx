import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar userEmail={user.email ?? "owner"} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 hidden h-14 items-center border-b border-line bg-bg/80 px-6 backdrop-blur lg:flex">
          <TopBar />
        </header>
        <main className="px-4 pb-16 pt-[4.5rem] lg:px-6 lg:pt-6">{children}</main>
      </div>
    </div>
  );
}
