const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('rook', {
  updates: (command) => ipcRenderer.invoke('updates', command),
  onUpdate: (receive) => {
    const listener = (_, state) => receive(state)
    ipcRenderer.on('update-state', listener)
    return () => ipcRenderer.removeListener('update-state', listener)
  },
  search: (fen, level) => ipcRenderer.invoke('search', fen, level),
  coach: (request) => ipcRenderer.invoke('coach', request),
})
