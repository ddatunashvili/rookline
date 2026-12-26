const test = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { generateKeyPairSync, sign, createHash } = require('node:crypto')
const { updates, authentic } = require('./updates.cjs')
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const version = '1.0.1'
const sha512 = createHash('sha512').update('installer').digest('base64')
const info = {
  version,
  files: [{ url: 'Rookline-Setup-1.0.1.exe', sha512 }],
  rooklineSignature: sign('sha256', Buffer.from(`Rookline/${version}/${sha512}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  }).toString('base64'),
}

function fixture() {
  let checks = 0,
    downloads = 0,
    restarts = 0
  const events = []
  const updater = Object.assign(new EventEmitter(), {
    async checkForUpdates() {
      checks++
      return { isUpdateAvailable: true, updateInfo: info }
    },
    async downloadUpdate() {
      downloads++
      updater.emit('download-progress', { percent: 75.1 })
    },
    quitAndInstall(silent, relaunch) {
      assert(silent && relaunch)
      restarts++
    },
  })
  const manager = updates(
    updater,
    '1.0.0',
    (s) => events.push(s),
    (data) => authentic(data, publicKey),
  )
  return { updater, events, ...manager, totals: () => [checks, downloads, restarts] }
}

test('only the signed stable release and exact installer hash pass', () => {
  assert(authentic(info, publicKey))
  assert(!authentic(info))
  const file = info.files[0]
  for (const changed of [
    { version: '1.0.2', files: [{ ...file, url: 'Rookline-Setup-1.0.2.exe' }] },
    { files: [{ ...file, sha512: sha512.split('').reverse().join('') }] },
    { files: [{ ...file, url: 'other.exe' }] },
    { files: [{ ...file, isAdminRightsRequired: true }] },
    { files: [file, file] },
    { packages: {} },
    { rooklineSignature: '' },
  ])
    assert(!authentic({ ...info, ...changed }, publicKey))
})

test('download once, install on close or explicit restart only', async () => {
  const f = fixture()
  assert.equal(f.updater.autoDownload, false)
  assert.equal(f.updater.autoInstallOnAppQuit, true)
  assert.equal(f.updater.allowPrerelease, false)
  assert.equal(f.updater.allowDowngrade, false)
  f.action('restart')
  await Promise.all([f.check(), f.check()])
  await f.check()
  assert.deepEqual(f.totals(), [1, 1, 0])
  assert.equal(f.events.at(-2).percent, 75)
  assert.equal(f.action().phase, 'ready')
  f.action('restart')
  assert.deepEqual(f.totals(), [1, 1, 1])
})

test('offline retry, invalid signature and current version never install', async () => {
  const f = fixture()
  f.updater.checkForUpdates = async () => {
    throw Error('offline')
  }
  await f.check()
  assert.equal(f.action().phase, 'error')
  f.updater.checkForUpdates = async () => ({
    isUpdateAvailable: true,
    updateInfo: { ...info, rooklineSignature: '' },
  })
  await f.check()
  assert.equal(f.action('restart').phase, 'untrusted')
  f.updater.checkForUpdates = async () => ({ isUpdateAvailable: false, updateInfo: info })
  await f.check()
  assert.equal(f.action('restart').phase, 'current')
  assert.deepEqual(f.totals(), [0, 0, 0])
})

test('failed download stays retryable', async () => {
  const f = fixture()
  f.updater.downloadUpdate = async () => {
    throw Error('checksum')
  }
  await f.check()
  assert.equal(f.action('restart').phase, 'error')
  assert.deepEqual(f.totals(), [1, 0, 0])
})
