import { useEffect, useRef } from 'react'

// Drift across the photo at different depths. No timer runs behind the map or in a hidden tab.
export function Snowfall({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    if (paused) return
    const context = canvas.getContext('2d')
    if (!context) return
    const ctx = context
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0, height = 0, frame = 0, last = 0
    let visible = false
    let flakes: { x: number, y: number, z: number, phase: number }[] = []

    function resize() {
      const scale = Math.min(devicePixelRatio, 1.5)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      flakes = Array.from({ length: Math.min(360, Math.round(width * height / 4050)) }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        z: Math.random() ** 2, phase: Math.random() * Math.PI * 2,
      }))
    }
    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      if (now - last < 1000 / 32) return
      const dt = Math.min((now - last) / 1000, .07)
      last = now
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#f2f8ff'
      for (const f of flakes) {
        f.y += (19 + 61 * f.z) * dt
        f.x += (6 + 15 * f.z + Math.sin(now / 1460 + f.phase) * 11) * dt
        if (f.y > height + 3) { f.y = -3; f.x = Math.random() * width }
        if (f.x > width + 3) f.x = -3
        ctx.globalAlpha = .23 + f.z * .29 + Math.sin(now / 940 + f.phase) * .07
        ctx.beginPath()
        ctx.arc(f.x, f.y, .54 + f.z * 1.34, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (reduced.matches) ctx.clearRect(0, 0, width, height)
      else if (visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    const size = new ResizeObserver(resize)
    viewport.observe(canvas)
    size.observe(canvas)
    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      viewport.disconnect()
      reduced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [paused])
  return <canvas className="snowfall" ref={ref} aria-hidden="true" />
}
