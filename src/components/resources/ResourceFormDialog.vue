<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  resourceService,
  type ResourceNode,
  type ResourcePayload,
} from '@/services/resourceService';
import LanguageCodeSelectInput from '@/components/input/LanguageCodeSelectInput.vue';
import { useMessageStore } from '@/stores/messageStore';
import { extractApiError } from '@/utils/formErrors';

const props = withDefaults(
  defineProps<{
    /** Có id → chế độ sửa; null → thêm mới */
    resourceId?: number | null;
    /** Parent mặc định khi thêm mới (thường là folder đang mở) */
    parentId?: number | null;
  }>(),
  { resourceId: null, parentId: null },
);

const emit = defineEmits<{
  (e: 'saved', payload?: { created?: boolean; id?: number | null }): void;
}>();

const open = defineModel<boolean>({ default: false });

const { t } = useI18n();
const messageStore = useMessageStore();
const formRef = useTemplateRef('formRef');

const name = ref('');
const parentIdModel = ref<number | null>(null);
const shortDescription = ref('');
const availableLanguages = ref<string[]>([]);

const parentOptions = ref<ResourceNode[]>([]);
const loading = ref(false);
const saving = ref(false);
const serverError = ref('');

const isEdit = computed(() => props.resourceId != null);
const title = computed(() => (isEdit.value ? t('resource.editResource') : t('resource.addResource')));
const parentItems = computed(() => parentOptions.value.filter((item) => item.id !== props.resourceId));

const nameRules = [
  (value: unknown) =>
    !!String(value ?? '').trim() || t('validation.required', { field: t('resource.labelName') }),
];

watch(open, async (isOpen) => {
  if (!isOpen) return;
  serverError.value = '';
  loading.value = true;
  try {
    const [all, current] = await Promise.all([
      resourceService.list({}, false),
      props.resourceId != null ? resourceService.getById(props.resourceId, false) : Promise.resolve(null),
    ]);
    parentOptions.value = all ?? [];

    if (current) {
      name.value = current.name ?? '';
      parentIdModel.value = current.parent_id ?? null;
      shortDescription.value = current.short_description ?? '';
      availableLanguages.value = Array.isArray(current.available_languages)
        ? [...current.available_languages]
        : [];
    } else {
      name.value = '';
      parentIdModel.value = props.parentId ?? null;
      shortDescription.value = '';
      availableLanguages.value = [];
    }

    await nextTick();
    formRef.value?.resetValidation();
  } catch (error) {
    console.error('load resource form', error);
    serverError.value = t('resource.loadError');
  } finally {
    loading.value = false;
  }
});

async function handleSubmit() {
  const result = await formRef.value?.validate();
  if (!result?.valid) return;

  saving.value = true;
  serverError.value = '';

  try {
    const payload: ResourcePayload = {
      name: name.value.trim(),
      parent_id: parentIdModel.value ?? null,
      short_description: shortDescription.value ?? '',
      available_languages: availableLanguages.value ?? [],
    };

    let createdId: number | null = null;

    if (isEdit.value) {
      await resourceService.update(props.resourceId as number, payload);
    } else {
      const created = await resourceService.create(payload);
      createdId = created?.id != null ? Number(created.id) : null;
    }

    messageStore.info(t('resource.saveSuccess'));
    emit('saved', isEdit.value ? undefined : { created: true, id: createdId });
    open.value = false;
  } catch (error) {
    const { message, errors } = extractApiError(error);
    serverError.value = errors.name?.[0] || message || t('genericSaveError');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog v-model="open" max-width="640">
    <v-card rounded="lg" elevation="4">
      <div class="d-flex align-center justify-space-between ga-3 px-4 pt-4 pb-3">
        <span class="text-h6 font-weight-bold text-high-emphasis">{{ title }}</span>
        <v-btn icon variant="text" size="small" :aria-label="$t('close')" @click="open = false">
          <v-icon icon="$close" size="20" />
        </v-btn>
      </div>

      <v-divider />

      <v-form ref="formRef" class="px-4 py-4" @submit.prevent="handleSubmit">
        <v-label class="mb-1 d-block">{{ $t('resource.labelName') }}</v-label>
        <v-text-field
          v-model="name"
          variant="outlined"
          density="compact"
          :rules="nameRules"
          :disabled="loading"
          autofocus
          class="mb-3"
        />

        <v-label class="mb-1 d-block">{{ $t('resource.labelParent') }}</v-label>
        <v-autocomplete
          v-model="parentIdModel"
          :items="parentItems"
          item-title="name"
          item-value="id"
          :placeholder="$t('resource.rootParent')"
          variant="outlined"
          density="compact"
          hide-details
          clearable
          :loading="loading"
          class="mb-3"
        />

        <v-label class="mb-1 d-block">{{ $t('resource.labelDescription') }}</v-label>
        <v-textarea
          v-model="shortDescription"
          variant="outlined"
          density="compact"
          rows="3"
          hide-details
          class="mb-3"
        />

        <v-label class="mb-1 d-block">{{ $t('resource.labelLanguages') }}</v-label>
        <LanguageCodeSelectInput
          v-model="availableLanguages"
          multiple
          chips
          closable-chips
          chip-close-icon="$deleteOutline"
          hide-details
          :placeholder="$t('resource.selectPlaceholder')"
          class="mb-3"
        />

        <div v-if="serverError" class="text-error text-body-2 mt-3">
          {{ serverError }}
        </div>

        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn type="button" variant="text" @click="open = false">
            {{ $t('cancel') }}
          </v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="saving" :disabled="loading">
            {{ $t('save') }}
          </v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
</style>
