import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Wallet,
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
  ExportButton,
  Hash,
  Metric,
  Panel,
  selectClass,
} from './components'
import { formatTime } from './helpers'
import { demoDigest } from './model'
import { useDemoStore } from './store'
import { WORKSPACES } from './workspaces'

export function DemoAudit() {
  const data = useDemoStore((s) => s.data)
  const [filter, setFilter] = useState('')
  const [actor, setActor] = useState('all')
  const events = data.audit.filter(
    (e) =>
      (actor === 'all' || e.actor === actor) &&
      `${e.action} ${e.subject} ${e.detail}`
        .toLowerCase()
        .includes(filter.toLowerCase())
  )
  return (
    <DemoPage
      title='Audit trail'
      description='Follow every transition, including custody decisions, evidence, proofs and payouts.'
      actions={<ExportButton name='audit-trail' data={data.audit} />}
    >
      <Panel
        title='Workspace activity'
        description={`${data.audit.length} recorded events`}
      >
        <div className='mb-4 flex flex-wrap gap-3'>
          <Input
            aria-label='Search audit trail'
            placeholder='Search action, reference or details…'
            className='sm:max-w-sm'
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <select
            aria-label='Filter audit actor'
            className={`${selectClass} sm:w-44`}
            value={actor}
            onChange={(e) => setActor(e.target.value)}
          >
            <option value='all'>All participants</option>
            <option value='consumer'>Consumer</option>
            <option value='provider'>Provider</option>
            <option value='auditor'>Auditor</option>
            <option value='system'>System</option>
          </select>
        </div>
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Participant</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className='text-xs text-muted-foreground'>
                    {formatTime(e.time)}
                  </TableCell>
                  <TableCell>
                    <DemoBadge value={e.actor}>{e.actor}</DemoBadge>
                  </TableCell>
                  <TableCell className='text-sm font-medium'>
                    {e.action}
                  </TableCell>
                  <TableCell className='font-mono text-xs'>
                    {e.subject}
                  </TableCell>
                  <TableCell className='max-w-md text-xs text-muted-foreground'>
                    {e.detail}
                  </TableCell>
                </TableRow>
              ))}
              {!events.length && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className='py-10 text-center text-muted-foreground'
                  >
                    No events match these filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </DemoPage>
  )
}

export function DemoWallet() {
  const data = useDemoStore((s) => s.data)
  return (
    <DemoPage
      title='Wallet & custody'
      description='Inspect the participant balances and the separation between measurement keys and transaction wallets.'
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Consumer reserved escrow'
          value={`${data.agreements.reduce((n, a) => n + a.escrow, 0).toFixed(2)}`}
          note='SUI reserved for service rewards'
          icon={<Wallet />}
        />
        <Metric
          title='Provider locked collateral'
          value={`${data.agreements.reduce((n, a) => n + a.collateral, 0).toFixed(2)}`}
          note='SUI locked at acceptance'
          icon={<KeyRound />}
        />
        <Metric
          title='Settled decisions'
          value={data.settlements.length}
          note='Rewards, penalties and balance returns'
          icon={<CheckCircle2 />}
        />
      </div>
      <div className='grid gap-5 lg:grid-cols-2'>
        <Panel
          title='Transaction wallet'
          description='Signs agreements, proofs and claims for this workspace.'
          actions={
            <DemoBadge value={data.walletConnected ? 'approved' : 'pending'}>
              {data.walletConnected ? 'Connected' : 'Not connected'}
            </DemoBadge>
          }
        >
          <p className='mb-3 text-sm'>
            Workspace:{' '}
            <span className='font-medium'>{WORKSPACES[data.role].name}</span>
          </p>
          <div className='mb-5 rounded-lg bg-muted/40 p-3'>
            <Hash
              value={
                data.walletConnected
                  ? demoDigest(`wallet:${data.role}`)
                  : 'No wallet connected'
              }
            />
          </div>
          <ActionButton
            command={{ type: 'wallet' }}
            variant={data.walletConnected ? 'outline' : 'default'}
          >
            {data.walletConnected ? 'Disconnect wallet' : 'Connect wallet'}
          </ActionButton>
        </Panel>
        <Panel title='Key responsibilities'>
          <div className='space-y-4 text-sm'>
            <div>
              <p className='font-medium'>Gateway signing key · Consumer A</p>
              <p className='mt-1 text-xs text-muted-foreground'>
                Attests measurement evidence after the deployment and policy
                have been jointly accepted.
              </p>
            </div>
            <div>
              <p className='font-medium'>Transaction wallet · Provider B</p>
              <p className='mt-1 text-xs text-muted-foreground'>
                Accepts agreements, locks collateral and submits compliance
                proofs.
              </p>
            </div>
            <div>
              <p className='font-medium'>Transaction wallet · Consumer A</p>
              <p className='mt-1 text-xs text-muted-foreground'>
                Funds rewards, claims eligible violations and receives refunds.
              </p>
            </div>
          </div>
          <div className='mt-5'>
            <DemoLink to='/settlements'>View payout ledger</DemoLink>
          </div>
        </Panel>
      </div>
    </DemoPage>
  )
}

export function DemoGuide() {
  const steps = [
    {
      title: 'Approve the handover',
      role: 'Provider → Consumer',
      to: '/deployments',
      text: 'The provider confirms the installation, then the consumer accepts its measurement policy and key.',
    },
    {
      title: 'Create an agreement',
      role: 'Consumer → Provider',
      to: '/sla-contracts',
      text: 'The consumer proposes an SLA and funds its escrow. The provider accepts and locks collateral.',
    },
    {
      title: 'Collect a measurement period',
      role: 'Consumer',
      to: '/gateway',
      text: 'The gateway records every expected sample. Duplicates, unregistered sources and outages each have a distinct outcome.',
    },
    {
      title: 'Seal the evidence',
      role: 'Consumer',
      to: '/oracle',
      text: 'Finalize authenticated measurement data. A valid QoS breach can be sealed; unavailable or invalid-source data cannot.',
    },
    {
      title: 'Prove and settle',
      role: 'Provider',
      to: '/proof-lab',
      text: 'Generate the proof, verify its statement, then submit it to release the reward.',
    },
    {
      title: 'Review exceptions',
      role: 'Consumer / Provider → Auditor',
      to: '/settlements',
      text: 'Claim a breach once its proof window closes. Open reviews for measurement problems and exclude unavailable windows without penalty.',
    },
  ]
  return (
    <DemoPage
      title='Help center'
      description='How a measurement period becomes a verified, settled agreement.'
    >
      <div className='grid gap-4 md:grid-cols-2'>
        {steps.map((s, i) => (
          <Panel
            key={s.to}
            title={`${String(i + 1).padStart(2, '0')} · ${s.title}`}
            description={s.role}
          >
            <p className='mb-4 text-sm text-muted-foreground'>{s.text}</p>
            <Button asChild size='sm' variant='outline'>
              <Link to={s.to}>
                Open workspace
                <ArrowRight className='size-3.5' />
              </Link>
            </Button>
          </Panel>
        ))}
      </div>
      <Panel
        title='How verification works'
        description='Who controls what, and what each party can see.'
      >
        <div className='flex gap-3'>
          <BookOpen className='mt-0.5 size-5 shrink-0 text-muted-foreground' />
          <div className='space-y-2 text-sm text-muted-foreground'>
            <p>
              Consumer-owned gateway evidence → oracle manifest → provider ZK
              proof → Sui verification and settlement. Each step refers to the
              evidence root fixed in the step before it.
            </p>
            <p>
              The hospital holds the gateway signing key and the prover holds
              the witness. Everyone else verifies the proof against public
              commitments, without receipts, device identities or locations.
            </p>
          </div>
        </div>
      </Panel>
    </DemoPage>
  )
}
