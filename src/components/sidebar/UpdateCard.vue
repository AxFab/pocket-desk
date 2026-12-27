<script setup>
// Asks once whether to check for updates, then shows an available update, its
// download and the restart. Every step waits for a click. Renders nothing otherwise.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/store/app.js'
import { useUpdatesStore } from '@/store/updates.js'

const store = useAppStore()
const updates = useUpdatesStore()
const { t } = useI18n()

const hasOpenDb = computed(() => store.databases.some(d => d.connected !== false))
</script>

<template>
  <div v-if="updates.card" class="update-card">
    <template v-if="updates.card === 'ask'">
      <p class="update-title">{{ t('updates.askTitle') }}</p>
      <p class="update-text">{{ t('updates.askBody') }}</p>
      <div class="update-actions">
        <button class="update-btn primary" @click="updates.setAutoCheck(true)">{{ t('updates.yes') }}</button>
        <button class="update-btn" @click="updates.setAutoCheck(false)">{{ t('updates.no') }}</button>
        <button class="update-btn ghost" @click="updates.askDismissed = true">{{ t('updates.later') }}</button>
      </div>
    </template>

    <template v-else-if="updates.card === 'available'">
      <p class="update-title">{{ t('updates.available', { version: updates.status.version }) }}</p>
      <p class="update-text">
        {{ t('updates.current', { version: updates.status.currentVersion }) }}
        <button class="update-link" @click="updates.openReleasePage()">{{ t('updates.whatsNew') }}</button>
      </p>
      <p v-if="updates.status.error" class="update-text error">
        {{ t('updates.errors.' + updates.status.error.code, { detail: updates.status.error.detail }) }}
      </p>
      <div class="update-actions">
        <button v-if="updates.canInstall" class="update-btn primary" @click="updates.download()">
          {{ updates.status.error ? t('updates.retry') : t('updates.download') }}
        </button>
        <button v-else class="update-btn primary" @click="updates.openReleasePage()">{{ t('updates.getOnGithub') }}</button>
        <button class="update-btn ghost" @click="updates.dismiss()">{{ t('updates.later') }}</button>
      </div>
    </template>

    <template v-else-if="updates.card === 'downloading'">
      <p class="update-title">{{ t('updates.downloading', { percent: updates.status.percent }) }}</p>
      <div class="update-bar"><span :style="{ width: updates.status.percent + '%' }" /></div>
    </template>

    <template v-else-if="updates.card === 'ready'">
      <p class="update-title">{{ t('updates.ready', { version: updates.status.version }) }}</p>
      <p class="update-text">
        {{ t('updates.readyBody') }}
        <template v-if="hasOpenDb">{{ t('updates.readyClosesDbs') }}</template>
      </p>
      <div class="update-actions">
        <button class="update-btn primary" @click="updates.install()">{{ t('updates.restart') }}</button>
      </div>
    </template>
  </div>
</template>
