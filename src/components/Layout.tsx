import { Outlet, useNavigate } from "react-router-dom";
import { useLockApp } from "../hooks/useLockApp";
import { InstallNotice } from "./install/InstallNotice";
import { WhatsNewNotice } from "./release/WhatsNewNotice";
import { ThemeToggle } from "./ThemeToggle";
import { Button, IconButton, NavigationBar, TopAppBar } from "./ui";

const NAV_ITEMS = [
  { to: "/", icon: "calendar_month", label: "Calendar" },
  { to: "/insights", icon: "trending_up", label: "Insights" },
  { to: "/history", icon: "history", label: "History" },
  { to: "/settings", icon: "settings", label: "Settings" },
];

export function Layout() {
  const lockApp = useLockApp();
  const navigate = useNavigate();

  const handleLock = () => {
    lockApp();
    navigate("/");
  };

  return (
    <div className="app-shell">
      <NavigationBar variant="drawer" items={NAV_ITEMS}>
        <div className="max" />
        <Button variant="text" icon="lock" onClick={handleLock}>
          Lock App
        </Button>
      </NavigationBar>

      <TopAppBar
        title="Juno"
        leading={<span className="app-mark" aria-hidden="true" />}
        actions={
          <>
            <ThemeToggle />
            <IconButton icon="lock" label="Lock app" onClick={handleLock} />
          </>
        }
      />

      <main className="responsive">
        <WhatsNewNotice />
        <InstallNotice />
        <Outlet />
      </main>

      <NavigationBar variant="bar" items={NAV_ITEMS} />
    </div>
  );
}
