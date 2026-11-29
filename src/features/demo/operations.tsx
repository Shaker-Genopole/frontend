import { useState } from 'react'
import {
  Activity,
  Bot,
  Cloud,
  Cpu,
  Database,
  Fingerprint,
  Network,
  Router,
  ShieldCheck,
} from 'lucide-react'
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
  DemoBadge,
  DemoLink,
  DemoPage,
  Hash,
  Info,
  Metric,
  Panel,
} from './components'
import { demoDigest, isApproved, isCompliant } from './model'
import { useDemoStore } from './store'

export function DemoDevices() {
  const data = useDemoStore((s) => s.data)
  const [search, setSearch] = useState('')
  const devices = data.deployments.flatMap((d) =>
    Array.from({ length: d.deviceCount }, (_, i) => ({
      alias: `${d.id}-${d.sensor}-${String(i + 1).padStart(2, '0')}`,
      d,
    }))
  )
  return (
    <DemoPage
      title='Devices'
      description='Enrolled source aliases, reporting profiles and the consumer-owned gateways they report through.'
      actions={<DemoLink to='/gateway'>Live telemetry</DemoLink>}
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Enrolled sources'
          value={devices.length}
          note='Derived from registered deployments'
          icon={<Activity />}
        />
        <Metric
          title='Approved deployments'
          value={data.deployments.filter(isApproved).length}
          note='Provider and consumer have signed off'
          icon={<ShieldCheck />}
        />
        <Metric
          title='Source identities'
          value={<span className='text-xl'>Pseudonymous</span>}
          note='No patient identifier leaves the hospital'
          icon={<Fingerprint />}
        />
      </div>
      <Info>
        Devices are identified by pseudonymous aliases and identity commitments.
        The mapping to a bed, ward or patient stays inside Hospital A.
      </Info>
      <Panel
        title='Enrolled source inventory'
        description='Online status follows the gateway each source reports through.'
      >
        <Input
          aria-label='Search devices'
          placeholder='Search source, deployment or gateway…'
          className='mb-4 max-w-sm'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source alias</TableHead>
                <TableHead>Sensor</TableHead>
                <TableHead>Gateway</TableHead>
                <TableHead>Identity commitment</TableHead>
                <TableHead>Reporting</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {devices
                .filter((x) =>
                  `${x.alias} ${x.d.gatewayId} ${x.d.name}`
                    .toLowerCase()
                    .includes(search.toLowerCase())
                )
                .map((x) => (
                  <TableRow key={x.alias}>
                    <TableCell>
                      <p className='font-mono text-xs'>{x.alias}</p>
                      <p className='mt-1 text-xs text-muted-foreground'>
                        {x.d.name}
                      </p>
                    </TableCell>
                    <TableCell>
                      <DemoBadge value='generated'>{x.d.sensor}</DemoBadge>
                    </TableCell>
                    <TableCell className='font-mono text-xs'>
                      {x.d.gatewayId}
                    </TableCell>
                    <TableCell>
                      <Hash value={demoDigest(x.alias)} />
                    </TableCell>
                    <TableCell className='text-xs'>
                      Every {x.d.policy.intervalSec} s
                    </TableCell>
                    <TableCell>
                      <DemoBadge
                        value={
                          !isApproved(x.d)
                            ? 'pending'
                            : x.d.online
                              ? 'online'
                              : 'offline'
                        }
                      >
                        {!isApproved(x.d)
                          ? 'Pending handover'
                          : x.d.online
                            ? 'Online'
                            : 'Gateway paused'}
                      </DemoBadge>
                    </TableCell>
                  </TableRow>
                ))}
              {!devices.some((x) =>
                `${x.alias} ${x.d.gatewayId} ${x.d.name}`
                  .toLowerCase()
                  .includes(search.toLowerCase())
              ) && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className='py-8 text-center text-muted-foreground'
                  >
                    No matching sources.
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

export function DemoInfrastructure() {
  const data = useDemoStore((s) => s.data)
  const queued = data.periods.filter(
    (p) =>
      p.status === 'sealed' &&
      isCompliant(p) &&
      p.dispute === 'none' &&
      !data.proofs.some((f) => f.periodId === p.id) &&
      !data.settlements.some((x) => x.periodId === p.id)
  ).length
  const services = [
    {
      name: 'Verification gateway',
      owner: 'Consumer A',
      icon: Router,
      note: `${data.deployments.filter((d) => d.online).length}/${data.deployments.length} gateways online · source validation & key custody`,
    },
    {
      name: 'Oracle / finalizer',
      owner: 'Consumer A',
      icon: Fingerprint,
      note: `${data.periods.filter((p) => p.status === 'sealed').length} finalized manifests · part of gateway boundary`,
    },
    {
      name: 'Telemetry ingest',
      owner: 'Provider B',
      icon: Activity,
      note: `${data.periods.reduce((n, p) => n + p.received, 0)} cloud receipts`,
    },
    {
      name: 'Scheduler & queue',
      owner: 'Platform',
      icon: Network,
      note: `${queued} compliant sealed periods ready for proving`,
    },
    {
      name: 'Prover workers',
      owner: 'Provider B',
      icon: Cpu,
      note: `${data.proofs.length} proof artifacts · Groth16 BLS12-381`,
    },
    {
      name: 'Database & taskmanager',
      owner: 'Platform',
      icon: Database,
      note: `${data.audit.length} audit events recorded`,
    },
    {
      name: 'Sui & chain indexer',
      owner: 'Shared verification',
      icon: ShieldCheck,
      note: `${data.settlements.length} settled decisions`,
    },
    {
      name: 'Edge AI agents',
      owner: 'Hospital edge',
      icon: Bot,
      note: 'Local inference on sensor streams before they reach the gateway',
    },
  ]
  return (
    <DemoPage
      title='System infrastructure'
      description='Service boundaries, ownership and current load across the verification pipeline.'
    >
      <div className='grid gap-5 md:grid-cols-2 xl:grid-cols-3'>
        {services.map((s) => (
          <Panel
            key={s.name}
            title={s.name}
            description={s.owner}
            actions={<s.icon className='size-4 text-muted-foreground' />}
          >
            <DemoBadge value='online'>Operational</DemoBadge>
            <p className='mt-3 text-sm text-muted-foreground'>{s.note}</p>
          </Panel>
        ))}
      </div>
      <Panel
        title='Operational boundaries'
        actions={<Cloud className='size-4 text-muted-foreground' />}
      >
        <div className='grid gap-5 md:grid-cols-3'>
          {[
            [
              'Consumer zone',
              'Gateway keys, accepted deployment configuration and signed measurement manifests.',
            ],
            [
              'Provider zone',
              'Service delivery, receipt generation, proof requests and collateral responsibilities.',
            ],
            [
              'Verification zone',
              'Public commitments, verifier keys, proof acceptance, escrow and settlement history.',
            ],
          ].map(([title, text]) => (
            <div key={title} className='rounded-lg border p-4'>
              <p className='text-sm font-medium'>{title}</p>
              <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                {text}
              </p>
            </div>
          ))}
        </div>
      </Panel>
    </DemoPage>
  )
}
