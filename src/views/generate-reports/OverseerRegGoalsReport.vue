<script setup lang="ts">
import OverseerGoalPeriodReport from "@/components/reports/OverseerGoalPeriodReport.vue";

defineOptions({ name: "GenerateReportOverseerRegGoals" });
</script>

<template>
  <OverseerGoalPeriodReport
    panel-title-key="generateReport.overseerRegGoalsReport"
    endpoint="overseerGoalsOnly"
    slug="36_overseer_goals_only"
    variant="goal-period"
  />
</template>
