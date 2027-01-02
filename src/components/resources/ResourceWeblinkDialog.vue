<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { resourceService, type ResourceWeblink } from '@/services/resourceService';
import { useMessageStore } from '@/stores/messageStore';
import { extractApiError } from '@/utils/formErrors';

const props = withDefaults(
  defineProps<{
    resourceId?: number | null;
    /** null = thêm mới, có id = sửa */
    weblink?: ResourceWeblink | null;
  }>(),
  { resourceId: null, weblink: null },
);

const emit = defineEmits<{
  (e: 'saved'): void;
}>();

const open = defineModel<boolean>({ default: false });

const { t } = useI18n();
const messageStore = useMessageStore();
const formRef = useTemplateRef('formRef');

const URL_PATTERN = /^https?:\/\/\S+$/i;

const link = ref('');
const saving = ref(false);
const serverError = ref('');

const isEdit = computed(() => props.weblink?.id != null);

const linkRules = [
  (value: unknown) => {
    const text = String(value ?? '').trim();
    if (!text) return t('validation.required', { field: t('resource.labelLink') });
    return URL_PATTERN.test(text) || t('resource.weblinkInvalid');
  },
];

watch(open, async (isOpen) => {
  if (!isOpen) return;

  serverError.value = '';
  link.value = isEdit.value ? props.weblink?.link ?? '' : '';

  await nextTick();
  formRef.value?.resetValidation();
});

async function handleSubmit() {
  const result = await formRef.value?.validate();
  if (!result?.valid) return;

  const resourceId = props.resourceId ?? props.weblink?.resource_id ?? null;
  if (resourceId == null) return;

  const value = link.value.trim();
  saving.value = true;
  serverError.value = '';

  try {
    if (isEdit.value && props.weblink) {
      await resourceService.updateWeblink(props.weblink.id, {
        resource_id: resourceId,
        link: value,
      });
      messageStore.info(t('resource.weblinkUpdateSuccess'));
    } else {
      await resourceService.createWeblink({ resource_id: resourceId, link: value });
      messageStore.info(t('resource.weblinkCreateSuccess'));
    }

    emit('saved');
    open.value = false;
  } catch (error) {
    const { message, errors } = extractApiError(error);
    serverError.value = errors.link?.[0] || message || t('genericSaveError');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog
    v-model="open"
    max-width="560"
  >
    <v-card
      rounded="lg"
      elevation="4"
    >
      <div class="d-flex align-center justify-space-between ga-3 px-4 pt-4 pb-3">
        <span class="text-h6 font-weight-bold text-high-emphasis">
          {{ isEdit ? $t('resource.editWeblink') : $t('resource.addWeblink') }}
        </span>
        <v-btn
          icon
          variant="text"
          size="small"
          :aria-label="$t('close')"
          @click="open = false"
        >
          <v-icon
            icon="$close"
            size="20"
          />
        </v-btn>
      </div>

      <v-divider />

      <v-form
        ref="formRef"
        class="px-4 py-4"
        @submit.prevent="handleSubmit"
      >
        <v-label class="mb-1 d-block">
          {{ $t('resource.labelLink') }}
          <span class="text-error">*</span>
        </v-label>
        <v-text-field
          v-model="link"
          variant="outlined"
          density="compact"
          type="url"
          :placeholder="$t('resource.weblinkPlaceholder')"
          :rules="linkRules"
          autofocus
          class="mb-3"
        />

        <div
          v-if="serverError"
          class="text-error text-body-2 mt-3"
        >
          {{ serverError }}
        </div>

        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn
            type="button"
            variant="text"
            @click="open = false"
          >
            {{ $t('cancel') }}
          </v-btn>
          <v-btn
            type="submit"
            color="primary"
            variant="flat"
            :loading="saving"
          >
            {{ $t('save') }}
          </v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>
