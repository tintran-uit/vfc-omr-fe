<script setup lang="ts">
import OverseerGoalPeriodReport from "@/components/reports/OverseerGoalPeriodReport.vue";

defineOptions({ name: "GenerateReportOverseerGoalsActuals" });
</script>

<template>
  <OverseerGoalPeriodReport
    panel-title-key="generateReport.overseerGoalsActualsReport"
    endpoint="overseerGoalsActuals"
    slug="37_overseer_goals_actuals"
    variant="home-goal"
  />
</template>
