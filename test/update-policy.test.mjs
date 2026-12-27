// The decisions behind the updater, without Electron.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { updateMode, releasePageUrl, describeUpdateError, RELEASES_URL } from '../electron/main/update-policy.js'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

test('updateMode: an unpackaged app never updates', () => {
  for (const platform of ['darwin', 'win32', 'linux']) {
    assert.equal(updateMode({ platform, isPackaged: false, env: { APPIMAGE: '/x' } }), 'unsupported')
  }
})

test('updateMode: Windows and the AppImage install in place, macOS and the .deb only notify', () => {
  assert.equal(updateMode({ platform: 'win32', isPackaged: true }), 'install')
  assert.equal(updateMode({ platform: 'linux', isPackaged: true, env: { APPIMAGE: '/x.AppImage' } }), 'install')
  assert.equal(updateMode({ platform: 'linux', isPackaged: true, env: {} }), 'notify')
  assert.equal(updateMode({ platform: 'darwin', isPackaged: true }), 'notify')
})

test('releasePageUrl: a version links to its tag, anything else to the list', () => {
  assert.equal(releasePageUrl('0.2.0'), `${RELEASES_URL}/tag/v0.2.0`)
  assert.equal(releasePageUrl('1.0.0-beta.2'), `${RELEASES_URL}/tag/v1.0.0-beta.2`)
  for (const v of [null, undefined, '', '../../evil', '1.2', 'v1.2.3', '1.2.3/../x']) {
    assert.equal(releasePageUrl(v), RELEASES_URL)
  }
})

test('describeUpdateError: known failures get a code, the others keep their first line, capped', () => {
  assert.equal(describeUpdateError(new Error('getaddrinfo ENOTFOUND github.com')).code, 'network')
  assert.equal(describeUpdateError(new Error('net::ERR_INTERNET_DISCONNECTED')).code, 'network')
  assert.equal(describeUpdateError(new Error('Cannot find latest-linux.yml in the latest release')).code, 'noMetadata')
  assert.equal(describeUpdateError(new Error('sha512 checksum mismatch, expected a, got b')).code, 'checksum')
  assert.deepEqual(describeUpdateError(new Error(`${'x'.repeat(300)}\nstack`)), { code: 'unknown', detail: 'x'.repeat(200) })
  assert.deepEqual(describeUpdateError(undefined), { code: 'unknown', detail: '' })
})

test('every error code is translated', () => {
  for (const locale of ['fr', 'en']) {
    const { updates } = JSON.parse(readFileSync(new URL(`../src/locales/${locale}.json`, import.meta.url), 'utf8'))
    assert.deepEqual(Object.keys(updates.errors).sort(), ['checksum', 'network', 'noMetadata', 'unknown'])
  }
})

test('package.json: what the updater relies on', () => {
  // The .yml names the files as built: GitHub would rename one with a space, and its download would fail
  assert.doesNotMatch(pkg.build.artifactName, /\s|productName/)
  // latest-mac.yml comes from the zip target (dmg.writeUpdateInfo is false)
  assert.ok(pkg.build.mac.target.some(t => t.target === 'zip'))
  assert.equal(`https://github.com/${pkg.build.publish.owner}/${pkg.build.publish.repo}/releases`, RELEASES_URL)
  assert.ok(pkg.dependencies['electron-updater'], 'must be a dependency, not a devDependency')
})
