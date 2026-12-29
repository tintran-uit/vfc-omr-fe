<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import DynamicTableDefault from "@/components/tables/DynamicTableDefault.vue";
import TablePageShell from "@/components/shared/TablePageShell.vue";
import TableSearchBox from "@/components/tables/TableSearchBox.vue";
import TownDescriptorDialog from "@/components/settings/TownDescriptorDialog.vue";
import { cityService, type CityItem } from "@/services/cityService";
import { tableOptionsToParams } from "@/helpers/dataTableHelper";
import { useDialogStore } from "@/stores/dialogStore";
import { useMessageStore } from "@/stores/messageStore";

const { t } = useI18n();
const dialogStore = useDialogStore();
const messageStore = useMessageStore();

const items = ref<CityItem[]>([]);

// Data table options (server-side pagination: GET /cities?page=&limit=&name=)
const page = ref(1);
const itemsPerPage = ref(25);
const totalItems = ref(0);
const searches = ref<Array<{ key: string; value: unknown }>>([]);

const dialogOpen = ref(false);
const editingCity = ref<CityItem | null>(null);

const headers = [
  { key: "id", title: "id", sortable: false },
  { key: "name", title: "townDescriptorReport.labelTown", sortable: false },
  { key: "country", title: "townDescriptorReport.labelCountry", sortable: false },
  { key: "actions", title: "", sortable: false },
];

const searchesConfig = [{ name: "name", label: "searchByName" }];

const buildOptions = () => ({
  page: page.value,
  itemsPerPage: itemsPerPage.value,
  searches: searches.value,
});

const fetchData = async (options: Record<string, unknown> = {}) => {
  try {
    const data = await cityService.getList(tableOptionsToParams(options));
    items.value = data?.items ?? [];
    totalItems.value = Number(data?.total ?? 0);
  } catch (error) {
    console.error(error);
    items.value = [];
    totalItems.value = 0;
  }
};

const onUpdateOptions = (options: Record<string, unknown>) => {
  fetchData(options);
};

const onSearch = () => {
  page.value = 1;
  fetchData(buildOptions());
};

const openAdd = () => {
  editingCity.value = null;
  dialogOpen.value = true;
};

const openEdit = (item: unknown) => {
  editingCity.value = item as CityItem;
  dialogOpen.value = true;
};

const onSaved = () => {
  fetchData(buildOptions());
};

const onDelete = async (item: unknown) => {
  const it = item as CityItem;
  if (!(await dialogStore.confirm(t("areYouSureWantToDelete")))) return;

  try {
    await cityService.del(it.id);
    messageStore.info(t("townDescriptorReport.deleteSuccess"));
  } catch (error) {
    console.error(error);
    return;
  }

  // Trang hiện tại chỉ còn 1 dòng → lùi về trang trước cho khỏi trống.
  if (items.value.length === 1 && page.value > 1) {
    page.value -= 1;
    return;
  }
  fetchData(buildOptions());
};

/** API có thể trả `country_name` hoặc object `country`; không có thì để trống. */
const countryLabel = (item: CityItem) => item?.country_name ?? item?.country?.name ?? "";
</script>

<template>
  <TablePageShell title-key="townDescriptorReport.title">
    <template #header-right>
      <TableSearchBox
        v-model:searches="searches"
        :searches-config="searchesConfig"
        @search="onSearch"
      />
      <v-btn
        color="primary"
        variant="outlined"
        @click="openAdd"
      >
        <v-icon>$plus</v-icon> {{ $t("addNew") }}
      </v-btn>
    </template>

    <DynamicTableDefault
      v-model:page="page"
      v-model:items-per-page="itemsPerPage"
      v-model:searches="searches"
      :hide-title="true"
      :hide-header="true"
      :total-items="totalItems"
      :headers="headers"
      :items="items"
      :enabled-actions="['edit', 'delete']"
      @action:edit="openEdit"
      @action:delete="onDelete"
      @update:options="onUpdateOptions"
    >
      <template #item.country="{ item }">
        <span v-if="countryLabel(item)">{{ countryLabel(item) }}</span>
        <span
          v-else
          class="text-medium-emphasis"
        >—</span>
      </template>
    </DynamicTableDefault>

    <TownDescriptorDialog
      v-model="dialogOpen"
      :city="editingCity"
      @saved="onSaved"
    />
  </TablePageShell>
</template>
