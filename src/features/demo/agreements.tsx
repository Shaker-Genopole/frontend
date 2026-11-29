import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Coins, FileCheck2, Plus, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
  Field,
  Hash,
  Metric,
  Panel,
  selectClass,
} from './components'
import { act } from './helpers'
import { isApproved } from './model'
import { useDemoStore } from './store'

export function ProposeDialog({
  open,
  onOpenChange,
  provider = 'MedEdge Cloud',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  provider?: string
}) {
  const data = useDemoStore((s) => s.data)
  const approved = data.deployments.filter(isApproved)
  const [deploymentId, setDeploymentId] = useState('DEP-001')
  const selected = approved.find((d) => d.id === deploymentId) ?? approved[0]
  const [title, setTitle] = useState('Healthcare telemetry SLA')
  const [periods, setPeriods] = useState(3)
  const [reward, setReward] = useState(2)
  const [penalty, setPenalty] = useState(5)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Propose SLA agreement</DialogTitle>
          <DialogDescription>
            Consumer escrow funds the rewards. The provider locks collateral
            when accepting.
          </DialogDescription>
        </DialogHeader>
        {selected ? (
          <form
            className='space-y-4'
            onSubmit={(e) => {
              e.preventDefault()
              if (
                act(
                  {
                    type: 'propose',
                    deploymentId: selected.id,
                    title,
                    totalPeriods: periods,
                    reward,
                    penalty,
                    provider,
                  },
                  'SLA proposal created'
                )
              )
                onOpenChange(false)
            }}
          >
            <Field label='Agreement title'>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                minLength={3}
                maxLength={120}
                required
              />
            </Field>
            <Field label='Approved deployment'>
              <select
                className={selectClass}
                value={selected.id}
                onChange={(e) => setDeploymentId(e.target.value)}
              >
                {approved.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {d.sensor}
                  </option>
                ))}
              </select>
            </Field>
            <div className='rounded-lg bg-muted/50 p-3 text-xs leading-relaxed'>
              <p className='font-medium'>Hospital A → {provider}</p>
              <p className='mt-1 text-muted-foreground'>
                Approved policy: {selected.policy.quorumPct}% within{' '}
                {selected.policy.maxLatencyMs} ms · availability ≥{' '}
                {selected.policy.availabilityPct}% · gap ≤{' '}
                {selected.policy.maxGapSec} s.
              </p>
            </div>
            <div className='grid grid-cols-3 gap-3'>
              <Field label='Periods'>
                <Input
                  type='number'
                  min={1}
                  max={24}
                  required
                  value={periods}
                  onChange={(e) => setPeriods(Number(e.target.value))}
                />
              </Field>
              <Field label='Reward / period'>
                <Input
                  type='number'
                  min={0.01}
                  max={100}
                  step={0.01}
                  required
                  value={reward}
                  onChange={(e) => setReward(Number(e.target.value))}
                />
              </Field>
              <Field label='Penalty / period'>
                <Input
                  type='number'
                  min={0.01}
                  max={100}
                  step={0.01}
                  required
                  value={penalty}
                  onChange={(e) => setPenalty(Number(e.target.value))}
                />
              </Field>
            </div>
            <div className='flex justify-between rounded-lg border p-3 text-sm'>
              <span>Consumer escrow</span>
              <strong>{(reward * periods).toFixed(2)} SUI</strong>
            </div>
            <DialogFooter>
              <Button
                variant='outline'
                type='button'
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={data.role !== 'consumer'}>
                Propose & reserve escrow
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <Empty
            title='No approved deployment'
            description='Complete joint handover before creating an SLA.'
          >
            <DemoLink to='/deployments'>Go to deployments</DemoLink>
          </Empty>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function DemoAgreements() {
  const data = useDemoStore((s) => s.data)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const selected =
    data.agreements.find((a) => a.id === data.selectedAgreementId) ??
    data.agreements[0]
  const deployment =
    selected && data.deployments.find((d) => d.id === selected.deploymentId)
  const periods = data.periods.filter((p) => p.agreementId === selected?.id)
  const terminal = periods.filter(
    (p) =>
      data.settlements.some((x) => x.periodId === p.id) ||
      p.dispute === 'excluded'
  ).length
  return (
    <DemoPage
      title='SLA agreements'
      description='Manage the agreement lifecycle, approved QoS policies and reserved balances.'
      actions={
        <Button
          disabled={data.role !== 'consumer'}
          onClick={() => setOpen(true)}
        >
          <Plus className='size-4' />
          Propose agreement
        </Button>
      }
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Active agreements'
          value={data.agreements.filter((a) => a.status === 'active').length}
          note='Accepted by the provider'
          icon={<FileCheck2 />}
        />
        <Metric
          title='Consumer escrow'
          value={`${data.agreements.reduce((n, a) => n + a.escrow, 0).toFixed(2)}`}
          note='SUI reserved for rewards'
          icon={<Wallet />}
        />
        <Metric
          title='Provider collateral'
          value={`${data.agreements.reduce((n, a) => n + a.collateral, 0).toFixed(2)}`}
          note='SUI available for penalties'
          icon={<Coins />}
        />
      </div>
      <Panel
        title='Agreement register'
        description='Select an agreement to inspect its terms and available actions.'
      >
        <Input
          aria-label='Search agreements'
          placeholder='Search agreement, title or provider…'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='mb-4 max-w-sm'
        />
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agreement</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Escrow</TableHead>
                <TableHead>Collateral</TableHead>
                <TableHead className='text-right'>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.agreements
                .filter((a) =>
                  `${a.id} ${a.title} ${a.provider}`
                    .toLowerCase()
                    .includes(search.toLowerCase())
                )
                .map((a) => (
                  <TableRow
                    key={a.id}
                    className={a.id === selected?.id ? 'bg-primary/5' : ''}
                  >
                    <TableCell>
                      <p className='font-medium'>{a.title}</p>
                      <p className='font-mono text-xs text-muted-foreground'>
                        {a.id}
                      </p>
                    </TableCell>
                    <TableCell>{a.provider}</TableCell>
                    <TableCell>
                      <DemoBadge value={a.status} />
                    </TableCell>
                    <TableCell>{a.escrow.toFixed(2)} SUI</TableCell>
                    <TableCell>{a.collateral.toFixed(2)} SUI</TableCell>
                    <TableCell className='text-right'>
                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() =>
                          act({ type: 'focus-agreement', id: a.id })
                        }
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              {!data.agreements.some((a) =>
                `${a.id} ${a.title} ${a.provider}`
                  .toLowerCase()
                  .includes(search.toLowerCase())
              ) && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className='py-8 text-center text-muted-foreground'
                  >
                    No matching agreements.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>
      {selected && deployment && (
        <div className='grid gap-5 lg:grid-cols-5'>
          <Panel
            title={selected.title}
            description={`${selected.id} · ${deployment.name}`}
            className='lg:col-span-3'
            actions={<DemoBadge value={selected.status} />}
          >
            <div className='grid gap-3 sm:grid-cols-3'>
              {[
                [
                  'Latency',
                  `${selected.policy.quorumPct}% ≤ ${selected.policy.maxLatencyMs} ms`,
                ],
                ['Availability', `≥ ${selected.policy.availabilityPct}%`],
                ['Update interval', `≤ ${selected.policy.maxGapSec} s`],
              ].map(([label, value]) => (
                <div key={label} className='rounded-lg border p-3'>
                  <p className='text-xs text-muted-foreground'>{label}</p>
                  <p className='mt-2 text-sm font-semibold'>{value}</p>
                </div>
              ))}
            </div>
            <dl className='mt-4 grid grid-cols-2 gap-4 text-sm'>
              <div>
                <dt className='text-xs text-muted-foreground'>
                  Period duration
                </dt>
                <dd className='mt-1'>{selected.policy.windowSec} seconds</dd>
              </div>
              <div>
                <dt className='text-xs text-muted-foreground'>
                  Settled / excluded periods
                </dt>
                <dd className='mt-1'>
                  {terminal} / {selected.totalPeriods}
                </dd>
              </div>
              <div>
                <dt className='text-xs text-muted-foreground'>
                  Reward / penalty per period
                </dt>
                <dd className='mt-1'>
                  {selected.reward} / {selected.penalty} SUI
                </dd>
              </div>
              <div>
                <dt className='text-xs text-muted-foreground'>
                  Accepted deployment
                </dt>
                <dd className='mt-1'>
                  <Hash value={deployment.id} />
                </dd>
              </div>
            </dl>
            <div className='mt-5 flex flex-wrap gap-2'>
              {selected.status === 'proposed' && (
                <>
                  <ActionButton
                    allowed='provider'
                    command={{ type: 'accept', id: selected.id }}
                  >
                    Accept & lock collateral
                  </ActionButton>
                  <ActionButton
                    allowed='consumer'
                    variant='outline'
                    command={{ type: 'cancel', id: selected.id }}
                  >
                    Cancel proposal
                  </ActionButton>
                </>
              )}
              {selected.status === 'active' && (
                <>
                  <Button size='sm' asChild>
                    <Link to='/gateway'>Collect telemetry</Link>
                  </Button>
                  <ActionButton
                    allowed={['consumer', 'provider']}
                    variant='outline'
                    command={{ type: 'close', id: selected.id }}
                    disabled={terminal !== selected.totalPeriods}
                    reason='Every period must be settled or excluded'
                  >
                    Close & return balances
                  </ActionButton>
                </>
              )}
            </div>
          </Panel>
          <Panel title='Responsibility & custody' className='lg:col-span-2'>
            <ol className='space-y-4 text-sm'>
              <li>
                <p className='font-medium'>A · Hospital consumer</p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Owns the gateway signing key, approves evidence and funds the
                  reward escrow.
                </p>
              </li>
              <li>
                <p className='font-medium'>B · {selected.provider}</p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Delivers the service, posts collateral and submits
                  evidence-bound compliance proofs.
                </p>
              </li>
              <li>
                <p className='font-medium'>Joint review</p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Unavailable measurements are reviewed before any payout
                  decision.
                </p>
              </li>
            </ol>
            <div className='mt-5'>
              <DemoLink to='/settlements'>View settlements & reviews</DemoLink>
            </div>
          </Panel>
        </div>
      )}
      <ProposeDialog open={open} onOpenChange={setOpen} />
    </DemoPage>
  )
}
