export type Actor = 'consumer' | 'provider' | 'auditor' | 'both'

type UseCase = {
  id: string
  /** Short name in the index. */
  name: string
  title: string
  summary: string
  steps: Record<string, { title: string; text: string }>
}

/** In the order they occur over the life of an agreement. */
export const useCases: UseCase[] = [
  {
    id: 'negotiate',
    name: 'Choose a provider',
    title: 'Choose a provider without seeing its price list',
    summary:
      'The hospital publishes what it needs. Providers prove that a committed offer meets every constraint, and the figures behind it stay theirs.',
    steps: {
      request: {
        title: 'Publish the requirements',
        text: 'Storage, latency, cost and CPU limits go out as one request.',
      },
      hidden: {
        title: 'Offers stay sealed',
        text: 'Each offer is only a commitment. The hospital cannot read it.',
      },
      prove: {
        title: 'Prove it qualifies',
        text: 'MedEdge Cloud proves all four constraints hold for its offer.',
      },
      select: {
        title: 'Select the offer',
        text: 'Only a qualified offer can be selected.',
      },
      propose: {
        title: 'Turn it into an agreement',
        text: 'The hospital proposes terms and reserves the reward escrow.',
      },
    },
  },
  {
    id: 'handover',
    name: 'Hand over and sign',
    title: 'Agree on the installation before anyone is measured',
    summary:
      'Both parties sign off the devices, the measurement policy and the gateway key. Money is committed on each side before the first period starts.',
    steps: {
      install: {
        title: 'Confirm the installation',
        text: 'The provider signs off two glucose monitors and their gateway.',
      },
      approve: {
        title: 'Accept the key and the policy',
        text: 'The hospital keeps the signing key and accepts the update limit of 300 s.',
      },
      propose: {
        title: 'Propose the terms',
        text: 'Three periods, 2 SUI reward, 5 SUI penalty. Escrow is reserved.',
      },
      accept: {
        title: 'Accept and lock collateral',
        text: 'The provider puts 15 SUI behind its promise.',
      },
      locked: {
        title: 'The agreement is live',
        text: 'Escrow and collateral are visible to every party.',
      },
    },
  },
  {
    id: 'comply',
    name: 'Prove compliance',
    title: 'Get paid for a period nobody else can read',
    summary:
      'A measured ICU period becomes signed evidence, the evidence becomes a proof, and the proof releases the reward. The readings never leave the parties that produced them.',
    steps: {
      measure: {
        title: 'Measure one period',
        text: 'The hospital gateway records 180 expected ECG samples.',
      },
      seal: {
        title: 'Seal the evidence',
        text: 'The complete manifest is reconciled and its root is signed.',
      },
      prove: {
        title: 'Generate the proof',
        text: 'The provider proves all three conditions hold for that exact root.',
      },
      verify: {
        title: 'Verify the statement',
        text: 'Eight public inputs are all the verifier receives.',
      },
      settle: {
        title: 'Release the reward',
        text: '2 SUI moves from escrow to the provider.',
      },
    },
  },
  {
    id: 'breach',
    name: 'Compensate a breach',
    title: 'A late period cannot be proven, so it pays the hospital',
    summary:
      'Slow delivery is sealed like any other evidence. No valid proof exists for it, and once the proof window closes the hospital claims its compensation.',
    steps: {
      measure: {
        title: 'Delivery slows down',
        text: 'A quarter of the samples arrive after the 2 s bound.',
      },
      seal: {
        title: 'Record the breach',
        text: 'Latency quorum is 75 %, below the agreed 95 %.',
      },
      noproof: {
        title: 'No proof can be built',
        text: 'The provider has no witness that satisfies the circuit.',
      },
      claim: {
        title: 'Claim after the deadline',
        text: 'The proof window closes and the claim opens to the hospital.',
      },
      paid: {
        title: 'Penalty and refund paid',
        text: '5 SUI from collateral and the 2 SUI reward go back, once.',
      },
    },
  },
  {
    id: 'impostor',
    name: 'Refuse foreign data',
    title: 'Data from another hospital stops at the gateway',
    summary:
      'A stream that looks healthy but comes from Hospital C is refused. It can be neither sealed nor proven, so it can never earn a reward under this agreement.',
    steps: {
      inject: {
        title: 'A foreign stream arrives',
        text: 'Samples come from a source that was never enrolled.',
      },
      refuse: {
        title: 'Every receipt is refused',
        text: 'All 180 events are kept with the reason they were rejected.',
      },
      noseal: {
        title: 'Nothing to seal',
        text: 'The oracle will not attest an unregistered source.',
      },
      noproof: {
        title: 'Nothing to prove',
        text: 'Without a signed root the prover has nothing to bind to.',
      },
      trail: {
        title: 'The attempt is on record',
        text: 'The auditor sees it next to every other decision.',
      },
    },
  },
  {
    id: 'outage',
    name: 'Review an outage',
    title: 'A gateway outage is reviewed, not billed',
    summary:
      'Missing evidence says nothing about the service. The period is held, both parties can open a review, and an independent auditor decides.',
    steps: {
      down: {
        title: 'The gateway goes quiet',
        text: 'No samples are recorded for the whole window.',
      },
      unknown: {
        title: 'The result is unknown',
        text: 'Conditions are neither passed nor breached. Claims stay closed.',
      },
      review: {
        title: 'The provider asks for a review',
        text: 'The period is paused with a stated reason.',
      },
      exclude: {
        title: 'The auditor excludes it',
        text: 'No reward and no penalty for this window.',
      },
      excluded: {
        title: 'Kept on record',
        text: 'The excluded window stays visible to all parties.',
      },
    },
  },
  {
    id: 'audit',
    name: 'Audit in private',
    title: 'Audit the outcome without opening the data',
    summary:
      'The auditor follows one period from evidence to payout using public statements alone. The witness behind the proof is closed to this workspace.',
    steps: {
      overview: {
        title: 'Pick any period',
        text: 'Every sealed period shows its evidence and its decision.',
      },
      public: {
        title: 'Read the public statement',
        text: 'Evidence root, signature, accepted key and agreed policy.',
      },
      locked: {
        title: 'The witness stays closed',
        text: 'Receipts, device aliases and timings are not disclosed.',
      },
      ledger: {
        title: 'Check the proof',
        text: '192 bytes and eight public inputs, tied to the same root.',
      },
      trail: {
        title: 'Follow the trail',
        text: 'Who approved, proved, claimed and closed, in order.',
      },
    },
  },
]

export const actors: { id: Exclude<Actor, 'both'>; name: string }[] = [
  { id: 'consumer', name: 'Hospital A' },
  { id: 'provider', name: 'MedEdge Cloud' },
  { id: 'auditor', name: 'Auditor' },
]
