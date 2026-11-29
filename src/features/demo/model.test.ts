import { describe, expect, it } from 'vitest'
import {
  type Command,
  type DemoData,
  type Scenario,
  availability,
  initialDemo,
  isCompliant,
  offers,
  transition,
} from './model'

const now = '2026-11-29T01:00:00.000Z'
const step = (s: DemoData, c: Command) => transition(s, c, now)

describe('frontend demo lifecycle', () => {
  it('requires both handover approvals before a consumer can fund an SLA', () => {
    let s = initialDemo()
    const proposal: Command = {
      type: 'propose',
      deploymentId: 'DEP-002',
      title: 'Glucose service',
      totalPeriods: 2,
      reward: 2,
      penalty: 5,
    }
    expect(() => step(s, proposal)).toThrow('Both parties')
    expect(() => step(s, { type: 'handover', id: 'DEP-002' })).toThrow(
      'Provider must'
    )
    s = step(s, { type: 'role', role: 'provider' })
    s = step(s, { type: 'handover', id: 'DEP-002' })
    s = step(s, { type: 'role', role: 'consumer' })
    s = step(s, { type: 'handover', id: 'DEP-002' })
    s = step(s, proposal)
    expect(s.agreements[0]).toMatchObject({
      status: 'proposed',
      escrow: 4,
      collateral: 0,
    })
  })

  it('requires provider acceptance and preserves state after a forbidden action', () => {
    let s = step(initialDemo(), {
      type: 'propose',
      deploymentId: 'DEP-001',
      title: 'New service',
      totalPeriods: 2,
      reward: 2,
      penalty: 5,
    })
    const id = s.selectedAgreementId
    expect(() => step(s, { type: 'accept', id })).toThrow('Switch to provider')
    expect(s.agreements[0].status).toBe('proposed')
    expect(() =>
      step(s, { type: 'collect', agreementId: id, scenario: 'healthy' })
    ).toThrow('active')
    s = step(s, { type: 'role', role: 'provider' })
    s = step(s, { type: 'accept', id })
    expect(s.agreements[0]).toMatchObject({
      status: 'active',
      escrow: 4,
      collateral: 10,
    })
  })

  it('links the proof to evidence and releases a reward exactly once', () => {
    let s = step(initialDemo(), { type: 'role', role: 'provider' })
    s = step(s, { type: 'prove', id: 'PER-003' })
    const f = s.proofs[0]
    expect(f.root).toBe(s.periods.find((p) => p.id === f.periodId)?.root)
    expect(() => step(s, { type: 'submit', id: f.id })).toThrow('Verify')
    s = step(s, { type: 'verify', id: f.id })
    s = step(s, { type: 'submit', id: f.id })
    expect(s.agreements[0].escrow).toBe(6)
    expect(s.settlements[0]).toMatchObject({
      periodId: 'PER-003',
      kind: 'reward',
      reward: 2,
    })
    expect(() => step(s, { type: 'submit', id: f.id })).toThrow('settled')
    expect(s.settlements.filter((x) => x.periodId === 'PER-003')).toHaveLength(
      1
    )
  })

  it.each(['latency', 'loss', 'gap'] as Scenario[])(
    '%s evidence can be sealed but cannot produce a compliance proof',
    (scenario) => {
      let s = step(initialDemo(), {
        type: 'collect',
        agreementId: 'SLA-001',
        scenario,
      })
      const p = s.periods[0]
      expect(isCompliant(p)).toBe(false)
      s = step(s, { type: 'seal', id: p.id })
      s = step(s, { type: 'role', role: 'provider' })
      expect(() => step(s, { type: 'prove', id: p.id })).toThrow(
        'compliance proof requires'
      )
    }
  )

  it.each(['wrong-source', 'tamper', 'offline'] as Scenario[])(
    '%s evidence requires review rather than a penalty',
    (scenario) => {
      let s = step(initialDemo(), {
        type: 'collect',
        agreementId: 'SLA-001',
        scenario,
      })
      const id = s.periods[0].id
      expect(() => step(s, { type: 'seal', id })).toThrow('authenticated')
      expect(() => step(s, { type: 'grace', id })).toThrow('sealed period')
      expect(() => step(s, { type: 'claim', id })).toThrow('sealed evidence')
      s = step(s, { type: 'dispute', id })
      s = step(s, { type: 'role', role: 'auditor' })
      expect(() => step(s, { type: 'resume', id })).toThrow(
        'cannot be approved'
      )
      const before = s.agreements[0].collateral
      s = step(s, { type: 'exclude', id })
      expect(s.periods[0].dispute).toBe('excluded')
      expect(s.agreements[0].collateral).toBe(before)
      expect(s.settlements.some((x) => x.periodId === id)).toBe(false)
    }
  )

  it('deduplicates replayed delivery and keeps sequence / timestamp metrics consistent', () => {
    const s = step(initialDemo(), {
      type: 'collect',
      agreementId: 'SLA-001',
      scenario: 'replay',
    })
    const p = s.periods[0]
    expect(p.received).toBe(p.expected)
    expect(p.duplicateCount).toBeGreaterThan(0)
    expect(availability(p)).toBe(100)
    expect(p.receipts.filter((r) => r.status === 'accepted')).toHaveLength(
      p.expected
    )
    for (const r of p.receipts.filter((r) => r.status === 'accepted'))
      expect(Date.parse(r.receivedAt) - Date.parse(r.sentAt)).toBe(r.latencyMs)
  })

  it('prevents claims before grace, late proof submissions and duplicate penalties', () => {
    let s = initialDemo()
    expect(() => step(s, { type: 'claim', id: 'PER-003' })).toThrow(
      'expired grace'
    )
    s = step(s, { type: 'role', role: 'provider' })
    s = step(s, { type: 'prove', id: 'PER-003' })
    s = step(s, { type: 'verify', id: s.proofs[0].id })
    s = step(s, { type: 'grace', id: 'PER-003' })
    expect(() => step(s, { type: 'submit', id: s.proofs[0].id })).toThrow(
      'deadline'
    )
    s = step(s, { type: 'role', role: 'consumer' })
    s = step(s, { type: 'claim', id: 'PER-003' })
    expect(s.settlements[0]).toMatchObject({ reward: 0, penalty: 5, refund: 2 })
    expect(() => step(s, { type: 'claim', id: 'PER-003' })).toThrow(
      'already been settled'
    )
  })

  it('does not accept a proof after its attested root has been changed', () => {
    let s = step(initialDemo(), { type: 'role', role: 'provider' })
    s = step(s, { type: 'prove', id: 'PER-003' })
    s.periods[0].root = 'changed-root'
    expect(() => step(s, { type: 'verify', id: s.proofs[0].id })).toThrow(
      'must match'
    )
  })

  it('pauses proof settlement during a joint review', () => {
    let s = step(initialDemo(), { type: 'role', role: 'provider' })
    s = step(s, { type: 'prove', id: 'PER-003' })
    s = step(s, {
      type: 'dispute',
      id: 'PER-003',
      reason: 'Clock needs review',
    })
    expect(() => step(s, { type: 'verify', id: s.proofs[0].id })).toThrow(
      'under review'
    )
    s = step(s, { type: 'role', role: 'auditor' })
    s = step(s, { type: 'resume', id: 'PER-003' })
    expect(
      step(s, { type: 'verify', id: s.proofs[0].id }).proofs[0].status
    ).toBe('verified')
  })

  it('returns cancelled escrow and does not permit acceptance afterward', () => {
    let s = step(initialDemo(), {
      type: 'propose',
      deploymentId: 'DEP-001',
      title: 'Cancelled service',
      totalPeriods: 3,
      reward: 2,
      penalty: 5,
    })
    const id = s.selectedAgreementId
    s = step(s, { type: 'cancel', id })
    expect(s.settlements[0]).toMatchObject({ kind: 'cancel', refund: 6 })
    s = step(s, { type: 'role', role: 'provider' })
    expect(() => step(s, { type: 'accept', id })).toThrow('proposal')
  })

  it('conserves decimal demo balances through every period and agreement closure', () => {
    let s = step(initialDemo(), {
      type: 'propose',
      deploymentId: 'DEP-001',
      title: 'Decimal rewards',
      totalPeriods: 3,
      reward: 0.29,
      penalty: 0.49,
    })
    const agreementId = s.selectedAgreementId
    s = step(s, { type: 'role', role: 'provider' })
    s = step(s, { type: 'accept', id: agreementId })
    expect(() => step(s, { type: 'close', id: agreementId })).toThrow(
      'All agreed periods'
    )
    for (let i = 0; i < 3; i++) {
      s = step(s, { type: 'role', role: 'consumer' })
      s = step(s, { type: 'collect', agreementId, scenario: 'healthy' })
      const id = s.periods[0].id
      s = step(s, { type: 'seal', id })
      s = step(s, { type: 'role', role: 'provider' })
      s = step(s, { type: 'prove', id })
      s = step(s, { type: 'verify', id: s.proofs[0].id })
      s = step(s, { type: 'submit', id: s.proofs[0].id })
    }
    expect(s.agreements.find((a) => a.id === agreementId)?.escrow).toBe(0)
    s = step(s, { type: 'close', id: agreementId })
    expect(s.settlements[0]).toMatchObject({
      kind: 'close',
      refund: 0,
      collateralReturn: 1.47,
    })
    expect(s.agreements.find((a) => a.id === agreementId)?.status).toBe(
      'closed'
    )
  })

  it('requires provider qualification before selection and leaves SLA creation separate', () => {
    let s = step(initialDemo(), {
      type: 'negotiate',
      request: {
        storageGb: 1000,
        latencyMs: 50,
        costMicroUsd: 200_000_000,
        cpuMillicores: 4000,
      },
    })
    expect(() => step(s, { type: 'select-offer', id: offers[0].id })).toThrow(
      'qualified'
    )
    s = step(s, { type: 'role', role: 'provider' })
    expect(() => step(s, { type: 'verify', id: offers[1].id })).toThrow(
      'does not satisfy'
    )
    s = step(s, { type: 'verify', id: offers[0].id })
    s = step(s, { type: 'role', role: 'consumer' })
    const count = s.agreements.length
    s = step(s, { type: 'select-offer', id: offers[0].id })
    expect(s.selectedOffer).toBe(offers[0].id)
    expect(s.agreements).toHaveLength(count)
  })

  it('rejects invalid financial inputs and sensor counts', () => {
    expect(() =>
      step(initialDemo(), {
        type: 'propose',
        deploymentId: 'DEP-001',
        title: 'Invalid terms',
        totalPeriods: 0,
        reward: 2,
        penalty: 5,
      })
    ).toThrow('1–24')
    const s = step(initialDemo(), { type: 'role', role: 'provider' })
    expect(() =>
      step(s, {
        type: 'deployment',
        name: 'New source',
        site: 'Hospital A',
        sensor: 'ECG',
        deviceCount: -1,
      })
    ).toThrow('1–10')
  })
})
