import { Radio } from 'lucide-react'
import { LIVE_API } from '@/lib/api'
import { SUI_NETWORK } from '@/lib/sui'
import { Badge } from '@/components/ui/badge'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { DemoControls } from '@/features/demo/controls'

type PageShellProps = {
  title: string
  description: string
  actions?: React.ReactNode
  children: React.ReactNode
}

/** Common header + heading for the ZK-SLA console pages. */
export function PageShell({
  title,
  description,
  actions,
  children,
}: PageShellProps) {
  return (
    <>
      <Header fixed>
        <Search className='me-auto hidden sm:inline-flex' />
        {LIVE_API ? (
          <Badge variant='outline' className='hidden gap-1 sm:inline-flex'>
            <Radio className='size-3' />
            {`Live data, Sui ${SUI_NETWORK}`}
          </Badge>
        ) : (
          <DemoControls />
        )}
        <ThemeSwitch />
        <div className='hidden lg:block'>
          <ConfigDrawer />
        </div>
        <div className='hidden sm:block'>
          <ProfileDropdown />
        </div>
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>{title}</h2>
            <p className='max-w-3xl text-muted-foreground'>{description}</p>
          </div>
          {actions}
        </div>
        {children}
      </Main>
    </>
  )
}
