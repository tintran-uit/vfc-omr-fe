<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import CardHeader from "../shared/CardHeader.vue";
import OverseerChurchPlantedChart from "@/components/charts/OverseerChurchPlantedChart.vue";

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
  locale.value;
  const date = new Date();
  const month = new Intl.DateTimeFormat(locale.value, { month: "long" }).format(date);
  return `${date.getDate()} ${month} ${date.getFullYear()}`;
});

const reportingPeriod = computed(() => {
  const years = chartData.value
    .map((row: { year?: number }) => Number(row?.year))
    .filter((year: number) => Number.isFinite(year));
  if (!years.length) return "";
  return `${Math.min(...years)} - ${Math.max(...years)}`;
});
</script>

<template>
  <CardHeader :title="t('chart.churchPlantedLast10Years')">
    <div class="planted-meta">
      <div class="planted-meta__pastor">
        <span class="planted-meta__label">{{ t("chart.forPastor") }}:</span>
        <span class="planted-meta__value">{{ pastorName }}</span>
      </div>
      <div class="planted-meta__region">
        <span class="planted-meta__label">{{ t("chart.regionNation") }}:</span>
        <span class="planted-meta__value">{{ regionName }}</span>
      </div>
      <div class="planted-meta__date">
        <span class="planted-meta__label">{{ t("chart.reportDate") }}:</span>
        <span class="planted-meta__value">{{ reportDate }}</span>
      </div>
      <div class="planted-meta__period">
        <span class="planted-meta__label">{{ t("chart.reportingPeriod") }}:</span>
        <span class="planted-meta__value">{{ reportingPeriod }}</span>
      </div>
    </div>

    <div class="planted-legend">
      <span class="planted-legend__item">
        <i class="planted-legend__swatch planted-legend__swatch--planted" />
        {{ t("chart.churchesPlantedLegend") }}
      </span>
      <span class="planted-legend__item">
        <i class="planted-legend__swatch planted-legend__swatch--closed" />
        {{ t("chart.churchesClosed") }}
      </span>
      <span class="planted-legend__item">
        <i class="planted-legend__swatch planted-legend__swatch--ytd" />
        {{ t("chart.ytdYearToDate") }}
      </span>
    </div>

    <OverseerChurchPlantedChart :data="chartData" />
  </CardHeader>
</template>

<style scoped>
.planted-meta {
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

.planted-meta__label {
  font-weight: 400;
}

.planted-meta__value {
  font-weight: 700;
  /* Vue condenses the newline between the two spans away, so add the gap here. */
  margin-inline-start: 4px;
}

.planted-meta__pastor { grid-area: pastor; }
.planted-meta__region { grid-area: region; }
.planted-meta__date { grid-area: date; }
.planted-meta__period { grid-area: period; }

.planted-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 8px 22px;
  /* more top spacing so the legend is clearly separated from the info block */
  margin: 18px 16px 0;
  color: #1c1c1e;
  font-size: 14px;
}

.planted-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.planted-legend__swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.planted-legend__swatch--planted { background: #43a047; }
.planted-legend__swatch--closed { background: #bdbdbd; }
.planted-legend__swatch--ytd { background: #aed581; }

@media (max-width: 700px) {
  .planted-meta {
    grid-template-columns: 1fr;
    grid-template-areas:
      "pastor"
      "region"
      "date"
      "period";
  }
}
</style>
