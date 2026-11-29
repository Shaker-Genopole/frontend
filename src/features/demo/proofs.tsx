import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Check,
  CheckCircle2,
  Clock3,
  FileCode2,
  Fingerprint,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  PolicyChecks,
  RoleNote,
  selectClass,
} from './components'
import { act, formatTime } from './helpers'
import { isCompliant } from './model'
import { useDemoStore } from './store'

export function DemoProofLab() {
  const data = useDemoStore((s) => s.data)
  const p =
    data.periods.find((p) => p.id === data.selectedPeriodId) ?? data.periods[0]
  const a = p && data.agreements.find((a) => a.id === p.agreementId)
  const proof = p && data.proofs.find((f) => f.periodId === p.id)
  const settled = p && data.settlements.some((s) => s.periodId === p.id)
  const canProve =
    p &&
    p.status === 'sealed' &&
    isCompliant(p) &&
    p.dispute === 'none' &&
    !p.graceExpired &&
    !settled
  const steps = [
    {
      title: 'Collect',
      caption: 'Gateway receipts',
      done: p?.status === 'collected' || p?.status === 'sealed',
    },
    {
      title: 'Attest',
      caption: 'Consumer evidence root',
      done: p?.status === 'sealed',
    },
    { title: 'Prove', caption: 'Private witness', done: Boolean(proof) },
    {
      title: 'Verify',
      caption: 'Public statement',
      done: proof && proof.status !== 'generated',
    },
    {
      title: 'Settle',
      caption: 'Sui transaction',
      done: proof?.status === 'submitted',
    },
  ]
  return (
    <DemoPage
      title='Proof Lab'
      description='Walk through an evidence-bound SLA proof, verification and settlement on Sui.'
      actions={<DemoLink to='/zk-proofs'>Open proof ledger</DemoLink>}
    >
      {p && a ? (
        <>
          <div className='flex flex-wrap items-center gap-3'>
            <select
              aria-label='Proof period'
              className={`${selectClass} sm:w-80`}
              value={p.id}
              onChange={(e) =>
                act({ type: 'focus-period', id: e.target.value })
              }
            >
              {data.periods.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.id} · {x.agreementId} · period {x.index + 1}
                </option>
              ))}
            </select>
            <DemoBadge value={p.status} />
            {proof && <DemoBadge value={proof.status} />}
            {p.dispute !== 'none' && (
              <DemoBadge value='review'>{p.dispute}</DemoBadge>
            )}
          </div>
          <div className='grid gap-2 sm:grid-cols-5'>
            {steps.map((step, i) => (
              <div
                key={step.title}
                className={`flex items-center gap-3 rounded-lg border p-4 ${step.done ? 'border-emerald-500/25 bg-emerald-500/5' : 'bg-muted/20'}`}
              >
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step.done ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'}`}
                >
                  {step.done ? <Check className='size-3.5' /> : i + 1}
                </span>
                <div>
                  <p className='text-sm font-medium'>{step.title}</p>
                  <p className='text-[10px] text-muted-foreground'>
                    {step.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <PolicyChecks period={p} policy={a.policy} />
          <div className='grid gap-5 lg:grid-cols-5'>
            <Panel
              title='Proof execution'
              description={`${p.id} · ${a.title}`}
              className='lg:col-span-3'
            >
              <div className='space-y-4'>
                <div className='flex items-start gap-3 rounded-lg border p-4'>
                  <Fingerprint className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
                  <div className='min-w-0'>
                    <p className='mb-1 text-xs text-muted-foreground'>
                      Attested evidence root
                    </p>
                    <Hash value={p.root} full />
                  </div>
                </div>
                <dl className='grid grid-cols-2 gap-4 text-xs'>
                  {[
                    ['Circuit', 'sla_compliance · v2'],
                    ['Proof system', 'Groth16 · BLS12-381'],
                    [
                      'Witness',
                      `${p.received} received / ${p.expected} expected`,
                    ],
                    ['Public inputs', '8 signals'],
                    [
                      'Proving time',
                      proof ? `${proof.provingMs} ms` : 'Not generated',
                    ],
                    [
                      'Verification',
                      proof ? `${proof.verifyMs} ms` : 'Not verified',
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className='text-muted-foreground'>{label}</dt>
                      <dd className='mt-1 font-medium'>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className='flex flex-wrap gap-2'>
                  <ActionButton
                    command={{ type: 'prove', id: p.id }}
                    allowed='provider'
                    disabled={!canProve || Boolean(proof)}
                    reason='Requires compliant, sealed evidence and an open proof window'
                    delay={1700}
                    stages={[
                      'Loading witness…',
                      'Proving…',
                      'Serialising proof…',
                    ]}
                  >
                    <FileCode2 className='size-3.5' />
                    Generate proof
                  </ActionButton>
                  {proof && (
                    <>
                      <ActionButton
                        variant='outline'
                        command={{ type: 'verify', id: proof.id }}
                        disabled={
                          proof.status !== 'generated' ||
                          p.dispute !== 'none' ||
                          settled
                        }
                        delay={700}
                        stages={['Verifying…']}
                      >
                        <ShieldCheck className='size-3.5' />
                        Verify proof
                      </ActionButton>
                      <ActionButton
                        command={{ type: 'submit', id: proof.id }}
                        allowed='provider'
                        disabled={
                          proof.status !== 'verified' ||
                          p.dispute !== 'none' ||
                          p.graceExpired ||
                          settled
                        }
                        reason='Verify first; the agreement must be active and within its grace window'
                        delay={1400}
                        stages={['Submitting…', 'Awaiting finality…']}
                      >
                        <Upload className='size-3.5' />
                        Submit & settle
                      </ActionButton>
                    </>
                  )}
                </div>
                <RoleNote role='provider' />
                {!canProve && !proof && (
                  <Info warning>
                    {p.status === 'collected'
                      ? 'Finalize the period in Oracle & evidence before proving.'
                      : p.status === 'blocked' || p.status === 'unavailable'
                        ? 'Source evidence is blocked or unavailable. Open a review; do not create a compliance proof.'
                        : !isCompliant(p)
                          ? 'This period violates a QoS condition. A valid compliance witness cannot be constructed.'
                          : 'This period is settled, disputed or past its proof deadline.'}
                  </Info>
                )}
                {proof?.status === 'submitted' && (
                  <div className='rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-4'>
                    <p className='flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400'>
                      <CheckCircle2 className='size-4' />
                      Settlement completed
                    </p>
                    <p className='mt-2 text-xs'>
                      {a.reward} SUI reward released to {a.provider}.
                    </p>
                    <p className='mt-1 font-mono text-xs text-muted-foreground'>
                      {proof.tx}
                    </p>
                    <div className='mt-3'>
                      <DemoLink to='/settlements'>Inspect payout</DemoLink>
                    </div>
                  </div>
                )}
              </div>
            </Panel>
            <Panel
              title='Verification statement'
              description='The only inputs the verifier receives.'
              className='lg:col-span-2'
            >
              {proof ? (
                <>
                  <div className='space-y-2'>
                    {proof.publicInputs.map((value, i) => (
                      <div key={i} className='rounded-md border px-3 py-2'>
                        <p className='mb-1 text-[10px] text-muted-foreground'>
                          {
                            [
                              'Evidence root',
                              'Agreement tag',
                              'Period index',
                              'Max latency (ms)',
                              'Latency quorum (bp)',
                              'Availability (bp)',
                              'Max interval (s)',
                              'Deployment commitment',
                            ][i]
                          }
                        </p>
                        <Hash value={value} full />
                      </div>
                    ))}
                  </div>
                  <div className='mt-4'>
                    <ExportButton name={proof.id} data={proof} />
                  </div>
                </>
              ) : (
                <Empty
                  title='No proof artifact yet'
                  description='Generate a proof to inspect the statement and export its metadata.'
                />
              )}
            </Panel>
          </div>
        </>
      ) : (
        <Empty
          title='No periods available'
          description='Create an agreement and collect telemetry first.'
        >
          <Button asChild variant='outline'>
            <Link to='/gateway'>Open gateway</Link>
          </Button>
        </Empty>
      )}
    </DemoPage>
  )
}

export function DemoProofLedger() {
  const data = useDemoStore((s) => s.data)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [inspect, setInspect] = useState<string | null>(null)
  const proof = data.proofs.find((f) => f.id === inspect)
  const rows = data.proofs.filter(
    (f) =>
      `${f.id} ${f.agreementId} ${f.periodId}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === 'all' || f.status === status)
  )
  return (
    <DemoPage
      title='ZK proof ledger'
      description='A shared record of generated artifacts, verification and on-chain submission.'
      actions={
        <Button asChild>
          <Link to='/proof-lab'>Open Proof Lab</Link>
        </Button>
      }
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Proof artifacts'
          value={data.proofs.length}
          note='Generated for sealed evidence'
          icon={<FileCode2 />}
        />
        <Metric
          title='Verified / submitted'
          value={data.proofs.filter((f) => f.status !== 'generated').length}
          note='Accepted by the verifier'
          icon={<ShieldCheck />}
        />
        <Metric
          title='Proof size'
          value='192 B'
          note='Groth16 · BLS12-381, constant'
          icon={<Clock3 />}
        />
      </div>
      <Panel
        title='Proof artifacts'
        description='Every artifact references the evidence root it was generated for.'
      >
        <div className='mb-4 flex flex-wrap gap-3'>
          <Input
            aria-label='Search proofs'
            placeholder='Search proof, agreement or period…'
            className='sm:max-w-xs'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label='Proof status'
            className={`${selectClass} sm:w-48`}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value='all'>All statuses</option>
            <option value='generated'>Generated</option>
            <option value='verified'>Verified</option>
            <option value='submitted'>Submitted</option>
          </select>
        </div>
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proof / period</TableHead>
                <TableHead>Agreement</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Proving / verify</TableHead>
                <TableHead>Transaction</TableHead>
                <TableHead className='text-right'>Artifact</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>
                    <p className='font-mono text-xs font-medium'>{f.id}</p>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      {f.periodId} · {formatTime(f.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell className='font-mono text-xs'>
                    {f.agreementId}
                  </TableCell>
                  <TableCell>
                    <DemoBadge value={f.status} />
                  </TableCell>
                  <TableCell className='text-xs'>
                    {f.provingMs} / {f.verifyMs} ms
                  </TableCell>
                  <TableCell>
                    <Hash value={f.tx ?? 'Not submitted'} />
                  </TableCell>
                  <TableCell className='text-right'>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => setInspect(f.id)}
                    >
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!rows.length && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className='py-10 text-center text-muted-foreground'
                  >
                    No matching proof artifacts.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <Dialog
        open={Boolean(proof)}
        onOpenChange={(open) => !open && setInspect(null)}
      >
        <DialogContent className='max-h-[85svh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>{proof?.id} · proof artifact</DialogTitle>
            <DialogDescription>
              Artifact metadata and the public inputs checked by the verifier.
            </DialogDescription>
          </DialogHeader>
          {proof && (
            <>
              <pre className='max-h-96 overflow-auto rounded-lg bg-muted/50 p-4 text-xs'>
                {JSON.stringify(proof, null, 2)}
              </pre>
              <div className='flex items-center justify-between gap-2'>
                <Button variant='outline' size='sm' asChild>
                  <Link
                    to='/proof-lab'
                    onClick={() => {
                      act({ type: 'focus-period', id: proof.periodId })
                      setInspect(null)
                    }}
                  >
                    Inspect pipeline
                  </Link>
                </Button>
                <ExportButton name={proof.id} data={proof} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </DemoPage>
  )
}
