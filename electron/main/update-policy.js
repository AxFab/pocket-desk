/**
 * update-policy.js
 *
 * Pure decisions behind the updater (updater.js), kept free of Electron so they
 * can be unit-tested. Same mechanism as RepoCafé.
 */

export const RELEASES_URL = 'https://github.com/AxFab/pocket-desk/releases'

// Automatic checks, once the user has opted in
export const FIRST_CHECK_DELAY_MS = 15 * 1000
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000

/**
 * Whether this copy of the app can replace itself ('install'), or can only
 * point the user at the download ('notify').
 *
 * - Not packaged (npm run dev, npm start): the source tree is the app.
 * - macOS: Squirrel.Mac refuses to install an update into an app without a
 *   Developer ID signature. Change this line once the app is signed.
 * - Linux: only the AppImage replaces itself. A .deb belongs to the package manager.
 * - Windows: the NSIS installer handles it.
 */
export function updateMode({ platform, isPackaged, env = {} }) {
  if (!isPackaged) return 'unsupported'
  if (platform === 'win32') return 'install'
  if (platform === 'linux') return env.APPIMAGE ? 'install' : 'notify'
  return 'notify'
}

/** The page of one release, or the list when the version is unknown. */
export function releasePageUrl(version) {
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+([-+][0-9A-Za-z.-]+)?$/.test(version)) {
    return RELEASES_URL
  }
  return `${RELEASES_URL}/tag/v${version}`
}

/**
 * Sorts electron-updater's errors for the UI, which translates `code`
 * (`updates.errors.*`). `detail` is only shown for 'unknown'.
 */
export function describeUpdateError(err) {
  const message = String(err?.message ?? err ?? '')
  const detail = message.split('\n')[0].slice(0, 200)
  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|net::ERR_/i.test(message)) {
    return { code: 'network', detail }
  }
  if (/sha512|checksum/i.test(message)) return { code: 'checksum', detail }
  if (/\b404\b|latest[-\w]*\.yml/i.test(message)) return { code: 'noMetadata', detail }
  return { code: 'unknown', detail }
}
