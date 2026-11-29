import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { LIVE_API } from '@/lib/api'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/_authenticated')({
  // Sign-in is the entry page: every console page requires a session
  // (from the API gateway in live mode, a local demo session otherwise).
  beforeLoad: ({ location }) => {
    if (!useAuthStore.getState().auth.accessToken) {
      // First-time visitors to the demo console start on the landing page.
      if (!LIVE_API && location.pathname === '/')
        throw redirect({ to: '/landing' })
      throw redirect({ to: '/sign-in', search: { redirect: location.href } })
    }
  },
  component: AuthenticatedLayout,
})
