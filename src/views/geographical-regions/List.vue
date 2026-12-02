<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from "vue-router";
import { geographicalRegionService } from '@/services/geographicalRegionService';
import DataTable from '@/components/tables/DataTable.vue';
import tableSchema from '@/table-schemas/geographicalRegionTableSchema';
import TablePageShell from "@/components/shared/TablePageShell.vue";
import TableSearchBox from "@/components/tables/TableSearchBox.vue";
import { geographicalRegionLevelColor } from '@/constants/geographicalRegionConstant';

defineOptions({ name: "GeographicalRegionsList" });

const router = useRouter()
const items = ref([])
const searches = ref([])
const page = ref(1)
const itemsPerPage = ref(25)
const sortBy = ref([{ key: 'id', order: 'desc' }])

const fetchData = async () => {
  const flattenedItems = await geographicalRegionService.getAllFlattened()
  items.value = flattenedItems
}

const onEdit = (item: unknown) => {
  const it = item as { id: number | string }
  router.push({ name: 'GeographicalRegionsEdit', params: { id: it.id } })
}

const onDelete = async (item: unknown) => {
  const it = item as { id: number | string }
  await geographicalRegionService.del(it.id)

  fetchData()
}

onMounted(() => {
  fetchData()
})

const onSearch = () => {
  page.value = 1
}

/** Each level of the region tree keeps its own colour (see geographicalRegionConstant). */
function levelColor(level: number) {
  return geographicalRegionLevelColor(level)
}
</script>

<template>
  <TablePageShell title-key="geographicalRegions.listTitle">
    <template #header-right>
      <TableSearchBox
        v-model:searches="searches"
        :searches-config="tableSchema.searches"
        @search="onSearch"
      />
      <v-btn
        color="primary"
        variant="outlined"
        @click="router.push({ name: 'GeographicalRegionsAdd' })"
      >
        <v-icon>$plus</v-icon> {{ $t('addNew') }}
      </v-btn>
    </template>

    <DataTable
      v-model:page="page"
      v-model:items-per-page="itemsPerPage"
      v-model:sort-by="sortBy"
      v-model:searches="searches"
      :headers="tableSchema.headers"
      :items="items"
      :enabled-actions="['edit', 'delete']"
      @action:delete="onDelete"
      @action:edit="onEdit"
    >
      <template v-slot:[`item.name`]="{ item }">
        <template
          v-for="(segment, index) in item.namePath"
          :key="`${index}-${segment}`"
        >
          <span
            v-if="index > 0"
            class="text-grey"
          >
            &nbsp;>&nbsp;
          </span>

          <span
            :style="{
              color: levelColor(index + 1),
              opacity: index < item.namePath.length - 1 ? 0.75 : 1,
            }"
          >
            {{ segment }}
          </span>
        </template>
      </template>
    </DataTable>
  </TablePageShell>
</template>

<style scoped lang="scss">

</style>