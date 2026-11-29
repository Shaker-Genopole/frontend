import { Link } from '@tanstack/react-router'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Coins,
  FileLock2,
  Fingerprint,
  ShieldCheck,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DemoBadge, DemoLink, DemoPage, Metric, Panel } from './components'
import { act, formatTime } from './helpers'
import { isApproved, isCompliant } from './model'
import { useDemoStore } from './store'

export function DemoOverview() {
  const data = useDemoStore((s) => s.data)
  const sealed = data.periods.filter((p) => p.status === 'sealed')
  const compliant = sealed.filter(isCompliant)
  const rewards = data.settlements.reduce((n, s) => n + s.reward, 0)
  const ready = data.periods.filter(
    (p) =>
      p.status === 'sealed' &&
      isCompliant(p) &&
      p.dispute === 'none' &&
      !data.proofs.some((f) => f.periodId === p.id) &&
      !data.settlements.some((s) => s.periodId === p.id)
  )
  const chart = [...sealed]
    .reverse()
    .slice(-12)
    .map((p) => ({
      name: formatTime(p.createdAt),
      latency: p.p95Ms,
      bound: data.agreements.find((a) => a.id === p.agreementId)!.policy
        .maxLatencyMs,
    }))
  const pendingHandovers = data.deployments.filter((d) => !isApproved(d)).length
  return (
    <DemoPage
      title='Verification overview'
      description='A connected view of the hospital gateway, attested evidence and SLA settlement.'
      actions={
        <Button asChild>
          <Link to='/gateway'>
            <Activity className='size-4' />
            Live telemetry
          </Link>
        </Button>
      }
    >
      <div className='relative overflow-hidden rounded-xl border border-teal-700/20 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white sm:p-7'>
        <div className='relative z-10 flex flex-col justify-between gap-6 xl:flex-row xl:items-center'>
          <div className='max-w-xl'>
            <div className='mb-3 flex items-center gap-2 text-[11px] font-medium tracking-widest text-teal-200 uppercase'>
              <span className='size-1.5 rounded-full bg-teal-300' />
              Hospital A · Healthcare edge–cloud pilot
            </div>
            <h3 className='text-2xl leading-tight font-semibold tracking-tight sm:text-3xl'>
              From measured service
              <br />
              to verifiable agreement.
            </h3>
            <p className='mt-3 max-w-md text-sm leading-relaxed text-slate-300'>
              Hospital A owns the measurement key. The provider proves the
              agreed QoS. Every decision remains traceable.
            </p>
            <div className='mt-5 flex flex-wrap gap-2'>
              <Button
                asChild
                size='sm'
                className='bg-teal-300 text-slate-950 hover:bg-teal-200'
              >
                <Link to='/oracle'>
                  Inspect evidence
                  <ArrowRight className='size-3.5' />
                </Link>
              </Button>
              <Button
                asChild
                size='sm'
                variant='outline'
                className='border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white'
              >
                <Link to='/deployments'>Review handover</Link>
              </Button>
            </div>
          </div>
          <div className='grid min-w-0 grid-cols-4 gap-2 xl:min-w-96'>
            {[
              [Activity, 'Gateway', 'A controls'],
              [Fingerprint, 'Oracle', 'A attests'],
              [ShieldCheck, 'ZK proof', 'B proves'],
              [Coins, 'Settlement', 'Sui executes'],
            ].map(([Icon, title, note], i) => {
              const I = Icon as typeof Activity
              return (
                <div
                  key={String(title)}
                  className='relative rounded-lg border border-white/15 bg-white/5 px-2 py-4 text-center'
                >
                  <I className='mx-auto mb-3 size-5 text-teal-200' />
                  <p className='text-xs font-semibold'>{String(title)}</p>
                  <p className='mt-1 text-[10px] text-slate-400'>
                    {String(note)}
                  </p>
                  {i < 3 && (
                    <ArrowRight className='absolute top-7 -right-2.5 z-10 size-3 text-teal-200' />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <Metric
          title='Active agreements'
          value={data.agreements.filter((a) => a.status === 'active').length}
          note={`${data.agreements.filter((a) => a.status === 'proposed').length} proposals awaiting acceptance`}
          icon={<ShieldCheck />}
        />
        <Metric
          title='Compliant evidence'
          value={
            sealed.length
              ? `${Math.round((compliant.length / sealed.length) * 100)}%`
              : '—'
          }
          note={`${compliant.length} / ${sealed.length} sealed measurement periods`}
          icon={<CheckCircle2 />}
        />
        <Metric
          title='Ready to prove'
          value={ready.length}
          note='Compliant, attested and not yet proven'
          icon={<FileLock2 />}
        />
        <Metric
          title='Provider rewards'
          value={`${rewards.toFixed(2)} SUI`}
          note='Released on Sui for proven periods'
          icon={<Coins />}
        />
      </div>
      <div className='grid gap-5 lg:grid-cols-3'>
        <Panel
          title='Measured latency by period'
          description='p95 latency versus the SLA bound. Gateway dispatch → cloud receipt.'
          className='lg:col-span-2'
        >
          <div
            className='h-60 min-w-0'
            role='img'
            aria-label='Latency chart by period'
          >
            <ResponsiveContainer
              width='100%'
              height={240}
              minWidth={1}
              initialDimension={{ width: 600, height: 240 }}
            >
              <AreaChart
                data={chart}
                margin={{ top: 10, right: 18, bottom: 0, left: 0 }}
              >
                <defs>
                  <linearGradient id='demoLatency' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='0%' stopColor='#0d9488' stopOpacity={0.25} />
                    <stop
                      offset='100%'
                      stopColor='#0d9488'
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke='var(--border)'
                  strokeDasharray='3 3'
                />
                <XAxis
                  dataKey='name'
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  tick={{ fill: 'var(--muted-foreground)' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={62}
                  tickFormatter={(ms: number) => `${ms} ms`}
                  tick={{ fill: 'var(--muted-foreground)' }}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--card)',
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <ReferenceLine
                  y={2000}
                  stroke='#f59e0b'
                  strokeDasharray='5 4'
                  label={{
                    value: 'ECG bound · 2 s',
                    position: 'insideBottomLeft',
                    fill: '#b45309',
                    fontSize: 10,
                  }}
                />
                <Area
                  isAnimationActive={false}
                  dataKey='latency'
                  name='p95 latency (ms)'
                  type='monotone'
                  stroke='#0d9488'
                  strokeWidth={2.5}
                  fill='url(#demoLatency)'
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel
          title='Next actions'
          description='Items that need a decision from one of the parties.'
        >
          <div className='space-y-4'>
            {[
              {
                to: '/deployments',
                title: `${pendingHandovers} handover${pendingHandovers === 1 ? '' : 's'} awaiting approval`,
                detail:
                  'Provider confirms installation; consumer approves the key.',
                value: 'pending',
              },
              {
                to: '/proof-lab',
                title: `${ready.length} evidence period${ready.length === 1 ? '' : 's'} ready to prove`,
                detail: 'The provider generates and submits the proof.',
                value: 'sealed',
              },
              {
                to: '/settlements',
                title: `${data.periods.filter((p) => p.dispute === 'open').length} open joint reviews`,
                detail:
                  'Unavailable evidence is reviewed separately from service failure.',
                value: 'review',
              },
            ].map((x) => (
              <Link
                key={x.to}
                to={x.to}
                className='group flex items-start justify-between gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50'
              >
                <div>
                  <p className='text-sm font-medium'>{x.title}</p>
                  <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                    {x.detail}
                  </p>
                </div>
                <ArrowRight className='mt-1 size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
      <Panel
        title='Latest measurement periods'
        description='One consistent record across gateway, oracle, proof and settlement screens.'
        actions={<DemoLink to='/oracle'>All evidence</DemoLink>}
      >
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Agreement</TableHead>
                <TableHead>Samples received</TableHead>
                <TableHead>Evidence</TableHead>
                <TableHead>Decision</TableHead>
                <TableHead className='text-right'>Inspect</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.periods.slice(0, 6).map((p) => {
                const settlement = data.settlements.find(
                  (s) => s.periodId === p.id
                )
                return (
                  <TableRow key={p.id}>
                    <TableCell className='font-mono text-xs'>{p.id}</TableCell>
                    <TableCell className='font-mono text-xs'>
                      {p.agreementId}
                    </TableCell>
                    <TableCell>
                      {p.received} / {p.expected}
                    </TableCell>
                    <TableCell>
                      <DemoBadge value={p.status} />
                    </TableCell>
                    <TableCell>
                      <DemoBadge
                        value={
                          settlement?.kind ??
                          (p.dispute !== 'none'
                            ? 'review'
                            : p.status === 'sealed'
                              ? isCompliant(p)
                                ? 'compliant'
                                : 'breach'
                              : 'pending')
                        }
                      >
                        {settlement?.kind ??
                          (p.dispute !== 'none'
                            ? p.dispute
                            : p.status === 'sealed'
                              ? isCompliant(p)
                                ? 'Ready'
                                : 'QoS breach'
                              : 'Awaiting evidence')}
                      </DemoBadge>
                    </TableCell>
                    <TableCell className='text-right'>
                      <Button size='sm' variant='ghost' asChild>
                        <Link
                          to='/oracle'
                          onClick={() =>
                            act({ type: 'focus-period', id: p.id })
                          }
                        >
                          View evidence
                          <ArrowRight className='size-3' />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <Panel
        title='Recent activity'
        actions={<DemoLink to='/audit-log'>Full audit trail</DemoLink>}
      >
        <div className='space-y-4'>
          {data.audit.slice(0, 4).map((e) => (
            <div key={e.id} className='flex items-start gap-3'>
              <span
                className={`mt-1.5 size-2 shrink-0 rounded-full ${e.tone === 'good' ? 'bg-emerald-500' : e.tone === 'bad' ? 'bg-rose-500' : e.tone === 'warn' ? 'bg-amber-500' : 'bg-sky-500'}`}
              />
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-medium'>
                  {e.action}
                  <span className='ml-2 font-mono text-xs text-muted-foreground'>
                    {e.subject}
                  </span>
                </p>
                <p className='mt-1 text-xs text-muted-foreground'>{e.detail}</p>
              </div>
              <span className='text-xs text-muted-foreground'>
                {formatTime(e.time)}
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </DemoPage>
  )
}
