// Records the landing-page clips by driving the real console in Chrome.
//
//   pnpm build && pnpm exec vite preview --port 45173 --strictPort   (VITE_LIVE_API=false)
//   BROWSER_CHANNEL=chrome pnpm record:demos [clip ...]
//
// Needs ffmpeg. Writes public/demos/<clip>.mp4 + .jpg and the step timings used
// by the landing page (src/features/landing/clips.json).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'

const BASE = process.env.CONSOLE_URL ?? 'http://127.0.0.1:45173'
const OUT = 'public/demos'
const TIMINGS = 'src/features/landing/clips.json'
const W = 1280
const H = 800
const SCALE = 1.5

/** Runs in the page: a visible cursor, since headless capture has none. */
function installCursor() {
  const mount = () => {
    const el = document.createElement('div')
    el.id = '__cursor'
    el.style.cssText =
      'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(640px,560px);transition:transform 700ms cubic-bezier(.45,.05,.2,1)'
    el.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 26 26" style="filter:drop-shadow(0 2px 4px rgb(0 0 0/.35))"><path d="M4 2l16 12.2-7.3.9 4.3 8-3 1.6-4.2-8.1L4 22z" fill="#0f172a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    const ring = document.createElement('div')
    ring.id = '__ring'
    ring.style.cssText =
      'position:absolute;left:-14px;top:-14px;width:34px;height:34px;border-radius:50%;border:2px solid #0d9488;opacity:0'
    el.append(ring)
    document.body.append(el)
    const style = document.createElement('style')
    style.textContent = 'html{scrollbar-width:none}::-webkit-scrollbar{display:none}'
    document.head.append(style)
  }
  if (document.body) mount()
  else document.addEventListener('DOMContentLoaded', mount)
}

async function record(browser, id, run) {
  const context = await browser.newContext({
    viewport: null, // the native window scale gives device-pixel screencast frames
    colorScheme: 'light',
  })
  await context.addCookies([
    { name: 'thisisjustarandomstring', value: '"session"', url: BASE },
    { name: 'vite-ui-theme', value: 'light', url: BASE },
  ])
  await context.addInitScript(installCursor)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  const { windowId } = await cdp.send('Browser.getWindowForTarget')
  const fit = async (height) => {
    await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: W, height } })
    await page.waitForTimeout(250)
    return page.evaluate(() => window.innerHeight)
  }
  const inner = await fit(H)
  if (inner !== H) await fit(H + (H - inner))
  page.on('pageerror', (e) => console.log('  page error:', e.message))

  const dir = mkdtempSync(path.join(tmpdir(), `zk-sla-${id}-`))
  const frames = []
  const steps = []
  const camera = []
  let on = false
  let last = 0
  let removed = 0
  let cutAt = 0
  const now = () => Date.now() / 1000
  const clock = () => Math.round((now() - removed - frames[0].t) * 100) / 100
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    if (!on) return
    const file = path.join(dir, `${String(frames.length).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    last = metadata.timestamp - removed
    frames.push({ file, t: last })
  })

  let x = W / 2
  let y = 560
  const wait = (ms) => page.waitForTimeout(ms)
  const moveTo = async (px, py) => {
    const ms = Math.min(760, 320 + Math.hypot(px - x, py - y) * 0.5)
    ;[x, y] = [px, py]
    await page.evaluate(
      ([a, b, d]) => {
        const c = document.getElementById('__cursor')
        c.style.transitionDuration = `${d}ms`
        c.style.transform = `translate(${a}px,${b}px)`
      },
      [px, py, ms]
    )
    await wait(ms + 60)
    await page.mouse.move(px, py)
  }
  const find = (target) =>
    typeof target === 'string'
      ? page.getByRole('button', { name: target, exact: true }).first()
      : target
  /** Scroll so the target sits comfortably in view, the way a person would. */
  const reveal = async (target, block = 'center') => {
    const before = await page.evaluate(() => window.scrollY)
    const seen = await target.boundingBox()
    if (block === 'center' && seen && seen.y > 76 && seen.y + seen.height < H - 20) return
    await target.evaluate((el, b) => el.scrollIntoView({ behavior: 'smooth', block: b }), block)
    await wait(350)
    const after = await page.evaluate(() => window.scrollY)
    if (before !== after) await wait(450)
  }
  const box = async (target) => {
    const b = await target.boundingBox()
    if (!b) throw new Error('target has no box')
    return b
  }
  const ctx = {
    page,
    wait,
    start: async () => {
      on = true
      frames.length = 0
      const buffer = await page.screenshot({ type: 'jpeg', quality: 95 })
      const file = path.join(dir, 'start.jpg')
      writeFileSync(file, buffer)
      frames.push({ file, t: now() })
      await cdp.send('Page.startScreencast', {
        format: 'jpeg',
        quality: 95,
        maxWidth: W * SCALE,
        maxHeight: H * SCALE,
      })
    },
    /** Begin a landing step. `focus` is the region the camera frames. */
    step: async (name, actor, focus) => {
      const t = clock()
      steps.push({ id: name, actor, t })
      if (focus) await ctx.focus(focus)
      else camera.push({ t, rect: null })
    },
    /** Point the landing camera at a region, padded and clamped to the viewport. */
    focus: async (target) => {
      const b = await box(target)
      const left = Math.max(0, b.x - 24)
      const top = Math.max(0, b.y - 24)
      const rect = [
        left / W,
        top / H,
        Math.min(W - left, b.width + 48) / W,
        Math.min(H - top, b.height + 48) / H,
      ].map((n) => Math.round(n * 1000) / 1000)
      camera.push({ t: clock(), rect })
    },
    reveal,
    point: async (target) => {
      await reveal(target)
      const b = await box(target)
      await moveTo(b.x + b.width / 2, b.y + b.height / 2)
    },
    click: async (target, { scroll = true } = {}) => {
      const el = find(target)
      if (scroll) await reveal(el)
      const b = await box(el)
      await moveTo(b.x + Math.min(b.width / 2, 120), b.y + b.height / 2)
      await page.evaluate(() => {
        document.getElementById('__ring').animate(
          [
            { opacity: 0.9, transform: 'scale(.4)' },
            { opacity: 0, transform: 'scale(1.3)' },
          ],
          { duration: 450, easing: 'ease-out' }
        )
      })
      await wait(90)
      await page.mouse.down()
      await page.mouse.up()
      await wait(250)
    },
    nav: async (name) => {
      await ctx.click(page.getByRole('link', { name, exact: true }).first(), { scroll: false })
      await page.evaluate(() => window.scrollTo(0, 0))
      await wait(500)
    },
    workspace: async (name) => {
      await ctx.click('Switch workspace', { scroll: false })
      await wait(150)
      await ctx.click(page.getByRole('menuitem', { name: new RegExp(name) }), { scroll: false })
      await wait(450)
    },
    type: async (target, text) => {
      await ctx.click(target)
      await page.keyboard.press('ControlOrMeta+A')
      await page.keyboard.type(text, { delay: 42 })
      await wait(250)
    },
    /** Work off camera: the frames and the time are both removed. */
    cut: async (fn) => {
      on = false
      cutAt = now()
      await fn()
      removed += now() - cutAt
      on = true
      await page.evaluate(() => {
        document.body.style.outline = '0'
      })
    },
    presenter: async (fn) => {
      await page.locator('body').click({ position: { x: 640, y: 2 } })
      await page.keyboard.press('Shift+D')
      await page.getByRole('dialog').waitFor()
      await fn(page.getByRole('dialog'))
      if (await page.getByRole('dialog').isVisible()) await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await wait(300)
    },
    scenario: (value) =>
      ctx.presenter((d) => d.getByLabel('Telemetry scenario').selectOption(value)),
    panel: (title) =>
      page.locator('[data-slot=card]').filter({ has: page.getByText(title, { exact: true }) }).first(),
    role: async (name) => {
      await page.getByRole('button', { name: 'Switch workspace', exact: true }).click()
      await page.getByRole('menuitem', { name: new RegExp(name) }).click()
      await wait(400)
    },
    go: async (name) => {
      await page.getByRole('link', { name, exact: true }).first().click()
      await page.evaluate(() => window.scrollTo(0, 0))
      await wait(400)
    },
  }

  await page.goto(`${BASE}/`)
  await page.getByRole('heading', { name: 'Verification overview' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await run(ctx)
  await wait(900)
  const end = now() - removed
  await cdp.send('Page.stopScreencast')
  await context.close()

  // Variable-rate frames → constant 30 fps video.
  const list = frames
    .map((f, i) => {
      const next = frames[i + 1]?.t ?? end
      return `file '${f.file}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}`
    })
    .join('\n')
  writeFileSync(path.join(dir, 'list.txt'), `${list}\nfile '${frames.at(-1).file}'\n`)
  const mp4 = path.join(OUT, `${id}.mp4`)
  const ffmpeg = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args])
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', `fps=30,scale=${W * SCALE}:${H * SCALE}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slower', '-crf', '29',
    '-pix_fmt', 'yuv420p', '-g', '90', '-movflags', '+faststart', mp4])
  const duration = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4])
  )
  rmSync(dir, { recursive: true })
  console.log(`${id}: ${frames.length} frames, ${duration.toFixed(1)} s, ${steps.length} steps`)
  return { duration: Math.round(duration * 100) / 100, steps, camera }
}

const H_A = 'Hospital A'
const B = 'MedEdge Cloud'
const AUD = 'Independent auditor'

const clips = {
  async negotiate(c) {
    const { page } = c
    const offer = (name) => c.panel(name)
    await c.go('Resource negotiation')
    await c.start()
    await c.step('request', 'consumer', c.panel('Consumer requirements'))
    await c.wait(700)
    await c.type(page.getByLabel('Minimum storage (GB)'), '1500')
    await c.click('Publish resource request')
    await c.wait(500)
    await c.step('hidden', 'consumer', offer('MedEdge Cloud'))
    await c.point(offer('MedEdge Cloud').getByText('Awaiting proof'))
    await c.wait(1700)
    await c.step('prove', 'provider')
    await c.workspace(B)
    await c.focus(offer('MedEdge Cloud'))
    await c.click(offer('MedEdge Cloud').getByRole('button', { name: 'Prove & qualify' }))
    await c.wait(2100)
    await c.step('select', 'consumer')
    await c.workspace(H_A)
    await c.focus(offer('MedEdge Cloud'))
    await c.wait(500)
    await c.click(offer('MedEdge Cloud').getByRole('button', { name: 'Select offer' }))
    await c.wait(900)
    await c.step('propose', 'consumer')
    await c.click('Propose SLA with provider')
    await c.wait(500)
    await c.focus(page.getByRole('dialog'))
    await c.type(page.getByLabel('Agreement title'), 'Cardiology telemetry delivery')
    await c.click('Propose & reserve escrow', { scroll: false })
    await c.wait(1300)
  },

  async handover(c) {
    const { page } = c
    const card = c.panel('Outpatient glucose monitoring')
    await c.role(B)
    await c.go('Deployments')
    await c.start()
    await c.step('install', 'provider')
    await c.reveal(card)
    await c.focus(card)
    await c.wait(1300)
    await c.click(card.getByRole('button', { name: 'Confirm installation' }))
    await c.wait(900)
    await c.step('approve', 'consumer')
    await c.workspace(H_A)
    await c.focus(card)
    await c.click(card.getByRole('button', { name: 'Approve handover' }))
    await c.wait(1300)
    await c.step('propose', 'consumer')
    await c.nav('SLA agreements')
    await c.click('Propose agreement', { scroll: false })
    await c.wait(500)
    await c.focus(page.getByRole('dialog'))
    await c.type(page.getByLabel('Agreement title'), 'Glucose monitoring delivery')
    await c.page.getByLabel('Approved deployment').selectOption('DEP-002')
    await c.wait(1000)
    await c.click('Propose & reserve escrow', { scroll: false })
    await c.wait(700)
    await c.step('accept', 'provider')
    await c.workspace(B)
    await c.reveal(page.getByRole('button', { name: 'Accept & lock collateral' }))
    await c.focus(page.getByText('Period duration').locator('xpath=ancestor::*[@data-slot="card"]'))
    await c.click('Accept & lock collateral')
    await c.wait(1500)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
    await c.step('locked', 'both')
    await c.wait(800)
    await c.focus(c.panel('Agreement register'))
    await c.wait(1500)
  },

  async comply(c) {
    const { page } = c
    await c.go('Gateway & telemetry')
    await c.start()
    await c.step('measure', 'consumer')
    await c.reveal(c.panel('Measurement window'))
    await c.focus(c.panel('Measurement window'))
    await c.wait(500)
    await c.click('Collect period')
    await c.wait(3700)
    await c.step('seal', 'consumer')
    await c.nav('Oracle & evidence')
    await c.reveal(c.panel('Evidence validation'))
    await c.focus(c.panel('Evidence validation'))
    await c.wait(1500)
    await c.click('Seal & attest')
    await c.wait(2300)
    await c.step('prove', 'provider')
    await c.nav('Proof Lab')
    await c.workspace(B)
    await c.click('Generate proof')
    await c.focus(c.panel('Proof execution'))
    await c.wait(2500)
    await c.step('verify', 'provider')
    await c.click('Verify proof')
    await c.focus(c.panel('Verification statement'))
    await c.wait(2400)
    await c.step('settle', 'provider')
    await c.focus(c.panel('Proof execution'))
    await c.click('Submit & settle')
    await c.wait(2000)
    await c.reveal(page.getByText('Settlement completed'))
    await c.focus(c.panel('Proof execution'))
    await c.wait(1700)
  },

  async breach(c) {
    const { page } = c
    await c.scenario('latency')
    await c.go('Gateway & telemetry')
    await c.start()
    await c.step('measure', 'consumer')
    await c.reveal(c.panel('Measurement window'))
    await c.focus(c.panel('Measurement window'))
    await c.wait(400)
    await c.click('Collect period')
    await c.wait(3700)
    await c.step('seal', 'consumer')
    await c.nav('Oracle & evidence')
    await c.reveal(page.getByRole('button', { name: 'Seal & attest' }))
    await c.click('Seal & attest')
    await c.wait(1900)
    await c.reveal(page.getByText('Latency quorum'))
    await c.focus(c.panel('Evidence validation'))
    await c.wait(1800)
    await c.step('noproof', 'provider')
    await c.nav('Proof Lab')
    await c.workspace(B)
    await c.reveal(page.getByRole('button', { name: 'Generate proof' }))
    await c.focus(c.panel('Proof execution'))
    await c.point(page.getByRole('button', { name: 'Generate proof' }))
    await c.wait(1800)
    await c.step('claim', 'consumer')
    await c.nav('Settlements & reviews')
    await c.cut(() => c.presenter((d) => d.getByRole('button', { name: 'Close proof window' }).first().click()))
    await c.workspace(H_A)
    await c.reveal(c.panel('Periods awaiting a decision'))
    await c.focus(c.panel('Periods awaiting a decision'))
    await c.wait(700)
    await c.click('Claim 7 SUI')
    await c.wait(1500)
    await c.step('paid', 'both')
    await c.reveal(c.panel('Payout ledger'), 'start')
    await c.focus(c.panel('Payout ledger'))
    await c.wait(2200)
  },

  async impostor(c) {
    const { page } = c
    await c.scenario('wrong-source')
    await c.go('Gateway & telemetry')
    await c.start()
    await c.step('inject', 'consumer')
    await c.reveal(c.panel('Measurement window'))
    await c.focus(c.panel('Measurement window'))
    await c.wait(400)
    await c.click('Collect period')
    await c.wait(3500)
    await c.step('refuse', 'consumer')
    await c.reveal(c.panel('Receipt stream'), 'start')
    await c.focus(c.panel('Receipt stream'))
    await c.wait(2400)
    await c.step('noseal', 'consumer')
    await c.nav('Oracle & evidence')
    await c.reveal(c.panel('Evidence validation'))
    await c.focus(c.panel('Evidence validation'))
    await c.point(page.getByText('Hospital C is not authorized'))
    await c.wait(1700)
    await c.point(page.getByRole('button', { name: 'Seal & attest' }))
    await c.wait(1100)
    await c.step('noproof', 'provider')
    await c.nav('Proof Lab')
    await c.workspace(B)
    await c.reveal(page.getByRole('button', { name: 'Generate proof' }))
    await c.focus(c.panel('Proof execution'))
    await c.wait(2000)
    await c.step('trail', 'auditor')
    await c.nav('Audit trail')
    await c.workspace(AUD)
    await c.focus(c.panel('Workspace activity'))
    await c.wait(2000)
  },

  async outage(c) {
    const { page } = c
    await c.go('Gateway & telemetry')
    await c.start()
    await c.step('down', 'consumer')
    await c.reveal(c.panel('Measurement window'))
    await c.wait(500)
    await c.click(page.getByRole('button', { name: 'Pause' }).first())
    await c.wait(500)
    await c.click('Collect period')
    await c.focus(c.panel('Measurement window'))
    await c.wait(3300)
    await c.step('unknown', 'consumer')
    await c.nav('Oracle & evidence')
    await c.reveal(page.getByText('Latency quorum'))
    await c.focus(c.panel('Evidence validation'))
    await c.wait(2200)
    await c.step('review', 'provider')
    await c.nav('Settlements & reviews')
    await c.workspace(B)
    await c.reveal(c.panel('Periods awaiting a decision'))
    await c.focus(c.panel('Periods awaiting a decision'))
    await c.click(page.getByRole('button', { name: 'Open review' }).first())
    await c.wait(600)
    await c.focus(page.getByRole('dialog'))
    await c.wait(600)
    await c.click(page.getByRole('dialog').getByRole('button', { name: 'Open review' }), { scroll: false })
    await c.wait(900)
    await c.step('exclude', 'auditor')
    await c.workspace(AUD)
    await c.reveal(c.panel('Periods awaiting a decision'))
    await c.focus(c.panel('Periods awaiting a decision'))
    await c.click('Exclude without penalty')
    await c.wait(1900)
    await c.step('excluded', 'both')
    await c.reveal(page.getByText('Excluded measurement windows'))
    await c.focus(c.panel('Excluded measurement windows'))
    await c.wait(1800)
  },

  async audit(c) {
    const { page } = c
    await c.role(AUD)
    await c.start()
    await c.step('overview', 'auditor')
    await c.reveal(page.getByText('Latest measurement periods'), 'start')
    await c.focus(c.panel('Latest measurement periods'))
    await c.wait(1600)
    await c.click(
      page.getByRole('row').filter({ hasText: 'PER-001' }).getByRole('link', { name: 'View evidence' })
    )
    await c.wait(300)
    await page.evaluate(() => window.scrollTo(0, 0))
    await c.step('public', 'auditor')
    const statement = c.panel('Evidence statement')
    await c.reveal(statement)
    await c.focus(statement)
    await c.wait(2200)
    await c.step('locked', 'auditor')
    await c.click(page.getByRole('tab', { name: 'Private witness' }))
    await c.focus(statement)
    await c.wait(2300)
    const artifacts = page
      .locator('[data-slot=card]')
      .filter({ has: page.getByLabel('Search proofs') })
    await c.step('ledger', 'auditor')
    await c.nav('Proof ledger')
    await c.reveal(artifacts, 'start')
    await c.focus(artifacts)
    await c.click(
      page.getByRole('row').filter({ hasText: 'PER-001' }).getByRole('button', { name: 'Inspect' })
    )
    await c.wait(500)
    await c.focus(page.getByRole('dialog'))
    await c.wait(2400)
    await c.cut(async () => {
      await page.keyboard.press('Escape')
      await c.wait(500)
    })
    await c.step('trail', 'auditor')
    await c.nav('Audit trail')
    await c.focus(c.panel('Workspace activity'))
    await c.wait(2000)
  },
}

const only = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })
const timings = existsSync(TIMINGS) ? JSON.parse(readFileSync(TIMINGS, 'utf8')) : {}
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL,
  args: [`--force-device-scale-factor=${SCALE}`, `--window-size=${W},${H}`],
})
for (const [id, run] of Object.entries(clips)) {
  if (only.length && !only.includes(id)) continue
  timings[id] = await record(browser, id, run)
  // The poster is the moment the last step has settled.
  const at = Math.max(0, timings[id].duration - 0.6)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(at), '-i', path.join(OUT, `${id}.mp4`),
    '-frames:v', '1', '-q:v', '4', path.join(OUT, `${id}.jpg`)])
  writeFileSync(TIMINGS, JSON.stringify(timings, null, 2) + '\n')
}
await browser.close()
execFileSync('pnpm', ['exec', 'prettier', '--write', '--log-level', 'warn', TIMINGS])
