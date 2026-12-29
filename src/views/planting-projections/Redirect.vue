<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useSelectedChurchStore } from '@/stores/selectedChurchStore';
import { dashboardService } from '@/services/dashboardService';

const router = useRouter();
const authStore = useAuthStore();
const selectedChurchStore = useSelectedChurchStore();

const redirectToProjectionList = async () => {
  let churchId = (authStore.user?.church_id ?? null) as number | string | null;
  try {
    const profile = await dashboardService.getProfile();
    churchId = profile?.dashboard_info?.church_id ?? churchId;
  } catch {
    // giữ fallback từ authStore.user.church_id
  }

  // Admin/Overseer không có church_id → dùng church detail đã mở gần nhất.
  churchId = churchId ?? selectedChurchStore.selectedChurchId;

  if (churchId) {
    router.replace({ name: 'PlantingProjectionList', params: { churchId } });
    return;
  }

  router.replace({ name: 'ChurchList' });
};

onMounted(() => {
  redirectToProjectionList();
});
</script>

<template>
  <v-container class="py-8">
    <v-progress-circular
      indeterminate
      color="primary"
    />
  </v-container>
</template>

<style scoped lang="scss">
</style>
