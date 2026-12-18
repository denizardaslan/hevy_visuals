import { trainingTotals, visibleStats } from './statistics.js'
import { ease } from './regions.js'

// Original marks are separate from the animated Rive rim so the values and
// symbols can change without encoding text in a texture.
const marks = {
  trophy:
    'M13 8H35V17Q35 29 24 31Q13 29 13 17ZM13 12H6Q6 23 15 23M35 12H42Q42 23 33 23M24 31V38M16 39H32',
  watch:
    'M21 5H27M24 5V10M36 15L39 12M24 16V25L30 29M39 25A15 15 0 1 1 9 25A15 15 0 1 1 39 25Z',
  clock: 'M41 24A17 17 0 1 1 7 24A17 17 0 0 1 41 24ZM24 13V24L32 29',
  bar: 'M6 20V28M11 15V33M16 11V37M16 24H32M32 11V37M37 15V33M42 20V28',
  bolt: 'M29 4L9 27H22L19 44L39 20H26Z',
  flame:
    'M24 42C10 42 6 29 14 19L15 25Q24 16 21 5Q34 10 33 24L37 18C45 32 36 42 24 42ZM24 41Q17 38 24 28Q32 37 24 41Z',
  calendar: 'M9 12H39V39H9ZM9 20H39M16 7V15M32 7V15M17 29L22 34L31 25',
}
const tones = {
  trophy: 0,
  watch: 172,
  clock: 158,
  bar: 230,
  bolt: 286,
  flame: -23,
  calendar: 95,
}

function createMedal(parent, flight) {
  const el = document.createElement('div')
  el.className =
    'medal ' +
    (flight.id % 2 ? 'left' : 'right') +
    (flight.record ? ' record' : '')
  el.dataset.icon = flight.icon
  el.style.setProperty('--hue', tones[flight.icon] + 'deg')
  el.style.setProperty(
    '--lane',
    flight.record ? 0 : [1, 0.15, 0.5, 0.9][flight.id % 4],
  )
  el.innerHTML =
    '<div class="coin"><div class="rim"></div><svg viewBox="0 0 48 48" aria-hidden="true"><path d="' +
    marks[flight.icon] +
    '"/></svg><div class="spark"></div><div class="spark"></div></div><b></b><span></span>'
  el.querySelector('b').textContent = flight.value
  el.querySelector('span').textContent = flight.label
  el.hidden = true
  parent.append(el)
  return { el, rim: el.querySelector('.rim') }
}

export function createBackdrop(parent, sky, summary, { flights, turnEnd }) {
  const medals = flights.map((f) => createMedal(parent, f))
  const dust = Array.from({ length: 44 }, (_, i) => {
    const dot = document.createElement('span')
    dot.style.left = ((i * 37.5 + i * i * 0.137) % 100) + '%'
    dot.style.width = (i % 7 === 0 ? 2.5 : 1.3) + 'px'
    sky.append(dot)
    return dot
  })
  return (time, state, done) => {
    const { reduced } = state
    const cards = visibleStats(flights, time, reduced)
    const description = cards.map((f) => f.label + ' ' + f.value).join(', ')
    if (summary.textContent !== description) summary.textContent = description
    for (const [id, { el }] of medals.entries())
      el.hidden = !cards.some((card) => card.id === id)
    for (const f of cards) {
      const { el, rim } = medals[f.id]
      el.style.setProperty('--gleam', f.gleam)
      el.style.top = f.y * 100 + '%'
      el.style.opacity = f.alpha
      el.style.setProperty('--drift', f.drift)
      el.style.setProperty('--size', f.scale)
      rim.style.backgroundPosition = rimPosition(f.cell)
    }
    sky.hidden = reduced || done || time >= turnEnd
    if (sky.hidden) return
    sky.style.opacity = ease((turnEnd - time) / 1.5)
    for (let i = 0; i < dust.length; i++) {
      const dot = dust[i]
      const t = (i * 0.618 + time / (7 + (i % 11))) % 1
      dot.style.top = (1 - t) * 100 + '%'
      dot.style.opacity =
        0.43 *
        ease(t / 0.25) *
        ease((1 - t) / 0.48) *
        (0.65 + 0.35 * Math.cos(i + time * 2))
      dot.style.transform = 'translateX(' + Math.sin(i + t * 5) * 11 + 'px)'
    }
  }
}

function rimPosition(cell) {
  return ((cell % 8) * 100) / 7 + '% ' + (Math.floor(cell / 8) * 100) / 7 + '%'
}

// Rise into fixed positions. Loop the Rive rim and float only the coin,
// keeping the text steady and announcing the totals once.
export function createTotals(parent, timeline) {
  const totals = trainingTotals(timeline)
  const medals = totals.map((stat, id) => {
    const medal = createMedal(parent, { ...stat, id })
    medal.el.className = 'total'
    if (stat.icon === 'calendar') medal.el.style.setProperty('--hue', '0deg')
    medal.el.hidden = false
    const value = medal.el.querySelector('b')
    medal.el.setAttribute('aria-hidden', 'true')
    return { ...medal, value }
  })
  const frames = Array.from({ length: 65 }, (_, i) => ({
    backgroundPosition: rimPosition(i % 64),
    easing: 'steps(1, end)',
  }))
  const description = document.createElement('span')
  description.className = 'sr-only'
  description.textContent = totals.map(s => s.label + ' ' + s.value).join(', ')
  parent.append(description)
  let finished = false, request, moving = false
  const animations = []
  function render(elapsed) {
    medals.forEach(({ value }, i) => {
      const progress = Math.min(1, Math.max(0, (elapsed - 380 - i * 120) / 1800))
      const text = totals[i].at(1 - (1 - progress) ** 3)
      if (value.textContent !== text) value.textContent = text
    })
    parent.dataset.complete = String(elapsed >= 2180 + (medals.length - 1) * 120)
  }
  return (done, before, reduced) => {
    if (!done && !finished) return
    parent.hidden = !done || before
    if (!done || before || reduced) {
      cancelAnimationFrame(request)
      if (done) render(Infinity)
      for (const animation of animations.splice(0)) animation.cancel()
      moving = false
    } else if (!moving) {
      moving = true
      medals.forEach(({ el, rim }, i) => {
        const delay = i * 120
        if (!finished) {
          animations.push(el.animate([
            { transform: 'translateY(100cqh) scale(.78)', opacity: 0, easing: 'cubic-bezier(.18,.66,.26,1)' },
            { transform: 'translateY(-5px) scale(1.02)', opacity: 1, offset: .8, easing: 'ease-in-out' },
            { transform: 'none', opacity: 1 },
          ], { duration: 1120, delay, fill: 'backwards' }))
        }
        animations.push(
          rim.animate(frames, { duration: 3200 + i * 240, iterations: Infinity, delay: -i * 650 }),
          el.querySelector('.coin').animate([
            { transform: 'translateY(-2px) rotate(-2deg)' },
            { transform: 'translateY(2px) rotate(2deg)' },
          ], { duration: 2100 + i * 130, easing: 'ease-in-out', direction: 'alternate',
            iterations: Infinity, delay: -i * 500 }),
        )
      })
      if (!finished) {
        const start = performance.now()
        render(0)
        function step(now) {
          render(now - start)
          if (parent.dataset.complete !== 'true') request = requestAnimationFrame(step)
        }
        request = requestAnimationFrame(step)
      }
    }
    finished = done
  }
}
