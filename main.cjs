const { app, BrowserWindow, ipcMain, session } = require('electron')
const path = require('node:path'),
  os = require('node:os')
const engine = require('./engine.cjs')
const coach = require('./claude.cjs')
const smoke = !app.isPackaged && process.argv.includes('--smoke')
const verifyRelease = app.isPackaged && process.argv.includes('--verify-release')

os.setPriority(process.pid, os.constants.priority.PRIORITY_BELOW_NORMAL)
app
  .whenReady()
  .then(async () => {
    const partition =
      smoke || verifyRelease ? session.fromPartition('rookline-test') : session.defaultSession
    partition.setPermissionRequestHandler((wc, permission, done) => done(false))
    const win = new BrowserWindow({
      width: 1440,
      height: 940,
      minWidth: 990,
      minHeight: 695,
      show: false,
      backgroundColor: '#1b1e20',
      autoHideMenuBar: true,
      icon: path.join(__dirname, 'assets/icon.png'),
      webPreferences: {
        session: partition,
        offscreen: smoke || verifyRelease,
        preload: path.join(__dirname, 'preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: !smoke,
      },
    })
    win.setMenu(null)
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    const updater = app.isPackaged ? require('electron-updater').autoUpdater : null
    const manager = require('./updates.cjs').updates(updater, app.getVersion(), (state) => {
      if (!win.isDestroyed()) win.webContents.send('update-state', state)
    })
    ipcMain.handle('updates', (event, command) => {
      if (event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame)
        throw Error('Invalid window')
      return manager.action(command)
    })
    ipcMain.handle('search', (event, fen, skill) => {
      if (event.sender !== win.webContents || typeof fen !== 'string' || fen.length > 150)
        throw Error('Invalid position')
      return engine.search(fen, skill)
    })
    ipcMain.handle('coach', (event, request) => {
      if (
        smoke ||
        event.sender !== win.webContents ||
        event.senderFrame !== win.webContents.mainFrame
      )
        return { error: 'Claude is unavailable in this window.' }
      return coach.explain(request)
    })
    if (smoke)
      win.webContents.on('console-message', (d) => {
        if (d.level === 'error') console.error(d.message)
      })
    await win.loadFile('index.html')
    if (verifyRelease) {
      if (
        !(await win.webContents.executeJavaScript(
          'new Promise(resolve => setTimeout(() => resolve(!!document.querySelector(".board")), 750))',
        ))
      )
        throw Error('Board missing')
      const result = await engine.search(new (require('chess.js').Chess)().fen(), 1)
      if (!result.best) throw Error('Engine unavailable')
      const release = await updater.checkForUpdates()
      if (
        !require('./updates.cjs').authentic(release.updateInfo) ||
        release.updateInfo.version !== app.getVersion()
      )
        throw Error('Release verification failed')
      console.log('Board, Stockfish and signed GitHub release verified')
      app.exit(0)
    } else if (smoke) {
      try {
        await require('./tools/smoke.cjs')(win)
        console.log('Desktop flows passed')
        app.exit(0)
      } catch (err) {
        console.error(err)
        app.exit(1)
      }
    } else {
      win.showInactive()
      if (updater) {
        setTimeout(manager.check, 5000).unref()
        setInterval(manager.check, 6 * 60 * 60 * 1000).unref()
      }
      console.log('Rookline ready')
    }
  })
  .catch((err) => {
    console.error(err)
    app.exit(1)
  })
app.on('window-all-closed', () => app.quit())
app.on('will-quit', engine.stop)
app.on('will-quit', coach.stop)
app.on('quit', engine.stop)
