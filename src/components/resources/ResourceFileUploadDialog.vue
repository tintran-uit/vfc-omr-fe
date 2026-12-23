<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { resourceService, type ResourceNode } from '@/services/resourceService';
import ResourceFormatInput from '@/components/input/ResourceFormatInput.vue';
import LanguageCodeSelectInput from '@/components/input/LanguageCodeSelectInput.vue';
import FileUploadInput from '@/components/input/FileUploadInput.vue';
import { useMessageStore } from '@/stores/messageStore';
import { extractApiError } from '@/utils/formErrors';

const props = withDefaults(
  defineProps<{
    /** Resource mặc định (folder đang mở), có thể đổi trong dialog */
    resourceId?: number | null;
  }>(),
  { resourceId: null },
);

const emit = defineEmits<{
  (e: 'saved'): void;
}>();

const open = defineModel<boolean>({ default: false });

const { t } = useI18n();
const messageStore = useMessageStore();
const formRef = useTemplateRef('formRef');

/** Word, PowerPoint & PDF */
const ALLOWED_EXTENSIONS = ['doc', 'docx', 'ppt', 'pptx', 'pdf'];
const ACCEPT = '.doc,.docx,.ppt,.pptx,.pdf';

const PART_NO_OPTIONS = Array.from({ length: 50 }, (_, index) => index + 1);

const resourceIdModel = ref<number | null>(null);
const fileModel = ref<File | File[] | null>(null);
const formatId = ref<number | null>(null);
const partNo = ref<number>(1);
const aiTranslated = ref<number>(0);
const lang = ref<string | null>(null);

const resourceOptions = ref<ResourceNode[]>([]);
const loadingOptions = ref(false);
const saving = ref(false);
const serverError = ref('');

const aiOptions = computed(() => [
  { title: t('resource.no'), value: 0 },
  { title: t('resource.yes'), value: 1 },
]);

function selectedFile(value: unknown): File | null {
  if (Array.isArray(value)) return (value[0] as File) ?? null;
  return (value as File) ?? null;
}

function isAllowedFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return ALLOWED_EXTENSIONS.includes(ext);
}

const fileRules = [
  (value: unknown) => !!selectedFile(value) || t('resource.fileRequired'),
  (value: unknown) => {
    const file = selectedFile(value);
    if (!file) return true;
    return isAllowedFile(file) || t('resource.fileInvalidType');
  },
];

const resourceRules = [
  (value: unknown) =>
    value != null && value !== '' || t('validation.required', { field: t('resource.labelResource') }),
];
const formatRules = [
  (value: unknown) =>
    value != null && value !== '' || t('validation.required', { field: t('resource.labelFormat') }),
];
const langRules = [
  (value: unknown) =>
    !!String(value ?? '').trim() || t('validation.required', { field: t('resource.labelLanguage') }),
];

watch(open, async (isOpen) => {
  if (!isOpen) return;
  serverError.value = '';
  resourceIdModel.value = props.resourceId ?? null;
  fileModel.value = null;
  formatId.value = null;
  partNo.value = 1;
  aiTranslated.value = 0;
  lang.value = null;

  loadingOptions.value = true;
  try {
    resourceOptions.value = await resourceService.list({}, false);
  } catch (error) {
    console.error('load resources', error);
    resourceOptions.value = [];
  } finally {
    loadingOptions.value = false;
  }

  await nextTick();
  formRef.value?.resetValidation();
});

async function handleSubmit() {
  const result = await formRef.value?.validate();
  if (!result?.valid) return;

  const file = selectedFile(fileModel.value);
  if (!file || resourceIdModel.value == null || formatId.value == null || !lang.value) return;

  saving.value = true;
  serverError.value = '';

  try {
    await resourceService.uploadFile({
      file,
      resource_id: resourceIdModel.value,
      format_id: formatId.value,
      part_no: Number(partNo.value) || 1,
      is_ai_translated: Number(aiTranslated.value) ? 1 : 0,
      lang: lang.value,
    });
    messageStore.info(t('resource.uploadSuccess'));
    emit('saved');
    open.value = false;
  } catch (error) {
    const { message, errors } = extractApiError(error);
    serverError.value =
      errors.file?.[0] ||
      errors.lang?.[0] ||
      errors.format_id?.[0] ||
      message ||
      t('genericSaveError');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog v-model="open" max-width="640">
    <v-card rounded="lg" elevation="4">
      <div class="d-flex align-center justify-space-between ga-3 px-4 pt-4 pb-3">
        <span class="text-h6 font-weight-bold text-high-emphasis">{{ $t('resource.uploadFile') }}</span>
        <v-btn icon variant="text" size="small" :aria-label="$t('close')" @click="open = false">
          <v-icon icon="$close" size="20" />
        </v-btn>
      </div>

      <v-divider />

      <v-form ref="formRef" class="px-4 py-4" @submit.prevent="handleSubmit">
        <v-label class="mb-1 d-block">{{ $t('resource.labelResource') }}</v-label>
        <v-autocomplete
          v-model="resourceIdModel"
          :items="resourceOptions"
          item-title="name"
          item-value="id"
          :loading="loadingOptions"
          :rules="resourceRules"
          :placeholder="$t('resource.selectPlaceholder')"
          variant="outlined"
          density="compact"
          class="mb-3"
        />

        <v-label class="mb-1 d-block">{{ $t('resource.labelFile') }}</v-label>
        <FileUploadInput
          v-model="fileModel"
          :accept="ACCEPT"
          :label="$t('resource.labelFile')"
          :rules="fileRules"
          class="mb-3"
        />

        <v-label class="mb-1 d-block">{{ $t('resource.labelFormat') }}</v-label>
        <ResourceFormatInput
          v-model="formatId"
          :rules="formatRules"
          :placeholder="$t('resource.selectPlaceholder')"
          class="mb-3"
        />

        <v-row dense>
          <v-col cols="12" sm="6">
            <v-label class="mb-1 d-block">{{ $t('resource.labelPartNo') }}</v-label>
            <v-select
              v-model="partNo"
              :items="PART_NO_OPTIONS"
              variant="outlined"
              density="compact"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-label class="mb-1 d-block">{{ $t('resource.labelAiTranslated') }}</v-label>
            <v-select
              v-model="aiTranslated"
              :items="aiOptions"
              variant="outlined"
              density="compact"
              hide-details
            />
          </v-col>
        </v-row>

        <v-label class="mb-1 d-block mt-3">{{ $t('resource.labelLanguage') }}</v-label>
        <LanguageCodeSelectInput
          v-model="lang"
          :rules="langRules"
          :placeholder="$t('resource.selectPlaceholder')"
        />

        <div v-if="serverError" class="text-error text-body-2 mt-3">
          {{ serverError }}
        </div>

        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn type="button" variant="text" @click="open = false">
            {{ $t('cancel') }}
          </v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="saving">
            {{ $t('save') }}
          </v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
</style>
