import { useEffect, useState } from 'react'
import { Building2, Check, ChevronsUpDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { act } from './helpers'
import { type DemoRole, type Scenario, scenarios } from './model'
import { useDemoStore } from './store'
import { WORKSPACES } from './workspaces'

export function DemoControls() {
  return (
    <>
      <WorkspaceSwitcher />
      <PresenterPanel />
    </>
  )
}

function WorkspaceSwitcher() {
  const role = useDemoStore((s) => s.data.role)
  const dispatch = useDemoStore((s) => s.dispatch)
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='outline'
          size='sm'
          aria-label='Switch workspace'
          className='gap-2'
        >
          <Building2 className='size-3.5 text-muted-foreground' />
          {WORKSPACES[role].name}
          <ChevronsUpDown className='size-3 text-muted-foreground' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        <DropdownMenuLabel className='text-xs font-normal text-muted-foreground'>
          Workspace
        </DropdownMenuLabel>
        {(Object.keys(WORKSPACES) as DemoRole[]).map((key) => (
          <DropdownMenuItem
            key={key}
            onSelect={() => dispatch({ type: 'role', role: key })}
          >
            <div>
              <p className='text-sm'>{WORKSPACES[key].name}</p>
              <p className='text-xs text-muted-foreground'>
                {WORKSPACES[key].label}
              </p>
            </div>
            {key === role && <Check className='ms-auto size-4' />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Hidden controls for whoever is presenting. Opens with Shift + D. */
function PresenterPanel() {
  const data = useDemoStore((s) => s.data)
  const scenario = useDemoStore((s) => s.scenario)
  const setScenario = useDemoStore((s) => s.setScenario)
  const reset = useDemoStore((s) => s.reset)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest?.('input, textarea, select, [contenteditable]'))
        return
      if (e.key === 'D' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey)
        setOpen((value) => !value)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const openWindows = data.periods.filter(
    (p) =>
      p.status === 'sealed' &&
      !p.graceExpired &&
      p.dispute === 'none' &&
      !data.settlements.some((s) => s.periodId === p.id)
  )
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Presenter controls</DialogTitle>
          <DialogDescription>
            Set up the next step of a walkthrough. Shift + D opens this panel.
          </DialogDescription>
        </DialogHeader>
        <label className='flex flex-col gap-1.5 text-sm font-medium'>
          Next telemetry period
          <select
            aria-label='Telemetry scenario'
            className='h-9 rounded-md border bg-background px-3 text-sm font-normal'
            value={scenario}
            onChange={(e) => setScenario(e.target.value as Scenario)}
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <span className='text-xs font-normal text-muted-foreground'>
            {scenarios.find((s) => s.id === scenario)?.description}
          </span>
        </label>
        <div className='space-y-2'>
          <p className='text-sm font-medium'>Proof windows</p>
          {openWindows.map((p) => (
            <div
              key={p.id}
              className='flex items-center justify-between gap-3 text-sm'
            >
              <span className='font-mono text-xs'>{p.id}</span>
              <Button
                size='sm'
                variant='outline'
                onClick={() => act({ type: 'grace', id: p.id })}
              >
                Close proof window
              </Button>
            </div>
          ))}
          {!openWindows.length && (
            <p className='text-xs text-muted-foreground'>
              No sealed period is waiting for a proof.
            </p>
          )}
        </div>
        <Button
          variant='outline'
          onClick={() => {
            reset()
            setOpen(false)
            toast.success('Workspace restored')
          }}
        >
          Reset workspace
        </Button>
      </DialogContent>
    </Dialog>
  )
}
