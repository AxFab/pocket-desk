<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalBase from './ModalBase.vue'
import AppIcon from '@/components/AppIcons.vue'

// data: { name, issue: 'key-required' | 'key-invalid' | 'raw-key-required' | null, busy }
const props = defineProps({
  data: { type: Object, required: true }
})
const emit = defineEmits(['close', 'confirm'])
const { t } = useI18n()

const input = ref(null)
const key = ref('')
const valid = computed(() => key.value.length > 0 && !props.data.busy)

const error = computed(() => {
  if (props.data.issue === 'key-invalid') return t('modals.key.invalid')
  if (props.data.issue === 'raw-key-required') return t('modals.key.rawRequired')
  return null
})

onMounted(() => input.value?.focus())

// The key was refused: clear it and let the user type again
watch(() => props.data.issue, async (issue) => {
  if (!issue) return
  key.value = ''
  await nextTick()
  input.value?.focus()
})

function confirm() {
  // Not trimmed: spaces are part of a passphrase
  if (valid.value) emit('confirm', key.value)
}
</script>

<template>
  <ModalBase :title="t('modals.key.title')" icon="Lock" @close="emit('close')">
    <p class="confirm-text" style="margin-bottom: 14px">{{ t('modals.key.body', { name: data.name }) }}</p>

    <div v-if="error" class="editor-err">
      <AppIcon name="Warning" :size="13" /> {{ error }}
    </div>

    <label class="field">
      <span class="flabel">{{ t('modals.key.label') }}</span>
      <input
        ref="input"
        class="inp"
        type="password"
        autocomplete="off"
        v-model="key"
        :disabled="data.busy"
        @keydown.enter="confirm"
      />
      <span class="field-note">{{ t('modals.key.note') }}</span>
    </label>

    <template #footer>
      <button class="btn ghost" :disabled="data.busy" @click="emit('close')">{{ t('modals.cancel') }}</button>
      <button class="btn primary" :disabled="!valid" @click="confirm">
        {{ data.busy ? t('modals.key.busy') : t('modals.key.confirm') }}
      </button>
    </template>
  </ModalBase>
</template>
