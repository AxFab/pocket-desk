/**
 * updater.js
 *
 * Checks GitHub Releases for a newer pocket-desk and, where the platform allows
 * it, downloads and installs it. See docs/updates.md.
 *
 * Nothing runs unless the app is packaged, and nothing reaches the network
 * unless the user clicked « Check now » or opted in to automatic checks.
 * Downloading and restarting are always separate clicks.
 */

import { app, BrowserWindow, ipcMain, shell } from 'electron'
import {
  updateMode, releasePageUrl, describeUpdateError,
  FIRST_CHECK_DELAY_MS, CHECK_INTERVAL_MS
} from './update-policy.js'

const mode = updateMode({ platform: process.platform, isPackaged: app.isPackaged, env: process.env })

// phase: unsupported | idle | checking | up-to-date | available | downloading | ready | error
let state = {
  phase: mode === 'unsupported' ? 'unsupported' : 'idle',
  mode,
  currentVersion: app.getVersion(),
  version: null, // the version on offer
  percent: 0,
  error: null // { code, detail }
}

let updater = null // electron-updater instance, created on first use
let timer = null
let manualCheck = false

function setState(patch) {
  state = { ...state, ...patch }
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('update:status', state)
  }
}

async function getUpdater() {
  if (updater) return updater
  // Imported lazily: a dev build never loads it
  const mod = await import('electron-updater')
  const { autoUpdater, AppImageUpdater } = mod.default ?? mod

  // On Linux, autoUpdater picks its class from resources/package-type, which the
  // .deb target writes in the folder that the AppImage is built from too. It only
  // stays out of the AppImage because that one is built first: don't rely on it.
  updater = process.platform === 'linux' && mode === 'install' ? new AppImageUpdater() : autoUpdater

  updater.autoDownload = false         // the user clicks Download
  updater.autoInstallOnAppQuit = false // and Restart
  updater.allowPrerelease = false
  updater.logger = null // errors are logged by onError

  updater.on('update-available', info => setState({ phase: 'available', version: info.version, error: null }))
  updater.on('update-not-available', () => setState({ phase: 'up-to-date', version: null, error: null }))
  updater.on('download-progress', p => setState({ phase: 'downloading', percent: Math.round(p.percent ?? 0) }))
  updater.on('update-downloaded', info => setState({ phase: 'ready', version: info.version, percent: 100, error: null }))
  updater.on('error', onError)
  return updater
}

function onError(err) {
  console.warn(`[updater] ${state.phase}: ${err?.message ?? err}`)
  const error = describeUpdateError(err)
  // electron-updater both emits the error and rejects: the second one finds
  // another phase, and is ignored
  if (state.phase === 'checking') {
    // A background check that fails (offline, GitHub down) is only logged
    setState(manualCheck ? { phase: 'error', error } : { phase: 'idle' })
  } else if (state.phase === 'downloading' || state.phase === 'ready') {
    setState({ phase: 'available', error, percent: 0 }) // download or install failed: retry
  }
}

async function check({ manual }) {
  if (['unsupported', 'checking', 'downloading', 'ready'].includes(state.phase)) return state
  // A background check must not hide an update that is already on offer
  if (!manual && state.phase === 'available') return state
  manualCheck = manual
  setState({ phase: 'checking', error: null })
  try {
    await (await getUpdater()).checkForUpdates()
  } catch (ex) {
    onError(ex)
  }
  return state
}

async function download() {
  if (mode !== 'install' || state.phase !== 'available') return state
  setState({ phase: 'downloading', percent: 0, error: null })
  try {
    await (await getUpdater()).downloadUpdate()
  } catch (ex) {
    onError(ex)
  }
  return state
}

/** Quits (before-quit closes the open databases), installs, and relaunches. */
function install() {
  if (state.phase !== 'ready') return
  // isSilent: no installer UI on Windows; isForceRunAfter: start the new version
  setImmediate(() => updater.quitAndInstall(true, true))
}

/**
 * Turns automatic checks on or off. The preference lives in the renderer's
 * localStorage, with the others: it sends it at startup and on every change.
 */
function setAutoCheck(enabled) {
  if (mode === 'unsupported') return
  if (enabled !== true) return stopUpdateChecks()
  if (timer) return // already armed (a window reopened on macOS)
  timer = setTimeout(() => {
    check({ manual: false })
    timer = setInterval(() => check({ manual: false }), CHECK_INTERVAL_MS)
  }, FIRST_CHECK_DELAY_MS)
}

export function stopUpdateChecks() {
  clearTimeout(timer) // also clears an interval
  timer = null
}

/** The renderer can't choose a URL or a feed: both are fixed here and in app-update.yml. */
export function registerUpdateHandlers() {
  ipcMain.handle('update:getStatus', () => state)
  ipcMain.handle('update:check', () => check({ manual: true }))
  ipcMain.handle('update:download', () => download())
  ipcMain.handle('update:install', () => install())
  ipcMain.handle('update:openReleasePage', () => shell.openExternal(releasePageUrl(state.version)))
  ipcMain.handle('update:setAutoCheck', (_, a) => setAutoCheck(a.enabled))
}
