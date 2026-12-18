import { NavLink, Outlet } from 'react-router';
import { CheckSquare, FileText, Home, Map as MapIcon, Mic } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { to: '/today', label: 'Today', icon: Home },
  { to: '/map', label: 'Map', icon: MapIcon },
  { to: '/checklist', label: 'Checklist', icon: CheckSquare },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/voice', label: 'Voice', icon: Mic },
];

// Bottom bar on phones, side bar on desktop. Same five destinations in both.
export default function Layout() {
  return (
    <div className="min-h-svh bg-muted/30 md:flex">
      <aside className="hidden w-56 shrink-0 flex-col gap-1 border-r bg-background p-4 md:flex">
        <p className="mb-4 text-lg font-semibold">Farm Daily</p>
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </aside>
      <main className="min-w-0 flex-1 pb-24 md:pb-8">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-background md:hidden">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn('flex flex-1 flex-col items-center gap-1 py-2 text-xs', isActive ? 'text-primary' : 'text-muted-foreground')
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
