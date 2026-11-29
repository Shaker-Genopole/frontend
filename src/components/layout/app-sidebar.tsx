import { Link } from '@tanstack/react-router'
import { Logo } from '@/assets/logo'
import { useAuthStore } from '@/stores/auth-store'
import { LIVE_API } from '@/lib/api'
import { useLayout } from '@/context/layout-provider'
import { useSession } from '@/hooks/use-session'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
// import { AppTitle } from './app-title'
import { useDemoStore } from '@/features/demo/store'
import { WORKSPACES } from '@/features/demo/workspaces'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'
import { TeamSwitcher } from './team-switcher'

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const { auth } = useAuthStore()
  useSession()
  const role = useDemoStore((s) => s.data.role)
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        {LIVE_API ? (
          <TeamSwitcher teams={sidebarData.teams} />
        ) : (
          <Link
            to='/'
            className='flex items-center gap-2.5 rounded-lg px-2 py-3'
          >
            <Logo className='size-9 shrink-0' />
            <div className='min-w-0'>
              <p className='text-sm font-semibold tracking-tight'>
                ZK-SLA Console
              </p>
              <p className='mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground'>
                HEALTHCARE VERIFICATION
              </p>
            </div>
          </Link>
        )}

        {/* Replace <TeamSwitch /> with the following <AppTitle />
         /* if you want to use the normal app title instead of TeamSwitch dropdown */}
        {/* <AppTitle /> */}
      </SidebarHeader>
      <SidebarContent>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser
          user={
            !LIVE_API
              ? { ...WORKSPACES[role], avatar: '' }
              : auth.user
                ? {
                    name: auth.user.organisation ?? auth.user.email,
                    email: auth.user.email,
                    avatar: '',
                  }
                : sidebarData.user
          }
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
