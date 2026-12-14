<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { FileExcelOutlined, FilePdfOutlined } from "@ant-design/icons-vue";
import { useGenerateReport } from "@/composables/useGenerateReport";
import { useAuthStore } from "@/stores/authStore";

defineOptions({ name: "GenerateReportMyDirectory" });

const { t, te } = useI18n();
const authStore = useAuthStore();

const { errorMessage, submitting, loadingFormData, generate } = useGenerateReport("my_directory");

const DIRECTORY_OPTIONS = [
  {
    id: "name",
    code: "[# 23.1]",
    labelKey: "generateReport.types.name",
    fallback: "All users sorted by Name",
  },
  {
    id: "geo",
    code: "[# 23.2]",
    labelKey: "generateReport.types.geo",
    fallback: "All users sorted by Geographical Region",
  },
  {
    id: "overseers",
    code: "[# 23.3]",
    labelKey: "generateReport.types.overseers",
    fallback: "All overseers sorted by Geographical Region",
  },
] as const;

const formRef = ref();
const sortBy = ref<string | null>(null);
const fileType = ref<"pdf" | "xls">("pdf");

const allowedSorts = computed(() => {
  const sorts: string[] = [];
  if (authStore.can("report.my-directory.users")) sorts.push("name", "geo");
  if (authStore.can("report.my-directory.overseers")) sorts.push("overseers");
  return sorts;
});

const options = computed(() =>
  DIRECTORY_OPTIONS.filter((option) => allowedSorts.value.includes(option.id)).map((option) => ({
    id: option.id,
    code: option.code,
    name: te(option.labelKey) ? t(option.labelKey) : option.fallback,
  })),
);

const required = (field: string) => (v: unknown) =>
  (v !== null && v !== undefined && v !== "") || t("validation.required", { field });

const onSubmit = async () => {
  const { valid } = (await formRef.value?.validate()) ?? { valid: true };
  if (!valid || !sortBy.value) return;

  const downloadPdf = fileType.value === "pdf";
  await generate(
    "myDirectory",
    { sort_by: sortBy.value },
    `my-directory-${sortBy.value}.${downloadPdf ? "pdf" : "xlsx"}`,
    downloadPdf ? "pdf" : "file",
  );
};
</script>

<template>
  <div class="directory-report">
    <v-row class="my-2">
      <v-col
        cols="12"
        md="6"
        class="d-flex align-center"
      >
        <div class="text-h4 font-weight-medium">
          {{ $t("mainMenu.generateReports") }}
        </div>
      </v-col>
    </v-row>

    <v-card
      class="directory-report__card"
      variant="outlined"
      rounded="0"
      elevation="0"
    >
      <div class="directory-report__panel">
        <svg
          class="directory-report__icon"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
        >
          <rect
            x="1"
            y="1"
            width="14"
            height="14"
            rx="1"
            fill="#fff"
            stroke="#66bb6a"
          />
          <rect
            x="1.5"
            y="1.5"
            width="13"
            height="3.5"
            fill="#42a5f5"
          />
          <path
            d="M1.5 8h13M1.5 11.5h13M6 5v9.5M10.5 5v9.5"
            stroke="#66bb6a"
            stroke-width="0.7"
          />
        </svg>
        <span>{{ $t("generateReport.myDirectoryTitle") }}</span>
      </div>

      <v-form
        ref="formRef"
        @submit.prevent="onSubmit"
      >
        <v-alert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          class="ma-4 mb-0"
        >
          {{ errorMessage }}
        </v-alert>

        <div class="directory-report__row">
          <div class="directory-report__label">
            {{ $t("generateReport.labelSelectReport") }}
            <span class="directory-report__required">*</span>
          </div>
          <svg
            class="directory-report__sheet"
            viewBox="0 0 16 16"
            width="18"
            height="18"
            aria-hidden="true"
          >
            <rect
              x="1"
              y="1"
              width="14"
              height="14"
              rx="1"
              fill="#fff"
              stroke="#66bb6a"
            />
            <rect
              x="1.5"
              y="1.5"
              width="13"
              height="3.5"
              fill="#42a5f5"
            />
            <path
              d="M1.5 8h13M1.5 11.5h13M6 5v9.5M10.5 5v9.5"
              stroke="#66bb6a"
              stroke-width="0.7"
            />
          </svg>

          <v-input
            :model-value="sortBy"
            class="directory-report__input"
            :rules="[required($t('generateReport.labelSelectReport'))]"
            hide-details="auto"
          >
            <div class="directory-report__options">
              <label
                v-for="option in options"
                :key="option.id"
                class="directory-option"
              >
                <input
                  v-model="sortBy"
                  type="radio"
                  name="directory-report"
                  :value="option.id"
                />
                <span>{{ option.name }}</span>
                <span
                  v-if="option.code"
                  class="directory-option__code"
                >
                  {{ option.code }}
                </span>
              </label>
            </div>
          </v-input>
        </div>

        <p class="directory-report__hint">
          {{ $t("generateReport.myDirectoryHint") }}
        </p>

        <div class="directory-report__actions">
          <div class="directory-report__formats">
            <label class="file-format">
              <input
                v-model="fileType"
                type="radio"
                name="directory-report-file"
                value="pdf"
              />
              <FilePdfOutlined class="file-format__icon file-format__icon--pdf" />
              <span>PDF</span>
            </label>
            <label class="file-format">
              <input
                v-model="fileType"
                type="radio"
                name="directory-report-file"
                value="xls"
              />
              <FileExcelOutlined class="file-format__icon file-format__icon--xls" />
              <span>XLS</span>
            </label>
          </div>
          <v-btn
            color="primary"
            type="submit"
            class="directory-report__generate"
            :loading="submitting"
            :disabled="loadingFormData"
          >
            {{ $t("generateReport.generateShort") }}
          </v-btn>
        </div>
      </v-form>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
.directory-report__card {
  border-color: #d9d9d9;
  background: #fff;
}

.directory-report__panel {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f7f7f7;
  border-bottom: 1px solid #e4e4e4;
  color: #333;
  font-size: 0.95rem;
  font-weight: 600;
}

.directory-report__icon,
.directory-report__sheet {
  display: block;
  flex: 0 0 auto;
}

.directory-report__row {
  display: grid;
  grid-template-columns: minmax(180px, 240px) 22px minmax(0, 1fr);
  gap: 12px 16px;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e4e4e4;
}

.directory-report__label {
  color: #3a3a3a;
  font-size: 0.875rem;
  line-height: 1.3;
}

.directory-report__required {
  color: #B5282E;
}

.directory-report__input {
  :deep(.v-input__control) {
    display: block;
  }

  :deep(.v-input__details) {
    padding-inline: 0;
  }
}

.directory-report__options {
  display: grid;
  grid-template-columns: 16px max-content max-content;
  column-gap: 10px;
  row-gap: 6px;
  width: max-content;
  max-width: 100%;
  align-items: center;
}

.directory-option {
  display: contents;
  color: #333;
  font-size: 0.875rem;
  line-height: 1.3;
  cursor: pointer;
}

.directory-option input,
.directory-option span {
  cursor: pointer;
}

.directory-option input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #757575;
}

.directory-option__code {
  margin-left: 8px;
  color: #1f9d3a;
  font-size: 0.875rem;
  white-space: nowrap;
}

.directory-report__hint {
  margin: 0;
  padding: 16px;
  border-bottom: 1px solid #e4e4e4;
  color: #1f9d3a;
  font-size: 0.875rem;
  line-height: 1.45;
}

.directory-report__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 20px;
  padding: 28px 16px 16px;
}

.directory-report__formats {
  display: flex;
  align-items: center;
  gap: 16px;
}

.file-format {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #333;
  font-size: 0.875rem;
  line-height: 1;
  cursor: pointer;
}

.file-format input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #757575;
  cursor: pointer;
}

.file-format__icon {
  font-size: 18px;
}

.file-format__icon--pdf {
  color: #B5282E;
}

.file-format__icon--xls {
  color: #217346;
}

.directory-report__generate {
  min-width: 118px;
  letter-spacing: 0.04em;
  font-weight: 700;
  text-transform: uppercase;
  border-radius: 3px;
}

@media (max-width: 767px) {
  .directory-report__row {
    grid-template-columns: 1fr;
  }

  .directory-report__sheet {
    display: none;
  }
}
</style>
