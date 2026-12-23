<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { resourceService } from '@/services/resourceService';
import { useMessageStore } from '@/stores/messageStore';
import { extractApiError } from '@/utils/formErrors';

type SortItem = { id: number; label: string };

const props = withDefaults(
  defineProps<{
    kind?: 'children' | 'files';
    resourceId?: number | null;
    items?: SortItem[];
  }>(),
  { kind: 'children', resourceId: null, items: () => [] },
);

const emit = defineEmits<{
  (e: 'saved'): void;
}>();

const open = defineModel<boolean>({ default: false });

const { t } = useI18n();
const messageStore = useMessageStore();

const list = ref<SortItem[]>([]);
const saving = ref(false);
const serverError = ref('');

const title = computed(() =>
  props.kind === 'files' ? t('resource.sortFiles') : t('resource.sortResources'),
);

watch(open, (isOpen) => {
  if (!isOpen) return;
  serverError.value = '';
  list.value = (props.items ?? []).map((item) => ({ ...item }));
});

function move(index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= list.value.length) return;
  const next = [...list.value];
  [next[index], next[target]] = [next[target], next[index]];
  list.value = next;
}

async function handleSave() {
  if (props.resourceId == null || !list.value.length || saving.value) return;
  saving.value = true;
  serverError.value = '';
  try {
    if (props.kind === 'files') {
      await resourceService.reorderFiles(
        props.resourceId,
        list.value.map((item, index) => ({ file_id: item.id, sort_order: index + 1 })),
      );
    } else {
      await resourceService.reorderChildren(
        props.resourceId,
        list.value.map((item, index) => ({ resource_id: item.id, sort_order: index + 1 })),
      );
    }
    messageStore.info(t('resource.saveSuccess'));
    emit('saved');
    open.value = false;
  } catch (error) {
    const { message } = extractApiError(error);
    serverError.value = message || t('genericSaveError');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog v-model="open" max-width="560">
    <v-card rounded="lg" elevation="4">
      <div class="d-flex align-center justify-space-between ga-3 px-4 pt-4 pb-3">
        <span class="text-h6 font-weight-bold text-high-emphasis">{{ title }}</span>
        <v-btn icon variant="text" size="small" :aria-label="$t('close')" @click="open = false">
          <v-icon icon="$close" size="20" />
        </v-btn>
      </div>

      <v-divider />

      <div class="px-4 py-4">
        <div v-if="!list.length" class="text-body-2 text-medium-emphasis">
          {{ $t('noData') }}
        </div>

        <v-list v-else density="compact" class="py-0">
          <v-list-item
            v-for="(item, index) in list"
            :key="item.id"
            class="px-0 resource-sort-item"
          >
            <template #prepend>
              <span class="resource-sort-index text-body-2 text-medium-emphasis">{{ index + 1 }}</span>
            </template>

            <v-list-item-title class="text-body-2">{{ item.label }}</v-list-item-title>

            <template #append>
              <v-btn
                icon="$chevronUp"
                variant="text"
                size="small"
                :disabled="index === 0 || saving"
                :aria-label="$t('resource.moveUp')"
                @click="move(index, -1)"
              />
              <v-btn
                icon="$chevronDown"
                variant="text"
                size="small"
                :disabled="index === list.length - 1 || saving"
                :aria-label="$t('resource.moveDown')"
                @click="move(index, 1)"
              />
            </template>
          </v-list-item>
        </v-list>

        <div v-if="serverError" class="text-error text-body-2 mt-3">
          {{ serverError }}
        </div>

        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn type="button" variant="text" @click="open = false">
            {{ $t('cancel') }}
          </v-btn>
          <v-btn
            type="button"
            color="primary"
            variant="flat"
            :loading="saving"
            :disabled="!list.length || resourceId == null"
            @click="handleSave"
          >
            {{ $t('save') }}
          </v-btn>
        </div>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
.resource-sort-index {
  width: 24px;
  flex: 0 0 24px;
}

.resource-sort-item :deep(.v-list-item__content) {
  min-width: 0;
}
</style>
