import { Outlet } from 'react-router-dom';

export default function AuthLayout({ children }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-brand-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-cyan-100/70 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-xl font-black text-white shadow-lg shadow-brand-500/25">S</div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink">StockPilot</h1>
          <p className="mt-1 text-sm text-muted">Inventory, made clear.</p>
        </div>
        <div className="rounded-3xl border border-white bg-white/90 p-6 shadow-panel backdrop-blur sm:p-8">
          {children || <Outlet />}
        </div>
      </div>
    </main>
  );
}
