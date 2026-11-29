import { useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { LIVE_API } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PageShell } from '@/components/page-shell'
import { act, downloadJson } from './helpers'
import {
  type Command,
  type DemoRole,
  type Period,
  type Policy,
  availability,
} from './model'
import { useDemoStore } from './store'
import { WORKSPACES } from './workspaces'

const tones: Record<string, string> = {
  approved:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  active:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  compliant:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  submitted:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  verified:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  reward:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  online:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  accepted:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  sealed: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  generated: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  collected: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  proposed:
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  pending:
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  unavailable:
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  review:
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  duplicate:
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  penalty: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  blocked: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  rejected:
    'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  breach: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  offline: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
}
export function DemoBadge({
  value,
  children,
}: {
  value: string
  children?: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap capitalize',
        tones[value] ?? 'border-border bg-muted text-muted-foreground'
      )}
    >
      {children ?? value.replace(/_/g, ' ')}
    </span>
  )
}
export function DemoPage({
  title,
  description,
  children,
  actions,
}: {
  title: string
  description: string
  children: ReactNode
  actions?: ReactNode
}) {
  return (
    <PageShell
      title={title}
      description={description}
      actions={LIVE_API ? undefined : actions}
    >
      {LIVE_API ? (
        <Info warning>
          This workspace is not available for the connected API yet.
        </Info>
      ) : (
        <div className='flex flex-col gap-5'>{children}</div>
      )}
    </PageShell>
  )
}
export function Panel({
  title,
  description,
  children,
  className,
  actions,
}: {
  title: string
  description?: string
  children: ReactNode
  className?: string
  actions?: ReactNode
}) {
  return (
    <Card className={cn('gap-4 shadow-none', className)}>
      <CardHeader>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <CardTitle className='text-base'>{title}</CardTitle>
          {actions}
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
export function Metric({
  title,
  value,
  note,
  icon,
}: {
  title: string
  value: ReactNode
  note: string
  icon?: ReactNode
}) {
  return (
    <Card className='gap-3 shadow-none'>
      <CardHeader className='flex flex-row items-center justify-between gap-2 pb-0'>
        <CardDescription className='font-medium'>{title}</CardDescription>
        <span className='text-muted-foreground [&_svg]:size-4'>{icon}</span>
      </CardHeader>
      <CardContent>
        <div className='text-3xl font-semibold tracking-tight tabular-nums'>
          {value}
        </div>
        <p className='mt-1 text-xs text-muted-foreground'>{note}</p>
      </CardContent>
    </Card>
  )
}
export function Info({
  children,
  warning = false,
}: {
  children: ReactNode
  warning?: boolean
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed',
        warning
          ? 'border-amber-500/25 bg-amber-500/5 text-amber-800 dark:text-amber-300'
          : 'border-sky-500/20 bg-sky-500/5 text-sky-900 dark:text-sky-300'
      )}
    >
      <ShieldCheck className='mt-0.5 size-4 shrink-0' />
      <div>{children}</div>
    </div>
  )
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <div className='rounded-lg border border-dashed px-5 py-10 text-center'>
      <p className='text-sm font-medium'>{title}</p>
      <p className='mx-auto mt-1 max-w-md text-sm text-muted-foreground'>
        {description}
      </p>
      {children && <div className='mt-4'>{children}</div>}
    </div>
  )
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <label className='flex min-w-0 flex-col gap-1.5 text-sm font-medium'>
      {label}
      {children}
      {hint && (
        <span className='text-xs font-normal text-muted-foreground'>
          {hint}
        </span>
      )}
    </label>
  )
}
export const selectClass =
  'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring'
export function ActionButton({
  command,
  children,
  allowed,
  disabled,
  reason,
  variant = 'default',
  delay = 0,
  stages,
  onDone,
  className,
}: {
  command: Command
  children: ReactNode
  allowed?: DemoRole | DemoRole[]
  disabled?: boolean
  reason?: string
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive'
  delay?: number
  /** Progress labels shown in turn while the action runs. */
  stages?: string[]
  onDone?: () => void
  className?: string
}) {
  const role = useDemoStore((s) => s.data.role)
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState(0)
  const permitted =
    !allowed ||
    (Array.isArray(allowed) ? allowed.includes(role) : allowed === role)
  const why = !permitted
    ? `Available to ${(Array.isArray(allowed) ? allowed : [allowed!]).map((r) => WORKSPACES[r].name).join(' or ')}`
    : disabled
      ? reason
      : undefined
  return (
    <span title={why} className='inline-flex'>
      <Button
        size='sm'
        className={className}
        variant={variant}
        disabled={busy || !permitted || disabled}
        onClick={async () => {
          const generation = useDemoStore.getState().generation
          setBusy(true)
          try {
            const parts = stages?.length ?? 1
            for (let i = 0; i < parts; i++) {
              setStage(i)
              if (delay)
                await new Promise((resolve) =>
                  setTimeout(resolve, delay / parts)
                )
            }
            if (
              generation === useDemoStore.getState().generation &&
              act(command)
            )
              onDone?.()
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy && <Loader2 className='size-3.5 animate-spin' />}
        {busy && stages ? stages[stage] : children}
      </Button>
    </span>
  )
}
export function RoleNote({ role }: { role: DemoRole }) {
  const current = useDemoStore((s) => s.data.role)
  return current !== role ? (
    <p className='text-xs text-muted-foreground'>
      Handled by{' '}
      <span className='font-medium text-foreground'>
        {WORKSPACES[role].name}
      </span>
      . Your workspace has read access here.
    </p>
  ) : null
}
export function Hash({
  value,
  full = false,
}: {
  value: string | null
  full?: boolean
}) {
  return value ? (
    <span
      title={value}
      className={cn(
        'font-mono text-xs',
        full ? 'break-all' : 'whitespace-nowrap'
      )}
    >
      {full
        ? value
        : value.length > 24
          ? `${value.slice(0, 13)}…${value.slice(-8)}`
          : value}
    </span>
  ) : (
    <span className='text-xs text-muted-foreground'>Not finalized</span>
  )
}
export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      size='icon'
      variant='ghost'
      className='size-7'
      aria-label='Copy identifier'
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        } catch {
          toast.error(
            'Clipboard is unavailable. Select and copy the identifier instead.'
          )
        }
      }}
    >
      {copied ? <Check className='size-3' /> : <Copy className='size-3' />}
    </Button>
  )
}
export function ExportButton({ name, data }: { name: string; data: unknown }) {
  return (
    <Button
      variant='outline'
      size='sm'
      onClick={() => downloadJson(name, data)}
    >
      <Download className='size-3.5' />
      Export JSON
    </Button>
  )
}
export function PolicyChecks({
  period,
  policy,
}: {
  period: Period
  policy: Policy
}) {
  const unknown = period.status === 'blocked' || period.status === 'unavailable'
  return (
    <div className='grid gap-3 sm:grid-cols-3'>
      {[
        {
          label: 'Latency quorum',
          value: `${period.latencyPct}%`,
          target: `≥ ${policy.quorumPct}% within ${policy.maxLatencyMs} ms`,
          ok: period.checks.latency,
        },
        {
          label: 'Sample availability',
          value: `${availability(period)}%`,
          target: `≥ ${policy.availabilityPct}% · ${period.received}/${period.expected} samples`,
          ok: period.checks.availability,
        },
        {
          label: 'Maximum update gap',
          value: `${period.maxGapSec} s`,
          target: `≤ ${policy.maxGapSec} s`,
          ok: period.checks.interval,
        },
      ].map((c) => (
        <div
          key={c.label}
          className={cn(
            'rounded-lg border p-3',
            unknown
              ? 'border-amber-500/20 bg-amber-500/5'
              : c.ok
                ? 'border-emerald-500/20 bg-emerald-500/5'
                : 'border-rose-500/20 bg-rose-500/5'
          )}
        >
          <p className='text-xs text-muted-foreground'>{c.label}</p>
          <div className='my-1 flex items-center justify-between gap-2'>
            <span className='text-xl font-semibold tabular-nums'>
              {unknown ? '—' : c.value}
            </span>
            <DemoBadge
              value={unknown ? 'unavailable' : c.ok ? 'compliant' : 'breach'}
            >
              {unknown ? 'Unknown' : c.ok ? 'Pass' : 'Breach'}
            </DemoBadge>
          </div>
          <p className='text-[11px] text-muted-foreground'>{c.target}</p>
        </div>
      ))}
    </div>
  )
}
export function DemoLink({
  to,
  children,
}: {
  to: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
    >
      {children}
      <ArrowUpRight className='size-3' />
    </Link>
  )
}
