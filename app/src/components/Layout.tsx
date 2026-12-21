import { NavLink, Outlet } from 'react-router';
import { Leaf, CheckSquare, FileText, Home, Map as MapIcon, Mic, Image, Satellite, Sprout, Warehouse } from 'lucide-react';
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
import { setLang, useLang, type Key, type Lang } from '@/i18n';

const daily: { to: string; key: Key; icon: typeof Home }[] = [
  { to: '/today', key: 'nav.today', icon: Home },
  { to: '/checklist', key: 'nav.checklist', icon: CheckSquare },
  { to: '/reports', key: 'nav.reports', icon: FileText },
  { to: '/voice', key: 'nav.voice', icon: Mic },
];
const farm: { to: string; key: Key; icon: typeof Home }[] = [
  { to: '/map', key: 'nav.map', icon: MapIcon },
  { to: '/satellite', key: 'nav.satellite', icon: Satellite },
  { to: '/zones', key: 'nav.zones', icon: Leaf },
  { to: '/farms', key: 'nav.farms', icon: Warehouse },
  { to: '/phenology', key: 'nav.phenology', icon: Sprout },
  { to: '/uploads', key: 'nav.uploads', icon: Image },
];

// shadcn/ui sidebar: a side bar on desktop, a sheet opened from the header on phones.
export default function Layout() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const { lang, t } = useLang();
  const initials = me.name.replace(' (demo)', '').split(' ').map(w => w[0]).join('').slice(0, 2);

  const link = (item: { to: string; key: Key; icon: typeof Home }) => (
    <SidebarMenuItem key={item.to}>
      <SidebarMenuButton asChild tooltip={t(item.key)}>
        <NavLink to={item.to}>
          <item.icon />
          <span>{t(item.key)}</span>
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
            <SidebarGroupLabel>{t('nav.daily')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{daily.map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>{t('nav.farm')}</SidebarGroupLabel>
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
            <div className="flex min-w-0 flex-1 flex-col gap-1 group-data-[collapsible=icon]:hidden">
            <Select value={lang} onValueChange={v => setLang(v as Lang)}>
              <SelectTrigger size="sm" className="w-full group-data-[collapsible=icon]:hidden" aria-label={t('nav.language')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="pt">Português</SelectItem>
              </SelectContent>
            </Select>
            <Select value={state.me} onValueChange={id => dispatch({ type: 'me/set', id })}>
              <SelectTrigger size="sm" className="w-full group-data-[collapsible=icon]:hidden" aria-label="Signed in as (demo)">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.people.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
