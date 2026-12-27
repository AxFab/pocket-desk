<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore, ACCENT_OPTIONS } from '@/store/app.js'
import { useUpdatesStore } from '@/store/updates.js'
import AppIcon from './AppIcons.vue'

const emit = defineEmits(['close'])
const store = useAppStore()
const updates = useUpdatesStore()
const { t } = useI18n()

const updateLine = computed(() => {
  const s = updates.status
  switch (updates.phase) {
    case 'unsupported': return t('updates.devBuild')
    case 'checking': return t('updates.checking')
    case 'up-to-date': return t('updates.upToDate')
    case 'available': return t('updates.available', { version: s.version })
    case 'downloading': return t('updates.downloading', { percent: s.percent })
    case 'ready': return t('updates.ready', { version: s.version })
    case 'error': return t('updates.errors.' + s.error.code, { detail: s.error.detail })
    default: return ''
  }
})

function onClickAway() { emit('close') }
onMounted(() => setTimeout(() => document.addEventListener('mousedown', onClickAway), 50))
onBeforeUnmount(() => document.removeEventListener('mousedown', onClickAway))
</script>

<template>
  <div class="prefs-panel" @mousedown.stop>
    <div class="prefs-section">{{ t('prefs.appearance') }}</div>

    <div class="prefs-row">
      <span class="prefs-label">{{ t('prefs.theme') }}</span>
      <div class="prefs-seg">
        <button
          v-for="mode in ['light', 'dark', 'system']"
          :key="mode"
          class="prefs-seg-btn"
          :class="{ on: store.themeMode === mode }"
          @click="store.setPref('themeMode', mode)"
        >{{ t('prefs.' + mode) }}</button>
      </div>
    </div>

    <div class="prefs-row">
      <span class="prefs-label">{{ t('prefs.density') }}</span>
      <div class="prefs-seg">
        <button
          v-for="d in ['compact', 'regular', 'comfy']"
          :key="d"
          class="prefs-seg-btn"
          :class="{ on: store.density === d }"
          @click="store.setPref('density', d)"
        >{{ t('prefs.' + d) }}</button>
      </div>
    </div>

    <div class="prefs-row">
      <span class="prefs-label">{{ t('prefs.accent') }}</span>
      <div style="display:flex;gap:5px">
        <button
          v-for="a in ACCENT_OPTIONS"
          :key="a"
          class="prefs-swatch"
          :class="{ on: store.accent === a }"
          :style="{ background: a }"
          @click="store.setPref('accent', a)"
          :title="a"
        />
      </div>
    </div>

    <div class="prefs-section">{{ t('updates.section') }}</div>
    <div class="prefs-row">
      <span class="prefs-label">{{ t('updates.version', { version: updates.status?.currentVersion }) }}</span>
      <button v-if="updates.supported" class="update-btn" :disabled="updates.busy" @click="updates.checkNow()">
        {{ t('updates.checkNow') }}
      </button>
    </div>
    <div v-if="updates.supported" class="prefs-row">
      <span class="prefs-label">{{ t('updates.auto') }}</span>
      <div class="prefs-seg">
        <button
          v-for="on in [true, false]"
          :key="on"
          class="prefs-seg-btn"
          :class="{ on: store.checkUpdates === on }"
          @click="updates.setAutoCheck(on)"
        >{{ t(on ? 'updates.yes' : 'updates.no') }}</button>
      </div>
    </div>
    <div v-if="updateLine" class="prefs-note" :class="{ error: updates.phase === 'error' }">{{ updateLine }}</div>
  </div>
</template>
