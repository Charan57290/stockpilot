import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import RoleGate from '../auth/RoleGate';
import { Button } from '../components/ui';

const navigation = [
  { to: '/', label: 'Overview', end: true },
  { to: '/products', label: 'Products' },
  { to: '/categories', label: 'Categories' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/stock-in', label: 'Stock in' },
  { to: '/stock-out', label: 'Stock out' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/alerts', label: 'Low-stock alerts' },
  { to: '/reports/inventory', label: 'Inventory report' },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-white lg:flex lg:flex-col">
        <Brand />
        <Navigation />
        <div className="mt-auto border-t border-line p-4">
          <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
          <p className="mt-0.5 text-xs capitalize text-muted">{user?.role} account</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-line bg-white/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="lg:hidden"><Brand compact /></div>
            <div className="hidden text-sm text-muted sm:block">Inventory workspace</div>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden text-sm font-medium text-ink sm:block">{user?.name}</span>
              <RoleGate roles={['admin']}>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold capitalize text-brand-700">{user?.role}</span>
              </RoleGate>
              <Button variant="secondary" className="min-h-9 px-3 text-xs" onClick={logout}>Sign out</Button>
              <Button
                variant="ghost"
                className="min-h-9 px-3 text-xs lg:hidden"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-label="Toggle navigation"
              >
                Menu
              </Button>
            </div>
          </div>
          {menuOpen && (
            <div className="mt-3 border-t border-line pt-3 lg:hidden">
              <Navigation onNavigate={() => setMenuOpen(false)} />
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Brand({ compact = false }) {
  return (
    <div className={`flex items-center gap-3 ${compact ? '' : 'border-b border-line px-6 py-5'}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 font-black text-white">S</div>
      <div>
        <p className="font-bold tracking-tight text-ink">StockPilot</p>
        {!compact && <p className="text-xs text-muted">Inventory workspace</p>}
      </div>
    </div>
  );
}

function Navigation({ onNavigate }) {
  return (
    <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible lg:p-4">
      {navigation.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) => `whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-ink'}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
