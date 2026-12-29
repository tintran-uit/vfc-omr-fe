<script setup lang="ts">
import { ref } from 'vue';
// icons
import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons-vue';
import { useAuthStore } from '@/stores/authStore';
import { Form } from 'vee-validate';
import LanguageDD from '@/layouts/dashboard/vertical-header/LanguageDD.vue'

const valid = ref(false);
const show1 = ref(false);
const password = ref('');
const username = ref('');
// Password validation rules
const passwordRules = ref([
  (v: string) => !!v || 'Password is required',
  (v: string) => v === v.trim() || 'Password cannot start or end with spaces',
  // (v: string) => v.length <= 10 || 'Password must be less than 10 characters'
]);

/* eslint-disable @typescript-eslint/no-explicit-any */
function validate(values: any, { setErrors }: any) {
  // Trim the username before validation
  const trimmedUsername = username.value.trim();

  // Update the username with trimmed value
  username.value = trimmedUsername;

  const authStore = useAuthStore();
  return authStore.login(trimmedUsername, password.value).catch((error) => setErrors({ apiError: error }));
}
</script>

<template>
  <!-- <div class="d-flex justify-space-between align-center">
    <h3 class="text-h3 text-center mb-0">Login</h3>
  </div> -->
  <Form @submit="validate" class="mt-7 loginForm" v-slot="{ errors, isSubmitting }">
    <v-alert v-if="errors.apiError" type="error" variant="tonal" class="mb-6">
      {{ $t('login.invalidCredentials') }}
    </v-alert>
    <div class="mb-6">
      <v-label>{{ $t('login.emailPlaceholder') }}</v-label>
      <v-text-field
        aria-label="email address"
        v-model="username"
        class="mt-2"
        required
        hide-details="auto"
        variant="outlined"
        color="primary"
        @input="username"
      ></v-text-field>
    </div>
    <div>
      <v-label>{{$t('login.passwordPlaceholder')}}</v-label>
      <v-text-field
        aria-label="password"
        v-model="password"
        :rules="passwordRules"
        required
        variant="outlined"
        color="primary"
        hide-details="auto"
        :type="show1 ? 'text' : 'password'"
        class="mt-2"
        @input="password"
      >
        <template v-slot:append-inner>
          <v-btn color="secondary" icon rounded variant="text">
            <EyeInvisibleOutlined :style="{ color: 'rgb(var(--v-theme-secondary))' }" v-if="show1 == false" @click="show1 = !show1" />
            <EyeOutlined :style="{ color: 'rgb(var(--v-theme-secondary))' }" v-if="show1 == true" @click="show1 = !show1" />
          </v-btn>
        </template>
      </v-text-field>
    </div>
    
    <v-btn color="primary" :loading="isSubmitting" block class="mt-5" variant="flat" size="large" :disabled="valid" type="submit">
      {{ $t('login.signIn') }}
    </v-btn>
    
    <div class="text-right mt-5">
      <router-link :to="{ name: 'ForgotPassword' }" class="forgot-link text-primary text-decoration-none">
        {{ $t('login.forgotPassword') }}
      </router-link>
    </div>

    <!-- Language switcher -->
    <div class="d-flex justify-end mb-4 mt-4">
      <LanguageDD />
    </div>
    <!-- #Language switcher -->

    <!-- App Download Section -->
    <div class="app-download-section">
      <div class="app-download-divider" role="separator">
        <span class="app-download-divider-text">{{ $t('login.orGetTheApp') }}</span>
      </div>
      <div class="app-download-buttons">
        <a
          href="https://apps.apple.com/vn/app/vfc-omr/id6757461952"
          target="_blank"
          rel="noopener noreferrer"
          class="app-download-btn"
        >
          <svg
            class="app-download-icon"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.08-.52 2.72-1.3z"
            />
          </svg>
          <span>{{ $t('login.iosApp') }}</span>
        </a>
        <a
          href="https://play.google.com/store/apps/details?id=com.vfc.omr"
          target="_blank"
          rel="noopener noreferrer"
          class="app-download-btn"
        >
          <svg
            class="app-download-icon"
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z"
            />
          </svg>
          <span>{{ $t('login.androidApp') }}</span>
        </a>
      </div>
    </div>
    <!-- #App Download Section -->
  </Form>
</template>
<style lang="scss">
.loginForm {
  .v-text-field .v-field--active input {
    font-weight: 500;
  }
  .v-field--appended {
    padding-inline-end: 0;
  }

  .app-download-divider {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 22px 0;

    &::before,
    &::after {
      content: '';
      flex: 1;
      height: 1px;
      background-color: #e5e7eb;
    }
  }

  .app-download-divider-text {
    font-size: 0.8125rem;
    color: #6b7280;
    white-space: nowrap;
    line-height: 1.2;
  }

  .app-download-buttons {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: 340px) {
      grid-template-columns: 1fr;
    }
  }

  .app-download-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 42px;
    padding: 0 12px;
    background-color: #ffffff;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    color: #374151;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1;
    text-decoration: none;
    white-space: nowrap;
    transition: background-color 0.15s ease, border-color 0.15s ease;

    &:hover {
      background-color: #f9fafb;
      border-color: #9ca3af;
      color: #374151;
    }

    &:focus-visible {
      outline: 2px solid #9ca3af;
      outline-offset: 2px;
    }
  }

  .app-download-icon {
    flex-shrink: 0;
  }
}
</style>
