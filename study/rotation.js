// Keep the viewer's angle separate from the replay clock and recorded data.
export class Rotation {
  offset = 0
  velocity = 0
  base = 0
  drag = null

  grab(x, stamp, width) {
    this.velocity = 0
    this.drag = { x, stamp, width, angle: this.base + this.offset, speed: 0 }
  }

  move(x, stamp) {
    const d = this.drag
    if (!d || x === d.x) return
    const change = (x - d.x) * 2 * Math.PI / d.width
    d.angle += change
    d.speed = change * 1000 / Math.max(8, stamp - d.stamp)
    d.x = x
    d.stamp = stamp
    this.offset = d.angle - this.base
  }

  release(stamp, coast = true) {
    if (coast && this.drag && stamp - this.drag.stamp < 100)
      this.velocity = Math.max(-9, Math.min(9, this.drag.speed))
    this.drag = null
  }

  angle(base, remaining, delta, reduced) {
    this.base = base
    if (remaining <= 0 || (reduced && remaining <= 2)) this.offset = 0
    if (remaining <= 2) {
      this.drag = null
      this.velocity = 0
      // Keep the same branch of the circle throughout the return to front.
      const shortest = Math.atan2(Math.sin(this.offset), Math.cos(this.offset))
      const t = Math.max(0, remaining / 2)
      return base + shortest * t * t * (3 - 2 * t)
    }
    if (this.drag) this.offset = this.drag.angle - base
    if (reduced) this.velocity = 0
    if (this.velocity) {
      // Integrate exponential friction independently of frame rate.
      const decay = Math.exp(-4 * delta)
      this.offset += this.velocity * (1 - decay) / 4
      this.velocity *= decay
    }
    return base + this.offset
  }
}
