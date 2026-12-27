import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAppStore } from '@/store/app.js'

/** Update status, mirrored from electron/main/updater.js. */
export const useUpdatesStore = defineStore('updates', () => {
  const app = useAppStore()

  /** { phase, mode, currentVersion, version, percent, error } | null until connected */
  const status = ref(null)
  const dismissedVersion = ref(null) // « Later » hides the card for that version, until next launch
  const askDismissed = ref(false)    // « Later » on the opt-in question, for this launch only

  const phase = computed(() => status.value?.phase || 'unsupported')
  const supported = computed(() => phase.value !== 'unsupported')
  const canInstall = computed(() => status.value?.mode === 'install')
  const busy = computed(() => ['checking', 'downloading', 'ready'].includes(phase.value))

  /** What the sidebar card shows: 'ask' | 'available' | 'downloading' | 'ready' | null */
  const card = computed(() => {
    if (['ready', 'downloading'].includes(phase.value)) return phase.value
    if (phase.value === 'available' && dismissedVersion.value !== status.value.version) return 'available'
    if (supported.value && app.checkUpdates === null && !askDismissed.value) return 'ask'
    return null
  })

  async function connect() {
    window.pocketDesk.onUpdateStatus(s => { status.value = s })
    status.value = await window.pocketDesk.getUpdateStatus()
    await window.pocketDesk.setUpdateAutoCheck(app.checkUpdates === true)
  }

  function setAutoCheck(enabled) {
    app.setPref('checkUpdates', enabled)
    return window.pocketDesk.setUpdateAutoCheck(enabled)
  }

  // Results come back through onUpdateStatus
  function checkNow() {
    dismissedVersion.value = null // asked for: show the card again
    return window.pocketDesk.checkForUpdate()
  }
  const download = () => window.pocketDesk.downloadUpdate()
  const install = () => window.pocketDesk.installUpdate()
  const openReleasePage = () => window.pocketDesk.openReleasePage()
  function dismiss() { dismissedVersion.value = status.value?.version }

  return {
    status, phase, supported, canInstall, busy, card, askDismissed,
    connect, setAutoCheck, checkNow, download, install, openReleasePage, dismiss
  }
})
