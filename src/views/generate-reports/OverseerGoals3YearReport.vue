<script setup lang="ts">
import OverseerGoalPeriodReport from "@/components/reports/OverseerGoalPeriodReport.vue";

defineOptions({ name: "GenerateReportOverseerGoals3Year" });
</script>

<template>
  <OverseerGoalPeriodReport
    panel-title-key="generateReport.overseerGoalsReport"
    endpoint="overseerGoalsAll"
    slug="38_overseer_goals_all"
    variant="goal-period"
  />
</template>
