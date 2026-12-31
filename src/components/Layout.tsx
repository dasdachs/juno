import { Outlet, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLockApp } from "../hooks/useLockApp";
import { InstallNotice } from "./install/InstallNotice";
import { WhatsNewNotice } from "./release/WhatsNewNotice";
import { ThemeToggle } from "./ThemeToggle";
import { Button, IconButton, NavigationBar, TopAppBar } from "./ui";

const DESTINATIONS = [
  { to: "/", icon: "calendar_month", label: "nav.calendar" },
  { to: "/insights", icon: "trending_up", label: "nav.insights" },
  { to: "/history", icon: "history", label: "nav.history" },
  { to: "/settings", icon: "settings", label: "nav.settings" },
] as const;

export function Layout() {
  const { t } = useTranslation();
  const lockApp = useLockApp();
  const navigate = useNavigate();

  const navItems = DESTINATIONS.map((item) => ({ ...item, label: t(item.label) }));

  const handleLock = () => {
    lockApp();
    navigate("/");
  };

  return (
    <div className="app-shell">
      <NavigationBar variant="drawer" items={navItems}>
        <div className="max" />
        <Button variant="text" icon="lock" onClick={handleLock}>
          {t("common.lockApp")}
        </Button>
      </NavigationBar>

      <TopAppBar
        title={t("common.appName")}
        leading={<span className="app-mark" aria-hidden="true" />}
        actions={
          <>
            <ThemeToggle />
            <IconButton icon="lock" label={t("nav.lockApp")} onClick={handleLock} />
          </>
        }
      />

      <main className="responsive">
        <WhatsNewNotice />
        <InstallNotice />
        <Outlet />
      </main>

      <NavigationBar variant="bar" items={navItems} />
    </div>
  );
}
