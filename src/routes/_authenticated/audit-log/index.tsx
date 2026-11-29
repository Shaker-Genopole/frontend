import { createFileRoute } from '@tanstack/react-router'
import { DemoAudit } from '@/features/demo/workspace'

export const Route = createFileRoute('/_authenticated/audit-log/')({
  component: DemoAudit,
})
