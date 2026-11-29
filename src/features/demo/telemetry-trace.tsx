import { type Period, type Policy } from './model'

const W = 720
const H = 210
const LEFT = 52
const RIGHT = 12
const TOP = 12
const PLOT = 150
const LANE = 182
const MAX_MS = 3200

const y = (ms: number) => TOP + PLOT * (1 - Math.min(ms, MAX_MS) / MAX_MS)

/** One mark per expected sample: latency above, unreceived samples in the lane below. */
export function TelemetryTrace({
  period,
  policy,
  progress,
}: {
  period: Period
  policy: Policy
  /** Share of the measurement window shown, 0–1. */
  progress: number
}) {
  const end = Date.parse(period.createdAt)
  const span = policy.windowSec * 1000
  const x = (iso: string) =>
    LEFT +
    (W - LEFT - RIGHT) *
      Math.min(1, Math.max(0, 1 - (end - Date.parse(iso)) / span))
  const head = LEFT + (W - LEFT - RIGHT) * progress
  const marks = period.receipts
    .map((r) => ({ r, cx: x(r.sentAt) }))
    .filter((m) => m.cx <= head + 0.5)
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className='h-auto w-full'
      role='img'
      aria-label={`Sample latency for ${period.id}`}
    >
      {[0, 1000, 3000].map((ms) => (
        <g key={ms}>
          <line
            x1={LEFT}
            x2={W - RIGHT}
            y1={y(ms)}
            y2={y(ms)}
            stroke='var(--border)'
          />
          <text
            x={LEFT - 8}
            y={y(ms) + 3}
            textAnchor='end'
            fontSize='10'
            fill='var(--muted-foreground)'
          >
            {ms / 1000} s
          </text>
        </g>
      ))}
      <line
        x1={LEFT}
        x2={W - RIGHT}
        y1={y(policy.maxLatencyMs)}
        y2={y(policy.maxLatencyMs)}
        stroke='#d97706'
        strokeDasharray='5 4'
      />
      <text
        x={LEFT - 8}
        y={y(policy.maxLatencyMs) + 3}
        textAnchor='end'
        fontSize='10'
        fontWeight='600'
        fill='#b45309'
      >
        {policy.maxLatencyMs / 1000} s
      </text>
      <text
        x={W - RIGHT}
        y={y(policy.maxLatencyMs) - 5}
        textAnchor='end'
        fontSize='10'
        fill='#b45309'
      >
        SLA bound
      </text>
      <text
        x={LEFT - 8}
        y={LANE + 3}
        textAnchor='end'
        fontSize='10'
        fill='var(--muted-foreground)'
      >
        refused
      </text>
      {marks.map(({ r, cx }) =>
        r.status === 'accepted' ? (
          <circle
            key={r.id}
            cx={cx}
            cy={y(r.latencyMs)}
            r='2.6'
            fill={r.latencyMs > policy.maxLatencyMs ? '#e11d48' : '#0d9488'}
            fillOpacity='0.85'
          />
        ) : r.status === 'duplicate' ? (
          <circle
            key={r.id}
            cx={cx}
            cy={y(r.latencyMs)}
            r='4.4'
            fill='none'
            stroke='#d97706'
          />
        ) : (
          <path
            key={r.id}
            d={`M${cx - 2.6} ${LANE - 2.6}l5.2 5.2m0-5.2l-5.2 5.2`}
            stroke='#e11d48'
            strokeWidth='1.3'
            fill='none'
          />
        )
      )}
      {period.status === 'unavailable' && (
        <text
          x={(LEFT + W) / 2}
          y={TOP + PLOT / 2 + 4}
          textAnchor='middle'
          fontSize='13'
          fill='var(--muted-foreground)'
        >
          No signal from the gateway
        </text>
      )}
      {progress < 1 && (
        <line
          x1={head}
          x2={head}
          y1={TOP}
          y2={LANE + 8}
          stroke='#0d9488'
          strokeWidth='1.5'
        />
      )}
    </svg>
  )
}
