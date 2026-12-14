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
}
</style>
