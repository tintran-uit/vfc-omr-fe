<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { userService } from '@/services/userService';
import { extractApiError } from '@/utils/formErrors';

type Feedback = {
  type: 'success' | 'error';
  message: string;
};

const { t } = useI18n();

const formRef = ref();
const valid = ref(false);
const email = ref('');
const isSubmitting = ref(false);
const feedback = ref<Feedback | null>(null);

const emailRules = computed(() => [
  (v: string) => !!v?.trim() || t('validation.required', { field: t('forgotPassword.emailLabel') }),
  (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v ?? '').trim()) || t('validation.email')
]);

async function handleSubmit() {
  if (isSubmitting.value) return;

  feedback.value = null;

  const { valid: isValid } = await formRef.value.validate();
  if (!isValid) return;

  isSubmitting.value = true;
  try {
    email.value = email.value.trim();
    await userService.forgotPassword(email.value);
    feedback.value = {
      type: 'success',
      message: t('forgotPassword.success')
    };
  } catch (error) {
    const { message, errors } = extractApiError(error);
    feedback.value = {
      type: 'error',
      message: message || Object.values(errors).flat()[0] || t('message.errorTitle')
    };
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <v-form ref="formRef" v-model="valid" class="mt-7 loginForm" @submit.prevent="handleSubmit">
    <v-alert v-if="feedback" :type="feedback.type" variant="tonal" class="mb-6">
      {{ feedback.message }}
    </v-alert>
    <div>
      <v-label>{{ $t('forgotPassword.emailLabel') }}</v-label>
      <v-text-field
        v-model="email"
        :rules="emailRules"
        aria-label="email address"
        class="mt-2"
        required
        hide-details="auto"
        variant="outlined"
        color="primary"
        autocomplete="email"
      ></v-text-field>
    </div>

    <v-btn
      color="primary"
      block
      class="mt-5"
      variant="flat"
      size="large"
      :loading="isSubmitting"
      :disabled="isSubmitting"
      type="submit"
    >
      {{ $t('forgotPassword.submit') }}
    </v-btn>

    <div class="text-right mt-5">
      <router-link :to="{ name: 'Login' }" class="text-primary text-decoration-none">
        {{ $t('forgotPassword.backToLogin') }}
      </router-link>
    </div>
  </v-form>
</template>
<style lang="scss">
.loginForm {
  .v-text-field .v-field--active input {
    font-weight: 500;
  }
  .v-field--appended {
    padding-inline-end: 0;
  }
}
</style>
