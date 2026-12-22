/** 紙吹雪の色（どちらのテーマの背景でも見える、はっきりした色） */
const COLORS = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#38bdf8', '#6366f1', '#ec4899']

/** 紙吹雪を出し続ける時間（秒）。出し終えたら、残りが落ちきったところで止まる */
const EMIT_SECONDS = 5
const CANNON_TIMES = [0, 0.7, 1.6, 2.8]
const FIREWORK_INTERVAL = 0.45

type Piece = {
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  color: string
  angle: number
  spin: number
  /** 紙が裏返るように見せるための位相 */
  flip: number
  flipSpeed: number
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

/** canvas に紙吹雪を降らせる。戻り値を呼ぶと止まる */
export function startConfetti(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  let width = 0
  let height = 0
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)

  let pieces: Piece[] = []
  /** 画面が狭いときは枚数を減らす */
  const density = Math.min(1, Math.max(0.5, width / 1000))

  function add(x: number, y: number, direction: number, speed: number) {
    // マスと同じ正方形と、細長い紙テープを混ぜる
    const size = between(7, 13)
    const strip = Math.random() < 0.35
    pieces.push({
      x,
      y,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed,
      w: strip ? size * 0.4 : size,
      h: strip ? size * 1.8 : size,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      angle: between(0, Math.PI * 2),
      spin: between(-5, 5),
      flip: between(0, Math.PI * 2),
      flipSpeed: between(4, 11),
    })
  }

  /** 左右の下から中央の上へ向けて打ち出すクラッカー */
  function cannons() {
    for (let i = 0; i < 70 * density; i++) {
      const lift = between(Math.PI * 0.3, Math.PI * 0.47)
      add(0, height, -lift, height * between(0.9, 2.3))
      add(width, height, -Math.PI + lift, height * between(0.9, 2.3))
    }
  }

  /** 画面の上のほうで丸く開く花火 */
  function firework() {
    const x = width * between(0.08, 0.92)
    const y = height * between(0.08, 0.4)
    for (let i = 0; i < 36 * density; i++) add(x, y, between(0, Math.PI * 2), height * between(0.15, 0.6))
  }

  let elapsed = 0
  let cannonIndex = 0
  let nextFirework = 0.4
  let last = performance.now()
  let frame = 0

  function tick(now: number) {
    // 別のタブから戻ったときなどに一気に進まないようにする
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    elapsed += dt
    while (cannonIndex < CANNON_TIMES.length && elapsed >= CANNON_TIMES[cannonIndex]) {
      cannons()
      cannonIndex++
    }
    if (elapsed < EMIT_SECONDS && elapsed >= nextFirework) {
      firework()
      nextFirework += FIREWORK_INTERVAL
    }

    ctx!.clearRect(0, 0, width, height)
    const drag = Math.exp(-1.7 * dt)
    for (const p of pieces) {
      p.vx *= drag
      p.vy = p.vy * drag + height * 0.6 * dt
      p.flip += p.flipSpeed * dt
      p.angle += p.spin * dt
      p.x += (p.vx + Math.sin(p.flip * 0.5) * 24) * dt
      p.y += p.vy * dt
      ctx!.save()
      ctx!.translate(p.x, p.y)
      ctx!.rotate(p.angle)
      ctx!.scale(1, Math.cos(p.flip))
      ctx!.fillStyle = p.color
      ctx!.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx!.restore()
    }
    pieces = pieces.filter((p) => p.y < height + 30)
    if (elapsed < EMIT_SECONDS || pieces.length > 0) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
  }
}
