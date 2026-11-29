import { useState } from 'react'
import { Check, EyeOff, Handshake, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ProposeDialog } from './agreements'
import {
  ActionButton,
  DemoBadge,
  DemoPage,
  Field,
  Hash,
  Info,
  Panel,
  RoleNote,
} from './components'
import { act } from './helpers'
import { type ResourceRequest, demoDigest, isQualified, offers } from './model'
import { useDemoStore } from './store'

export function DemoNegotiation() {
  const data = useDemoStore((s) => s.data)
  const [request, setRequest] = useState<ResourceRequest>({
    storageGb: 1000,
    latencyMs: 50,
    costMicroUsd: 200_000_000,
    cpuMillicores: 4000,
  })
  const [reveal, setReveal] = useState(false)
  const [open, setOpen] = useState(false)
  const selected = offers.find((o) => o.id === data.selectedOffer)
  return (
    <DemoPage
      title='Resource negotiation'
      description='Request resources, qualify a committed offer and carry the selected provider into a new SLA proposal.'
    >
      <Info>
        Each offer is committed before the request is published. A provider
        proves that its offer meets every constraint without publishing the
        figures.
      </Info>
      <div className='grid gap-5 lg:grid-cols-3'>
        <Panel
          title='Consumer requirements'
          description='Publishing a new request clears the previous selection.'
          className='lg:col-span-1'
        >
          <form
            className='space-y-4'
            onSubmit={(e) => {
              e.preventDefault()
              act({ type: 'negotiate', request }, 'Resource request published')
            }}
          >
            {[
              {
                key: 'storageGb' as const,
                label: 'Minimum storage (GB)',
                min: 1,
                max: 10000,
                step: 1,
              },
              {
                key: 'latencyMs' as const,
                label: 'Maximum latency (ms)',
                min: 1,
                max: 1000,
                step: 1,
              },
              {
                key: 'costMicroUsd' as const,
                label: 'Maximum cost (USD / period)',
                min: 1,
                max: 1000,
                step: 1,
              },
              {
                key: 'cpuMillicores' as const,
                label: 'Minimum CPU (millicores)',
                min: 1,
                max: 32000,
                step: 1,
              },
            ].map((f) => (
              <Field key={f.key} label={f.label}>
                <Input
                  type='number'
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  required
                  value={
                    f.key === 'costMicroUsd'
                      ? request[f.key] / 1_000_000
                      : request[f.key]
                  }
                  onChange={(e) =>
                    setRequest({
                      ...request,
                      [f.key]:
                        Number(e.target.value) *
                        (f.key === 'costMicroUsd' ? 1_000_000 : 1),
                    })
                  }
                />
              </Field>
            ))}
            <Button
              type='submit'
              className='w-full'
              disabled={data.role !== 'consumer'}
            >
              <Handshake className='size-4' />
              Publish resource request
            </Button>
            <RoleNote role='consumer' />
          </form>
          {data.role === 'provider' && (
            <label className='mt-5 flex cursor-pointer items-center gap-2 border-t pt-4 text-xs text-muted-foreground'>
              <input
                type='checkbox'
                checked={reveal}
                onChange={(e) => setReveal(e.target.checked)}
              />
              Show my private offer values
            </label>
          )}
          {selected && (
            <div className='mt-5 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3'>
              <p className='text-xs font-medium'>
                Selected · {selected.provider}
              </p>
              <p className='my-2 text-xs text-muted-foreground'>
                Selection is complete. Propose an agreement to reserve escrow.
              </p>
              <Button
                size='sm'
                onClick={() => setOpen(true)}
                disabled={data.role !== 'consumer'}
              >
                Propose SLA with provider
              </Button>
            </div>
          )}
        </Panel>
        <div className='space-y-4 lg:col-span-2'>
          {offers.map((o) => {
            const r = data.request
            const eligible = r && isQualified(o, r)
            const qualified = data.qualifiedOffers.includes(o.id)
            // Only the provider knows its figures before the proof is accepted.
            const known = data.role === 'provider' || qualified
            const checks = r
              ? [
                  {
                    label: `Storage ≥ ${r.storageGb} GB`,
                    value: `${o.storageGb} GB`,
                    ok: o.storageGb >= r.storageGb,
                  },
                  {
                    label: `Latency ≤ ${r.latencyMs} ms`,
                    value: `${o.latencyMs} ms`,
                    ok: o.latencyMs <= r.latencyMs,
                  },
                  {
                    label: `Cost ≤ $${r.costMicroUsd / 1_000_000}`,
                    value: `$${o.costMicroUsd / 1_000_000}`,
                    ok: o.costMicroUsd <= r.costMicroUsd,
                  },
                  {
                    label: `CPU ≥ ${r.cpuMillicores} millicores`,
                    value: `${o.cpuMillicores} millicores`,
                    ok: o.cpuMillicores >= r.cpuMillicores,
                  },
                ]
              : []
            return (
              <Panel
                key={o.id}
                title={o.provider}
                description={`${o.region} · ${o.label}`}
                actions={
                  <DemoBadge
                    value={
                      selected?.id === o.id
                        ? 'approved'
                        : qualified
                          ? 'verified'
                          : r && known
                            ? eligible
                              ? 'sealed'
                              : 'rejected'
                            : 'pending'
                    }
                  >
                    {selected?.id === o.id
                      ? 'Selected'
                      : qualified
                        ? 'Qualified'
                        : r && known
                          ? eligible
                            ? 'Can qualify'
                            : 'Outside constraints'
                          : r
                            ? 'Awaiting proof'
                            : 'Committed offer'}
                  </DemoBadge>
                }
              >
                <div className='mb-4 flex items-center gap-2 text-muted-foreground'>
                  <EyeOff className='size-3.5' />
                  <Hash value={demoDigest(o.id)} />
                </div>
                {r ? (
                  <div className='grid gap-2 sm:grid-cols-2'>
                    {checks.map((c) => (
                      <div
                        key={c.label}
                        className='flex items-center gap-2 rounded-md bg-muted/40 px-3 py-2 text-xs'
                      >
                        {!known ? (
                          <EyeOff className='size-3.5 text-muted-foreground' />
                        ) : c.ok ? (
                          <Check className='size-3.5 text-emerald-600' />
                        ) : (
                          <X className='size-3.5 text-rose-600' />
                        )}
                        <span>{c.label}</span>
                        {reveal && data.role === 'provider' && (
                          <span className='ml-auto font-mono text-[10px] text-muted-foreground'>
                            {c.value}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className='text-sm text-muted-foreground'>
                    Offer committed. Its figures are known to the provider only.
                  </p>
                )}
                <div className='mt-4 flex flex-wrap gap-2'>
                  <ActionButton
                    command={{ type: 'verify', id: o.id }}
                    allowed='provider'
                    disabled={!eligible || qualified || Boolean(selected)}
                    reason='Publish a request that this offer satisfies'
                    delay={1100}
                    stages={['Proving offer…', 'Verifying…']}
                  >
                    Prove & qualify
                  </ActionButton>
                  <ActionButton
                    command={{ type: 'select-offer', id: o.id }}
                    allowed='consumer'
                    disabled={!qualified || Boolean(selected)}
                    reason='Provider must qualify the offer first'
                    variant='outline'
                  >
                    Select offer
                  </ActionButton>
                </div>
              </Panel>
            )
          })}
        </div>
      </div>
      <ProposeDialog
        open={open}
        onOpenChange={setOpen}
        provider={selected?.provider}
      />
    </DemoPage>
  )
}
