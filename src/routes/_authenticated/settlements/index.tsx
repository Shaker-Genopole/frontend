import { createFileRoute } from '@tanstack/react-router'
import { DemoSettlements } from '@/features/demo/settlements'

export const Route = createFileRoute('/_authenticated/settlements/')({
  component: DemoSettlements,
})
