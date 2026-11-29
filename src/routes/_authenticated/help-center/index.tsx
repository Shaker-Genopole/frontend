import { createFileRoute } from '@tanstack/react-router'
import { DemoGuide } from '@/features/demo/workspace'

export const Route = createFileRoute('/_authenticated/help-center/')({
  component: DemoGuide,
})
