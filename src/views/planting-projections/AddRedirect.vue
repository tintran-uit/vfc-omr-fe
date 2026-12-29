<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useSelectedChurchStore } from '@/stores/selectedChurchStore';
import { dashboardService } from '@/services/dashboardService';

const router = useRouter();
const authStore = useAuthStore();
const selectedChurchStore = useSelectedChurchStore();

onMounted(async () => {
  let churchId = (authStore.user?.church_id ?? null) as number | string | null;
  try {
    const profile = await dashboardService.getProfile();
    churchId = profile?.dashboard_info?.church_id ?? churchId;
  } catch {
    // keep fallback
  }

  // Admin/Overseer không có church_id → dùng church detail đã mở gần nhất.
  churchId = churchId ?? selectedChurchStore.selectedChurchId;

  if (churchId) {
    await router.replace({
      name: 'PlantingProjectionAdd',
      params: { churchId: String(churchId) },
    });
    return;
  }
  await router.replace({ name: 'ChurchList' });
});
</script>

<template>
  <v-container class="py-8 d-flex justify-center">
    <v-progress-circular indeterminate color="primary" />
  </v-container>
</template>
