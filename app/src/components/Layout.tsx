import { NavLink, Outlet } from 'react-router';
import { CheckSquare, FileText, Home, Map as MapIcon, Mic, Image, Satellite, Warehouse } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { useStore } from '@/storeContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const daily = [
  { to: '/today', label: 'Today', icon: Home },
  { to: '/checklist', label: 'Checklist', icon: CheckSquare },
  { to: '/reports', label: 'Reports & goals', icon: FileText },
  { to: '/voice', label: 'Voice notes', icon: Mic },
];
const farm = [
  { to: '/map', label: 'Farm map', icon: MapIcon },
  { to: '/satellite', label: 'Satellite review', icon: Satellite },
  { to: '/farms', label: 'Farm registry', icon: Warehouse },
  { to: '/uploads', label: 'Photos & uploads', icon: Image },
];

// shadcn/ui sidebar: a side bar on desktop, a sheet opened from the header on phones.
export default function Layout() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const initials = me.name.replace(' (demo)', '').split(' ').map(w => w[0]).join('').slice(0, 2);

  const link = (item: { to: string; label: string; icon: typeof Home }) => (
    <SidebarMenuItem key={item.to}>
      <SidebarMenuButton asChild tooltip={item.label}>
        <NavLink to={item.to}>
          <item.icon />
          <span>{item.label}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-1">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Warehouse className="size-4" />
            </div>
            <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
              <span className="font-semibold">Farm Daily</span>
              <span className="text-xs text-muted-foreground">Demo Farm A</span>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Daily</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{daily.map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Farm</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{farm.map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center gap-2 px-2 py-1">
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="bg-primary/15 text-primary">{initials}</AvatarFallback>
            </Avatar>
            <Select value={state.me} onValueChange={id => dispatch({ type: 'me/set', id })}>
              <SelectTrigger size="sm" className="w-full group-data-[collapsible=icon]:hidden" aria-label="Signed in as (demo)">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.people.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
