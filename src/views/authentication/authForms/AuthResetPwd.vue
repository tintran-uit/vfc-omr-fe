<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
// icons
import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons-vue';
import { userService } from '@/services/userService';
import { extractApiError } from '@/utils/formErrors';

type Feedback = {
  type: 'success' | 'error';
  message: string;
};

const props = defineProps<{
  token?: string;
}>();

const { t } = useI18n();
const router = useRouter();

const formRef = ref();
const valid = ref(false);
const password = ref('');
const confirmPassword = ref('');
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const isSubmitting = ref(false);
const feedback = ref<Feedback | null>(null);

const passwordRules = computed(() => [
  (v: string) => !!v || t('validation.required', { field: t('resetPassword.passwordLabel') }),
  (v: string) =>
    (v ?? '').length >= 6 ||
    t('validation.minLength', { field: t('resetPassword.passwordLabel'), length: 6 })
]);

const confirmPasswordRules = computed(() => [
  (v: string) =>
    !!v || t('validation.required', { field: t('resetPassword.confirmPasswordLabel') }),
  (v: string) =>
    v === password.value ||
    t('validation.repeatPassword', { field: t('resetPassword.confirmPasswordLabel') })
]);

async function handleSubmit() {
  if (isSubmitting.value) return;

  feedback.value = null;

  const { valid: isValid } = await formRef.value.validate();
  if (!isValid) return;

  if (!props.token) {
    feedback.value = {
      type: 'error',
      message: t('resetPassword.invalidToken')
    };
    return;
  }

  isSubmitting.value = true;
  try {
    await userService.resetPassword(props.token, password.value);
    feedback.value = {
      type: 'success',
      message: t('resetPassword.success')
    };
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await router.push({ name: 'Login' });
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
    <div class="mb-6">
      <v-label>{{ $t('resetPassword.passwordLabel') }}</v-label>
      <v-text-field
        v-model="password"
        :rules="passwordRules"
        required
        variant="outlined"
        color="primary"
        hide-details="auto"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="new-password"
        class="mt-2"
      >
        <template v-slot:append-inner>
          <v-btn color="secondary" icon rounded variant="text" type="button" @click="showPassword = !showPassword">
            <EyeInvisibleOutlined :style="{ color: 'rgb(var(--v-theme-secondary))' }" v-if="showPassword == false" />
            <EyeOutlined :style="{ color: 'rgb(var(--v-theme-secondary))' }" v-if="showPassword == true" />
          </v-btn>
        </template>
      </v-text-field>
    </div>

    <div>
      <v-label>{{ $t('resetPassword.confirmPasswordLabel') }}</v-label>
      <v-text-field
        v-model="confirmPassword"
        :rules="confirmPasswordRules"
        required
        variant="outlined"
        color="primary"
        hide-details="auto"
        :type="showConfirmPassword ? 'text' : 'password'"
        autocomplete="new-password"
        class="mt-2"
      >
        <template v-slot:append-inner>
          <v-btn color="secondary" icon rounded variant="text" type="button" @click="showConfirmPassword = !showConfirmPassword">
            <EyeInvisibleOutlined :style="{ color: 'rgb(var(--v-theme-secondary))' }" v-if="showConfirmPassword == false" />
            <EyeOutlined :style="{ color: 'rgb(var(--v-theme-secondary))' }" v-if="showConfirmPassword == true" />
          </v-btn>
        </template>
      </v-text-field>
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
      {{ $t('resetPassword.submit') }}
    </v-btn>

    <div class="text-right mt-5">
      <router-link :to="{ name: 'Login' }" class="text-primary text-decoration-none">
        {{ $t('resetPassword.backToLogin') }}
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
