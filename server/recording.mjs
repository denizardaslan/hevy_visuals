import { regions } from '../study/regions.js'

export function recordingRows(rows, setup) {
  // Keep the actual calendar, including gaps, and leave account readings out of this preview.
  const workouts = rows.filter((row) => row.lift)
  const finish = workouts.at(-1)?.date
  const { date, baseline, fictional } = setup ?? {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || !(finish > date))
    return null
  const sites = Object.keys(baseline ?? {})
  if (!sites.length || sites.some((site) =>
    !Object.hasOwn(regions, site) ||
    !Number.isFinite(baseline[site]) || baseline[site] <= 0 ||
    !Number.isFinite(fictional?.[site]) || fictional[site] <= 0
  )) return null
  const cutoff = new Date(Date.parse(finish) - 83 * 86_400_000).toISOString().slice(0, 10)
  return [
    ...workouts.filter((row) => row.date >= cutoff),
    { date, readings: { ...baseline } },
    { date: finish, readings: Object.fromEntries(sites.map((site) => [site, fictional[site]])) },
  ].sort((a, b) => a.date.localeCompare(b.date))
}
