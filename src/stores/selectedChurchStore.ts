import { defineStore } from 'pinia';

export const SELECTED_CHURCH_ID_KEY = 'selected_church_id';

function readStoredChurchId(): number | null {
  try {
    const raw = localStorage.getItem(SELECTED_CHURCH_ID_KEY);
    if (!raw) return null;
    const id = Number(raw);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

/**
 * Church detail gần nhất mà Admin/Overseer đã mở.
 *
 * Dùng cho menu "Church Planting Projections" ở main nav: lưu ở Pinia + localStorage
 * để khi rời trang church detail (hoặc reload) menu vẫn còn.
 */
export const useSelectedChurchStore = defineStore('selectedChurch', {
  state: () => ({
    selectedChurchId: readStoredChurchId(),
  }),
  actions: {
    setSelectedChurchId(id: number | string | null | undefined) {
      const parsed = id != null ? Number(id) : NaN;
      if (!Number.isFinite(parsed) || parsed <= 0) {
        this.clearSelectedChurchId();
        return;
      }
      this.selectedChurchId = parsed;
      localStorage.setItem(SELECTED_CHURCH_ID_KEY, String(parsed));
    },
    clearSelectedChurchId() {
      this.selectedChurchId = null;
      localStorage.removeItem(SELECTED_CHURCH_ID_KEY);
    },
  },
});
