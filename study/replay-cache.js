// Keep the last personal replay in this tab so reloads don't spend Hevy's
// request allowance, which every Sculpt visitor shares. The tag belongs to
// one Hevy connection. Reconnecting or disconnecting makes the copy unusable.
const key = 'sculpt:replay'
const life = 15 * 60 * 1000

export function clearReplay(storage) {
  try {
    (storage ?? sessionStorage).removeItem(key)
  } catch {
    // Storage can be blocked. Nothing was saved in that case.
  }
}

export function saveReplay({ tag, zone, rows }, storage, now = Date.now()) {
  clearReplay(storage)
  if (!tag) return
  try {
    (storage ?? sessionStorage).setItem(key, JSON.stringify({ tag, zone, rows, saved: now }))
  } catch {
    // Blocked or full storage: the next reload reads from Hevy again.
  }
}

export function loadReplay({ tag, zone }, storage, now = Date.now()) {
  try {
    const saved = JSON.parse((storage ?? sessionStorage).getItem(key))
    const age = now - saved?.saved
    if (tag && saved?.tag === tag && saved.zone === zone && age >= 0 && age < life && saved.rows?.length)
      return saved.rows
  } catch {
    // Unreadable copies are discarded below.
  }
  clearReplay(storage)
  return null
}
