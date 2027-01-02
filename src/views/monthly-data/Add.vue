<script setup lang="ts">
import { ref, watch, computed, onMounted } from "vue";
import { getWeeksOfMonth, formatDate } from "@/helpers/dateTimeHelper";
import { useRoute, useRouter } from "vue-router";
import { monthlyDataService } from "@/services/monthlyDataService";
import { worshipServiceService } from "@/services/worshipServiceService";
import { churchService } from "@/services/churchService";
import WeeklyDataForm from "@/components/weekly-data/WeeklyDataForm.vue";
import CardHeader from "@/components/shared/CardHeader.vue";

defineOptions({ name: "MonthlyDataAdd" });

const route = useRoute();
const router = useRouter();
const options = ref({
  services: [],
});
const currentStep = ref(1);
const currentTab = ref<number | null>(null);

const modelYear = ref(null);
const modelMonth = ref(null);
const modelWeeks = ref([]);

const id = computed(() => Number(route.params.id));
const church = ref<{ id?: number | string; name?: string } | null>(null);
const churchName = computed(
  () => church.value?.name || (id.value ? `#${id.value}` : ""),
);
const weekReportStatuses = ref({});
const mapWeekReportStatuses = computed(() => {
  if (Object.keys(weekReportStatuses.value).length === 0) {
    return {};
  }

  const map = {};
  weekReportStatuses.value?.weeks?.forEach((w) => {
    map[w.week_number] = w.is_reported;
  });

  return map;
});

const today = new Date();
today.setHours(0, 0, 0, 0);

/**
 * Tuần hiện tại tính từ Thứ 2 → Chủ Nhật (ISO week). Một tuần thuộc về tháng
 * mà Chủ Nhật của nó nằm trong tháng đó (cùng quy tắc với getWeeksOfMonth).
 * → Tuần vừa bắt đầu (từ Thứ 2) là bật năm + tháng của tuần đó lên,
 *   các tháng/năm sau đó thì phải disable.
 */
const activeWeekEnd = (() => {
  const end = new Date(today);
  const day = today.getDay() || 7; // CN = 7
  end.setDate(today.getDate() - (day - 1) + 6);
  return end;
})();
const activeYear = activeWeekEnd.getFullYear();
const activeMonth = activeWeekEnd.getMonth() + 1;

const currentYear = activeYear;
const listYear = [];
for (let i = currentYear; i >= 1990; i--) {
  listYear.push(i);
}

const baseMonth = [
  { value: 1, name: "January" },
  { value: 2, name: "February" },
  { value: 3, name: "March" },
  { value: 4, name: "April" },
  { value: 5, name: "May" },
  { value: 6, name: "June" },
  { value: 7, name: "July" },
  { value: 8, name: "August" },
  { value: 9, name: "September" },
  { value: 10, name: "October" },
  { value: 11, name: "November" },
  { value: 12, name: "December" },
];

const currentMonth = activeMonth;
const listMonth = computed(() => {
  const selectedYear = Number(modelYear.value);

  return baseMonth.map((m) => ({
    ...m,
    props: {
      disabled:
        selectedYear > currentYear ||
        (selectedYear === currentYear && m.value > currentMonth),
    },
  }));
});

const listWeeks = computed(() => {
  const year = Number(modelYear.value);
  const month = Number(modelMonth.value);

  if (!year || !month) {
    return [];
  }

  // getWeeksOfMonth chỉ trả về các tuần đã bắt đầu (tính từ Thứ 2 của tuần)
  return getWeeksOfMonth(year, month)
    .map((week) => {
      const startDateStr = formatDate(week.startDate, "DD MMM ’YY");
      const endDateStr = formatDate(week.endDate, "DD MMM ’YY");

      return {
        value: week.weekNumber,
        title: `Week ${week.weekNumber} (${startDateStr} - ${endDateStr})`,
      };
    });
});

const weekMap = computed(() => new Map(listWeeks.value.map((w) => [w.value, w])));

const selectedWeeks = computed(() =>
  modelWeeks.value.map((val) => weekMap.value.get(val)).filter(Boolean),
);

const committedWeeks = ref<{ value: number; title: string }[]>([]);

/** Weeks successfully saved in this visit (unlock the next tab in order) */
const weekSavedThisSession = ref<Record<number, boolean>>({});

const resetWeekSaveProgress = () => {
  weekSavedThisSession.value = {};
};

/** Tab enabled: already reported, or every prior selected week is reported or saved this session */
const isTabUnlocked = (week: { value: number }, index: number) => {
  if (mapWeekReportStatuses.value[week.value]) return true;

  for (let j = 0; j < index; j++) {
    const prev = committedWeeks.value[j];
    if (!prev) return false;
    if (mapWeekReportStatuses.value[prev.value]) continue;
    if (!weekSavedThisSession.value[prev.value]) return false;
  }

  return true;
};

const onBack = () => {
  const index = committedWeeks.value.findIndex((w) => w.value === currentTab.value);

  if (index > 0) {
    currentTab.value = committedWeeks.value[index - 1].value;
    return;
  }

  currentStep.value = 1;
  currentTab.value = null;
  committedWeeks.value = [];
  resetWeekSaveProgress();
};

const goToStep2 = () => {
  resetWeekSaveProgress();
  // 👇 chốt dữ liệu tại thời điểm click
  committedWeeks.value = selectedWeeks.value;

  currentStep.value = 2;

  if (committedWeeks.value.length > 0) {
    currentTab.value = committedWeeks.value[0].value;
  }
};

const onNext = () => {
  const index = committedWeeks.value.findIndex((w) => w.value === currentTab.value);

  if (index < committedWeeks.value.length - 1) {
    currentTab.value = committedWeeks.value[index + 1].value;
    return;
  }

  router.push({ name: "ChurchDetail", params: { id: id.value } });
};

/** After a successful week save: mark current week, refresh flags, then advance */
const onSaveSuccessNext = async () => {
  const w = currentTab.value;
  if (w != null) {
    weekSavedThisSession.value = { ...weekSavedThisSession.value, [w]: true };
  }
  await fetchWeekReportStatuses();
  onNext();
};

const fetchChurch = async () => {
  if (!id.value) return;
  try {
    church.value = await churchService.get(id.value);
  } catch (e) {
    console.log("error", e);
  }
};

const fetchWorshipServices = async () => {
  try {
    options.value.services = await worshipServiceService.getListByChurch(id.value);
  } catch (e) {
    console.log("error", e);
  }
};

const fetchWeekReportStatuses = async () => {
  try {
    weekReportStatuses.value = await monthlyDataService.getWeekReportStatuses(
      id.value,
      modelYear.value,
      modelMonth.value,
    );
  } catch (e) {
    console.log("error", e);
  }
};

onMounted(() => {
  fetchChurch();
  fetchWorshipServices();
  modelYear.value = currentYear;
});

// Đổi church trên URL (vd. /churches/:id/monthly-data/add) → tải lại đúng church đó
watch(id, (newId, oldId) => {
  if (!newId || newId === oldId) return;
  fetchChurch();
  fetchWorshipServices();
});

watch(modelYear, () => {
  const year = Number(modelYear.value);
  const month = Number(modelMonth.value);

  if (!month) return;

  // Chọn năm tương lai (hoặc tháng đã bị disable) → bỏ tháng đang chọn
  if (year > currentYear || (year === currentYear && month > currentMonth)) {
    modelMonth.value = null;
  }
});

watch(
  () => [modelYear.value, modelMonth.value],
  () => {
    if (modelYear.value && modelMonth.value) {
      fetchWeekReportStatuses();
    } else {
      weekReportStatuses.value = {};
    }
  },
);
</script>

<template>
  <v-row class="mb-2 mt-2">
    <!-- title -->
    <v-col
      cols="12"
      class="d-flex align-center"
    >
      <div class="text-h4 font-weight-medium">
        Data for: {{ churchName }}
      </div>
    </v-col>
  </v-row>

  <CardHeader
    v-if="currentStep === 1"
    title="Select Month and Year"
  >
    <div class="overflow-auto pa-5">
      <v-row
        class="ma-0"
        justify="center"
      >
        <v-col
          cols="12"
          md="6"
          lg="5"
        >
          <v-form>
            <v-label class="mb-1">Year</v-label>
            <v-combobox
              :items="listYear"
              variant="outlined"
              placeholder="Year"
              single-line
              class="mb-3"
              v-model="modelYear"
            ></v-combobox>

            <v-label class="mb-1">Month</v-label>
            <v-combobox
              :items="listMonth"
              variant="outlined"
              placeholder="Month"
              single-line
              class="mb-3"
              item-title="name"
              item-value="value"
              v-model="modelMonth"
              :return-object="false"
              :item-props="(item) => item.props"
            ></v-combobox>

            <div v-if="listWeeks.length">
              <v-label class="mb-1">Week</v-label>
              <v-checkbox
                v-for="week in listWeeks"
                :key="week.value"
                v-model="modelWeeks"
                :value="week.value"
                hide-details
              >
                <!-- label custom -->
                <template #label>
                  <div class="d-flex justify-space-between w-100">
                    <span>{{ week.title }}</span>

                    <v-icon
                      v-if="mapWeekReportStatuses[week.value]"
                      icon="$checkCircleOutline"
                      color="success"
                      class="ml-2"
                    />
                  </div>
                </template>
              </v-checkbox>
            </div>

            <div class="d-flex justify-center mt-4">
              <v-btn
                color="primary"
                variant="flat"
                size="large"
                class="px-8"
                :disabled="modelWeeks.length === 0"
                @click="goToStep2"
              >
                Next
              </v-btn>
            </div>
          </v-form>
        </v-col>
      </v-row>
    </div>
  </CardHeader>

  <!-- Step 2 -->
  <div v-if="currentStep === 2">
    <v-tabs
      v-model="currentTab"
      class="monthly-tabs mt-4"
      hide-slider
    >
      <v-tab
        v-for="(week, weekIndex) in committedWeeks"
        :key="week.value"
        :value="week.value"
        :disabled="!isTabUnlocked(week, weekIndex)"
      >
        <span class="d-inline-flex align-center ga-1 text-truncate">
          <span class="text-truncate monthly-tab-title">{{ week.title }}</span>
          <v-icon
            v-if="mapWeekReportStatuses[week.value]"
            icon="$checkCircleOutline"
            size="18"
            class="flex-shrink-0 monthly-tab-has-data-icon"
          />
        </span>
      </v-tab>
    </v-tabs>

    <v-window v-model="currentTab">
      <v-window-item
        v-for="(week, weekIndex) in committedWeeks"
        :key="week.value"
        :value="week.value"
      >
        <transition
          name="fade"
          mode="out-in"
        >
          <div :key="week.value">
            <WeeklyDataForm
              :church-id="id"
              :week-number="week.value"
              :year="modelYear"
              :is-first-tab="weekIndex === 0"
              :is-last-tab="weekIndex === committedWeeks.length - 1"
              @back="onBack"
              @next="onSaveSuccessNext"
              :has-report-data="mapWeekReportStatuses[week.value]"
            />
          </div>
        </transition>
      </v-window-item>
    </v-window>
  </div>
  <!-- #step2 -->
</template>

<style scoped lang="scss"></style>
