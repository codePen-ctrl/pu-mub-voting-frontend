
import { useState } from "react";
import { Outlet } from "react-router-dom";

import UserSidebar from "./UserSidebar";
import UserHeader from "./UserHeader";

export default function StudentLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-svh bg-background">
      <UserSidebar
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <main className="min-h-svh md:pl-64">
        <UserHeader
          onMenuClick={() => setMobileOpen((open) => !open)}
        />

        <div className="p-4 pb-24 sm:p-6 sm:pb-24 md:pb-8 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
