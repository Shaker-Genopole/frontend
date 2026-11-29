import { useEffect, useRef } from 'react'

/** One ECG beat as a function of phase 0–1 (P, QRS and T waves). */
function beat(p: number) {
  const wave = (centre: number, width: number, height: number) =>
    height * Math.exp(-(((p - centre) / width) ** 2))
  return (
    wave(0.2, 0.028, 0.14) +
    wave(0.345, 0.009, -0.16) +
    wave(0.37, 0.011, 1) +
    wave(0.395, 0.01, -0.28) +
    wave(0.6, 0.048, 0.26)
  )
}

/** Stable pseudo-random value for block `i`, row `j`. */
function bit(i: number, j: number) {
  let n = Math.imul(i + 11, 2654435761) ^ Math.imul(j + 7, 1597334677)
  n = Math.imul(n ^ (n >>> 15), 2246822507)
  return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32
}

/**
 * The thesis of the page: a heart signal on ECG paper reaches the gateway and
 * continues as commitments. Nothing right of the line resembles the signal.
 */
export function SignalStrip() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = true
    const draw = (ms: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr)) canvas.width = w * dpr
      if (canvas.height !== Math.round(h * dpr)) canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const gate = Math.round(w * 0.56)
      const mid = h * 0.64
      const amp = h * 0.42
      const speed = 92
      const shift = (ms / 1000) * speed

      // Paper: 1 mm and 5 mm rulings, left of the gate only.
      const mm = 8
      ctx.lineWidth = 1
      for (let x = gate, n = 0; x > 0; x -= mm, n++) {
        ctx.strokeStyle = n % 5 ? '#f9e3df' : '#f0c3bb'
        ctx.beginPath()
        ctx.moveTo(x - 0.5, 0)
        ctx.lineTo(x - 0.5, h)
        ctx.stroke()
      }
      for (let y = 0, n = 0; y < h; y += mm, n++) {
        ctx.strokeStyle = n % 5 ? '#f9e3df' : '#f0c3bb'
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(gate, y + 0.5)
        ctx.stroke()
      }

      // Signal, drifting towards the gate.
      const beatWidth = 210
      ctx.strokeStyle = '#10263b'
      ctx.lineWidth = 2
      ctx.lineJoin = 'round'
      ctx.beginPath()
      for (let x = 0; x <= gate; x += 1.5) {
        const phase = ((((x - shift) / beatWidth) % 1) + 1) % 1
        const y = mid - beat(phase) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      // Commitments: one column of cells per slice of signal.
      const cell = 11
      const gap = 4
      const pitch = cell + gap
      const rows = 8
      const top = h / 2 - (rows * pitch - gap) / 2
      const first = Math.floor(-shift / pitch)
      ctx.save()
      ctx.beginPath()
      ctx.rect(gate, 0, w - gate, h)
      ctx.clip()
      const columns = Math.ceil((w - gate) / pitch) + 2
      for (let c = 0; c < columns; c++) {
        const index = first + c
        const x = gate + c * pitch + (((shift % pitch) + pitch) % pitch) - pitch
        if (index % 17 === 0) continue // period boundary
        const near = Math.max(0, 1 - (x - gate) / 120)
        for (let r = 0; r < rows; r++) {
          const v = bit(index, r)
          ctx.globalAlpha = 0.2 + v * 0.8
          ctx.fillStyle = v > 0.5 ? '#1687c9' : '#17324b'
          if (v < 0.34) ctx.globalAlpha = 0.09
          const size = cell * (1 - near * 0.35 * v)
          ctx.fillRect(x, top + r * pitch, size, size)
        }
      }
      ctx.restore()

      ctx.fillStyle = '#1687c9'
      ctx.fillRect(gate - 1, 0, 2, h)
    }
    const loop = (ms: number) => {
      draw(ms)
      if (visible && !still) raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver(([entry]) => {
      const was = visible
      visible = entry.isIntersecting
      if (visible && !was && !still) raf = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    const onResize = () => draw(performance.now())
    window.addEventListener('resize', onResize)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [])
  return (
    <figure className='lp-strip'>
      <canvas
        ref={ref}
        role='img'
        aria-label='A heart signal on ECG paper reaches the gateway line and continues as rows of commitment cells.'
      />
      <figcaption>
        <span>Inside the hospital: the signal</span>
        <span>Outside: commitments and a 192-byte proof</span>
      </figcaption>
    </figure>
  )
}
