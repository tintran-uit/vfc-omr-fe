<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  nextTick,
  useTemplateRef,
  onMounted,
  onBeforeUnmount,
} from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import {
  resourceService,
  type ResourceDetail,
  type ResourceFile,
  type ResourceNode,
} from "@/services/resourceService";
import { stripHtmlTags } from "@/utils/utils";
import { useAuthStore } from "@/stores/authStore";
import { useDialogStore } from "@/stores/dialogStore";
import { useMessageStore } from "@/stores/messageStore";
import ResourceFormDialog from "@/components/resources/ResourceFormDialog.vue";
import ResourceFileUploadDialog from "@/components/resources/ResourceFileUploadDialog.vue";
import ResourceFileEditDialog from "@/components/resources/ResourceFileEditDialog.vue";

defineOptions({ name: "BrowseResourcePage" });

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const dialogStore = useDialogStore();
const messageStore = useMessageStore();

const currentId = computed(() => {
  const raw = route.params.id;
  return raw == null || raw === "" ? null : String(raw);
});

const folder = ref<ResourceDetail | null>(null);
const children = ref<ResourceNode[]>([]);
const ancestors = ref<ResourceNode[]>([]);
const searchText = ref("");
const isLoading = ref(false);
const loadError = ref(false);

const isRoot = computed(() => currentId.value == null);

const pageTitle = computed(() =>
  isRoot.value ? t("resource.browseTitle") : folder.value?.name || t("resource.browseTitle"),
);

type Crumb = { title: string; to?: Record<string, unknown> };

/** Last crumb is left without `to` so Vuetify renders it as the current page. */
const breadcrumbs = computed<Crumb[]>(() => {
  const items: Crumb[] = [
    {
      title: t("resource.browseTitle"),
      to: isRoot.value ? undefined : { name: "ResourceBrowse" },
    },
  ];

  for (const node of ancestors.value) {
    items.push({
      title: node.name,
      to: { name: "ResourceFolder", params: { id: String(node.id) } },
    });
  }

  if (folder.value) {
    items.push({ title: folder.value.name });
  }

  return items;
});

/** Danh sách file hiển thị đúng theo thứ tự API trả về (không group theo filename). */
const files = computed<ResourceFile[]>(() => folder.value?.files ?? []);

const hasChildren = computed(() => children.value.length > 0);
const hasFiles = computed(() => files.value.length > 0);
const isEmpty = computed(() => !isLoading.value && !hasChildren.value && !hasFiles.value);

/** `available_languages` / `lang` are BCP-47 codes; show the reader-friendly name. */
function languageLabel(code: string) {
  if (!code) return "";
  // App locales such as `ptBR` are not valid BCP-47, so fall back to English names.
  for (const tag of [locale.value.replace("ptBR", "pt-BR"), "en"]) {
    try {
      return new Intl.DisplayNames([tag], { type: "language" }).of(code) || code.toUpperCase();
    } catch {
      continue;
    }
  }
  return code.toUpperCase();
}

function openFolder(node: ResourceNode) {
  void router.push({ name: "ResourceFolder", params: { id: String(node.id) } });
}

function plainDescription(html: string | null | undefined) {
  return stripHtmlTags(html);
}

const descriptionExpanded = ref(false);
const descriptionClamped = ref(false);
const descriptionRef = useTemplateRef<HTMLElement>("descriptionRef");

const descriptionText = computed(() => plainDescription(folder.value?.short_description).trim());

/** Ẩn mô tả nếu trùng tên resource (dữ liệu cũ) để tránh lặp lại tiêu đề. */
const hasDescription = computed(() => {
  if (!descriptionText.value) return false;
  const name = String(folder.value?.name ?? "").trim().toLowerCase();
  return descriptionText.value.toLowerCase() !== name;
});

async function measureDescription() {
  await nextTick();
  if (descriptionExpanded.value) return;
  const el = descriptionRef.value;
  descriptionClamped.value = !!el && el.scrollHeight > el.clientHeight + 1;
}

watch(
  () => [folder.value?.short_description, folder.value?.name],
  () => {
    descriptionExpanded.value = false;
    void measureDescription();
  },
);

onMounted(() => window.addEventListener("resize", measureDescription));
onBeforeUnmount(() => window.removeEventListener("resize", measureDescription));

// ---------------- Admin: thêm / xoá / sửa / sắp xếp ----------------
const canManage = computed(() => authStore.can("resource.create"));

const resourceDialogOpen = ref(false);
const editingResourceId = ref<number | null>(null);
const uploadDialogOpen = ref(false);
const editFileDialogOpen = ref(false);
const editingFile = ref<ResourceFile | null>(null);

const currentNumericId = computed(() => {
  const raw = currentId.value;
  if (raw == null) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
});

function openAddResource() {
  editingResourceId.value = null;
  resourceDialogOpen.value = true;
}

function openEditResource(node: ResourceNode) {
  editingResourceId.value = node.id;
  resourceDialogOpen.value = true;
}

function openUploadFile() {
  uploadDialogOpen.value = true;
}

function openEditFile(file: ResourceFile) {
  editingFile.value = file;
  editFileDialogOpen.value = true;
}

async function deleteFolder(node: ResourceNode) {
  if (!(await dialogStore.confirm(t("areYouSureWantToDelete")))) return;
  try {
    await resourceService.remove(node.id);
    messageStore.info(t("resource.deleteSuccess"));
    await load();
  } catch (error) {
    console.error("delete resource", error);
  }
}

/** Sau khi lưu form resource: tạo mới thành công → mở luôn resource vừa tạo. */
async function onResourceSaved(payload?: { created?: boolean; id?: number | null }) {
  if (payload?.created && payload.id != null) {
    await router.push({ name: "ResourceFolder", params: { id: String(payload.id) } });
    return;
  }
  await load();
}

async function deleteCurrentFolder() {
  const current = folder.value;
  if (!current) return;
  if (!(await dialogStore.confirm(t("areYouSureWantToDelete")))) return;
  try {
    await resourceService.remove(current.id);
    messageStore.info(t("resource.deleteSuccess"));
    const parentId = current.parent_id;
    if (parentId != null) {
      void router.push({ name: "ResourceFolder", params: { id: String(parentId) } });
    } else {
      void router.push({ name: "ResourceBrowse" });
    }
  } catch (error) {
    console.error("delete resource", error);
  }
}

async function deleteFile(file: ResourceFile) {
  if (!(await dialogStore.confirm(t("areYouSureWantToDelete")))) return;
  try {
    await resourceService.deleteFile(file.id);
    messageStore.info(t("resource.deleteSuccess"));
    await load();
  } catch (error) {
    console.error("delete file", error);
  }
}

async function loadChildren() {
  const name = searchText.value.trim();

  if (isRoot.value) {
    children.value = await resourceService.listRoot(name);
    return;
  }

  // With no search term the detail response already carries the children.
  if (!name) {
    children.value = [...(folder.value?.children ?? [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
    );
    return;
  }

  children.value = await resourceService.listChildren(currentId.value!, name);
}

async function load() {
  isLoading.value = true;
  loadError.value = false;

  try {
    if (isRoot.value) {
      folder.value = null;
      ancestors.value = [];
      await loadChildren();
      return;
    }

    folder.value = await resourceService.getById(currentId.value!);
    ancestors.value = await resourceService.getAncestors(folder.value?.parent_id);
    await loadChildren();
  } catch (e) {
    console.error("resource load", e);
    loadError.value = true;
    folder.value = null;
    children.value = [];
    ancestors.value = [];
  } finally {
    isLoading.value = false;
  }
}

let searchDebounce: ReturnType<typeof setTimeout> | null = null;

watch(searchText, () => {
  if (searchDebounce) clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    void loadChildren();
  }, 400);
});

watch(
  currentId,
  () => {
    searchText.value = "";
    void load();
  },
  { immediate: true },
);
</script>

<template>
  <div>
    <v-breadcrumbs
      v-if="breadcrumbs.length > 1"
      :items="breadcrumbs"
      color="primary"
      density="compact"
      class="px-0 pt-1 pb-0"
    >
      <template #divider>
        <v-icon icon="$chevronRight" size="16" />
      </template>
      <template #item="{ item, index }">
        <!-- Crumb cuối (resource hiện tại): giống Google Drive, có caret xổ xuống Edit/Delete -->
        <li
          v-if="index === breadcrumbs.length - 1 && folder && canManage"
          class="v-breadcrumbs-item"
        >
          <v-menu>
            <template #activator="{ props: menuProps }">
              <button
                v-bind="menuProps"
                type="button"
                class="resource-breadcrumb-menu-btn"
              >
                {{ item.title }}
                <v-icon icon="$chevronDown" size="18" />
              </button>
            </template>
            <v-list density="compact" class="resource-action-menu">
              <v-list-item
                prepend-icon="$edit"
                :title="$t('resource.editResource')"
                @click="openEditResource(folder)"
              />
              <v-list-item
                prepend-icon="$deleteOutline"
                :title="$t('resource.deleteResource')"
                class="text-error"
                @click="deleteCurrentFolder"
              />
            </v-list>
          </v-menu>
        </li>

        <v-breadcrumbs-item
          v-else
          :disabled="index === breadcrumbs.length - 1"
          :to="item.to"
        >
          {{ item.title }}
        </v-breadcrumbs-item>
      </template>
    </v-breadcrumbs>

    <v-row class="my-2">
      <v-col cols="12" md="6" class="d-flex align-center">
        <div class="d-flex align-center ga-2 min-w-0">
          <v-icon
            v-if="!isRoot"
            icon="$folderOpen"
            color="primary"
            size="28"
            class="flex-shrink-0"
          />
          <div class="text-h4 font-weight-medium resource-title">
            {{ pageTitle }}
          </div>
        </div>
      </v-col>

      <v-col cols="12" md="6">
        <div class="d-flex flex-column flex-md-row align-stretch align-md-center justify-md-end ga-2">
          <v-text-field
            v-model="searchText"
            :placeholder="$t('resource.searchPlaceholder')"
            density="compact"
            variant="outlined"
            hide-details
            clearable
            class="resource-search"
          >
            <template #prepend-inner>
              <v-icon icon="$magnify" />
            </template>
          </v-text-field>

          <template v-if="canManage">
            <v-menu>
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  color="primary"
                  variant="flat"
                >
                  <span class="d-inline-flex align-center ga-2">
                    <v-icon icon="$plus" size="18" />
                    {{ $t("resource.newButton") }}
                    <v-icon icon="$chevronDown" size="18" />
                  </span>
                </v-btn>
              </template>
              <v-list density="compact" class="resource-action-menu">
                <v-list-item
                  prepend-icon="$folder"
                  :title="$t('resource.addResource')"
                  @click="openAddResource"
                />
                <v-list-item
                  prepend-icon="$fileDocument"
                  :title="$t('resource.uploadFile')"
                  @click="openUploadFile"
                />
              </v-list>
            </v-menu>

          </template>
        </div>
      </v-col>
    </v-row>

    <div v-if="hasDescription" class="resource-description-wrap mb-4">
      <div
        ref="descriptionRef"
        class="resource-description"
        :class="{ 'resource-description--collapsed': !descriptionExpanded }"
        v-html="folder?.short_description"
      />
      <v-btn
        v-if="descriptionClamped"
        variant="text"
        size="small"
        class="resource-description__toggle"
        @click="descriptionExpanded = !descriptionExpanded"
      >
        {{ descriptionExpanded ? $t("resource.showLess") : $t("resource.showMore") }}
        <v-icon
          :icon="descriptionExpanded ? '$chevronUp' : '$chevronDown'"
          size="16"
          class="ms-1"
        />
      </v-btn>
    </div>

    <v-alert v-if="loadError" type="warning" variant="tonal" class="mb-4">
      {{ $t("resource.loadError") }}
    </v-alert>

    <v-card
      v-if="isEmpty && !loadError"
      variant="outlined"
      class="bg-surface mb-4"
    >
      <v-card-text class="text-body-1 text-medium-emphasis">
        {{ searchText.trim() ? $t("resource.noSearchResult") : $t("resource.emptyFolder") }}
      </v-card-text>
    </v-card>

    <!-- Drive-style: folder name is the page title; list has no redundant section header -->
    <v-card
      v-if="hasChildren || hasFiles"
      variant="outlined"
      elevation="0"
      class="bg-surface"
    >
      <v-list lines="two" class="py-0 resource-list">
        <template v-for="(node, index) in children" :key="`folder-${node.id}`">
          <v-divider v-if="index > 0" />
          <v-list-item class="py-3" @click="openFolder(node)">
            <template #prepend>
              <v-icon icon="$folder" color="primary" size="22" class="me-2" />
            </template>

            <v-list-item-title class="text-body-1 font-weight-medium">
              {{ node.name }}
            </v-list-item-title>

            <v-list-item-subtitle
              v-if="plainDescription(node.short_description)"
              class="text-body-2 resource-subtitle"
            >
              {{ plainDescription(node.short_description) }}
            </v-list-item-subtitle>

            <template #append>
              <div class="d-flex align-center ga-1 flex-wrap justify-end">
                <v-chip
                  v-for="code in node.available_languages ?? []"
                  :key="code"
                  size="small"
                  variant="tonal"
                  color="primary"
                >
                  {{ languageLabel(code) }}
                </v-chip>
                <v-menu v-if="canManage">
                  <template #activator="{ props: menuProps }">
                    <v-btn
                      v-bind="menuProps"
                      icon="$dotsVertical"
                      variant="text"
                      size="small"
                      :aria-label="$t('resource.editResource')"
                      @click.stop
                    />
                  </template>
                  <v-list density="compact" class="resource-action-menu">
                    <v-list-item
                      prepend-icon="$edit"
                      :title="$t('resource.editResource')"
                      @click.stop="openEditResource(node)"
                    />
                    <v-list-item
                      prepend-icon="$deleteOutline"
                      :title="$t('resource.deleteResource')"
                      class="text-error"
                      @click.stop="deleteFolder(node)"
                    />
                  </v-list>
                </v-menu>
                <v-icon icon="$chevronRight" size="18" class="ms-1 text-medium-emphasis" />
              </div>
            </template>
          </v-list-item>
        </template>

        <template v-for="(file, index) in files" :key="`file-${file.id}`">
          <v-divider v-if="index > 0 || hasChildren" />
          <v-list-item class="py-3 resource-file-item">
            <template #prepend>
              <v-icon icon="$fileDocument" color="primary" size="22" class="me-2" />
            </template>

            <v-list-item-title class="text-body-1 font-weight-medium resource-filename">
              {{ file.filename }}
            </v-list-item-title>

            <v-list-item-subtitle v-if="file.part_no" class="text-body-2 text-medium-emphasis">
              {{ $t("resource.partNo", { part: file.part_no }) }}
            </v-list-item-subtitle>

            <template #append>
              <div class="d-flex align-center ga-1 flex-wrap justify-end resource-lang-downloads">
                <v-tooltip
                  :disabled="!file.is_ai_translated"
                  :text="$t('resource.aiTranslated')"
                >
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      color="primary"
                      variant="tonal"
                      size="small"
                      :href="file.url"
                      :download="file.filename"
                      target="_blank"
                      rel="noopener"
                    >
                      <v-icon start size="18">$download</v-icon>
                      {{ languageLabel(file.lang) }}
                    </v-btn>
                  </template>
                </v-tooltip>
                <template v-if="canManage">
                  <v-tooltip :text="$t('resource.editFile')">
                    <template #activator="{ props: tip }">
                      <v-btn
                        v-bind="tip"
                        icon="$edit"
                        variant="text"
                        size="x-small"
                        color="primary"
                        :aria-label="$t('resource.editFile')"
                        @click.stop="openEditFile(file)"
                      />
                    </template>
                  </v-tooltip>
                  <v-tooltip :text="$t('resource.deleteFile')">
                    <template #activator="{ props: tip }">
                      <v-btn
                        v-bind="tip"
                        icon="$deleteOutline"
                        variant="text"
                        size="x-small"
                        color="error"
                        :aria-label="$t('resource.deleteFile')"
                        @click.stop="deleteFile(file)"
                      />
                    </template>
                  </v-tooltip>
                </template>
              </div>
            </template>
          </v-list-item>
        </template>
      </v-list>
    </v-card>

    <template v-if="canManage">
      <ResourceFormDialog
        v-model="resourceDialogOpen"
        :resource-id="editingResourceId"
        :parent-id="currentNumericId"
        @saved="onResourceSaved"
      />
      <ResourceFileUploadDialog
        v-model="uploadDialogOpen"
        :resource-id="currentNumericId"
        @saved="load"
      />
      <ResourceFileEditDialog
        v-model="editFileDialogOpen"
        :file="editingFile"
        @saved="load"
      />
    </template>
  </div>
</template>

<style scoped lang="scss">
/* Crumb hiện tại của breadcrumb: nút mở menu Edit/Delete (kiểu Google Drive) */
.resource-breadcrumb-menu-btn {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 4px;
  margin: -2px -4px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  line-height: inherit;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: rgba(var(--v-theme-primary), 0.08);
    outline: none;
  }
}

/* Menu hành động admin: thu gọn spacer mặc định 32px sau icon */
.resource-action-menu {
  :deep(.v-list-item) {
    min-height: 36px;
  }

  :deep(.v-list-item__prepend > .v-icon ~ .v-list-item__spacer) {
    width: 10px;
  }

  :deep(.v-list-item__prepend > .v-icon) {
    color: rgb(var(--v-theme-primary));
    opacity: 1;
  }

  :deep(.v-list-item.text-error .v-list-item__prepend > .v-icon) {
    color: rgb(var(--v-theme-error));
  }
}

.resource-title {
  line-height: 1.3;
  word-break: break-word;
}

.resource-description-wrap {
  max-width: 72ch;
}

.resource-description {
  color: rgba(var(--v-theme-on-surface), 0.62);
  font-size: 0.9375rem;
  line-height: 1.55;
  word-break: break-word;

  :deep(p) {
    margin-bottom: 0.5em;
  }
  :deep(p:last-child) {
    margin-bottom: 0;
  }
  :deep(ul),
  :deep(ol) {
    margin: 0.4em 0 0.5em;
    padding-left: 1.25em;
  }
  :deep(a) {
    color: rgb(var(--v-theme-primary));
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
  :deep(strong) {
    color: rgba(var(--v-theme-on-surface), 0.85);
    font-weight: 600;
  }
}

.resource-description--collapsed {
  max-height: calc(1.55em * 2 + 2px);
  overflow: hidden;
}

.resource-description__toggle {
  padding: 0 !important;
  min-width: 0 !important;
  height: auto !important;
  text-transform: none !important;
  letter-spacing: normal !important;
  font-size: 0.8125rem !important;
}

/* In the mobile column layout a flex-basis would size the field's height, not width. */
.resource-search {
  width: 100%;
  min-width: 0;
}

@media (min-width: 960px) {
  .resource-search {
    flex: 0 0 280px;
    width: 280px;
    max-width: 320px;
  }
}

.resource-list :deep(.v-list-item-title) {
  font-size: 1rem;
  line-height: 1.45;
}

.resource-list :deep(.v-list-item-subtitle) {
  font-size: 0.875rem;
  line-height: 1.4;
  opacity: 1;
}

.resource-subtitle {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  white-space: normal;
}

.resource-filename {
  word-break: break-word;
  white-space: normal;
}

.resource-lang-downloads {
  max-width: 100%;
}

@media (max-width: 599px) {
  .resource-file-item :deep(.v-list-item__content) {
    padding-bottom: 4px;
  }

  .resource-lang-downloads {
    margin-top: 6px;
    width: 100%;
    justify-content: flex-start !important;
  }
}
</style>
