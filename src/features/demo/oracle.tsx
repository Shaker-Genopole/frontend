import { Link } from '@tanstack/react-router'
import {
  CheckCircle2,
  FileLock2,
  Fingerprint,
  Lock,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ActionButton,
  CopyButton,
  DemoBadge,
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
import { act } from './helpers'
import { demoDigest, isCompliant } from './model'
import { useDemoStore } from './store'

export function DemoOracle() {
  const data = useDemoStore((s) => s.data)
  const p =
    data.periods.find((p) => p.id === data.selectedPeriodId) ?? data.periods[0]
  const a = p && data.agreements.find((a) => a.id === p.agreementId)
  const d = a && data.deployments.find((d) => d.id === a.deploymentId)
  const settlement = p && data.settlements.find((x) => x.periodId === p.id)
  return (
    <DemoPage
      title='Oracle & evidence'
      description='Validate the source context, seal the period manifest and bind the proof to consumer-attested evidence.'
      actions={p && <ExportButton name={`evidence-${p.id}`} data={p} />}
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Sealed manifests'
          value={data.periods.filter((p) => p.status === 'sealed').length}
          note='Evidence snapshots ready for verification'
          icon={<FileLock2 />}
        />
        <Metric
          title='Blocked periods'
          value={data.periods.filter((p) => p.status === 'blocked').length}
          note='Invalid source or payload signature'
          icon={<ShieldAlert />}
        />
        <Metric
          title='Measurement reviews'
          value={
            data.periods.filter(
              (p) =>
                p.dispute === 'open' ||
                (p.status === 'unavailable' && p.dispute !== 'excluded')
            ).length
          }
          note='Availability of evidence is evaluated separately'
          icon={<Fingerprint />}
        />
      </div>
      {p && a && d ? (
        <>
          <div className='flex flex-wrap items-center gap-3'>
            <select
              aria-label='Evidence period'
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
            {settlement ? (
              <DemoBadge value={settlement.kind}>
                Settled · {settlement.kind}
              </DemoBadge>
            ) : (
              p.status === 'sealed' && (
                <DemoBadge value={isCompliant(p) ? 'compliant' : 'breach'} />
              )
            )}
          </div>
          <div className='grid gap-5 lg:grid-cols-3'>
            <Panel
              title='Evidence validation'
              description={`${d.gatewayId} · ${d.name}`}
              className='lg:col-span-2'
            >
              <div className='grid gap-3 sm:grid-cols-3'>
                {[
                  {
                    label: 'Source enrollment',
                    ok: p.status !== 'blocked' && p.status !== 'unavailable',
                    note:
                      p.scenario === 'wrong-source'
                        ? 'Hospital C is not authorized'
                        : `${d.id} · accepted deployment`,
                  },
                  {
                    label: 'Envelope integrity',
                    ok: p.status !== 'blocked' && p.status !== 'unavailable',
                    note:
                      p.scenario === 'tamper'
                        ? 'Changed payload detected'
                        : `Hospital A · key version ${d.keyVersion}`,
                  },
                  {
                    label: 'Period context',
                    ok: p.status !== 'unavailable',
                    note: `${a.id} · period ${p.index + 1}`,
                  },
                ].map((c) => (
                  <div key={c.label} className='rounded-lg border p-3'>
                    <CheckCircle2
                      className={`mb-2 size-5 ${c.ok ? 'text-emerald-600' : 'text-amber-600'}`}
                    />
                    <p className='text-xs font-medium'>{c.label}</p>
                    <p className='mt-1 text-[11px] text-muted-foreground'>
                      {c.note}
                    </p>
                    <div className='mt-2'>
                      <DemoBadge value={c.ok ? 'verified' : 'blocked'}>
                        {c.ok ? 'Verified' : 'Not accepted'}
                      </DemoBadge>
                    </div>
                  </div>
                ))}
              </div>
              <div className='my-4 grid grid-cols-4 gap-2 rounded-lg bg-muted/40 p-3'>
                {[
                  ['Expected', p.expected],
                  ['Received', p.received],
                  ['Duplicates', p.duplicateCount],
                  ['Rejected / missing', p.rejectedCount],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className='text-[10px] text-muted-foreground'>{label}</p>
                    <p className='mt-1 text-lg font-semibold tabular-nums'>
                      {value}
                    </p>
                  </div>
                ))}
              </div>
              <PolicyChecks period={p} policy={a.policy} />
            </Panel>
            <Panel
              title='Finalize this period'
              description='The consumer-owned oracle seals available, authenticated evidence, including valid QoS failures.'
            >
              <ol className='space-y-3 text-xs text-muted-foreground'>
                <li>01 · Validate enrollment and signed context</li>
                <li>02 · Reconcile all expected send / receive records</li>
                <li>03 · Commit the complete manifest</li>
                <li>04 · Attest the root with Hospital A’s key</li>
              </ol>
              <div className='mt-5 flex flex-wrap gap-2'>
                <ActionButton
                  command={{ type: 'seal', id: p.id }}
                  allowed='consumer'
                  disabled={p.status !== 'collected' || p.dispute !== 'none'}
                  reason='Only available, authenticated and unsealed evidence can be finalized'
                  delay={1500}
                  stages={[
                    'Reconciling receipts…',
                    'Committing manifest…',
                    'Signing root…',
                  ]}
                >
                  <FileLock2 className='size-3.5' />
                  {p.status === 'sealed' ? 'Evidence sealed' : 'Seal & attest'}
                </ActionButton>
                {p.status === 'sealed' && isCompliant(p) && !settlement && (
                  <Button asChild size='sm' variant='outline'>
                    <Link to='/proof-lab'>Continue to Proof Lab</Link>
                  </Button>
                )}
                {!settlement && p.dispute === 'none' && (
                  <ActionButton
                    command={{ type: 'dispute', id: p.id }}
                    allowed={['consumer', 'provider']}
                    variant='outline'
                  >
                    Open review
                  </ActionButton>
                )}
              </div>
              <div className='mt-3'>
                <RoleNote role='consumer' />
              </div>
              {(p.status === 'blocked' || p.status === 'unavailable') && (
                <p className='mt-4 text-xs text-amber-700 dark:text-amber-400'>
                  This period cannot be proven or penalized automatically. Open
                  a joint review from Settlements.
                </p>
              )}
            </Panel>
          </div>
          <Panel
            title='Evidence statement'
            description='The proof must refer to this exact manifest and agreement context.'
          >
            <Tabs defaultValue='public'>
              <TabsList>
                <TabsTrigger value='public'>Public statement</TabsTrigger>
                <TabsTrigger value='private'>Private witness</TabsTrigger>
              </TabsList>
              <TabsContent value='public' className='mt-4'>
                <div className='grid gap-4 lg:grid-cols-2'>
                  <div className='rounded-lg border p-4'>
                    <p className='mb-2 text-xs text-muted-foreground'>
                      Evidence root
                    </p>
                    <div className='flex items-start justify-between gap-2'>
                      <Hash value={p.root} full />
                      {p.root && <CopyButton value={p.root} />}
                    </div>
                    <p className='mt-4 mb-1 text-xs text-muted-foreground'>
                      Consumer attestation · Ed25519 signature
                    </p>
                    <p className='font-mono text-xs break-all'>
                      {p.attestation ?? 'Waiting for finalization'}
                    </p>
                  </div>
                  <dl className='grid grid-cols-2 gap-3 text-xs'>
                    {[
                      ['Agreement / period', `${a.id} / ${p.index + 1}`],
                      ['Deployment commitment', demoDigest(d.id)],
                      ['Accepted key', `${d.key} · v${d.keyVersion}`],
                      [
                        'Measurement boundary',
                        'Gateway dispatch → cloud receipt',
                      ],
                      [
                        'Manifest policy',
                        'All expected events; duplicates excluded',
                      ],
                      [
                        'Proof statement',
                        'Evidence root + agreed QoS constraints',
                      ],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className='text-muted-foreground'>{label}</dt>
                        <dd className='mt-1 font-medium break-all'>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </TabsContent>
              <TabsContent value='private' className='mt-4'>
                {data.role === 'auditor' ? (
                  <div className='flex flex-col items-center rounded-lg border border-dashed px-5 py-10 text-center'>
                    <Lock className='mb-3 size-5 text-muted-foreground' />
                    <p className='text-sm font-medium'>
                      The witness is not disclosed to this workspace
                    </p>
                    <p className='mt-1 max-w-md text-sm text-muted-foreground'>
                      An auditor verifies the proof against the public
                      statement. Receipts, device aliases and timings stay with
                      the hospital and the prover.
                    </p>
                  </div>
                ) : (
                  <>
                    <Info>
                      Visible to the hospital and its prover only. The on-chain
                      verifier receives commitments and public inputs, never
                      these rows.
                    </Info>
                    <pre className='mt-3 max-h-72 overflow-auto rounded-lg bg-muted/50 p-4 text-xs'>
                      {JSON.stringify(
                        {
                          periodId: p.id,
                          expected: p.expected,
                          received: p.received,
                          latencySamples: p.receipts
                            .filter((r) => r.status === 'accepted')
                            .slice(0, 12)
                            .map((r) => r.latencyMs),
                          maxGapSec: p.maxGapSec,
                          deployment: d.id,
                          gatewayKeyVersion: d.keyVersion,
                        },
                        null,
                        2
                      )}
                    </pre>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </Panel>
        </>
      ) : (
        <Empty
          title='No measurement evidence'
          description='Collect a period from Gateway & telemetry to inspect it here.'
        >
          <Button asChild variant='outline'>
            <Link to='/gateway'>Open gateway</Link>
          </Button>
        </Empty>
      )}
    </DemoPage>
  )
}
