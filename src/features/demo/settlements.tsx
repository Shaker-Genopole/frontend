import { useState } from 'react'
import { Coins, Scale, ShieldAlert, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  ActionButton,
  DemoBadge,
  DemoPage,
  Empty,
  ExportButton,
  Field,
  Hash,
  Info,
  Metric,
  Panel,
} from './components'
import { act, formatTime } from './helpers'
import { isCompliant } from './model'
import { useDemoStore } from './store'

export function DemoSettlements() {
  const data = useDemoStore((s) => s.data)
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [reason, setReason] = useState(
    'Please review the measurement evidence and responsibility for this period.'
  )
  const pending = data.periods.filter(
    (p) =>
      !data.settlements.some((x) => x.periodId === p.id) &&
      p.dispute !== 'excluded'
  )
  return (
    <DemoPage
      title='Settlements & reviews'
      description='Inspect payouts, proof deadlines and jointly reviewed measurement exceptions.'
      actions={<ExportButton name='settlements' data={data.settlements} />}
    >
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <Metric
          title='Provider rewards'
          value={`${data.settlements.reduce((n, x) => n + x.reward, 0).toFixed(2)}`}
          note='SUI paid for submitted proofs'
          icon={<Coins />}
        />
        <Metric
          title='Consumer compensation'
          value={`${data.settlements.reduce((n, x) => n + x.penalty, 0).toFixed(2)}`}
          note='SUI from provider collateral'
          icon={<ShieldAlert />}
        />
        <Metric
          title='Reserved balances'
          value={`${data.agreements.reduce((n, a) => n + a.escrow + a.collateral, 0).toFixed(2)}`}
          note='Escrow + collateral · SUI'
          icon={<Wallet />}
        />
        <Metric
          title='Open reviews'
          value={data.periods.filter((p) => p.dispute === 'open').length}
          note='Resolved by the independent auditor'
          icon={<Scale />}
        />
      </div>
      <Info>
        Gateway outages, blocked sources and insufficient evidence do not
        trigger automatic penalties. Valid sealed periods become claimable only
        after the proof deadline.
      </Info>
      <Panel
        title='Periods awaiting a decision'
        description='A period becomes claimable when its proof window closes without an accepted proof. Each period settles once.'
      >
        {pending.length ? (
          <div className='space-y-3'>
            {pending.map((p) => {
              const a = data.agreements.find((a) => a.id === p.agreementId)!
              const validEvidence = p.status === 'sealed'
              return (
                <div key={p.id} className='rounded-lg border p-4'>
                  <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div>
                      <div className='flex flex-wrap items-center gap-2'>
                        <p className='font-mono text-sm font-medium'>{p.id}</p>
                        <DemoBadge
                          value={p.dispute === 'open' ? 'review' : p.status}
                        />
                        {validEvidence && (
                          <DemoBadge
                            value={isCompliant(p) ? 'compliant' : 'breach'}
                          />
                        )}
                      </div>
                      <p className='mt-1 text-xs text-muted-foreground'>
                        {a.title} · period {p.index + 1} ·{' '}
                        {p.graceExpired
                          ? 'Proof deadline passed'
                          : 'Proof grace window open'}
                      </p>
                      {p.disputeReason && (
                        <p className='mt-2 text-xs'>{p.disputeReason}</p>
                      )}
                    </div>
                    <div className='flex flex-wrap gap-2'>
                      {p.dispute === 'open' ? (
                        <>
                          <ActionButton
                            allowed='auditor'
                            command={{ type: 'resume', id: p.id }}
                            variant='outline'
                            disabled={
                              p.status !== 'sealed' && p.status !== 'collected'
                            }
                            reason='Blocked or unavailable evidence cannot be approved'
                          >
                            Resume workflow
                          </ActionButton>
                          <ActionButton
                            allowed='auditor'
                            command={{ type: 'exclude', id: p.id }}
                          >
                            Exclude without penalty
                          </ActionButton>
                        </>
                      ) : (
                        <>
                          <ActionButton
                            allowed='consumer'
                            command={{ type: 'claim', id: p.id }}
                            disabled={!validEvidence || !p.graceExpired}
                            delay={1000}
                            stages={['Submitting claim…']}
                            reason='Claimable after the proof deadline'
                          >
                            Claim {a.penalty + a.reward} SUI
                          </ActionButton>
                          <Button
                            variant='ghost'
                            size='sm'
                            disabled={data.role === 'auditor'}
                            onClick={() => setReviewId(p.id)}
                          >
                            Open review
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {!validEvidence && (
                    <p className='mt-3 text-xs text-amber-700 dark:text-amber-400'>
                      No finalized evidence available. Review this period before
                      assigning responsibility.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <Empty
            title='All periods have a decision'
            description='Collect another period or propose a new agreement to continue.'
          />
        )}
      </Panel>
      {data.periods.some((p) => p.dispute === 'excluded') && (
        <Panel
          title='Excluded measurement windows'
          description='Excluded windows remain in the audit trail and carry no penalty.'
        >
          <div className='flex flex-wrap gap-2'>
            {data.periods
              .filter((p) => p.dispute === 'excluded')
              .map((p) => (
                <DemoBadge key={p.id} value='closed'>
                  {p.id} · excluded
                </DemoBadge>
              ))}
          </div>
        </Panel>
      )}
      <Panel
        title='Payout ledger'
        description='Rewards, penalties and balance returns in the order they settled.'
      >
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Settlement</TableHead>
                <TableHead>Agreement / period</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>To provider</TableHead>
                <TableHead>To consumer</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.settlements.map((x) => (
                <TableRow key={x.id}>
                  <TableCell>
                    <p className='font-mono text-xs'>{x.id}</p>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      {formatTime(x.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell className='font-mono text-xs'>
                    {x.agreementId}
                    <p className='mt-1 text-muted-foreground'>
                      {x.periodId ?? 'Agreement balance return'}
                    </p>
                  </TableCell>
                  <TableCell>
                    <DemoBadge value={x.kind} />
                  </TableCell>
                  <TableCell className='text-xs'>
                    {(x.reward + x.collateralReturn).toFixed(2)} SUI
                  </TableCell>
                  <TableCell className='text-xs'>
                    {(x.penalty + x.refund).toFixed(2)} SUI
                  </TableCell>
                  <TableCell>
                    <Hash value={x.tx} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <Dialog
        open={Boolean(reviewId)}
        onOpenChange={(open) => !open && setReviewId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open joint review · {reviewId}</DialogTitle>
            <DialogDescription>
              The period is paused while the parties review its evidence. The
              independent auditor resolves or excludes it.
            </DialogDescription>
          </DialogHeader>
          <form
            className='space-y-4'
            onSubmit={(e) => {
              e.preventDefault()
              if (
                reviewId &&
                act({ type: 'dispute', id: reviewId, reason }, 'Review opened')
              )
                setReviewId(null)
            }}
          >
            <Field label='Reason for review'>
              <Textarea
                aria-label='Reason for review'
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                minLength={5}
                maxLength={500}
                required
              />
            </Field>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => setReviewId(null)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={data.role === 'auditor'}>
                Open review
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DemoPage>
  )
}
