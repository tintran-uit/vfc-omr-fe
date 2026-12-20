<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/authStore';
import { consentService } from '@/services/consentService';
import type { ConsentInfo, ConsentPolicy } from '@/types/consent';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const policy = ref<ConsentPolicy | null>(null);
const loading = ref(true);
const loadError = ref('');
const saveError = ref('');
const acknowledged = ref(false);
const submitting = ref(false);

const acceptedName = computed(() => {
  const fullName = authStore.fullName?.trim();
  if (fullName) return fullName;
  const name = (authStore.user as { name?: unknown } | null)?.name;
  return typeof name === 'string' ? name : '';
});

/** API có thể trả envelope `{ success, data, message }` hoặc data trực tiếp. */
function unwrap<T>(response: unknown): T | null {
  if (!response || typeof response !== 'object') return null;
  const record = response as Record<string, unknown>;
  const data = record.data;
  if (data && typeof data === 'object') return data as T;
  return record as T;
}

async function loadPolicy() {
  loading.value = true;
  loadError.value = '';
  try {
    const response = await consentService.getPolicy();
    const data = unwrap<ConsentPolicy>(response);
    if (!data || !data.version || !data.content_sha256) {
      loadError.value = t('consent.loadError');
      return;
    }
    policy.value = data;
  } catch (error) {
    console.error(error);
    loadError.value = t('consent.loadError');
  } finally {
    loading.value = false;
  }
}

async function accept() {
  const current = policy.value;
  if (!current || !acknowledged.value || submitting.value) return;
  submitting.value = true;
  saveError.value = '';
  try {
    const response = await consentService.accept({
      policy_version: current.version,
      policy_hash: current.content_sha256,
      accepted: true,
      accepted_name: acceptedName.value,
      client_platform: 'web',
    });
    const data = unwrap<{ consent?: ConsentInfo | null }>(response);
    authStore.setConsent(
      data?.consent ?? {
        ...(authStore.consent ?? {}),
        required: false,
        enforcement_enabled: authStore.consent?.enforcement_enabled,
        has_accepted_current: true,
        required_policy_version: current.version,
        accepted_policy_version: current.version,
        accepted_at: new Date().toISOString(),
      },
    );
    // Consent xong mới gọi được /users/me (trường hợp trước đó bị chặn) + bật web push
    await authStore.refreshProfile();
    import('@/services/firebaseMessagingService').then(({ ensureWebPush }) => {
      ensureWebPush();
    });
    router.push(authStore.returnUrl || { name: 'Dashboard' });
  } catch (error) {
    console.error(error);
    const message = (error as { message?: string } | null)?.message;
    saveError.value = message || t('consent.acceptError');
  } finally {
    submitting.value = false;
  }
}

onMounted(loadPolicy);
</script>

<template>
  <v-row class="bg-containerBg position-relative" no-gutters>
    <v-col cols="12" class="d-flex align-center">
      <v-container>
        <div class="d-flex justify-center py-6">
          <v-card elevation="0" class="consentBox">
            <v-card elevation="24">
              <v-card-text class="pa-sm-10 pa-6">
                <div v-if="loading" class="d-flex justify-center py-10">
                  <v-progress-circular indeterminate color="primary" />
                </div>

                <v-alert v-else-if="loadError" type="error" variant="tonal" class="mb-4">
                  {{ loadError }}
                  <div class="mt-3">
                    <v-btn color="primary" variant="tonal" @click="loadPolicy">
                      {{ $t('consent.retry') }}
                    </v-btn>
                  </div>
                </v-alert>

                <template v-else-if="policy">
                  <h1 class="text-h5 text-md-h4 font-weight-bold text-center mb-4">
                    {{ policy.title }}
                  </h1>

                  <div v-if="policy.image_url" class="text-center mb-6">
                    <v-img
                      :src="policy.image_url"
                      :alt="policy.title"
                      max-width="420"
                      class="mx-auto consentImage"
                    />
                  </div>

                  <!-- intro & content là HTML do API policy trả về -->
                  <div class="consentHtml mb-4" v-html="policy.intro" />
                  <div class="consentHtml consentHtml--content mb-6" v-html="policy.content" />

                  <v-checkbox
                    v-model="acknowledged"
                    color="primary"
                    hide-details
                    density="comfortable"
                    class="mb-6"
                  >
                    <template #label>
                      <span class="text-body-2 text-high-emphasis">{{ policy.acknowledgement_text }}</span>
                    </template>
                  </v-checkbox>

                  <v-alert v-if="saveError" type="error" variant="tonal" class="mb-4">
                    {{ saveError }}
                  </v-alert>

                  <v-btn
                    color="primary"
                    block
                    size="large"
                    :disabled="!acknowledged"
                    :loading="submitting"
                    @click="accept"
                  >
                    {{ $t('consent.accept') }}
                  </v-btn>

                  <div class="text-center mt-4">
                    <v-btn variant="text" color="secondary" @click="authStore.logout()">
                      {{ $t('logout') }}
                    </v-btn>
                  </div>
                </template>
              </v-card-text>
            </v-card>
          </v-card>
        </div>
      </v-container>
    </v-col>
  </v-row>
</template>

<style scoped lang="scss">
.consentBox {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
}

.consentImage {
  border-radius: 8px;
}

.consentHtml {
  :deep(img) {
    max-width: 100%;
    height: auto;
  }

  :deep(a) {
    color: rgb(var(--v-theme-primary));
  }
}
</style>
