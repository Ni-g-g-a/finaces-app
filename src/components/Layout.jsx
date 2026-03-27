import { Outlet, NavLink } from 'react-router-dom'
import { LayoutDashboard, Wallet, ArrowLeftRight, Upload } from 'lucide-react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/buckets', icon: Wallet, label: 'Budgets' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'History' },
  { to: '/import', icon: Upload, label: 'Import' },
]

export default function Layout() {
  return (
    <div className="flex flex-col min-h-svh bg-zinc-950">
      <main className="flex-1 pb-20 overflow-y-auto">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-zinc-900 border-t border-zinc-800 z-50">
        <div className="flex">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center gap-1 py-3 text-xs transition-colors ${
                  isActive ? 'text-emerald-400' : 'text-zinc-500'
                }`
              }
            >
              <Icon size={22} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
