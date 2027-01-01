import { NavLink, Outlet } from 'react-router';
import { Droplets, FileText, FlaskConical, Hammer, HardHat, Home, Map as MapIcon, Mic, RotateCcw, SprayCan, Sprout, Warehouse, Wrench, Scissors } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import TeamShare from '@/components/TeamShare';
import WhoIsUsing from './WhoIsUsing';
import UndoBar from '@/components/UndoBar';
import { useStore } from '@/storeContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { setLang, useLang, type Lang } from '@/i18n';
import { farm as farmData } from '@/farm';

type Screen = { to: string; label: string; icon: typeof Home };

// The five daily screens: the first group in the sidebar, and the tab bar on a phone.
const daily: Screen[] = [
  { to: '/today', label: 'Today', icon: Home },
  { to: '/crew-day', label: 'Crew day', icon: Scissors },
  { to: '/work', label: 'Work', icon: Hammer },
  { to: '/voice', label: 'Voice', icon: Mic },
  { to: '/water', label: 'Water', icon: Droplets },
  { to: '/reports', label: 'Report', icon: FileText },
];
const farm: Screen[] = [
  { to: '/spray', label: 'Spray sheet and store', icon: SprayCan },
  { to: '/machines', label: 'Machines and repairs', icon: Wrench },
  { to: '/crews', label: 'Crews and weekly register', icon: HardHat },
  { to: '/samples', label: 'Soil and leaf samples', icon: FlaskConical },
  { to: '/phenology', label: 'Bloom and hull split', icon: Sprout },
  { to: '/blocks', label: 'Blocks from above', icon: MapIcon },
];
// A worker's phone shows the screens for their own work; the water report, reports, crews register and lab samples
// are for the owner and the coordinator. The Satellite page is reached from Blocks from above.
const LEADS_ONLY = ['/water', '/reports', '/crews', '/samples'];

// shadcn/ui sidebar: a side bar on desktop. Phones get a tab bar, and the full menu as a sheet opened from the header.
export default function Layout() {
  const { state, dispatch, sharing } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const { lang, t } = useLang();
  const initials = me.name.split(' ').map(w => w[0]).join('').slice(0, 2);
  const worker = (sharing.role ?? me.role) === 'worker';
  const shown = (list: Screen[]) => (worker ? list.filter(s => !LEADS_ONLY.includes(s.to)) : list);
  const dailyShown = shown(daily);

  const link = (item: Screen) => (
    <SidebarMenuItem key={item.to}>
      <SidebarMenuButton asChild tooltip={t(item.label)}>
        <NavLink to={item.to}>
          <item.icon />
          <span>{t(item.label)}</span>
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
              <span className="font-semibold">Rota Unica</span>
              <span className="text-xs text-muted-foreground">{farmData ? farmData.name : 'Quinta do Exemplo'}</span>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{t('Daily')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{dailyShown.map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>{t('Farm')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{shown(farm).map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <TeamShare />
          {!sharing.code && !farmData && (
            <Button variant="ghost" size="sm" className="justify-start group-data-[collapsible=icon]:hidden" onClick={() => dispatch({ type: 'demo/reset' })}>
              <RotateCcw /> {t('Reset the example data')}
            </Button>
          )}
          <div className="flex items-center gap-2 px-2 py-1">
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="bg-primary/15 text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col gap-1 group-data-[collapsible=icon]:hidden">
            <Select value={lang} onValueChange={v => setLang(v as Lang)}>
              <SelectTrigger size="sm" className="w-full group-data-[collapsible=icon]:hidden" aria-label={t('Language')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="pt">Português</SelectItem>
              </SelectContent>
            </Select>
            {sharing.role ? (
              // A phone in a team is its own person for good; the demo lets anyone try every role.
              <p className="truncate px-2 text-sm group-data-[collapsible=icon]:hidden">{t(state.people.find(p => p.id === sharing.person)?.name ?? '')}</p>
            ) : (
              <Select value={state.me} onValueChange={id => dispatch({ type: 'me/set', id })}>
                <SelectTrigger size="sm" className="w-full group-data-[collapsible=icon]:hidden" aria-label={t('Who’s using this phone')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {state.people.map(p => <SelectItem key={p.id} value={p.id}>{t(p.name)}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <WhoIsUsing />
      <SidebarInset className="min-w-0">
        <Outlet />
        <UndoBar />
        <nav aria-label={t('Main screens')} className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
          {dailyShown.filter(s => worker || s.to !== '/crew-day').map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-1 text-xs ${isActive ? 'font-semibold text-emerald-800' : 'text-muted-foreground'}`}>
              <Icon className="size-5" />
              {t(label)}
            </NavLink>
          ))}
        </nav>
      </SidebarInset>
    </SidebarProvider>
  );
}
