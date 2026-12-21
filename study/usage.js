const preference = '__Host-sculpt_usage=off'
const cookieOptions = '; Path=/; Secure; SameSite=Lax'

function optedOut() {
  return document.cookie.split(';').some(cookie => cookie.trim() === preference)
}

export function setupUsage() {
  const settings = document.querySelector('#usage-settings')
  const dialog = document.querySelector('#usage')
  const status = document.querySelector('#usage-status')
  const choice = document.querySelector('#usage-choice')
  function update() {
    const privacySignal = navigator.globalPrivacyControl === true
    const off = optedOut()
    status.textContent = privacySignal ? 'Your browser’s Global Privacy Control is on.'
      : off ? 'Usage statistics are off.' : 'Usage statistics are on.'
    choice.hidden = privacySignal
    choice.textContent = off ? 'Turn on' : 'Turn off'
  }

  settings.hidden = false
  settings.onclick = () => {
    update()
    dialog.showModal()
  }
  choice.onclick = () => {
    const off = optedOut()
    document.cookie = (off ? '__Host-sculpt_usage=' : preference) + cookieOptions
      + (off ? '; Max-Age=0' : '; Max-Age=34560000')
    update()
  }
}
