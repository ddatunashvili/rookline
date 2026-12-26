const { createPublicKey, verify } = require('node:crypto')
const publicKey = createPublicKey({ key: require('./release-public.json'), format: 'jwk' })

// Authenticate the version and the exact checksum electron-updater enforces on disk.
function authentic(info, key = publicKey) {
  const { version, files, rooklineSignature } = info
  if (
    typeof version !== 'string' ||
    !/^\d+\.\d+\.\d+$/.test(version) ||
    !Array.isArray(files) ||
    files.length !== 1 ||
    info.packages ||
    typeof rooklineSignature !== 'string'
  )
    return false
  const file = files[0]
  if (
    file?.url !== `Rookline-Setup-${version}.exe` ||
    file.isAdminRightsRequired ||
    file.sha2 ||
    typeof file.sha512 !== 'string' ||
    !/^[A-Za-z0-9+/]{86}==$/.test(file.sha512)
  )
    return false
  return verify(
    'sha256',
    Buffer.from(`Rookline/${version}/${file.sha512}`),
    { key, dsaEncoding: 'ieee-p1363' },
    Buffer.from(rooklineSignature, 'base64'),
  )
}

function updates(updater, version, notify, trusted = authentic) {
  let state = { version, phase: updater ? 'idle' : 'development' }
  const set = (phase, detail = {}) => {
    state = { version, phase, ...detail }
    notify(state)
  }
  if (updater) {
    updater.autoDownload = false
    updater.autoInstallOnAppQuit = true
    updater.allowDowngrade = false
    updater.allowPrerelease = false
    updater.disableWebInstaller = true
    updater.on('error', () => set('error'))
    updater.on('download-progress', ({ percent }) => {
      if (state.phase === 'downloading')
        set('downloading', { next: state.next, percent: Math.floor(percent) })
    })
  }
  let busy = false
  async function check() {
    if (!updater || busy || state.phase === 'ready') return
    busy = true
    set('checking')
    try {
      const result = await updater.checkForUpdates()
      if (!result) return set('error')
      const info = result.updateInfo
      if (!trusted(info)) return set('untrusted')
      if (!result.isUpdateAvailable) return set('current')
      set('downloading', { next: info.version, percent: 0 })
      await updater.downloadUpdate()
      set('ready', { next: info.version })
    } catch {
      set('error')
    } finally {
      busy = false
    }
  }
  function action(command) {
    if (command === 'check') void check()
    if (command === 'restart' && state.phase === 'ready') updater.quitAndInstall(true, true)
    return state
  }
  return { action, check }
}
module.exports = { updates, authentic }
