import test from 'node:test'
import assert from 'node:assert/strict'
import { Rotation } from '../study/rotation.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)

test('hold ignores scripted turns, release continues from the held angle', () => {
  const r = new Rotation()
  r.angle(1, 30, 0)
  r.grab(100, 0, 400)
  r.move(200, 50)
  near(r.angle(2, 28, 0.1), 1 + Math.PI / 2)
  r.move(0, 100)
  near(r.angle(3, 26, 0.1), 1 - Math.PI / 2)
  r.release(300)
  near(r.angle(3.1, 25, 0.1), 1.1 - Math.PI / 2)
})

test('faster flicks travel farther in either direction with frame-independent friction', () => {
  function flick(x, ms, frames) {
    const r = new Rotation()
    r.grab(0, 0, 400)
    r.move(x, ms)
    r.release(ms)
    for (let i = 0; i < frames; i++) r.angle(0, 20, 1 / frames)
    assert.ok(Math.abs(r.velocity) < 0.2)
    return r.offset
  }
  near(flick(40, 80, 60), -flick(-40, 80, 20))
  assert.ok(flick(40, 80, 60) > flick(40, 400, 60))
  assert.ok(flick(40, 1, 60) < Math.PI)
})

test('final hold unwinds only the shortest offset and clears it for replay', () => {
  const r = new Rotation()
  r.grab(0, 0, 400)
  r.move(1100, 50)
  near(r.angle(0, 2, 0), -Math.PI / 2)
  near(r.angle(0, 1, 0), -Math.PI / 4)
  near(r.angle(0, 0, 0), 0)
  near(r.angle(0, 30, 0), 0)
})

test('reduced motion allows a direct turn without coasting or animated return', () => {
  const r = new Rotation()
  r.grab(0, 0, 400)
  r.move(100, 50)
  r.release(50)
  near(r.angle(0, 5, 0.2, true), Math.PI / 2)
  near(r.angle(0, 2, 0.2, true), 0)
})
