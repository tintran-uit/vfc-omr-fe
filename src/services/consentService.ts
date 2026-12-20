import apiClient from '@/services/apiClient';
import type { AcceptConsentPayload } from '@/types/consent';

export const consentService = {
  /** `GET /consent/policy` — policy hiện hành (bản mới nhất). */
  async getPolicy(showLoading = false) {
    return await apiClient.get('/consent/policy', {}, showLoading, true);
  },
  /** `POST /consent/accept` — ghi nhận người dùng đã chấp thuận policy. */
  async accept(payload: AcceptConsentPayload) {
    // silent: trang consent tự hiển thị lỗi inline
    return await apiClient.post('/consent/accept', payload, true, { silent: true });
  },
};
