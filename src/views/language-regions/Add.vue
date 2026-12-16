<script setup lang="ts">
import { ref } from 'vue';
import { createFormSchema } from '@/form-schemas/addLanguageRegionFormSchema';
import { languageRegionService } from '@/services/languageRegionService';
import DynamicFormDefault from '@/components/forms/DynamicFormDefault.vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useMessageStore } from '@/stores/messageStore';
import { extractApiError } from '@/utils/formErrors';

defineOptions({ name: 'LanguageRegionsAdd' });

const router = useRouter();
const { t } = useI18n();
const messageStore = useMessageStore();
const formSchema = createFormSchema();
const formRef = ref();

const handleSubmit = async (formData) => {
  try {
    await languageRegionService.create(formData);

    router.push({ name: 'LanguageRegionsList' });
  } catch (e) {
    const { errors } = extractApiError(e);
    if (Object.keys(errors).length) {
      formRef.value?.setServerErrors(errors);
    } else {
      messageStore.error(t('genericSaveError'));
    }
  }
};
</script>

<template>
  <DynamicFormDefault
    ref="formRef"
    :form-schema="formSchema"
    @submit="handleSubmit"
    :page-title="$t('languageRegions.addTitle')"
    :back-url="{ name: 'LanguageRegionsList' }"
  />
</template>

<style scoped lang="scss">

</style>