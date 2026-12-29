import apiClient from '@/services/apiClient';
import { update } from 'lodash';

export type MergeChurchSummary = {
  id: number;
  name: string;
  disabled?: boolean;
  parent_id?: number | null;
  msc_parent_id?: number | null;
  is_msc?: boolean;
  is_first_msc?: boolean;
};

export type MergeImpactSummary = Record<string, number>;

export type MergePreview = {
  primary_church: MergeChurchSummary;
  secondary_church: MergeChurchSummary;
  can_merge: boolean;
  blocking_reasons: string[];
  hierarchy_warnings: string[];
  impact_summary: MergeImpactSummary;
};

export type MergePayload = {
  secondary_church_id: number | string;
  reason: string;
};

export const churchService  = {
    async getList(params = {}, loading = true) {
      return await apiClient.get(`/churches`, params, loading);
    },
    async getEnabledList(params = {}) {
      const myParams = { ...params, disabled: false };
      return await apiClient.get(`/churches`, myParams);
    },
    async getDisabledList(params = {}) {
      const myParams = { ...params, disabled: true };
      return await apiClient.get(`/churches`, myParams);
    },
    async getMapLocations(params = {}, showLoading = false) {
      return await apiClient.get(`/churches/map-locations`, params, showLoading);
    },
    async getListDaughter(parentId, params = {}, showLoading = true) {
      const myParams = { ...params, parent_id: parentId };
      return await apiClient.get(`/churches`, myParams, showLoading);
    },
    async getById(id, showLoading = true) {
      return await apiClient.get(`/churches/${id}`, {}, showLoading);
    },
    async get(id, showLoading = true) {
      return await apiClient.get(`/churches/${id}`, {}, showLoading);
    },
    async create(data) {
      return await apiClient.post(`/churches`, data);
    },
    async createWithNewPastor(data) {
      return await apiClient.post(`/churches/with-user`, data);
    },
    async update(id, data) {
      return await apiClient.patch(`/churches/${id}`, data);
    },
    async del(id) {
      return await apiClient.del(`/churches/${id}`);
    },
    async getFormData() {
      return await apiClient.get(`/churches/form-data`)
    },
    async disable(id, reason = '') {
      return await apiClient.patch(`/churches/${id}/disable`, {
        disabled_reason: reason
      })
    },
    async enable(id) {
      return await apiClient.patch(`/churches/${id}/enable`)
    },
    async mergePreview(id, data: { secondary_church_id: number | string }) {
      return (await apiClient.post(`/churches/${id}/merge/preview`, data)) as unknown as MergePreview;
    },
    async merge(id, data: MergePayload) {
      return await apiClient.post(`/churches/${id}/merge`, data);
    },
    async getDefaultFormData() {
      return await apiClient.get(`/churches/defaults`)
    }
}