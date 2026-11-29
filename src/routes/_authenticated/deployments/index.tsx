import { createFileRoute } from '@tanstack/react-router'
import { DemoDeployments } from '@/features/demo/deployments'

export const Route = createFileRoute('/_authenticated/deployments/')({
  component: DemoDeployments,
})
