<script setup lang="ts">
import OverseerGoalPeriodReport from "@/components/reports/OverseerGoalPeriodReport.vue";

defineOptions({ name: "GenerateReportOverseerGoalsActuals3Year" });
</script>

<template>
  <OverseerGoalPeriodReport
    panel-title-key="generateReport.overseerOverviewReport"
    endpoint="overseerGoals3Years"
    slug="40_overseer_goals_3years"
    variant="goal-years"
  />
</template>
