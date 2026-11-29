import { useState } from 'react'
import { Fingerprint, KeyRound, Plus, Router, ShieldCheck } from 'lucide-react'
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
  ActionButton,
  DemoBadge,
  DemoLink,
  DemoPage,
  Field,
  Hash,
  Info,
  Metric,
  Panel,
  RoleNote,
  selectClass,
} from './components'
import { act } from './helpers'
import { demoDigest, isApproved, policyFor } from './model'
import { useDemoStore } from './store'

export function DemoDeployments() {
  const data = useDemoStore((s) => s.data)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [site, setSite] = useState('Hospital A · ')
  const [sensor, setSensor] = useState<'ECG' | 'CGM'>('ECG')
  const [deviceCount, setDeviceCount] = useState(2)
  const policy = policyFor(sensor)
  return (
    <DemoPage
      title='Deployments & handover'
      description='Register a deployment, agree on the measurement policy and approve the gateway key together.'
      actions={
        <Button
          disabled={data.role !== 'provider'}
          onClick={() => setOpen(true)}
        >
          <Plus className='size-4' />
          Register deployment
        </Button>
      }
    >
      <div className='grid gap-4 sm:grid-cols-3'>
        <Metric
          title='Registered deployments'
          value={data.deployments.length}
          note='Hospital A pilot workspace'
          icon={<Router />}
        />
        <Metric
          title='Jointly approved'
          value={data.deployments.filter(isApproved).length}
          note='Ready for an SLA proposal'
          icon={<ShieldCheck />}
        />
        <Metric
          title='Signing key owner'
          value={<span className='text-xl'>Hospital A</span>}
          note='Provider never receives the private key'
          icon={<KeyRound />}
        />
      </div>
      <RoleNote role='provider' />
      <Info>
        The provider confirms installation first. The consumer then approves the
        deployment, measurement policy and gateway key. This records joint
        acceptance; on-site inspections are recorded alongside it.
      </Info>
      <div className='grid gap-5 xl:grid-cols-2'>
        {data.deployments.map((d) => (
          <Panel
            key={d.id}
            title={d.name}
            description={`${d.id} · ${d.site}`}
            actions={
              <DemoBadge value={isApproved(d) ? 'approved' : 'pending'}>
                {isApproved(d) ? 'Approved' : 'Awaiting handover'}
              </DemoBadge>
            }
          >
            <div className='grid grid-cols-3 gap-3 rounded-lg bg-muted/40 p-3 text-sm'>
              <div>
                <p className='text-xs text-muted-foreground'>Sensors</p>
                <p className='mt-1 font-medium'>
                  {d.deviceCount} × {d.sensor}
                </p>
              </div>
              <div>
                <p className='text-xs text-muted-foreground'>Gateway</p>
                <p className='mt-1 font-mono text-xs'>{d.gatewayId}</p>
              </div>
              <div>
                <p className='text-xs text-muted-foreground'>Key version</p>
                <p className='mt-1 font-medium'>v{d.keyVersion}</p>
              </div>
            </div>
            <div className='my-4 space-y-2 text-xs'>
              <div className='flex justify-between gap-2'>
                <span className='text-muted-foreground'>Latency</span>
                <span>
                  ≥ {d.policy.quorumPct}% within {d.policy.maxLatencyMs} ms
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>Availability</span>
                <span>≥ {d.policy.availabilityPct}% of expected samples</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>
                  Maximum update gap
                </span>
                <span>{d.policy.maxGapSec} s</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>
                  Period / reporting interval
                </span>
                <span>
                  {d.policy.windowSec} s / {d.policy.intervalSec} s
                </span>
              </div>
            </div>
            <div className='space-y-2 rounded-lg border p-3'>
              <p className='flex items-center gap-1.5 text-xs font-medium'>
                <Fingerprint className='size-3.5' />
                Deployment commitment
              </p>
              <Hash value={demoDigest(d.id)} />
              <p className='font-mono text-[11px] break-all text-muted-foreground'>
                {d.key}
              </p>
            </div>
            <div className='my-4 grid grid-cols-2 gap-3'>
              {[
                ['provider', d.providerApproved, 'B · Installation'],
                ['consumer', d.consumerApproved, 'A · Acceptance'],
              ].map(([role, approved, label]) => (
                <div key={String(role)} className='rounded-lg border p-3'>
                  <p className='mb-2 text-xs font-medium'>{label}</p>
                  <DemoBadge value={approved ? 'approved' : 'pending'}>
                    {approved ? 'Signed off' : 'Awaiting signature'}
                  </DemoBadge>
                </div>
              ))}
            </div>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <ActionButton
                command={{ type: 'handover', id: d.id }}
                allowed={['consumer', 'provider']}
                disabled={
                  isApproved(d) ||
                  (data.role === 'provider'
                    ? d.providerApproved
                    : !d.providerApproved || d.consumerApproved)
                }
                reason={
                  isApproved(d)
                    ? 'Both parties have approved'
                    : 'Provider handover must be completed first'
                }
              >
                {isApproved(d)
                  ? 'Handover complete'
                  : data.role === 'provider'
                    ? 'Confirm installation'
                    : 'Approve handover'}
              </ActionButton>
              <DemoLink to='/sla-contracts'>SLA agreements</DemoLink>
            </div>
          </Panel>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register deployment</DialogTitle>
            <DialogDescription>
              The consumer must approve the deployment before an SLA can be
              proposed.
            </DialogDescription>
          </DialogHeader>
          <form
            className='space-y-4'
            onSubmit={(e) => {
              e.preventDefault()
              if (
                act(
                  { type: 'deployment', name, site, sensor, deviceCount },
                  'Deployment registered'
                )
              ) {
                setOpen(false)
                setName('')
              }
            }}
          >
            <Field label='Deployment name'>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder='Ward telemetry pilot'
                required
                minLength={3}
                maxLength={100}
              />
            </Field>
            <Field label='Site'>
              <Input
                value={site}
                onChange={(e) => setSite(e.target.value)}
                required
                minLength={3}
                maxLength={100}
              />
            </Field>
            <div className='grid grid-cols-2 gap-4'>
              <Field label='Sensor profile'>
                <select
                  className={selectClass}
                  value={sensor}
                  onChange={(e) => setSensor(e.target.value as 'ECG' | 'CGM')}
                >
                  <option>ECG</option>
                  <option>CGM</option>
                </select>
              </Field>
              <Field label='Device count'>
                <Input
                  type='number'
                  min={1}
                  max={10}
                  value={deviceCount}
                  onChange={(e) => setDeviceCount(Number(e.target.value))}
                  required
                />
              </Field>
            </div>
            <p className='text-xs text-muted-foreground'>
              Profile: {policy.maxLatencyMs} ms latency ·{' '}
              {policy.availabilityPct}% availability · {policy.maxGapSec} s
              maximum update gap.
            </p>
            <DialogFooter>
              <Button
                variant='outline'
                type='button'
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={data.role !== 'provider'}>
                Register deployment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DemoPage>
  )
}
