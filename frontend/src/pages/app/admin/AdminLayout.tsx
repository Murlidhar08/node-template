import { Outlet } from "react-router-dom";
import { hasAnyRole, useSession } from "@/lib/auth/auth-client";
import { UserRole } from "@/types/enums";
import { AdminNavBar } from "./components/admin-nav-bar";
import { Restricted } from "./components/restricted";

export function AdminLayout() {
  const { data: session } = useSession();

  if (!hasAnyRole(session?.user?.role, [UserRole.admin, UserRole.moderator])) {
    return <Restricted />;
  }

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-w-0 h-full overflow-hidden">
      <AdminNavBar />
      <div className="flex-1 overflow-y-auto mx-auto pt-2 md:p-6">
        <Outlet />
      </div>
    </div>
  );
}
