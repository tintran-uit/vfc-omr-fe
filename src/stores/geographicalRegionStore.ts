import { geographicalRegionService } from '@/services/geographicalRegionService'
import { defineStore } from 'pinia'
import { flatten } from '@/utils/objectUtil';

export const useGeographicalRegionStore = defineStore('geographicalRegion', {
  state: () => ({
    options: [] as Array<{ id: number; name: string; level: number }>,
    loading: false,
    loaded: false,
  }),
  actions: {
    async fetchForOptions(force = false) {
      if (this.loaded && !force) return
      try {
        this.loading = true
        const {items} = await geographicalRegionService.getAll()

        const options = flatten(items, (node, level) => ({
          id: node.id,
          name: "_".repeat(level) + " " + node.name,
          // 1-based depth of the region in the tree; used to colour the options.
          level: Number(node.level ?? level + 1),
        }));
        
        this.options = options
      } catch(e) {
        console.log('error', e)
      } finally {
        this.loaded = true
        this.loading = false
      }
    },
  },
  getters: {
    asyncOptions(state) {
      this.fetchForOptions();// @todo: remove this line to enable caching
      // if (!state.loaded && !state.loading) {
      //   this.fetchForOptions()
      // }
      return state.options
    },
  }
})