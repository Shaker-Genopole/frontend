import { type DemoRole } from './model'

/** The three organisations that share one agreement. */
export const WORKSPACES: Record<
  DemoRole,
  { name: string; label: string; email: string; initials: string }
> = {
  consumer: {
    name: 'Hospital A',
    label: 'Consumer',
    email: 'ops@hospital-a.internal',
    initials: 'HA',
  },
  provider: {
    name: 'MedEdge Cloud',
    label: 'Provider',
    email: 'noc@mededge.internal',
    initials: 'ME',
  },
  auditor: {
    name: 'Independent auditor',
    label: 'Auditor',
    email: 'review@auditor.internal',
    initials: 'IA',
  },
}

export function workspaceFor(email: string): DemoRole {
  const match = (Object.keys(WORKSPACES) as DemoRole[]).find(
    (role) => WORKSPACES[role].email === email.trim().toLowerCase()
  )
  return match ?? 'consumer'
}
