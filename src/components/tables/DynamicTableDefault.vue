<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useDialogStore } from '@/stores/dialogStore';
import { useI18n } from 'vue-i18n';
import EllipsisTooltip from '@/components/ui/EllipsisTooltip.vue';

const dialogStore = useDialogStore()
const { t } = useI18n();
const page = defineModel('page', { default: 1 })
const itemsPerPage = defineModel('itemsPerPage', { default: 25 })
const sortBy = defineModel('sortBy', { default: () => [] })
const searches = defineModel('searches', { default: () => [] })
const disableDialog = ref(false)
const disableItem = ref(null)
const disableReason = ref('')
let disableCb = null

const props = withDefaults(
  defineProps<{
    items: unknown[],
    headers: Array<{ key: string; title: string; sortable?: boolean; removable?: boolean; width?: string }>,
    // itemsPerPage?: number,
    // totalPages?: number,
    totalItems?: number,
    searchesConfig?: Array<{ name: string; label: string }>,
    // total?: number,
    // loading: boolean,
    // options: any,
    // onOptionsChange: (opts: any) => void,
    // onAction: (action: string, item: any) => void
    enabledActions?:string[],
    /** Per-row visibility for an enabled action; all enabled actions show when omitted. */
    isActionVisible?: (action: string, item: unknown) => boolean,
    actionTitles?: Record<string, string>,
    /** Actions rendered as labeled buttons instead of icons. */
    textActions?: string[],
    emptyPlaceholder?: string,
    pageTitle?: string,
    hideTitle?: boolean,
    hideHeader?: boolean
  }>(),
  {
    totalItems: 0,
    itemsPerPage: 25,
    searchesConfig: () => [],
    enabledActions: () => [],
    actionTitles: () => ({
      goals: "overseerGoal.editGoals",
      edit: "dataTable.buttonEditTitle",
      delete: "dataTable.buttonDeleteTitle",
      clone: "dataTable.buttonCloneTitle",
      assignOverseer: "dataTable.buttonAssignOverseerTitle",
      disable: "dataTable.buttonDisableTitle",
      enable: "dataTable.buttonEnableTitle",
      switchUser: "dataTable.buttonSwitchUserTitle",
    }),
    textActions: () => [],
    emptyPlaceholder: '-',
    hideTitle: false,
    hideHeader: false
  }
)

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100]

const totalPages = computed(() => Math.ceil(props.totalItems / itemsPerPage.value))

// Changing the page size should always bring the user back to the first page.
watch(itemsPerPage, () => {
  if (page.value !== 1) page.value = 1
})

const emit = defineEmits<{
  (e: 'update:options', value: unknown): void
  (e: 'action', payload: { action: string, item: unknown }): void
  (e: 'filter-change', value: unknown): void
  (e: 'action:goals', value: unknown): void
  (e: 'action:edit', value: unknown): void
  (e: 'action:delete', value: unknown): void
  (e: 'action:assignOverseer', value: unknown): void
  (e: 'action:clone', value: unknown): void
  (e: 'action:disable', value: unknown): void
  (e: 'action:enable', value: unknown): void
  (e: 'action:switchUser', value: unknown): void
}>()

const DEFAULT_ACTION_TITLES: Record<string, string> = {
  goals: "overseerGoal.editGoals",
  edit: "dataTable.buttonEditTitle",
  delete: "dataTable.buttonDeleteTitle",
  clone: "dataTable.buttonCloneTitle",
  assignOverseer: "dataTable.buttonAssignOverseerTitle",
  disable: "dataTable.buttonDisableTitle",
  enable: "dataTable.buttonEnableTitle",
  switchUser: "dataTable.buttonSwitchUserTitle",
}

const showAction = (action: string, item: unknown) =>
  props.enabledActions.includes(action) && (props.isActionVisible?.(action, item) ?? true)

const isTextAction = (action: string) => props.textActions.includes(action)

const actionLabel = (action: string) =>
  t(props.actionTitles[action] || DEFAULT_ACTION_TITLES[action] || action)

const ACTION_BTN_PX = 26
const ACTION_TEXT_PX = 220
const ACTION_GAP_PX = 2
const ACTION_PAD_PX = 24

const actionsColWidth = computed(() => {
  const actions = props.enabledActions ?? []
  if (actions.length <= 0) return '24px'
  const textCount = actions.filter((action) => props.textActions.includes(action)).length
  const iconCount = actions.length - textCount
  const width = textCount * ACTION_TEXT_PX + iconCount * ACTION_BTN_PX + Math.max(actions.length - 1, 0) * ACTION_GAP_PX + ACTION_PAD_PX
  return `${width}px`
})

const getColWidthPx = (key: string) => {
  // Per-table override từ schema: `{ key: '...', width: '120px' }`
  const header = props.headers?.find((h) => h.key === key)
  if (header?.width) return header.width
  if (key === 'id') return '64px'
  if (key === 'avatar') return '72px'
  if (key === 'pic') return '112px'
  if (key === 'actions') return actionsColWidth.value
  if (key === 'attributes') return '168px'
  if (key === 'country_name') return '104px'
  if (key === 'city') return '136px'
  if (key === 'pastor_name') return '168px'
  return undefined
}

const getCellStyle = (key: string) => {
  const w = getColWidthPx(key)
  if (!w) return undefined
  return {
    width: w,
    minWidth: w,
    maxWidth: w,
    overflow: key === 'actions' ? 'visible' : 'hidden',
  }
}

const formatCellText = (value: unknown) => {
  if (value == null || value === '') return ''
  if (Array.isArray(value)) return value.map(x => String(x ?? '')).join(' ')
  return String(value)
}

const isPlainCell = (key: string) => !['actions', 'attributes', 'avatar', 'pic'].includes(key)

const shouldAlwaysTooltip = (key: string) => ['name', 'full_name', 'question_header'].includes(key)

// Search
let searchTimeout = null;
const searchModel = ref({})
const searchPayload = computed(() => {
  return (props.searchesConfig ?? [])
    .filter(s => searchModel.value[s.name] !== '' && searchModel.value[s.name] !== null && searchModel.value[s.name] !== undefined)
    .map(s => ({
      key: s.name,
       value: searchModel.value[s.name]
      })
    )
})
const handleSearch = () => {
  clearTimeout(searchTimeout)

  searchTimeout = setTimeout(() => {
    searches.value = searchPayload.value
    emit('update:options', buildOptions())
  }, 500)
}

const handleUpdateOptions = () => {
  emit('update:options', buildOptions())
}

const buildOptions = () => {
  return {
    page: page.value,
    itemsPerPage: itemsPerPage.value,
    sortBy: sortBy.value,
    searches: searches.value ?? [],
  }
}

// When search is driven from outside (hide-header + TableSearchBox), keep options in sync.
watch(
  searches,
  () => {
    if (!props.hideHeader) return
    emit('update:options', buildOptions())
  },
  { deep: true },
)

// Handle actions
const handleActionGoals = (item: unknown) => {
  emit('action:goals', item)
}

const handleActionEdit = (item: unknown) => {
  emit('action:edit', item)
}

const handleActionDelete = async (item: unknown) => {
  if (!await dialogStore.confirm(t('areYouSureWantToDelete'))) return
  emit('action:delete', item)
}

const handleActionClone = (item: unknown) => {
  emit('action:clone', item)
}

const handleAssignOverseerAction = (item: unknown) => {
  emit('action:assignOverseer', item)
}

const handleDisableAction = async (item: unknown) => {
  disableDialog.value = true;
  disableItem.value = item;

  disableCb = (reason) => {
    emit('action:disable', item, reason)
  }

  // if (!await dialogStore.confirm(t('areYouSureWantToDisable'))) return
  // emit('action:disable', item)
}
const onSubmitDisableAction = async() => {
  if (typeof(disableCb) === 'function') {
    disableCb(disableReason.value)

    closeDisableDialog()
  }
}
const closeDisableDialog = () => {
  disableDialog.value = false;
  disableItem.value = null;
  disableReason.value = '';
}

const handleEnableAction = async (item: unknown) => {
  if (!await dialogStore.confirm(t('areYouSureWantToEnable'))) return
  emit('action:enable', item)
}

const handleSwitchUserAction = (item: unknown) => {
  emit('action:switchUser', item)
}

onMounted(() => {
  emit('update:options', buildOptions())
})
</script>

<template>
  <v-row v-if="!hideHeader" class="mb-2 mt-2">
    <!-- title -->
    <v-col
      v-if="!hideTitle"
      cols="12"
      md="4"
      class="d-flex align-center"
    >
      <div class="text-h4 font-weight-medium">
        {{ pageTitle }}
      </div>
    </v-col>

    <!-- actions -->
    <v-col cols="12" :md="hideTitle ? 12 : 8">
      <div class="d-flex flex-column flex-md-row align-stretch align-md-center justify-md-end ga-2">

        <!-- search wrapper -->
        <div class="search-box">
          <template v-for="(item, key) in searchesConfig" :key="key">
            <v-text-field
              v-model="searchModel[item.name]"
              :placeholder="$t(item.label)"
              single-line
              variant="outlined"
              class=""
              @update:model-value="handleSearch"
              hide-details
              clearable
            >
              <template #prepend-inner>
                <v-icon icon="$magnify" />
              </template>
            </v-text-field>
          </template>
        </div>
        
        <slot name="header-right" />
      </div>
    </v-col>

  </v-row>

  <v-data-table-server
    v-model:page="page"
    v-model:items-per-page="itemsPerPage"
    v-model:sort-by="sortBy"
    :items-length="totalItems"
    :headers="headers"
    :items="items"
    @update:options="handleUpdateOptions"
    class="bordered-table rounded-0 dt-table"
    :no-data-text="$t('noData')"
  >
    <template #colgroup>
      <colgroup>
        <col
          v-for="h in headers"
          :key="h.key"
          :style="{
            width: getColWidthPx(String(h.key)),
            maxWidth: getColWidthPx(String(h.key)),
          }"
        />
      </colgroup>
    </template>

    <template v-slot:headers="{ columns, isSorted, getSortIcon, toggleSort }">
      <tr class="bg-containerBg">
        <template v-for="column in columns" :key="column.key">
          <th
            class="text-start text-uppercase text-caption font-weight-bold dt-col"
            :class="`dt-col--${column.key}`"
            :style="getCellStyle(String(column.key))"
          >
            <div class="d-flex align-center">
              <template v-if="column?.sortable === true">
                <span
                  class="me-2 cursor-pointer"
                  @click="toggleSort(column)"
                >
              {{ $t(column.title) }}
              </span>

                <v-icon
                  v-if="isSorted(column)"
                  :icon="getSortIcon(column)"
                  color="medium-emphasis"
                ></v-icon>

                <v-icon
                  v-if="column.removable"
                  color="medium-emphasis"
                  icon="$close"
                  @click="remove(column.key)"
                ></v-icon>
              </template>
              <template v-else>
                <span
                  class="me-2"
                >
                {{ $t(column.title) }}
              </span>
              </template>
            </div>
          </th>
        </template>
      </tr>
    </template>

    <template v-slot:item="{ item }">
      <tr>
        <template v-for="header in headers" :key="header.key">
          <td
            class="dt-col"
            :class="`dt-col--${header.key}`"
            :style="getCellStyle(String(header.key))"
          >
            <div v-if="header.key === 'actions'" class="dt-actions">
              <v-btn
                v-if="showAction('goals', item)"
                class="dt-action-text"
                variant="text"
                size="small"
                color="primary"
                @click="handleActionGoals(item)"
              >
                {{ actionLabel('goals') }}
              </v-btn>

              <v-btn
                v-if="showAction('edit', item) && isTextAction('edit')"
                class="dt-action-text"
                variant="text"
                size="small"
                color="primary"
                @click="handleActionEdit(item)"
              >
                {{ actionLabel('edit') }}
              </v-btn>
              <v-tooltip v-else-if="showAction('edit', item)" :text="actionLabel('edit')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$edit" variant="text" size="small" color="primary" @click="handleActionEdit(item)" />
                </template>
              </v-tooltip>
              
              <v-tooltip :text="$t('dataTable.buttonDeleteTitle')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$deleteOutline" variant="text" size="small" color="error" @click="handleActionDelete(item)" v-if="enabledActions.includes('delete')" />
                </template>
              </v-tooltip>
              
              <v-tooltip :text="$t('dataTable.buttonCloneTitle')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$copy" variant="plain" size="small" @click="handleActionClone(item)" v-if="enabledActions.includes('clone')" />
                </template>
              </v-tooltip>
              
              <v-tooltip :text="$t('dataTable.buttonAssignOverseerTitle')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$earthPlus" variant="plain" size="small" @click="handleAssignOverseerAction(item)" v-if="enabledActions.includes('assignOverseer')" />
                </template>
              </v-tooltip>
              
              <v-tooltip :text="$t('dataTable.buttonDisableTitle')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$blockHelper" variant="plain" size="small" @click="handleDisableAction(item)" v-if="enabledActions.includes('disable')" />
                </template>
              </v-tooltip>

              <v-tooltip :text="$t('dataTable.buttonEnableTitle')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$check" variant="plain" size="small" @click="handleEnableAction(item)" v-if="enabledActions.includes('enable')" />
                </template>
              </v-tooltip>

              <v-tooltip :text="$t('dataTable.buttonSwitchUserTitle')">
                <template #activator="{ props }">
                  <v-btn v-bind="props" class="dt-action-btn" icon="$accountSwitch" variant="plain" size="small" @click="handleSwitchUserAction(item)" v-if="showAction('switchUser', item)" />
                </template>
              </v-tooltip>
            </div>
            <slot
              v-else-if="!isPlainCell(header.key)"
              :name="`item.${header.key}`"
              :item="item"
              :value="item[header.key]"
            />
            <EllipsisTooltip
              v-else
              :text="formatCellText(item[header.key])"
              :always="shouldAlwaysTooltip(header.key)"
            >
              <slot :name="`item.${header.key}`" :item="item" :value="item[header.key]">
                {{ item[header.key] || emptyPlaceholder }}
              </slot>
            </EllipsisTooltip>
          </td>
      </template>
      </tr>
    </template>


    <template #bottom>
      <div class="dt-table-footer d-flex flex-wrap align-center justify-end ga-3 pa-4">
        <div class="d-flex align-center ga-2">
          <span class="text-no-wrap">{{ $t('rowsPerPage') }}</span>
          <v-select
            v-model="itemsPerPage"
            :items="ITEMS_PER_PAGE_OPTIONS"
            density="compact"
            variant="outlined"
            hide-details
            class="dt-rows-per-page"
          />
        </div>

        <div class="d-flex flex-nowrap align-center ga-3">
          <span class="text-no-wrap dt-footer-counter">
            {{ $t('pageText', {
              from: (page - 1) * itemsPerPage + 1,
              to: Math.min(page * itemsPerPage, totalItems),
              total: totalItems
            }) }}
          </span>

          <v-pagination
            v-model="page"
            :length="totalPages"
            :total-visible="5"
            density="compact"
            class="dt-pagination"
          >
            <template #item="{ page: pageNumber, isActive, props: btnProps }">
              <button
                type="button"
                class="dt-page"
                :class="{
                  'dt-page--active': isActive,
                  'dt-page--ellipsis': btnProps.ellipsis,
                }"
                :disabled="btnProps.disabled"
                :aria-label="btnProps['aria-label']"
                @click="btnProps.onClick"
              >
                {{ btnProps.ellipsis ? "…" : pageNumber }}
              </button>
            </template>

            <template #prev="{ onClick, disabled, icon, ...rest }">
              <button
                type="button"
                class="dt-page dt-page--nav"
                v-bind="rest"
                :disabled="disabled"
                @click="onClick"
              >
                <v-icon
                  :icon="icon"
                  size="18"
                />
              </button>
            </template>

            <template #next="{ onClick, disabled, icon, ...rest }">
              <button
                type="button"
                class="dt-page dt-page--nav"
                v-bind="rest"
                :disabled="disabled"
                @click="onClick"
              >
                <v-icon
                  :icon="icon"
                  size="18"
                />
              </button>
            </template>
          </v-pagination>
        </div>
      </div>
    </template>
  </v-data-table-server>

  <v-dialog v-model="disableDialog" max-width="480">
    <v-card rounded="lg">
      <v-card-title class="text-h6">
        {{ $t('church.disableReason') }}
      </v-card-title>

      <v-card-text>
        <v-textarea
          v-model="disableReason"
          rows="3"
          auto-grow
          :rules="[v => !!v || $t('reasonIsRequired')]"
          required
        />
      </v-card-text>

      <v-card-actions class="justify-end">
        <v-btn variant="text" @click="closeDisableDialog">
          Cancel
        </v-btn>
        <v-btn
          color="error"
          :disabled="!disableReason.trim()"
          @click="onSubmitDisableAction"
        >
          Disable
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.dt-col {
  min-width: 0; /* prevent columns from expanding too much */
}

/* keep ID small + readable */
.dt-col--id {
  width: 64px;
  max-width: 64px;
  white-space: nowrap;
  padding-left: 12px !important;
  padding-right: 12px !important;
}

.dt-col--id .d-flex > span {
  margin-right: 4px !important;
}

/* avatar column: just wide enough for the small photo */
.dt-col--avatar {
  width: 72px;
  max-width: 72px;
  overflow: hidden;
}

/* church picture column: thumbnail + hover zoom icon */
.dt-col--pic {
  width: 112px;
  max-width: 112px;
  overflow: hidden;
}

.dt-col--actions {
  white-space: nowrap;
  padding: 2px 12px !important;
}

/* compact columns — leave remaining width to name */
.dt-col--attributes {
  width: 168px;
  max-width: 168px;
  white-space: nowrap;
  overflow: hidden;
}

.dt-col--country_name {
  width: 104px;
  max-width: 104px;
}

.dt-col--city {
  width: 136px;
  max-width: 136px;
}

.dt-col--pastor_name {
  width: 168px;
  max-width: 168px;
}

.dt-col--pastor_of {
  width: auto;
  max-width: 0;
  overflow: hidden;
}

/* Force width constraints to be respected */
.dt-table :deep(.v-table__wrapper > table) {
  table-layout: fixed;
  width: 100%;
}

/* name absorbs all leftover table width */
.dt-col--name {
  overflow: hidden;
}

.dt-col--name :deep(.dt-cell-link) {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.dt-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  width: max-content;
  flex-wrap: nowrap;
}

/* Rows-per-page selector in the table footer */
.dt-rows-per-page {
  width: 74px;
  max-width: 74px;
  flex: 0 0 auto;
}

/* Keep the counter and the pager on one line, vertically centred */
.dt-table-footer {
  font-size: 0.875rem;
  line-height: 1.2;
}

/* Hai block (rows-per-page & counter + pager) cùng chiều cao để thẳng hàng */
.dt-table-footer > div {
  display: flex;
  align-items: center;
  min-height: 32px;
}

.dt-footer-counter,
.dt-table-footer > div > span {
  display: inline-flex;
  align-items: center;
  height: 32px;
  line-height: 1;
}

/* Compact pager: small square buttons, tight spacing, vertically centred */
.dt-pagination {
  display: flex;
  align-items: center;
}

.dt-pagination :deep(.v-pagination__list) {
  width: auto;
  align-items: center;
  margin: 0;
  padding: 0;
}

/* li wraps an inline-flex button → without display:flex it adds baseline gap
   and pushes the pager out of line with the footer text. */
.dt-pagination :deep(.v-pagination__item),
.dt-pagination :deep(.v-pagination__prev),
.dt-pagination :deep(.v-pagination__next),
.dt-pagination :deep(.v-pagination__first),
.dt-pagination :deep(.v-pagination__last) {
  display: flex;
  align-items: center;
  margin: 0 1px;
}

/* Custom page buttons: plain flex boxes → the label is always centred */
.dt-page {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 4px;
  color: inherit;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.dt-page:hover:not(:disabled) {
  background-color: rgba(var(--v-theme-on-surface), 0.06);
}

.dt-page--active {
  background-color: rgba(var(--v-theme-on-surface), 0.12);
  font-weight: 600;
}

.dt-page:disabled {
  opacity: 0.4;
  cursor: default;
}

.dt-page--ellipsis {
  cursor: default;
  opacity: 0.6;
}

.dt-page--ellipsis:hover {
  background-color: transparent;
}

.dt-page--nav :deep(.v-icon) {
  opacity: 0.85;
}

.dt-rows-per-page :deep(.v-field__input) {
  min-height: 32px;
  padding-top: 0;
  padding-bottom: 0;
}

.dt-rows-per-page :deep(.v-field) {
  --v-input-control-height: 32px;
  --v-field-padding-start: 10px;
  --v-field-padding-end: 2px;
}

.dt-rows-per-page :deep(.v-field__append-inner) {
  padding-inline-start: 0;
}

.dt-rows-per-page :deep(.v-select__selection-text) {
  font-size: 0.875rem;
}

.dt-action-btn {
  width: 26px;
  min-width: 26px;
  height: 26px;
}

.dt-action-text {
  width: auto;
  min-width: 0;
  height: 32px;
  padding-inline: 8px;
  letter-spacing: normal;
  text-transform: none;
}
</style>
