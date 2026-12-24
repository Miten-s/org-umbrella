import { Outlet } from "react-router-dom";
import AppHeader from "./AppHeader";
import AppFooter from "./AppFooter";

/** Every signed-in page: the service's menus on top, the page, the user's tools below. */
const AppLayout: React.FC = () => (
  <div className="mx-auto flex min-h-screen max-w-[2400px] flex-col">
    <AppHeader />
    <main className="min-w-0 flex-1 p-4 md:p-6">
      <Outlet />
    </main>
    <AppFooter />
  </div>
);

export default AppLayout;
