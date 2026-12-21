import { timeline } from './story.js'

export function recordingTimeline(rows) {
  return timeline(rows, {
    startDate: rows.find((row) => row.lift)?.date,
    maxCalendar: 8, // The player adds a two-second hold before comparisons.
  })
}

export function saveRecording({ rows, matched }) {
  const file = new Blob([JSON.stringify({ format: 'sculpt-recording-v1', rows, matched })], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Sculpt-recording.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function parseRecording(text) {
  const source = JSON.parse(text)
  if (source.format !== 'sculpt-recording-v1' || !Array.isArray(source.rows) ||
    !source.rows.length || !source.rows.every((row) => Number.isFinite(Date.parse(row?.date))))
    throw Error('Invalid recording file')
  const replay = recordingTimeline(source.rows)
  if (!replay.workouts.length || !replay.comparisons.length) throw Error('Incomplete recording')
  return { ...source, replay }
}

export function loadRecording(title) {
  const heading = title.querySelector('h1')
  heading.textContent = 'Open recording file'
  const picker = document.createElement('input')
  picker.type = 'file'
  picker.hidden = true
  // Browsers can infer different file types for the same download. Validate the contents instead.
  picker.setAttribute('aria-label', 'Sculpt recording file')
  const choose = document.createElement('button')
  choose.id = 'choose-recording'
  choose.type = 'button'
  choose.textContent = 'Choose recording file'
  choose.onclick = () => picker.click()
  const help = document.createElement('p')
  help.id = 'recording-help'
  help.textContent = 'Select Sculpt-recording.json from the unzipped folder.'
  const error = document.createElement('p')
  error.setAttribute('role', 'status')
  title.classList.add('message')
  title.append(choose, help, picker, error)
  return new Promise((resolve) => {
    picker.onchange = async () => {
      const file = picker.files[0]
      if (!file) return
      try {
        const source = parseRecording(await file.text())
        choose.remove()
        help.remove()
        picker.remove()
        error.remove()
        resolve(source)
      } catch {
        picker.value = ''
        error.textContent = 'Choose a recording JSON file saved from Sculpt.'
      }
    }
  })
}
