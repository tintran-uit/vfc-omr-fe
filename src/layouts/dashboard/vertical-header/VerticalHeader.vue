<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { dashboardService } from '@/services/dashboardService';
import { useCustomizerStore } from '../../../stores/customizer';
// icons
// import { MenuFoldOutlined, WindowsOutlined, TranslationOutlined, SettingOutlined, SearchOutlined, MenuOutlined } from '@ant-design/icons-vue';
import { MenuOutlined } from '@ant-design/icons-vue';


// dropdown imports
import LanguageDD from './LanguageDD.vue';
import NotificationDD from './NotificationDD.vue';
import ProfileDD from './ProfileDD.vue';
import MegaMenuDD from './MegaMenuDD.vue';
import Searchbar from './SearchBarPanel.vue';
import MessageDD from './MessageDD.vue';
import FullScreen from './FullScreen.vue';
import defaultAvatar from '@/assets/images/users/avatar-1.png'
import { useAuthStore } from '@/stores/authStore';

const customizer = useCustomizerStore();
const priority = ref(customizer.setHorizontalLayout ? 0 : 0);
watch(priority, (newPriority) => {
  // yes, console.log() is a side effect
  priority.value = newPriority;
});

const authStore = useAuthStore();
const avatarUrl = computed(() => {
  return authStore.user?.photo_url || defaultAvatar
})

const profileMeta = ref('');

function namesOf(items?: { name?: string }[]) {
  return items?.map((item) => item?.name).filter(Boolean).join(', ') ?? '';
}

function roleLabel(user: Record<string, any> | null, roleName: string) {
  if (!authStore.isRolePastorLeader) return roleName;
  const title = String(user?.title ?? '').trim();
  return title || roleName;
}

function joinMeta(parts: Array<string | undefined | null>) {
  return parts.map((part) => String(part ?? '').trim()).filter(Boolean).join(' · ');
}

async function loadProfileMeta() {
  const user = authStore.user as Record<string, any> | null;
  const roleName = String(user?.role?.name || user?.role_name || '').trim();
  if (!user) {
    profileMeta.value = '';
    return;
  }

  try {
    if (authStore.can('dashboard.overseer')) {
      const data = await dashboardService.getOversight(false);
      profileMeta.value = joinMeta([
        data?.overseer_profile?.role_name || roleName,
        namesOf(data?.overseer_permissions?.allowedIds?.geographicalRegionIds),
      ]);
      return;
    }
    if (authStore.can('dashboard.admin')) {
      const data = await dashboardService.getProfile(false);
      const profile = data?.admin_profile ?? data?.overseer_profile ?? data?.user_profile ?? data?.user;
      const permissions = data?.admin_permissions ?? data?.overseer_permissions;
      profileMeta.value = joinMeta([
        profile?.role_name || profile?.role?.name || roleName,
        namesOf(permissions?.allowedIds?.geographicalRegionIds),
      ]);
      return;
    }
  } catch {
    profileMeta.value = roleLabel(user, roleName);
    return;
  }

  profileMeta.value = roleLabel(user, roleName);
}

watch(() => authStore.user?.id, () => {
  loadProfileMeta();
}, { immediate: true });

const switchingBack = ref(false);
const onSwitchBack = async () => {
  switchingBack.value = true;
  try {
    await authStore.switchBack();
  } finally {
    switchingBack.value = false;
  }
};
</script>

<template>
  <v-app-bar elevation="0" :priority="priority" height="60">
    <!-- <v-btn
      class="hidden-md-and-down text-secondary me-3"
      color="darkText"
      icon
      rounded="sm"
      variant="text"
      @click.stop="customizer.SET_MINI_SIDEBAR(!customizer.mini_sidebar)"
      size="small"
    >
      <MenuFoldOutlined :style="{ fontSize: '16px' }" />
    </v-btn>
    <v-btn
      class="hidden-lg-and-up text-secondary ms-3"
      color="darkText"
      icon
      rounded="sm"
      variant="text"
      @click.stop="customizer.SET_SIDEBAR_DRAWER"
      size="small"
    >
      <MenuFoldOutlined :style="{ fontSize: '16px' }" />
    </v-btn> -->
    <v-btn
      class="hidden-lg-and-up text-secondary ms-3"
      color="darkText"
      icon
      rounded="sm"
      variant="text"
      size="small"
      @click.stop="customizer.SET_SIDEBAR_DRAWER"
    >
      <MenuOutlined :style="{ fontSize: '16px' }" />
    </v-btn>

    <!-- search mobile -->
    <!-- <v-menu :close-on-content-click="false" class="hidden-lg-and-up" offset="10, 0">
      <template v-slot:activator="{ props }">
        <v-btn
          class="hidden-lg-and-up text-secondary ms-1"
          color="lightsecondary"
          icon
          rounded="sm"
          variant="flat"
          size="small"
          v-bind="props"
        >
          <SearchOutlined :style="{ fontSize: '17px' }" />
        </v-btn>
      </template>
      <v-sheet class="search-sheet v-col-12 pa-0" width="320">
        <v-text-field persistent-placeholder placeholder="Search here.." color="primary" variant="solo" hide-details>
          <template v-slot:prepend-inner>
            <SearchOutlined :style="{ fontSize: '17px' }" />
          </template>
        </v-text-field>
      </v-sheet>
    </v-menu> -->

    <!-- ---------------------------------------------- -->
    <!-- Search part -->
    <!-- ---------------------------------------------- -->
    <v-sheet class="d-none d-lg-block" width="250">
      
    </v-sheet>

    <!---/Search part -->

    <v-spacer />
    <!-- ---------------------------------------------- -->
    <!---right part -->
    <!-- ---------------------------------------------- -->

    <!-- ---------------------------------------------- -->
    <!-- Messages -->
    <!-- ---------------------------------------------- -->
    <!-- <v-menu :close-on-content-click="false" offset="10, 320">
      <template v-slot:activator="{ props }">
        <v-btn
          icon
          class="text-secondary hidden-sm-and-down d-lg-block d-none"
          color="darkText"
          rounded="sm"
          size="small"
          variant="text"
          v-bind="props"
        >
          <WindowsOutlined :style="{ fontSize: '16px' }" />
        </v-btn>
      </template>
      <v-sheet width="1024" height="325" rounded="md" class="d-lg-block d-none">
        <MegaMenuDD />
      </v-sheet>
    </v-menu> -->
    <!-- ---------------------------------------------- -->
    <!-- translate -->
    <!-- ---------------------------------------------- -->
    <!-- <v-menu location="bottom" offset="6, 80">
      <template v-slot:activator="{ props }">
        <v-btn icon class="ms-sm-2 ms-1" color="darkText" rounded="sm" size="small" v-bind="props">
          <TranslationOutlined :style="{ fontSize: '16px' }" />
        </v-btn>
      </template>
      <v-sheet rounded="md" width="200">
        
      </v-sheet>
    </v-menu> -->
    <v-btn
      v-if="authStore.isImpersonating"
      class="switch-back-btn text-none me-2"
      color="primary"
      variant="tonal"
      rounded="sm"
      prepend-icon="$accountArrowLeft"
      :loading="switchingBack"
      @click="onSwitchBack"
    >
      <span class="d-none d-sm-inline">{{ $t('switchBack') }}</span>
    </v-btn>
    <LanguageDD />

    <!-- ---------------------------------------------- -->
    <!-- Notification -->
    <!-- ---------------------------------------------- -->
    <!-- <NotificationDD /> -->

    <!-- ---------------------------------------------- -->
    <!-- Message -->
    <!-- ---------------------------------------------- -->
    <!-- <MessageDD /> -->

    <!-- ---------------------------------------------- -->
    <!-- Fullscreen -->
    <!-- ---------------------------------------------- -->
    <!-- <FullScreen /> -->

    <!-- ---------------------------------------------- -->
    <!-- Customizer -->
    <!-- ---------------------------------------------- -->
    <!-- <v-btn
      class="customizer-btn ms-sm-2 ms-1"
      icon
      color="darkText"
      rounded="sm"
      size="small"
      variant="text"
      @click.stop="customizer.SET_CUSTOMIZER_DRAWER(!customizer.Customizer_drawer)"
    >
      <SettingOutlined class="icon" :style="{ fontSize: '16px' }" />
    </v-btn> -->

    <!-- ---------------------------------------------- -->
    <!-- User Profile -->
    <!-- ---------------------------------------------- -->
    <v-menu :close-on-content-click="false" offset="8, 0">
      <template v-slot:activator="{ props }">
        <v-btn class="profileBtn" variant="text" rounded="sm" v-bind="props">
          <div class="d-flex align-center">
            <v-avatar class="me-sm-2 me-0">
              <img :src="avatarUrl" :alt="authStore.fullName" />
            </v-avatar>
            <span class="profile-identity d-none d-sm-flex">
              <span class="profile-identity__name">{{ authStore.fullName }}</span>
              <span v-if="profileMeta" class="profile-identity__meta">{{ profileMeta }}</span>
            </span>
          </div>
          <v-icon class="ms-2 flex-shrink-0 d-sm-block">$menuDown</v-icon>
        </v-btn>
      </template>
      <v-sheet rounded="md" width="290">
        <ProfileDD />
      </v-sheet>
    </v-menu>

    <!-- Logout -->
    <v-btn
    icon
    color="darkText"
    rounded="sm"
    variant="text"
    @click="authStore.logout()"
    class="mr-2"
  >
    <v-icon>$logout</v-icon>
  </v-btn>
     <!-- #Logout -->
  </v-app-bar>
</template>

<style scoped>
.profile-identity {
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  max-width: 240px;
  line-height: 1.2;
}

.profile-identity__name {
  max-width: 100%;
  overflow: hidden;
  color: rgb(var(--v-theme-on-surface));
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-identity__meta {
  max-width: 100%;
  margin-top: 2px;
  overflow: hidden;
  color: #8e8e93;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
