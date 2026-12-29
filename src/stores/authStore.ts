import { authService } from '@/services/authService';
import { defineStore } from 'pinia';
import { router } from '@/router';
import { ROLE_ADMIN, ROLE_OVERSEER, ROLE_PASTOR_LEADER, ROLE_SUPER_ADMIN } from '@/constants/roleConstant';
import { clearSessionAndGoLogin, IMPERSONATOR_TOKEN_KEY } from '@/utils/session';
import { markUserActivity } from '@/services/idleLogoutService';
import { usePastorChurchStore } from '@/stores/pastorChurchStore';
import { useSelectedChurchStore } from '@/stores/selectedChurchStore';
import type { ConsentInfo } from '@/types/consent';

function readStoredConsent(): ConsentInfo | null {
  try {
    const raw = localStorage.getItem('consent');
    return raw ? (JSON.parse(raw) as ConsentInfo) : null;
  } catch {
    return null;
  }
}

/** Thông tin user tối thiểu từ response login (dùng khi /users/me bị chặn bởi consent). */
function loginUserFallback(user: unknown): Record<string, unknown> {
  const data = user && typeof user === 'object' ? (user as Record<string, unknown>) : {};
  return {
    name: data.name ?? null,
    first_name: data.name ?? null,
    role: { id: data.role_id ?? null, name: data.roles ?? null },
  };
}
const pastorLeaderPermissions = [
  'user.read',
  'user.create',
  'user.update',
  'church.read',
  'church.update',
  'church.create',
  'report.church',
  'report.church-status',
  'report.my-directory',
  'resource.read',
  'relating.update',
  'relating.request-info',
  'faq.read',
  'church-planting.read',
  'church-planting.create',
  'church-planting.print',
  'church-planting.print-preview',
  'dashboard.my-church',
  'report.my-directory.users',
];

const overseerPermissions = [
  'user.read',
  'user.create',
  'user.update',
  'church.read',
  'church.update',
  'church.create',
  'report.church',
  'report.church-status',
  'report.my-directory',
  'report.visit',
  'report.multi-church',
  'report.leaders-spreadsheet',
  'report.leaders-graph',
  'report.overseer-goals',
  'report.overseer-goals-actuals',
  'resource.read',
  'relating.update',
  'faq.read',
  'watch-list.read',
  'watch-list.create',
  'watch-list.report',
  'overseer-goal.read',
  'dashboard.home',
  'dashboard.overseer',
  'church-planting.read',
  'church-planting.create',
  'church-planting.print',
  'church-planting.print-preview',
  'church-planting.delete',
  'user.oversight.read',
  'report.my-directory.overseers',
]

const adminPermissions = [
  ...overseerPermissions.filter(
    (permission) =>
      permission !== 'report.overseer-goals' &&
      permission !== 'dashboard.overseer' &&
      permission !== 'report.visit',
  ),
  'user.delete',
  'user.switch',
  'church.clone',
  'church.merge',
  'church.disable',
  'church.enable',
  'church.delete',
  'user.read-overseer',

  'church-networks.read',
  'church-networks.create',
  'church-types.read',
  'church-types.create',
  'church-regions.read',
  'church-regions.create',
  'geographical-regions.read',
  'geographical-regions.create',
  'language-regions.read',
  'language-regions.create',
  'countries.read',
  'countries.create',
  'languages.read',
  'languages.create',

  'faq.create',
  'faq.update',
  'faq.delete',

  'resource.create',
  'resource.update',
  'resource.delete',

  'relating.request-info',

  'event-types.read',
  'event-types.create',
  'event-types.update',
  'event-types.delete',

  'report.overseer-reg-goals',
  'report.overseer-goals-3yr',
  'report.overseer-goals-actuals-3yr',
  'report.overseer-access-rights',
  'dashboard.admin',
  'attachment.delete',
  'user.password-reset',
  'settings.bible-verse',
  'settings.town-descriptor-report',
];

const superAdminPermissions = adminPermissions.filter(
  (permission) => !permission.startsWith('event-types.'),
);

function permissionsForRole(roleId: number | undefined | null): string[] {
  if (roleId === ROLE_PASTOR_LEADER) {
    return [...pastorLeaderPermissions].map((p) => p.toLowerCase());
  }
  if (roleId === ROLE_OVERSEER) {
    return [...overseerPermissions].map((p) => p.toLowerCase());
  }
  if (roleId === ROLE_ADMIN) {
    return [...adminPermissions].map((p) => p.toLowerCase());
  }
  if (roleId === ROLE_SUPER_ADMIN) {
    return [...superAdminPermissions].map((p) => p.toLowerCase());
  }
  const raw = JSON.parse(localStorage.getItem('permissions') || '[]') as string[];
  return raw.map((p) => String(p).toLowerCase());
}

export const useAuthStore = defineStore('auth', {
  state: () => {
    const user = (() => {
      try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })() as Record<string, unknown> | null;
    const roleId = user?.role?.id;
    const permissions = permissionsForRole(roleId);
    if (user && permissions.length) {
      localStorage.setItem('permissions', JSON.stringify(permissions));
    }
    return {
      user,
      token: localStorage.getItem('token') || null,
      impersonatorToken: localStorage.getItem(IMPERSONATOR_TOKEN_KEY) || null,
      consent: readStoredConsent(),
      returnUrl: null,
      permissions,
      role: null,
    };
  },
  actions: {
    setConsent(consent: ConsentInfo | null) {
      this.consent = consent && typeof consent === 'object' ? consent : null;
      if (this.consent) {
        localStorage.setItem('consent', JSON.stringify(this.consent));
      } else {
        localStorage.removeItem('consent');
      }
    },
    /** Tải lại profile hiện tại (vd sau khi accept consent nếu trước đó /users/me bị chặn). */
    async refreshProfile() {
      try {
        const fullyUserData = await authService.getMe();
        localStorage.setItem('user', JSON.stringify(fullyUserData));
        this.user = fullyUserData;

        this.permissions = permissionsForRole(this.user?.role?.id);
        localStorage.setItem('permissions', JSON.stringify(this.permissions));
      } catch (error) {
        console.error(error);
      }
    },
    async login(username: string, password: string) {
      const response = await authService.login(username, password);
      // API có thể trả envelope `{ success, data: { token, consent, user }, message }`
      // hoặc token ở top-level (response cũ).
      const payload = ((response as { data?: unknown } | null)?.data ?? response ?? {}) as Record<string, unknown>;
      const token = (payload.token ?? (response as { token?: unknown } | null)?.token) as string;
      const consent = (payload.consent ?? (response as { consent?: unknown } | null)?.consent ?? null) as ConsentInfo | null;
      if (!token) {
        throw new Error('Login failed');
      }

      this.token = token;
      this.impersonatorToken = null;

      localStorage.setItem('token', token);
      localStorage.removeItem(IMPERSONATOR_TOKEN_KEY);
      markUserActivity(true);
      this.setConsent(consent);

      let fullyUserData: Record<string, unknown> | null = null;
      try {
        fullyUserData = (await authService.getMe()) as Record<string, unknown> | null;
      } catch (error) {
        // Chưa consent có thể bị server chặn /users/me → vẫn cho sang trang consent
        // với thông tin tối thiểu từ response login.
        if (!this.requiresConsent) throw error;
        fullyUserData = loginUserFallback(payload.user);
      }
      localStorage.setItem('user', JSON.stringify(fullyUserData));
      this.user = fullyUserData;

      this.permissions = permissionsForRole(this.user?.role?.id);
      localStorage.setItem('permissions', JSON.stringify(this.permissions));
      useSelectedChurchStore().clearSelectedChurchId();

      // Bắt buộc chấp thuận consent trước khi sử dụng hệ thống
      if (this.requiresConsent) {
        router.push({ name: 'Consent' });
        return;
      }

      import('@/services/firebaseMessagingService').then(({ ensureWebPush }) => {
        ensureWebPush();
      });

      // redirect to previous url or default to home page
      router.push(this.returnUrl || {name: 'Dashboard'});
    },
    async applyToken(token: string) {
      this.token = token;
      localStorage.setItem('token', token);
      markUserActivity(true);
      this.setConsent(null);

      const fullyUserData = await authService.getMe();
      localStorage.setItem('user', JSON.stringify(fullyUserData));
      this.user = fullyUserData;

      this.permissions = permissionsForRole(this.user?.role?.id);
      localStorage.setItem('permissions', JSON.stringify(this.permissions));
      usePastorChurchStore().clearSelectedChurchId();
      useSelectedChurchStore().clearSelectedChurchId();
    },
    async switchToUser(targetUserId: number | string) {
      const result = await authService.switchUser(targetUserId);
      if (!result?.token) return;

      // Keep the very first admin token if the admin switches more than once.
      if (!this.impersonatorToken) {
        const adminToken = result.original_token || this.token;
        this.impersonatorToken = adminToken;
        localStorage.setItem(IMPERSONATOR_TOKEN_KEY, adminToken);
      }

      await this.applyToken(result.token);
      const consent = (result.consent ?? null) as ConsentInfo | null;
      if (consent) this.setConsent(consent);
      router.push(this.requiresConsent ? { name: 'Consent' } : { name: 'Dashboard' });
    },
    async switchBack() {
      const adminToken = this.impersonatorToken;
      if (!adminToken) return;

      this.impersonatorToken = null;
      localStorage.removeItem(IMPERSONATOR_TOKEN_KEY);

      await this.applyToken(adminToken);
      router.push({ name: 'UserList' });
    },
    logout() {
      this.user = null;
      this.token = null;
      this.impersonatorToken = null;
      this.consent = null;
      this.permissions = []
      this.returnUrl = null;
      usePastorChurchStore().clearSelectedChurchId();
      useSelectedChurchStore().clearSelectedChurchId();
      clearSessionAndGoLogin();
    },
    can(permissions: string | string[]) {
      if (!this.permissions) return false;
    
      if (Array.isArray(permissions)) {
        return permissions.some(p => this.permissions.includes(String(p).toLowerCase()));
      }
    
      return this.permissions.includes(String(permissions).toLowerCase());
    },
    // isRoleAdmin() {
    //   return this.user?.role?.id === ROLE_ADMIN;
    // },
    // isRoleOverseer() {
    //   return this.user?.role?.id === ROLE_OVERSEER;
    // },
    // isRolePastorLeader() {
    //   return this.user?.role?.id === ROLE_PASTOR_LEADER;
    // },
    // isRoleSuperAdmin() {
    //   return this.user?.role?.id === ROLE_SUPER_ADMIN;
    // }
  },
  getters: {
    /** true khi người dùng bắt buộc phải chấp thuận consent mới được dùng hệ thống */
    requiresConsent: (state) => state.consent?.required === true,
    fullName: (state) => {
      return [state.user?.first_name, state.user?.last_name]
        .filter(Boolean)
        .join(' ')
    },
    avatarUrl: (state) => {
      return state.user?.photo_url ?? 'https://placehold.co/128x128.png';
    },
    isImpersonating: (state) => !!state.impersonatorToken,
    countryId: (state) => {
      return state.user?.country_id || null;
    },
    isRoleAdmin: (state) => {
      return state.user?.role?.id === ROLE_ADMIN;
    },
    isRoleOverseer: (state) => {
      return state.user?.role?.id === ROLE_OVERSEER;
    },
    isRolePastorLeader: (state) => {
      return state.user?.role?.id === ROLE_PASTOR_LEADER;
    },
    isRoleSuperAdmin: (state) => {
      return state.user?.role?.id === ROLE_SUPER_ADMIN;
    }
  }
});
