<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import CardHeader from "../shared/CardHeader.vue";
import OverseerVisitChart from "@/components/charts/OverseerVisitChart.vue";

const { t, locale } = useI18n();
const props = withDefaults(
  defineProps<{
    data: any;
    pastorName?: string;
    regionName?: string;
  }>(),
  {
    pastorName: "",
    regionName: "",
  },
);

const chartData = computed(() => {
  if (Array.isArray(props.data)) return props.data;
  if (Array.isArray(props.data?.data)) return props.data.data;
  return [];
});

const reportDate = computed(() => {
  const date = new Date();
  const month = new Intl.DateTimeFormat(locale.value, { month: "long" }).format(date);
  return `${date.getDate()} ${month} ${date.getFullYear()}`;
});

const reportingPeriod = computed(() => {
  const years = chartData.value
    .map((row: { week_key?: { year?: number } }) => Number(row?.week_key?.year))
    .filter((year: number) => Number.isFinite(year));
  if (!years.length) return "";
  return `${Math.min(...years)} - ${Math.max(...years)}`;
});
</script>

<template>
  <CardHeader :title="t('chart.churchVisitsChart')">
    <div class="visit-meta">
      <div class="visit-meta__pastor">
        <span class="visit-meta__label">{{ t("chart.forPastor") }}:</span>
        <span class="visit-meta__value">{{ pastorName }}</span>
      </div>
      <div class="visit-meta__region">
        <span class="visit-meta__label">{{ t("chart.regionNation") }}:</span>
        <span class="visit-meta__value">{{ regionName }}</span>
      </div>
      <div class="visit-meta__date">
        <span class="visit-meta__label">{{ t("chart.reportDate") }}:</span>
        <span class="visit-meta__value">{{ reportDate }}</span>
      </div>
      <div class="visit-meta__period">
        <span class="visit-meta__label">{{ t("chart.reportingPeriod") }}:</span>
        <span class="visit-meta__value">{{ reportingPeriod }}</span>
      </div>
    </div>

    <OverseerVisitChart :data="chartData" />
  </CardHeader>
</template>

<style scoped>
.visit-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-areas:
    "pastor date"
    "region period";
  gap: 6px 32px;
  padding: 14px 16px 4px;
  color: #1c1c1e;
  font-size: 14px;
  line-height: 1.4;
}

.visit-meta__label {
  font-weight: 400;
}

.visit-meta__value {
  font-weight: 700;
  /* Vue condenses the newline between the two spans away, so add the gap here. */
  margin-inline-start: 4px;
}

.visit-meta__pastor { grid-area: pastor; }
.visit-meta__region { grid-area: region; }
.visit-meta__date { grid-area: date; }
.visit-meta__period { grid-area: period; }

@media (max-width: 700px) {
  .visit-meta {
    grid-template-columns: 1fr;
    grid-template-areas:
      "pastor"
      "region"
      "date"
      "period";
  }
}
</style>

