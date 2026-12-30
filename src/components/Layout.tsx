import { Outlet, useNavigate } from 'react-router-dom';
import { useVault } from '../contexts/VaultContext';
import { ThemeToggle } from './ThemeToggle';
import { Button, IconButton, NavigationBar, TopAppBar } from './ui';

const NAV_ITEMS = [
  { to: '/', icon: 'calendar_month', label: 'Calendar' },
  { to: '/insights', icon: 'trending_up', label: 'Insights' },
  { to: '/history', icon: 'history', label: 'History' },
  { to: '/settings', icon: 'settings', label: 'Settings' },
];

export function Layout() {
  const { lock } = useVault();
  const navigate = useNavigate();

  const handleLock = () => {
    lock();
    navigate('/');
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
        leading={<span className="app-mark" aria-hidden="true">J</span>}
        actions={
          <>
            <ThemeToggle />
            <IconButton icon="lock" label="Lock app" onClick={handleLock} />
          </>
        }
      />

      <main className="responsive">
        <Outlet />
      </main>

      <NavigationBar variant="bar" items={NAV_ITEMS} />
    </div>
  );
}
