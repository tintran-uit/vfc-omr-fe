<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { FileExcelOutlined, FilePdfOutlined } from "@ant-design/icons-vue";
import UserSelectInput from "@/components/input/UserSelectInput.vue";
import InfoHelpDialog from "@/components/shared/InfoHelpDialog.vue";
import { readBlobError } from "@/helpers/fileDownload";
import { generateReportService } from "@/services/generateReportService";

defineOptions({ name: "GenerateReportOverseerAccessRights" });

const REPORTS = [
  {
    id: "41",
    code: "[# 41]",
    nameKey: "generateReport.accessRightsUnder",
    /** Fallback download name; the API returns the real one in `file_name`. */
    slug: "41_overseer_access_rights",
  },
  {
    id: "42",
    code: "[# 42]",
    nameKey: "generateReport.accessRightsDashboard",
    slug: "42_overseer_access_rights",
  },
] as const;

const { t } = useI18n();

const formRef = ref();
const userId = ref<number | string | null>(null);
const reportType = ref<string>(REPORTS[1].id);
const fileType = ref<"pdf" | "xls">("pdf");
const leaderHelpOpen = ref(false);
const submitting = ref(false);
const errorMessage = ref("");

/** Same help pattern as the /users/add form: icon next to the label opens a dialog. */
const leaderHelpTitle = computed(() => t("generateReport.labelUser"));
const leaderHelpContent = computed(() => t("generateReport.accessRightsInfo"));

const required = (field: string) => (v: unknown) =>
  (v !== null && v !== undefined && v !== "") || t("validation.required", { field });

const onSubmit = async () => {
  const { valid } = (await formRef.value?.validate()) ?? { valid: true };
  const report = REPORTS.find((option) => option.id === reportType.value);
  if (!valid || !report) return;

  errorMessage.value = "";
  submitting.value = true;
  const downloadPdf = fileType.value === "pdf";
  try {
    await generateReportService.generate(
      "overseerAccessRights",
      {
        user_id: userId.value,
        report_type: report.id,
      },
      `${report.slug}.${downloadPdf ? "pdf" : "xlsx"}`,
      downloadPdf ? "pdf" : "file",
    );
  } catch (e) {
    errorMessage.value = (await readBlobError(e)) || t("generateReport.generateError");
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div class="access-report">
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
      class="access-report__card"
      variant="outlined"
      rounded="0"
      elevation="0"
    >
      <div class="access-report__panel">
        <svg
          class="access-report__icon"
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
        <span>{{ $t("generateReport.accessRightsPanel") }}</span>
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

        <div class="access-report__row">
          <div class="access-report__label-wrap">
            <v-label class="access-report__label mb-0">
              {{ $t("generateReport.labelUser") }}
            </v-label>
            <v-icon
              size="16"
              color="primary"
              class="ml-1 cursor-pointer"
              role="button"
              tabindex="0"
              :aria-label="leaderHelpTitle"
              @mousedown.prevent
              @click.stop.prevent="leaderHelpOpen = true"
              @keydown.enter.stop="leaderHelpOpen = true"
              @keydown.space.prevent.stop="leaderHelpOpen = true"
            >
              $informationOutline
            </v-icon>
          </div>
          <UserSelectInput
            v-model="userId"
            class="access-report__user"
            placeholder="generateReport.selectALeader"
            :clearable="false"
            hide-details="auto"
            :rules="[required($t('generateReport.labelUser'))]"
          />
        </div>

        <div class="access-report__row">
          <div class="access-report__label">
            {{ $t("generateReport.accessRightsSection") }}
          </div>
          <v-input
            :model-value="reportType"
            class="access-report__types"
            :rules="[required($t('generateReport.accessRightsSection'))]"
            hide-details="auto"
          >
            <div class="access-report__options">
              <label
                v-for="option in REPORTS"
                :key="option.id"
                class="access-option"
              >
                <input
                  v-model="reportType"
                  type="radio"
                  name="overseer-access-report"
                  :value="option.id"
                />
                <span>{{ $t(option.nameKey) }}</span>
                <span class="access-option__code">{{ option.code }}</span>
              </label>
            </div>
          </v-input>
        </div>

        <div class="access-report__actions">
          <div class="access-report__formats">
            <label class="file-format">
              <input
                v-model="fileType"
                type="radio"
                name="overseer-access-rights-file"
                value="pdf"
              />
              <FilePdfOutlined class="file-format__icon file-format__icon--pdf" />
              <span>PDF</span>
            </label>
            <label class="file-format">
              <input
                v-model="fileType"
                type="radio"
                name="overseer-access-rights-file"
                value="xls"
              />
              <FileExcelOutlined class="file-format__icon file-format__icon--xls" />
              <span>XLS</span>
            </label>
          </div>
          <v-btn
            color="primary"
            type="submit"
            class="access-report__generate"
            :loading="submitting"
          >
            {{ $t("generateReport.generateShort") }}
          </v-btn>
        </div>
      </v-form>
    </v-card>

    <InfoHelpDialog
      v-model="leaderHelpOpen"
      :title="leaderHelpTitle"
      :content="leaderHelpContent"
    />
  </div>
</template>

<style scoped lang="scss">
.access-report__card {
  border-color: #d9d9d9;
  background: #fff;
}

.access-report__panel {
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

.access-report__icon {
  display: block;
  flex: 0 0 auto;
}

.access-report__row {
  display: grid;
  grid-template-columns: minmax(180px, 240px) minmax(0, 1fr);
  gap: 12px 24px;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e4e4e4;
}

.access-report__label-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.access-report__label {
  color: #3a3a3a;
  font-size: 0.875rem;
  line-height: 1.3;
}

.access-report__user {
  :deep(.v-input__details) {
    padding-inline: 0;
  }
}

.access-report__types {
  :deep(.v-input__control) {
    display: block;
  }

  :deep(.v-input__details) {
    padding-inline: 0;
  }
}

.access-report__options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.access-option {
  display: grid;
  grid-template-columns: 16px minmax(0, 360px) auto;
  gap: 8px 16px;
  align-items: center;
  min-height: 24px;
  color: #333;
  font-size: 0.875rem;
  line-height: 1.3;
  cursor: pointer;
}

.access-option input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #757575;
  cursor: pointer;
}

.access-option__code {
  color: #1f9d3a;
  white-space: nowrap;
}

.access-report__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 20px;
  padding: 28px 16px 16px;
}

.access-report__formats {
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

.access-report__generate {
  min-width: 118px;
  letter-spacing: 0.04em;
  font-weight: 700;
  text-transform: uppercase;
  border-radius: 3px;
}

@media (max-width: 767px) {
  .access-report__row {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .access-option {
    grid-template-columns: 16px minmax(0, 1fr);
  }
}
</style>
