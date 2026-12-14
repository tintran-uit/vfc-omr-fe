import apiClient from '@/services/apiClient';

export const authService  = {
    async login(email, password) {
        return await apiClient.post(
            '/login',
            { username: email, password },
            true,
            { silent: true, skipAuthRedirect: true }
        );
    },
    async getMe() {
        return await apiClient.get(`/users/me`);
    },
    async switchUser(targetUserId: number | string) {
        return await apiClient.post('/auth/switch-user', { target_user_id: Number(targetUserId) });
    }
}
