import { createFileRoute } from '@tanstack/react-router'
import { DemoOracle } from '@/features/demo/oracle'

export const Route = createFileRoute('/_authenticated/oracle/')({
  component: DemoOracle,
})
