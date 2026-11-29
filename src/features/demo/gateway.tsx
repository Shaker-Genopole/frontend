import { useState } from 'react'
import {
  Activity,
  Fingerprint,
  Play,
  Radio,
  Router,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ActionButton,
  DemoBadge,
  DemoLink,
  DemoPage,
  Empty,
  ExportButton,
  Hash,
  Info,
  Metric,
  Panel,
  RoleNote,
  selectClass,
} from './components'
import { act, formatTime } from './helpers'
import { useDemoStore } from './store'
import { TelemetryTrace } from './telemetry-trace'

export function DemoGateway() {
  const data = useDemoStore((s) => s.data)
  const active = data.agreements.filter((a) => a.status === 'active')
  const agreement =
    active.find((a) => a.id === data.selectedAgreementId) ?? active[0]
  const period =
    data.periods.find((p) => p.id === data.selectedPeriodId) ?? data.periods[0]
  const scenario = useDemoStore((s) => s.scenario)
  const [progress, setProgress] = useState(1)
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(0)
  const filtered =
    period?.receipts.filter((r) =>
      `${r.id} ${r.device} ${r.status}`
        .toLowerCase()
        .includes(filter.toLowerCase())
    ) ?? []
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 8) - 1)
  )
  const deployment =
    agreement && data.deployments.find((d) => d.id === agreement.deploymentId)
  const exhausted =
    agreement &&
    data.periods.filter((p) => p.agreementId === agreement.id).length >=
      agreement.totalPeriods
  // The trace follows the selected agreement, not a period of another one.
  const shown =
    period && (!agreement || period.agreementId === agreement.id)
      ? period
      : data.periods.find((p) => p.agreementId === agreement?.id)
  const shownAgreement =
    shown && data.agreements.find((a) => a.id === shown.agreementId)
  const received = shown
    ? shown.receipts.filter(
        (r) =>
          r.status === 'accepted' &&
          (progress >= 1 ||
            Date.parse(r.sentAt) <=
              Date.parse(shown.createdAt) -
                shownAgreement!.policy.windowSec * 1000 * (1 - progress))
      ).length
    : 0
  function replay() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now()
    const frame = (now: number) => {
      const value = Math.min(1, (now - start) / 2600)
      setProgress(value)
      if (value < 1) requestAnimationFrame(frame)
    }
    setProgress(0)
    requestAnimationFrame(frame)
  }
  return (
    <DemoPage
      title='Gateway & telemetry'
      description='Samples pass through the consumer-owned verification gateway, which records a signed receipt for each one.'
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Gateways online'
          value={`${data.deployments.filter((d) => d.online).length} / ${data.deployments.length}`}
          note='Controlled by Hospital A'
          icon={<Router />}
        />
        <Metric
          title='Accepted samples'
          value={data.periods
            .reduce((n, p) => n + p.received, 0)
            .toLocaleString()}
          note='Duplicates never inflate the count'
          icon={<Activity />}
        />
        <Metric
          title='Blocked submissions'
          value={data.periods.reduce(
            (n, p) => n + (p.status === 'blocked' ? p.rejectedCount : 0),
            0
          )}
          note='Wrong source or changed payload'
          icon={<ShieldAlert />}
        />
      </div>
      <div className='grid gap-5 lg:grid-cols-3'>
        <Panel
          title='Measurement window'
          description={
            agreement && deployment
              ? `${deployment.name} · ${deployment.gatewayId} · ${agreement.policy.windowSec} s window`
              : 'No active agreement'
          }
          className='lg:col-span-2'
          actions={
            <DemoBadge
              value={
                progress < 1
                  ? 'collected'
                  : deployment && !deployment.online
                    ? 'offline'
                    : 'online'
              }
            >
              {progress < 1
                ? 'Recording'
                : deployment && !deployment.online
                  ? 'Gateway paused'
                  : 'Listening'}
            </DemoBadge>
          }
        >
          {shown && shownAgreement ? (
            <>
              <TelemetryTrace
                period={shown}
                policy={shownAgreement.policy}
                progress={progress}
              />
              <div className='mt-2 grid grid-cols-4 gap-2 rounded-lg bg-muted/40 p-3'>
                {[
                  ['Expected', shown.expected],
                  ['Received', received],
                  ['Duplicates', progress < 1 ? '—' : shown.duplicateCount],
                  [
                    'Refused / missing',
                    progress < 1 ? '—' : shown.rejectedCount,
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className='text-[11px] text-muted-foreground'>{label}</p>
                    <p className='mt-1 text-lg font-semibold tabular-nums'>
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Empty
              title='No measurement yet'
              description='Collect the first period of this agreement to see its samples.'
            />
          )}
          <div className='mt-4 flex flex-wrap items-center gap-3'>
            <select
              aria-label='Active SLA'
              className={`${selectClass} sm:w-72`}
              value={agreement?.id ?? ''}
              onChange={(e) =>
                act({ type: 'focus-agreement', id: e.target.value })
              }
            >
              {!active.length && <option value=''>No active agreement</option>}
              {active.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.title}
                </option>
              ))}
            </select>
            {agreement ? (
              <ActionButton
                command={{
                  type: 'collect',
                  agreementId: agreement.id,
                  scenario,
                }}
                allowed='consumer'
                disabled={exhausted || progress < 1}
                reason='All periods collected; create a new agreement'
                delay={300}
                onDone={replay}
              >
                <Play className='size-3.5' />
                Collect period
              </ActionButton>
            ) : (
              <DemoLink to='/sla-contracts'>Activate an SLA first</DemoLink>
            )}
            <DemoLink to='/oracle'>Inspect evidence</DemoLink>
          </div>
          <div className='mt-3'>
            <RoleNote role='consumer' />
          </div>
          {exhausted && (
            <p className='mt-3 text-xs text-amber-700 dark:text-amber-400'>
              Every period has been collected. Settle this SLA or propose a new
              one.
            </p>
          )}
        </Panel>
        <Panel
          title='Verification gateways'
          description='Key custody remains with the consumer.'
        >
          <div className='space-y-4'>
            {data.deployments.map((d) => (
              <div key={d.id} className='rounded-lg border p-3'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='font-mono text-xs font-medium'>{d.gatewayId}</p>
                  <DemoBadge value={d.online ? 'online' : 'offline'} />
                </div>
                <p className='my-2 text-xs text-muted-foreground'>{d.name}</p>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[11px] text-muted-foreground'>
                    Hospital A · key v{d.keyVersion}
                  </span>
                  <ActionButton
                    variant='outline'
                    command={{ type: 'gateway', id: d.id }}
                    allowed='consumer'
                  >
                    {d.online ? 'Pause' : 'Restore'}
                  </ActionButton>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Info>
        Measurement boundary: gateway dispatch → cloud ingest receipt. Sensor
        timestamps are metadata; the SLA is evaluated on gateway and receipt
        times.
      </Info>
      <Panel
        title='Receipt stream'
        description='Events of the selected period. Receipts carry device aliases, never patient names or records.'
        actions={
          period && (
            <ExportButton
              name={`receipts-${period.id}`}
              data={period.receipts}
            />
          )
        }
      >
        {data.periods.length ? (
          <>
            <div className='mb-4 flex flex-wrap gap-3'>
              <select
                aria-label='Receipt period'
                className={`${selectClass} sm:w-64`}
                value={period?.id ?? ''}
                onChange={(e) => {
                  act({ type: 'focus-period', id: e.target.value })
                  setPage(0)
                }}
              >
                {data.periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.agreementId} · period {p.index + 1}
                  </option>
                ))}
              </select>
              <Input
                aria-label='Filter receipts'
                placeholder='Filter device, event or status…'
                className='sm:max-w-xs'
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value)
                  setPage(0)
                }}
              />
              {period && <DemoBadge value={period.status} />}
            </div>
            <div className='overflow-x-auto rounded-lg border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Sequence</TableHead>
                    <TableHead>Latency</TableHead>
                    <TableHead>Gateway observed</TableHead>
                    <TableHead>Validation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered
                    .slice(currentPage * 8, currentPage * 8 + 8)
                    .map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className='font-mono text-xs'>
                          {r.id}
                        </TableCell>
                        <TableCell>
                          <span className='inline-flex items-center gap-1.5 text-xs'>
                            <Fingerprint className='size-3' />
                            {r.device}
                          </span>
                        </TableCell>
                        <TableCell className='text-xs'>{r.sequence}</TableCell>
                        <TableCell>
                          {r.status === 'accepted' ? `${r.latencyMs} ms` : '—'}
                        </TableCell>
                        <TableCell className='text-xs text-muted-foreground'>
                          {formatTime(r.sentAt)}
                        </TableCell>
                        <TableCell>
                          <DemoBadge value={r.status} />
                          {r.reason && (
                            <p className='mt-1 max-w-56 text-[11px] text-muted-foreground'>
                              {r.reason}
                            </p>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  {!filtered.length && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className='py-10 text-center text-muted-foreground'
                      >
                        {period?.status === 'unavailable'
                          ? 'Gateway unavailable. No measurement evidence was collected.'
                          : 'No matching receipts.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            <div className='mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground'>
              <span>
                {filtered.length} events · period evidence{' '}
                <Hash value={period?.root ?? null} />
              </span>
              <div className='flex items-center gap-2'>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={currentPage === 0}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </Button>
                <span>
                  {currentPage + 1} /{' '}
                  {Math.max(1, Math.ceil(filtered.length / 8))}
                </span>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={(currentPage + 1) * 8 >= filtered.length}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        ) : (
          <Empty
            title='No telemetry yet'
            description='Select an active SLA and collect a period above.'
          />
        )}
      </Panel>
      <div className='grid gap-4 sm:grid-cols-3'>
        {[
          [
            Radio,
            'Sensors report',
            'Device aliases, sequence numbers and a payload commitment.',
          ],
          [
            Fingerprint,
            'Gateway validates',
            'Registered source, event uniqueness and the signed-envelope context.',
          ],
          [
            ShieldAlert,
            'Oracle finalizes',
            'A complete period is sealed before a provider can request a proof.',
          ],
        ].map(([Icon, title, text]) => {
          const I = Icon as typeof Radio
          return (
            <div
              key={String(title)}
              className='flex gap-3 rounded-lg border p-4'
            >
              <I className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
              <div>
                <p className='text-sm font-medium'>{String(title)}</p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  {String(text)}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </DemoPage>
  )
}
