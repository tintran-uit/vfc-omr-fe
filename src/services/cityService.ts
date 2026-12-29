import apiClient from '@/services/apiClient';

export type CityPayload = {
  name: string;
  country_id: number | string;
};

export type CityItem = {
  id: number;
  name: string;
  country_id?: number | string | null;
  country_name?: string | null;
  country?: { id?: number | string; name?: string } | null;
};

export type CityListParams = {
  page?: number;
  limit?: number;
  name?: string;
};

export type CityListResponse = {
  items: CityItem[];
  total: number;
  page?: number;
  limit?: number;
  total_pages?: number;
  has_next?: boolean;
  has_previous?: boolean;
};

/** PATCH /cities/:id: server có thể merge vào town đã tồn tại và trả về số bản ghi đã cập nhật. */
export type CityUpdateResult = {
  merged?: boolean;
  city?: CityItem;
  churches_updated?: number;
  users_updated?: number;
  visits_updated?: number;
  events_updated?: number;
};

export const cityService = {
  async getAll() {
    return await apiClient.get(`/cities`);
  },
  async getList(params: CityListParams = {}) {
    return (await apiClient.get(`/cities`, params)) as unknown as CityListResponse;
  },
  async getById(id: number | string) {
    return (await apiClient.get(`/cities/${id}`)) as unknown as CityItem;
  },
  async getAllByCountry(countryId: number | string) {
    return await apiClient.get(`/cities/country/${countryId}`);
  },
  async create(data: CityPayload) {
    return await apiClient.post(`/cities`, data);
  },
  async update(id: number | string, data: CityPayload) {
    return (await apiClient.patch(`/cities/${id}`, data)) as unknown as CityUpdateResult;
  },
  async del(id: number | string) {
    return await apiClient.del(`/cities/${id}`);
  },
};
