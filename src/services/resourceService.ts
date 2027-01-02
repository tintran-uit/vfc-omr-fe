import apiClient from "@/services/apiClient";

function unwrapData<T>(resp: unknown): T {
  if (resp && typeof resp === "object" && "data" in resp) {
    return (resp as { data: T }).data;
  }
  return resp as T;
}

export type ResourceFile = {
  id: number;
  resource_id: number;
  filename: string;
  part_no: number;
  format_id: number;
  sort_order: number;
  path: string;
  url: string;
  created?: string;
  modified?: string;
  is_ai_translated?: boolean;
  lang: string;
};

export type ResourceNode = {
  id: number;
  parent_id: number | null;
  name: string;
  short_description?: string | null;
  graphic_path?: string;
  available_languages?: string[];
  sort_order?: number;
};

export type ResourceWeblink = {
  id: number;
  resource_id: number;
  title?: string | null;
  icon?: string | null;
  link: string;
  lang?: string;
  sort_order?: number;
  created?: string;
  modified?: string;
};

export type ResourceDetail = ResourceNode & {
  files?: ResourceFile[];
  weblinks?: ResourceWeblink[];
  children?: ResourceNode[];
};

export type ResourceWeblinkPayload = {
  resource_id: number | string;
  link: string;
};

export type ResourceFormat = {
  id: number;
  name: string;
  description?: string | null;
};

export type ResourcePayload = {
  name: string;
  parent_id?: number | null;
  short_description?: string;
  graphic_path?: string;
  available_languages?: string[];
  sort_order?: number;
  file_ids?: number[];
  child_ids?: number[];
};

export type UploadResourceFilePayload = {
  file: File;
  resource_id: number;
  format_id: number;
  part_no: number;
  is_ai_translated: number | boolean;
  lang: string;
};

export type UpdateResourceFilePayload = {
  filename: string;
  format_id: number;
  part_no: number;
  lang: string;
  is_ai_translated: boolean;
};

export type ResourceFileOrder = { file_id: number; sort_order: number };
export type ResourceChildOrder = { resource_id: number; sort_order: number };

type ListParams = {
  name?: string;
  root_only?: boolean;
  parent_id?: number | string;
};

function cleanParams(params: ListParams) {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = v as string | number | boolean;
  }
  return out;
}

function bySortOrder(a: ResourceNode, b: ResourceNode) {
  return (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name);
}

export const resourceService = {
  /**
   * The trailing slash is required: `/resources` answers with a 301 that carries no
   * CORS headers, so the browser blocks it before the redirect is followed.
   */
  async list(params: ListParams = {}, showLoading = true) {
    const raw = await apiClient.get("/resources/", cleanParams(params), showLoading);
    const data = unwrapData<ResourceNode[]>(raw);
    return Array.isArray(data) ? [...data].sort(bySortOrder) : [];
  },

  async listRoot(name?: string, showLoading = true) {
    return await this.list({ root_only: true, name }, showLoading);
  },

  async listChildren(parentId: number | string, name?: string, showLoading = true) {
    return await this.list({ parent_id: parentId, name }, showLoading);
  },

  async getById(id: number | string, showLoading = true) {
    const raw = await apiClient.get(`/resources/${id}`, {}, showLoading);
    return unwrapData<ResourceDetail>(raw);
  },

  /** Walks up `parent_id` so a folder opened via direct URL still renders its full path. */
  async getAncestors(parentId: number | null | undefined, maxDepth = 10) {
    const trail: ResourceNode[] = [];
    let current = parentId;
    let depth = 0;

    while (current != null && depth < maxDepth) {
      const node = await this.getById(current, false);
      if (!node?.id) break;
      trail.unshift(node);
      current = node.parent_id;
      depth += 1;
    }

    return trail;
  },

  // ------------------------------ Admin ------------------------------

  /** `GET /resources/formats` — danh sách format file (Transcript, Audio, Powerpoint...). */
  async listFormats(showLoading = false) {
    const raw = await apiClient.get("/resources/formats", {}, showLoading, true);
    const data = unwrapData<ResourceFormat[]>(raw);
    return Array.isArray(data) ? data : [];
  },

  /** `POST /resources` — tạo resource mới. */
  async create(payload: ResourcePayload) {
    const raw = await apiClient.post("/resources", payload);
    return unwrapData<ResourceDetail>(raw);
  },

  /** `PATCH /resources/:id` — cập nhật resource. */
  async update(id: number | string, payload: ResourcePayload) {
    const raw = await apiClient.patch(`/resources/${id}`, payload);
    return unwrapData<ResourceDetail>(raw);
  },

  /** `DELETE /resources/:id` — xoá resource. */
  async remove(id: number | string) {
    return await apiClient.del(`/resources/${id}`, {});
  },

  /** `POST /resources/files/upload` — multipart/form-data. */
  async uploadFile(payload: UploadResourceFilePayload) {
    const formData = new FormData();
    formData.append("file", payload.file);
    formData.append("resource_id", String(payload.resource_id));
    formData.append("format_id", String(payload.format_id));
    formData.append("part_no", String(payload.part_no));
    formData.append("is_ai_translated", String(payload.is_ai_translated));
    formData.append("lang", payload.lang);
    return await apiClient.postFormData("/resources/files/upload", formData);
  },

  /** `PATCH /resources/files/:id` — sửa thông tin file. */
  async updateFile(fileId: number | string, payload: UpdateResourceFilePayload) {
    return await apiClient.patch(`/resources/files/${fileId}`, payload);
  },

  /** `DELETE /resources/files/:id` — xoá file. */
  async deleteFile(fileId: number | string) {
    return await apiClient.del(`/resources/files/${fileId}`, {});
  },

  /** `PUT /resources/:id/files/reorder` — sắp xếp file trong resource. */
  async reorderFiles(resourceId: number | string, orders: ResourceFileOrder[]) {
    return await apiClient.put(`/resources/${resourceId}/files/reorder`, {
      file_orders: orders,
    });
  },

  /** `POST /resources/weblinks` — thêm 1 web link (nhiều link → gọi nhiều lần). */
  async createWeblink(payload: ResourceWeblinkPayload) {
    return await apiClient.post("/resources/weblinks", payload);
  },

  /** `PATCH /resources/weblinks/:id` — sửa link của web link. */
  async updateWeblink(id: number | string, payload: ResourceWeblinkPayload) {
    return await apiClient.patch(`/resources/weblinks/${id}`, payload);
  },

  /** `DELETE /resources/weblinks/:id` — body gửi kèm `{ resource_id, link }`. */
  async deleteWeblink(id: number | string, payload: ResourceWeblinkPayload) {
    return await apiClient.instance.delete(`/resources/weblinks/${id}`, {
      data: payload,
    });
  },

  /** `PUT /resources/:id/children/reorder` — sắp xếp resource con. */
  async reorderChildren(resourceId: number | string, orders: ResourceChildOrder[]) {
    return await apiClient.put(`/resources/${resourceId}/children/reorder`, {
      child_orders: orders,
    });
  },
};
