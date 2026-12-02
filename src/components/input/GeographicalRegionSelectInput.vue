<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useGeographicalRegionStore } from '@/stores/geographicalRegionStore'
import { geographicalRegionLevelColor } from '@/constants/geographicalRegionConstant'

const modelValue = defineModel<unknown>();

const { t } = useI18n()
const geographicalRegionStore = useGeographicalRegionStore()

const props = withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    rules?: (string | ((v: unknown) => boolean | string))[]
    /** Show label on outlined field instead of separate v-label above */
    labelOnField?: boolean
    disabled?: boolean
    clearable?: boolean
    multiple?: boolean
    chips?: boolean
    closableChips?: boolean
    hideSelected?: boolean
  }>(),
  {
    rules: () => [],
    labelOnField: false,
    disabled: false,
    clearable: true,
    multiple: false,
    chips: false,
    closableChips: false,
    hideSelected: false,
  }
)

const emit = defineEmits<{
  (e: 'change', value: unknown): void
}>()

const resolvedLabel = computed(() => (props.label ? t(props.label) : undefined))

/** Region option / selected value colour, one per tree level. */
function levelStyle(raw?: unknown) {
  const level = (raw as { level?: number } | null | undefined)?.level
  return { color: geographicalRegionLevelColor(level) }
}

/** `itemProps` come from Vuetify's internal list item, hence the loose typing. */
function isItemDisabled(itemProps: Record<string, unknown>): boolean {
  return Boolean(itemProps.disabled)
}

function triggerItemClick(itemProps: Record<string, unknown>): void {
  if (typeof itemProps.onClick === 'function') itemProps.onClick()
}
</script>

<template>
    <v-label v-if="label && !labelOnField" class="text-wrap">{{ resolvedLabel }}</v-label>

    <v-autocomplete
      v-model="modelValue"
      :items="geographicalRegionStore.asyncOptions"
      color="primary"
      variant="outlined"
      density="compact"
      :rules="rules"
      :label="labelOnField ? resolvedLabel : undefined"
      :placeholder="placeholder"
      :clearable="clearable"
      :disabled="disabled"
      :multiple="multiple"
      :chips="chips"
      :closable-chips="closableChips"
      :hide-selected="hideSelected"
      :loading="geographicalRegionStore.loading"
      item-value="id"
      item-title="name"
      location="bottom"
      position-strategy="connected"
      scroll-strategy="close"
      @update:modelValue="emit('change', $event)"
      v-bind="$attrs"
    >
      <!-- Every level of the Geographic Mission's Region tree has its own colour -->
      <template #item="{ props: itemProps, item }">
        <v-list-item
          v-bind="itemProps"
          role="option"
        >
          <template
            v-if="multiple && !hideSelected"
            #prepend="{ isSelected }"
          >
            <v-checkbox-btn
              :model-value="isSelected"
              :disabled="isItemDisabled(itemProps)"
              @click.stop="triggerItemClick(itemProps)"
            />
          </template>

          <template #title>
            <span :style="levelStyle(item.raw)">{{ item.title }}</span>
          </template>
        </v-list-item>
      </template>

      <template #selection="{ item }">
        <span :style="levelStyle(item.raw)">{{ item.title }}</span>
      </template>

      <template #chip="{ props: chipProps, item }">
        <v-chip
          v-bind="chipProps"
          :style="levelStyle(item.raw)"
        />
      </template>
    </v-autocomplete>
</template>

<style scoped lang="scss">

</style>