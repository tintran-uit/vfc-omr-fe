<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router'
import {churchService} from '@/services/churchService.ts';
import DynamicTableDefault from "@/components/tables/DynamicTableDefault.vue";
import TablePageShell from "@/components/shared/TablePageShell.vue";
import TableSearchBox from "@/components/tables/TableSearchBox.vue";
import tableSchema from '@/table-schemas/churchTableSchema.ts';
import { tableOptionsToParams } from '@/helpers/dataTableHelper.ts';
import { useAuthStore } from '@/stores/authStore';
import { hasChurchMapLocation } from '@/helpers/churchCoordinates';
import ImagePreview from '@/components/ui/ImagePreview.vue';
import churchThumbPlaceholder from '@/assets/images/church/church-thumb-placeholder.jpg';

const authStore = useAuthStore();
const router = useRouter()
const items = ref([])
const page = ref(1)
const itemsPerPage = ref(25)
const totalItems = ref(0)
const searches = ref([])
const sortBy = ref([
  { key: 'id', order: 'desc' }
])

const actions = computed(() => {
  return [
  ...(authStore.can('church.update') ? ['edit'] : []),
   ...(authStore.can('church.clone') ? ['clone'] : []),
    ...(authStore.can('church.disable') ? ['disable'] : []),
  ];
})

const fetchData = async function (options = {}) {
  const data = await churchService.getList(
    tableOptionsToParams(options)
  )
  items.value = data.items;
  totalItems.value = data.total;
}

const onEdit = (item: unknown) => {
  const it = item as { id: number | string }
  router.push({ name: 'ChurchEdit', params: { id: it.id } })
}

const onClone = (item) => {
  router.push({ name: 'ChurchClone', params: { id: item.id } })
}

const onDisable = async (item: unknown, reason: string) => {
  // Open popup disable
  const it = item as { id: number | string }
  await churchService.disable(it.id, reason)
  
  fetchData()
}

const onUpdateOptions = (options) => {
  fetchData(options);
}

const onSearch = () => {
  fetchData(buildOptions())
}

const attributeInfoOpen = ref(false)

/** Legend of the church attribute chips shown in the list. */
const attributeKey = [
  { label: 'church.mother', description: 'church.attributeKeyMother', color: 'success' },
  { label: 'church.firstMsc', description: 'church.attributeKeyFirstMsc', color: 'warning' },
  { label: 'church.msc', description: 'church.attributeKeyMsc', color: 'warning' },
  { label: 'church.onMap', description: 'church.attributeKeyOnMap', color: 'primary' },
]

const buildOptions = () => {
  return {
    page: page.value,
    itemsPerPage: itemsPerPage.value,
    sortBy: sortBy.value,
    searches: searches.value
  }
}
</script>

<template>
  <TablePageShell title-key="church.listTitle">
    <template #header-right>
      <TableSearchBox
        v-model:searches="searches"
        :searches-config="tableSchema.searches"
        @search="onSearch"
      />
      <v-menu>
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            color="primary"
            variant="outlined"
          >
            <v-icon>$plus</v-icon> {{ $t('addNew') }}
            <v-icon end>$chevronDown</v-icon>
          </v-btn>
        </template>

        <v-list density="compact">
          <v-list-item :to="{name: 'ChurchAdd'}">
            <v-list-item-title>{{ $t('church.addNewChurchBtn') }}</v-list-item-title>
          </v-list-item>

          <v-list-item :to="{name: 'ChurchAddWithNewPastor'}">
            <v-list-item-title>{{ $t('church.addNewChurchWithPastorBtn') }}</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </template>

    <template #toolbar>
      <div class="d-flex justify-end align-center mb-3">
        <v-btn
          variant="text"
          size="small"
          class="text-none"
          prepend-icon="$informationOutline"
          @click="attributeInfoOpen = true"
        >
          {{ $t('church.viewAttributeInfo') }}
        </v-btn>
      </div>
    </template>

    <DynamicTableDefault
      v-model:page="page"
      v-model:items-per-page="itemsPerPage"
      v-model:searches="searches"
      v-model:sort-by="sortBy"
      :hide-title="true"
      :hide-header="true"
      :total-items="totalItems"
      :headers="tableSchema.headers"
      :items="items"
      :enabled-actions="actions"
      @action:edit="onEdit"
      @action:clone="onClone"
      @action:disable="onDisable"
      @update:options="onUpdateOptions"
    >
    <template v-slot:[`item.pic`]="{ item }">
      <ImagePreview
        :src="item?.photo_url || churchThumbPlaceholder"
        :fallback="churchThumbPlaceholder"
        variant="cover"
        class="church-pic"
      />
    </template>

    <template v-slot:[`item.attributes`]="{ item }">
      <div class="d-flex justify-end">
        <v-chip
          v-if="item?.is_mother_church"
          color="success"
          :text="$t('church.mother')"
          class="mr-1"
          size="x-small"
          label
        ></v-chip>
        <v-chip
          v-if="item?.is_msc"
          color="warning"
          :text="$t('church.msc')"
          class="mr-1"
          size="x-small"
          label
        ></v-chip>
        <v-chip
          v-if="hasChurchMapLocation(item)"
          color="primary"
          :text="$t('church.onMap')"
          class="mr-1"
          size="x-small"
          label
        ></v-chip>
      </div>
    </template>

    <template v-slot:[`item.name`]="{ item }">
      <router-link
        class="dt-cell-link"
        :to="{ name: 'ChurchDetail', params: { id: item.id } }"
      >
        {{ item.name }}
      </router-link>
    </template>
    </DynamicTableDefault>

    <v-dialog
      v-model="attributeInfoOpen"
      max-width="560"
    >
      <v-card rounded="lg">
        <div class="px-5 pt-4 pb-3 text-h6 font-weight-bold">
          {{ $t('church.attributeKeyTitle') }}
        </div>
        <v-divider />

        <div class="px-5 py-4 d-flex flex-column ga-4">
          <div
            v-for="item in attributeKey"
            :key="item.label"
            class="d-flex align-start ga-4"
          >
            <div style="width: 112px; flex: 0 0 112px">
              <v-chip
                :color="item.color"
                variant="tonal"
                size="small"
                label
              >
                {{ $t(item.label) }}
              </v-chip>
            </div>
            <span class="text-body-2">
              {{ $t(item.description) }}
            </span>
          </div>
        </div>

        <v-divider />
        <v-card-actions class="justify-center py-2">
          <v-btn
            variant="text"
            @click="attributeInfoOpen = false"
          >
            {{ $t('close') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </TablePageShell>
</template>

<style scoped lang="scss">

</style>