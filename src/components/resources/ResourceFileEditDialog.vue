<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { resourceService, type ResourceFile } from '@/services/resourceService';
import ResourceFormatInput from '@/components/input/ResourceFormatInput.vue';
import LanguageCodeSelectInput from '@/components/input/LanguageCodeSelectInput.vue';
import { useMessageStore } from '@/stores/messageStore';
import { extractApiError } from '@/utils/formErrors';

const props = withDefaults(
  defineProps<{
    file?: ResourceFile | null;
  }>(),
  { file: null },
);

const emit = defineEmits<{
  (e: 'saved'): void;
}>();

const open = defineModel<boolean>({ default: false });

const { t } = useI18n();
const messageStore = useMessageStore();
const formRef = useTemplateRef('formRef');

const PART_NO_OPTIONS = Array.from({ length: 50 }, (_, index) => index + 1);

const filename = ref('');
const formatId = ref<number | null>(null);
const partNo = ref<number>(1);
const aiTranslated = ref<number>(0);
const lang = ref<string | null>(null);
const saving = ref(false);
const serverError = ref('');

const aiOptions = computed(() => [
  { title: t('resource.no'), value: 0 },
  { title: t('resource.yes'), value: 1 },
]);

const filenameRules = [
  (value: unknown) =>
    !!String(value ?? '').trim() || t('validation.required', { field: t('resource.labelFilename') }),
];
const formatRules = [
  (value: unknown) =>
    (value != null && value !== '') ||
    t('validation.required', { field: t('resource.labelFormat') }),
];
const langRules = [
  (value: unknown) =>
    !!String(value ?? '').trim() || t('validation.required', { field: t('resource.labelLanguage') }),
];

watch(open, async (isOpen) => {
  if (!isOpen) return;
  serverError.value = '';
  filename.value = props.file?.filename ?? '';
  formatId.value = props.file?.format_id ?? null;
  partNo.value = Number(props.file?.part_no ?? 1) || 1;
  aiTranslated.value = props.file?.is_ai_translated ? 1 : 0;
  lang.value = props.file?.lang ?? null;

  await nextTick();
  formRef.value?.resetValidation();
});

async function handleSubmit() {
  const result = await formRef.value?.validate();
  if (!result?.valid || !props.file || formatId.value == null) return;

  saving.value = true;
  serverError.value = '';
  try {
    await resourceService.updateFile(props.file.id, {
      filename: filename.value.trim(),
      format_id: Number(formatId.value),
      part_no: Number(partNo.value) || 1,
      lang: lang.value as string,
      is_ai_translated: Boolean(aiTranslated.value),
    });
    messageStore.info(t('resource.fileSaveSuccess'));
    emit('saved');
    open.value = false;
  } catch (error) {
    const { message, errors } = extractApiError(error);
    serverError.value =
      errors.filename?.[0] ||
      errors.format_id?.[0] ||
      message ||
      t('genericSaveError');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog v-model="open" max-width="560">
    <v-card rounded="lg" elevation="4">
      <div class="d-flex align-center justify-space-between ga-3 px-4 pt-4 pb-3">
        <span class="text-h6 font-weight-bold text-high-emphasis">{{ $t('resource.editFile') }}</span>
        <v-btn icon variant="text" size="small" :aria-label="$t('close')" @click="open = false">
          <v-icon icon="$close" size="20" />
        </v-btn>
      </div>

      <v-divider />

      <v-form ref="formRef" class="px-4 py-4" @submit.prevent="handleSubmit">
        <v-label class="mb-1 d-block">{{ $t('resource.labelFilename') }}</v-label>
        <v-text-field
          v-model="filename"
          variant="outlined"
          density="compact"
          :rules="filenameRules"
          autofocus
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
