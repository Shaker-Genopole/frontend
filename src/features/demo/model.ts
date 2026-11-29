export type DemoRole = 'consumer' | 'provider' | 'auditor'
export type Scenario =
  | 'healthy'
  | 'latency'
  | 'loss'
  | 'gap'
  | 'wrong-source'
  | 'replay'
  | 'tamper'
  | 'offline'
export const scenarios: { id: Scenario; label: string; description: string }[] =
  [
    {
      id: 'healthy',
      label: 'Healthy stream',
      description: 'All samples arrive within the agreed QoS bounds.',
    },
    {
      id: 'latency',
      label: 'Latency breach',
      description: 'A portion of the samples exceeds the latency bound.',
    },
    {
      id: 'loss',
      label: 'Missing samples',
      description: 'Dropped readings reduce availability below the target.',
    },
    {
      id: 'gap',
      label: 'Update gap',
      description: 'A silent interval exceeds the maximum update gap.',
    },
    {
      id: 'wrong-source',
      label: 'Wrong deployment',
      description: 'Hospital C attempts to send data for Hospital A.',
    },
    {
      id: 'replay',
      label: 'Duplicate delivery',
      description:
        'Repeated events are ignored and do not inflate availability.',
    },
    {
      id: 'tamper',
      label: 'Tampered evidence',
      description: 'A changed payload fails the gateway signature check.',
    },
    {
      id: 'offline',
      label: 'Gateway unavailable',
      description:
        'Missing measurement evidence requires review, not an automatic penalty.',
    },
  ]
export type Policy = {
  maxLatencyMs: number
  quorumPct: number
  availabilityPct: number
  maxGapSec: number
  windowSec: number
  intervalSec: number
}
export type Deployment = {
  id: string
  name: string
  site: string
  sensor: 'ECG' | 'CGM'
  deviceCount: number
  gatewayId: string
  key: string
  keyVersion: number
  online: boolean
  providerApproved: boolean
  consumerApproved: boolean
  policy: Policy
}
export type Agreement = {
  id: string
  title: string
  deploymentId: string
  provider: string
  status: 'proposed' | 'active' | 'closed' | 'cancelled'
  policy: Policy
  totalPeriods: number
  reward: number
  penalty: number
  escrow: number
  collateral: number
}
export type Receipt = {
  id: string
  device: string
  sequence: number
  latencyMs: number
  sentAt: string
  receivedAt: string
  status: 'accepted' | 'duplicate' | 'rejected'
  reason?: string
}
export type Period = {
  id: string
  agreementId: string
  index: number
  scenario: Scenario
  createdAt: string
  status: 'collected' | 'sealed' | 'blocked' | 'unavailable'
  expected: number
  received: number
  duplicateCount: number
  rejectedCount: number
  latencyPct: number
  p95Ms: number
  maxGapSec: number
  checks: { latency: boolean; availability: boolean; interval: boolean }
  root: string | null
  attestation: string | null
  receipts: Receipt[]
  graceExpired: boolean
  dispute: 'none' | 'open' | 'excluded'
  disputeReason?: string
}
export type DemoProof = {
  id: string
  periodId: string
  agreementId: string
  status: 'generated' | 'verified' | 'submitted'
  root: string
  provingMs: number
  verifyMs: number
  sizeBytes: number
  publicInputs: string[]
  tx?: string
  createdAt: string
}
export type Settlement = {
  id: string
  agreementId: string
  periodId?: string
  kind: 'reward' | 'penalty' | 'close' | 'cancel'
  reward: number
  penalty: number
  refund: number
  collateralReturn: number
  tx: string
  createdAt: string
}
export type AuditEvent = {
  id: string
  time: string
  actor: DemoRole | 'system'
  action: string
  subject: string
  detail: string
  tone: 'good' | 'warn' | 'bad' | 'info'
}
export type ResourceRequest = {
  storageGb: number
  latencyMs: number
  costMicroUsd: number
  cpuMillicores: number
}
export type Offer = {
  id: string
  provider: string
  region: string
  label: string
  storageGb: number
  latencyMs: number
  costMicroUsd: number
  cpuMillicores: number
}
export const offers: Offer[] = [
  {
    id: 'OFF-01',
    provider: 'MedEdge Cloud',
    region: 'Paris · EU',
    label: 'Healthcare dedicated',
    storageGb: 2000,
    latencyMs: 35,
    costMicroUsd: 180_000_000,
    cpuMillicores: 8000,
  },
  {
    id: 'OFF-02',
    provider: 'CareCompute',
    region: 'Frankfurt · EU',
    label: 'Balanced cloud',
    storageGb: 1000,
    latencyMs: 65,
    costMicroUsd: 120_000_000,
    cpuMillicores: 4000,
  },
  {
    id: 'OFF-03',
    provider: 'Edge Research Network',
    region: 'Évry · EU',
    label: 'Research tier',
    storageGb: 500,
    latencyMs: 22,
    costMicroUsd: 80_000_000,
    cpuMillicores: 2000,
  },
]
export type DemoData = {
  role: DemoRole
  counter: number
  selectedPeriodId: string
  selectedAgreementId: string
  deployments: Deployment[]
  agreements: Agreement[]
  periods: Period[]
  proofs: DemoProof[]
  settlements: Settlement[]
  audit: AuditEvent[]
  request: ResourceRequest | null
  qualifiedOffers: string[]
  selectedOffer: string | null
  walletConnected: boolean
}
export type Command =
  | { type: 'role'; role: DemoRole }
  | { type: 'focus-period' | 'focus-agreement'; id: string }
  | {
      type: 'deployment'
      name: string
      site: string
      sensor: 'ECG' | 'CGM'
      deviceCount: number
    }
  | { type: 'handover'; id: string }
  | { type: 'gateway'; id: string }
  | {
      type: 'propose'
      deploymentId: string
      title: string
      totalPeriods: number
      reward: number
      penalty: number
      provider?: string
    }
  | { type: 'accept' | 'cancel' | 'close'; id: string }
  | { type: 'collect'; agreementId: string; scenario: Scenario }
  | {
      type:
        | 'seal'
        | 'prove'
        | 'grace'
        | 'claim'
        | 'dispute'
        | 'exclude'
        | 'resume'
      id: string
      reason?: string
    }
  | { type: 'verify' | 'submit'; id: string }
  | { type: 'negotiate'; request: ResourceRequest }
  | { type: 'select-offer'; id: string }
  | { type: 'wallet' }

/** Deterministic 32-bit lane used to build placeholder identifiers. */
function lane(text: string, seed: number) {
  let n = 2166136261 ^ Math.imul(seed + 1, 2654435761)
  for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  n ^= n >>> 16
  n = Math.imul(n, 2246822507)
  n ^= n >>> 13
  n = Math.imul(n, 3266489909)
  return (n ^ (n >>> 16)) >>> 0
}
/**
 * Placeholder for a 32-byte digest until the backend supplies real ones.
 * Not a cryptographic hash, signature or commitment.
 */
export function demoDigest(text: string) {
  return `0x${Array.from({ length: 8 }, (_, i) => lane(text, i).toString(16).padStart(8, '0')).join('')}`
}
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
/** Placeholder for a Sui transaction digest (base58, 44 characters). */
const demoTx = (text: string) =>
  Array.from({ length: 44 }, (_, i) => BASE58[lane(text, i) % 58]).join('')
/** Placeholder for a 64-byte Ed25519 signature. */
const demoSignature = (text: string) =>
  demoDigest(`${text}:r`) + demoDigest(`${text}:s`).slice(2)
const demoKey = (text: string) => `ed25519:${demoDigest(text)}`
export const isApproved = (d: Deployment) =>
  d.providerApproved && d.consumerApproved
export const isCompliant = (p: Period) => Object.values(p.checks).every(Boolean)
export const isQualified = (o: Offer, r: ResourceRequest) =>
  o.storageGb >= r.storageGb &&
  o.latencyMs <= r.latencyMs &&
  o.costMicroUsd <= r.costMicroUsd &&
  o.cpuMillicores >= r.cpuMillicores
export const availability = (p: Period) =>
  p.expected ? Math.round((p.received / p.expected) * 10000) / 100 : 0
export const policyFor = (sensor: 'ECG' | 'CGM'): Policy =>
  sensor === 'ECG'
    ? {
        maxLatencyMs: 2000,
        quorumPct: 95,
        availabilityPct: 99,
        maxGapSec: 10,
        windowSec: 120,
        intervalSec: 2,
      }
    : {
        maxLatencyMs: 2000,
        quorumPct: 95,
        availabilityPct: 99,
        maxGapSec: 300,
        windowSec: 1800,
        intervalSec: 120,
      }

function makePeriod(
  a: Agreement,
  d: Deployment,
  scenario: Scenario,
  index: number,
  id: string,
  now: string
): Period {
  const perDevice = Math.floor(a.policy.windowSec / a.policy.intervalSec)
  const expected = perDevice * d.deviceCount
  const blocked = scenario === 'wrong-source' || scenario === 'tamper'
  const offline = scenario === 'offline' || !d.online
  const wantReceived =
    scenario === 'loss' ? Math.floor(expected * 0.84) : expected
  const startMs = Date.parse(now) - a.policy.windowSec * 1000
  const middle = Math.floor(perDevice / 2)
  const gapStart = (middle - 1) * a.policy.intervalSec + a.policy.maxGapSec * 2
  const receipts: Receipt[] = Array.from(
    { length: offline ? 0 : expected },
    (_, i) => {
      const sequence = Math.floor(i / d.deviceCount) + 1
      const slot = sequence - 1
      const dropped = !blocked && i >= wantReceived
      const offsetSec =
        scenario === 'gap' && slot >= middle
          ? gapStart +
            (slot - middle) *
              ((a.policy.windowSec - a.policy.intervalSec - gapStart) /
                Math.max(1, perDevice - 1 - middle))
          : slot * a.policy.intervalSec
      const sentMs = startMs + offsetSec * 1000
      // Skewed noise: most samples are quick, a few are slow.
      const u = lane(`${id}:${i}`, 1) / 2 ** 32
      const degraded =
        scenario === 'latency' && i > expected * 0.42 && i < expected * 0.7
      const latencyMs = Math.round(
        degraded && u > 0.12
          ? 2080 + u * 900
          : 190 + u * u * (640 + ((index * 97) % 330))
      )
      return {
        id: `${id}-EV-${i + 1}`,
        device: `${d.sensor}-${String((i % d.deviceCount) + 1).padStart(2, '0')}`,
        sequence,
        latencyMs,
        sentAt: new Date(sentMs).toISOString(),
        receivedAt:
          blocked || dropped ? '' : new Date(sentMs + latencyMs).toISOString(),
        status: blocked || dropped ? 'rejected' : 'accepted',
        reason:
          scenario === 'wrong-source'
            ? 'Source belongs to unregistered Hospital C'
            : scenario === 'tamper'
              ? 'Payload does not match its signed envelope'
              : dropped
                ? 'No cloud receipt before the cutoff'
                : undefined,
      }
    }
  )
  const duplicateCount =
    scenario === 'replay' && !offline ? Math.ceil(expected * 0.2) : 0
  for (let i = 0; i < duplicateCount; i++)
    receipts.push({
      ...receipts[i],
      id: `${id}-RETRY-${i + 1}`,
      status: 'duplicate',
      reason: 'Event already received; not counted twice',
    })
  const accepted = receipts.filter((r) => r.status === 'accepted')
  const received = accepted.length
  const latencies = accepted.map((r) => r.latencyMs).sort((a, b) => a - b)
  const latencyPct = received
    ? Math.round(
        (accepted.filter((r) => r.latencyMs <= a.policy.maxLatencyMs).length /
          received) *
          10000
      ) / 100
    : 0
  let maxGapSec = 0
  for (let device = 1; device <= d.deviceCount; device++) {
    const alias = `${d.sensor}-${String(device).padStart(2, '0')}`
    const edges = [
      startMs,
      ...accepted
        .filter((r) => r.device === alias)
        .map((r) => Date.parse(r.sentAt))
        .sort((a, b) => a - b),
      Date.parse(now),
    ]
    for (let i = 1; i < edges.length; i++)
      maxGapSec = Math.max(
        maxGapSec,
        Math.round((edges[i] - edges[i - 1]) / 1000)
      )
  }
  return {
    id,
    agreementId: a.id,
    index,
    scenario: offline ? 'offline' : scenario,
    createdAt: now,
    status: offline ? 'unavailable' : blocked ? 'blocked' : 'collected',
    expected,
    received,
    duplicateCount,
    rejectedCount: expected - received,
    latencyPct,
    p95Ms: latencies[Math.max(0, Math.ceil(latencies.length * 0.95) - 1)] ?? 0,
    maxGapSec,
    checks: {
      latency: !blocked && !offline && latencyPct >= a.policy.quorumPct,
      availability:
        !blocked &&
        !offline &&
        (received / expected) * 100 >= a.policy.availabilityPct,
      interval: !blocked && !offline && maxGapSec <= a.policy.maxGapSec,
    },
    root: null,
    attestation: null,
    receipts,
    graceExpired: false,
    dispute: 'none',
  }
}

/** A completed agreement, so the console opens with operating history. */
function pastAgreement(d: Deployment, minutesAgo: (n: number) => string) {
  const agreement: Agreement = {
    id: 'SLA-000',
    title: 'ICU telemetry commissioning',
    deploymentId: d.id,
    provider: 'MedEdge Cloud',
    status: 'closed',
    policy: { ...d.policy },
    totalPeriods: 8,
    reward: 2,
    penalty: 5,
    escrow: 0,
    collateral: 0,
  }
  const periods: Period[] = []
  const proofs: DemoProof[] = []
  const settlements: Settlement[] = []
  for (let i = 0; i < agreement.totalPeriods; i++) {
    const breach = i === 4
    const minutes = 170 - i * 15
    const p = makePeriod(
      agreement,
      d,
      breach ? 'latency' : 'healthy',
      i,
      `PER-000.${i + 1}`,
      minutesAgo(minutes)
    )
    p.status = 'sealed'
    p.root = demoDigest(p.id)
    p.attestation = demoSignature(p.id)
    p.graceExpired = breach
    const tx = demoTx(p.id)
    if (!breach)
      proofs.unshift({
        id: `PRF-000.${i + 1}`,
        periodId: p.id,
        agreementId: agreement.id,
        status: 'submitted',
        root: p.root,
        provingMs: 641 + ((i * 29) % 70),
        verifyMs: 8 + (i % 3),
        sizeBytes: 192,
        publicInputs: [
          p.root,
          agreement.id,
          String(i),
          '2000',
          '9500',
          '9900',
          '10',
          demoDigest(d.id),
        ],
        tx,
        createdAt: minutesAgo(minutes - 1),
      })
    settlements.unshift({
      id: `SET-000.${i + 1}`,
      agreementId: agreement.id,
      periodId: p.id,
      kind: breach ? 'penalty' : 'reward',
      reward: breach ? 0 : agreement.reward,
      penalty: breach ? agreement.penalty : 0,
      refund: breach ? agreement.reward : 0,
      collateralReturn: 0,
      tx,
      createdAt: minutesAgo(minutes - (breach ? 11 : 1)),
    })
    periods.unshift(p)
  }
  const event = (
    n: number,
    minutes: number,
    actor: AuditEvent['actor'],
    action: string,
    subject: string,
    detail: string,
    tone: AuditEvent['tone'] = 'info'
  ): AuditEvent => ({
    id: `AUD-000.${n}`,
    time: minutesAgo(minutes),
    actor,
    action,
    subject,
    detail,
    tone,
  })
  const audit = [
    event(
      7,
      46,
      'provider',
      'SLA activated',
      'SLA-001',
      '30 SUI collateral locked by MedEdge Cloud.',
      'good'
    ),
    event(
      6,
      48,
      'consumer',
      'SLA proposed',
      'SLA-001',
      '12 SUI escrowed by Hospital A.'
    ),
    event(
      5,
      52,
      'provider',
      'Agreement closed',
      'SLA-000',
      'Remaining escrow and collateral returned.',
      'good'
    ),
    event(
      4,
      99,
      'consumer',
      'Violation claimed',
      'PER-000.5',
      '5 SUI penalty and 2 SUI refund paid to Hospital A.',
      'warn'
    ),
    event(
      3,
      178,
      'provider',
      'SLA activated',
      'SLA-000',
      '40 SUI collateral locked by MedEdge Cloud.',
      'good'
    ),
    event(
      2,
      186,
      'consumer',
      'Handover approved',
      'DEP-001',
      'Deployment, policy and gateway key version 1 accepted.',
      'good'
    ),
    event(
      1,
      191,
      'provider',
      'Handover approved',
      'DEP-001',
      'Installation confirmed for deployment, policy and gateway key version 1.'
    ),
  ]
  return { agreement, periods, proofs, settlements, audit }
}

export function initialDemo(): DemoData {
  const minutesAgo = (n: number) =>
    new Date(Date.now() - n * 60_000).toISOString()
  const d: Deployment = {
    id: 'DEP-001',
    name: 'ICU remote monitoring',
    site: 'Hospital A · Critical care',
    sensor: 'ECG',
    deviceCount: 3,
    gatewayId: 'GW-A-01',
    key: demoKey('hospital-a-01'),
    keyVersion: 1,
    online: true,
    providerApproved: true,
    consumerApproved: true,
    policy: policyFor('ECG'),
  }
  const a: Agreement = {
    id: 'SLA-001',
    title: 'ICU telemetry delivery',
    deploymentId: d.id,
    provider: 'MedEdge Cloud',
    status: 'active',
    policy: { ...d.policy },
    totalPeriods: 6,
    reward: 2,
    penalty: 5,
    escrow: 8,
    collateral: 25,
  }
  const p0 = makePeriod(a, d, 'healthy', 0, 'PER-001', minutesAgo(34))
  const p1 = makePeriod(a, d, 'latency', 1, 'PER-002', minutesAgo(19))
  const p2 = makePeriod(a, d, 'healthy', 2, 'PER-003', minutesAgo(4))
  for (const p of [p0, p1, p2]) {
    p.status = 'sealed'
    p.root = demoDigest(p.id)
    p.attestation = demoSignature(p.id)
  }
  p1.graceExpired = true
  const past = pastAgreement(d, minutesAgo)
  return {
    role: 'consumer',
    counter: 10,
    selectedPeriodId: 'PER-003',
    selectedAgreementId: 'SLA-001',
    walletConnected: false,
    deployments: [
      d,
      {
        id: 'DEP-002',
        name: 'Outpatient glucose monitoring',
        site: 'Hospital A · Outpatient',
        sensor: 'CGM',
        deviceCount: 2,
        gatewayId: 'GW-A-02',
        key: demoKey('hospital-a-02'),
        keyVersion: 1,
        online: true,
        providerApproved: false,
        consumerApproved: false,
        policy: policyFor('CGM'),
      },
    ],
    agreements: [a, past.agreement],
    periods: [p2, p1, p0, ...past.periods],
    proofs: [
      {
        id: 'PRF-001',
        periodId: p0.id,
        agreementId: a.id,
        status: 'submitted',
        root: p0.root!,
        provingMs: 662,
        verifyMs: 9,
        sizeBytes: 192,
        publicInputs: [
          p0.root!,
          a.id,
          '0',
          '2000',
          '9500',
          '9900',
          '10',
          demoDigest(d.id),
        ],
        tx: demoTx('reward-001'),
        createdAt: minutesAgo(33),
      },
      ...past.proofs,
    ],
    settlements: [
      {
        id: 'SET-002',
        agreementId: a.id,
        periodId: p1.id,
        kind: 'penalty',
        reward: 0,
        penalty: 5,
        refund: 2,
        collateralReturn: 0,
        tx: demoTx('penalty-002'),
        createdAt: minutesAgo(8),
      },
      {
        id: 'SET-001',
        agreementId: a.id,
        periodId: p0.id,
        kind: 'reward',
        reward: 2,
        penalty: 0,
        refund: 0,
        collateralReturn: 0,
        tx: demoTx('reward-001'),
        createdAt: minutesAgo(33),
      },
      ...past.settlements,
    ],
    audit: [
      {
        id: 'AUD-003',
        time: minutesAgo(3),
        actor: 'system',
        action: 'Evidence sealed',
        subject: p2.id,
        detail: 'A compliant period is ready for the provider to prove.',
        tone: 'info',
      },
      {
        id: 'AUD-002',
        time: minutesAgo(8),
        actor: 'consumer',
        action: 'Violation claimed',
        subject: p1.id,
        detail: '5 SUI penalty and 2 SUI refund paid to Hospital A.',
        tone: 'warn',
      },
      {
        id: 'AUD-001',
        time: minutesAgo(33),
        actor: 'provider',
        action: 'Proof submitted',
        subject: p0.id,
        detail: '2 SUI reward released to MedEdge Cloud.',
        tone: 'good',
      },
      ...past.audit,
    ],
    request: null,
    qualifiedOffers: [],
    selectedOffer: null,
  }
}

function requireCondition(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
const money = (n: number) => Math.round(n * 100) / 100
const validNumber = (n: number) => Number.isFinite(n) && n >= 0

/** Immutable, synchronous lifecycle transitions used by every console screen. */
export function transition(
  previous: DemoData,
  command: Command,
  now = new Date().toISOString()
): DemoData {
  const s = structuredClone(previous)
  const id = (prefix: string) =>
    `${prefix}-${String(++s.counter).padStart(3, '0')}`
  const role = (r: DemoRole) =>
    requireCondition(s.role === r, `Switch to ${r} to perform this action.`)
  const audit = (
    action: string,
    subject: string,
    detail: string,
    tone: AuditEvent['tone'] = 'info'
  ) =>
    s.audit.unshift({
      id: id('AUD'),
      time: now,
      actor: s.role,
      action,
      subject,
      detail,
      tone,
    })
  const agreement = (key: string) => {
    const a = s.agreements.find((x) => x.id === key)
    requireCondition(a, 'Agreement not found.')
    return a
  }
  const period = (key: string) => {
    const p = s.periods.find((x) => x.id === key)
    requireCondition(p, 'Period not found.')
    return p
  }
  const proof = (key: string) => {
    const p = s.proofs.find((x) => x.id === key)
    requireCondition(p, 'Proof not found.')
    return p
  }
  const settled = (p: Period) =>
    s.settlements.some((x) => x.periodId === p.id) || p.dispute === 'excluded'
  if (command.type === 'role') {
    s.role = command.role
    return s
  }
  if (command.type === 'focus-period') {
    const p = period(command.id)
    s.selectedPeriodId = p.id
    s.selectedAgreementId = p.agreementId
    return s
  }
  if (command.type === 'focus-agreement') {
    agreement(command.id)
    s.selectedAgreementId = command.id
    return s
  }
  if (command.type === 'wallet') {
    s.walletConnected = !s.walletConnected
    return s
  }
  if (command.type === 'deployment') {
    role('provider')
    requireCondition(
      command.name.trim().length >= 3 && command.site.trim().length >= 3,
      'Enter a deployment name and site.'
    )
    requireCondition(
      Number.isInteger(command.deviceCount) &&
        command.deviceCount >= 1 &&
        command.deviceCount <= 10,
      'Choose 1–10 devices.'
    )
    const key = id('DEP')
    s.deployments.push({
      id: key,
      name: command.name.trim(),
      site: command.site.trim(),
      sensor: command.sensor,
      deviceCount: command.deviceCount,
      gatewayId: id('GW'),
      key: demoKey(key),
      keyVersion: 1,
      online: true,
      providerApproved: false,
      consumerApproved: false,
      policy: policyFor(command.sensor),
    })
    audit(
      'Deployment registered',
      key,
      'Awaiting provider handover and consumer approval.'
    )
    return s
  }
  if (command.type === 'handover' || command.type === 'gateway') {
    const d = s.deployments.find((x) => x.id === command.id)
    requireCondition(d, 'Deployment not found.')
    if (command.type === 'gateway') {
      role('consumer')
      d.online = !d.online
      audit(
        d.online ? 'Gateway restored' : 'Gateway paused',
        d.gatewayId,
        'Consumer controls gateway availability.',
        d.online ? 'good' : 'warn'
      )
      return s
    }
    requireCondition(
      s.role !== 'auditor',
      'An auditor cannot approve a handover.'
    )
    if (s.role === 'provider') {
      requireCondition(!d.providerApproved, 'Provider already signed.')
      d.providerApproved = true
    } else {
      requireCondition(
        d.providerApproved,
        'Provider must confirm installation first.'
      )
      requireCondition(!d.consumerApproved, 'Consumer already approved.')
      d.consumerApproved = true
    }
    audit(
      'Handover approved',
      d.id,
      `${s.role} approved deployment, policy and gateway key version ${d.keyVersion}.`,
      isApproved(d) ? 'good' : 'info'
    )
    return s
  }
  if (command.type === 'propose') {
    role('consumer')
    const d = s.deployments.find((x) => x.id === command.deploymentId)
    requireCondition(
      d && isApproved(d),
      'Both parties must approve the deployment first.'
    )
    requireCondition(
      command.title.trim().length >= 3,
      'Enter an agreement title.'
    )
    requireCondition(
      Number.isInteger(command.totalPeriods) &&
        command.totalPeriods >= 1 &&
        command.totalPeriods <= 24 &&
        [command.reward, command.penalty].every(validNumber) &&
        command.reward > 0 &&
        command.penalty > 0 &&
        command.reward <= 100 &&
        command.penalty <= 100 &&
        Math.abs(command.reward - money(command.reward)) < 1e-8 &&
        Math.abs(command.penalty - money(command.penalty)) < 1e-8,
      'Use 1–24 periods and reward/penalty amounts between 0 and 100 SUI.'
    )
    const key = id('SLA')
    s.selectedAgreementId = key
    s.agreements.unshift({
      id: key,
      title: command.title.trim(),
      deploymentId: d.id,
      provider: command.provider ?? 'MedEdge Cloud',
      status: 'proposed',
      policy: { ...d.policy },
      totalPeriods: command.totalPeriods,
      reward: command.reward,
      penalty: command.penalty,
      escrow: money(command.reward * command.totalPeriods),
      collateral: 0,
    })
    audit(
      'SLA proposed',
      key,
      `${money(command.reward * command.totalPeriods)} SUI escrowed by Hospital A.`
    )
    return s
  }
  if (
    command.type === 'accept' ||
    command.type === 'cancel' ||
    command.type === 'close'
  ) {
    const a = agreement(command.id)
    if (command.type === 'accept') {
      role('provider')
      requireCondition(
        a.status === 'proposed',
        'Only a proposal can be accepted.'
      )
      a.status = 'active'
      a.collateral = money(a.penalty * a.totalPeriods)
      audit(
        'SLA activated',
        a.id,
        `${a.collateral} SUI collateral locked by ${a.provider}.`,
        'good'
      )
      return s
    }
    if (command.type === 'cancel') {
      role('consumer')
      requireCondition(
        a.status === 'proposed',
        'Only an unaccepted proposal can be cancelled.'
      )
      s.settlements.unshift({
        id: id('SET'),
        agreementId: a.id,
        kind: 'cancel',
        reward: 0,
        penalty: 0,
        refund: a.escrow,
        collateralReturn: 0,
        tx: demoTx(id('TX')),
        createdAt: now,
      })
      a.status = 'cancelled'
      a.escrow = 0
      audit('Proposal cancelled', a.id, 'Unspent escrow returned.')
      return s
    }
    requireCondition(
      s.role !== 'auditor' && a.status === 'active',
      'Only an agreement participant can close an active agreement.'
    )
    const ps = s.periods.filter((p) => p.agreementId === a.id)
    requireCondition(
      ps.length === a.totalPeriods && ps.every(settled),
      'All agreed periods must be settled or excluded before closing.'
    )
    s.settlements.unshift({
      id: id('SET'),
      agreementId: a.id,
      kind: 'close',
      reward: 0,
      penalty: 0,
      refund: a.escrow,
      collateralReturn: a.collateral,
      tx: demoTx(id('TX')),
      createdAt: now,
    })
    a.escrow = 0
    a.collateral = 0
    a.status = 'closed'
    audit(
      'Agreement closed',
      a.id,
      'Remaining escrow and collateral returned.',
      'good'
    )
    return s
  }
  if (command.type === 'collect') {
    role('consumer')
    const a = agreement(command.agreementId)
    requireCondition(a.status === 'active', 'Select an active agreement.')
    const count = s.periods.filter((p) => p.agreementId === a.id).length
    requireCondition(
      count < a.totalPeriods,
      'Every period in this agreement has already been collected.'
    )
    const d = s.deployments.find((x) => x.id === a.deploymentId)!
    const p = makePeriod(a, d, command.scenario, count, id('PER'), now)
    s.periods.unshift(p)
    s.selectedPeriodId = p.id
    s.selectedAgreementId = a.id
    audit(
      'Telemetry collected',
      p.id,
      `${p.status === 'blocked' ? (p.scenario === 'tamper' ? 'Payload signature rejected' : 'Unregistered source refused') : p.status === 'unavailable' ? 'Gateway unavailable' : 'Receipts recorded'}: ${p.received}/${p.expected} expected samples; ${p.duplicateCount} duplicates ignored.`,
      p.status === 'blocked'
        ? 'bad'
        : p.status === 'unavailable'
          ? 'warn'
          : 'info'
    )
    return s
  }
  if (command.type === 'negotiate') {
    role('consumer')
    const r = command.request
    requireCondition(
      Object.values(r).every(validNumber) &&
        r.storageGb > 0 &&
        r.cpuMillicores > 0,
      'Enter valid resource constraints.'
    )
    s.request = r
    s.qualifiedOffers = []
    s.selectedOffer = null
    audit(
      'Resource request published',
      'NEG-001',
      'Awaiting provider qualification.'
    )
    return s
  }
  if (command.type === 'select-offer') {
    role('consumer')
    requireCondition(
      s.qualifiedOffers.includes(command.id),
      'Select a qualified offer.'
    )
    requireCondition(
      !s.selectedOffer,
      'An offer is already selected. Publish a new request to start again.'
    )
    s.selectedOffer = command.id
    audit(
      'Offer selected',
      command.id,
      'Ready to propose a new SLA; no agreement is activated automatically.',
      'good'
    )
    return s
  }
  if (command.type === 'verify' || command.type === 'submit') {
    // Offer qualification is a provider action with a separate namespace.
    if (command.type === 'verify' && command.id.startsWith('OFF-')) {
      role('provider')
      const o = offers.find((x) => x.id === command.id)
      requireCondition(
        o && s.request && isQualified(o, s.request),
        'This offer does not satisfy the current request.'
      )
      requireCondition(
        !s.selectedOffer && !s.qualifiedOffers.includes(o.id),
        'Offer already qualified or request closed.'
      )
      s.qualifiedOffers.push(o.id)
      audit(
        'Offer qualified',
        o.id,
        'Resource proof accepted. Offer figures stay private.',
        'good'
      )
      return s
    }
    const f = proof(command.id)
    const p = period(f.periodId)
    requireCondition(
      p.dispute === 'none' && !settled(p),
      'This period is settled or under review.'
    )
    requireCondition(
      p.root === f.root && p.status === 'sealed' && isCompliant(p),
      'Proof must match valid, sealed evidence.'
    )
    if (command.type === 'verify') {
      requireCondition(
        f.status === 'generated',
        'Only a generated proof can be verified.'
      )
      f.status = 'verified'
      audit(
        'Proof verified',
        f.id,
        'Verifier accepted the evidence-bound statement.',
        'good'
      )
      return s
    }
    role('provider')
    requireCondition(
      f.status === 'verified',
      'Verify the proof before submitting.'
    )
    requireCondition(!p.graceExpired, 'The proof deadline has passed.')
    const a = agreement(f.agreementId)
    requireCondition(
      a.status === 'active' && a.escrow >= a.reward,
      'Agreement is not active or escrow is insufficient.'
    )
    f.status = 'submitted'
    f.tx = demoTx(id('TX'))
    a.escrow = money(a.escrow - a.reward)
    s.settlements.unshift({
      id: id('SET'),
      agreementId: a.id,
      periodId: p.id,
      kind: 'reward',
      reward: a.reward,
      penalty: 0,
      refund: 0,
      collateralReturn: 0,
      tx: f.tx,
      createdAt: now,
    })
    audit(
      'Proof submitted · reward released',
      p.id,
      `${a.reward} SUI released to ${a.provider}.`,
      'good'
    )
    return s
  }
  const p = period(command.id)
  const a = agreement(p.agreementId)
  requireCondition(
    !settled(p),
    'This period has already been settled or excluded.'
  )
  if (command.type === 'dispute') {
    requireCondition(
      s.role !== 'auditor' && p.dispute === 'none',
      'Only a participant can open a new review.'
    )
    p.dispute = 'open'
    p.disputeReason =
      command.reason?.trim() || 'Measurement evidence needs joint review.'
    audit('Review opened', p.id, p.disputeReason, 'warn')
    return s
  }
  if (command.type === 'exclude' || command.type === 'resume') {
    role('auditor')
    requireCondition(p.dispute === 'open', 'Open a review first.')
    requireCondition(
      command.type !== 'resume' ||
        p.status === 'collected' ||
        p.status === 'sealed',
      'Unavailable or blocked evidence cannot be approved as valid. Exclude this period.'
    )
    p.dispute = command.type === 'exclude' ? 'excluded' : 'none'
    audit(
      command.type === 'exclude' ? 'Period excluded' : 'Review resolved',
      p.id,
      command.type === 'exclude'
        ? 'No penalty. Reserved escrow remains for refund when the agreement closes.'
        : 'Evidence returned to the verification workflow.',
      'info'
    )
    return s
  }
  requireCondition(p.dispute === 'none', 'Resolve the open review first.')
  if (command.type === 'grace') {
    requireCondition(
      p.status === 'sealed' && !p.graceExpired,
      'A sealed period with an open grace window is required.'
    )
    p.graceExpired = true
    audit(
      'Proof window closed',
      p.id,
      'No proof was accepted before the deadline.',
      'warn'
    )
    return s
  }
  if (command.type === 'seal') {
    role('consumer')
    requireCondition(
      p.status === 'collected',
      'Only authenticated, available evidence can be sealed.'
    )
    p.status = 'sealed'
    p.root = demoDigest(
      JSON.stringify({
        agreement: a.id,
        policy: a.policy,
        period: p.index,
        receipts: p.receipts,
        expected: p.expected,
      })
    )
    p.attestation = demoSignature(p.root)
    audit(
      'Evidence sealed',
      p.id,
      `Hospital A attested the complete period manifest. ${isCompliant(p) ? 'QoS compliant.' : 'QoS breach recorded.'}`,
      isCompliant(p) ? 'good' : 'warn'
    )
    return s
  }
  if (command.type === 'prove') {
    role('provider')
    requireCondition(
      p.status === 'sealed' && p.root && isCompliant(p),
      'A compliance proof requires sealed evidence satisfying all QoS conditions.'
    )
    requireCondition(!p.graceExpired, 'The proof deadline has passed.')
    requireCondition(
      !s.proofs.some((x) => x.periodId === p.id),
      'A proof already exists for this period.'
    )
    const d = s.deployments.find((x) => x.id === a.deploymentId)!
    const f: DemoProof = {
      id: id('PRF'),
      periodId: p.id,
      agreementId: a.id,
      status: 'generated',
      root: p.root,
      provingMs: 620 + p.index * 17,
      verifyMs: 9,
      sizeBytes: 192,
      publicInputs: [
        p.root,
        a.id,
        String(p.index),
        String(a.policy.maxLatencyMs),
        String(a.policy.quorumPct * 100),
        String(a.policy.availabilityPct * 100),
        String(a.policy.maxGapSec),
        demoDigest(d.id),
      ],
      createdAt: now,
    }
    s.proofs.unshift(f)
    audit(
      'Proof generated',
      f.id,
      'Groth16 proof bound to the attested evidence root.'
    )
    return s
  }
  if (command.type === 'claim') {
    role('consumer')
    requireCondition(
      p.status === 'sealed' && p.graceExpired,
      'Claims require sealed evidence and an expired grace window.'
    )
    requireCondition(
      a.status === 'active' &&
        a.escrow >= a.reward &&
        a.collateral >= a.penalty,
      'Agreement balances cannot fund this claim.'
    )
    s.settlements.unshift({
      id: id('SET'),
      agreementId: a.id,
      periodId: p.id,
      kind: 'penalty',
      reward: 0,
      penalty: a.penalty,
      refund: a.reward,
      collateralReturn: 0,
      tx: demoTx(id('TX')),
      createdAt: now,
    })
    a.escrow = money(a.escrow - a.reward)
    a.collateral = money(a.collateral - a.penalty)
    audit(
      'Violation claimed',
      p.id,
      `${a.penalty} SUI penalty and ${a.reward} SUI refund paid to Hospital A.`,
      'warn'
    )
    return s
  }
  return s
}
