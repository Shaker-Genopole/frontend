import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router'
import { routeTree } from '@/routeTree.gen'
import '@/styles/index.css'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { useAuthStore } from '@/stores/auth-store'
import { DirectionProvider } from '@/context/direction-provider'
import { FontProvider } from '@/context/font-provider'
import { ThemeProvider } from '@/context/theme-provider'
import { useDemoStore } from './store'
import { WORKSPACES } from './workspaces'

// The application loading bar is independent of the business flows exercised here.
// Its CJS React bundle does not share the browser-test renderer's dispatcher.
vi.mock('@/components/navigation-progress', () => ({
  NavigationProgress: () => null,
}))

async function mount(path = '/', width = 1440, height = 1000) {
  await page.viewport(width, height)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await router.load()
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme='light'>
        <FontProvider>
          <DirectionProvider>
            <RouterProvider router={router} />
          </DirectionProvider>
        </FontProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
  return { screen, router }
}

type Screen = Awaited<ReturnType<typeof mount>>['screen']
async function workspace(
  screen: Screen,
  role: 'consumer' | 'provider' | 'auditor'
) {
  // Let the previous menu finish its exit animation.
  await expect
    .poll(() => document.querySelectorAll('[role=menu]').length)
    .toBe(0)
  await userEvent.click(
    screen.getByRole('button', { name: 'Switch workspace', exact: true })
  )
  await userEvent.click(
    screen.getByRole('menuitem', { name: new RegExp(WORKSPACES[role].name) })
  )
}

/** Follow a sidebar link and wait for its page: each page mounts its own header. */
async function navigate(screen: Screen, link: string, heading = link) {
  await userEvent.click(screen.getByRole('link', { name: link, exact: true }))
  await expect
    .element(screen.getByRole('heading', { name: heading, exact: true }), {
      timeout: 5000,
    })
    .toBeVisible()
}

describe('connected frontend demo', () => {
  beforeEach(() => {
    useDemoStore.getState().reset()
    useAuthStore.getState().auth.setAccessToken('mock-access-token')
    useAuthStore.getState().auth.setUser({
      accountNo: 'DEMO-A',
      email: 'ops@hospital.demo',
      role: ['consumer'],
      organisation: 'Hospital A',
      exp: Date.now() + 3600000,
    })
    document.cookie = 'vite-ui-theme=light; path=/'
  })

  it('walks a proof payout and an invalid-source review across the real demo screens', async () => {
    const { screen } = await mount()
    await expect
      .element(
        screen.getByRole('heading', {
          name: 'Verification overview',
          exact: true,
        })
      )
      .toBeVisible()
    await page.screenshot({ path: '__screenshots__/demo-overview-desktop.png' })
    await navigate(screen, 'Proof Lab')
    await expect
      .element(
        screen.getByRole('button', { name: 'Generate proof', exact: true })
      )
      .toBeDisabled()
    await workspace(screen, 'provider')
    await userEvent.click(
      screen.getByRole('button', { name: 'Generate proof', exact: true })
    )
    await expect
      .element(
        screen.getByRole('button', { name: 'Verify proof', exact: true })
      )
      .toBeEnabled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Verify proof', exact: true })
    )
    await expect
      .element(
        screen.getByRole('button', { name: 'Submit & settle', exact: true })
      )
      .toBeEnabled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Submit & settle', exact: true })
    )
    await expect
      .element(screen.getByText('Settlement completed', { exact: true }))
      .toBeVisible()
    expect(useDemoStore.getState().data.settlements[0]).toMatchObject({
      periodId: 'PER-003',
      kind: 'reward',
    })
    expect(
      JSON.parse(localStorage.getItem('zk-sla-console-v2')!).state.data
        .settlements[0].periodId
    ).toBe('PER-003')
    await page.screenshot({ path: '__screenshots__/demo-proof-settled.png' })

    await navigate(screen, 'Gateway & telemetry')
    await workspace(screen, 'consumer')
    await userEvent.keyboard('{Shift>}D{/Shift}')
    await userEvent.selectOptions(
      screen.getByLabelText('Telemetry scenario'),
      'wrong-source'
    )
    await userEvent.keyboard('{Escape}')
    await userEvent.click(
      screen.getByRole('button', { name: 'Collect period' })
    )
    await expect
      .poll(() => useDemoStore.getState().data.periods[0].status)
      .toBe('blocked')
    const periodId = useDemoStore.getState().data.periods[0].id
    await navigate(screen, 'Oracle & evidence')
    await expect
      .element(screen.getByText('Hospital C is not authorized'))
      .toBeVisible()
    await expect
      .element(screen.getByRole('button', { name: 'Seal & attest' }))
      .toBeDisabled()
    await page.screenshot({ path: '__screenshots__/demo-oracle-blocked.png' })
    await userEvent.click(
      screen.getByRole('button', { name: 'Open review', exact: true })
    )
    await navigate(screen, 'Settlements & reviews')
    await workspace(screen, 'auditor')
    await userEvent.click(
      screen.getByRole('button', { name: 'Exclude without penalty' })
    )
    await expect
      .poll(
        () =>
          useDemoStore.getState().data.periods.find((p) => p.id === periodId)
            ?.dispute
      )
      .toBe('excluded')
    expect(
      useDemoStore
        .getState()
        .data.settlements.some((s) => s.periodId === periodId)
    ).toBe(false)
  }, 30000)

  it('qualifies and selects a resource offer, then creates a connected SLA proposal', async () => {
    const { screen } = await mount('/negotiation')
    await userEvent.click(
      screen.getByRole('button', { name: 'Publish resource request' })
    )
    await expect
      .poll(() => useDemoStore.getState().data.request?.storageGb)
      .toBe(1000)
    await workspace(screen, 'provider')
    await userEvent.click(
      screen.getByRole('button', { name: 'Prove & qualify' }).nth(0)
    )
    await expect
      .poll(() => useDemoStore.getState().data.qualifiedOffers, {
        timeout: 5000,
      })
      .toContain('OFF-01')
    await workspace(screen, 'consumer')
    await userEvent.click(
      screen.getByRole('button', { name: 'Select offer', exact: true }).nth(0)
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Propose SLA with provider' })
    )
    await userEvent.fill(
      screen.getByLabelText('Agreement title'),
      'Negotiated ICU delivery'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Propose & reserve escrow' })
    )
    await expect
      .poll(() => useDemoStore.getState().data.agreements[0].title)
      .toBe('Negotiated ICU delivery')
    await navigate(screen, 'SLA agreements')
    await expect
      .element(
        screen.getByText('Negotiated ICU delivery', { exact: true }).first()
      )
      .toBeVisible()
    expect(useDemoStore.getState().data.agreements[0]).toMatchObject({
      status: 'proposed',
      provider: 'MedEdge Cloud',
    })
    await workspace(screen, 'provider')
    await userEvent.click(
      screen.getByRole('button', { name: 'Accept & lock collateral' })
    )
    await expect
      .poll(() => useDemoStore.getState().data.agreements[0].status)
      .toBe('active')
  }, 20000)

  it('supports joint handover and restores the workspace through the reset dialog', async () => {
    const { screen } = await mount('/deployments')
    await workspace(screen, 'provider')
    await userEvent.click(
      screen.getByRole('button', { name: 'Confirm installation' })
    )
    await workspace(screen, 'consumer')
    await userEvent.click(
      screen.getByRole('button', { name: 'Approve handover', exact: true })
    )
    expect(useDemoStore.getState().data.deployments[1].consumerApproved).toBe(
      true
    )
    await userEvent.keyboard('{Shift>}D{/Shift}')
    await expect.element(screen.getByRole('dialog')).toBeVisible()
    await userEvent.click(
      screen.getByRole('button', { name: 'Reset workspace', exact: true })
    )
    await expect
      .poll(() => useDemoStore.getState().data.deployments[1].consumerApproved)
      .toBe(false)
  }, 20000)

  it('renders supporting operations, ledger, wallet and help screens', async () => {
    const { screen } = await mount('/wallet')
    await userEvent.click(
      screen.getByRole('button', { name: 'Connect wallet' })
    )
    expect(useDemoStore.getState().data.walletConnected).toBe(true)
    for (const [link, heading] of [
      ['Devices', 'Devices'],
      ['Infrastructure', 'System infrastructure'],
      ['Audit trail', 'Audit trail'],
      ['Proof ledger', 'ZK proof ledger'],
      ['Help center', 'Help center'],
    ]) {
      await userEvent.click(
        screen.getByRole('link', { name: link, exact: true })
      )
      await expect
        .element(screen.getByRole('heading', { name: heading, exact: true }))
        .toBeVisible()
    }
  }, 20000)

  it('renders the overview and mobile navigation without page-level overflow', async () => {
    const { screen } = await mount('/', 390, 844)
    await expect
      .element(
        screen.getByRole('heading', {
          name: 'Verification overview',
          exact: true,
        })
      )
      .toBeVisible()
    await expect
      .poll(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
      .toBe(true)
    await page.screenshot({ path: '__screenshots__/demo-overview-mobile.png' })
    await userEvent.click(
      screen.getByRole('button', { name: 'Toggle Sidebar', exact: true })
    )
    await expect
      .element(
        screen.getByRole('link', { name: 'Oracle & evidence', exact: true })
      )
      .toBeVisible()
  }, 20000)
})
