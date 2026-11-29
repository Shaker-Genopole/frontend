import { createFileRoute } from '@tanstack/react-router'
import { DemoGateway } from '@/features/demo/gateway'

export const Route = createFileRoute('/_authenticated/gateway/')({
  component: DemoGateway,
})
