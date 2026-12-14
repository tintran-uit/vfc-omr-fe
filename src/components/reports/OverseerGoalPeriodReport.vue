<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { FileExcelOutlined, FilePdfOutlined } from "@ant-design/icons-vue";
import SelectInput from "@/components/input/SelectInput.vue";
import { readBlobError } from "@/helpers/fileDownload";
import {
  generateReportService,
  type ReportEndpointKey,
} from "@/services/generateReportService";
import { userService } from "@/services/userService";

/**
 * Shared form of the overseer goal reports: pick an overseer, then one of their
 * reporting periods. Only the list and the generate payload differ per report.
 */
const props = defineProps<{
  /** i18n key of the report name shown in the card header. */
  panelTitleKey: string;
  endpoint: ReportEndpointKey;
  /** Fallback download name; the API returns the real name in `file_name`. */
  slug: string;
  /**
   * goal-years: 3-year goal period, posts start/end year.
   * goal-period: 3-year goal period, posts the goal period id.
   * home-goal: half-year reporting period, posts the goal period and home church goal id.
   */
  variant: "goal-years" | "goal-period" | "home-goal";
}>();

type OverseerOption = { id: number | string; name: string };

/** Normalised row of either period list, so the form stays source agnostic. */
type ReportPeriodOption = {
  /** Select value. */
  id: number;
  goalPeriodId: number;
  period: string;
  startYear: number;
  endYear: number;
};

const { t } = useI18n();

const formRef = ref();
const overseerId = ref<number | string | null>(null);
const periodId = ref<number | null>(null);
const overseers = ref<OverseerOption[]>([]);
const periods = ref<ReportPeriodOption[]>([]);
const fileType = ref<"pdf" | "xls">("pdf");
const loadingPeriods = ref(false);
const submitting = ref(false);
const errorMessage = ref("");

const required = (field: string) => (v: unknown) =>
  (v !== null && v !== undefined && v !== "") || t("validation.required", { field });

const isHalfYear = computed(() => props.variant === "home-goal");

const periodLabelKey = computed(() =>
  isHalfYear.value ? "generateReport.labelReportOn" : "generateReport.labelGoalPeriod",
);

const selectedPeriod = computed(
  () => periods.value.find((item) => item.id === periodId.value) ?? null,
);

const periodPlaceholder = computed(() => {
  if (!overseerId.value) return t("generateReport.selectOverseerFirst");

  return isHalfYear.value
    ? t("generateReport.selectReportPeriod")
    : t("generateReport.selectGoalPeriod");
});

const periodRules = computed(() =>
  overseerId.value ? [required(t(periodLabelKey.value))] : [],
);

/** Periods belong to an overseer, so the list is reloaded on every overseer change. */
const fetchPeriods = async (userId: number | string) => {
  if (isHalfYear.value) {
    const rows = await generateReportService.getHomeChurchGoals(userId);
    return rows.map((row) => ({
      id: row.home_church_goal_id,
      goalPeriodId: row.goal_period_id,
      period: row.period,
      startYear: row.start_year,
      endYear: row.end_year,
    }));
  }

  const rows = await generateReportService.getGoalPeriods(userId);
  return rows.map((row) => ({
    id: row.goal_period_id,
    goalPeriodId: row.goal_period_id,
    period: row.period,
    startYear: row.start_year,
    endYear: row.end_year,
  }));
};

const loadPeriods = async () => {
  const userId = overseerId.value;
  periods.value = [];
  periodId.value = null;

  if (userId === null || userId === undefined || userId === "") return;

  loadingPeriods.value = true;
  try {
    const data = await fetchPeriods(userId);
    periods.value = data;
    periodId.value = data[0]?.id ?? null;
  } catch (e) {
    console.error("Failed to load reporting periods:", e);
    errorMessage.value = t("generateReport.loadError");
  } finally {
    loadingPeriods.value = false;
  }
};

watch(overseerId, () => {
  errorMessage.value = "";
  loadPeriods();
});

onMounted(async () => {
  try {
    const data = await userService.getOverseerList({ limit: 200, page: 1 });
    overseers.value = data?.items || [];
  } catch (e) {
    console.error("Failed to load overseers:", e);
  }
});

const payloadFor = (period: ReportPeriodOption) => {
  const userId = overseerId.value;

  if (props.variant === "home-goal") {
    return {
      user_id: userId,
      goal_period_id: period.goalPeriodId,
      home_church_goal_id: period.id,
    };
  }

  if (props.variant === "goal-period") {
    return {
      user_id: userId,
      goal_period_id: period.goalPeriodId,
    };
  }

  return {
    user_id: userId,
    start_year: period.startYear,
    end_year: period.endYear,
  };
};

const onSubmit = async () => {
  const { valid } = (await formRef.value?.validate()) ?? { valid: true };
  const period = selectedPeriod.value;
  if (!valid || !period) return;

  errorMessage.value = "";
  submitting.value = true;
  const downloadPdf = fileType.value === "pdf";
  try {
    await generateReportService.generate(
      props.endpoint,
      payloadFor(period),
      `${props.slug}.${downloadPdf ? "pdf" : "xlsx"}`,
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
  <div class="goals-report">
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
      class="goals-report__card"
      variant="outlined"
      rounded="0"
      elevation="0"
    >
      <div class="goals-report__panel">
        <svg
          class="goals-report__icon"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
        >
          <path
            d="M2 4.5h12M2 8h12M2 11.5h12"
            fill="none"
            stroke="#757575"
            stroke-width="1.4"
            stroke-linecap="round"
          />
        </svg>
        <span>{{ $t(panelTitleKey) }}</span>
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

        <div class="goals-report__row">
          <div class="goals-report__label">
            {{ $t("generateReport.labelOverseer") }}
            <span class="goals-report__required">*</span>
          </div>
          <SelectInput
            v-model="overseerId"
            class="goals-report__overseer"
            :items="overseers"
            item-title="name"
            item-value="id"
            :placeholder="$t('generateReport.selectOverseer')"
            hide-details="auto"
            :rules="[required($t('generateReport.labelOverseer'))]"
          />
        </div>

        <div class="goals-report__row">
          <div class="goals-report__label">
            {{ $t(periodLabelKey) }}
            <span class="goals-report__required">*</span>
          </div>
          <SelectInput
            v-model="periodId"
            class="goals-report__period-field"
            :items="periods"
            item-title="period"
            item-value="id"
            :placeholder="periodPlaceholder"
            :disabled="!overseerId || loadingPeriods"
            :loading="loadingPeriods"
            :clearable="false"
            hide-details="auto"
            :rules="periodRules"
          />
        </div>

        <div class="goals-report__actions">
          <div class="goals-report__formats">
            <label class="file-format">
              <input
                v-model="fileType"
                type="radio"
                name="overseer-goals-file"
                value="pdf"
              />
              <FilePdfOutlined class="file-format__icon file-format__icon--pdf" />
              <span>PDF</span>
            </label>
            <label class="file-format">
              <input
                v-model="fileType"
                type="radio"
                name="overseer-goals-file"
                value="xls"
              />
              <FileExcelOutlined class="file-format__icon file-format__icon--xls" />
              <span>XLS</span>
            </label>
          </div>
          <v-btn
            color="primary"
            type="submit"
            class="goals-report__generate"
            :loading="submitting"
            :disabled="loadingPeriods || !selectedPeriod"
          >
            {{ $t("generateReport.generateShort") }}
          </v-btn>
        </div>
      </v-form>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
.goals-report__card {
  border-color: #d9d9d9;
  background: #fff;
}

.goals-report__panel {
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

.goals-report__icon {
  display: block;
  flex: 0 0 auto;
}

.goals-report__row {
  display: grid;
  grid-template-columns: minmax(180px, 240px) minmax(0, 1fr);
  gap: 12px 24px;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e4e4e4;
}

.goals-report__label {
  color: #3a3a3a;
  font-size: 0.875rem;
  line-height: 1.3;
}

.goals-report__required {
  color: #B5282E;
}

.goals-report__overseer {
  max-width: 460px;

  :deep(.v-input__details) {
    padding-inline: 0;
  }
}

.goals-report__period-field {
  width: 100%;
  max-width: 320px;

  :deep(.v-input__details) {
    padding-inline: 0;
  }
}

.goals-report__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 20px;
  padding: 28px 16px 16px;
}

.goals-report__formats {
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

.goals-report__generate {
  min-width: 118px;
  letter-spacing: 0.04em;
  font-weight: 700;
  text-transform: uppercase;
  border-radius: 3px;
}

@media (max-width: 767px) {
  .goals-report__row {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .goals-report__generate {
    align-self: flex-end;
  }
}
</style>

